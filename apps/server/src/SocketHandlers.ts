import { Server, Socket } from 'socket.io';
import { RoomManager } from './RoomManager';
import { GameSession } from './GameSession';
import {
    ConnectedPlayer, RoomStatus, SocketResponse, RoomConfig,
} from './types';
import { PlayerAction } from '@ethnos/game-engine';

/**
 * Maps all socket events to business logic.
 */
export class SocketHandlers {
    private io: Server;
    private roomManager: RoomManager;
    private gameSessions: Map<string, GameSession> = new Map();
    private connectedPlayers: Map<string, ConnectedPlayer> = new Map(); // socketId → player

    constructor(io: Server, roomManager: RoomManager) {
        this.io = io;
        this.roomManager = roomManager;
    }

    /**
     * Set up handlers for a new socket connection.
     */
    handleConnection(socket: Socket): void {
        const playerName = (socket.handshake.query.playerName as string) || `Player_${socket.id.substring(0, 4)}`;
        const playerId = (socket.handshake.query.playerId as string) || `pid_${socket.id.substring(0, 8)}`;

        const connectedPlayer: ConnectedPlayer = {
            socketId: socket.id,
            playerId,
            playerName,
            currentRoomId: null,
        };
        this.connectedPlayers.set(socket.id, connectedPlayer);

        console.log(`[+] ${playerName} connected (${socket.id})`);

        // ──────── Lobby Events ────────

        socket.on('lobby:list', (cb) => {
            const rooms = this.roomManager.listRooms();
            cb({ success: true, data: { rooms } });
        });

        socket.on('room:create', (data, cb) => {
            try {
                const room = this.roomManager.createRoom(
                    { id: playerId, name: playerName, socketId: socket.id },
                    data.config || {},
                    data.name,
                );

                connectedPlayer.currentRoomId = room.id;
                socket.join(`room:${room.id}`);

                // Notify lobby
                this.io.emit('lobby:room_added', {
                    id: room.id,
                    name: room.name,
                    status: room.status,
                    playerCount: room.players.length,
                    maxPlayers: room.config.maxPlayers,
                    hostName: playerName,
                    isPrivate: room.config.isPrivate,
                });

                cb({ success: true, data: { roomId: room.id } });
            } catch (err: any) {
                cb({ success: false, error: err.message });
            }
        });

        socket.on('room:join', (data, cb) => {
            const result = this.roomManager.joinRoom(data.roomId, {
                id: playerId,
                name: playerName,
                socketId: socket.id,
            });

            if (!result.success) {
                cb({ success: false, error: result.error });
                return;
            }

            connectedPlayer.currentRoomId = data.roomId;
            socket.join(`room:${data.roomId}`);

            // Notify room
            this.io.to(`room:${data.roomId}`).emit('room:player_joined', {
                player: {
                    id: playerId,
                    name: playerName,
                    socketId: socket.id,
                    isHost: false,
                    isReady: false,
                    isConnected: true,
                },
            });

            // Notify room of state update
            this.emitRoomUpdate(data.roomId);

            // Update lobby
            this.emitLobbyRoomUpdate(data.roomId);

            cb({
                success: true,
                data: {
                    room: {
                        id: result.room!.id,
                        name: result.room!.name,
                        status: result.room!.status,
                        playerCount: result.room!.players.length,
                        maxPlayers: result.room!.config.maxPlayers,
                        hostName: result.room!.players.find(p => p.isHost)?.name || '',
                        isPrivate: result.room!.config.isPrivate,
                    },
                },
            });
        });

        socket.on('room:leave', (cb) => {
            this.handleLeaveRoom(socket, connectedPlayer);
            cb({ success: true });
        });

        socket.on('room:ready', (data, cb) => {
            if (!connectedPlayer.currentRoomId) {
                cb({ success: false, error: 'Not in a room' });
                return;
            }

            this.roomManager.setReady(connectedPlayer.currentRoomId, playerId, data.ready);
            this.emitRoomUpdate(connectedPlayer.currentRoomId);
            cb({ success: true });
        });

        socket.on('room:add_bot', (cb) => {
            if (!connectedPlayer.currentRoomId) {
                cb({ success: false, error: 'Not in a room' });
                return;
            }

            const room = this.roomManager.getRoom(connectedPlayer.currentRoomId);
            if (!room) {
                cb({ success: false, error: 'Room not found' });
                return;
            }

            if (room.hostId !== playerId) {
                cb({ success: false, error: 'Only the host can add bots' });
                return;
            }

            const result = this.roomManager.addBot(connectedPlayer.currentRoomId);
            if (!result.success) {
                cb({ success: false, error: result.error });
                return;
            }

            this.emitRoomUpdate(connectedPlayer.currentRoomId);
            this.emitLobbyRoomUpdate(connectedPlayer.currentRoomId);
            cb({ success: true });
        });

        socket.on('room:start', (cb) => {
            if (!connectedPlayer.currentRoomId) {
                cb({ success: false, error: 'Not in a room' });
                return;
            }

            const room = this.roomManager.getRoom(connectedPlayer.currentRoomId);
            if (!room) {
                cb({ success: false, error: 'Room not found' });
                return;
            }

            if (room.hostId !== playerId) {
                cb({ success: false, error: 'Only the host can start the game' });
                return;
            }

            const canStart = this.roomManager.canStart(connectedPlayer.currentRoomId);
            if (!canStart.canStart) {
                cb({ success: false, error: canStart.reason });
                return;
            }

            // Create and start game session
            try {
                const session = new GameSession(room, this.io);
                this.gameSessions.set(room.id, session);
                session.start();

                this.emitLobbyRoomUpdate(room.id);
                cb({ success: true });
            } catch (err: any) {
                cb({ success: false, error: err.message });
            }
        });

        // ──────── Game Events ────────

        socket.on('game:action', (data, cb) => {
            if (!connectedPlayer.currentRoomId) {
                cb({ success: false, error: 'Not in a game' });
                return;
            }

            const session = this.gameSessions.get(connectedPlayer.currentRoomId);
            if (!session) {
                cb({ success: false, error: 'Game session not found' });
                return;
            }

            const result = session.handleAction(playerId, data.action);
            if (!result.success) {
                cb({ success: false, error: result.error });
                return;
            }

            // Check if game is over → clean up
            if (session.isGameOver()) {
                this.gameSessions.delete(connectedPlayer.currentRoomId);
                session.cleanup();
                this.emitLobbyRoomUpdate(connectedPlayer.currentRoomId);
            }

            cb({ success: true });
        });

        // ──────── Disconnect ────────

        socket.on('disconnect', () => {
            console.log(`[-] ${playerName} disconnected (${socket.id})`);
            this.handleLeaveRoom(socket, connectedPlayer);
            this.connectedPlayers.delete(socket.id);
        });
    }

