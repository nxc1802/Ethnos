# 🗃️ Component & Data Model Specification

> Định nghĩa tất cả data structures cho Ethnos Online. Tất cả entity, enum, type được mô tả ở đây sẽ là nền tảng cho cả backend lẫn frontend.

---

## 1. Enums & Constants

```typescript
// === TRIBES (12 chủng tộc) ===
enum Tribe {
  CENTAUR    = "centaur",
  DWARF      = "dwarf",
  ELF        = "elf",
  GIANT      = "giant",
  HALFLING   = "halfling",
  MERFOLK    = "merfolk",
  MINOTAUR   = "minotaur",
  ORC        = "orc",
  SKELETON   = "skeleton",
  TROLL      = "troll",
  WINGFOLK   = "wingfolk",
  WIZARD     = "wizard",
}

// === COLORS / REGIONS (6 màu = 6 kingdoms) ===
enum Color {
  RED    = "red",
  BLUE   = "blue",
  GREEN  = "green",
  ORANGE = "orange",
  PURPLE = "purple",
  GRAY   = "gray",
}

// === CARD TYPES ===
enum CardType {
  ALLY   = "ally",
  DRAGON = "dragon",
}

// === GAME PHASES ===
enum GamePhase {
  LOBBY      = "lobby",       // Chờ đủ người
  SETUP      = "setup",       // Đang setup ván mới / Age mới
  PLAYING    = "playing",     // Đang chơi trong Age
  SCORING    = "scoring",     // Đang tính điểm cuối Age
  GAME_OVER  = "game_over",  // Kết thúc game
}

// === TURN ACTIONS ===
enum TurnAction {
  RECRUIT    = "recruit",     // Rút bài
  PLAY_BAND  = "play_band",  // Chơi band
}

// === RECRUIT SOURCE ===
enum RecruitSource {
  DECK   = "deck",
  MARKET = "market",
}

// === PLAYER STATUS ===
enum PlayerStatus {
  CONNECTED    = "connected",
  DISCONNECTED = "disconnected",
  LEFT         = "left",
}
```

---

## 2. Core Data Models

### 2.1. Card

```typescript
interface AllyCard {
  id: string;                  // UUID unique
  type: CardType.ALLY;
  tribe: Tribe;                // Chủng tộc
  color: Color | null;         // null cho Halflings (không có color)
  artworkId?: string;          // Reference tới artwork asset
}

interface DragonCard {
  id: string;
  type: CardType.DRAGON;
}

type Card = AllyCard | DragonCard;
```

### 2.2. Band (Nhóm bài đã chơi)

```typescript
interface Band {
  id: string;
  playerId: string;            // Ai đã chơi band này
  cards: AllyCard[];           // Các bài trong band
  leaderId: string;            // ID của leader card
  leaderTribe: Tribe;          // Tribe của leader
  leaderColor: Color | null;   // Color của leader
  size: number;                // Số bài trong band
  age: number;                 // Band được chơi ở Age nào
  timestamp: number;           // Thời điểm chơi
}
```

### 2.3. Kingdom (Vùng trên map)

```typescript
interface Kingdom {
  color: Color;                // Màu đại diện
  name: string;                // Tên vương quốc
  gloryTokens: [number, number, number]; // [Age I, Age II, Age III] Glory values
  controlTokens: ControlToken[];  // Tokens hiện đang đặt ở đây
  adjacentKingdoms: Color[];   // Danh sách vùng kề (cho visual)
}

interface ControlToken {
  playerId: string;
  position: number;            // Vị trí xếp chồng (1, 2, 3...)
}
```

### 2.4. Player

