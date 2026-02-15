import { AllyCard, Clan, Color } from './types';

/**
 * Check if a set of cards forms a valid band.
 *
 * Rules:
 * - Minimum 1 card
 * - ALL cards must share the same Clan, OR
 * - ALL cards must share the same Color (region)
 * - Merchant cards act as wild for CLAN matching (but NOT color matching)
 * - Must have at least 1 non-Merchant card (can't make all-Merchant band)
 */
export function isValidBand(cards: AllyCard[]): boolean {
    if (cards.length === 0) return false;

    const merchants = cards.filter(c => c.tribe === Clan.MERCHANT);
    const nonMerchants = cards.filter(c => c.tribe !== Clan.MERCHANT);

    // Must have at least 1 non-merchant to define the band
    if (nonMerchants.length === 0) return false;

    // Check: all non-merchant cards same clan?
    const clans = new Set(nonMerchants.map(c => c.tribe));
    if (clans.size === 1) return true;

    // Check: all cards same color? (Merchants must also match color for color-bands)
    const allColors = cards.map(c => c.color).filter((c): c is Color => c !== null);
    if (allColors.length === cards.length) {
        const uniqueColors = new Set(allColors);
        if (uniqueColors.size === 1) return true;
    }

    return false;
}

/**
 * Get the effective clan of a band.
 * For clan-based bands: the common clan of non-merchant cards.
 * For color-based bands: returns null (clan is defined by the leader).
 */
export function getBandTribe(cards: AllyCard[]): Clan | null {
    const nonMerchants = cards.filter(c => c.tribe !== Clan.MERCHANT);
    if (nonMerchants.length === 0) return null;

    const clans = new Set(nonMerchants.map(c => c.tribe));
    if (clans.size === 1) return nonMerchants[0].tribe;

    return null; // Color-based band — clan determined by leader
}

/**
 * Get the effective color of a band.
 * For color-based bands: the common color.
 * For clan-based bands: returns null (color is defined by the leader).
 */
export function getBandColor(cards: AllyCard[]): Color | null {
    const allColors = cards.map(c => c.color).filter((c): c is Color => c !== null);
    if (allColors.length === cards.length) {
        const uniqueColors = new Set(allColors);
        if (uniqueColors.size === 1) return allColors[0];
    }
    return null;
}

/**
 * Find all valid band combinations from a hand.
 * Returns arrays of cards that form valid bands.
 *
 * Strategy: Group by clan and by color, then generate combinations.
 */
export function findAllValidBands(hand: AllyCard[]): AllyCard[][] {
    const validBands: AllyCard[][] = [];
    const seen = new Set<string>();

    // 1. Clan-based bands
    const clanGroups = groupByClan(hand);
    const merchants = hand.filter(c => c.tribe === Clan.MERCHANT);

    for (const [clan, cards] of Object.entries(clanGroups)) {
        if (clan === Clan.MERCHANT) continue;

        const availableCards = [...cards, ...merchants];
        // Generate all subsets (min size 1, must include at least 1 non-merchant)
        const subsets = generateSubsets(availableCards, 1);
        for (const subset of subsets) {
            if (subset.some(c => c.tribe !== Clan.MERCHANT) && isValidBand(subset)) {
                const key = subset.map(c => c.id).sort().join(',');
                if (!seen.has(key)) {
                    seen.add(key);
                    validBands.push(subset);
                }
            }
        }
    }

    // 2. Color-based bands
    const colorGroups = groupByColor(hand);
    for (const [, cards] of Object.entries(colorGroups)) {
        const subsets = generateSubsets(cards, 1);
        for (const subset of subsets) {
            if (isValidBand(subset)) {
                const key = subset.map(c => c.id).sort().join(',');
                if (!seen.has(key)) {
                    seen.add(key);
                    validBands.push(subset);
                }
            }
        }
    }

    return validBands;
}

/**
 * Find valid leaders for a given band.
 * Any card in the band can be the leader.
 */
export function findValidLeaders(band: AllyCard[]): AllyCard[] {
    return [...band]; // Any card can lead
}

// ============================================================
// Helper functions
// ============================================================

function groupByClan(cards: AllyCard[]): Record<string, AllyCard[]> {
    const groups: Record<string, AllyCard[]> = {};
    for (const card of cards) {
        if (!groups[card.tribe]) groups[card.tribe] = [];
        groups[card.tribe].push(card);
    }
    return groups;
}

function groupByColor(cards: AllyCard[]): Record<string, AllyCard[]> {
    const groups: Record<string, AllyCard[]> = {};
    for (const card of cards) {
        if (card.color === null) continue;
        if (!groups[card.color]) groups[card.color] = [];
        groups[card.color].push(card);
    }
    return groups;
}

/**
 * Generate all subsets of an array with minimum size.
 * Limited to reasonable sizes to avoid exponential blowup.
 */
function generateSubsets<T>(arr: T[], minSize: number): T[][] {
    const results: T[][] = [];
    const maxSize = Math.min(arr.length, 10); // Cap to prevent blowup

    function backtrack(start: number, current: T[]) {
        if (current.length >= minSize) {
            results.push([...current]);
        }
        if (current.length >= maxSize) return;

        for (let i = start; i < arr.length; i++) {
            current.push(arr[i]);
            backtrack(i + 1, current);
            current.pop();
        }
    }

    backtrack(0, []);
    return results;
}
