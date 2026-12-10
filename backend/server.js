/* =====================================================================
   Vanside Arena backend  (Express + MySQL)
   Business rules live in the DATABASE (procedures / triggers / constraints);
   this file only validates input, handles login and calls them.
   ===================================================================== */
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.length < 16) {
  console.error('Set JWT_SECRET (16+ chars) in backend/.env'); process.exit(1);
}

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'vanside_arena',
  waitForConnections: true,
  connectionLimit: 10,
  timezone: 'Z'                // DATETIME columns are UTC
});

const app = express();
app.use(cors());
app.use(express.json({ limit: '50kb' }));

/* ---------- helpers ---------- */
const ah = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const bad = msg => new HttpError(400, msg);

// CALL returns [ [rows...], OkPacket ] when the procedure ends with a SELECT
const callRows = async (sql, params = []) => { const [r] = await pool.query(sql, params); return Array.isArray(r) ? r[0] : []; };
const rows = async (sql, params = []) => (await pool.query(sql, params))[0];

const str = (v, name, min, max) => {
  if (typeof v !== 'string') throw bad(`${name} is required`);
  v = v.trim();
  if (v.length < min || v.length > max) throw bad(`${name} must be ${min}-${max} characters`);
  return v;
};
const int = (v, name, min, max) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw bad(`${name} must be a whole number between ${min} and ${max}`);
  return n;
};

const signToken = u => jwt.sign({ id: u.user_id, role: u.role }, JWT_SECRET, { expiresIn: '7d' });

const auth = (required = true) => (req, res, next) => {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return required ? next(new HttpError(401, 'Please sign in')) : next();
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch { next(required ? new HttpError(401, 'Session expired, sign in again') : undefined); }
};
const adminOnly = (req, res, next) =>
  req.user && req.user.role === 'admin' ? next() : next(new HttpError(403, 'Admins only'));

// shape the profile exactly like the localStorage 'vansideUser' object the frontend already uses
async function loadUser(id) {
  const [u] = await rows('SELECT * FROM v_player_profile WHERE user_id = ?', [id]);
  if (!u) return null;
  return {
    id: u.user_id, name: u.username, email: u.email, coins: u.coins, wins: Number(u.total_wins),
    matches: Number(u.total_matches), points: Number(u.total_points), clan: u.clan_name,
    isAdmin: u.role === 'admin'
  };
}

const mapTournament = (t, players = [], joined = false) => ({
  id: t.tournament_id, game: t.game_key, name: t.name, format: t.format,
  startAt: new Date(t.start_at).toISOString(), entryFee: t.entry_fee, prize: t.prize,
  maxPlayers: t.max_players, players, playersCount: Number(t.players_joined),
  host: t.host_name, description: t.description, status: t.status, joined
});

/* ---------- AUTH ---------- */
app.post('/api/auth/signup', ah(async (req, res) => {
  const username = str(req.body.name, 'Name', 3, 40);
  const email = str(req.body.email, 'Email', 5, 120).toLowerCase();
  const password = str(req.body.password, 'Password', 8, 100);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw bad('Enter a valid email');
  const hash = await bcrypt.hash(password, 10);
  const [created] = await callRows('CALL sp_register_user(?,?,?)', [username, email, hash]);
  res.status(201).json({ token: signToken(created), user: await loadUser(created.user_id) });
}));

app.post('/api/auth/login', ah(async (req, res) => {
  const email = str(req.body.email, 'Email', 3, 120).toLowerCase();
  const password = str(req.body.password, 'Password', 1, 100);
  const [u] = await rows('SELECT user_id, password_hash, role FROM users WHERE email = ?', [email]);
  const ok = u && await bcrypt.compare(password, u.password_hash);
  if (!ok) throw new HttpError(401, 'Wrong email or password');     // same message for both: no user enumeration
  res.json({ token: signToken(u), user: await loadUser(u.user_id) });
}));

app.get('/api/me', auth(), ah(async (req, res) => {
  const u = await loadUser(req.user.id);
  if (!u) throw new HttpError(401, 'Account no longer exists');
  res.json(u);
}));

/* ---------- GAMES ---------- */
app.get('/api/games', ah(async (req, res) => res.json(await rows('SELECT game_key, name, genre FROM games ORDER BY game_id'))));

