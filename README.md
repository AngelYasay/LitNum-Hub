# LitNum Hub

A supplementary literacy and numeracy web app for Grade 12 learners at Domingo Lacson National High School (SY 2026–2027).

## Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite
- **Backend:** Node.js, Express (plain JavaScript in `/server`), `tsx` for server-side TypeScript scoring (`src/quest-data.ts` + `src/quest-run.ts`)
- **Database:** SQLite (`better-sqlite3`) with automatic SQL migrations

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   ```bash
   cp .env.example .env
   ```

   Defaults work out of the box (`PORT=8443` for Vite, `API_PORT=3001` for Express, SQLite database at `./data/litnum.sqlite`).

3. **Run frontend and backend together**

   ```bash
   npm run dev
   ```

   - Frontend: `http://localhost:8443` (proxies `/api` to `http://127.0.0.1:3001`)
   - API: `http://localhost:3001`

## Teacher / Admin Password Reset

Students who forget their password are instructed to ask their teacher. Teachers or administrators can reset a student's password from the command line (this also clears all active sessions for that account):

```bash
npm run reset-password -- student@example.com NewPassword123
```

## Optional Google Sign-In

Google sign-in is disabled by default. To enable it:

1. Create an OAuth 2.0 Web Client in Google Cloud Console.
2. Add the authorized redirect URI: `<PUBLIC_URL>/api/auth/google/callback` (or `http://localhost:8443/api/auth/google/callback` in development).
3. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and (in production) `PUBLIC_URL` in `.env`.

## Scripts

- `npm run dev` — Run Vite frontend and Express API together
- `npm run build` — Build production frontend into `dist/`
- `npm start` — Run Express in production mode, serving both `/api` and the built `dist/` frontend
- `npm run typecheck` — Run TypeScript type checks (`tsc --noEmit`)
- `npm run reset-password -- <email> <new-password>` — Reset a learner's password

## Production Deployment

1. Set environment variables (e.g. `NODE_ENV=production`, `API_PORT=3001`, `DATABASE_PATH=/var/lib/litnum/litnum.sqlite`, and optional `PUBLIC_URL` / Google OAuth keys).
2. Build the frontend:

   ```bash
   npm run build
   ```

3. Start the server (behind a reverse proxy with HTTPS, since session cookies use `Secure` in production):

   ```bash
   npm start
   ```

4. Back up the SQLite database file (`DATABASE_PATH`) regularly.
