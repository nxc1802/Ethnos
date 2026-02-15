// ============================================================
// Ethnos Online — Core Type Definitions
// ============================================================

// === TRIBES (12 races) ===
export enum Tribe {
    CENTAUR = 'centaur',
    DWARF = 'dwarf',
    ELF = 'elf',
    GIANT = 'giant',
    HALFLING = 'halfling',
    MERFOLK = 'merfolk',
    MINOTAUR = 'minotaur',
    ORC = 'orc',
    SKELETON = 'skeleton',
    TROLL = 'troll',
    WINGFOLK = 'wingfolk',
    WIZARD = 'wizard',
}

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
    tribe: Tribe;
    color: Color | null; // null for Halflings (in some editions)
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
    leaderTribe: Tribe;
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

    // Tribe-specific states
    merfolkTrackLevel: number;
    orcTokens: number;
    trollTokens: number;
    hasGiantToken: boolean;
    giantLargestBandSize: number;
}

// ============================================================
// Scoring
// ============================================================

export interface GloryBreakdown {
    age: number;
    source: 'kingdom' | 'band' | 'giant' | 'orc' | 'troll' | 'other';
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
    tribesInGame: Tribe[];
    dragonCardCount: number;
    totalAges: number; // 2 or 3
    turnTimeoutSeconds: number; // -1 for unlimited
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
// Scoring Constants
// ============================================================

export const BAND_GLORY_TABLE: Record<number, number> = {
    1: 0,
    2: 1,
    3: 3,
    4: 6,
    5: 10,
    6: 15,
};

export const GIANT_GLORY_TABLE: Record<number, number> = {
    1: 1,
    2: 3,
    3: 6,
    4: 10,
    5: 15,
    6: 21,
};

export const ORC_GLORY_TABLE: Record<number, number> = {
    1: 1,
    2: 3,
    3: 6,
    4: 10,
};

/**
 * Glory token value pools — 6 values per tier (one per kingdom)
 * Shuffled and assigned randomly to kingdoms at game start.
 */
export const GLORY_TOKEN_POOL = {
    tier1: [1, 2, 2, 3, 3, 4],
    tier2: [4, 4, 5, 5, 6, 6],
    tier3: [6, 7, 7, 8, 8, 9],
};

// Kingdom names
export const KINGDOM_NAMES: Record<Color, string> = {
    [Color.RED]: 'Crimson Kingdom',
    [Color.BLUE]: 'Azure Kingdom',
    [Color.GREEN]: 'Verdant Kingdom',
    [Color.ORANGE]: 'Amber Kingdom',
    [Color.PURPLE]: 'Mystic Kingdom',
    [Color.GRAY]: 'Stone Kingdom',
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

    // Tribe-specific global state
    tribesInGame: Tribe[];
    giantTokenHolder: string | null;
    giantMaxBandSize: number;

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
    elfKeepCardIds?: string[];        // Cards to keep (Elf ability)
    merfolkTargetKingdom?: Color;     // Kingdom choice (Merfolk ability)
    wingfolkTargetKingdom?: Color;    // Kingdom choice (Wingfolk ability)
    centaurFollowUpBand?: PlayBandAction; // Second band (Centaur ability)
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
// Tribe Ability Interface
// ============================================================

export enum AbilityTriggerPhase {
    ON_BAND_PLAYED = 'on_band_played',
    ON_CONTROL_CHECK = 'on_control_check',
    ON_AGE_SCORING = 'on_age_scoring',
    ON_DISCARD = 'on_discard',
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
    type: 'play_another_band' | 'choose_cards_to_keep' | 'choose_kingdom' | 'draw_cards';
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

export const ALL_TRIBES = Object.values(Tribe);
export const ALL_COLORS = Object.values(Color);
export const ALL_PLAYER_COLORS = Object.values(PlayerColor);