/* ---------- TOURNAMENTS ---------- */
app.get('/api/tournaments', auth(false), ah(async (req, res) => {
  const game = req.query.game || null;
  const list = await rows('SELECT * FROM v_tournament_overview WHERE (? IS NULL OR game_key = ?) ORDER BY start_at', [game, game]);
  const ids = list.map(t => t.tournament_id);
  const byT = {};
  if (ids.length) {
    const regs = await rows(
      `SELECT r.tournament_id, r.user_id, u.username FROM tournament_registrations r
       JOIN users u ON u.user_id = r.user_id WHERE r.tournament_id IN (?)`, [ids]);
    regs.forEach(r => (byT[r.tournament_id] ||= []).push(r));
  }
  res.json(list.map(t => {
    const regs = byT[t.tournament_id] || [];
    return mapTournament(t, regs.map(r => r.username), !!req.user && regs.some(r => r.user_id === req.user.id));
  }));
}));

app.post('/api/tournaments', auth(), ah(async (req, res) => {
  const b = req.body;
  const name = str(b.name, 'Name', 3, 100);
  const format = str(b.format, 'Format', 2, 20);
  const startAt = new Date(b.startAt);
  if (isNaN(startAt) || startAt <= new Date()) throw bad('Start time must be in the future');
  const fee = int(b.entryFee ?? 0, 'Entry fee', 0, 100000);
  const max = int(b.maxPlayers, 'Max players', 2, 500);
  const prize = b.prize ? str(String(b.prize), 'Prize', 1, 80) : 'Leaderboard Points';
  const desc = b.description ? str(String(b.description), 'Description', 0, 2000) : null;
  const result = await rows(
    `INSERT INTO tournaments (game_id, host_id, name, format, start_at, entry_fee, prize, max_players, description)
     SELECT game_id, ?, ?, ?, ?, ?, ?, ?, ? FROM games WHERE game_key = ?`,
    [req.user.id, name, format, startAt, fee, prize, max, desc, String(b.game)]);
  if (!result.affectedRows) throw bad('Unknown game');
  res.status(201).json({ id: result.insertId });
}));

app.post('/api/tournaments/:id/join', auth(), ah(async (req, res) => {
  const [r] = await callRows('CALL sp_join_tournament(?,?)', [req.user.id, int(req.params.id, 'Tournament id', 1, 2 ** 31)]);
  res.json({ message: r.message, coins: r.coins });
}));

/* ---------- LEADERBOARD ---------- */
app.get('/api/leaderboard', ah(async (req, res) => {
  const list = await callRows('CALL sp_leaderboard(?)', [req.query.game || 'all']);
  res.json(list.map(r => ({
    game: r.game_key, username: r.username, rank: r.rank_title,
    wins: r.wins, matches: r.matches_played, points: r.points, winRate: Number(r.win_rate)
  })));
}));

/* ---------- CLANS ---------- */
app.get('/api/clans', ah(async (req, res) => {
  const game = req.query.game || null;
  const list = await rows('SELECT * FROM v_clan_standings WHERE (? IS NULL OR game_key = ?) ORDER BY points DESC', [game, game]);
  res.json(list.map(c => ({
    id: c.clan_id, name: c.name, tag: c.tag, game: c.game_key, leader: c.leader,
    members: Number(c.members), maxMembers: c.max_members, wins: c.wins, losses: c.losses,
    points: c.points, winRate: Number(c.win_rate), status: c.status
  })));
}));

app.post('/api/clans', auth(), ah(async (req, res) => {
  const [r] = await callRows('CALL sp_create_clan(?,?,?,?,?)', [req.user.id, str(req.body.name, 'Clan name', 3, 40),
  str(req.body.tag, 'Tag', 2, 5), String(req.body.game), int(req.body.maxMembers ?? 5, 'Max members', 2, 50)]);
  res.status(201).json({ id: r.clan_id });
}));

app.post('/api/clans/:id/join', auth(), ah(async (req, res) => {
  await rows('INSERT INTO clan_members (clan_id, user_id) VALUES (?, ?)', [int(req.params.id, 'Clan id', 1, 2 ** 31), req.user.id]);
  res.json({ message: 'Joined clan' });
}));

