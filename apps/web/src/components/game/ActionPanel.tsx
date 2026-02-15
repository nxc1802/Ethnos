'use client';

import { useGameStore } from '@/lib/store';
import { useSocketActions } from '@/lib/hooks';

export default function ActionPanel() {
    const {
        gamePlayerId, currentTurnPlayerId, selectedCardIds, selectedLeaderId,
        validActions, clearSelection,
    } = useGameStore();
    const { sendAction } = useSocketActions();

    const isMyTurn = gamePlayerId === currentTurnPlayerId;

    const handlePlayBand = () => {
        if (!selectedLeaderId || selectedCardIds.length === 0) return;

        sendAction({
            type: 'PLAY_BAND',
            cardIds: selectedCardIds,
            leaderId: selectedLeaderId,
        }, (success, error) => {
            if (success) clearSelection();
            else console.error('Play band error:', error);
        });
    };

    const canPlayBand = isMyTurn && selectedCardIds.length > 0 && selectedLeaderId !== null;

    if (!isMyTurn) {
        return (
            <div className="panel" style={{ textAlign: 'center', padding: '12px 16px' }}>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    ⏳ Waiting for other player&apos;s turn...
                </span>
            </div>
        );
    }

    return (
        <div className="panel" style={{ padding: '12px 16px' }}>
            <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12,
            }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent)' }}>
                    ▶ Your Turn — Recruit a card or play a band
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                    {selectedCardIds.length > 0 && (
                        <button className="btn btn-secondary" onClick={clearSelection}
                            style={{ fontSize: 12, padding: '6px 14px' }}
                        >
                            ✕ Clear
                        </button>
                    )}

                    <button
                        className="btn btn-success"
                        onClick={handlePlayBand}
                        disabled={!canPlayBand}
                        style={{ fontSize: 12, padding: '6px 18px' }}
                    >
                        ⚔️ Play Band ({selectedCardIds.length})
                    </button>
                </div>
            </div>

            {selectedCardIds.length > 0 && !selectedLeaderId && (
                <div style={{
                    marginTop: 8, fontSize: 12, color: 'var(--warning)',
                    background: 'rgba(245,158,11,0.1)', padding: '6px 10px', borderRadius: 6,
                }}>
                    ★ Click the star on a selected card to choose your band leader
                </div>
            )}
        </div>
    );
}
