-- =====================================================================
-- 04_seed.sql : DML sample data (taken from the demo arrays in the frontend JS)
-- Run AFTER 02_routines.sql so the triggers give each player 1000 coins automatically.
-- The admin account is created by:  npm run create-admin   (needs bcrypt)
-- =====================================================================
USE vanside_arena;

INSERT INTO games (game_key, name, genre) VALUES
  ('valorant', 'Valorant',  'FPS'),
  ('freefire', 'Free Fire', 'Battle Royale'),
  ('cs2',      'CS2',       'FPS'),
  ('bgmi',     'BGMI',      'Battle Royale'),
  ('apex',     'Apex',      'Battle Royale');

-- Demo players (names from leaderboard.js). Their password hash is intentionally unusable:
-- real players register through the website.
INSERT INTO users (username, email, password_hash) VALUES
  ('RexNova', 'rexnova@demo.local', 'DEMO_ACCOUNT_NO_LOGIN'),
  ('NexV',    'nexv@demo.local',    'DEMO_ACCOUNT_NO_LOGIN'),
  ('Vanta',   'vanta@demo.local',   'DEMO_ACCOUNT_NO_LOGIN'),
  ('Kairo',   'kairo@demo.local',   'DEMO_ACCOUNT_NO_LOGIN'),
  ('ZayR',    'zayr@demo.local',    'DEMO_ACCOUNT_NO_LOGIN'),
  ('NovaX',   'novax@demo.local',   'DEMO_ACCOUNT_NO_LOGIN');

-- Leaderboard rows: (game, player, rank, wins, matches, points)
INSERT INTO player_stats (user_id, game_id, rank_title, wins, matches_played, points)
SELECT u.user_id, g.game_id, v.rk, v.w, v.m, v.pts
FROM (
  SELECT 'valorant' gk,'RexNova' un,'Radiant' rk,31 w,38 m,9840 pts UNION ALL
  SELECT 'valorant','NexV','Immortal III',29,37,9420 UNION ALL
  SELECT 'valorant','Vanta','Ascendant III',27,36,8760 UNION ALL
  SELECT 'valorant','Kairo','Immortal I',25,35,8420 UNION ALL
  SELECT 'valorant','ZayR','Ascendant II',24,34,8110 UNION ALL
  SELECT 'freefire','ZayR','Master',34,41,9410 UNION ALL
  SELECT 'freefire','RexNova','Heroic',31,39,9020 UNION ALL
  SELECT 'freefire','NovaX','Grandmaster',29,38,8760 UNION ALL
  SELECT 'freefire','Kairo','Master',27,37,8310 UNION ALL
  SELECT 'freefire','Vanta','Heroic',25,36,7980 UNION ALL
  SELECT 'cs2','NexV','Global Elite',30,36,9650 UNION ALL
  SELECT 'cs2','RexNova','Supreme',28,35,9180 UNION ALL
  SELECT 'cs2','Kairo','Faceit 10',27,34,8840 UNION ALL
  SELECT 'cs2','Vanta','Faceit 9',25,33,8420 UNION ALL
  SELECT 'cs2','NovaX','Faceit 9',23,32,8010 UNION ALL
  SELECT 'bgmi','Kairo','Conqueror',33,40,9620 UNION ALL
  SELECT 'bgmi','RexNova','Ace Master',30,38,9250 UNION ALL
  SELECT 'bgmi','ZayR','Conqueror',28,37,8890 UNION ALL
  SELECT 'bgmi','Vanta','Ace Dominator',26,35,8460 UNION ALL
  SELECT 'bgmi','NexV','Ace Master',24,34,8110 UNION ALL
  SELECT 'apex','Vanta','Master',32,39,9510 UNION ALL
  SELECT 'apex','NexV','Predator',30,37,9260 UNION ALL
  SELECT 'apex','RexNova','Master',28,36,8910 UNION ALL
  SELECT 'apex','NovaX','Diamond I',26,35,8470 UNION ALL
  SELECT 'apex','Kairo','Diamond II',24,34,8030
) v
JOIN games g ON g.game_key = v.gk
JOIN users u ON u.username = v.un;

