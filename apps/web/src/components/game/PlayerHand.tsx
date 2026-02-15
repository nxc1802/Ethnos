'use client';

import { useGameStore } from '@/lib/store';
import AllyCard from './AllyCard';

export default function PlayerHand() {
    const { gameState, selectedCardIds, selectedLeaderId, toggleCardSelection, setSelectedLeader } = useGameStore();
    if (!gameState) return null;

    const hand = gameState.hand || [];

    return (
        <div className="panel" style={{ width: '100%' }}>
            <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10,
            }}>
                <h3 style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)' }}>
                    🃏 Your Hand ({hand.length})
                </h3>
                {selectedCardIds.length > 0 && (
                    <span style={{ fontSize: 12, color: 'var(--accent)' }}>
                        {selectedCardIds.length} selected
                        {selectedLeaderId && ' • Leader ★'}
                    </span>
                )}
            </div>

            {hand.length === 0 ? (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No cards in hand
                </div>
            ) : (
                <div style={{
                    display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center',
                    paddingTop: 10, paddingBottom: 4,
                }}>
                    {hand.map(card => (
                        <div key={card.id} style={{ position: 'relative' }}>
                            <AllyCard
                                card={card}
                                isSelected={selectedCardIds.includes(card.id)}
                                isLeader={selectedLeaderId === card.id}
                                onClick={() => toggleCardSelection(card.id)}
                            />
                            {selectedCardIds.includes(card.id) && (
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedLeader(selectedLeaderId === card.id ? null : card.id);
                                    }}
                                    style={{
                                        position: 'absolute', top: -6, right: -6,
                                        width: 20, height: 20, borderRadius: '50%',
                                        background: selectedLeaderId === card.id ? 'var(--warning)' : 'var(--bg-primary)',
                                        border: `1px solid ${selectedLeaderId === card.id ? 'var(--warning)' : 'var(--border)'}`,
                                        color: 'white', fontSize: 10, cursor: 'pointer',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    }}
                                    title="Set as leader"
                                >
                                    ★
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
