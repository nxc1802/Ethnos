# 📜 Game Design Document (GDD) — Ethnos Online

> Tài liệu thiết kế tổng quan cho dự án Ethnos Online — chuyển đổi board game Ethnos (CMON) thành game online multiplayer.

---

## 1. Tổng Quan Game

| Thuộc tính        | Giá trị                                     |
| ----------------- | ------------------------------------------- |
| **Tên game**      | Ethnos Online                               |
| **Thể loại**      | Strategy / Area Control / Hand Management   |
| **Số người chơi** | 2–6 người                                   |
| **Thời lượng**    | 30–60 phút / ván                            |
| **Số Ages**       | 3 Ages (2 Ages nếu 2-3 người chơi)         |
| **Mục tiêu**      | Người chơi có nhiều Glory Points nhất thắng |
| **Nền tảng**      | Web browser (desktop + mobile responsive)   |
| **Nguyên tác**    | Ethnos by Paolo Mori, xuất bản bởi CMON     |

---

## 2. Khái Niệm Cốt Lõi

Ethnos là game chiến thuật theo lượt, trong đó người chơi:
1. **Thu thập Ally cards** từ deck hoặc market (bài ngửa)
2. **Chơi Band of Allies** — nhóm bài cùng Tribe hoặc cùng Color
3. **Đặt Control Token** vào Kingdom tương ứng trên bản đồ
4. **Kích hoạt Tribe Ability** của Leader card
5. Lặp lại cho đến khi Age kết thúc (3 Dragon cards được rút)
6. **Tính điểm** dựa trên kiểm soát vùng + kích thước band đã chơi

---

## 3. Luật Chơi Chi Tiết

### 3.1. Setup

```
Theo số người chơi:
┌──────────┬────────────┬──────────────┬──────────────┐
│ Số người │ Số Tribes  │ Dragon Cards │ Số Ages      │
├──────────┼────────────┼──────────────┼──────────────┤
│ 2        │ 5          │ 2            │ 2            │
│ 3        │ 5          │ 3            │ 2            │
│ 4        │ 6          │ 4            │ 3            │
│ 5        │ 6          │ 5            │ 3            │
│ 6        │ 6          │ 5            │ 3            │
└──────────┴────────────┴──────────────┴──────────────┘
```

**Chuẩn bị:**
1. Chọn ngẫu nhiên Tribes cho ván chơi
2. Xáo trộn tất cả Ally cards thuộc các Tribes đã chọn
3. Chia đều deck thành 2 nửa → trộn Dragon cards vào **nửa dưới**
4. Đặt 6 Glory Tokens (I, II, III) lên mỗi Kingdom trên bản đồ
5. Mỗi người chơi nhận 1 bộ Control Tokens cùng màu

### 3.2. Cấu Trúc Lượt Chơi (Turn)

Mỗi lượt, người chơi chọn **MỘT** trong hai hành động:

#### Option A: Recruit an Ally (Rút bài)
```
IF market có bài ngửa:
    Rút 1 bài từ market HOẶC từ đỉnh deck
ELSE:
    Rút 1 bài từ đỉnh deck

IF bài rút là Dragon card:
    Đặt Dragon card lên Dragon area (công khai)
    Rút thêm 1 bài thay thế
    IF số Dragon cards đã mở >= threshold:
        → Kết thúc Age ngay lập tức
```

#### Option B: Play a Band of Allies (Chơi nhóm bài)
```
1. Chọn các bài từ hand thỏa điều kiện:
   - TẤT CẢ cùng Tribe (Race) HOẶC
   - TẤT CẢ cùng Color (Region)
   - Tối thiểu 1 bài

2. Chọn 1 bài làm Leader → đặt lên trên cùng

3. Kích hoạt Tribe Ability của Leader (nếu có)

4. Đặt Control Token (nếu đủ điều kiện):
   - Leader phải có color (không phải Halfling)
   - Band size > số tokens đã có tại Kingdom đó
   - Đặt 1 token vào Kingdom tương ứng với color của Leader

5. Discard toàn bộ bài KHÔNG thuộc band → mặt ngửa vào market
   ⚠️ QUAN TRỌNG: Bài discard KHÔNG phải bài trong band!
   Tất cả bài còn lại trên tay (không chọn vào band) bị bỏ ra market

6. Band đã chơi → đặt úp trước mặt người chơi (để tính điểm cuối Age)
```

### 3.3. Kết Thúc Age

