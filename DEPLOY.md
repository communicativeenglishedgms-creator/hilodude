# Deploying Hilo on Vercel

Hilo uses **React + Vite** for the frontend and **Vercel Serverless Functions** (`/api/[...path].ts` + `server/`) for the backend.  
A local SQLite file (`file:./data/dev.db`) is **not** persistent on Vercel, so production must use a hosted **Turso (libSQL)** database.

## 1. Create a Persistent Database (Turso)
1. Sign in at [turso.tech](https://turso.tech) and create a database (for example, `hilodude-prod`).
2. Copy the **Database URL** (`libsql://...`) and create an **Auth Token**.
3. The app creates and migrates all tables automatically on the first API request — no manual SQL import is required.

## 2. Import the Repository into Vercel
1. Go to [vercel.com/new](https://vercel.com/new) and import your Hilo GitHub repository.
2. Keep the default settings (already configured in `vercel.json`):
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **API Functions:** `api/**/*.ts` (with `server/**` bundled automatically)

## 3. Add Environment Variables in Vercel
In **Project Settings → Environment Variables**, add:

### Required
| Variable | Value |
| --- | --- |
| `AUTH_SECRET` | Random 32+ character secret (never commit to Git) |
| `ADMIN_PASSCODE` | Strong passcode for signing into `/admin` |
| `APP_URL` | Your live URL, e.g. `https://hilo-dude.vercel.app` |
| `TURSO_DATABASE_URL` | Your Turso `libsql://...` URL |
| `TURSO_AUTH_TOKEN` | Your Turso auth token |

### Optional: AI Coach (server-side only — zero Gemini calls)
| Variable | Notes |
| --- | --- |
| `AI_PROVIDER` | `openai`, `groq`, `anthropic`, `azure`, or `custom` |
| `AI_API_KEY` | API key for the chosen provider |
| `AI_MODEL` | Optional model ID override |
| `AI_BASE_URL` | Required only when `AI_PROVIDER=custom` |

### Optional: Fish Audio Voices (server-side only)
| Variable | Notes |
| --- | --- |
| `FISH_AUDIO_API_KEY` | Fish Audio API key |
| `FISH_AUDIO_MODEL` | Required model ID (never guessed) |
| `FISH_VOICE_ANANYA` | Voice ID for Ananya (`judge_female`) |
| `FISH_VOICE_ROHAN` | Voice ID for Rohan (`judge_male`) |
| `FISH_VOICE_NANDHINI` | Voice ID for Nandhini (`judge_prof`) |
| `FISH_VOICE_KARTHIK` | Voice ID for Karthik (`judge_karthik`) |
| `FISH_VOICE_MEERA` / `IMRAN` / `PRIYA` / `HARPREET` / `LAKSHMI` | Optional distinct voice IDs for the other 5 interviewers (`FISH_VOICE_<NAME>`) |
| `FISH_VOICE_NPC_WARM` / `FISH_VOICE_NPC_CRISP` | Optional female / male backup voice IDs for scenarios |
| `FISH_VOICE_<NPC_ID>` | Optional distinct voice ID for each of the 20 scenario characters (e.g. `FISH_VOICE_GUIDE_KARTHIK`) |

### Optional: Speech-to-Text (server-side only)
| Variable | Notes |
| --- | --- |
| `STT_PROVIDER` | `openai` or `deepgram` |
| `STT_API_KEY` | API key for the chosen provider |

> Never put secrets in `VITE_*` variables — anything starting with `VITE_` is bundled into the browser.

## 4. Deploy & Verify
1. Click **Deploy** in Vercel.
2. Open `https://<your-domain>/api/health` and confirm:
   - `dbReachable: true`
   - `coreSecretsOk: true`
   - `tursoSecretsOk: true`
3. Sign in to `/admin` using `ADMIN_PASSCODE`:
   - Check the **Service Status (Admin Only)** card on Overview.
   - Open **Scene Levels** to replace the two failed YouTube links (*Harry Potter* — 404, *Dead Poets Society* — 401), pick 50–120s segments, add real SRT/VTT lines or Tap-to-Time captions, preview as student, and publish.

## 5. Run Local Checks Before Pushing
```bash
npm run typecheck
npm run build
npm run check:deploy
npx tsx tests/scene-typing-and-interview.test.ts
npx tsx tests/phase23.test.ts
npx tsx tests/judge-rig.test.ts
npx tsx tests/question-banks.test.ts
npx tsx tests/final-upgrade.test.ts
npx tsx tests/interview-engine.test.ts
```
