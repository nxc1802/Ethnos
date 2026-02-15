'use client';

import { useGameStore } from '@/lib/store';
import AllyCard from './AllyCard';
import { useSocketActions } from '@/lib/hooks';

export default function MarketArea() {
    const { gameState } = useGameStore();
    const { sendAction } = useSocketActions();
    if (!gameState) return null;

    const market = gameState.market || [];

    const handleRecruitFromMarket = (cardId: string) => {
        sendAction({ type: 'RECRUIT', source: 'MARKET', cardId });
    };

    const handleRecruitFromDeck = () => {
        sendAction({ type: 'RECRUIT', source: 'DECK' });
    };

    return (
        <div className="panel">
            <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10,
            }}>
                <h3 style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)' }}>
                    🎴 Market ({market.length})
                </h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        Deck: {gameState.deckSize} | 🐉 {gameState.dragonCardsRevealed}/{gameState.dragonThreshold}
                    </span>
                    <button className="btn btn-secondary" onClick={handleRecruitFromDeck}
                        style={{ fontSize: 12, padding: '6px 14px' }}
                    >
                        Draw from Deck
                    </button>
                </div>
            </div>

            {market.length === 0 ? (
                <div style={{ padding: 16, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    Market is empty
                </div>
            ) : (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {market.map(card => (
                        <AllyCard
                            key={card.id}
                            card={card}
                            size="sm"
                            onClick={() => handleRecruitFromMarket(card.id)}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
