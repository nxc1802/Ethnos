// ============================================================
// Ethnos Online — Core Type Definitions (2nd Edition)
// ============================================================

// === CLANS (12 animal clans — 2nd Edition) ===
export enum Clan {
    BEAR = 'bear',
    DEER = 'deer',
    DOG = 'dog',
    FOX = 'fox',
    HORSE = 'horse',
    KOI = 'koi',
    MERCHANT = 'merchant',
    MONKEY = 'monkey',
    RABBIT = 'rabbit',
    RAVEN = 'raven',
    RED_PANDA = 'red_panda',
    TIGER = 'tiger',
}

// Keep Tribe as alias for backward compatibility during migration
export type Tribe = Clan;
export const Tribe = Clan;

// === COLORS (6 kingdoms) ===
export enum Color {
    RED = 'red',
    BLUE = 'blue',
    GREEN = 'green',
    ORANGE = 'orange',
    PURPLE = 'purple',
    GRAY = 'gray',
}

// === CARD TYPES ===
export enum CardType {
    ALLY = 'ally',
    DRAGON = 'dragon',
}

// === GAME PHASES ===
export enum GamePhase {
    LOBBY = 'lobby',
    SETUP = 'setup',
    PLAYING = 'playing',
    SCORING = 'scoring',
    GAME_OVER = 'game_over',
}

// === TURN ACTIONS ===
export enum TurnAction {
    RECRUIT = 'recruit',
    PLAY_BAND = 'play_band',
}

// === RECRUIT SOURCE ===
export enum RecruitSource {
    DECK = 'deck',
    MARKET = 'market',
}

// === PLAYER STATUS ===
export enum PlayerStatus {
    CONNECTED = 'connected',
    DISCONNECTED = 'disconnected',
    LEFT = 'left',
}

// === PLAYER COLORS ===
export enum PlayerColor {
    PLAYER_RED = 'player_red',
    PLAYER_BLUE = 'player_blue',
    PLAYER_GREEN = 'player_green',
    PLAYER_YELLOW = 'player_yellow',
    PLAYER_BLACK = 'player_black',
    PLAYER_WHITE = 'player_white',
}

// ============================================================
// Card Types
// ============================================================

export interface AllyCard {
    id: string;
    type: CardType.ALLY;
    tribe: Clan;
    color: Color; // V2: All clans have colors (including Dog)
}

export interface DragonCard {
    id: string;
    type: CardType.DRAGON;
}

export type Card = AllyCard | DragonCard;

// ============================================================
// Band
// ============================================================

export interface Band {
    id: string;
    playerId: string;
    cards: AllyCard[];
    leaderId: string;
    leaderTribe: Clan;
    leaderColor: Color | null;
    size: number;
    age: number;
    timestamp: number;
}

// ============================================================
// Kingdom / Map
// ============================================================

export interface Kingdom {
    color: Color;
    name: string;
    gloryTokens: [number, number, number]; // [Age I, Age II, Age III]
    controlTokens: ControlToken[];
    raccoonBonus: number; // V2: Extra points added by Raccoon (if exists) — future use
}

export interface ControlToken {
    playerId: string;
    position: number; // stack order (1, 2, 3...)
}

// ============================================================
// Player State
// ============================================================

export interface PlayerState {
    id: string;
    name: string;
    playerColor: PlayerColor;
    status: PlayerStatus;

    // Hand (private)
    hand: AllyCard[];
    handSize: number;

    // Played bands
    playedBands: Band[];

    // Control tokens per kingdom
    controlTokensByKingdom: Record<Color, number>;
    totalControlTokens: number;
    maxControlTokens: number;

    // Glory
    gloryPoints: number;
    gloryHistory: GloryBreakdown[];

    // Clan-specific states (V2)
    koiBoardLevel: number;        // Koi: position on koi board (persists across ages)
    monkeySettlement: Color[];    // Monkey: settlement markers (color of each leader played)
    foxTokens: number[];          // Fox: array of token values collected
    hasBearToken: boolean;        // Bear: holds the bear token
    bearLargestBandSize: number;  // Bear: largest bear-led band size
}

// ============================================================
// Scoring
// ============================================================

export interface GloryBreakdown {
    age: number;
    source: 'kingdom' | 'band' | 'bear' | 'monkey' | 'fox' | 'koi' | 'other';
    kingdom?: Color;
    bandId?: string;
    points: number;
    description: string;
}

export interface ScoringResult {
    playerScores: PlayerScoring[];
}

export interface PlayerScoring {
    playerId: string;
    totalGlory: number;
    breakdown: GloryBreakdown[];
}

// ============================================================
// Game Configuration
// ============================================================

export interface GameConfig {
    playerCount: number; // 2-6
    tribesInGame: Clan[];
    dragonCardCount: number;
    totalAges: number; // 2 or 3
    turnTimeoutSeconds: number; // -1 for unlimited
    recruitmentMode: boolean; // V2 optional: refill market to min 3 cards
    playerNames?: string[];
}

// Player count → configuration lookup
export const PLAYER_COUNT_CONFIG: Record<number, { tribes: number; dragons: number; ages: number }> = {
    2: { tribes: 5, dragons: 2, ages: 2 },
    3: { tribes: 5, dragons: 3, ages: 2 },
    4: { tribes: 6, dragons: 4, ages: 3 },
    5: { tribes: 6, dragons: 5, ages: 3 },
    6: { tribes: 6, dragons: 5, ages: 3 },
};

// ============================================================
// Scoring Constants (V2 — higher values)
// ============================================================

export const BAND_GLORY_TABLE: Record<number, number> = {
    1: 0,
    2: 1,
    3: 3,
    4: 6,
    5: 10,
    6: 15,
};

