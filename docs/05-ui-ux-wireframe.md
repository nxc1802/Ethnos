# 🎨 UI/UX Wireframe Document

> Thiết kế giao diện người dùng cho Ethnos Online.

---

## 1. Design Principles

| Nguyên tắc             | Mô tả                                              |
| ----------------------- | --------------------------------------------------- |
| **Board Game Feel**     | Cảm giác chơi board game thật, fantasy medieval     |
| **Information Clarity** | Luôn rõ: lượt ai, có thể làm gì, score bao nhiêu  |
| **Minimal Clicks**      | 1-2 click per action, click-to-select cards         |
| **Responsive**          | Desktop-first, tablet landscape, mobile basic       |

---

## 2. Screen Flow

```
Landing Page → Login/Register → Lobby → Game Room (Pre-game) → Game Board
                                                                    │
                                                 Scoring Summary ◄──┘
                                                     │
                                                 Game Over → Replay / Rematch / Lobby
Side screens: Profile, Match History, Rankings, Settings
```

---

## 3. Game Board — Main Layout ⭐

```
┌───────────────────────────────────────────────────────────┐
│ TOP BAR: Age 2/3 | Turn: Player_A | Deck: 23 | 🐉 1/4 | ⏱ 0:45 │
├───────────────────────────┬───────────────────────────────┤
│                           │ SCOREBOARD                    │
│     🗺️ MAP AREA           │ 1. Player_A: 24 🏆            │
│                           │ 2. Player_B: 18 🏆            │
│  ┌─────┐ ┌─────┐ ┌─────┐│ 3. You: 12 🏆                 │
│  │ RED │─│BLUE │─│GREEN││                                │
│  │🔴🔴 │ │ 🔵  │ │🟢🟢 ││ TRIBES IN GAME                │
│  └──┬──┘ └──┬──┘ └──┬──┘│ ⚔️Centaur 🧝Elf 👹Giant       │
│  ┌──┴──┐ ┌──┴──┐ ┌──┴──┐│ 🐂Minotaur 🧌Troll ⛏️Dwarf    │
│  │ORNG │─│PURP │─│GRAY ││                                │
│  │ 🟠  │ │🟣🟣 │ │     ││ PLAYED BANDS                   │
│  └─────┘ └─────┘ └─────┘│ [Band 3][Band 2][Band 4]       │
│                           │                                │
├───────────────────────────┴───────────────────────────────┤
│ 📦 MARKET: [Cent🔴][Elf🔵][Gnt🟢][Trl🟠][Min🟣]         │
├───────────────────────────────────────────────────────────┤
│ 🃏 YOUR HAND: [Cent🔴✓][Cent🔵✓][Elf🟢][Gnt🟢][Trl🟠✓] │
│ Selected: 3 cards | Valid Band: ❌                         │
│ [📥 RECRUIT] [▶️ PLAY BAND (disabled)] [🔄 DESELECT]     │
├───────────────────────────────────────────────────────────┤
│ 💬 Chat: Player_A: "Nice!"              [Type...] [Send] │
└───────────────────────────────────────────────────────────┘
```

---

## 4. Key Interactions

### 4.1. Building & Playing a Band
1. **Click** cards in hand → cards lift up (selected)
2. System validates in real-time: ✅ same tribe/color → PLAY BAND button activates
3. Click **PLAY BAND** → leader selection popup appears
4. Choose leader → see ability preview + target kingdom
5. Confirm → animate band, trigger ability, place token, discard rest

### 4.2. Recruiting
- Click card in market → slides to hand
- Click "Draw from Deck" → card flips from deck to hand
- If Dragon: fire effect, dragon counter updates

### 4.3. Map Hover
- Hover kingdom → tooltip: Glory tokens (I/II/III), control tokens by player, tokens needed

---

## 5. Scoring Screen (End of Age)

| Section          | Content                                           |
| ----------------- | ------------------------------------------------- |
| Kingdom Glory     | Table: each kingdom → #1, #2, #3 with glory      |
| Band Glory        | Player → band sizes → total glory                 |
| Tribe Bonuses     | Giant/Orc/Troll special scoring                   |
| Updated Scoreboard| Ranked list with +delta indicators                |

---

## 6. Responsive Strategy

| Viewport              | Layout                                         |
| ---------------------- | ---------------------------------------------- |
| Desktop (1280px+)      | Full side-by-side: Map 60% + Sidebar 40%       |
| Tablet (768-1279px)    | Map fullscreen, scoreboard collapsible overlay  |
| Mobile (<768px)        | Tab navigation: Map / Hand / Score             |

---

## 7. Animations

| Action             | Effect                          | Duration |
| ------------------- | ------------------------------- | -------- |
| Draw card           | Slide from source to hand       | 300ms    |
| Play band           | Cards fan out, leader highlights | 500ms    |
| Place token         | Token drops with bounce         | 600ms    |
| Dragon revealed     | Card flip + fire effect         | 800ms    |
| Age end             | Darken + scoring overlay        | 1000ms   |
| Winner              | Confetti + crown animation      | 2000ms   |

---

## 8. Theme

```css
/* Fantasy medieval dark theme */
--bg-dark:         #1A1A2E;    /* Main background */
--bg-card:         #16213E;    /* Panels */
--color-gold:      #D4AF37;    /* Primary accent */
--color-brown:     #2C1810;    /* Secondary */
--text-primary:    #E8D5B7;    /* Warm white */
--font-heading:    'Cinzel', serif;
--font-body:       'Inter', sans-serif;

/* Kingdom colors */
--k-red: #C0392B;  --k-blue: #2980B9;  --k-green: #27AE60;
--k-orange: #E67E22;  --k-purple: #8E44AD;  --k-gray: #7F8C8D;
```