```
TRIGGER: Khi Dragon card thứ N được rút (N = threshold theo số người)

IMMEDIATELY:
1. Current player KẾT THÚC lượt
2. Tất cả người chơi BỎ toàn bộ hand cards vào discard (mặt ngửa)

SCORING:
1. Kingdom Glory:
   - Age 1: Chỉ #1 nhận token I
   - Age 2: #1 nhận token II, #2 nhận token I
   - Age 3: #1 nhận token III, #2 nhận token II, #3 nhận token I
   - Hòa: Cộng điểm các vị trí hòa, chia đều (round down)

2. Band Glory:
   ┌───────────┬────────┐
   │ Band Size │ Points │
   ├───────────┼────────┤
   │ 1         │ 0      │
   │ 2         │ 1      │
   │ 3         │ 3      │
   │ 4         │ 6      │
   │ 5         │ 10     │
   │ 6+        │ 15     │
   └───────────┴────────┘

3. Tribe-specific scoring (Giants, Trolls, etc.)
```

### 3.4. Kết Thúc Game

```
Sau Age cuối cùng (Age 2 hoặc Age 3 tùy số người):
- Tổng hợp tất cả Glory Points
- Người chơi có nhiều Glory nhất → THẮNG
- Hòa: Người chơi có nhiều Control Tokens trên map hơn thắng
- Vẫn hòa: Chia sẻ chiến thắng
```

---

## 4. Bản Đồ & Kingdoms (6 vùng)

```
┌─────────────────────────────────────────────────┐
│                  ETHNOS MAP                     │
│                                                 │
│   ┌─────────┐  ┌──────────┐  ┌──────────┐     │
│   │  RED    │  │  BLUE    │  │  GREEN   │     │
│   │ Crimson │  │  Azure   │  │  Verdant │     │
│   │ Kingdom │  │  Kingdom │  │  Kingdom │     │
│   └─────────┘  └──────────┘  └──────────┘     │
│                                                 │
│   ┌─────────┐  ┌──────────┐  ┌──────────┐     │
│   │ ORANGE  │  │  PURPLE  │  │  GRAY    │     │
│   │  Amber  │  │  Mystic  │  │  Stone   │     │
│   │ Kingdom │  │  Kingdom │  │  Kingdom │     │
│   └─────────┘  └──────────┘  └──────────┘     │
│                                                 │
└─────────────────────────────────────────────────┘
```

Mỗi Kingdom:
- Có 1 màu riêng biệt (trùng với color trên Ally cards)
- Được gán 3 Glory Tokens (random) → sắp xếp I < II < III
- Kết nối với các Kingdom lân cận (cho tương tác visual)

---

## 5. Twelve Tribes (Factions) — Đặc Tả Ability

> Mỗi ván chơi chỉ dùng 5–6 Tribes (ngẫu nhiên). Mỗi Tribe có 12 cards (2 cards mỗi color).

### 5.1. Centaurs — Tốc Độ
```yaml
Tribe:    Centaurs
Cards:    12 (2 per color)
Trigger:  Khi Band với Centaur leader được chơi
Effect:   Sau khi đặt Control Token, người chơi có thể
          chơi thêm MỘT band nữa ngay lập tức
Stacking: Không (chỉ 1 extra band per turn)
Note:     Band thứ 2 hoạt động bình thường (có thể
          trigger ability khác)
```

### 5.2. Dwarves — Thợ Mỏ
```yaml
Tribe:    Dwarves
Cards:    12
Trigger:  Khi tính Band Glory cuối Age
Effect:   Band với Dwarf leader được tính thêm +1 size
          (VD: band size 3 → tính như size 4 → 6 điểm)
Stacking: Áp dụng cho MỖI band có Dwarf leader
Note:     Chỉ ảnh hưởng Band Glory scoring, không ảnh hưởng
          điều kiện đặt Control Token
```

### 5.3. Elves — Khôn Ngoan
```yaml
Tribe:    Elves
Cards:    12
Trigger:  Khi Band với Elf leader được chơi
Effect:   Sau khi discard hand, được GIỮ LẠI 1 bài cho
          mỗi Elf trong band (max = band size)
Stacking: Tự áp dụng (nhiều Elf = giữ nhiều bài hơn)
Note:     Bài giữ lại do người chơi tự chọn từ hand
```

