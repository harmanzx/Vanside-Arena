# Vanside Arena – Database Design (24CSE0209 DBMS)

## 1. ER diagram

```mermaid
erDiagram
    USERS ||--o{ TOURNAMENT_REGISTRATIONS : "registers"
    TOURNAMENTS ||--o{ TOURNAMENT_REGISTRATIONS : "has"
    USERS |o--o{ TOURNAMENTS : "hosts"
    GAMES ||--o{ TOURNAMENTS : "played in"
    USERS ||--o{ PLAYER_STATS : "has"
    GAMES ||--o{ PLAYER_STATS : "ranked in"
    USERS ||--o{ CLANS : "leads"
    GAMES ||--o{ CLANS : "plays"
    CLANS ||--o{ CLAN_MEMBERS : "has"
    USERS |o--o| CLAN_MEMBERS : "belongs to (max 1)"
    CLANS ||--o{ CLAN_WARS : "clan A"
    CLANS ||--o{ CLAN_WARS : "clan B"
    GAMES ||--o{ CLAN_WARS : "game"
    USERS ||--o{ HOSTED_MATCHES : "hosts"
    GAMES ||--o{ HOSTED_MATCHES : "game"
    HOSTED_MATCHES ||--o{ MATCH_PLAYERS : "has"
    USERS ||--o{ MATCH_PLAYERS : "joins"
    HOSTED_MATCHES ||--o{ MATCH_REPORTS : "reported in"
    USERS ||--o{ MATCH_REPORTS : "files"
    USERS ||--o{ WALLET_TRANSACTIONS : "owns"

    USERS { int user_id PK
            string username UK
            string email UK
            string password_hash
            enum role
            int coins }
    GAMES { int game_id PK
            string game_key UK
            string name
            string genre }
    TOURNAMENTS { int tournament_id PK
                  int game_id FK
                  int host_id FK
                  string name
                  datetime start_at
                  int entry_fee
                  int max_players }
    TOURNAMENT_REGISTRATIONS { int registration_id PK
                  int tournament_id FK
                  int user_id FK }
    PLAYER_STATS { int user_id PK,FK
                   int game_id PK,FK
                   int wins
                   int matches_played
                   int points }
    CLANS { int clan_id PK
            string name UK
            string tag UK
            int game_id FK
            int leader_id FK
            int max_members }
    CLAN_MEMBERS { int clan_id PK,FK
                   int user_id PK,FK }
    CLAN_WARS { int war_id PK
                int clan_a_id FK
                int clan_b_id FK
                int winner_clan_id FK }
    HOSTED_MATCHES { int match_id PK
                     int host_id FK
                     int game_id FK
                     int slots
                     string room_code }
    MATCH_PLAYERS { int match_id PK,FK
                    int user_id PK,FK }
    MATCH_REPORTS { int report_id PK
                    int match_id FK
                    int reporter_id FK
                    int reviewed_by FK
                    enum status }
    WALLET_TRANSACTIONS { bigint txn_id PK
                          int user_id FK
                          int amount
                          enum txn_type }
```

`SECURITY_SETTINGS` and `AUDIT_LOG` are stand-alone admin tables (no relationships).

**Relationship types.** `USERS–TOURNAMENTS` is many-to-many, resolved by `TOURNAMENT_REGISTRATIONS`; `USERS–HOSTED_MATCHES` many-to-many via `MATCH_PLAYERS`; `USERS–GAMES` many-to-many via `PLAYER_STATS`; `USERS–CLANS` one-to-many (membership) with `UNIQUE(user_id)` so a player is in at most one clan. `CLAN_WARS` has two foreign keys to `CLANS` (a recursive relationship: clan vs clan, with `CHECK (clan_a_id <> clan_b_id)`).

## 2. Normalization (what was wrong with the localStorage data, and the fix)

The frontend stores one big JSON object per tournament / clan. Converting it directly would violate several normal forms:

