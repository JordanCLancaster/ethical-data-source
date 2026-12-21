# Ethical Data Source: site v1 (Cloudflare Worker)

## What's here
- src/index.ts: the whole site (pages, report form, consent, delete/undo, cron summaries)
- src/topics.json: the 1,172 approved topics (seeded into D1 on first request)
- src/legal.md, src/consent.md: Terms/Privacy and the consent/deletion doc, shown at /terms, /privacy, /consent
- public/: app.js (dyslexia-font toggle + consent scroll gating) and fonts (Atkinson Hyperlegible and OpenDyslexic, both SIL OFL 1.1; licences included)
- wrangler.toml: live config (route ethicaldatasource.com/*, real D1/KV/R2 IDs, cron every 6 hours, DELETE_GRACE_DAYS=14)
- dev/wrangler.json: tracked loopback-only configuration with synthetic D1, KV and R2 bindings. It never uses live configuration.

## Deploy (run on Jordan's PC, needs Node 22+)
1. Open a terminal in this folder.
2. `npm ci`
3. `npx wrangler login` (opens the browser; approve with the Cloudflare account that owns ethicaldatasource.com)
4. `npm run deploy` (uses only the live `wrangler.toml`)
5. Open https://ethicaldatasource.com once: the first request creates any missing tables and loads the topics.
6. Counts appear after the first cron run (every 6 hours at :17). To trigger it immediately, use the Cloudflare dashboard: Workers > ethicaldatasource > Settings > Triggers.

## Local development and tests
1. Use Node 22 or later and run `npm ci`.
2. Run `npm run dev` and open `http://127.0.0.1:8787`. The local launcher does not accept overrides. Wrangler starts in local mode on loopback and stores its simulated data in `dev/.wrangler/state`.
3. Use fictional reports only. A manual cron run is available at `http://127.0.0.1:8787/__scheduled`. Ed's local fallback works without Workers AI; email delivery, Stripe checkout, Turnstile, the Access admin, and the private Worker are deliberately not connected.
4. Run `npm test` to check the report flow and the local configuration.

Do not copy the live config, deployment credentials, or real records into `dev/`, or deploy `dev/wrangler.json`. The local Worker has no public route or preview URL. Its D1 and KV IDs are local-only placeholders, and all bindings are explicitly non-remote. The former ignored `wrangler.test.toml` is not used; copying the live config and removing its routes does not isolate its data bindings. This setup does not alter any already-deployed Worker.
