import {
    GameState, PlayerState, Band, Kingdom, Color, Clan,
} from './types';

/**
 * Check if a player can place a control token with the given band.
 *
 * V2 Rules:
 * - All leaders have colors (Dog included) — so all leaders CAN place control
 * - Deer leaders can place in ANY kingdom (wild color)
 * - Koi leaders can place in any kingdom IF koi board level >= 1
 * - Band size must be > number of own tokens already in that kingdom
 * - Tiger leader: leader counts as 2 → effectively band.size + 1 for placement check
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

    // Check remaining tokens
    if (player.totalControlTokens >= player.maxControlTokens) {
        return { canPlace: false, targetKingdoms: [], reason: 'No control tokens remaining' };
    }

    // Determine target kingdoms
    let possibleKingdoms: Color[];

    if (leader.tribe === Clan.DEER) {
        // Deer: can place in ANY kingdom (wild color)
        possibleKingdoms = state.kingdoms.map(k => k.color);
    } else if (leader.tribe === Clan.KOI && player.koiBoardLevel >= 1) {
        // Koi with board advancement: can place in ANY kingdom
        possibleKingdoms = state.kingdoms.map(k => k.color);
    } else if (leader.color !== null) {
        // Normal: must match leader color
        possibleKingdoms = [leader.color];
    } else {
        return { canPlace: false, targetKingdoms: [], reason: 'Leader has no color' };
    }

    // Filter by placement requirement (band size vs existing tokens)
    const isTiger = leader.tribe === Clan.TIGER;
    const effectiveBandSize = isTiger ? band.size + 1 : band.size; // Tiger: leader counts as 2

    const validKingdoms = possibleKingdoms.filter(color => {
        const existingTokens = player.controlTokensByKingdom[color] || 0;
        return effectiveBandSize > existingTokens;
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
 * V2: Fox tokens break ties (by total value, not count).
 */
export function getKingdomControl(
    state: GameState,
    kingdomColor: Color,
): { playerId: string; tokens: number; foxTokenValue: number }[] {
    return state.players.map(p => ({
        playerId: p.id,
        tokens: p.controlTokensByKingdom[kingdomColor] || 0,
        foxTokenValue: p.foxTokens.reduce((sum, v) => sum + v, 0), // Fox: total value as tiebreaker
    })).filter(e => e.tokens > 0)
        .sort((a, b) => {
            if (b.tokens !== a.tokens) return b.tokens - a.tokens;
            return b.foxTokenValue - a.foxTokenValue; // Fox tiebreaker (total value)
        });
}
