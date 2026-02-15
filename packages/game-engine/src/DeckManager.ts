
import {
    Card, AllyCard, DragonCard, CardType, Clan, Color, ALL_COLORS,
} from './types';

/**
 * Generate a simple unique ID (no external deps)
 */
function generateId(): string {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

/**
 * Fisher-Yates shuffle — in-place, returns same array
 */
export function shuffle<T>(array: T[]): T[] {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

/**
 * Build ally cards for a given set of clans.
 * V2: ALL clans get 12 cards (2 per color). No more Halfling doubling.
 */
export function buildAllyCards(clans: Clan[]): AllyCard[] {
    const cards: AllyCard[] = [];

    for (const clan of clans) {
        const cardsPerColor = 2; // V2: all clans get 2 per color

        for (const color of ALL_COLORS) {
            for (let i = 0; i < cardsPerColor; i++) {
                cards.push({
                    id: generateId(),
                    type: CardType.ALLY,
                    tribe: clan,
                    color, // V2: all clans have colors (including Dog)
                });
            }
        }
    }

    return cards;
}

/**
 * Build dragon cards.
 */
export function buildDragonCards(count: number): DragonCard[] {
    const cards: DragonCard[] = [];
    for (let i = 0; i < count; i++) {
        cards.push({
            id: generateId(),
            type: CardType.DRAGON,
        });
    }
    return cards;
}

/**
 * Build a complete deck: shuffled ally cards with dragon cards inserted in the bottom half.
 *
 * Rules:
 * 1. Create all ally cards for the selected clans
 * 2. Shuffle the ally cards
 * 3. Split into two halves
 * 4. Insert dragon cards into the BOTTOM half
 * 5. Shuffle the bottom half
 * 6. Reassemble: top half + shuffled bottom half
 *
 * The deck is oriented so that index 0 = bottom, last index = top (pop from end to draw).
 */
export function buildDeck(clans: Clan[], dragonCount: number): Card[] {
    const allyCards = buildAllyCards(clans);
    shuffle(allyCards);

    const midpoint = Math.floor(allyCards.length / 2);
    const topHalf = allyCards.slice(0, midpoint);       // Top of deck (drawn later)
    const bottomHalf = allyCards.slice(midpoint);        // Bottom of deck (drawn first with dragons)

    const dragonCards = buildDragonCards(dragonCount);
    const bottomWithDragons: Card[] = [...bottomHalf, ...dragonCards];
    shuffle(bottomWithDragons);

    // Deck order: bottom half (index 0) ... top half (last index)
    // We draw from the END (pop), so topHalf goes last
    return [...bottomWithDragons, ...topHalf];
}

/**
 * Draw the top card from the deck.
 * Returns [drawnCard, remainingDeck] or [null, deck] if empty.
 */
export function drawCard(deck: Card[]): [Card | null, Card[]] {
    if (deck.length === 0) return [null, deck];
    const newDeck = [...deck];
    const card = newDeck.pop()!;
    return [card, newDeck];
}

/**
 * Count cards in deck by type.
 */
export function countCardsByType(deck: Card[]): { ally: number; dragon: number } {
    let ally = 0;
    let dragon = 0;
    for (const card of deck) {
        if (card.type === CardType.ALLY) ally++;
        else dragon++;
    }
    return { ally, dragon };
}

/**
 * Get total card count for a set of clans.
 * V2: all clans have 12 cards.
 */
export function getTotalCardCount(clans: Clan[]): number {
    return clans.length * 12;
}
