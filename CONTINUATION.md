# One in Six Continuation Notes

Use this document to continue development from a fresh shell without needing the original ChatGPT prompt again.

## Project Goal

Build a full-stack play-money dice gambling simulator named **One in Six**.

Important product scope:

- Play-money only.
- No real money.
- No payments.
- No withdrawals.
- All balances are virtual credits for gameplay and analytics.
- Backend is authoritative for RNG, game logic, wallet balances, rounds, and RTP tracking.
- Frontend only displays state and calls API routes. It must never calculate outcomes.

## Original MVP Spec

Stack:

- Frontend: React, Vite, dice UI, animations, bet / roll / cashout interface.
- Backend: Node.js, Express, authoritative game engine, crypto RNG, virtual wallet, RTP tracking, round management.
- Database: PostgreSQL.

Core game loop:

1. User places bet.
2. Server deducts virtual credits.
3. Server creates active round.
4. User requests roll.
5. Server generates crypto RNG dice result.
6. Roll `6` increases streak.
7. Roll `1-5` loses the round.
8. User may cash out after at least one successful `6`.
9. Server calculates payout and updates wallet.

Database tables:

- `users`
- `rounds`
- `game_logs`
- `rtp_stats`

Security and correctness rules:

- Never use `Math.random()` for dice outcomes.
- Use `crypto.randomInt(1, 7)` for dice rolls.
- Validate every API request.
- Client cannot modify balance.
- Client cannot choose roll results.
- Log bets, rolls, losses, and cashouts.

Required API:

- `POST /api/auth/demo`
- `GET /api/me`
- `POST /api/bet`
- `POST /api/roll`
- `POST /api/cashout`
- `GET /api/rtp`
- `GET /api/health`

Required frontend components:

- `Dice`
- `BetPanel`
- `Balance`
- `GameControls`
- `MessageFeed`

RTP target:

- Keep play-money economy fair and transparent.
- Current target range is roughly `94% - 96%` for the immediate-cashout baseline.
- Do not tune mechanics to be manipulative or addictive.

## Current Implementation State

Repo path:

```powershell
C:\Users\c3919\Programming\one-in-six
```

Existing structure:

```text
client/
  src/
    App.jsx
    api.js
    components/
    styles.css
server/
  src/
    app.js
    index.js
    db/
    engine/
    middleware/
    routes/
  scripts/
    simulate-rtp.js
  test/
    engine.test.js
database/
  schema.sql
docker-compose.yml
package.json
README.md
CONTINUATION.md
```

Already working:

- React frontend scaffold exists.
- Express backend scaffold exists.
- PostgreSQL schema exists.
- Docker Compose file exists for Postgres.
- Crypto RNG exists in `server/src/engine/rng.js`.
- Game rules and multipliers exist in `server/src/engine/game.js`.
- API routes exist for auth, betting, rolling, cashout, and RTP.
- RTP simulator exists at `server/scripts/simulate-rtp.js`.
- Engine tests exist at `server/test/engine.test.js`.

Current multiplier table:

```js
[5.7, 18, 72, 360]
```

Current simulator result from last run:

```text
100,000 rounds
cashoutPercent: 100
RTP: 0.944091
houseEdge: 0.055909
```

This means the current immediate-cashout baseline is around `94.4%` RTP.

## Docker / Windows State

Docker Desktop was installed with:

```powershell
winget install --id Docker.DockerDesktop -e --accept-package-agreements --accept-source-agreements
```

Docker CLI exists here:

```powershell
C:\Program Files\Docker\Docker\resources\bin\docker.exe
```

At the time this document was written:

- `docker` was not yet available on `PATH` in the current shell.
- Docker Desktop service existed but was stopped.
- Docker Desktop engine could not start because WSL was not installed/enabled.
- Windows reported: `The Windows Subsystem for Linux is not installed`.

An Administrator PowerShell prompt was opened to run:

```powershell
dism.exe /online /enable-feature /featurename:Microsoft-Windows-Subsystem-Linux /all /norestart
dism.exe /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart
```

After those finish, restart Windows. Then open Docker Desktop once and let it complete setup.

## Environment File

`server/.env` was created locally with:

```env
PORT=4000
DATABASE_URL=postgres://postgres:postgres@localhost:5432/one_in_six
CLIENT_ORIGIN=http://localhost:5173
```

The root `.gitignore` ignores `.env`, so if the file is missing later, recreate it from `server/.env.example`.

## How To Start The Site

Open PowerShell and go to the repo:

```powershell
cd C:\Users\c3919\Programming\one-in-six
```

If Docker is available on `PATH`, start Postgres:

```powershell
docker compose up -d postgres
```

If `docker` is not on `PATH`, use the full path:

```powershell
& "C:\Program Files\Docker\Docker\resources\bin\docker.exe" compose up -d postgres
```

Start the app:

```powershell
npm.cmd run dev
```

Use `npm.cmd` on this machine because PowerShell may block `npm.ps1` with an execution policy error.

Open the site:

```text
http://localhost:5173
```

Backend health check:

```text
http://localhost:4000/api/health
```

## How To Test

Run backend tests:

```powershell
npm.cmd test --prefix server
```

Run frontend production build:

```powershell
npm.cmd run build --prefix client
```

Run the full root test command:

```powershell
npm.cmd test
```

Run RTP simulation:

```powershell
npm.cmd run simulate --prefix server -- --rounds=100000
```

Run larger RTP simulation:

```powershell
npm.cmd run simulate --prefix server -- --rounds=1000000
```

Try different cashout assumptions:

```powershell
npm.cmd run simulate --prefix server -- --rounds=1000000 --cashout-percent=20
```

## Manual API Smoke Test

After Postgres and the backend are running, create a demo session:

```powershell
$demo = Invoke-RestMethod -Method Post -Uri http://localhost:4000/api/auth/demo -ContentType "application/json" -Body '{"username":"demo"}'
$token = $demo.sessionToken
$headers = @{ "X-Session-Token" = $token }
```

Check user:

```powershell
Invoke-RestMethod -Method Get -Uri http://localhost:4000/api/me -Headers $headers
```

Place a bet:

```powershell
$bet = Invoke-RestMethod -Method Post -Uri http://localhost:4000/api/bet -Headers $headers -ContentType "application/json" -Body '{"amount":100}'
$roundId = $bet.round.id
```

Roll:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:4000/api/roll -Headers $headers -ContentType "application/json" -Body "{""roundId"":$roundId}"
```

Cashout is only valid after rolling a `6`:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:4000/api/cashout -Headers $headers -ContentType "application/json" -Body "{""roundId"":$roundId}"
```

Check RTP stats:

```powershell
Invoke-RestMethod -Method Get -Uri http://localhost:4000/api/rtp
```

## Last Verified Commands

These passed:

```powershell
npm.cmd test --prefix server
npm.cmd run simulate --prefix server -- --rounds=100000
npm.cmd run build --prefix client
```

These could not be completed yet because Docker Desktop could not start until WSL is enabled and Windows is restarted:

```powershell
docker compose up -d postgres
npm.cmd run dev
```

## Next Development Steps

1. Restart Windows after WSL / Virtual Machine Platform are enabled.
2. Launch Docker Desktop and wait until it says the engine is running.
3. Start Postgres with Docker Compose.
4. Start the app with `npm.cmd run dev`.
5. Open `http://localhost:5173` and test the game flow.
6. If the UI or API has issues, inspect browser console and backend terminal output.
7. Continue feature work from the MVP checklist.

