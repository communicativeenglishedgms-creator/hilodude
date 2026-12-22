# HILODUDE

**Say hi to your next interview.** English speaking practice, formal mock interviews, grammar coaching, and quizzes for students.

Both **Vercel + Turso (libSQL)** and **Cloudflare Pages + D1** are supported through one shared backend handler (`server/apiHandler.ts`) so features never diverge.

---

## Deploy on Vercel (`hilodude.vercel.app`)

The free Vercel Hobby plan works out of the box with a free **Turso (libSQL)** database.

1. **Create a free Turso database** at https://turso.tech and copy:
   - **`TURSO_DATABASE_URL`** (starts with `libsql://...`)
   - **`TURSO_AUTH_TOKEN`**
2. **Add the 5 Environment Variables** in **Vercel Dashboard → Project (`hilodude`) → Settings → Environment Variables** (enable Production + Preview):

| Variable | Value |
| --- | --- |
| `TURSO_DATABASE_URL` | Your Turso database URL (`libsql://...`) |
| `TURSO_AUTH_TOKEN` | Your Turso read/write auth token |
| `GEMINI_API_KEY` | Your Gemini API key from Google AI Studio |
| `AUTH_SECRET` | Random 32+ char string (`node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"`) |
| `ADMIN_PASSCODE` | Password for the Teacher / Admin console |

3. **Redeploy** from **Vercel Dashboard → Deployments → `...` → Redeploy** so the new environment variables take effect.
4. Open **`https://hilodude.vercel.app/api/health`** and confirm `ok: true`, `dbConfigured: true`, `dbReachable: true`, and all 5 secrets `true`. Tables are auto-created on the first request via `ensureSchema()`.

`vercel.json` is already configured with `framework: "vite"`, `buildCommand: "npm run build"`, `outputDirectory: "dist"`, and an SPA rewrite that excludes `/api/*`.

---

## Deploy on Cloudflare Pages (`hilodude-app`)

### A) Install Node.js
You need **Node.js 20.19.0 or newer** (Node **22 LTS** recommended — pinned in `.node-version` and `.nvmrc`).
- **Windows:** Run `.\setup.ps1` (installs Node.js LTS via `winget` automatically) or download from https://nodejs.org/en/download.
- **macOS / Linux:** Run `bash setup.sh` (uses Homebrew or `nvm` automatically).

### B) Quick Start (One-Command Deploy)
```powershell
# Windows
.\setup.ps1
```
```bash
# macOS / Linux
chmod +x setup.sh
bash setup.sh
```
Or if Node.js is already installed:
```bash
npm install
npm run setup
```

### C) Dashboard Settings (Git)
1. **Cloudflare Dashboard → Workers & Pages → Create → "Looking to deploy Pages? Get started"**.
2. Exact build settings:
   - Framework preset: **`Vite`**
   - Build command: **`npm run build`** *(NOT `nmp run build`)*
   - Build output directory: **`dist`**
   - Deploy command: *(leave EMPTY)*
   - Env var: `NODE_VERSION` = `22`

### D) D1 Database Binding & Secrets
1. Binding name **`DB`** pointing to **`hilodude`** (configured in `wrangler.toml`).
2. Secrets (never commit keys):
```bash
npx wrangler pages secret put GEMINI_API_KEY --project-name=hilodude-app
npx wrangler pages secret put AUTH_SECRET --project-name=hilodude-app
npx wrangler pages secret put ADMIN_PASSCODE --project-name=hilodude-app
```
3. Run schema manually anytime (`ensureSchema` also creates tables automatically):
```bash
npm run db:init:remote
```

---

## Local Development
The local preview server runs on port 3000 using a file-based libSQL database (`file:./data/dev.db`) and the exact same shared API handler:
```bash
npm install
npm run dev
```

## Available Scripts
- `npm run dev` — Start local dev server (`tsx server.ts`)
- `npm run build` — Build frontend into `dist/` (`vite build`)
- `npm run preview` — Preview built `dist/` locally
- `npm run typecheck` — Run TypeScript check (`tsc --noEmit`)
- `npm run check:deploy` — Run deployment preflight checks
- `npm run db:init:remote` — Apply `schema.sql` to remote D1 database (`hilodude`)
- `npm run db:init:local` — Apply `schema.sql` to local D1 database (`hilodude`)
- `npm run deploy` — Build and deploy to Cloudflare Pages (`hilodude-app`)
- `npm run setup` — Run interactive Cloudflare Pages setup wizard

## Troubleshooting

