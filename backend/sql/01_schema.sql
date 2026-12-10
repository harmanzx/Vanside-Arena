-- =====================================================================
-- Vanside Arena  |  24CSE0209 Database Management System
-- 01_schema.sql  :  DDL  (CREATE / constraints / indexes)   [CLO01, CLO06]
-- Target: MySQL 8.0.16+ (CHECK constraints are enforced from 8.0.16)
-- WARNING: the DROP DATABASE below wipes any previous copy. Student project only.
-- =====================================================================
DROP DATABASE IF EXISTS vanside_arena;
CREATE DATABASE vanside_arena CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE vanside_arena;

-- ---------------------------------------------------------------------
-- 1. USERS  (replaces localStorage 'vanside-users' / 'vansideUser')
-- ---------------------------------------------------------------------
CREATE TABLE users (
  user_id        INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  username       VARCHAR(40)   NOT NULL,
  email          VARCHAR(120)  NOT NULL,
  password_hash  VARCHAR(255)  NOT NULL,
  role           ENUM('player','admin') NOT NULL DEFAULT 'player',
  coins          INT           NOT NULL DEFAULT 0,
  created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_users          PRIMARY KEY (user_id),
  CONSTRAINT uq_users_email    UNIQUE (email),
  CONSTRAINT uq_users_username UNIQUE (username),
  CONSTRAINT ck_users_coins    CHECK (coins >= 0),
  CONSTRAINT ck_users_email    CHECK (email LIKE '%_@_%._%')
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. GAMES  (Valorant, Free Fire, CS2, BGMI, Apex)
-- ---------------------------------------------------------------------
CREATE TABLE games (
  game_id   TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  game_key  VARCHAR(20)  NOT NULL,          -- 'valorant', 'freefire' ... (used in URLs / frontend)
  name      VARCHAR(40)  NOT NULL,
  genre     VARCHAR(30)  NOT NULL,
  CONSTRAINT pk_games     PRIMARY KEY (game_id),
  CONSTRAINT uq_games_key UNIQUE (game_key),
  CONSTRAINT uq_games_name UNIQUE (name)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. TOURNAMENTS  (replaces 'vanside-tournaments')
--    host_id NULL  => official "Vanside Arena" tournament
--    status is NOT stored: it is derived by fn_tournament_status(start_at)
-- ---------------------------------------------------------------------
CREATE TABLE tournaments (
  tournament_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  game_id       TINYINT UNSIGNED NOT NULL,
  host_id       INT UNSIGNED NULL,
  name          VARCHAR(100) NOT NULL,
  format        VARCHAR(20)  NOT NULL,           -- 5v5 / Squad / Trios ...
  start_at      DATETIME     NOT NULL,           -- stored in UTC
  entry_fee     INT          NOT NULL DEFAULT 0,
  prize         VARCHAR(80)  NOT NULL DEFAULT 'Leaderboard Points',
  max_players   SMALLINT UNSIGNED NOT NULL,
  description   TEXT NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_tournaments PRIMARY KEY (tournament_id),
  CONSTRAINT fk_tour_game   FOREIGN KEY (game_id) REFERENCES games(game_id),
  CONSTRAINT fk_tour_host   FOREIGN KEY (host_id) REFERENCES users(user_id) ON DELETE SET NULL,
  CONSTRAINT ck_tour_fee    CHECK (entry_fee >= 0),
  CONSTRAINT ck_tour_max    CHECK (max_players BETWEEN 2 AND 500)
) ENGINE=InnoDB;

-- M:N  users <-> tournaments  (replaces 'vanside-joined-tournaments' + tournament.players[])
CREATE TABLE tournament_registrations (
  registration_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  tournament_id   INT UNSIGNED NOT NULL,
  user_id         INT UNSIGNED NOT NULL,
  registered_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_registrations PRIMARY KEY (registration_id),
  CONSTRAINT uq_reg_tournament_user UNIQUE (tournament_id, user_id),
  CONSTRAINT fk_reg_tournament FOREIGN KEY (tournament_id) REFERENCES tournaments(tournament_id) ON DELETE CASCADE,
  CONSTRAINT fk_reg_user       FOREIGN KEY (user_id)       REFERENCES users(user_id)             ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. PLAYER STATS / LEADERBOARD  (replaces VANSIDE_LEADERBOARDS)
--    composite PK (user_id, game_id): one row per player per game
-- ---------------------------------------------------------------------
CREATE TABLE player_stats (
  user_id        INT UNSIGNED NOT NULL,
  game_id        TINYINT UNSIGNED NOT NULL,
  rank_title     VARCHAR(30) NULL,
  wins           INT UNSIGNED NOT NULL DEFAULT 0,
  matches_played INT UNSIGNED NOT NULL DEFAULT 0,
  points         INT UNSIGNED NOT NULL DEFAULT 0,
  CONSTRAINT pk_player_stats PRIMARY KEY (user_id, game_id),
  CONSTRAINT fk_ps_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_ps_game FOREIGN KEY (game_id) REFERENCES games(game_id),
  CONSTRAINT ck_ps_wins CHECK (wins <= matches_played)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. CLANS  (replaces 'vanside-clans', 'vanside-my-clan', 'vanside-clan-wars')
--    member count / "Recruiting|Full" status are DERIVED (view v_clan_standings)
-- ---------------------------------------------------------------------
CREATE TABLE clans (
  clan_id      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name         VARCHAR(40) NOT NULL,
  tag          VARCHAR(5)  NOT NULL,
  game_id      TINYINT UNSIGNED NOT NULL,
  leader_id    INT UNSIGNED NOT NULL,
  max_members  TINYINT UNSIGNED NOT NULL DEFAULT 5,
  wins         INT UNSIGNED NOT NULL DEFAULT 0,
  losses       INT UNSIGNED NOT NULL DEFAULT 0,
  points       INT UNSIGNED NOT NULL DEFAULT 0,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_clans PRIMARY KEY (clan_id),
  CONSTRAINT uq_clans_name UNIQUE (name),
  CONSTRAINT uq_clans_tag  UNIQUE (tag),
  CONSTRAINT fk_clan_game   FOREIGN KEY (game_id)   REFERENCES games(game_id),
  CONSTRAINT fk_clan_leader FOREIGN KEY (leader_id) REFERENCES users(user_id),
  CONSTRAINT ck_clan_max    CHECK (max_members BETWEEN 2 AND 50)
) ENGINE=InnoDB;

-- a player can be in at most ONE clan  => UNIQUE(user_id)
CREATE TABLE clan_members (
  clan_id   INT UNSIGNED NOT NULL,
  user_id   INT UNSIGNED NOT NULL,
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_clan_members PRIMARY KEY (clan_id, user_id),
  CONSTRAINT uq_clan_member_user UNIQUE (user_id),
  CONSTRAINT fk_cm_clan FOREIGN KEY (clan_id) REFERENCES clans(clan_id) ON DELETE CASCADE,
  CONSTRAINT fk_cm_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE clan_wars (
  war_id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  clan_a_id      INT UNSIGNED NOT NULL,
  clan_b_id      INT UNSIGNED NOT NULL,
  game_id        TINYINT UNSIGNED NOT NULL,
  format         VARCHAR(20) NOT NULL,
  scheduled_at   DATETIME NOT NULL,
  entry_fee      INT NOT NULL DEFAULT 0,
  reward_points  INT UNSIGNED NOT NULL DEFAULT 0,
  status         ENUM('Open','Completed','Cancelled') NOT NULL DEFAULT 'Open',
  winner_clan_id INT UNSIGNED NULL,
  CONSTRAINT pk_clan_wars PRIMARY KEY (war_id),
  CONSTRAINT fk_war_a    FOREIGN KEY (clan_a_id) REFERENCES clans(clan_id) ON DELETE CASCADE,
  CONSTRAINT fk_war_b    FOREIGN KEY (clan_b_id) REFERENCES clans(clan_id) ON DELETE CASCADE,
  CONSTRAINT fk_war_game FOREIGN KEY (game_id)   REFERENCES games(game_id),
  CONSTRAINT fk_war_win  FOREIGN KEY (winner_clan_id) REFERENCES clans(clan_id) ON DELETE SET NULL,
  CONSTRAINT ck_war_diff CHECK (clan_a_id <> clan_b_id),
  CONSTRAINT ck_war_fee  CHECK (entry_fee >= 0)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 6. HOSTED (custom) MATCHES  (replaces 'vanside-hostmatches')
-- ---------------------------------------------------------------------
CREATE TABLE hosted_matches (
  match_id       INT UNSIGNED NOT NULL AUTO_INCREMENT,
  host_id        INT UNSIGNED NOT NULL,
  game_id        TINYINT UNSIGNED NOT NULL,
  title          VARCHAR(100) NOT NULL,
  mode           VARCHAR(40)  NOT NULL,
  slots          TINYINT UNSIGNED NOT NULL,
  room_code      VARCHAR(30)  NOT NULL,
  room_password  VARCHAR(30)  NULL,
  status         ENUM('OPEN','FULL','CLOSED') NOT NULL DEFAULT 'OPEN',
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_hosted_matches PRIMARY KEY (match_id),
  CONSTRAINT fk_hm_host FOREIGN KEY (host_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_hm_game FOREIGN KEY (game_id) REFERENCES games(game_id),
  CONSTRAINT ck_hm_slots CHECK (slots BETWEEN 2 AND 100)
) ENGINE=InnoDB;

CREATE TABLE match_players (
  match_id  INT UNSIGNED NOT NULL,
  user_id   INT UNSIGNED NOT NULL,
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_match_players PRIMARY KEY (match_id, user_id),
  CONSTRAINT fk_mp_match FOREIGN KEY (match_id) REFERENCES hosted_matches(match_id) ON DELETE CASCADE,
  CONSTRAINT fk_mp_user  FOREIGN KEY (user_id)  REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 7. MATCH RESULT REPORTS  (replaces 'vanside-reports')
-- ---------------------------------------------------------------------
CREATE TABLE match_reports (
  report_id    INT UNSIGNED NOT NULL AUTO_INCREMENT,
  match_id     INT UNSIGNED NOT NULL,
  reporter_id  INT UNSIGNED NOT NULL,
  proof        TEXT NOT NULL,
  status       ENUM('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
  reviewed_by  INT UNSIGNED NULL,
  reviewed_at  DATETIME NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_match_reports PRIMARY KEY (report_id),
  CONSTRAINT fk_mr_match    FOREIGN KEY (match_id)    REFERENCES hosted_matches(match_id) ON DELETE CASCADE,
  CONSTRAINT fk_mr_reporter FOREIGN KEY (reporter_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_mr_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 8. WALLET LEDGER  (replaces 'vanside-wallet')  -- append-only (see trigger)
-- ---------------------------------------------------------------------
CREATE TABLE wallet_transactions (
  txn_id     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NOT NULL,
  amount     INT NOT NULL,                       -- +credit / -debit
  txn_type   ENUM('SIGNUP_BONUS','PURCHASE','ENTRY_FEE','REFUND','REWARD','ADMIN_ADJUST') NOT NULL,
  note       VARCHAR(200) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_wallet PRIMARY KEY (txn_id),
  CONSTRAINT fk_wallet_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT ck_wallet_amount CHECK (amount <> 0)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 9. ADMIN: security toggles ('vanside-security') + audit trail
-- ---------------------------------------------------------------------
CREATE TABLE security_settings (
  setting_key VARCHAR(30) NOT NULL,
  is_enabled  BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT pk_security PRIMARY KEY (setting_key)
) ENGINE=InnoDB;

CREATE TABLE audit_log (
  log_id      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  table_name  VARCHAR(40)  NOT NULL,
  action      VARCHAR(20)  NOT NULL,
  record_id   VARCHAR(40)  NULL,
  details     VARCHAR(255) NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_audit PRIMARY KEY (log_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- INDEXES  (lab 8)  -- chosen from the queries the website actually runs
-- ---------------------------------------------------------------------
CREATE INDEX idx_tournaments_game_start ON tournaments (game_id, start_at);   -- game page: list by game, by date
CREATE INDEX idx_wallet_user_time       ON wallet_transactions (user_id, created_at);  -- profile / admin wallet list
CREATE INDEX idx_stats_game_points      ON player_stats (game_id, points DESC);        -- leaderboard
CREATE INDEX idx_reports_status         ON match_reports (status);                     -- admin "pending reports"
CREATE INDEX idx_matches_status         ON hosted_matches (status, created_at);
CREATE INDEX idx_audit_time             ON audit_log (created_at);
