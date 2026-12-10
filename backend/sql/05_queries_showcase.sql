-- =====================================================================
-- 05_queries_showcase.sql : every syllabus topic, written against THIS project's tables
-- (run one statement at a time to demo in the viva)
-- =====================================================================
USE vanside_arena;

-- ===== DDL (Lectures 13-14) =====
ALTER TABLE users ADD COLUMN country VARCHAR(40) NULL;
ALTER TABLE users MODIFY COLUMN country VARCHAR(60) NOT NULL DEFAULT 'India';
ALTER TABLE users DROP COLUMN country;
CREATE TABLE temp_demo (id INT PRIMARY KEY, note VARCHAR(20));
TRUNCATE TABLE temp_demo;
DROP TABLE temp_demo;

-- ===== DML (Lectures 15-17) =====
INSERT INTO games (game_key, name, genre) VALUES ('fortnite', 'Fortnite', 'Battle Royale');
UPDATE games SET genre = 'BR' WHERE game_key = 'fortnite';
DELETE FROM games WHERE game_key = 'fortnite';

-- ===== SELECT, WHERE, ORDER BY, DISTINCT, LIMIT =====
SELECT DISTINCT genre FROM games;
SELECT username, coins FROM users WHERE coins >= 1000 AND role = 'player' ORDER BY coins DESC, username LIMIT 5;
SELECT name, start_at FROM tournaments WHERE name LIKE '%Cup' AND start_at BETWEEN UTC_TIMESTAMP() AND DATE_ADD(UTC_TIMESTAMP(), INTERVAL 7 DAY);

-- ===== Aggregates, GROUP BY, HAVING (Lectures 18-19) =====
SELECT g.name, COUNT(*) AS players, SUM(ps.points) AS total_points, AVG(ps.points) AS avg_points,
       MAX(ps.points) AS best, MIN(ps.points) AS lowest
FROM player_stats ps JOIN games g ON g.game_id = ps.game_id
GROUP BY g.name
HAVING COUNT(*) >= 3
ORDER BY total_points DESC;

-- ===== JOINS (Lectures 20-21) =====
-- INNER: players with their registrations
SELECT u.username, t.name FROM users u
JOIN tournament_registrations r ON r.user_id = u.user_id
JOIN tournaments t ON t.tournament_id = r.tournament_id;
-- LEFT: ALL players, even those who joined nothing
SELECT u.username, COUNT(r.registration_id) AS tournaments_joined
FROM users u LEFT JOIN tournament_registrations r ON r.user_id = u.user_id
GROUP BY u.user_id, u.username;
-- RIGHT: all tournaments, even those nobody joined
SELECT t.name, COUNT(r.registration_id) AS joined
FROM tournament_registrations r RIGHT JOIN tournaments t ON t.tournament_id = r.tournament_id
GROUP BY t.tournament_id, t.name;
-- FULL OUTER JOIN (MySQL has none: LEFT UNION RIGHT)
SELECT u.username, t.name FROM users u
LEFT JOIN tournament_registrations r ON r.user_id = u.user_id
LEFT JOIN tournaments t ON t.tournament_id = r.tournament_id
UNION
SELECT u.username, t.name FROM users u
JOIN tournament_registrations r ON r.user_id = u.user_id
RIGHT JOIN tournaments t ON t.tournament_id = r.tournament_id;
-- SELF join: pairs of players in the same clan
SELECT a.username AS player1, b.username AS player2, c.name AS clan
FROM clan_members x JOIN clan_members y ON x.clan_id = y.clan_id AND x.user_id < y.user_id
JOIN users a ON a.user_id = x.user_id JOIN users b ON b.user_id = y.user_id
JOIN clans c ON c.clan_id = x.clan_id;

-- ===== Nested / correlated subqueries (Lectures 22-24, Lab 6) =====
SELECT username FROM users WHERE user_id IN (SELECT user_id FROM player_stats WHERE points > 9500);
SELECT username FROM users u WHERE NOT EXISTS (SELECT 1 FROM tournament_registrations r WHERE r.user_id = u.user_id);
-- correlated: players whose points beat the average of THEIR game
SELECT u.username, ps.game_id, ps.points FROM player_stats ps JOIN users u ON u.user_id = ps.user_id
WHERE ps.points > (SELECT AVG(p2.points) FROM player_stats p2 WHERE p2.game_id = ps.game_id);

-- ===== Set operations =====
SELECT user_id FROM player_stats WHERE game_id = 1
UNION
SELECT user_id FROM player_stats WHERE game_id = 3;
-- INTERSECT / EXCEPT (= MINUS) need MySQL 8.0.31+; older versions: use IN / NOT IN as shown above
SELECT user_id FROM player_stats WHERE game_id = 1
INTERSECT
SELECT user_id FROM player_stats WHERE game_id = 3;
SELECT user_id FROM player_stats WHERE game_id = 1
EXCEPT
SELECT user_id FROM player_stats WHERE game_id = 3;

-- ===== Views / routines in use =====
SELECT * FROM v_tournament_overview WHERE game_key = 'valorant';
SELECT * FROM v_leaderboard WHERE game_rank <= 3;
CALL sp_leaderboard('cs2');
SELECT username, fn_win_rate(wins, matches_played) FROM v_leaderboard LIMIT 5;
-- updatable view operation
CREATE OR REPLACE VIEW v_cheap_tournaments AS SELECT tournament_id, name, entry_fee FROM tournaments WHERE entry_fee <= 10 WITH CHECK OPTION;
UPDATE v_cheap_tournaments SET entry_fee = 5 WHERE name = 'Vanside Apex Cup';
DROP VIEW v_cheap_tournaments;

-- ===== Window function =====
SELECT username, game_key, points, DENSE_RANK() OVER (PARTITION BY game_key ORDER BY points DESC) AS pos FROM v_leaderboard;

-- ===== Indexing (Lectures 33-35): compare the plan before/after =====
EXPLAIN SELECT * FROM tournaments WHERE game_id = 1 AND start_at > UTC_TIMESTAMP();   -- uses idx_tournaments_game_start
SHOW INDEX FROM player_stats;

-- ===== Transactions & ACID (Lectures 41-42) =====
START TRANSACTION;
  UPDATE users SET coins = coins - 100 WHERE username = 'RexNova';
  SAVEPOINT after_debit;
  UPDATE users SET coins = coins + 100 WHERE username = 'Kairo';
  ROLLBACK TO SAVEPOINT after_debit;     -- undo only the credit
ROLLBACK;                                 -- undo everything (nothing was committed)
-- Isolation / locking demo (open two sessions): SELECT ... FOR UPDATE in sp_join_tournament serialises last-slot joins.

-- ===== Trigger / constraint demos (each should FAIL with a clear message) =====
-- INSERT INTO wallet_transactions (user_id, amount, txn_type) VALUES (1, 0, 'REWARD');   -- CHECK amount <> 0
-- DELETE FROM wallet_transactions WHERE txn_id = 1;                                      -- trigger: ledger is append-only
-- CALL sp_wallet_adjust(1, -999999, 'ADMIN_ADJUST', 'too much');                          -- 'Not enough coins'
-- CALL sp_cancel_tournament(1);                                                          -- cursor refund loop

-- ===== Audit trail written by triggers =====
SELECT * FROM audit_log ORDER BY log_id DESC LIMIT 10;