export const BEAR_GLORY_TABLE: Record<number, number> = {
    1: 1,
    2: 3,
    3: 6,
    4: 10,
    5: 15,
    6: 21,
};

export const MONKEY_GLORY_TABLE: Record<number, number> = {
    1: 1,
    2: 3,
    3: 6,
    4: 10,
    5: 15,
};

/**
 * Glory token value pools — 6 values per tier (one per kingdom)
 * V2: Higher values — no 0-point tokens, added 12-point
 */
export const GLORY_TOKEN_POOL = {
    tier1: [3, 4, 4, 5, 5, 6],
    tier2: [5, 6, 6, 7, 7, 8],
    tier3: [8, 9, 10, 10, 11, 12],
};

// Kingdom names (V2 thematic)
export const KINGDOM_NAMES: Record<Color, string> = {
    [Color.RED]: 'Crimson Highlands',
    [Color.BLUE]: 'Azure Coast',
    [Color.GREEN]: 'Emerald Forest',
    [Color.ORANGE]: 'Amber Desert',
    [Color.PURPLE]: 'Mystic Peaks',
    [Color.GRAY]: 'Iron Marshes',
};

// ============================================================
// Game State (Master)
// ============================================================

export interface GameState {
    // Metadata
    gameId: string;
    phase: GamePhase;
    config: GameConfig;

    // Age & Turn
    currentAge: number;
    totalAges: number;
    currentPlayerIndex: number;
    turnNumber: number;

    // Players
    players: PlayerState[];
    turnOrder: string[]; // Player IDs in turn order

    // Cards
    deck: Card[];
    market: AllyCard[];
    dragonCardsRevealed: number;
    dragonThreshold: number;

    // Map
    kingdoms: Kingdom[];

    // Clan-specific global state
    tribesInGame: Clan[];
    bearTokenHolder: string | null;
    bearMaxBandSize: number;

    // History
    eventLog: GameEvent[];
}

// ============================================================
// Actions (Client → Engine)
// ============================================================

export interface RecruitAction {
    type: TurnAction.RECRUIT;
    source: RecruitSource;
    cardId?: string; // Required if from market
}

export interface PlayBandAction {
    type: TurnAction.PLAY_BAND;
    cardIds: string[];
    leaderId: string;
    // For abilities that need extra input:
    redPandaKeepCardIds?: string[];     // Cards to keep (Red Panda / Sage ability)
    koiTargetKingdom?: Color;           // Kingdom choice (Koi ability)
    deerTargetKingdom?: Color;          // Kingdom choice (Deer ability)
    horseFollowUpBand?: PlayBandAction; // Second band (Horse ability)
    monkeyRemoveCount?: number;         // Monkey: how many settlement markers to cash in
}

export type PlayerAction = RecruitAction | PlayBandAction;

// ============================================================
// Validation
// ============================================================

export interface ValidationResult {
    isValid: boolean;
    errors: string[];
}

// ============================================================
// Execution Result
// ============================================================

export interface ExecutionResult {
    newState: GameState;
    events: GameEvent[];
}

// ============================================================
// Valid Actions
// ============================================================

export interface ValidActions {
    canRecruit: boolean;
    recruitOptions: RecruitOption[];
    canPlayBand: boolean;
    bandOptions: BandOption[];
}

export interface RecruitOption {
    source: RecruitSource;
    cardId?: string; // For market cards
}

export interface BandOption {
    cardIds: string[];
    possibleLeaders: string[];
    targetKingdoms: Color[];
}

// ============================================================
// Game Events
// ============================================================

export type GameEventType =
    | 'game_started'
    | 'age_started'
    | 'turn_started'
    | 'card_recruited'
    | 'band_played'
    | 'ability_triggered'
    | 'control_placed'
    | 'cards_discarded'
    | 'dragon_revealed'
    | 'age_ended'
    | 'scoring_update'
    | 'game_ended';

export interface GameEvent {
    type: GameEventType;
    playerId?: string;
    data: Record<string, unknown>;
    timestamp: number;
}

// ============================================================
// Clan Ability Interface
// ============================================================

export enum AbilityTriggerPhase {
    ON_BAND_PLAYED = 'on_band_played',
    ON_CONTROL_CHECK = 'on_control_check',
    ON_AGE_SCORING = 'on_age_scoring',
    ON_DISCARD = 'on_discard',
    ON_AGE_END = 'on_age_end',
    PASSIVE = 'passive',
}

export interface AbilityContext {
    gameState: GameState;
    player: PlayerState;
    band: Band;
    targetKingdom?: Kingdom;
}

export interface AbilityResult {
    stateChanges?: Partial<GameState>;
    playerChanges?: Partial<PlayerState>;
    events: GameEvent[];
    followUpRequired?: FollowUpAction;
}

export interface FollowUpAction {
    type: 'play_another_band' | 'choose_cards_to_keep' | 'choose_kingdom' | 'draw_cards' | 'remove_monkey_markers';
    mandatory: boolean;
    count?: number;
}

export interface ScoringModification {
    bandSizeModifiers?: { bandId: string; modifier: number }[];
    bonusGlory?: number;
    source?: string;
}

// ============================================================
// Utility Types
// ============================================================

export function isAllyCard(card: Card): card is AllyCard {
    return card.type === CardType.ALLY;
}

export function isDragonCard(card: Card): card is DragonCard {
    return card.type === CardType.DRAGON;
}

export const ALL_TRIBES = Object.values(Clan);
export const ALL_CLANS = Object.values(Clan);
export const ALL_COLORS = Object.values(Color);
export const ALL_PLAYER_COLORS = Object.values(PlayerColor);

// Legacy aliases
export const GIANT_GLORY_TABLE = BEAR_GLORY_TABLE;
export const ORC_GLORY_TABLE = MONKEY_GLORY_TABLE;