    // ============================================================
    // Helpers
    // ============================================================

    private handleLeaveRoom(socket: Socket, player: ConnectedPlayer): void {
        if (!player.currentRoomId) return;

        const roomId = player.currentRoomId;
        const session = this.gameSessions.get(roomId);

        if (session) {
            // In-game disconnect
            session.handleDisconnect(player.playerId);

            // If game is over or all disconnected, clean up
            const room = this.roomManager.getRoom(roomId);
            if (room && room.players.every(p => !p.isConnected)) {
                session.cleanup();
                this.gameSessions.delete(roomId);
                this.roomManager.deleteRoom(roomId);
                this.io.emit('lobby:room_removed', { roomId });
            }
        } else {
            // Waiting room leave
            const result = this.roomManager.leaveRoom(roomId, player.playerId);

            if (result.deleted) {
                this.io.emit('lobby:room_removed', { roomId });
            } else if (result.room) {
                this.io.to(`room:${roomId}`).emit('room:player_left', {
                    playerId: player.playerId,
                    playerName: player.playerName,
                });
                this.emitRoomUpdate(roomId);
                this.emitLobbyRoomUpdate(roomId);
            }
        }

        socket.leave(`room:${roomId}`);
        player.currentRoomId = null;
    }

    private emitRoomUpdate(roomId: string): void {
        const room = this.roomManager.getRoom(roomId);
        if (!room) return;

        this.io.to(`room:${roomId}`).emit('room:updated', {
            roomId: room.id,
            status: room.status,
            players: room.players,
            config: room.config,
        });
    }

    private emitLobbyRoomUpdate(roomId: string): void {
        const room = this.roomManager.getRoom(roomId);
        if (!room) return;

        const host = room.players.find(p => p.isHost);
        this.io.emit('lobby:room_updated', {
            id: room.id,
            name: room.name,
            status: room.status,
            playerCount: room.players.length,
            maxPlayers: room.config.maxPlayers,
            hostName: host?.name || 'Unknown',
            isPrivate: room.config.isPrivate,
        });
    }

    getStats(): { players: number; rooms: number; games: number } {
        return {
            players: this.connectedPlayers.size,
            rooms: this.roomManager.getRoomCount(),
            games: this.gameSessions.size,
        };
    }
}