-- Official tournaments. Start times are UTC (19:30 IST = 14:00 UTC); dated relative to today so they are always upcoming.
INSERT INTO tournaments (game_id, host_id, name, format, start_at, entry_fee, prize, max_players, description)
SELECT g.game_id, NULL, v.name, v.fmt, DATE_ADD(TIMESTAMP(UTC_DATE(), v.t), INTERVAL v.d DAY),
       v.fee, 'Leaderboard Points', v.mx, v.descr
FROM (
  SELECT 'valorant' gk,'Vanside Community Cup' name,'5v5' fmt,'14:00:00' t,3 d,0 fee,10 mx,'Free Valorant practice tournament.' descr UNION ALL
  SELECT 'apex',    'Vanside Apex Cup',     'Trios', '12:30:00',3,0,18,'Free Apex practice tournament.'      UNION ALL
  SELECT 'bgmi',    'Vanside BGMI Cup',     'Squad', '11:30:00',3,0,16,'Free BGMI practice tournament.'      UNION ALL
  SELECT 'cs2',     'Vanside CS2 Cup',      '5v5',   '14:30:00',3,0,10,'Free CS2 practice tournament.'       UNION ALL
  SELECT 'freefire','Vanside Free Fire Cup','Squad', '13:30:00',3,0,12,'Free Free Fire practice tournament.'
) v
JOIN games g ON g.game_key = v.gk;

-- Clans (member counts are derived from clan_members, so only leaders + a few members are seeded)
INSERT INTO clans (name, tag, game_id, leader_id, max_members, wins, losses, points)
SELECT v.name, v.tag, g.game_id, u.user_id, v.mx, v.w, v.l, v.pts
FROM (
  SELECT 'RavenX' name,'RVX' tag,'valorant' gk,'RexNova' leader, 5 mx,42 w, 9 l,4820 pts UNION ALL
  SELECT 'TitanCore','TTC','bgmi',    'Kairo', 16,58,14,5310 UNION ALL
  SELECT 'Phantom Unit','PHU','freefire','ZayR',12,51,18,4470 UNION ALL
  SELECT 'Vortex Five','VTX','cs2',   'NexV',   5,37,11,4260 UNION ALL
  SELECT 'Apex Legends','APX','apex', 'Vanta', 12,44,16,4580
) v
JOIN games g ON g.game_key = v.gk
JOIN users u ON u.username = v.leader;

INSERT INTO clan_members (clan_id, user_id)
SELECT c.clan_id, c.leader_id FROM clans c;            -- every leader is a member
INSERT INTO clan_members (clan_id, user_id)
SELECT c.clan_id, u.user_id FROM clans c, users u WHERE c.name = 'RavenX' AND u.username = 'NovaX';

INSERT INTO clan_wars (clan_a_id, clan_b_id, game_id, format, scheduled_at, entry_fee, reward_points)
SELECT a.clan_id, b.clan_id, g.game_id, v.fmt, DATE_ADD(TIMESTAMP(UTC_DATE(), v.t), INTERVAL v.d DAY), v.fee, v.reward
FROM (
  SELECT 'RavenX' ca,'Vortex Five' cb,'valorant' gk,'5v5' fmt,'14:30:00' t,4 d, 0 fee, 500 reward UNION ALL
  SELECT 'TitanCore','Phantom Unit','bgmi',    'Squad','12:30:00',5,10,1000 UNION ALL
  SELECT 'Vortex Five','RavenX','cs2',         '5v5',  '15:30:00',6, 0, 750 UNION ALL
  SELECT 'Apex Legends','TitanCore','apex',    'Trios','14:00:00',7, 5, 900
) v
JOIN clans a ON a.name = v.ca
JOIN clans b ON b.name = v.cb
JOIN games g ON g.game_key = v.gk;

INSERT INTO security_settings (setting_key, is_enabled) VALUES
  ('antiCheat', TRUE), ('antiBot', TRUE), ('antiScam', TRUE);

-- A few extra rows through the stored procedures (exercises them once)
SET @kairo  := (SELECT user_id FROM users WHERE username = 'Kairo');
SET @rex    := (SELECT user_id FROM users WHERE username = 'RexNova');
SET @first_tournament := (SELECT MIN(tournament_id) FROM tournaments);
CALL sp_host_match(@kairo, 'valorant', 'Friday Night Customs', '5v5 Unrated', 10, '', 'gg123');
CALL sp_join_tournament(@rex, @first_tournament);
