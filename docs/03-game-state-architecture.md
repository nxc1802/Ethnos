# 🏗️ Game State Architecture

> Thiết kế cấu trúc state cho Ethnos Online — game hoàn toàn state-driven, server-authoritative.

---

## 1. Nguyên Tắc Thiết Kế

### 1.1. Server Authoritative
- **Server** là nguồn chân lý duy nhất (Single Source of Truth)
- Client KHÔNG tự thay đổi game state
- Mọi action phải gửi lên server → server validate → broadcast kết quả
- Chống gian lận: client không bao giờ biết deck order hoặc hand người khác

### 1.2. Event Sourcing
- Mỗi thay đổi state được ghi lại dưới dạng **Event**
- State hiện tại = replay tất cả events từ đầu
- Hỗ trợ: Replay, Undo, Debug, Disconnect recovery

### 1.3. Visibility Control
- Phân biệt rõ: **Public** / **Private** / **Server-only**
- Client chỉ nhận data mà player đó được phép thấy

---

## 2. Master Game State (Server-side)

```typescript
interface GameState {
  // === Metadata ===
  gameId: string;
  roomId: string;
  phase: GamePhase;
  config: GameConfig;
  createdAt: number;
  updatedAt: number;

  // === Age & Turn ===
  currentAge: number;                // 1, 2, hoặc 3
  totalAges: number;                 // 2 (2-3P) hoặc 3 (4-6P)
  currentPlayerIndex: number;        // Index trong players[]
  turnNumber: number;                // Turn tổng cộng trong game
  turnStartedAt: number;             // Timestamp cho timer

  // === Players ===
  players: PlayerState[];
  turnOrder: string[];               // Player IDs theo thứ tự chơi

  // === Cards ===
  deck: Card[];                      // 🔒 SERVER-ONLY: deck ngửa cho server
  market: AllyCard[];                // 🌐 PUBLIC: bài ngửa trên bàn
  dragonCardsRevealed: number;       // 🌐 PUBLIC: số Dragon đã mở
  dragonThreshold: number;           // Threshold trigger age end

  // === Map ===
  kingdoms: Kingdom[];               // 🌐 PUBLIC: trạng thái 6 kingdoms

  // === Tribe-specific ===
  tribesInGame: Tribe[];             // 🌐 PUBLIC: tribes đang chơi
  giantTokenHolder?: string;         // Player ID giữ Giant token
  giantMaxBandSize: number;          // Size band Giant lớn nhất hiện tại

  // === History ===
  eventLog: GameEvent[];             // 🔒 Full history
  actionLog: ActionLogEntry[];       // 🔒 Tất cả actions + timestamps
}
```

---

## 3. Player State

```typescript
interface PlayerState {
  // === Identity ===
  id: string;
  userId: string;
  name: string;
  avatarUrl?: string;
  playerColor: PlayerColor;
  status: PlayerStatus;
  isBot: boolean;

  // === Hand (PRIVATE) ===
  hand: AllyCard[];                  // 🔐 Chỉ player đó thấy
  handSize: number;                  // 🌐 PUBLIC: số bài trên tay (số)

  // === Played Bands (PUBLIC) ===
  playedBands: Band[];               // 🌐 PUBLIC: bands đã chơi Age hiện tại
  allBands: Band[];                  // 🌐 PUBLIC: bands tất cả Ages

  // === Control & Scoring ===
  controlTokensByKingdom: Record<Color, number>;  // 🌐 PUBLIC
  totalControlTokens: number;
  maxControlTokens: number;          // Thường = 10-12 tùy game
  gloryPoints: number;               // 🌐 PUBLIC
  gloryHistory: GloryBreakdown[];

  // === Tribe-specific State ===
  merfolkTrackLevel: number;         // 0-N, reset mỗi Age
  orcTokens: number;                 // 0-N, reset mỗi Age
  trollTokens: number;               // Tích lũy xuyên game
  hasGiantToken: boolean;
  giantLargestBandSize: number;

  // === Connection ===
  lastSeenAt: number;
  connectionId?: string;
}
```

---

## 4. Visibility Matrix

> Xác định chính xác data nào được gửi cho ai.

```
┌─────────────────────────────┬─────────┬────────────┬─────────┐
│ Data                        │ Owner   │ Opponents  │ Server  │
├─────────────────────────────┼─────────┼────────────┼─────────┤
│ player.hand (chi tiết)      │   ✅    │     ❌     │   ✅    │
│ player.handSize (số lượng)  │   ✅    │     ✅     │   ✅    │
│ player.playedBands          │   ✅    │     ✅     │   ✅    │
│ player.gloryPoints          │   ✅    │     ✅     │   ✅    │
│ player.controlTokens        │   ✅    │     ✅     │   ✅    │
│ player.tribeStates          │   ✅    │     ✅     │   ✅    │
│ deck (cards)                │   ❌    │     ❌     │   ✅    │
│ deck.size                   │   ✅    │     ✅     │   ✅    │
│ market (face-up cards)      │   ✅    │     ✅     │   ✅    │
│ kingdoms (all)              │   ✅    │     ✅     │   ✅    │
│ dragonCardsRevealed         │   ✅    │     ✅     │   ✅    │
│ currentPlayer               │   ✅    │     ✅     │   ✅    │
│ eventLog                    │   ⚠️*   │     ⚠️*   │   ✅    │
└─────────────────────────────┴─────────┴────────────┴─────────┘
* eventLog: chỉ public events, không bao gồm deck manipulation details
```

---

## 5. State Views (Projection per Client)

### 5.1. PlayerView — Gửi cho mỗi player

