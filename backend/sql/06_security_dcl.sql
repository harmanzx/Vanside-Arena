-- =====================================================================
-- 06_security_dcl.sql : DCL - GRANT / REVOKE (Lectures 22-24)
-- The web server should NOT connect as root. It uses 'vanside_app' (least privilege).
-- CHANGE THE PASSWORDS before using this anywhere real.
-- =====================================================================
CREATE USER IF NOT EXISTS 'vanside_app'@'localhost'    IDENTIFIED BY 'ChangeMe_App_123!';
CREATE USER IF NOT EXISTS 'vanside_report'@'localhost' IDENTIFIED BY 'ChangeMe_Read_123!';

-- application account: read/write rows + run stored procedures, but no DDL (cannot DROP tables)
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON vanside_arena.* TO 'vanside_app'@'localhost';

-- reporting account: read-only
GRANT SELECT ON vanside_arena.* TO 'vanside_report'@'localhost';

-- the app never needs to rewrite history, so take DELETE away from the ledger/audit tables
REVOKE DELETE ON vanside_arena.* FROM 'vanside_app'@'localhost';
GRANT  DELETE ON vanside_arena.tournaments        TO 'vanside_app'@'localhost';
GRANT  DELETE ON vanside_arena.clan_members       TO 'vanside_app'@'localhost';
GRANT  DELETE ON vanside_arena.match_players      TO 'vanside_app'@'localhost';

FLUSH PRIVILEGES;
SHOW GRANTS FOR 'vanside_app'@'localhost';
