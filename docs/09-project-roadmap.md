# 🗺️ Project Roadmap — Ethnos Online

> Lộ trình phát triển chi tiết, chia thành 5 phases với milestones cụ thể.

---

## Tổng Quan Timeline

```
Phase 1 ─── Phase 2 ─── Phase 3 ─── Phase 4 ─── Phase 5
 Core        Online      Full        Polish      Launch
 Engine      MVP         Features    & Scale     & Live

 4-6w        4-6w        4-6w        3-4w        2-3w
              │                                    │
              ▼                                    ▼
         Alpha Release                       Public Release
```

**Tổng thời gian ước tính**: 17–25 tuần (~4-6 tháng)

---

## Tech Stack Decision

| Layer        | Technology             | Lý do                                        |
| ------------ | ---------------------- | --------------------------------------------- |
| **Frontend** | Next.js 14 + React 18  | SSR, routing, performance, ecosystem          |
| **Styling**  | Tailwind CSS + Framer Motion | Rapid UI + smooth animations            |
| **State**    | Zustand                | Lightweight, simple game state management     |
| **Backend**  | Node.js + Express      | JavaScript full-stack, non-blocking I/O       |
| **Realtime** | Socket.io              | WebSocket wrapper, auto-reconnect, rooms      |
| **Database** | Supabase (PostgreSQL)  | Managed DB + Auth + Realtime + Storage        |
| **Cache**    | Redis                  | Session, pub/sub, game state cache            |
| **Auth**     | Supabase Auth          | Built-in OAuth, email, session management     |
| **Deploy**   | Docker + VPS/AWS       | Containerized, easy scaling                   |
| **Testing**  | Jest + Playwright      | Unit + E2E testing                            |
| **CI/CD**    | GitHub Actions         | Automated build, test, deploy                 |

---

## Phase 1 — Core Game Engine (4–6 tuần)

> **Mục tiêu**: Rule engine hoàn chỉnh + single-player local simulation.

### 1.1. Game Logic Core
- [ ] Implement data models (Card, Band, Kingdom, Player)
- [ ] Deck builder (shuffle, dragon card insertion)
- [ ] Turn system (recruit OR play band)
- [ ] Band validation (same tribe / same color)
- [ ] Control token placement logic
- [ ] Age end detection (dragon threshold)

### 1.2. Scoring Engine
- [ ] Band glory calculation
- [ ] Kingdom glory calculation (with tie handling)
- [ ] Multi-age scoring accumulation
- [ ] Winner determination

### 1.3. Tribe Abilities (Plugin System)
- [ ] Ability registry + plugin interface
- [ ] Implement all 12 tribe abilities
- [ ] Unit tests cho từng ability

### 1.4. Local Simulation
- [ ] CLI game runner (text-based, interactive 2+ players)
- [ ] Random move generator (for automated testing / simulation)
- [ ] Simulation: chạy 1000 games → validate no crashes
- [ ] Game state serialization/deserialization

### ✅ Milestone: Có thể chơi game hoàn chỉnh qua CLI, tất cả rules chính xác.

---

## Phase 2 — Online Multiplayer MVP (4–6 tuần)

> **Mục tiêu**: 2-4 người chơi online qua browser cơ bản.

### 2.1. Backend Server
- [ ] Express + Socket.io server setup
- [ ] Room management (create, join, leave)
- [ ] Game session lifecycle
- [ ] Turn management + timer
- [ ] Event broadcasting (filtered per player)

### 2.2. Database & Auth
- [ ] Supabase project setup + migrations
- [ ] Supabase Auth (email + OAuth login)
- [ ] Profiles table + auto-create trigger
- [ ] Match history storage
- [ ] Game state snapshots

### 2.3. Frontend MVP
- [ ] Next.js project setup
- [ ] Lobby screen (room list, create, join)
- [ ] Game board layout (map, hand, market, scoreboard)
- [ ] Card selection + band playing UI
- [ ] Real-time updates via Socket.io

