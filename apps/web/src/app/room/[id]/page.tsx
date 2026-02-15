'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useGameStore } from '@/lib/store';
import { useSocketActions } from '@/lib/hooks';

export default function RoomPage() {
    const params = useParams();
    const router = useRouter();
    const roomId = params.id as string;
    const { playerName, playerId, roomState, gameState, setCurrentRoom, resetGame } = useGameStore();
    const { leaveRoom, setReady, startGame, addBot } = useSocketActions();
    const [error, setError] = useState('');

    useEffect(() => {
        setCurrentRoom(roomId);
    }, [roomId, setCurrentRoom]);

    // Redirect to game if game has started
    useEffect(() => {
        if (gameState) {
            router.push(`/game/${roomId}`);
        }
    }, [gameState, roomId, router]);

    const handleLeave = () => {
        leaveRoom(() => {
            resetGame();
            router.push('/');
        });
    };

    const handleStart = () => {
        startGame((success, err) => {
            if (!success) setError(err || 'Failed to start');
        });
    };

    const handleAddBot = () => {
        addBot((success, err) => {
            if (!success) setError(err || 'Failed to add bot');
        });
    };

    const me = roomState?.players.find(p => p.id === playerId);
    const isHost = me?.isHost ?? false;
    const allReady = roomState ? roomState.players.every(p => p.isReady) : false;
    const canStart = isHost && allReady && (roomState?.players.length ?? 0) >= 2;

    return (
        <div style={{
            minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'radial-gradient(ellipse at 50% 30%, rgba(139,92,246,0.1), transparent 60%), var(--bg-primary)',
        }}>
            <div className="panel" style={{ width: 500, padding: 32 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                    <h2 style={{ margin: 0, fontSize: 22 }}>🏰 {roomState?.roomId ? `Room` : 'Waiting...'}</h2>
                    <button className="btn btn-secondary" onClick={handleLeave} style={{ fontSize: 13, padding: '6px 14px' }}>
                        ← Leave
                    </button>
                </div>

                {error && (
                    <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid var(--danger)', borderRadius: 8, padding: '8px 14px', marginBottom: 16, color: '#fca5a5', fontSize: 13 }}>
                        {error}
                    </div>
                )}

                {/* Config */}
                {roomState && (
                    <div style={{ display: 'flex', gap: 12, marginBottom: 20, fontSize: 13, color: 'var(--text-secondary)' }}>
                        <span>👥 Max {roomState.config.maxPlayers}</span>
                        <span>⏱️ {roomState.config.turnTimeoutSeconds}s/turn</span>
                    </div>
                )}

                {/* Player List */}
                <div style={{ marginBottom: 24 }}>
                    {roomState?.players.map(player => (
                        <div key={player.id} style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            padding: '12px 16px', borderRadius: 8,
                            background: player.id === playerId ? 'rgba(139,92,246,0.1)' : 'var(--bg-primary)',
                            border: `1px solid ${player.id === playerId ? 'var(--accent)' : 'var(--border)'}`,
                            marginBottom: 8,
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <div style={{
                                    width: 8, height: 8, borderRadius: '50%',
                                    background: player.isConnected ? 'var(--success)' : 'var(--danger)',
                                }} />
                                <span style={{ fontWeight: 600 }}>{player.name}</span>
                                {player.isHost && (
                                    <span style={{ fontSize: 11, color: 'var(--warning)', fontWeight: 600 }}>HOST</span>
                                )}
                                {player.isBot && (
                                    <span style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600 }}>BOT</span>
                                )}
                            </div>
                            <span style={{
                                fontSize: 12, fontWeight: 600,
                                color: player.isReady ? 'var(--success)' : 'var(--text-muted)',
                            }}>
                                {player.isReady ? '✓ READY' : 'NOT READY'}
                            </span>
                        </div>
                    ))}

                    {/* Empty slots — show Add Bot for host */}
                    {roomState && Array.from({ length: roomState.config.maxPlayers - roomState.players.length }).map((_, i) => (
                        <div key={`empty-${i}`} style={{
                            padding: '12px 16px', borderRadius: 8,
                            background: 'var(--bg-primary)', border: '1px dashed var(--border)',
                            marginBottom: 8, color: 'var(--text-muted)', fontSize: 13,
                            textAlign: 'center',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                        }}>
                            {isHost ? (
                                <button onClick={handleAddBot} style={{
                                    background: 'none', border: 'none', color: 'var(--accent)',
                                    cursor: 'pointer', fontSize: 13, fontWeight: 600,
                                }}>
                                    🤖 + Add Bot
                                </button>
                            ) : (
                                'Waiting for player...'
                            )}
                        </div>
                    ))}
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: 12 }}>
                    <button
                        className={`btn ${me?.isReady ? 'btn-secondary' : 'btn-success'}`}
                        onClick={() => setReady(!me?.isReady)}
                        style={{ flex: 1 }}
                    >
                        {me?.isReady ? '✕ Unready' : '✓ Ready'}
                    </button>

                    {isHost && (
                        <button
                            className="btn btn-primary"
                            onClick={handleStart}
                            disabled={!canStart}
                            style={{ flex: 1 }}
                        >
                            🚀 Start Game
                        </button>
                    )}
                </div>

                {isHost && !canStart && (
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', marginTop: 12, marginBottom: 0 }}>
                        {(roomState?.players.length ?? 0) < 2
                            ? 'Need at least 2 players to start'
                            : 'All players must be ready'}
                    </p>
                )}
            </div>
        </div>
    );
}
