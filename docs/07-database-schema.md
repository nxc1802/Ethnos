# 🗄️ Database Schema Document

> Thiết kế database cho Ethnos Online — **Supabase** (PostgreSQL managed), tối ưu cho game data persistence và analytics.
>
> **Lưu ý**: Supabase cung cấp PostgreSQL + Auth + Realtime + Storage. Table schema dưới đây tương thích hoàn toàn với Supabase. Authentication sẽ dùng Supabase Auth thay vì tự quản lý `password_hash`.

---

## 1. ER Diagram

```mermaid
erDiagram
    USERS ||--o{ MATCHES_PLAYERS : plays
    MATCHES ||--o{ MATCHES_PLAYERS : has
    MATCHES ||--o{ GAME_SNAPSHOTS : saves
    MATCHES ||--o{ GAME_EVENTS : logs
    USERS ||--o{ FRIENDSHIPS : has
    USERS ||--o{ USER_STATS : tracks

    USERS {
        uuid id PK
        varchar username UK
        varchar email UK
        varchar password_hash
        varchar avatar_url
        int elo_rating
        timestamp created_at
        timestamp last_login_at
        boolean is_active
    }

    MATCHES {
        uuid id PK
        varchar status
        int player_count
        int total_ages
        jsonb config
        jsonb tribes_in_game
        uuid winner_id FK
        timestamp started_at
        timestamp ended_at
    }

    MATCHES_PLAYERS {
        uuid id PK
        uuid match_id FK
        uuid user_id FK
        int turn_order
        varchar player_color
        int final_score
        int final_rank
        int elo_change
        boolean is_bot
    }

    GAME_SNAPSHOTS {
        uuid id PK
        uuid match_id FK
        int age
        int turn_number
        jsonb state
        timestamp created_at
    }

    GAME_EVENTS {
        uuid id PK
        uuid match_id FK
        int sequence
        varchar event_type
        jsonb event_data
        uuid player_id
        timestamp created_at
    }

    USER_STATS {
        uuid user_id PK_FK
        int total_games
        int wins
        int losses
        float win_rate
        int current_streak
        int best_streak
        jsonb favorite_tribes
        jsonb kingdom_win_rates
        timestamp updated_at
    }

    FRIENDSHIPS {
        uuid id PK
        uuid user_a FK
        uuid user_b FK
        varchar status
        timestamp created_at
    }
```

---

## 2. Table Definitions

### 2.1. profiles (extends Supabase auth.users)

```sql
-- Supabase Auth xử lý đăng ký/đăng nhập (email, OAuth, etc.)
-- Table này mở rộng thông tin user profile
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username VARCHAR(30) UNIQUE NOT NULL,
    display_name VARCHAR(50),
    avatar_url VARCHAR(500),
    elo_rating INT DEFAULT 1000,
    is_active BOOLEAN DEFAULT true,
    is_admin BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_login_at TIMESTAMPTZ,
    preferences JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX idx_profiles_username ON profiles(username);
CREATE INDEX idx_profiles_elo ON profiles(elo_rating DESC);

-- Auto-create profile on user signup (Supabase trigger)
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'username');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
```

### 2.2. matches

```sql
CREATE TABLE matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    status VARCHAR(20) NOT NULL DEFAULT 'waiting',
    -- waiting, in_progress, scoring, completed, abandoned
    player_count INT NOT NULL CHECK (player_count BETWEEN 2 AND 6),
    total_ages INT NOT NULL CHECK (total_ages IN (2, 3)),
    config JSONB NOT NULL DEFAULT '{}',
    tribes_in_game JSONB NOT NULL, -- ["centaur","elf","giant"...]
    winner_id UUID REFERENCES users(id),
    is_ranked BOOLEAN DEFAULT false,
    started_at TIMESTAMPTZ,
    ended_at TIMESTAMPTZ,
    duration_seconds INT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_matches_status ON matches(status);
CREATE INDEX idx_matches_created ON matches(created_at DESC);
```

### 2.3. matches_players