### 2.4. Core Multiplayer
- [ ] WebSocket authentication
- [ ] Turn enforcement (server-authoritative)
- [ ] Basic disconnect handling (auto-recruit)
- [ ] Game state sync on reconnect

### ✅ Milestone: 2-4 người chơi online, UI cơ bản nhưng chơi được.

---

## Phase 3 — Full Features (4–6 tuần)

> **Mục tiêu**: Feature-complete, 2-6 người, spectators, social.

### 3.1. Full Player Support
- [ ] 5-6 player games
- [ ] Spectator mode
- [ ] Configurable turn timer in game setup (30s / 60s / 120s / unlimited)

### 3.2. Advanced UI
- [ ] Card animations (draw, play, discard)
- [ ] Map interactions (hover tooltips, token placement)
- [ ] Scoring screen with breakdowns
- [ ] Game over screen with stats
- [ ] Responsive design (tablet/mobile)

### 3.3. Social Features
- [ ] In-game chat (text + emoji)
- [ ] Friend list
- [ ] Invite friends to room
- [ ] Player profiles

### 3.4. Game Features
- [ ] Replay system (review past games)
- [ ] Match history with detailed stats
- [ ] Custom game settings (timer, tribes selection)

### ✅ Milestone: Feature-complete game, smooth UX, bots hoạt động tốt.

---

## Phase 4 — Polish & Scale (3–4 tuần)

> **Mục tiêu**: Production quality, performance, ranking.

### 4.1. Visual Polish
- [ ] Professional artwork (cards, map, UI)
- [ ] Sound effects + background music
- [ ] Advanced animations (particles, transitions)
- [ ] Dark/light theme

### 4.2. Ranking System
- [ ] Elo rating implementation
- [ ] Leaderboard (global + friends)
- [ ] Ranked matchmaking
- [ ] Seasonal resets

### 4.3. Performance & Reliability
- [ ] Load testing (100+ concurrent games)
- [ ] Redis caching optimization
- [ ] Database query optimization
- [ ] Error monitoring (Sentry)
- [ ] Logging (structured logs)

### 4.4. Security
- [ ] Rate limiting
- [ ] Input validation/sanitization
- [ ] Anti-cheat measures
- [ ] GDPR compliance (if EU users)

### ✅ Milestone: Production-ready, mượt, đẹp, ổn định.

---

## Phase 5 — Launch & Live Ops (2–3 tuần)

> **Mục tiêu**: Deploy production + community.

### 5.1. Deployment
- [ ] Docker containerization
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] Production server setup (AWS/VPS)
- [ ] SSL/TLS + domain setup
- [ ] Monitoring + alerting

### 5.2. Launch
- [ ] Beta testing (invite 20-50 users)
- [ ] Bug fixing sprint
- [ ] Public launch
- [ ] Landing page + "How to Play" tutorial

### 5.3. Live Operations
- [ ] Analytics dashboard
- [ ] Community feedback channel
- [ ] Regular updates + bug fixes
- [ ] New tribe abilities (expansion content)

### ✅ Milestone: Game live, public access, community active.

---

## Risk Matrix

| Risk                     | Likelihood | Impact | Mitigation                           |
| ------------------------- | ---------- | ------ | ------------------------------------ |
| CMON takedown request     | Medium     | High   | Rebrand-ready architecture           |
| Complex tribe interactions| Medium     | Medium | Extensive unit testing               |
| WebSocket scaling         | Low        | High   | Redis pub/sub, horizontal scaling    |
| Player retention          | High       | Medium | Bots, quick matchmaking, ranking     |
| Art asset quality         | Medium     | Medium | AI art gen + community contributions |

---

## Success Metrics

| Metric                   | Target (6 months post-launch)  |
| ------------------------- | ------------------------------ |
| Registered users          | 500+                           |
| Daily active users        | 50+                            |
| Average game duration     | 20-40 minutes                  |
| Games per day             | 30+                            |
| Server uptime             | 99.5%+                         |
| Average response time     | <100ms                         |
| Player satisfaction       | 4.0+ / 5.0 rating             |
