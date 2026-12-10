-- =====================================================================
-- 02_routines.sql : FUNCTIONS, STORED PROCEDURES, CURSOR, TRIGGERS
--                   [CLO04, CLO05, CLO06]  (Lectures 36-42, Lab 10-11)
-- Run with the mysql CLI or MySQL Workbench "Run SQL Script" (needs DELIMITER support)
-- =====================================================================
USE vanside_arena;
DELIMITER $$

-- ---------------------------------------------------------------------
-- FUNCTIONS
-- ---------------------------------------------------------------------

-- Tournament status derived from start time (same 3-hour rule the frontend uses). IF / ELSEIF demo.
CREATE FUNCTION fn_tournament_status(p_start DATETIME)
RETURNS VARCHAR(10)
NOT DETERMINISTIC NO SQL
BEGIN
  IF UTC_TIMESTAMP() < p_start THEN
    RETURN 'UPCOMING';
  ELSEIF UTC_TIMESTAMP() < DATE_ADD(p_start, INTERVAL 3 HOUR) THEN
    RETURN 'LIVE';
  ELSE
    RETURN 'COMPLETED';
  END IF;
END$$

-- Win-rate percentage, safe against divide-by-zero
CREATE FUNCTION fn_win_rate(p_wins INT, p_total INT)
RETURNS DECIMAL(5,2)
DETERMINISTIC NO SQL
BEGIN
  IF p_total = 0 THEN
    RETURN 0.00;
  END IF;
  RETURN ROUND(p_wins * 100 / p_total, 2);
END$$

-- Generic rank tier from leaderboard points
CREATE FUNCTION fn_rank_from_points(p_points INT)
RETURNS VARCHAR(20)
DETERMINISTIC NO SQL
BEGIN
  RETURN CASE
    WHEN p_points >= 9000 THEN 'Legend'
    WHEN p_points >= 8000 THEN 'Diamond'
    WHEN p_points >= 6000 THEN 'Platinum'
    WHEN p_points >= 4000 THEN 'Gold'
    WHEN p_points >= 2000 THEN 'Silver'
    ELSE 'Bronze'
  END;
END$$

CREATE FUNCTION fn_clan_member_count(p_clan INT UNSIGNED)
RETURNS INT
NOT DETERMINISTIC READS SQL DATA
BEGIN
  DECLARE v_count INT DEFAULT 0;
  SELECT COUNT(*) INTO v_count FROM clan_members WHERE clan_id = p_clan;
  RETURN v_count;
END$$

-- ---------------------------------------------------------------------
-- PROCEDURES
-- ---------------------------------------------------------------------

-- Internal helper: apply a wallet change. NO transaction control here, so it can be
-- called from inside other procedures' transactions (START TRANSACTION would COMMIT early).
CREATE PROCEDURE sp_wallet_apply(
  IN p_user   INT UNSIGNED,
  IN p_amount INT,
  IN p_type   VARCHAR(20),
  IN p_note   VARCHAR(200))
BEGIN
  DECLARE v_coins INT DEFAULT NULL;

  SELECT coins INTO v_coins FROM users WHERE user_id = p_user FOR UPDATE;   -- row lock

  IF v_coins IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Player not found';
  END IF;
  IF v_coins + p_amount < 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Not enough coins';
  END IF;

  UPDATE users SET coins = coins + p_amount WHERE user_id = p_user;
  INSERT INTO wallet_transactions (user_id, amount, txn_type, note)
  VALUES (p_user, p_amount, p_type, p_note);
END$$

-- Public wallet procedure: atomic (all-or-nothing) credit/debit. Used for coin purchase & admin adjust.
CREATE PROCEDURE sp_wallet_adjust(
  IN p_user   INT UNSIGNED,
  IN p_amount INT,
  IN p_type   VARCHAR(20),
  IN p_note   VARCHAR(200))
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;
    CALL sp_wallet_apply(p_user, p_amount, p_type, p_note);
  COMMIT;

  SELECT user_id, coins FROM users WHERE user_id = p_user;
END$$

CREATE PROCEDURE sp_register_user(
  IN p_username VARCHAR(40),
  IN p_email    VARCHAR(120),
  IN p_hash     VARCHAR(255))
BEGIN
  INSERT INTO users (username, email, password_hash) VALUES (p_username, LOWER(p_email), p_hash);
  -- trigger trg_users_bi gives 1000 welcome coins, trg_users_ai writes the ledger row
  SELECT user_id, username, email, role, coins FROM users WHERE user_id = LAST_INSERT_ID();
END$$

