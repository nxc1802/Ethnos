'use client';

import { useGameStore } from '@/lib/store';
import { useRouter } from 'next/navigation';

const PLAYER_COLORS = ['#f97316', '#3b82f6', '#22c55e', '#a855f7', '#ef4444', '#eab308'];

export default function GameOverModal() {
    const { gameState, gameEvents, resetGame } = useGameStore();
    const router = useRouter();

    const gameOverEvent = gameEvents.find(e => e.type === 'game_over');
    if (!gameOverEvent) return null;

    const rankings = gameOverEvent.data?.rankings || gameState?.players || [];

    const handleReturn = () => {
        resetGame();
        router.push('/');
    };

    return (
        <div style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200,
            backdropFilter: 'blur(4px)',
        }}>
            <div className="panel glow-purple" style={{
                width: 480, padding: 32, textAlign: 'center',
            }}>
                <div style={{ fontSize: 48, marginBottom: 8 }}>🏆</div>
                <h2 style={{ margin: '0 0 24px', fontSize: 26, fontWeight: 800 }}>Game Over!</h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 24 }}>
                    {rankings.map((player: any, i: number) => (
                        <div key={player.id || i} style={{
                            display: 'flex', alignItems: 'center', gap: 12,
                            padding: '12px 16px', borderRadius: 8,
                            background: i === 0 ? 'rgba(245,158,11,0.12)' : 'var(--bg-primary)',
                            border: i === 0 ? '1px solid var(--warning)' : '1px solid var(--border)',
                        }}>
                            <div style={{
                                fontSize: 20, fontWeight: 800, width: 32,
                                color: i === 0 ? 'var(--warning)' : i === 1 ? '#94a3b8' : '#9ca3af',
                            }}>
                                {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                            </div>

                            <div style={{
                                width: 4, height: 28, borderRadius: 2,
                                background: PLAYER_COLORS[i] || '#666',
                            }} />

                            <div style={{ flex: 1, textAlign: 'left' }}>
                                <div style={{ fontWeight: 700, fontSize: 15 }}>{player.name}</div>
                            </div>

                            <div style={{
                                fontSize: 22, fontWeight: 800,
                                color: i === 0 ? 'var(--warning)' : 'var(--text-primary)',
                            }}>
                                {player.gloryPoints ?? player.glory ?? '?'}
                            </div>
                        </div>
                    ))}
                </div>

                <button className="btn btn-primary" onClick={handleReturn}
                    style={{ width: '100%', justifyContent: 'center', fontSize: 15, padding: '12px 20px' }}
                >
                    🏰 Return to Lobby
                </button>
            </div>
        </div>
    );
}
