'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useGameStore } from '@/lib/store';
import KingdomMap from '@/components/game/KingdomMap';
import PlayerHand from '@/components/game/PlayerHand';
import MarketArea from '@/components/game/MarketArea';
import ScoreBoard from '@/components/game/ScoreBoard';
import ActionPanel from '@/components/game/ActionPanel';
import GameOverModal from '@/components/game/GameOverModal';

export default function GamePage() {
    const params = useParams();
    const router = useRouter();
    const roomId = params.id as string;
    const { gameState, gameEvents, resetGame } = useGameStore();

    // Redirect if no game state
    useEffect(() => {
        if (!gameState) {
            // Brief delay to allow state to arrive
            const t = setTimeout(() => {
                const state = useGameStore.getState().gameState;
                if (!state) router.push('/');
            }, 2000);
            return () => clearTimeout(t);
        }
    }, [gameState, router]);

    const hasGameOver = gameEvents.some(e => e.type === 'game_over');

    if (!gameState) {
        return (
            <div style={{
                minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'var(--bg-primary)',
            }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>
                    <p style={{ color: 'var(--text-muted)' }}>Loading game...</p>
                </div>
            </div>
        );
    }

    return (
        <div style={{
            minHeight: '100vh', display: 'flex', flexDirection: 'column',
            background: 'var(--bg-primary)', padding: 12, gap: 12,
        }}>
            {/* Header Bar */}
            <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '4px 8px',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: 16, fontWeight: 800 }}>⚔️ ETHNOS</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        Room: {roomId.substring(0, 6)}
                    </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        Tribes: {gameState.tribesInGame?.map(t => t.substring(0, 3)).join(', ')}
                    </span>
                </div>
            </div>

            {/* Main Layout: Top = Map + Scoreboard, Middle = Market, Bottom = Hand + Actions */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* Top Row: Kingdoms + Scoreboard */}
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12, minHeight: 0 }}>
                    <KingdomMap />
                    <ScoreBoard />
                </div>

                {/* Middle: Market */}
                <MarketArea />

                {/* Bottom: Action Panel + Hand */}
                <ActionPanel />
                <PlayerHand />
            </div>

            {/* Game Over Modal */}
            {hasGameOver && <GameOverModal />}
        </div>
    );
}
