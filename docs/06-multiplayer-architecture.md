# 🌐 Multiplayer Architecture Document

> Kiến trúc multiplayer cho Ethnos Online — server-authoritative, WebSocket real-time, hỗ trợ 2-6 người chơi.

---

## 1. Architecture Decision

| Quyết định           | Lựa chọn                | Lý do                                   |
| --------------------- | ----------------------- | ---------------------------------------- |
| **Protocol**          | WebSocket (Socket.io)   | Real-time, bi-directional, auto-reconnect |
| **Authority**         | Server Authoritative    | Chống gian lận, single source of truth   |
| **Turn model**        | Synchronous turn-based  | Mỗi lượt 1 player, đơn giản, rõ ràng    |
| **State sync**        | Event-driven delta      | Chỉ gửi thay đổi, không full state      |
| **Session**           | Room-based              | Mỗi game = 1 room, isolated             |

---

## 2. System Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Client A   │     │  Client B   │     │  Client C   │
│  (Browser)  │     │  (Browser)  │     │  (Browser)  │
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │ WSS               │ WSS               │ WSS
       └───────────────────┼───────────────────┘
                           │
              ┌────────────▼────────────┐
              │     LOAD BALANCER       │
              │     (Nginx / ALB)       │
              └────────────┬────────────┘
                           │
         ┌─────────────────┼─────────────────┐
         │                 │                 │
    ┌────▼────┐      ┌────▼────┐      ┌────▼────┐
    │ Game    │      │ Game    │      │ Game    │
    │ Server  │      │ Server  │      │ Server  │
    │ Node 1  │      │ Node 2  │      │ Node N  │
    └────┬────┘      └────┬────┘      └────┬────┘
         │                │                │
         └────────────────┼────────────────┘
                          │
              ┌───────────▼───────────┐
              │      Redis Cluster     │
              │  (Pub/Sub + Sessions)  │
              └───────────┬───────────┘
                          │
              ┌───────────▼───────────┐
              │     PostgreSQL         │
              │  (Persistent Data)     │
              └───────────────────────┘
```

---

## 3. Communication Protocol

### 3.1. Client → Server Messages

```typescript
// Lobby
type ClientMessage =
  | { event: "room:create"; data: CreateRoomData }
  | { event: "room:join"; data: { roomId: string } }
  | { event: "room:leave" }
  | { event: "room:ready" }
  | { event: "room:start" }           // Host only
  | { event: "room:kick"; data: { playerId: string } }
  | { event: "room:add_bot"; data: { difficulty: string } }

  // In-game actions
  | { event: "game:action"; data: PlayerAction }
  | { event: "game:chat"; data: { message: string } }

  // System
  | { event: "ping" }
  | { event: "auth"; data: { token: string } };
```

### 3.2. Server → Client Messages

```typescript
type ServerMessage =
  // Lobby
  | { event: "room:updated"; data: RoomState }
  | { event: "room:player_joined"; data: PlayerInfo }
  | { event: "room:player_left"; data: { playerId: string } }

  // Game state
  | { event: "game:started"; data: PlayerView }
  | { event: "game:state_update"; data: StateDelta }
  | { event: "game:turn_changed"; data: TurnInfo }
  | { event: "game:action_result"; data: ActionResult }
  | { event: "game:age_ended"; data: ScoringResult }
  | { event: "game:over"; data: GameOverResult }
  | { event: "game:valid_actions"; data: ValidAction[] }
  | { event: "game:chat"; data: ChatMessage }

  // System
  | { event: "pong" }
  | { event: "error"; data: ErrorData }
  | { event: "reconnected"; data: PlayerView };
```

---

## 4. Room Lifecycle

```
┌──────────┐   create    ┌──────────┐   all ready   ┌──────────┐
│  EMPTY   │────────────▶│ WAITING  │──────────────▶│ STARTING │
└──────────┘             └──────────┘                └────┬─────┘
                              │ ▲                         │
                         join │ │ leave              setup │
                              ▼ │                         ▼
                         ┌──────────┐              ┌──────────┐
                         │ WAITING  │              │ IN_GAME  │
                         │ (loop)   │              │          │
                         └──────────┘              └────┬─────┘
                                                        │
                                                   game │ over
                                                        ▼
                                                   ┌──────────┐
                                                   │ FINISHED │
                                                   └──────────┘
```

---

## 5. Turn Flow (Server-side)

```typescript
class TurnManager {
  private timer: NodeJS.Timeout | null = null;

