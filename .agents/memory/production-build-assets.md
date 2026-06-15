---
name: Production build non-JS assets
description: Why the production build must copy prompt/view files into dist, and what breaks if it doesn't
---

# Production build must copy non-JS runtime assets into `dist/`

The server is bundled by esbuild into a single `dist/index.js`. esbuild bundles **JS only** — it does not include non-JS files that the code reads from disk at runtime.

This app reads two kinds of asset relative to `__dirname` (which resolves to `dist/` in production):
- `*.prompt.txt` files (loaded by the prompt loader) — power every AI/coaching feature.
- EJS views (`views/*.ejs`, set via `app.set('views', ...)`).

**Rule:** any new `.prompt.txt`, `.ejs`, or other on-disk runtime asset that the server reads relative to itself MUST be copied into `dist/` by the build script. If it isn't, dev works fine (tsx runs from `server/`) but production crashes with ENOENT — and because prompts power the AI path, the failure looks like "all coaching features broken in production" rather than a missing-file error.

**Why this bit us:** the build script originally copied prompt files only to `dist_gcf` (the Google Cloud Functions bundle), never to `dist` for the main autoscale server, and never copied the EJS views at all. First web publish would have broken exactly the AI features under test.

**How to verify:** run the production build and confirm `dist/*.prompt.txt`, `dist/views/`, `dist/index.js`, and `dist/public/index.html` all exist before publishing.