-- JOIN A TOURNAMENT: validation + capacity + entry fee + registration in ONE transaction
CREATE PROCEDURE sp_join_tournament(IN p_user INT UNSIGNED, IN p_tournament INT UNSIGNED)
BEGIN
  DECLARE v_fee   INT;
  DECLARE v_max   INT;
  DECLARE v_start DATETIME;
  DECLARE v_name  VARCHAR(100);
  DECLARE v_count INT DEFAULT 0;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  -- lock the tournament row so two people cannot take the last slot at the same time
  SELECT entry_fee, max_players, start_at, name
    INTO v_fee, v_max, v_start, v_name
    FROM tournaments WHERE tournament_id = p_tournament FOR UPDATE;

  IF v_name IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Tournament not found';
  END IF;
  IF fn_tournament_status(v_start) <> 'UPCOMING' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Registration is closed for this tournament';
  END IF;

  SELECT COUNT(*) INTO v_count FROM tournament_registrations WHERE tournament_id = p_tournament;
  IF v_count >= v_max THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Tournament is full';
  END IF;

  INSERT INTO tournament_registrations (tournament_id, user_id) VALUES (p_tournament, p_user);  -- UNIQUE => no double join

  IF v_fee > 0 THEN
    CALL sp_wallet_apply(p_user, -v_fee, 'ENTRY_FEE', CONCAT('Entry fee: ', v_name));
  END IF;

  COMMIT;

  SELECT 'Joined successfully' AS message, coins FROM users WHERE user_id = p_user;
END$$

-- CURSOR EXAMPLE: cancel a tournament and refund every registered player one by one
CREATE PROCEDURE sp_cancel_tournament(IN p_tournament INT UNSIGNED)
BEGIN
  DECLARE v_done     BOOLEAN DEFAULT FALSE;
  DECLARE v_user     INT UNSIGNED;
  DECLARE v_fee      INT;
  DECLARE v_name     VARCHAR(100) DEFAULT NULL;
  DECLARE v_refunded INT DEFAULT 0;

  -- order matters in MySQL: variables -> cursors -> handlers
  DECLARE cur_players CURSOR FOR
    SELECT user_id FROM tournament_registrations WHERE tournament_id = p_tournament;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = TRUE;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT entry_fee, name INTO v_fee, v_name FROM tournaments WHERE tournament_id = p_tournament FOR UPDATE;
  SET v_done = FALSE;                       -- NOT FOUND from the SELECT above must not stop the loop
  IF v_name IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Tournament not found';
  END IF;

  OPEN cur_players;
  refund_loop: LOOP
    FETCH cur_players INTO v_user;
    IF v_done THEN
      LEAVE refund_loop;
    END IF;
    IF v_fee > 0 THEN
      CALL sp_wallet_apply(v_user, v_fee, 'REFUND', CONCAT('Refund: ', v_name, ' cancelled'));
    END IF;
    SET v_refunded = v_refunded + 1;
  END LOOP refund_loop;
  CLOSE cur_players;

  DELETE FROM tournaments WHERE tournament_id = p_tournament;   -- registrations go via ON DELETE CASCADE
  COMMIT;

  SELECT v_refunded AS players_refunded;
END$$

-- WHILE LOOP EXAMPLE: random 6-character room code
CREATE PROCEDURE sp_generate_room_code(OUT p_code VARCHAR(10))
BEGIN
  DECLARE v_chars VARCHAR(40) DEFAULT 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  DECLARE v_i INT DEFAULT 0;
  SET p_code = '';
  WHILE v_i < 6 DO
    SET p_code = CONCAT(p_code, SUBSTRING(v_chars, FLOOR(1 + RAND() * CHAR_LENGTH(v_chars)), 1));
    SET v_i = v_i + 1;
  END WHILE;
END$$

-- Host a custom match; host is automatically the first player
CREATE PROCEDURE sp_host_match(
  IN p_host     INT UNSIGNED,
  IN p_game_key VARCHAR(20),
  IN p_title    VARCHAR(100),
  IN p_mode     VARCHAR(40),
  IN p_slots    INT,
  IN p_code     VARCHAR(30),
  IN p_password VARCHAR(30))
BEGIN
  DECLARE v_game  TINYINT UNSIGNED DEFAULT NULL;
  DECLARE v_match INT UNSIGNED;
  DECLARE v_gen   VARCHAR(10);

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  SELECT game_id INTO v_game FROM games WHERE game_key = p_game_key;
  IF v_game IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Unknown game';
  END IF;

  IF p_code IS NULL OR TRIM(p_code) = '' THEN
    CALL sp_generate_room_code(v_gen);
    SET p_code = v_gen;
  END IF;

  START TRANSACTION;
    INSERT INTO hosted_matches (host_id, game_id, title, mode, slots, room_code, room_password)
    VALUES (p_host, v_game, p_title, p_mode, p_slots, p_code, NULLIF(p_password, ''));
    SET v_match = LAST_INSERT_ID();
    INSERT INTO match_players (match_id, user_id) VALUES (v_match, p_host);
  COMMIT;

  SELECT v_match AS match_id, p_code AS room_code;
