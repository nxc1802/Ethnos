
---

# 📌 1️⃣ Game Design Document (GDD) – BẮT BUỘC

Đây là tài liệu quan trọng nhất.

## 🎯 Mục đích

* Viết lại toàn bộ luật Ethnos theo dạng logic máy hiểu được
* Chuyển rulebook thành system specification

## 📄 Nội dung cần có:

### 1. Tổng quan game

* Tên game
* Số người chơi
* Thời lượng
* Mục tiêu thắng

### 2. Component list

* Số lượng card
* Số lượng token control
* Map regions
* 12 factions (mỗi faction có ability gì)

👉 Quan trọng: phải convert tất cả thành **data structure**

Ví dụ:

```
Card {
  id
  race
  region_color
}
```

---

### 3. Core Mechanics Breakdown

Phải viết dưới dạng logic:

#### Turn Structure:

* Rút bài
* Hoặc chơi band
* Trigger ability
* Check end of epoch

#### Epoch Ending Condition:

* Khi deck còn X cards (bao nhiêu?)
* Hoặc khi Dragon cards xuất hiện đủ?

👉 Viết chính xác từng condition.

---

### 4. Faction Ability Specification

Phần này cực kỳ quan trọng.

Ví dụ format:

```
Faction: Giants
Trigger: When band played
Effect: Score extra points equal to band size
Stacking: Yes/No
```

Bạn cần tách riêng từng ability thành rule độc lập.

---

# 📌 2️⃣ Game State Architecture Document

Ethnos là game state-driven.
Bạn cần thiết kế cấu trúc state trước khi code.

## Ví dụ cấu trúc:

```
GameState {
  players[]
  currentPlayer
  epoch
  deck[]
  market[]
  mapRegions[]
}
```

Phải định nghĩa:

* Những gì public
* Những gì private (hand)
* Những gì broadcast real-time

---

# 📌 3️⃣ Rule Engine Design Document

Vì Ethnos có nhiều faction ability khác nhau.

Bạn cần chọn 1 trong 2 hướng:

### 🔹 Hard-code logic

Dễ làm nhưng khó scale.

### 🔹 Ability Plugin System (nên làm)

Mỗi faction là một module độc lập.

Ví dụ:

```
interface Ability {
   onBandPlayed()
   onEpochEnd()
}
```

---

# 📌 4️⃣ UI/UX Wireframe Document

Trước khi code frontend, bạn cần phác:

* Màn hình lobby
* Màn hình game board
* Hand area
* Market area
* Notification area

👉 Nên vẽ Figma trước.

Câu hỏi quan trọng:

* Có cho drag & drop không?
* Hay click select?

---

# 📌 5️⃣ Multiplayer Architecture Document

Ethnos là turn-based.

Bạn cần xác định:

* WebSocket hay REST?
* Server authoritative hay client?
* Xử lý disconnect?
* Save game?
* Async play có không?

---

# 📌 6️⃣ Database Schema Document

Bạn cần lưu:

* User
* Match
* GameState snapshot
* Match history
* Elo ranking (nếu có)

---

# 📌 7️⃣ Licensing & Legal Document (Nếu có ý định public)

* CMON đang giữ bản quyền
* Bạn không được thương mại hóa nếu không license
* Nếu chỉ build demo cá nhân → ok

---

# 📌 8️⃣ Technical Stack Decision Document

Bạn phải quyết định trước:

| Layer    | Gợi ý              |
| -------- | ------------------ |
| Frontend | React / NextJS     |
| Backend  | NodeJS + Socket.io |
| DB       | PostgreSQL         |
| Realtime | WebSocket          |
| Deploy   | AWS / GCP          |

---

# 📌 9️⃣ Project Roadmap

Chia thành phase:

### Phase 1 – Single player local simulation

* Chạy được rule engine
* Test logic

### Phase 2 – Online multiplayer

* Lobby
* Turn system

### Phase 3 – Polish

* Animation
* UX
* Ranking

---

# 🧠 Tóm lại — bạn cần 9 tài liệu trước khi code:

1. GDD (Game Design Document)
2. Component & Data Model Spec
3. Game State Architecture
4. Rule Engine Spec
5. UI/UX Wireframe
6. Multiplayer Architecture
7. Database Schema
8. Legal Consideration
9. Roadmap

---