| Error / Symptom | Fix |
| --- | --- |
| **`/api/*` returns `404` on Vercel** | Confirm `vercel.json` and `api/[...path].ts` are pushed and redeploy. |
| **`Server setup incomplete` screen** | Check `/api/health` to see which environment variable or DB binding is missing, add it, and redeploy. |
| **`No SQL statements detected.`** in D1 console | Use `npm run db:init:remote` or simply open the site (`ensureSchema` creates all tables automatically). |
| **`nmp not found`** | Fix the typo: **`npm run build`**. |
| **`wrangler deploy` asks for `[assets]`** | Wrong project type. Use **Cloudflare Pages** (`npm run deploy`). |
| **`Blocked postinstalls`** | Harmless Bun warning. `package-lock.json` is included and `bun.lock` is removed. |
| **Voice / AI coach failing** | Confirm `GEMINI_API_KEY` is set in environment variables and redeploy. |

---

## Judge art pack (optional raster portraits)

The interview room automatically uses pure-code SVG rigs by default, and can drive optional layered transparent PNG/WebP artwork when placed under `/public/judges/<judge-id>/` (`judge_male`, `judge_female`, `judge_prof`).

- **Canvas size:** `1000 × 1200` (transparent background, centered at `x = 500`)
- **Required files (if using raster mode):** `torso.webp`, `neck.webp`, `head.webp`, `eyes-sclera.webp`, `iris.webp`, `eyelid-upper.webp`, `eyelid-lower.webp`, `brow-left.webp`, `brow-right.webp`, `mouth-rest.webp`, `mouth-a.webp`, `mouth-e.webp`, `mouth-o.webp`, `mouth-m.webp`, `hair.webp`, `hand-rest.webp`
- **Key landmarks & pivots (for Dr. Arvind Mehta default):** skull top `y=150`, hairline `y=200`, brow line `y=330`, eye line `y=355`, nose base `y=450`, mouth line `y=486`, chin `y=560`, head pivot `(500, 575)`, collar top `y=638`, shoulder line `y=735/741`.
- **Optional hand shape-key pack (`/public/judges/<judge-id>/hands/*.webp`):** `rest_flat_desk.webp`, `rest_loose_curl.webp`, `clasped_desk.webp`, `pen_grip.webp`, `pen_writing.webp`, `open_palm_explain.webp`, `open_palm_offer.webp`, `chin_rest.webp`, `steeple.webp`, `glass_grip.webp`, `page_pinch.webp`, `cuff_touch.webp` (recommended canvas `280 × 360`, wrist crease pivot at `(140, 340)`).
- Admins can inspect live landmarks, zoom levels, all 12 shape-key hand poses, viewport framing, and the centered 3-blade ceiling fan crosshair at `/#judge-test` after signing in as admin.

---

## HILODUDE v3 Highlights — How to Try Each New Feature

- **Hand rig & centered 3-blade fan:** Sign in as admin and open `/#judge-test` to inspect all 8 judges, 5 outfits each (40 total), 12 hand shape-keys, and the centered fan crosshair.
- **English Interview Engine & Waiting Hall:** Go to **Interview → Interview Room**, choose question count, then **Mic only** or **Camera + Mic**. You’ll enter the waiting hall with Ms. Rekha Nair before meeting your judge. Try tapping **Skip** ("Not sure") to verify the easier follow-up + topic shift, or **Repeat** to replay the exact question.
- **Answer Feedback & Result Letter:** After completing an interview, the sealed **Result Letter** opens with a spoken two-sentence verdict, training status meter, quotes, 7-day plan, and practice disclaimer.
- **Real-Life Talk (7 scenes):** Go to **Interview → Explore Real-Life Talk** to practice in Grocery Shop, Railway Station, Restaurant, Doctor’s Clinic, Airport Check-in, Bank Counter, or Hotel Reception with live checklists, generated ambient audio, and SVG badges.
- **Word of the Day & Pop-Craft Design:** Check the sealed Word of the Day card on **Home**, the full card on **Practice**, and the compact chip in the **top bar** (682 Junior / 493 School / 368 College words offline). Automatic level skins adapt between Junior, School, and College.
- **Surprise Arcade & Today’s Mission:** On **Home**, track 3 daily quests, claim free Streak Freeze shields on welcome-back, and tap **Surprise Arcade** to open the **Mystery Box**, **Tongue Twister Arena** (60 twisters), **Story Spinner**, **Weekly Boss Interview** (*Riddle Dragon* / *The Dean*), and **Buddy Duel** (100 debate topics).


