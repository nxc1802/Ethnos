import { Server, Socket } from 'socket.io';
import {
    GameEngine, GameState, PlayerAction, TurnAction,
    RecruitSource, GamePhase,
    findAllValidBands, findValidLeaders,
} from '@ethnos/game-engine';
import { Room, RoomStatus } from './types';

/**
 * Manages a live game session — wraps GameEngine for multiplayer.
 */
export class GameSession {
    private engine: GameEngine;
    private state: GameState;
    private room: Room;
    private io: Server;
    private turnTimer: NodeJS.Timeout | null = null;
    private botTimer: NodeJS.Timeout | null = null;
    private botPlayerIds: Set<string> = new Set(); // room player IDs that are bots

    constructor(room: Room, io: Server) {
        this.room = room;
        this.io = io;
        this.engine = new GameEngine();

        // Create game with player names
        const playerNames = room.players.map(p => p.name);
        this.state = this.engine.createGame({
            playerCount: room.players.length,
            playerNames,
            tribesInGame: room.config.tribesInGame,
            turnTimeoutSeconds: room.config.turnTimeoutSeconds,
        });

        // Map room player IDs → game engine player IDs
        room.playerIdMap = new Map();
        this.state.players.forEach((gp: { id: string }, i: number) => {
            room.playerIdMap.set(room.players[i].id, gp.id);
            if (room.players[i].isBot) {
                this.botPlayerIds.add(room.players[i].id);
            }
        });
    }

    /**
     * Start the game — deal cards, set first player.
     */
    start(): void {
        const result = this.engine.startGame(this.state);
        this.state = result.newState;
        this.room.status = RoomStatus.PLAYING;
        this.room.gameState = this.state;

        // Send initial state to each player
        for (const roomPlayer of this.room.players) {
            const gamePlayerId = this.room.playerIdMap.get(roomPlayer.id);
            if (!gamePlayerId) continue;

            const playerView = this.engine.getPlayerView(this.state, gamePlayerId);
            const validActions = this.engine.getValidActions(this.state, gamePlayerId);

            this.io.to(roomPlayer.socketId).emit('game:started', {
                playerView: this.serializeState(playerView),
                gamePlayerId,
            });

            this.io.to(roomPlayer.socketId).emit('game:valid_actions', {
                actions: validActions,
            });
        }

        // Broadcast turn info
        this.broadcastTurnChange();
        this.startTurnTimer();
        this.scheduleBotMoveIfNeeded();
    }

    /**
     * Handle a player action.
     */
    handleAction(roomPlayerId: string, action: PlayerAction): { success: boolean; error?: string } {
        const gamePlayerId = this.room.playerIdMap.get(roomPlayerId);
        if (!gamePlayerId) return { success: false, error: 'Player not in game' };

        try {
            const result = this.engine.executeAction(this.state, gamePlayerId, action);
            this.state = result.newState;
            this.room.gameState = this.state;

            // Cancel timer for this turn
            this.cancelTurnTimer();

            // Broadcast updated state to each player
            for (const roomPlayer of this.room.players) {
                const gpId = this.room.playerIdMap.get(roomPlayer.id);
                if (!gpId) continue;

                const playerView = this.engine.getPlayerView(this.state, gpId);
                const validActions = this.engine.getValidActions(this.state, gpId);

                this.io.to(roomPlayer.socketId).emit('game:state_update', {
                    playerView: this.serializeState(playerView),
                    events: result.events,
                });

                this.io.to(roomPlayer.socketId).emit('game:valid_actions', {
                    actions: validActions,
                });
            }

            // Check for age end events
            for (const event of result.events) {
                if (event.type === 'age_ended') {
                    this.broadcastToRoom('game:age_ended', {
                        age: (event.data as any).age,
                        scores: (event.data as any).scores,
                    });
                }
            }

            // Check for game over
            if (this.state.phase === GamePhase.GAME_OVER) {
                const gameOverEvent = result.events.find((e: { type: string }) => e.type === 'game_ended');
                this.broadcastToRoom('game:over', {
                    rankings: gameOverEvent?.data?.rankings || [],
                });
                this.room.status = RoomStatus.FINISHED;
                this.cancelTurnTimer();
                return { success: true };
            }

            // Broadcast new turn info + start timer
            this.broadcastTurnChange();
            this.startTurnTimer();
            this.scheduleBotMoveIfNeeded();

            return { success: true };
        } catch (err: any) {
            return { success: false, error: err.message };
        }
    }

    /**
     * Handle player disconnect — mark as disconnected.
     * If it's their turn, auto-recruit on timer expire.
     */
    handleDisconnect(roomPlayerId: string): void {
        const roomPlayer = this.room.players.find(p => p.id === roomPlayerId);
        if (roomPlayer) roomPlayer.isConnected = false;

        this.broadcastToRoom('room:player_left', {
            playerId: roomPlayerId,
            playerName: roomPlayer?.name || 'Unknown',
        });
    }

