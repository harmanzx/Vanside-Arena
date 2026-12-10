-- =====================================================================
-- 03_views.sql : VIEWS (Lecture 25, Lab 8) -- each one feeds a page of the website
-- =====================================================================
USE vanside_arena;

-- Game page + admin: tournaments with game name, host, joined count and live status
CREATE OR REPLACE VIEW v_tournament_overview AS
SELECT t.tournament_id,
       t.name,
       g.game_key,
       g.name                              AS game_name,
       t.format,
       t.start_at,
       t.entry_fee,
       t.prize,
       t.max_players,
       COALESCE(h.username, 'Vanside Arena') AS host_name,
       COUNT(r.registration_id)            AS players_joined,
       fn_tournament_status(t.start_at)    AS status,
       t.description
FROM tournaments t
JOIN games g                      ON g.game_id = t.game_id
LEFT JOIN users h                 ON h.user_id = t.host_id
LEFT JOIN tournament_registrations r ON r.tournament_id = t.tournament_id
GROUP BY t.tournament_id, t.name, g.game_key, g.name, t.format, t.start_at, t.entry_fee,
         t.prize, t.max_players, h.username, t.description;

-- Leaderboard page: RANK() window function per game
CREATE OR REPLACE VIEW v_leaderboard AS
SELECT g.game_key,
       g.name                                   AS game_name,
       u.user_id,
       u.username,
       ps.rank_title,
       ps.wins,
       ps.matches_played,
       ps.points,
       fn_win_rate(ps.wins, ps.matches_played)  AS win_rate,
       RANK() OVER (PARTITION BY ps.game_id ORDER BY ps.points DESC) AS game_rank
FROM player_stats ps
JOIN users u ON u.user_id = ps.user_id
JOIN games g ON g.game_id = ps.game_id;

-- Profile page: totals across games + clan
CREATE OR REPLACE VIEW v_player_profile AS
SELECT u.user_id,
       u.username,
       u.email,
       u.role,
       u.coins,
       u.created_at,
       COALESCE(s.total_wins, 0)    AS total_wins,
       COALESCE(s.total_matches, 0) AS total_matches,
       COALESCE(s.total_points, 0)  AS total_points,
       c.clan_id,
       c.name                       AS clan_name
FROM users u
LEFT JOIN (SELECT user_id,
                  SUM(wins)           AS total_wins,
                  SUM(matches_played) AS total_matches,
                  SUM(points)         AS total_points
           FROM player_stats
           GROUP BY user_id) s ON s.user_id = u.user_id
LEFT JOIN clan_members cm ON cm.user_id = u.user_id
LEFT JOIN clans c         ON c.clan_id  = cm.clan_id;

-- Clans page: members/status are computed, never stored (keeps the table in 3NF)
CREATE OR REPLACE VIEW v_clan_standings AS
SELECT c.clan_id,
       c.name,
       c.tag,
       g.game_key,
       g.name                                AS game_name,
       l.username                            AS leader,
       fn_clan_member_count(c.clan_id)       AS members,
       c.max_members,
       c.wins,
       c.losses,
       c.points,
       fn_win_rate(c.wins, c.wins + c.losses) AS win_rate,
       CASE WHEN fn_clan_member_count(c.clan_id) >= c.max_members THEN 'Full' ELSE 'Recruiting' END AS status
FROM clans c
JOIN games g ON g.game_id = c.game_id
JOIN users l ON l.user_id = c.leader_id;

CREATE OR REPLACE VIEW v_clan_wars AS
SELECT w.war_id,
       ca.name AS clan_a,
       cb.name AS clan_b,
       g.game_key,
       w.format,
       w.scheduled_at,
       w.entry_fee,
       w.reward_points,
       w.status,
       cw.name AS winner
FROM clan_wars w
JOIN clans ca ON ca.clan_id = w.clan_a_id
JOIN clans cb ON cb.clan_id = w.clan_b_id
JOIN games g  ON g.game_id  = w.game_id
LEFT JOIN clans cw ON cw.clan_id = w.winner_clan_id;

-- Host-matches page (room credentials deliberately NOT exposed here)
CREATE OR REPLACE VIEW v_open_matches AS
SELECT m.match_id,
       m.title,
       g.game_key,
       g.name       AS game_name,
       m.mode,
       m.slots,
       COUNT(p.user_id) AS joined,
       u.username   AS host_name,
       m.status,
       m.created_at
FROM hosted_matches m
JOIN games g ON g.game_id = m.game_id
JOIN users u ON u.user_id = m.host_id
LEFT JOIN match_players p ON p.match_id = m.match_id
GROUP BY m.match_id, m.title, g.game_key, g.name, m.mode, m.slots, u.username, m.status, m.created_at;

-- Admin: reports with who sent them
CREATE OR REPLACE VIEW v_reports AS
SELECT r.report_id, r.match_id, m.title AS match_title, u.username AS reporter,
       r.proof, r.status, r.created_at, r.reviewed_at
FROM match_reports r
JOIN hosted_matches m ON m.match_id = r.match_id
JOIN users u          ON u.user_id  = r.reporter_id;

-- Admin / profile: wallet history
CREATE OR REPLACE VIEW v_wallet_history AS
SELECT w.txn_id, w.user_id, u.username, u.email, w.amount, w.txn_type, w.note, w.created_at
FROM wallet_transactions w
JOIN users u ON u.user_id = w.user_id;

-- Admin dashboard cards: one row of counters
CREATE OR REPLACE VIEW v_admin_stats AS
SELECT (SELECT COUNT(*) FROM users WHERE role = 'player')                       AS players,
       (SELECT COUNT(*) FROM tournaments)                                       AS tournaments,
       (SELECT COUNT(*) FROM tournament_registrations)                          AS registrations,
       (SELECT COUNT(*) FROM clans)                                             AS clans,
       (SELECT COUNT(*) FROM hosted_matches)                                    AS hosted_matches,
       (SELECT COUNT(*) FROM match_reports WHERE status = 'PENDING')            AS pending_reports,
       (SELECT COALESCE(SUM(coins), 0) FROM users)                              AS coins_in_circulation;