END$$

-- Create a clan and make the creator its leader + first member (atomic)
CREATE PROCEDURE sp_create_clan(
  IN p_leader   INT UNSIGNED,
  IN p_name     VARCHAR(40),
  IN p_tag      VARCHAR(5),
  IN p_game_key VARCHAR(20),
  IN p_max      INT)
BEGIN
  DECLARE v_game TINYINT UNSIGNED DEFAULT NULL;
  DECLARE v_clan INT UNSIGNED;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  SELECT game_id INTO v_game FROM games WHERE game_key = p_game_key;
  IF v_game IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Unknown game';
  END IF;

  START TRANSACTION;
    INSERT INTO clans (name, tag, game_id, leader_id, max_members)
    VALUES (p_name, UPPER(p_tag), v_game, p_leader, p_max);
    SET v_clan = LAST_INSERT_ID();
    INSERT INTO clan_members (clan_id, user_id) VALUES (v_clan, p_leader);  -- UNIQUE(user_id): already in a clan => error
  COMMIT;

  SELECT v_clan AS clan_id;
END$$

-- Admin reviews a result report
CREATE PROCEDURE sp_review_report(
  IN p_report   INT UNSIGNED,
  IN p_admin    INT UNSIGNED,
  IN p_decision VARCHAR(10))
BEGIN
  IF p_decision NOT IN ('APPROVED', 'REJECTED') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Decision must be APPROVED or REJECTED';
  END IF;

  UPDATE match_reports
     SET status = p_decision, reviewed_by = p_admin, reviewed_at = UTC_TIMESTAMP()
   WHERE report_id = p_report AND status = 'PENDING';

  IF ROW_COUNT() = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Report not found or already reviewed';
  END IF;
END$$

-- Record a match result for a player (insert-or-update in one statement)
CREATE PROCEDURE sp_record_result(
  IN p_user     INT UNSIGNED,
  IN p_game_key VARCHAR(20),
  IN p_won      BOOLEAN,
  IN p_points   INT UNSIGNED)
BEGIN
  DECLARE v_game TINYINT UNSIGNED DEFAULT NULL;
  SELECT game_id INTO v_game FROM games WHERE game_key = p_game_key;
  IF v_game IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Unknown game';
  END IF;

  INSERT INTO player_stats (user_id, game_id, wins, matches_played, points)
  VALUES (p_user, v_game, IF(p_won, 1, 0), 1, p_points)
  ON DUPLICATE KEY UPDATE
    wins           = wins + IF(p_won, 1, 0),
    matches_played = matches_played + 1,
    points         = points + p_points;
END$$

-- Leaderboard (single game, or top 25 across all games)
CREATE PROCEDURE sp_leaderboard(IN p_game_key VARCHAR(20))
BEGIN
  IF p_game_key IS NULL OR p_game_key = 'all' THEN
    SELECT game_key, username, rank_title, wins, matches_played, points, win_rate
      FROM v_leaderboard ORDER BY points DESC LIMIT 25;
  ELSE
    SELECT game_key, username, rank_title, wins, matches_played, points, win_rate
      FROM v_leaderboard WHERE game_key = p_game_key ORDER BY points DESC;
  END IF;
END$$

-- ---------------------------------------------------------------------
-- TRIGGERS
-- ---------------------------------------------------------------------

-- New players start with 1000 welcome coins (BEFORE: we may still change NEW.*)
CREATE TRIGGER trg_users_bi BEFORE INSERT ON users
FOR EACH ROW
BEGIN
  IF NEW.role = 'player' AND NEW.coins = 0 THEN
    SET NEW.coins = 1000;
  END IF;
END$$

-- ...and the bonus is written to the wallet ledger + audit log
CREATE TRIGGER trg_users_ai AFTER INSERT ON users
FOR EACH ROW
BEGIN
  IF NEW.coins > 0 THEN
    INSERT INTO wallet_transactions (user_id, amount, txn_type, note)
    VALUES (NEW.user_id, NEW.coins, 'SIGNUP_BONUS', 'Welcome bonus');
  END IF;
  INSERT INTO audit_log (table_name, action, record_id, details)
  VALUES ('users', 'INSERT', NEW.user_id, CONCAT('New ', NEW.role, ': ', NEW.username));