| Frontend structure | Problem | Normal form broken | Fix in this schema |
|---|---|---|---|
| `tournament.players = ['a','b']` (array in one field) | multi-valued attribute | **1NF** | separate table `tournament_registrations` (one row per player per tournament) |
| `vanside-joined-tournaments` (list of ids stored separately) | the same fact stored twice, can disagree | redundancy | one source of truth: the registrations table |
| `clan.leader = 'RexNova'`, `clan.game = 'valorant'` (text) | names repeated; renaming a player/game means editing many rows | **3NF** (transitive: clan → leader name) | `leader_id` and `game_id` foreign keys |
| `clan.members = 12`, `clan.status = 'Full'` | derived data stored; goes stale when someone joins | **3NF / redundancy** | not stored: `fn_clan_member_count()` and view `v_clan_standings` |
| leaderboard rows `[name, rank, wins, matches, points]` per game | player name repeated per game | **2NF** (name depends only on player, not on player+game) | `users` holds the name; `player_stats(user_id, game_id, …)` holds only per-game facts |
| user object `{rank, wins, matches}` | totals duplicate the per-game stats | redundancy | computed in view `v_player_profile` |
| tournament status (`UPCOMING/LIVE/COMPLETED`) | depends on the current time, not on the key | derived | `fn_tournament_status(start_at)` |

**Functional dependencies (examples).**
- `user_id → username, email, role, coins`; `email → user_id`; `username → user_id`
- `tournament_id → game_id, host_id, name, format, start_at, entry_fee, prize, max_players`
- `(user_id, game_id) → rank_title, wins, matches_played, points`  (full dependency on the whole composite key ⇒ 2NF)
- `(tournament_id, user_id) → registered_at`
- `clan_id → name, tag, game_id, leader_id, max_members, wins, losses, points`; `tag → clan_id`

Every determinant above is a candidate key of its table, so each relation is in **BCNF** (and therefore 3NF). Decompositions are **lossless** (joins on the primary/foreign keys rebuild the original data) and **dependency-preserving**.

*One deliberate trade-off:* `rank_title` in `player_stats` is derivable from `points` (`fn_rank_from_points`) but is stored because the website shows game-specific titles (Radiant, Conqueror…) that a single function cannot reproduce; a trigger keeps it in sync when points change.

## 3. Relational algebra for typical website queries

| Page action | Relational algebra | SQL |
|---|---|---|
| Valorant tournaments | `σ game_key='valorant'(TOURNAMENTS ⋈ GAMES)` | `SELECT … FROM tournaments JOIN games … WHERE game_key='valorant'` |
| Names of players who joined tournament 1 | `π username(USERS ⋈ σ tournament_id=1(TOURNAMENT_REGISTRATIONS))` | join + WHERE |
| Players in Valorant **and** CS2 | `π user_id(σ game_id=1 PLAYER_STATS) ∩ π user_id(σ game_id=3 PLAYER_STATS)` | `INTERSECT` |
| Players who never joined a tournament | `π user_id(USERS) − π user_id(TOURNAMENT_REGISTRATIONS)` | `NOT EXISTS` / `EXCEPT` |
| Players who played **every** game (division) | `PLAYER_STATS(user_id, game_id) ÷ π game_id(GAMES)` | `GROUP BY user_id HAVING COUNT(DISTINCT game_id) = (SELECT COUNT(*) FROM games)` |

## 4. Where each syllabus topic appears

| Course topic (CLO) | Where |
|---|---|
| ER modelling, ER→relational, keys, constraints (CLO01) | section 1 above, `01_schema.sql` |
| DDL / DML / SELECT / joins / subqueries / set ops / DCL (CLO02, CLO06) | `01_schema.sql`, `04_seed.sql`, `05_queries_showcase.sql`, `06_security_dcl.sql` |
| Views (CLO02) | `03_views.sql` |
| FD, normalization (CLO03) | section 2 above |
| Stored programs, variables, IF/WHILE, cursor, error handling, procedures, functions, triggers (CLO04) | `02_routines.sql` (cursor: `sp_cancel_tournament`; WHILE: `sp_generate_room_code`; IF/ELSEIF: `fn_tournament_status`) |
| Indexes (CLO05) | bottom of `01_schema.sql`, `EXPLAIN` in `05_queries_showcase.sql` |
| Transactions, ACID, locking, concurrency (CLO05) | `sp_join_tournament` (`START TRANSACTION`, `SELECT … FOR UPDATE`, `ROLLBACK` handler) |
