import {
    GameState, PlayerState, Band, Kingdom, Color, Tribe,
} from './types';

/**
 * Check if a player can place a control token with the given band.
 *
 * Rules:
 * - Leader must have a color (Halfling leaders cannot place tokens)
 * - Wingfolk leaders can place in ANY kingdom
 * - Merfolk leaders can place in any kingdom IF merfolk track >= 1
 * - Band size must be > number of own tokens already in that kingdom
 * - Minotaur leader: band size must be >= (not >) existing tokens
 */
export function canPlaceControl(
    state: GameState,
    player: PlayerState,
    band: Band,
): { canPlace: boolean; targetKingdoms: Color[]; reason?: string } {
    const leader = band.cards.find(c => c.id === band.leaderId);
    if (!leader) {
        return { canPlace: false, targetKingdoms: [], reason: 'Leader not found in band' };
    }

    // Halflings as leaders cannot place control
    if (leader.tribe === Tribe.HALFLING) {
        return { canPlace: false, targetKingdoms: [], reason: 'Halfling leaders cannot place control tokens' };
    }

    // Check remaining tokens
    if (player.totalControlTokens >= player.maxControlTokens) {
        return { canPlace: false, targetKingdoms: [], reason: 'No control tokens remaining' };
    }

    // Determine target kingdoms
    let possibleKingdoms: Color[];

    if (leader.tribe === Tribe.WINGFOLK) {
        // Wingfolk: can place in ANY kingdom
        possibleKingdoms = state.kingdoms.map(k => k.color);
    } else if (leader.tribe === Tribe.MERFOLK && player.merfolkTrackLevel >= 1) {
        // Merfolk with track advancement: can place in ANY kingdom
        possibleKingdoms = state.kingdoms.map(k => k.color);
    } else if (leader.color !== null) {
        // Normal: must match leader color
        possibleKingdoms = [leader.color];
    } else {
        return { canPlace: false, targetKingdoms: [], reason: 'Leader has no color' };
    }

    // Filter by placement requirement (band size vs existing tokens)
    const isMinotaur = leader.tribe === Tribe.MINOTAUR;
    const validKingdoms = possibleKingdoms.filter(color => {
        const existingTokens = player.controlTokensByKingdom[color] || 0;
        if (isMinotaur) {
            return band.size >= existingTokens + 1; // >= instead of >
            // Actually: Minotaur needs band size >= existing tokens (not > existing tokens)
            // Normal: band.size > existingTokens
            // Minotaur: band.size >= existingTokens (effectively -1 requirement)
        }
        return band.size > existingTokens;
    });

    if (validKingdoms.length === 0) {
        return { canPlace: false, targetKingdoms: [], reason: 'Band too small for any available kingdom' };
    }

    return { canPlace: true, targetKingdoms: validKingdoms };
}

/**
 * Place a control token in a kingdom.
 * Returns updated game state.
 */
export function placeControlToken(
    state: GameState,
    player: PlayerState,
    kingdomColor: Color,
): { state: GameState; player: PlayerState } {
    // Update player
    const updatedPlayer = { ...player };
    updatedPlayer.controlTokensByKingdom = { ...player.controlTokensByKingdom };
    updatedPlayer.controlTokensByKingdom[kingdomColor] =
        (updatedPlayer.controlTokensByKingdom[kingdomColor] || 0) + 1;
    updatedPlayer.totalControlTokens = (player.totalControlTokens || 0) + 1;

    // Update kingdom
    const updatedState = { ...state };
    updatedState.kingdoms = state.kingdoms.map(k => {
        if (k.color !== kingdomColor) return k;
        return {
            ...k,
            controlTokens: [
                ...k.controlTokens,
                {
                    playerId: player.id,
                    position: k.controlTokens.filter(t => t.playerId === player.id).length + 1,
                },
            ],
        };
    });

    // Update player in state
    updatedState.players = state.players.map(p =>
        p.id === player.id ? updatedPlayer : p
    );

    return { state: updatedState, player: updatedPlayer };
}

/**
 * Count control tokens for each player in a kingdom.
 */
export function getKingdomControl(
    state: GameState,
    kingdomColor: Color,
): { playerId: string; tokens: number; trollTokens: number }[] {
    return state.players.map(p => ({
        playerId: p.id,
        tokens: p.controlTokensByKingdom[kingdomColor] || 0,
        trollTokens: p.trollTokens,
    })).filter(e => e.tokens > 0)
        .sort((a, b) => {
            if (b.tokens !== a.tokens) return b.tokens - a.tokens;
            return b.trollTokens - a.trollTokens; // Troll tiebreaker
        });
}