app.post('/api/clans/leave', auth(), ah(async (req, res) => {
  const r = await rows('DELETE FROM clan_members WHERE user_id = ?', [req.user.id]);
  if (!r.affectedRows) throw bad('You are not in a clan');
  res.json({ message: 'Left clan' });
}));

app.get('/api/clan-wars', ah(async (req, res) => {
  const list = await rows("SELECT * FROM v_clan_wars WHERE status = 'Open' ORDER BY scheduled_at");
  res.json(list.map(w => ({
    id: w.war_id, clanA: w.clan_a, clanB: w.clan_b, game: w.game_key, format: w.format,
    startAt: new Date(w.scheduled_at).toISOString(), entryFee: w.entry_fee, reward: `${w.reward_points} Clan Points`, status: w.status
  })));
}));

/* ---------- HOSTED MATCHES + REPORTS ---------- */
app.get('/api/matches', ah(async (req, res) => {
  const list = await rows("SELECT * FROM v_open_matches WHERE status <> 'CLOSED' ORDER BY created_at DESC");
  res.json(list.map(m => ({
    id: m.match_id, title: m.title, game: m.game_name, mode: m.mode, slots: m.slots,
    joined: Number(m.joined), host: m.host_name, status: m.status
  })));
}));

app.post('/api/matches', auth(), ah(async (req, res) => {
  const b = req.body;
  const [r] = await callRows('CALL sp_host_match(?,?,?,?,?,?,?)', [req.user.id, String(b.game || '').toLowerCase().replace(/\s+/g, ''),
  str(b.title, 'Title', 3, 100), str(b.mode, 'Mode', 2, 40), int(b.slots, 'Slots', 2, 100),
  b.roomCode ? str(String(b.roomCode), 'Room code', 1, 30) : '', b.roomPassword ? str(String(b.roomPassword), 'Password', 1, 30) : '']);
  res.status(201).json({ id: r.match_id, roomCode: r.room_code });
}));

// credentials are only revealed to players who are IN the match
app.post('/api/matches/:id/join', auth(), ah(async (req, res) => {
  const id = int(req.params.id, 'Match id', 1, 2 ** 31);
  const already = await rows('SELECT 1 FROM match_players WHERE match_id = ? AND user_id = ?', [id, req.user.id]);
  if (!already.length) await rows('INSERT INTO match_players (match_id, user_id) VALUES (?, ?)', [id, req.user.id]);
  const [room] = await rows('SELECT title, room_code, room_password FROM hosted_matches WHERE match_id = ?', [id]);
  if (!room) throw new HttpError(404, 'Match not found');
  res.json({ title: room.title, roomCode: room.room_code, roomPassword: room.room_password });
}));

app.post('/api/reports', auth(), ah(async (req, res) => {
  const matchId = int(req.body.matchId, 'Match ID', 1, 2 ** 31);
  const [member] = await rows('SELECT 1 FROM match_players WHERE match_id = ? AND user_id = ?', [matchId, req.user.id]);
  if (!member) throw new HttpError(403, 'Only players of that match can report its result');
  await rows('INSERT INTO match_reports (match_id, reporter_id, proof) VALUES (?, ?, ?)',
    [matchId, req.user.id, str(req.body.proof, 'Proof', 3, 2000)]);
  res.status(201).json({ message: 'Report submitted for review' });
}));

/* ---------- WALLET ---------- */
app.get('/api/wallet', auth(), ah(async (req, res) => {
  const tx = await rows('SELECT txn_id, amount, txn_type, note, created_at FROM wallet_transactions WHERE user_id = ? ORDER BY txn_id DESC LIMIT 50', [req.user.id]);
  res.json(tx);
}));

// DEMO purchase (no payment gateway). Replace with Razorpay/Stripe webhook before real use.
app.post('/api/wallet/buy', auth(), ah(async (req, res) => {
  const amount = int(req.body.amount, 'Amount', 1, 100000);
  const [r] = await callRows('CALL sp_wallet_adjust(?,?,?,?)', [req.user.id, amount, 'PURCHASE', `Bought ${amount} coins (demo)`]);
  res.json({ coins: r.coins });
}));