```typescript
interface PlayerView {
  // Game info
  gameId: string;
  phase: GamePhase;
  currentAge: number;
  currentPlayerIndex: number;
  isMyTurn: boolean;
  turnTimeRemaining: number;

  // My state (full)
  me: {
    ...PlayerState;              // Toàn bộ, bao gồm hand
    validActions: ValidAction[]; // Các action hợp lệ hiện tại
  };

  // Other players (limited)
  opponents: OpponentView[];

  // Public state
  market: AllyCard[];
  kingdoms: Kingdom[];
  deckSize: number;
  dragonCardsRevealed: number;
  tribesInGame: Tribe[];
  giantTokenHolder?: string;

  // Events
  recentEvents: GameEvent[];     // N events gần nhất
}

interface OpponentView {
  id: string;
  name: string;
  avatarUrl?: string;
  playerColor: PlayerColor;
  handSize: number;              // Chỉ có SỐ LƯỢNG
  playedBands: Band[];
  controlTokensByKingdom: Record<Color, number>;
  gloryPoints: number;
  status: PlayerStatus;
  tribeStates: PublicTribeStates;
}
```

### 5.2. SpectatorView — Gửi cho người xem

```typescript
interface SpectatorView {
  gameId: string;
  phase: GamePhase;
  currentAge: number;
  currentPlayerIndex: number;

  // Tất cả players ở dạng OpponentView (không thấy hand)
  players: OpponentView[];

  // Public state
  market: AllyCard[];
  kingdoms: Kingdom[];
  deckSize: number;
  dragonCardsRevealed: number;
  tribesInGame: Tribe[];

  recentEvents: GameEvent[];
}
```

---

## 6. Valid Actions Computation

```typescript
interface ValidAction {
  type: TurnAction;
  details: RecruitOption[] | PlayBandOption[];
}

interface RecruitOption {
  source: RecruitSource;
  cardId?: string;               // Null nếu từ deck (blind draw)
}

interface PlayBandOption {
  cardIds: string[];             // Combo bài có thể chơi
  possibleLeaders: string[];     // Card nào có thể làm leader
  targetKingdoms: Color[];       // Kingdom nào có thể đặt token
}

// Server tính toán valid actions MỖI lượt
function computeValidActions(state: GameState, playerId: string): ValidAction[] {
  const player = getPlayer(state, playerId);
  const actions: ValidAction[] = [];

  // Always can recruit (if deck has cards or market has cards)
  if (state.deck.length > 0 || state.market.length > 0) {
    actions.push({
      type: TurnAction.RECRUIT,
      details: getRecruitOptions(state),
    });
  }

  // Can play band if has valid combinations in hand
  const bandOptions = findValidBands(player.hand, state);
  if (bandOptions.length > 0) {
    actions.push({
      type: TurnAction.PLAY_BAND,
      details: bandOptions,
    });
  }

  return actions;
}
```

---

## 7. State Transitions

```mermaid
stateDiagram-v2
    [*] --> LOBBY
    LOBBY --> SETUP: Đủ người / Host start
    SETUP --> PLAYING: Age setup xong
    PLAYING --> PLAYING: Player action
    PLAYING --> SCORING: Dragon threshold reached
    SCORING --> SETUP: Còn Ages tiếp
    SCORING --> GAME_OVER: Age cuối xong
    GAME_OVER --> [*]

    state PLAYING {
        [*] --> WaitingForAction
        WaitingForAction --> ProcessingRecruit: Recruit
        WaitingForAction --> ProcessingBand: Play Band
        ProcessingRecruit --> CheckDragon: Card drawn
        CheckDragon --> WaitingForAction: No dragon / threshold not met
        CheckDragon --> AgeEnd: Threshold met
        ProcessingBand --> TriggerAbility: Band played
        TriggerAbility --> PlaceControl: If applicable
        TriggerAbility --> DiscardHand: No control
        PlaceControl --> DiscardHand
        DiscardHand --> WaitingForAction: Next player
    }
```

---

## 8. State Snapshots & Recovery

```typescript
interface StateSnapshot {
  id: string;
  gameId: string;
  timestamp: number;
  age: number;
  turnNumber: number;
  state: GameState;              // Full serialized state
  eventIndex: number;            // Index trong eventLog
}

// Snapshot strategy:
// - Tạo snapshot đầu mỗi Age
// - Tạo snapshot mỗi 10 turns
// - Tạo snapshot khi player disconnect
// - Tạo snapshot trước scoring

// Recovery:
// 1. Load snapshot gần nhất
// 2. Replay events từ eventIndex trở đi
// 3. Rebuild state → tiếp tục game
```

---

## 9. Conflict Resolution & Edge Cases

### 9.1. Disconnect Handling
```
Player disconnect:
1. Timeout 30s → Hiển thị "Reconnecting..."
2. Timeout 60s → Auto-play (recruit from deck)
3. Timeout 180s → Convert to bot
4. Game vẫn tiếp tục, không bị block
```

### 9.2. Concurrent Actions
```
- Chỉ có 1 player active mỗi lượt → không có concurrency issues
- Exception: Chat messages, spectator join/leave → xử lý parallel
```

### 9.3. Dragon Card Edge Cases
```
- Dragon rút từ deck khi recruit → mở Dragon, rút thêm 1 bài thay
- Dragon rút liên tiếp → tiếp tục mở Dragon, rút bài mới
- Dragon threshold đạt giữa turn → NGAY LẬP TỨC kết thúc Age
  (player current KHÔNG được hoàn thành action)
```

### 9.4. Empty Deck
```
- Deck hết bài + Market hết bài:
  → Player BẮT BUỘC phải Play Band (không thể Recruit)
- Deck hết + Market có bài: vẫn có thể Recruit từ market
```
