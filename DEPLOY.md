# Deploying to Vercel

The deployable site is the `outputs/` folder (about 70 MB, pure static files — no server or build step needed at deploy time).
`vercel.json` tells Vercel to serve `outputs/` as the site root, so `index.html`, `console-ui.js`, `art/`, `themes/` and `sounds/` all resolve at `/`.

## Option A — Vercel CLI (fastest)

Run from the repository root (the folder containing `vercel.json`):

```powershell
npx vercel login      # first time only
npx vercel --prod     # accept the defaults; deploys outputs/
```

Every later deploy is just `npx vercel --prod`.

## Option B — Vercel dashboard / Git

1. Push this folder (`yo`) to a Git repo, or install the Vercel GitHub app on it.
2. In Vercel: **Add New → Project → import the repo**.
3. Framework preset: **Other**. Build command: leave empty. Output directory: **`outputs`** (already set in `vercel.json`).
4. Click **Deploy**. No environment variables are needed — the offer API values live in `work/react/components.jsx` and are bundled into `outputs/console-ui.js`.

## Option C — drag and drop (no config used)

Run `npx vercel --prod outputs` from the project root, or drag the `outputs` folder onto Vercel's New Project page.

## After changing source

Rebuild before deploying:

```powershell
node work/react/build.cjs
python work/pack.py
npx vercel --prod
```

`work/` and the handoff/zip files are listed in `.vercelignore`, so they are not uploaded to the public site.
