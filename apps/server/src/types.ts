import { Color, Tribe, GameState, PlayerAction, AllyCard } from '@ethnos/game-engine';

// ============================================================
// Room Types
// ============================================================

export enum RoomStatus {
    WAITING = 'waiting',
    STARTING = 'starting',
    PLAYING = 'playing',
    FINISHED = 'finished',
}

export interface RoomConfig {
    maxPlayers: number;
    tribesInGame?: Tribe[];
    turnTimeoutSeconds: number;
    isPrivate: boolean;
}

export interface RoomPlayer {
    id: string;
    name: string;
    socketId: string;
    isHost: boolean;
    isReady: boolean;
    isConnected: boolean;
    isBot: boolean;
}

export interface Room {
    id: string;
    name: string;
    status: RoomStatus;
    config: RoomConfig;
    players: RoomPlayer[];
    hostId: string;
    gameState: GameState | null;
    /** Maps socket player IDs → game engine player IDs */
    playerIdMap: Map<string, string>;
    createdAt: number;
}

export interface RoomListItem {
    id: string;
    name: string;
    status: RoomStatus;
    playerCount: number;
    maxPlayers: number;
    hostName: string;
    isPrivate: boolean;
}

// ============================================================
// Socket Event Types
// ============================================================

// Client → Server
export interface ClientEvents {
    'room:create': (data: { name: string; config: Partial<RoomConfig> }, cb: (res: SocketResponse<{ roomId: string }>) => void) => void;
    'room:join': (data: { roomId: string }, cb: (res: SocketResponse<{ room: RoomListItem }>) => void) => void;
    'room:leave': (cb: (res: SocketResponse) => void) => void;
    'room:ready': (data: { ready: boolean }, cb: (res: SocketResponse) => void) => void;
    'room:start': (cb: (res: SocketResponse) => void) => void;
    'game:action': (data: { action: PlayerAction }, cb: (res: SocketResponse) => void) => void;
    'lobby:list': (cb: (res: SocketResponse<{ rooms: RoomListItem[] }>) => void) => void;
}

// Server → Client
export interface ServerEvents {
    'room:updated': (data: RoomUpdate) => void;
    'room:player_joined': (data: { player: RoomPlayer }) => void;
    'room:player_left': (data: { playerId: string; playerName: string }) => void;
    'game:started': (data: { playerView: any; gamePlayerId: string }) => void;
    'game:state_update': (data: { playerView: any; events: any[] }) => void;
    'game:turn_changed': (data: { currentPlayerId: string; turnNumber: number }) => void;
    'game:age_ended': (data: { age: number; scores: any[] }) => void;
    'game:over': (data: { rankings: any[] }) => void;
    'game:valid_actions': (data: { actions: any }) => void;
    'game:timer_update': (data: { secondsLeft: number }) => void;
    'error': (data: { message: string; code?: string }) => void;
    'lobby:room_added': (data: RoomListItem) => void;
    'lobby:room_updated': (data: RoomListItem) => void;
    'lobby:room_removed': (data: { roomId: string }) => void;
}

export interface RoomUpdate {
    roomId: string;
    status: RoomStatus;
    players: RoomPlayer[];
    config: RoomConfig;
}

export interface SocketResponse<T = void> {
    success: boolean;
    data?: T;
    error?: string;
}

// ============================================================
// Connection State
// ============================================================

export interface ConnectedPlayer {
    socketId: string;
    playerId: string;
    playerName: string;
    currentRoomId: string | null;
}