### 5.4. Giants — Gã Khổng Lồ
```yaml
Tribe:    Giants
Cards:    12
Trigger:  Khi Band với Giant leader được chơi
Effect:   Nhận Giant Token nếu band size lớn nhất (hoặc
          bằng) so với band Giant hiện tại lớn nhất.
          Cuối Age, người giữ Giant Token nhận bonus Glory
          theo bảng sau:
          ┌──────────┬────────┐
          │ Band Size│ Bonus  │
          ├──────────┼────────┤
          │ 1        │ 1      │
          │ 2        │ 3      │
          │ 3        │ 6      │
          │ 4        │ 10     │
          │ 5        │ 15     │
          │ 6+       │ 21     │
          └──────────┴────────┘
Stacking: Giant Token chỉ có 1, truyền lại khi bị vượt
```

### 5.5. Halflings — Nửa Người
```yaml
Tribe:    Halflings
Cards:    24 (GẤP ĐÔI - 4 per color thay vì 2)
Trigger:  Passive
Effect:   Halflings KHÔNG CÓ color → KHÔNG THỂ đặt
          Control Token khi Halfling là leader.
          Bù lại: Số lượng cards gấp đôi → dễ tạo band lớn
Stacking: N/A
Note:     Halfling cards có tất cả colors (wild cho color
          matching) HOẶC không có color (tùy edition)
```

### 5.6. Merfolk — Người Cá
```yaml
Tribe:    Merfolk
Cards:    12
Trigger:  Khi Band với Merfolk leader được chơi
Effect:   Tiến 1 bước trên Merfolk Board track.
          Track cho phép đặt Control Token ở BẤT KỲ
          Kingdom nào (không phụ thuộc color)
          Merfolk Board levels:
          ┌───────┬─────────────┐
          │ Level │ Ability      │
          ├───────┼─────────────┤
          │ 0     │ Không        │
          │ 1     │ Đặt bất kỳ  │
          │ 2     │ Đặt bất kỳ  │
          │ 3+    │ Đặt bất kỳ  │
          └───────┴─────────────┘
Stacking: Track position tích lũy qua các lượt
Note:     Track reset mỗi Age
```

### 5.7. Minotaurs — Bò Mộng
```yaml
Tribe:    Minotaurs
Cards:    12
Trigger:  Khi kiểm tra điều kiện đặt Control Token
Effect:   Band với Minotaur leader cần ÍT HƠN 1 bài
          để đặt token (band size >= existing tokens,
          thay vì > existing tokens)
Stacking: Không
Note:     Minotaur band size 1 có thể đặt token ở
          Kingdom đã có 1 token
```

### 5.8. Orcs — Thú Chiến
```yaml
Tribe:    Orcs
Cards:    12
Trigger:  Khi Band với Orc leader được chơi
Effect:   Đặt 1 Orc token lên Orc Board (cá nhân).
          Cuối Age, nhận Glory dựa trên số Orc tokens:
          ┌────────┬────────┐
          │ Tokens │ Glory  │
          ├────────┼────────┤
          │ 1      │ 1      │
          │ 2      │ 3      │
          │ 3      │ 6      │
          │ 4+     │ 10     │
          └────────┴────────┘
Stacking: Tokens tích lũy
Note:     Orc Board reset mỗi Age
```

### 5.9. Skeleton Warriors — Chiến Binh Xương
```yaml
Tribe:    Skeleton Warriors (Skeletons)
Cards:    12
Trigger:  Khi Band với Skeleton leader được chơi
Effect:   Được rút thêm 2 bài từ deck vào hand ngay lập tức
Stacking: Không
Note:     Bài rút có thể là Dragon card → trigger Age end
```

### 5.10. Trolls — Quỷ Lùn
```yaml
Tribe:    Trolls
Cards:    12
Trigger:  Khi Band với Troll leader được chơi
Effect:   Nhận 1 Troll Token. Token dùng để phá hòa
          (tiebreaker) khi tính Kingdom Glory.
          Ai có nhiều Troll Tokens hơn thắng hòa
Stacking: Tokens tích lũy, dùng xuyên suốt game
Note:     Rất mạnh ở late game khi tranh Kingdom
```

### 5.11. Wingfolk — Tộc Bay
```yaml
Tribe:    Wingfolk
Cards:    12
Trigger:  Khi Band với Wingfolk leader được chơi
Effect:   Wingfolk leader đóng vai trò WILD COLOR.
          Có thể đặt Control Token ở BẤT KỲ Kingdom nào
          (không cần match color)
Stacking: N/A
Note:     Khác Merfolk: không cần track, trực tiếp wild
```