```sql
CREATE TABLE matches_players (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id), -- NULL for bots
    turn_order INT NOT NULL,
    player_color VARCHAR(20) NOT NULL,
    final_score INT,
    final_rank INT,
    elo_before INT,
    elo_after INT,
    elo_change INT,
    is_bot BOOLEAN DEFAULT false,
    bot_difficulty VARCHAR(10),
    disconnected_at TIMESTAMPTZ,
    UNIQUE(match_id, turn_order)
);

CREATE INDEX idx_mp_match ON matches_players(match_id);
CREATE INDEX idx_mp_user ON matches_players(user_id);
```

### 2.4. game_snapshots

```sql
CREATE TABLE game_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    age INT NOT NULL,
    turn_number INT NOT NULL,
    snapshot_type VARCHAR(20) NOT NULL,
    -- age_start, periodic, disconnect, pre_scoring
    state JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_snap_match ON game_snapshots(match_id, turn_number);
```

### 2.5. game_events

```sql
CREATE TABLE game_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    sequence INT NOT NULL,
    event_type VARCHAR(30) NOT NULL,
    event_data JSONB NOT NULL,
    player_id UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(match_id, sequence)
);

CREATE INDEX idx_events_match ON game_events(match_id, sequence);
```

### 2.6. user_stats

```sql
CREATE TABLE user_stats (
    user_id UUID PRIMARY KEY REFERENCES users(id),
    total_games INT DEFAULT 0,
    wins INT DEFAULT 0,
    losses INT DEFAULT 0,
    draws INT DEFAULT 0,
    win_rate FLOAT DEFAULT 0.0,
    current_streak INT DEFAULT 0,
    best_streak INT DEFAULT 0,
    avg_score FLOAT DEFAULT 0.0,
    favorite_tribes JSONB DEFAULT '{}',
    -- {"centaur": 15, "elf": 10, ...}
    kingdom_stats JSONB DEFAULT '{}',
    -- {"red": {"controlled": 5, "scored": 20}, ...}
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 2.7. friendships

```sql
CREATE TABLE friendships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_a UUID NOT NULL REFERENCES users(id),
    user_b UUID NOT NULL REFERENCES users(id),
    status VARCHAR(20) DEFAULT 'pending',
    -- pending, accepted, blocked
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CHECK (user_a < user_b),
    UNIQUE(user_a, user_b)
);
```

---

## 3. Elo Rating System

```typescript
// K-factor based on games played
function getKFactor(gamesPlayed: number): number {
  if (gamesPlayed < 30) return 40;   // New player: volatile
  if (gamesPlayed < 100) return 20;  // Intermediate
  return 10;                          // Veteran: stable
}

// Elo calculation (multiplayer adaptation)
function calculateEloChange(
  playerElo: number,
  opponents: { elo: number; rank: number }[],
  playerRank: number
): number {
  const K = getKFactor(gamesPlayed);
  let totalChange = 0;

  for (const opp of opponents) {
    const expected = 1 / (1 + Math.pow(10, (opp.elo - playerElo) / 400));
    const actual = playerRank < opp.rank ? 1 : playerRank === opp.rank ? 0.5 : 0;
    totalChange += K * (actual - expected);
  }

  return Math.round(totalChange / opponents.length);
}
```

---

## 4. Key Queries

```sql
-- Leaderboard (top 100)
SELECT u.username, u.elo_rating, us.wins, us.total_games, us.win_rate
FROM users u JOIN user_stats us ON u.id = us.user_id
WHERE u.is_active = true
ORDER BY u.elo_rating DESC LIMIT 100;

-- Player match history
SELECT m.id, m.ended_at, mp.final_score, mp.final_rank, mp.elo_change,
       m.player_count, m.tribes_in_game
FROM matches_players mp
JOIN matches m ON mp.match_id = m.id
WHERE mp.user_id = $1 AND m.status = 'completed'
ORDER BY m.ended_at DESC LIMIT 20;

-- Active games count
SELECT COUNT(*) FROM matches WHERE status = 'in_progress';
```

---

## 5. Data Retention

| Data             | Retention    | Notes                        |
| ----------------- | ------------ | ---------------------------- |
| Active game state | In-memory    | Redis + RAM during game      |
| Game snapshots    | 90 days      | Deleted after, except ranked |
| Game events       | 90 days      | For replay system            |
| Match results     | Forever      | Stats, history, leaderboard  |
| User data         | Forever      | Until account deletion       |
