import {
    GameState, PlayerState, Kingdom, Color, Tribe, Band,
    GloryBreakdown, ScoringResult, PlayerScoring,
    BAND_GLORY_TABLE, GIANT_GLORY_TABLE, ORC_GLORY_TABLE,
    GameEvent,
} from './types';
import { getKingdomControl } from './ControlManager';

/**
 * Score an entire age: kingdom glory + band glory + tribe bonuses.
 */
export function scoreAge(state: GameState): ScoringResult {
    const playerScores: PlayerScoring[] = [];

    for (const player of state.players) {
        let totalGlory = 0;
        const breakdown: GloryBreakdown[] = [];

        // 1. Kingdom Glory
        for (const kingdom of state.kingdoms) {
            const glory = scoreKingdomForPlayer(state, kingdom, player);
            if (glory > 0) {
                totalGlory += glory;
                breakdown.push({
                    age: state.currentAge,
                    source: 'kingdom',
                    kingdom: kingdom.color,
                    points: glory,
                    description: `${kingdom.name}: ${glory} Glory`,
                });
            }
        }

        // 2. Band Glory
        const ageBands = player.playedBands.filter(b => b.age === state.currentAge);
        for (const band of ageBands) {
            const bandGlory = scoreBand(band);
            totalGlory += bandGlory;
            breakdown.push({
                age: state.currentAge,
                source: 'band',
                bandId: band.id,
                points: bandGlory,
                description: `Band of ${band.size} (${band.leaderTribe}): ${bandGlory} Glory`,
            });
        }

        // 3. Giant Token Bonus
        if (player.hasGiantToken && state.tribesInGame.includes(Tribe.GIANT)) {
            const giantGlory = scoreGiantBonus(player.giantLargestBandSize);
            if (giantGlory > 0) {
                totalGlory += giantGlory;
                breakdown.push({
                    age: state.currentAge,
                    source: 'giant',
                    points: giantGlory,
                    description: `Giant Token (band size ${player.giantLargestBandSize}): ${giantGlory} Glory`,
                });
            }
        }

        // 4. Orc Token Bonus
        if (player.orcTokens > 0 && state.tribesInGame.includes(Tribe.ORC)) {
            const orcGlory = scoreOrcBonus(player.orcTokens);
            if (orcGlory > 0) {
                totalGlory += orcGlory;
                breakdown.push({
                    age: state.currentAge,
                    source: 'orc',
                    points: orcGlory,
                    description: `Orc Tokens (${player.orcTokens}): ${orcGlory} Glory`,
                });
            }
        }

        playerScores.push({
            playerId: player.id,
            totalGlory,
            breakdown,
        });
    }

    return { playerScores };
}

/**
 * Score a kingdom for a specific player at end of current age.
 *
 * Age 1: only #1 scores (tier I token)
 * Age 2: #1 scores tier II, #2 scores tier I
 * Age 3: #1 scores tier III, #2 scores tier II, #3 scores tier I
 *
 * Ties: sum glory of tied positions, divide equally (round down).
 * Troll tokens break ties.
 */
export function scoreKingdomForPlayer(
    state: GameState,
    kingdom: Kingdom,
    player: PlayerState,
): number {
    const ranking = getKingdomControl(state, kingdom.color);

    if (ranking.length === 0) return 0;

    // Find player's position
    const playerEntry = ranking.find(r => r.playerId === player.id);
    if (!playerEntry || playerEntry.tokens === 0) return 0;

    const maxPositions = state.currentAge; // 1, 2, or 3

    // Assign glory considering ties
    return calculatePositionalGlory(ranking, player.id, kingdom, maxPositions);
}

/**
 * Calculate glory for a player in a kingdom, handling ties.
 */