### 5.12. Wizards — Phù Thủy
```yaml
Tribe:    Wizards
Cards:    12
Trigger:  Khi tạo Band
Effect:   Wizard cards đóng vai trò WILD TRIBE.
          Có thể match với bất kỳ Tribe nào khi tạo band
          (VD: 2 Centaur + 1 Wizard = valid Centaur band)
Stacking: N/A
Note:     KHÔNG THỂ tạo band toàn Wizard (phải có ít nhất
          1 card non-Wizard để xác định Tribe)
```

---

## 6. Game Flow Diagram

```
┌─────────────────────────────────────────────┐
│                 GAME START                   │
│  Setup: Chọn Tribes, Shuffle, Deal tokens   │
└──────────────────┬──────────────────────────┘
                   ▼
         ┌─────────────────┐
         │   AGE START      │ ◄─── Reset: Hands, Dragon
         │   (1, 2, hoặc 3)│      cards, Orc/Merfolk boards
         └────────┬────────┘
                  ▼
    ┌──────────────────────────┐
    │   Active Player Turn     │
    │                          │
    │  ┌────────┐ ┌──────────┐│
    │  │Recruit │ │Play Band ││
    │  │  Ally  │ │          ││
    │  └────┬───┘ └────┬─────┘│
    │       │          │       │
    │       ▼          ▼       │
    │  Rút bài    Chọn leader │
    │  (deck/     Trigger      │
    │  market)    ability      │
    │             Đặt token    │
    │             Discard hand │
    └──────────────┬───────────┘
                   ▼
         ┌─────────────────┐    YES
         │ Dragon threshold?├────────► AGE END
         │ (3 dragons rút)  │         → Scoring
         └────────┬────────┘         → Reset
                  │ NO
                  ▼
         Next Player Turn ──────────►  ↑ Loop
                                        │
         ┌─────────────────┐            │
         │  LAST AGE END?  ├─── NO ────►┘
         │                 │
         └────────┬────────┘
                  │ YES
                  ▼
         ┌─────────────────┐
         │   GAME OVER      │
         │  Tổng hợp Glory  │
         │  Xác định Winner │
         └─────────────────┘
```

---

## 7. Biến Thể Theo Số Người Chơi

| Yếu tố              | 2P     | 3P     | 4P     | 5P     | 6P     |
| -------------------- | ------ | ------ | ------ | ------ | ------ |
| Tribes               | 5      | 5      | 6      | 6      | 6      |
| Dragon Cards         | 2      | 3      | 4      | 5      | 5      |
| Số Ages              | 2      | 2      | 3      | 3      | 3      |
| Scoring vùng Age cuối| Top 1-2| Top 1-2| Top 1-3| Top 1-3| Top 1-3|

---

## 8. Glossary (Thuật Ngữ)

| Thuật ngữ         | Giải thích                                            |
| ------------------ | ----------------------------------------------------- |
| **Ally Card**      | Bài tượng trưng cho 1 ally, có Tribe + Color          |
| **Band**           | Nhóm bài cùng Tribe hoặc cùng Color                  |
| **Leader**         | Bài đặt trên cùng band, quyết định ability + region   |
| **Tribe/Race/Clan**| Chủng tộc của ally (12 loại)                          |
| **Color/Region**   | Màu đại diện cho 1 Kingdom trên map (6 màu)          |
| **Kingdom**        | Vùng đất trên bản đồ, tranh kiểm soát                |
| **Dragon Card**    | Bài trigger kết thúc Age khi đủ số lượng              |
| **Glory Points**   | Điểm số, quyết định người thắng                       |
| **Control Token**  | Marker đặt trên map đánh dấu kiểm soát               |
| **Market**         | Khu vực bài ngửa, ai cũng có thể rút                 |
| **Age/Epoch**      | 1 vòng chơi lớn, game có 2-3 Ages                    |

---

## 9. Mục Tiêu Thiết Kế Online

### Must Have
- [ ] Multiplayer real-time (2-6 người)
- [ ] Rule engine chính xác 100% so với board game gốc
- [ ] Turn timer (tùy chỉnh: 30s / 60s / 120s / unlimited)
- [ ] Auto-save game state (reconnect nếu disconnect)
- [ ] Spectator mode

### Should Have
- [ ] AI bot (dễ/trung bình/khó) để fill slot
- [ ] Replay system (xem lại ván đã chơi)
- [ ] Elo / MMR ranking system
- [ ] Chat in-game (text + emoji)
- [ ] Sound effects + animations

### Nice to Have
- [ ] Mobile app (PWA)
- [ ] Tournament mode
- [ ] Custom rules (house rules)
- [ ] Skin / theme cho cards và map
- [ ] Leaderboard toàn cầu
