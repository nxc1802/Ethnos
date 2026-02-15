import {
    Room, RoomStatus, RoomConfig, RoomPlayer, RoomListItem,
} from './types';

function generateId(): string {
    return Math.random().toString(36).substring(2, 10);
}

/**
 * Manages game rooms — in-memory for MVP.
 */
export class RoomManager {
    private rooms: Map<string, Room> = new Map();

    createRoom(hostPlayer: { id: string; name: string; socketId: string }, config: Partial<RoomConfig>, roomName?: string): Room {
        const roomId = generateId();

        const room: Room = {
            id: roomId,
            name: roomName || `${hostPlayer.name}'s Game`,
            status: RoomStatus.WAITING,
            config: {
                maxPlayers: config.maxPlayers ?? 4,
                tribesInGame: config.tribesInGame,
                turnTimeoutSeconds: config.turnTimeoutSeconds ?? 60,
                isPrivate: config.isPrivate ?? false,
            },
            players: [{
                id: hostPlayer.id,
                name: hostPlayer.name,
                socketId: hostPlayer.socketId,
                isHost: true,
                isReady: false,
                isConnected: true,
                isBot: false,
            }],
            hostId: hostPlayer.id,
            gameState: null,
            playerIdMap: new Map(),
            createdAt: Date.now(),
        };

        this.rooms.set(roomId, room);
        return room;
    }

    getRoom(roomId: string): Room | undefined {
        return this.rooms.get(roomId);
    }

    joinRoom(roomId: string, player: { id: string; name: string; socketId: string }): { success: boolean; error?: string; room?: Room } {
        const room = this.rooms.get(roomId);
        if (!room) return { success: false, error: 'Room not found' };
        if (room.status !== RoomStatus.WAITING) return { success: false, error: 'Game already in progress' };
        if (room.players.length >= room.config.maxPlayers) return { success: false, error: 'Room is full' };
        if (room.players.some(p => p.id === player.id)) return { success: false, error: 'Already in room' };

        room.players.push({
            id: player.id,
            name: player.name,
            socketId: player.socketId,
            isHost: false,
            isReady: false,
            isConnected: true,
            isBot: false,
        });

        return { success: true, room };
    }

    addBot(roomId: string): { success: boolean; error?: string; botPlayer?: RoomPlayer } {
        const room = this.rooms.get(roomId);
        if (!room) return { success: false, error: 'Room not found' };
        if (room.status !== RoomStatus.WAITING) return { success: false, error: 'Game already in progress' };
        if (room.players.length >= room.config.maxPlayers) return { success: false, error: 'Room is full' };

        const botNames = ['🤖 Alpha', '🤖 Beta', '🤖 Gamma', '🤖 Delta', '🤖 Epsilon'];
        const botCount = room.players.filter(p => p.isBot).length;
        const botId = `bot_${Math.random().toString(36).substring(2, 8)}`;

        const botPlayer: RoomPlayer = {
            id: botId,
            name: botNames[botCount] || `🤖 Bot ${botCount + 1}`,
            socketId: '', // Bots don't have sockets
            isHost: false,
            isReady: true, // Bots are always ready
            isConnected: true,
            isBot: true,
        };

        room.players.push(botPlayer);
        return { success: true, botPlayer };
    }

    leaveRoom(roomId: string, playerId: string): { room: Room | null; wasHost: boolean; deleted: boolean } {
        const room = this.rooms.get(roomId);
        if (!room) return { room: null, wasHost: false, deleted: false };

        const wasHost = room.hostId === playerId;
        room.players = room.players.filter(p => p.id !== playerId);

        if (room.players.length === 0) {
            this.rooms.delete(roomId);
            return { room: null, wasHost, deleted: true };
        }

        // Transfer host if host left
        if (wasHost && room.players.length > 0) {
            room.players[0].isHost = true;
            room.hostId = room.players[0].id;
        }

        return { room, wasHost, deleted: false };
    }

    setReady(roomId: string, playerId: string, ready: boolean): boolean {
        const room = this.rooms.get(roomId);
        if (!room) return false;

        const player = room.players.find(p => p.id === playerId);
        if (!player) return false;

        player.isReady = ready;
        return true;
    }

    canStart(roomId: string): { canStart: boolean; reason?: string } {
        const room = this.rooms.get(roomId);
        if (!room) return { canStart: false, reason: 'Room not found' };
        if (room.players.length < 2) return { canStart: false, reason: 'Need at least 2 players' };
        if (!room.players.every(p => p.isReady)) return { canStart: false, reason: 'Not all players are ready' };
        return { canStart: true };
    }

    setStatus(roomId: string, status: RoomStatus): void {
        const room = this.rooms.get(roomId);
        if (room) room.status = status;
    }

    updatePlayerSocket(roomId: string, playerId: string, socketId: string): void {
        const room = this.rooms.get(roomId);
        if (!room) return;
        const player = room.players.find(p => p.id === playerId);
        if (player) {
            player.socketId = socketId;
            player.isConnected = true;
        }
    }

    markDisconnected(roomId: string, playerId: string): void {
        const room = this.rooms.get(roomId);
        if (!room) return;
        const player = room.players.find(p => p.id === playerId);
        if (player) player.isConnected = false;
    }

    listRooms(): RoomListItem[] {
        const rooms: RoomListItem[] = [];
        for (const room of this.rooms.values()) {
            if (room.config.isPrivate) continue;
            const host = room.players.find(p => p.isHost);
            rooms.push({
                id: room.id,
                name: room.name,
                status: room.status,
                playerCount: room.players.length,
                maxPlayers: room.config.maxPlayers,
                hostName: host?.name || 'Unknown',
                isPrivate: false,
            });
        }
        return rooms;
    }

    /** Find which room a player is in */
    findPlayerRoom(playerId: string): Room | undefined {
        for (const room of this.rooms.values()) {
            if (room.players.some(p => p.id === playerId)) return room;
        }
        return undefined;
    }

    deleteRoom(roomId: string): void {
        this.rooms.delete(roomId);
    }

    getRoomCount(): number {
        return this.rooms.size;
    }
}
