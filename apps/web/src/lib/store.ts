'use client';

import { create } from 'zustand';

// ============================================================
// Types (mirrors server types)
// ============================================================

export interface RoomPlayer {
    id: string;
    name: string;
    socketId: string;
    isHost: boolean;
    isReady: boolean;
    isConnected: boolean;
    isBot: boolean;
}

export interface RoomListItem {
    id: string;
    name: string;
    status: string;
    playerCount: number;
    maxPlayers: number;
    hostName: string;
    isPrivate: boolean;
}

export interface RoomUpdate {
    roomId: string;
    status: string;
    players: RoomPlayer[];
    config: {
        maxPlayers: number;
        turnTimeoutSeconds: number;
        isPrivate: boolean;
    };
}

export interface ValidActions {
    canRecruit: boolean;
    recruitOptions: { source: string; cardId?: string }[];
    canPlayBand: boolean;
    bandOptions: {
        cardIds: string[];
        possibleLeaders: string[];
        targetKingdoms: string[];
    }[];
}

export interface AllyCard {
    id: string;
    tribe: string;
    color: string;
}

export interface Kingdom {
    color: string;
    name: string;
    gloryTokens: number[];
    controlTokens: { playerId: string; count: number }[];
}

export interface PlayerInfo {
    id: string;
    name: string;
    playerColor: string;
    handSize: number;
    gloryPoints: number;
    playedBands: any[];
    controlTokensByKingdom: Record<string, number>;
}

export interface GameViewState {
    gameId: string;
    phase: string;
    currentAge: number;
    totalAges: number;
    currentPlayerIndex: number;
    turnNumber: number;
    players: PlayerInfo[];
    hand: AllyCard[];
    market: AllyCard[];
    kingdoms: Kingdom[];
    turnOrder: string[];
    dragonCardsRevealed: number;
    dragonThreshold: number;
    tribesInGame: string[];
    deckSize: number;
}

// ============================================================
// Store
// ============================================================

export interface GameStore {
    // Connection
    playerName: string;
    playerId: string;
    isConnected: boolean;

    // Lobby
    rooms: RoomListItem[];

    // Room
    currentRoomId: string | null;
    roomState: RoomUpdate | null;

    // Game
    gamePlayerId: string | null;
    gameState: GameViewState | null;
    validActions: ValidActions | null;
    currentTurnPlayerId: string | null;
    turnTimerSeconds: number;
    gameEvents: any[];

    // UI
    selectedCardIds: string[];
    selectedLeaderId: string | null;

    // Actions
    setPlayerInfo: (name: string, id: string) => void;
    setConnected: (connected: boolean) => void;
    setRooms: (rooms: RoomListItem[]) => void;
    addRoom: (room: RoomListItem) => void;
    updateRoom: (room: RoomListItem) => void;
    removeRoom: (roomId: string) => void;
    setCurrentRoom: (roomId: string | null) => void;
    setRoomState: (state: RoomUpdate | null) => void;
    setGameState: (state: GameViewState | null, gamePlayerId?: string) => void;
    setValidActions: (actions: ValidActions | null) => void;
    setCurrentTurn: (playerId: string, turnNumber: number) => void;
    setTimerSeconds: (seconds: number) => void;
    addGameEvent: (event: any) => void;
    toggleCardSelection: (cardId: string) => void;
    setSelectedLeader: (cardId: string | null) => void;
    clearSelection: () => void;
    resetGame: () => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
    // Initial state
    playerName: '',
    playerId: '',
    isConnected: false,
    rooms: [],
    currentRoomId: null,
    roomState: null,
    gamePlayerId: null,
    gameState: null,
    validActions: null,
    currentTurnPlayerId: null,
    turnTimerSeconds: 0,
    gameEvents: [],
    selectedCardIds: [],
    selectedLeaderId: null,

    // Actions
    setPlayerInfo: (name, id) => set({ playerName: name, playerId: id }),
    setConnected: (connected) => set({ isConnected: connected }),

    setRooms: (rooms) => set({ rooms }),
    addRoom: (room) => set((s) => ({ rooms: [...s.rooms, room] })),
    updateRoom: (room) => set((s) => ({
        rooms: s.rooms.map(r => r.id === room.id ? room : r),
    })),
    removeRoom: (roomId) => set((s) => ({
        rooms: s.rooms.filter(r => r.id !== roomId),
    })),

    setCurrentRoom: (roomId) => set({ currentRoomId: roomId }),
    setRoomState: (state) => set({ roomState: state }),

    setGameState: (state, gamePlayerId) => {
        const update: Partial<GameStore> = { gameState: state };
        if (gamePlayerId) update.gamePlayerId = gamePlayerId;
        set(update);
    },
    setValidActions: (actions) => set({ validActions: actions }),
    setCurrentTurn: (playerId, _turnNumber) => set({ currentTurnPlayerId: playerId }),
    setTimerSeconds: (seconds) => set({ turnTimerSeconds: seconds }),
    addGameEvent: (event) => set((s) => ({
        gameEvents: [...s.gameEvents.slice(-50), event],
    })),

    toggleCardSelection: (cardId) => set((s) => {
        const isSelected = s.selectedCardIds.includes(cardId);
        const newIds = isSelected
            ? s.selectedCardIds.filter(id => id !== cardId)
            : [...s.selectedCardIds, cardId];
        return {
            selectedCardIds: newIds,
            selectedLeaderId: isSelected && s.selectedLeaderId === cardId ? null : s.selectedLeaderId,
        };
    }),

    setSelectedLeader: (cardId) => set({ selectedLeaderId: cardId }),
    clearSelection: () => set({ selectedCardIds: [], selectedLeaderId: null }),

    resetGame: () => set({
        currentRoomId: null,
        roomState: null,
        gamePlayerId: null,
        gameState: null,
        validActions: null,
        currentTurnPlayerId: null,
        turnTimerSeconds: 0,
        gameEvents: [],
        selectedCardIds: [],
        selectedLeaderId: null,
    }),
}));