  async processTurn(room: GameRoom, playerId: string, action: PlayerAction) {
    // 1. Validate it's this player's turn
    if (room.state.turnOrder[room.state.currentPlayerIndex] !== playerId) {
      throw new Error("NOT_YOUR_TURN");
    }

    // 2. Cancel timer
    this.cancelTimer();

    // 3. Validate action
    const validation = this.ruleEngine.validateAction(room.state, playerId, action);
    if (!validation.isValid) {
      this.emitToPlayer(playerId, "error", { errors: validation.errors });
      this.startTimer(room); // Restart timer
      return;
    }

    // 4. Execute action
    const result = this.ruleEngine.executeAction(room.state, playerId, action);
    room.state = result.newState;

    // 5. Broadcast events (filtered per player)
    for (const player of room.players) {
      const filteredEvents = this.filterEvents(result.events, player.id);
      this.emitToPlayer(player.id, "game:state_update", {
        events: filteredEvents,
        view: this.buildPlayerView(room.state, player.id),
      });
    }

    // 6. Handle follow-up actions (e.g., Centaur extra band)
    if (result.followUpRequired) {
      this.handleFollowUp(room, playerId, result.followUpRequired);
      return;
    }

    // 7. Check age/game end
    if (room.state.phase === GamePhase.SCORING) {
      await this.handleAgeEnd(room);
      return;
    }

    // 8. Start next turn timer
    this.startTimer(room);
  }

  private startTimer(room: GameRoom) {
    const timeout = room.config.turnTimeoutSeconds * 1000;
    if (timeout <= 0) return; // Unlimited

    this.timer = setTimeout(() => {
      // Auto-play: recruit from deck
      const currentPlayer = room.state.turnOrder[room.state.currentPlayerIndex];
      this.processTurn(room, currentPlayer, { type: "recruit", source: "deck" });
    }, timeout);
  }
}
```

---

## 6. Disconnect & Reconnect

```
DISCONNECT DETECTED (WebSocket close):
│
├─ Mark player as "disconnected"
├─ Notify other players: "Player_X disconnected"
├─ Start reconnect timer (180 seconds)
│
├─ IF player reconnects within 180s:
│   ├─ Restore WebSocket connection
│   ├─ Send full PlayerView (current state)
│   ├─ Send missed events (since disconnect)
│   ├─ Resume normal play
│   └─ Notify: "Player_X reconnected"
│
├─ IF it's disconnected player's turn:
│   ├─ Turn timer still ticking
│   ├─ On timeout: auto-recruit from deck
│   └─ Continue to next player
│
└─ IF reconnect timeout (180s) expires:
    ├─ Convert player slot to AI bot
    ├─ Bot plays remaining turns
    ├─ Player can still reconnect (takes over from bot)
    └─ Notify: "Player_X replaced by bot"
```

---

## 7. Spectator System

```typescript
// Spectators join room nhưng không interact với game
// Receive SpectatorView (no hand info)
// Can chat (optional, configurable)
// Can join/leave anytime without affecting game
// Max spectators per room: 20

interface SpectatorJoin {
  event: "spectator:join";
  data: { roomId: string };
}
// Server sends SpectatorView on join + all subsequent events
```

---

## 8. Scaling Strategy

| Load Level     | Architecture                               | Capacity            |
| -------------- | ------------------------------------------ | -------------------- |
| **MVP**        | Single Node.js server                      | ~50 concurrent games |
| **Growth**     | 2-3 servers + Redis                        | ~500 games           |
| **Scale**      | Auto-scaling cluster + Redis Cluster       | ~5000+ games         |

### Key Scaling Decisions
- **Sticky sessions**: Các player cùng room → cùng server node
- **Redis Pub/Sub**: Cross-node communication cho room events
- **Stateless auth**: JWT tokens, validate on every connection
- **Game state in-memory**: Active games in RAM, persist to PostgreSQL periodically
- **Horizontal scaling**: Thêm node = thêm capacity, Redis sync rooms

---

## 9. Security

| Threat               | Mitigation                                      |
| --------------------- | ----------------------------------------------- |
| Cheating (see deck)   | Server authoritative, deck never sent to client |
| Cheating (see hands)  | PlayerView filtered per player                  |
| Replay attacks        | Action sequence numbers + timestamps            |
| DDoS                  | Rate limiting (10 actions/sec/player)            |
| Impersonation         | JWT auth + WebSocket auth on connect             |
| Chat abuse            | Content filter + report system                   |