/* ---------- ADMIN ---------- */
const admin = express.Router();
admin.use(auth(), adminOnly);

admin.get('/stats', ah(async (req, res) => res.json((await rows('SELECT * FROM v_admin_stats'))[0])));
admin.get('/users', ah(async (req, res) => res.json(await rows('SELECT user_id, username, email, role, coins, created_at FROM users ORDER BY user_id DESC LIMIT 200'))));
admin.get('/reports', ah(async (req, res) => res.json(await rows('SELECT * FROM v_reports ORDER BY report_id DESC LIMIT 200'))));
admin.post('/reports/:id/review', ah(async (req, res) => {
  await rows('CALL sp_review_report(?,?,?)', [int(req.params.id, 'Report id', 1, 2 ** 31), req.user.id, String(req.body.decision || '').toUpperCase()]);
  res.json({ message: 'Report updated' });
}));
admin.get('/wallet', ah(async (req, res) => res.json(await rows('SELECT * FROM v_wallet_history ORDER BY txn_id DESC LIMIT 100'))));
admin.post('/wallet/adjust', ah(async (req, res) => {
  const email = str(req.body.email, 'Email', 3, 120).toLowerCase();
  const amount = int(req.body.amount, 'Amount', -100000, 100000);
  if (amount === 0) throw bad('Amount cannot be zero');
  const [u] = await rows('SELECT user_id FROM users WHERE email = ?', [email]);
  if (!u) throw new HttpError(404, 'Player not found');
  const [r] = await callRows('CALL sp_wallet_adjust(?,?,?,?)', [u.user_id, amount, 'ADMIN_ADJUST', String(req.body.note || 'Admin adjustment').slice(0, 200)]);
  res.json({ coins: r.coins });
}));
admin.delete('/tournaments/:id', ah(async (req, res) => {
  const [r] = await callRows('CALL sp_cancel_tournament(?)', [int(req.params.id, 'Tournament id', 1, 2 ** 31)]);
  res.json({ message: 'Tournament cancelled', playersRefunded: Number(r.players_refunded) });
}));
admin.get('/audit', ah(async (req, res) => res.json(await rows('SELECT * FROM audit_log ORDER BY log_id DESC LIMIT 100'))));
admin.get('/security', ah(async (req, res) => {
  const s = {}; (await rows('SELECT setting_key, is_enabled FROM security_settings')).forEach(r => s[r.setting_key] = !!r.is_enabled);
  res.json(s);
}));
admin.put('/security/:key', ah(async (req, res) => {
  const r = await rows('UPDATE security_settings SET is_enabled = ? WHERE setting_key = ?', [req.body.enabled ? 1 : 0, req.params.key]);
  if (!r.affectedRows) throw new HttpError(404, 'Unknown setting');
  res.json({ ok: true });
}));
app.use('/api/admin', admin);

/* ---------- serve the website itself (one command runs everything) ---------- */
app.use('/backend', (req, res) => res.status(404).end());                 // never expose backend files (.env, sql ...)
app.use(express.static(path.join(__dirname, '..'), { dotfiles: 'deny' }));

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

/* ---------- error handler: turn MySQL errors into friendly JSON ---------- */
app.use((err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  if (err.code === 'ER_DUP_ENTRY') {
    const m = err.sqlMessage || '';
    const msg = m.includes('uq_users_email') ? 'That email is already registered'
      : m.includes('uq_users_username') ? 'That name is already taken'
        : m.includes('uq_reg_tournament_user') ? 'You already joined this tournament'
          : m.includes('uq_clan_member_user') || m.includes('PRIMARY') && m.includes('clan') ? 'You are already in a clan'
            : m.includes('uq_clans') ? 'Clan name or tag already exists'
              : m.includes('match_players') ? 'You already joined this match'
                : 'Duplicate entry';
    return res.status(409).json({ error: msg });
  }
  if (err.sqlState === '45000') return res.status(400).json({ error: err.sqlMessage });     // our SIGNAL messages
  if (err.code === 'ER_CHECK_CONSTRAINT_VIOLATED' || err.code === 'ER_NO_REFERENCED_ROW_2') return res.status(400).json({ error: 'Invalid data' });
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

app.listen(PORT, () => console.log(`Vanside Arena running on http://localhost:${PORT}`));
