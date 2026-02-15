'use client';

import { useGameStore } from '@/lib/store';

const KINGDOM_NAMES: Record<string, string> = {
    RED: 'Crimson Peaks', BLUE: 'Azure Coast', GREEN: 'Emerald Forest',
    ORANGE: 'Amber Desert', PURPLE: 'Violet Highlands', GRAY: 'Iron Marshes',
};

const COLOR_HEX: Record<string, string> = {
    RED: '#ef4444', BLUE: '#3b82f6', GREEN: '#22c55e',
    ORANGE: '#f97316', PURPLE: '#a855f7', GRAY: '#9ca3af',
};

const PLAYER_COLORS = ['#f97316', '#3b82f6', '#22c55e', '#a855f7', '#ef4444', '#eab308'];

export default function KingdomMap() {
    const gameState = useGameStore(s => s.gameState);
    if (!gameState) return null;

    return (
        <div className="panel" style={{ height: '100%' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 14, color: 'var(--text-secondary)' }}>
                🏰 Kingdoms
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                {gameState.kingdoms.map((kingdom) => (
                    <div key={kingdom.color} style={{
                        borderRadius: 8, padding: 10,
                        background: `${COLOR_HEX[kingdom.color] || '#666'}11`,
                        border: `1px solid ${COLOR_HEX[kingdom.color] || '#666'}44`,
                    }}>
                        <div style={{
                            fontSize: 12, fontWeight: 700,
                            color: COLOR_HEX[kingdom.color] || '#666',
                            marginBottom: 6,
                        }}>
                            {kingdom.name || KINGDOM_NAMES[kingdom.color] || kingdom.color}
                        </div>

                        {/* Glory tokens */}
                        <div style={{ display: 'flex', gap: 3, marginBottom: 8, flexWrap: 'wrap' }}>
                            {kingdom.gloryTokens.map((g, i) => (
                                <span key={i} style={{
                                    fontSize: 10, fontWeight: 600, padding: '1px 5px',
                                    borderRadius: 4, background: 'var(--bg-primary)',
                                    color: i === (gameState.currentAge - 1) ? 'var(--warning)' : 'var(--text-muted)',
                                    border: i === (gameState.currentAge - 1) ? '1px solid var(--warning)' : '1px solid var(--border)',
                                }}>
                                    {g}
                                </span>
                            ))}
                        </div>

                        {/* Control tokens */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            {kingdom.controlTokens
                                .filter(ct => ct.count > 0)
                                .map((ct, i) => {
                                    const playerIdx = gameState.players.findIndex(p => p.id === ct.playerId);
                                    return (
                                        <div key={ct.playerId} style={{
                                            display: 'flex', alignItems: 'center', gap: 4, fontSize: 10,
                                        }}>
                                            <div style={{
                                                width: 8, height: 8, borderRadius: 2,
                                                background: PLAYER_COLORS[playerIdx] || '#666',
                                            }} />
                                            <span style={{ color: 'var(--text-secondary)' }}>
                                                {gameState.players[playerIdx]?.name.substring(0, 6) || '?'}
                                            </span>
                                            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>×{ct.count}</span>
                                        </div>
                                    );
                                })}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
