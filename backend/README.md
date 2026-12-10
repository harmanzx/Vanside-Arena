# Vanside Arena – Backend (MySQL + Node/Express)

Course project for **24CSE0209 Database Management System**. The website used to keep everything in
`localStorage`; this backend moves that data into a real relational database.

```
backend/
  sql/            01_schema  02_routines  03_views  04_seed  05_queries_showcase  06_security_dcl  00_run_all
  docs/           DATABASE_DESIGN.md   (ER diagram, normalization, relational algebra, syllabus map)
  scripts/        create-admin.js
  server.js       REST API (also serves the website)
../js/api.js      browser client for the API
```

## 1. Set up the database (MySQL 8.0.16 or newer)

```bash
cd backend/sql
mysql -u root -p
mysql> SOURCE 00_run_all.sql;
```
(or open each file in MySQL Workbench in the order 01 → 02 → 03 → 04 → 06 and run it.)
Order matters: routines before views (views call functions), routines before seed (triggers give new players their 1000 coins).

> If creating triggers fails with *"You do not have the SUPER privilege and binary logging is enabled"*, run as root, or run `SET GLOBAL log_bin_trust_function_creators = 1;` once.
> `INTERSECT`/`EXCEPT` in `05_queries_showcase.sql` need MySQL 8.0.31+; on older versions use the `IN` / `NOT EXISTS` forms.

## 2. Run the API + website

```bash
cd backend
npm install
cp .env.example .env        # then edit DB_PASSWORD and set JWT_SECRET to a long random string
npm run create-admin -- admin@vanside.local YourStrongPassword
npm start                   # http://localhost:3000  (site + API together)
```
Change the two passwords in `06_security_dcl.sql` (and `.env`) – the app connects as the limited `vanside_app` user, not root.

## 3. Connect the frontend pages

`js/api.js` is already added to the loader list in `js/app.js`. Replace localStorage calls with `API.*`.
Pattern – login/signup (`js/auth.js`, inside the form `submit` handler):

```js
form.addEventListener('submit', async e => {
  e.preventDefault();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const name = (document.getElementById('name')?.value || '').trim();
  try {
    const user = mode === 'signup' ? await API.signup(name, email, password) : await API.login(email, password);
    toast(mode === 'signup' ? 'Account created — welcome to Vanside' : 'Logged in successfully');
    setTimeout(() => location.href = user.isAdmin ? 'admin.html' : 'index.html', 500);
  } catch (err) { toast(err.message); }
});
```
Tournaments (`js/tournaments.js`): `getTournaments()` → `await API.tournaments(gameKey)`; the join button → `await API.joinTournament(id)` then `await API.refreshUser()` (the entry fee is deducted by the database).
Leaderboard: `await API.leaderboard('valorant')` returns `{game, username, rank, wins, matches, points}`.

| localStorage key | now | API |
|---|---|---|
| `vansideUser`, `vanside-users` | `users` | `/auth/*`, `/me` |
| `vanside-tournaments`, `vanside-joined-tournaments` | `tournaments`, `tournament_registrations` | `/tournaments` |
| `vanside-clans`, `vanside-my-clan`, `vanside-clan-wars` | `clans`, `clan_members`, `clan_wars` | `/clans`, `/clan-wars` |
| `vanside-hostmatches` | `hosted_matches`, `match_players` | `/matches` |
| `vanside-reports` | `match_reports` | `/reports`, `/admin/reports` |
| `vanside-wallet` | `wallet_transactions` | `/wallet`, `/admin/wallet` |
| `vanside-security` | `security_settings` | `/admin/security` |
| `VANSIDE_LEADERBOARDS` (hard-coded) | `player_stats` | `/leaderboard` |

## 4. API summary
Public: `GET /api/games, /tournaments, /leaderboard, /clans, /clan-wars, /matches` · `POST /api/auth/signup, /auth/login`
Signed-in (`Authorization: Bearer <token>`): `GET /me, /wallet` · `POST /tournaments, /tournaments/:id/join, /clans, /clans/:id/join, /clans/leave, /matches, /matches/:id/join, /reports, /wallet/buy`
Admin: `/api/admin/stats, users, reports, reports/:id/review, wallet, wallet/adjust, tournaments/:id (DELETE), audit, security`

## 5. Things to know
- **Business rules live in the database** (capacity, coin balance, one clan per player, append-only wallet, auto status) so they hold even if the API is bypassed.
- `POST /wallet/buy` is a **demo** with no payment; connect a real payment gateway before real use.
- Room codes/passwords of hosted matches are only returned after you join the match.
- The live site on Vercel is static; the Node API needs its own host (Render, Railway, a VPS…). Then set `window.VANSIDE_API_BASE` (see top of `js/api.js`) and restrict CORS in `server.js`.
- Not covered yet: rate-limiting login attempts, email verification, password reset, HTTPS-only cookies instead of a token in `localStorage`.