```typescript
interface Player {
  id: string;                  // UUID
  userId: string;              // Reference tới User account
  name: string;
  avatarUrl?: string;
  color: PlayerColor;          // Màu đại diện (khác Color kingdom)
  hand: AllyCard[];            // Bài trên tay (PRIVATE - chỉ player thấy)
  playedBands: Band[];         // Bands đã chơi (PUBLIC)
  controlTokensPlaced: number; // Tổng tokens đã đặt trên map
  controlTokensRemaining: number; // Tokens còn lại
  gloryPoints: number;         // Tổng điểm
  gloryBreakdown: GloryBreakdown[]; // Chi tiết điểm từng nguồn
  status: PlayerStatus;
  isBot: boolean;
  turnOrder: number;           // Vị trí trong vòng chơi

  // Tribe-specific states
  merfolkTrackPosition?: number;  // Vị trí trên Merfolk track
  orcTokenCount?: number;         // Số Orc tokens
  trollTokenCount?: number;       // Số Troll tokens
  hasGiantToken?: boolean;        // Đang giữ Giant token?
  giantBandMaxSize?: number;      // Size band Giant lớn nhất
}

enum PlayerColor {
  PLAYER_RED     = "player_red",
  PLAYER_BLUE    = "player_blue",
  PLAYER_GREEN   = "player_green",
  PLAYER_YELLOW  = "player_yellow",
  PLAYER_BLACK   = "player_black",
  PLAYER_WHITE   = "player_white",
}

interface GloryBreakdown {
  age: number;
  source: "kingdom" | "band" | "giant" | "orc" | "troll" | "other";
  kingdom?: Color;
  bandId?: string;
  points: number;
  description: string;
}
```

---

## 3. Card Distribution Table

> Mỗi Tribe thông thường có 12 cards (2 per color). Halflings có 24 cards.

```
┌────────────────┬─────┬──────┬───────┬────────┬────────┬──────┬───────┐
│ Tribe          │ RED │ BLUE │ GREEN │ ORANGE │ PURPLE │ GRAY │ TOTAL │
├────────────────┼─────┼──────┼───────┼────────┼────────┼──────┼───────┤
│ Centaur        │  2  │  2   │   2   │   2    │   2    │  2   │  12   │
│ Dwarf          │  2  │  2   │   2   │   2    │   2    │  2   │  12   │
│ Elf            │  2  │  2   │   2   │   2    │   2    │  2   │  12   │
│ Giant          │  2  │  2   │   2   │   2    │   2    │  2   │  12   │
│ Halfling       │  4  │  4   │   4   │   4    │   4    │  4   │  24   │
│ Merfolk        │  2  │  2   │   2   │   2    │   2    │  2   │  12   │
│ Minotaur       │  2  │  2   │   2   │   2    │   2    │  2   │  12   │
│ Orc            │  2  │  2   │   2   │   2    │   2    │  2   │  12   │
│ Skeleton       │  2  │  2   │   2   │   2    │   2    │  2   │  12   │
│ Troll          │  2  │  2   │   2   │   2    │   2    │  2   │  12   │
│ Wingfolk       │  2  │  2   │   2   │   2    │   2    │  2   │  12   │
│ Wizard         │  2  │  2   │   2   │   2    │   2    │  2   │  12   │
├────────────────┼─────┼──────┼───────┼────────┼────────┼──────┼───────┤
│ TỔNG (ALL 12)  │ 26  │ 26   │  26   │  26    │  26    │  26  │ 156   │
│ TỔNG (6 tribes)│ 14* │ 14*  │  14*  │  14*   │  14*   │  14* │ 72-84*│
└────────────────┴─────┴──────┴───────┴────────┴────────┴──────┴───────┘
* Tùy thuộc tribes nào được chọn (Halflings đông gấp đôi)
```

---

## 4. Scoring Data

### 4.1. Band Glory Scoring Table

```typescript
const BAND_GLORY_TABLE: Record<number, number> = {
  1: 0,
  2: 1,
  3: 3,
  4: 6,
  5: 10,
  6: 15,  // 6 cards trở lên
};

function getBandGlory(bandSize: number, hasDwarfLeader: boolean): number {
  const effectiveSize = hasDwarfLeader ? bandSize + 1 : bandSize;
  const cappedSize = Math.min(effectiveSize, 6);
  return BAND_GLORY_TABLE[cappedSize] ?? 15;
}
```

### 4.2. Kingdom Glory Distribution

