# Ethical Data Source: site v1 (Cloudflare Worker)

## What's here
- src/index.ts: the whole site (pages, report form, consent, delete/undo, cron summaries)
- src/topics.json: the 1,172 approved topics (seeded into D1 on first request)
- src/legal.md, src/consent.md: Terms/Privacy and the consent/deletion doc, shown at /terms, /privacy, /consent
- public/: app.js (dyslexia-font toggle + consent scroll gating) and fonts (Atkinson Hyperlegible and OpenDyslexic, both SIL OFL 1.1; licences included)
- wrangler.toml: live config (route ethicaldatasource.com/*, real D1/KV/R2 IDs, cron every 6 hours, DELETE_GRACE_DAYS=14)
- wrangler.test.toml: same without the route, for local testing

## Deploy (run on Jordan's PC, needs Node 20+)
1. Open a terminal in this folder.
2. `npm install`
3. `npx wrangler login` (opens the browser; approve with the Cloudflare account that owns ethicaldatasource.com)
4. `npx wrangler deploy`
5. Open https://ethicaldatasource.com once: the first request creates any missing tables and loads the topics.
6. Counts appear after the first cron run (every 6 hours at :17). To trigger it immediately, use the Cloudflare dashboard: Workers > ethicaldatasource > Settings > Triggers.

## Local test
`npx wrangler dev -c wrangler.test.toml --local --test-scheduled`, then open http://localhost:8787 and run the cron at /__scheduled.
