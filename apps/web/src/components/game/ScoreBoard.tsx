'use client';

import { useGameStore } from '@/lib/store';

const PLAYER_COLORS = ['#f97316', '#3b82f6', '#22c55e', '#a855f7', '#ef4444', '#eab308'];

export default function ScoreBoard() {
    const { gameState, gamePlayerId, currentTurnPlayerId, turnTimerSeconds } = useGameStore();
    if (!gameState) return null;

    return (
        <div className="panel" style={{ height: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)' }}>
                    📊 Scoreboard
                </h3>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Age {gameState.currentAge}/{gameState.totalAges} • Turn {gameState.turnNumber}
                </div>
            </div>

            {/* Turn timer */}
            {turnTimerSeconds > 0 && (
                <div style={{
                    marginBottom: 12, padding: '6px 0', borderRadius: 4,
                    textAlign: 'center', fontSize: 13, fontWeight: 700,
                    color: turnTimerSeconds <= 10 ? 'var(--danger)' : 'var(--text-primary)',
                    background: turnTimerSeconds <= 10 ? 'rgba(239,68,68,0.1)' : 'var(--bg-primary)',
                }}>
                    ⏱️ {turnTimerSeconds}s
                </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {gameState.players.map((player, i) => {
                    const isCurrentTurn = player.id === currentTurnPlayerId;
                    const isMe = player.id === gamePlayerId;

                    return (
                        <div key={player.id} style={{
                            display: 'flex', alignItems: 'center', gap: 8,
                            padding: '8px 10px', borderRadius: 6,
                            background: isCurrentTurn ? 'rgba(139,92,246,0.12)' : 'var(--bg-primary)',
                            border: `1px solid ${isCurrentTurn ? 'var(--accent)' : 'transparent'}`,
                            transition: 'all 0.2s',
                        }}>
                            {/* Player color indicator */}
                            <div style={{
                                width: 4, height: 28, borderRadius: 2,
                                background: PLAYER_COLORS[i] || '#666',
                            }} />

                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{
                                    fontSize: 13, fontWeight: 600,
                                    display: 'flex', alignItems: 'center', gap: 6,
                                }}>
                                    {isCurrentTurn && <span style={{ fontSize: 10 }}>▶</span>}
                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {player.name}
                                    </span>
                                    {isMe && <span style={{ fontSize: 10, color: 'var(--accent)' }}>(you)</span>}
                                </div>
                                <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', gap: 8 }}>
                                    <span>🃏 {player.handSize}</span>
                                    <span>📜 {player.playedBands?.length || 0} bands</span>
                                </div>
                            </div>

                            <div style={{
                                fontSize: 18, fontWeight: 800, color: 'var(--warning)',
                                minWidth: 40, textAlign: 'right',
                            }}>
                                {player.gloryPoints}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
