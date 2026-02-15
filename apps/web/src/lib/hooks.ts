'use client';

import { useEffect, useCallback } from 'react';
import { getSocket, connectSocket, disconnectSocket } from './socket';
import { useGameStore } from './store';

/**
 * Hook to wire all socket events to Zustand store.
 * Must be placed inside a component that renders after connection.
 */
export function useSocketEvents() {
    const store = useGameStore();

    const setupListeners = useCallback(() => {
        try {
            const socket = getSocket();

            socket.on('connect', () => {
                store.setConnected(true);
            });

            socket.on('disconnect', () => {
                store.setConnected(false);
            });

            // Lobby events
            socket.on('lobby:room_added', (data) => {
                store.addRoom(data);
            });

            socket.on('lobby:room_updated', (data) => {
                store.updateRoom(data);
            });

            socket.on('lobby:room_removed', (data) => {
                store.removeRoom(data.roomId);
            });

            // Room events
            socket.on('room:updated', (data) => {
                store.setRoomState(data);
            });

            socket.on('room:player_joined', (_data) => {
                // Room update will handle this
            });

            socket.on('room:player_left', (_data) => {
                // Room update will handle this
            });

            // Game events
            socket.on('game:started', (data) => {
                store.setGameState(data.playerView, data.gamePlayerId);
            });

            socket.on('game:state_update', (data) => {
                store.setGameState(data.playerView);
                for (const event of data.events) {
                    store.addGameEvent(event);
                }
                store.clearSelection();
            });

            socket.on('game:valid_actions', (data) => {
                store.setValidActions(data.actions);
            });

            socket.on('game:turn_changed', (data) => {
                store.setCurrentTurn(data.currentPlayerId, data.turnNumber);
            });

            socket.on('game:timer_update', (data) => {
                store.setTimerSeconds(data.secondsLeft);
            });

            socket.on('game:age_ended', (data) => {
                store.addGameEvent({ type: 'age_ended', data });
            });

            socket.on('game:over', (data) => {
                store.addGameEvent({ type: 'game_over', data });
            });

            socket.on('error', (data) => {
                console.error('[Server Error]', data.message);
            });
        } catch {
            // Socket not yet initialized
        }
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    return { setupListeners };
}

/**
 * Hook for socket actions (emit).
 */
export function useSocketActions() {
    const listRooms = useCallback((cb: (rooms: any[]) => void) => {
        const socket = getSocket();
        socket.emit('lobby:list', (res: any) => {
            if (res.success) cb(res.data.rooms);
        });
    }, []);

    const createRoom = useCallback((name: string, config: any, cb: (roomId: string | null, error?: string) => void) => {
        const socket = getSocket();
        socket.emit('room:create', { name, config }, (res: any) => {
            if (res.success) cb(res.data.roomId);
            else cb(null, res.error);
        });
    }, []);

    const joinRoom = useCallback((roomId: string, cb: (success: boolean, error?: string) => void) => {
        const socket = getSocket();
        socket.emit('room:join', { roomId }, (res: any) => {
            cb(res.success, res.error);
        });
    }, []);

    const leaveRoom = useCallback((cb?: () => void) => {
        const socket = getSocket();
        socket.emit('room:leave', (_res: any) => {
            cb?.();
        });
    }, []);

    const setReady = useCallback((ready: boolean) => {
        const socket = getSocket();
        socket.emit('room:ready', { ready }, () => { });
    }, []);

    const startGame = useCallback((cb: (success: boolean, error?: string) => void) => {
        const socket = getSocket();
        socket.emit('room:start', (res: any) => {
            cb(res.success, res.error);
        });
    }, []);

    const addBot = useCallback((cb?: (success: boolean, error?: string) => void) => {
        const socket = getSocket();
        socket.emit('room:add_bot', (res: any) => {
            cb?.(res.success, res.error);
        });
    }, []);

    const sendAction = useCallback((action: any, cb?: (success: boolean, error?: string) => void) => {
        const socket = getSocket();
        socket.emit('game:action', { action }, (res: any) => {
            cb?.(res.success, res.error);
        });
    }, []);

    return { listRooms, createRoom, joinRoom, leaveRoom, setReady, startGame, addBot, sendAction };
}