END$$

-- Safety net: capacity check even if someone inserts directly (bypassing the procedure)
CREATE TRIGGER trg_reg_bi BEFORE INSERT ON tournament_registrations
FOR EACH ROW
BEGIN
  DECLARE v_max INT;
  DECLARE v_cnt INT;
  SELECT max_players INTO v_max FROM tournaments WHERE tournament_id = NEW.tournament_id;
  SELECT COUNT(*) INTO v_cnt FROM tournament_registrations WHERE tournament_id = NEW.tournament_id;
  IF v_cnt >= v_max THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Tournament is full';
  END IF;
END$$

CREATE TRIGGER trg_tournaments_ad AFTER DELETE ON tournaments
FOR EACH ROW
BEGIN
  INSERT INTO audit_log (table_name, action, record_id, details)
  VALUES ('tournaments', 'DELETE', OLD.tournament_id, CONCAT('Removed tournament: ', OLD.name));
END$$

-- Clan size limit
CREATE TRIGGER trg_clan_members_bi BEFORE INSERT ON clan_members
FOR EACH ROW
BEGIN
  DECLARE v_max INT;
  SELECT max_members INTO v_max FROM clans WHERE clan_id = NEW.clan_id;
  IF fn_clan_member_count(NEW.clan_id) >= v_max THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Clan is full';
  END IF;
END$$

-- Hosted match: no overbooking, and flip status to FULL automatically
CREATE TRIGGER trg_match_players_bi BEFORE INSERT ON match_players
FOR EACH ROW
BEGIN
  DECLARE v_slots INT;
  DECLARE v_status VARCHAR(10);
  DECLARE v_cnt INT;
  SELECT slots, status INTO v_slots, v_status FROM hosted_matches WHERE match_id = NEW.match_id;
  SELECT COUNT(*) INTO v_cnt FROM match_players WHERE match_id = NEW.match_id;
  IF v_status <> 'OPEN' OR v_cnt >= v_slots THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Match is full or closed';
  END IF;
END$$

CREATE TRIGGER trg_match_players_ai AFTER INSERT ON match_players
FOR EACH ROW
BEGIN
  UPDATE hosted_matches hm
     SET hm.status = 'FULL'
   WHERE hm.match_id = NEW.match_id
     AND (SELECT COUNT(*) FROM match_players mp WHERE mp.match_id = NEW.match_id) >= hm.slots;
END$$

-- When a clan war is completed, update both clans' W/L and points automatically
CREATE TRIGGER trg_clan_wars_au AFTER UPDATE ON clan_wars
FOR EACH ROW
BEGIN
  DECLARE v_loser INT UNSIGNED;
  IF OLD.status <> 'Completed' AND NEW.status = 'Completed' AND NEW.winner_clan_id IS NOT NULL THEN
    SET v_loser = IF(NEW.winner_clan_id = NEW.clan_a_id, NEW.clan_b_id, NEW.clan_a_id);
    UPDATE clans SET wins   = wins + 1,   points = points + NEW.reward_points WHERE clan_id = NEW.winner_clan_id;
    UPDATE clans SET losses = losses + 1                                       WHERE clan_id = v_loser;
  END IF;
END$$

-- Auto rank title for new stat rows (only if none supplied) and when points change
CREATE TRIGGER trg_stats_bi BEFORE INSERT ON player_stats
FOR EACH ROW
BEGIN
  IF NEW.rank_title IS NULL THEN
    SET NEW.rank_title = fn_rank_from_points(NEW.points);
  END IF;
END$$

CREATE TRIGGER trg_stats_bu BEFORE UPDATE ON player_stats
FOR EACH ROW
BEGIN
  IF NEW.points <> OLD.points THEN
    SET NEW.rank_title = fn_rank_from_points(NEW.points);
  END IF;
END$$

CREATE TRIGGER trg_reports_au AFTER UPDATE ON match_reports
FOR EACH ROW
BEGIN
  IF OLD.status <> NEW.status THEN
    INSERT INTO audit_log (table_name, action, record_id, details)
    VALUES ('match_reports', 'REVIEW', NEW.report_id, CONCAT(OLD.status, ' -> ', NEW.status, ' by admin #', NEW.reviewed_by));
  END IF;
END$$

-- The wallet is a ledger: rows may never be deleted (cascade from deleting a user is the only exception)
CREATE TRIGGER trg_wallet_bd BEFORE DELETE ON wallet_transactions
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Wallet transactions cannot be deleted';
END$$

DELIMITER ;