    /**
     * Handle player reconnect — send current state.
     */
    handleReconnect(roomPlayerId: string, socketId: string): void {
        const roomPlayer = this.room.players.find(p => p.id === roomPlayerId);
        if (roomPlayer) {
            roomPlayer.socketId = socketId;
            roomPlayer.isConnected = true;
        }

        const gamePlayerId = this.room.playerIdMap.get(roomPlayerId);
        if (!gamePlayerId) return;

        const playerView = this.engine.getPlayerView(this.state, gamePlayerId);
        const validActions = this.engine.getValidActions(this.state, gamePlayerId);

        this.io.to(socketId).emit('game:state_update', {
            playerView: this.serializeState(playerView),
            events: [],
        });

        this.io.to(socketId).emit('game:valid_actions', {
            actions: validActions,
        });
    }

    /**
     * Get current game state.
     */
    getState(): GameState {
        return this.state;
    }

    isGameOver(): boolean {
        return this.state.phase === GamePhase.GAME_OVER;
    }

    // ============================================================
    // Private Helpers
    // ============================================================

    private broadcastTurnChange(): void {
        const currentGamePlayerId = this.state.turnOrder[this.state.currentPlayerIndex];

        // Find room player for this game player
        let currentRoomPlayerId = '';
        for (const [rId, gId] of this.room.playerIdMap.entries()) {
            if (gId === currentGamePlayerId) {
                currentRoomPlayerId = rId;
                break;
            }
        }

        this.broadcastToRoom('game:turn_changed', {
            currentPlayerId: currentRoomPlayerId,
            turnNumber: this.state.turnNumber,
        });
    }

    private startTurnTimer(): void {
        this.cancelTurnTimer();

        const timeout = this.room.config.turnTimeoutSeconds;
        if (timeout <= 0) return; // Unlimited

        // Send timer updates every second
        let secondsLeft = timeout;
        this.turnTimer = setInterval(() => {
            secondsLeft--;
            this.broadcastToRoom('game:timer_update', { secondsLeft });

            if (secondsLeft <= 0) {
                this.cancelTurnTimer();
                this.autoPlayTurn();
            }
        }, 1000);
    }

    private cancelTurnTimer(): void {
        if (this.turnTimer) {
            clearInterval(this.turnTimer);
            this.turnTimer = null;
        }
    }

    private autoPlayTurn(): void {
        // Auto-recruit from deck when timer expires
        const currentGamePlayerId = this.state.turnOrder[this.state.currentPlayerIndex];

        // Find room player for this game player
        let currentRoomPlayerId = '';
        for (const [rId, gId] of this.room.playerIdMap.entries()) {
            if (gId === currentGamePlayerId) {
                currentRoomPlayerId = rId;
                break;
            }
        }

        this.handleAction(currentRoomPlayerId, {
            type: TurnAction.RECRUIT,
            source: RecruitSource.DECK,
        });
    }

    private broadcastToRoom(event: string, data: any): void {
        for (const player of this.room.players) {
            if (player.isConnected) {
                this.io.to(player.socketId).emit(event, data);
            }
        }
    }

    private serializeState(state: GameState): any {
        // Convert Maps to plain objects for JSON serialization
        return JSON.parse(JSON.stringify(state));
    }

    cleanup(): void {
        this.cancelTurnTimer();
        if (this.botTimer) {
            clearTimeout(this.botTimer);
            this.botTimer = null;
        }
    }

    // ============================================================
    // Bot Auto-Play
    // ============================================================

    private scheduleBotMoveIfNeeded(): void {
        if (this.state.phase !== GamePhase.PLAYING) return;

        const currentGamePlayerId = this.state.turnOrder[this.state.currentPlayerIndex];

        // Find the room player ID for the current game player
        let currentRoomPlayerId = '';
        for (const [rId, gId] of this.room.playerIdMap.entries()) {
            if (gId === currentGamePlayerId) {
                currentRoomPlayerId = rId;
                break;
            }
        }

        if (!this.botPlayerIds.has(currentRoomPlayerId)) return;

        // Schedule bot move after a short delay (feels more natural)
        this.botTimer = setTimeout(() => {
            this.makeBotMove(currentRoomPlayerId, currentGamePlayerId);
        }, 800);
    }

    private makeBotMove(roomPlayerId: string, gamePlayerId: string): void {
        if (this.state.phase !== GamePhase.PLAYING) return;

        const player = this.state.players.find((p: { id: string }) => p.id === gamePlayerId);
        if (!player) return;

        const validActions = this.engine.getValidActions(this.state, gamePlayerId);

        // Bot strategy: 65% chance to play band if possible, otherwise recruit
        if (validActions.canPlayBand && Math.random() < 0.65 && player.hand.length >= 2) {
            const bands = findAllValidBands(player.hand);
            if (bands.length > 0) {
                const chosenBand = bands[Math.floor(Math.random() * bands.length)];
                const leaders = findValidLeaders(chosenBand);
                const leader = leaders[Math.floor(Math.random() * leaders.length)];

                this.handleAction(roomPlayerId, {
                    type: TurnAction.PLAY_BAND,
                    cardIds: chosenBand.map((c: { id: string }) => c.id),
                    leaderId: leader.id,
                });
                return;
            }
        }

        // Recruit randomly
        if (validActions.canRecruit && validActions.recruitOptions.length > 0) {
            const options = validActions.recruitOptions;
            const option = options[Math.floor(Math.random() * options.length)];
            this.handleAction(roomPlayerId, {
                type: TurnAction.RECRUIT,
                source: option.source,
                cardId: option.cardId,
            });
        }
    }
}