```typescript
interface KingdomScoring {
  age: number;
  positions: number; // Bao nhiêu vị trí được nhận điểm
}

const KINGDOM_SCORING_BY_AGE: KingdomScoring[] = [
  { age: 1, positions: 1 }, // Chỉ #1
  { age: 2, positions: 2 }, // #1 và #2
  { age: 3, positions: 3 }, // #1, #2, và #3
];
```

### 4.3. Glory Token Values

```typescript
// Mỗi Kingdom có 3 glory tokens, giá trị random từ pool:
const GLORY_TOKEN_POOL = {
  tier1: [1, 2, 2, 3, 3, 4],    // Token I (thấp nhất)
  tier2: [4, 4, 5, 5, 6, 6],    // Token II
  tier3: [6, 7, 7, 8, 8, 9],    // Token III (cao nhất)
};
```

---

## 5. Game Configuration

```typescript
interface GameConfig {
  // Player count settings
  playerCount: number;             // 2-6
  tribesInGame: Tribe[];           // 5 hoặc 6 tribes
  dragonCardCount: number;         // Theo playerCount
  totalAges: number;               // 2 hoặc 3

  // Timer settings
  turnTimeoutSeconds: number;      // 30 / 60 / 120 / -1 (unlimited)
  bandSelectionTimeoutSeconds: number;

  // Optional rules
  enableSpectators: boolean;
  enableChat: boolean;
  enableReplay: boolean;
  isRanked: boolean;
  isPrivate: boolean;

  // Bot settings
  botDifficulty?: "easy" | "medium" | "hard";
  botCount?: number;
}

const DEFAULT_CONFIG: Partial<GameConfig> = {
  turnTimeoutSeconds: 60,
  bandSelectionTimeoutSeconds: 30,
  enableSpectators: true,
  enableChat: true,
  enableReplay: true,
  isRanked: false,
  isPrivate: false,
};
```

---

## 6. Action/Event Types

```typescript
// === Player Actions (Client → Server) ===
interface RecruitAction {
  type: "recruit";
  source: RecruitSource;
  cardId?: string;             // Nếu rút từ market, chỉ định card nào
}

interface PlayBandAction {
  type: "play_band";
  cardIds: string[];           // Danh sách card IDs trong band
  leaderId: string;            // Card nào là leader
}

type PlayerAction = RecruitAction | PlayBandAction;

// === Game Events (Server → Client) ===
type GameEvent =
  | { type: "game_started"; data: GameStartedData }
  | { type: "age_started"; data: AgeStartedData }
  | { type: "turn_started"; data: TurnStartedData }
  | { type: "card_recruited"; data: CardRecruitedData }
  | { type: "band_played"; data: BandPlayedData }
  | { type: "ability_triggered"; data: AbilityTriggeredData }
  | { type: "control_placed"; data: ControlPlacedData }
  | { type: "cards_discarded"; data: CardsDiscardedData }
  | { type: "dragon_revealed"; data: DragonRevealedData }
  | { type: "age_ended"; data: AgeEndedData }
  | { type: "scoring_update"; data: ScoringUpdateData }
  | { type: "game_ended"; data: GameEndedData }
  | { type: "player_connected"; data: PlayerConnectionData }
  | { type: "player_disconnected"; data: PlayerConnectionData }
  | { type: "chat_message"; data: ChatMessageData }
  | { type: "timer_update"; data: TimerUpdateData }
  | { type: "error"; data: ErrorData };
```

---

## 7. Tribe Ability Data Model

```typescript
// Plugin interface cho tribe abilities
interface TribeAbility {
  tribe: Tribe;
  name: string;
  description: string;

  // Khi nào ability được trigger
  triggerPhase: "on_band_played" | "on_scoring" | "on_recruit"
                | "on_control_check" | "passive";

  // Logic check: có thể kích hoạt không?
  canActivate: (context: AbilityContext) => boolean;

  // Thực thi ability
  execute: (context: AbilityContext) => AbilityResult;
}

interface AbilityContext {
  gameState: GameState;
  player: Player;
  band: Band;
  targetKingdom?: Kingdom;
}

interface AbilityResult {
  stateChanges: Partial<GameState>;
  events: GameEvent[];
  followUpAction?: "play_another_band" | "draw_cards" | "choose_kingdom";
}
```