function calculatePositionalGlory(
    ranking: { playerId: string; tokens: number; trollTokens: number }[],
    playerId: string,
    kingdom: Kingdom,
    maxPositions: number,
): number {
    // Glory tokens indexed: [0]=tier I, [1]=tier II, [2]=tier III
    // Position 0 (1st) gets highest available tier for the age
    const gloryValues = getGloryValuesForAge(kingdom, maxPositions);

    let position = 0;
    let i = 0;

    while (i < ranking.length) {
        // Find group of tied players at this token count
        const currentTokens = ranking[i].tokens;
        const currentTrolls = ranking[i].trollTokens;
        const tiedGroup: string[] = [];

        // Players with same tokens AND same trolls are truly tied
        // Players with same tokens but different trolls are ordered by trolls
        let j = i;
        while (j < ranking.length && ranking[j].tokens === currentTokens) {
            // Check if this sub-group has same troll count
            tiedGroup.push(ranking[j].playerId);
            j++;
        }

        // Check if there are actual ties (same tokens AND same trolls)
        const subGroups = groupByTrolls(ranking.slice(i, j));

        for (const subGroup of subGroups) {
            if (position >= maxPositions) break;

            if (subGroup.length === 1) {
                // No tie — single player gets this position's glory
                if (subGroup[0] === playerId) {
                    return position < gloryValues.length ? gloryValues[position] : 0;
                }
                position++;
            } else {
                // Tied — sum glory of all tied positions, divide equally
                let tiedGlory = 0;
                for (let k = 0; k < subGroup.length && (position + k) < maxPositions; k++) {
                    const pos = position + k;
                    if (pos < gloryValues.length) {
                        tiedGlory += gloryValues[pos];
                    }
                }
                const perPlayer = Math.floor(tiedGlory / subGroup.length);

                if (subGroup.includes(playerId)) {
                    return perPlayer;
                }
                position += subGroup.length;
            }
        }

        i = j;
    }

    return 0;
}

/**
 * Group player IDs by troll token count (within a tied-token group).
 */
function groupByTrolls(
    ranking: { playerId: string; tokens: number; trollTokens: number }[],
): string[][] {
    const groups: Map<number, string[]> = new Map();

    for (const entry of ranking) {
        const group = groups.get(entry.trollTokens) || [];
        group.push(entry.playerId);
        groups.set(entry.trollTokens, group);
    }

    // Return sorted by troll count descending (most trolls = better position)
    return Array.from(groups.entries())
        .sort((a, b) => b[0] - a[0])
        .map(([, playerIds]) => playerIds);
}

/**
 * Get glory values for each position based on current age.
 * Returns array where index 0 = 1st place glory, etc.
 */
function getGloryValuesForAge(kingdom: Kingdom, age: number): number[] {
    // kingdom.gloryTokens = [tier I, tier II, tier III]
    // Age 1: [tier I]
    // Age 2: [tier II, tier I]
    // Age 3: [tier III, tier II, tier I]
    const result: number[] = [];
    for (let i = age - 1; i >= 0; i--) {
        result.push(kingdom.gloryTokens[i]);
    }
    return result;
}

/**
 * Score a single band's glory.
 * Handles Dwarf leader bonus (+1 effective size).
 */
export function scoreBand(band: Band): number {
    let effectiveSize = band.size;

    // Dwarf leader: +1 effective size for scoring
    if (band.leaderTribe === Tribe.DWARF) {
        effectiveSize += 1;
    }

    const cappedSize = Math.min(effectiveSize, 6);
    return BAND_GLORY_TABLE[cappedSize] ?? 15;
}

/**
 * Score Giant bonus based on largest giant-led band size.
 */
export function scoreGiantBonus(bandSize: number): number {
    const cappedSize = Math.min(bandSize, 6);
    return GIANT_GLORY_TABLE[cappedSize] ?? 21;
}

/**
 * Score Orc bonus based on orc tokens accumulated this age.
 */
export function scoreOrcBonus(orcTokens: number): number {
    const cappedTokens = Math.min(orcTokens, 4);
    return ORC_GLORY_TABLE[cappedTokens] ?? 10;
}

/**
 * Apply scoring results to game state — add glory to each player.
 */
export function applyScoringToState(state: GameState, scoring: ScoringResult): GameState {
    const updatedState = { ...state };
    updatedState.players = state.players.map(player => {
        const playerScore = scoring.playerScores.find(ps => ps.playerId === player.id);
        if (!playerScore) return player;

        return {
            ...player,
            gloryPoints: player.gloryPoints + playerScore.totalGlory,
            gloryHistory: [...player.gloryHistory, ...playerScore.breakdown],
        };
    });

    return updatedState;
}

/**
 * Determine the winner of the game.
 * Tiebreaker: most control tokens on the map.
 */
export function determineWinner(state: GameState): PlayerState {
    const sorted = [...state.players].sort((a, b) => {
        if (b.gloryPoints !== a.gloryPoints) return b.gloryPoints - a.gloryPoints;
        return b.totalControlTokens - a.totalControlTokens;
    });
    return sorted[0];
}

/**
 * Get final rankings.
 */
export function getFinalRankings(state: GameState): { player: PlayerState; rank: number }[] {
    const sorted = [...state.players].sort((a, b) => {
        if (b.gloryPoints !== a.gloryPoints) return b.gloryPoints - a.gloryPoints;
        return b.totalControlTokens - a.totalControlTokens;
    });

    return sorted.map((player, index) => ({
        player,
        rank: index + 1,
    }));
}
