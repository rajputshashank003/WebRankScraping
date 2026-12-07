# Implementation Plan: Google Rank Tracker MVP

Status: **APPROVED** (all proposals in section 2 accepted, product name SerpTrail). In progress.
Progress tracker: each phase has a checkbox. After a phase is done and verified, it is ticked here, so work can resume from the last ticked phase.

---

## 0. What we are building (one paragraph)

A small web app where a user creates a **project**, adds **keyword + URL rows** (typed in, or by uploading their existing Excel sheet), clicks **Scrape Now** once per day, and the backend asks Google (through the Serper.dev API) where each URL ranks for its keyword. Ranks are stored per day and shown in a table that looks like the team's current Google Sheet. The user can **download an Excel file** in the same layout (day name + date per column, green/red/yellow cells). If the project came from an uploaded sheet, the download is **their own file with new date columns appended**, nothing dropped. No login. A landing page explains the product and lists the future scope.

---

## 1. Decisions already confirmed by you

| Topic | Decision |
|---|---|
| SERP provider | Serper.dev, behind a Go interface so it can be swapped later |
| Scrape Now | Once per day per project (day boundary = IST midnight) |
| Visibility | No login; everyone sees all projects |
| Uploaded sheet | Keep the original file and append new date columns to it |
| Cell colors | Compare with previous date column: green = improved, red = dropped, yellow = same |
| Row fields | Keyword + URL required, Search Volume optional |
| Custom columns | Dropped for now |
| Auto daily scrape | Not in MVP; goes into landing page Future Scope |
| Location | India, desktop (`gl=in`, `hl=en`). Per-project location/device goes to Future Scope |
| Upload layout | Same as your sample. Header row is found by the names "Keywords" and "Urls" |
| Architecture | Follow CostOp conventions (folder structure, screen pattern, API layer, Go layout) |

## 2. Still open (please answer during review)

1. **Search depth (needs discussion, as you said).** Serper returns 10 results per credit by default. Your sheet goes up to 101 (not in top 100).
   - Top 100 can cost up to 10 credits per row if Serper now pages by 10 (Google removed `num=100` in 2025; I have not verified how Serper bills it today).
   - 50 rows/day × ~5 credits average = ~250 credits/day, so the 2,500 free credits would last ~10 days. At top 10 only (1 credit), they last ~50 days.
   - **Proposal:** depth is an env setting (`SERP_MAX_RESULTS`, default 100), we stop paging as soon as the URL is found, the same keyword is searched only once per day across all projects (cache), and "not found" is written as `max + 1` (101 for top 100, same as your sheet). Phase 0 runs 3–5 real calls to measure the actual credit cost before we lock the default. **I need a Serper API key from you for that.**
2. **Product name.** You asked for something professional. Proposals: **SerpTrail**, **RankHarbor**, **Rankwell**. It's one constant (`APP_NAME`) so it's cheap to change. I'll use **SerpTrail** unless you pick another. (I have not checked trademarks/domains.)
3. **Failed rows.** If Serper fails for a row (after 1 automatic retry), the cell shows "—". Should a **"Retry failed rows"** button be allowed on the same day (only re-runs the failed rows, doesn't count as a second scrape)? Proposal: yes.
4. **Uploading into a project that already has data.** Proposal: one sheet per project; upload allowed only before the first scrape. After that, create a new project. (Replacing a sheet after scraping would break the row ↔ rank mapping.)
5. **Deleting rows.** Proposal: manually added rows can be deleted; rows that came from the uploaded sheet cannot (they stay in the file anyway). Projects can be deleted (soft delete).
6. **Limits** (since anyone can use it without login): max 100 rows per project, max 5 MB `.xlsx` upload, global cap of 100 row-checks per day (env). OK?

---

## 3. Current state of this folder (what I read)

- `client/` — fresh Vite scaffold: React 19.3, TypeScript 6, Vite 8, ESLint. Only the demo `App.tsx`, `App.css`, `index.css`, demo assets. `index.html` title is "client".
- `api/` — empty.
- No git repo.

**Existing flows that could break:** none, it's a blank scaffold. The only "bugs" are scaffold leftovers (demo page, title "client", unused demo assets), which get replaced.

**Version note:** CostOp uses React 18 / Vite 6 / TS 5.7. I'll **keep your scaffold's newer versions** (React 19, Vite 8, TS 6) instead of downgrading; the patterns are identical. One difference I'll handle: React 19 types don't have a global `JSX` namespace, so I'll use `React.ReactElement` where CostOp uses `JSX.Element`.

## 4. Conventions taken from CostOp (applied everywhere)

Backend (Go, Gin, GORM, Postgres on Neon):
- `api/cmd/server/main.go` only wires things up; `internal/{config,database,models,controllers,routes,services,middleware,cache}`.
- All env vars read only in `config/config.go` via `getEnvOrDefault`.
- One file per model and per controller domain; all routes in `routes/routes.go` under `/api`, kebab-case paths, `// ── Section ──` comments, verb+path comment per route.
- Handlers: early returns, `gin.H{"error": "..."}` with lowercase `error` key, no raw DB errors to the client, correct status codes (201 create, 202 accepted, 409 conflict...).
- Models: `CreatedAt/UpdatedAt/DeletedAt (json:"-")`, soft delete, GORM tags for constraints, AutoMigrate, no N+1 (bulk fetch + map), transactions use `tx`.
- Services know nothing about HTTP. Rate limiting reuses CostOp's in-memory `RateLimit` middleware pattern (keyed by IP).
- Go file names `snake_case.go`, JSON fields `snake_case`.

Frontend (React, TS, Tailwind v4, React Router v7, framer-motion, lucide-react, react-hot-toast, lodash per-function imports, axios through one wrapper):
- Every screen = `<Screen>.tsx` (provider shell) + `use<Screen>.tsx` (all state/API) + `context.ts` + `components/` (read context, no prop drilling).
- Shared components in `components/<Name>/<Name>.tsx`, `function` declarations, default exports.
- All HTTP through `utils/api_request/utils.ts` `utils.request()`; one API file per domain, object literal with `snake_case` methods.
- Constants in `utils/constants.ts`, shared types in `types/index.ts`, routes only in `App.tsx`, lazy-loaded screens, one `<Toaster>`.
- Naming: CostOp uses camelCase for TS variables and snake_case for API fields/methods. I'll follow CostOp here since you asked for its conventions; for brand-new Go/JSON names, snake_case as you prefer.
- What we skip from CostOp because there's no login: JWT, `AuthContext`, `ProtectedRoute`, 401 redirect logic in the wrapper.

---

## 5. Data model (Postgres)

| Model | Key fields | Why |
|---|---|---|
| `Project` | id, name (1–80 chars), description, country (`in`), device (`desktop`), imported_headers (JSON text array) | Country/device stored now (fixed) so Future Scope "per-project location" needs no migration. Imported headers = extra columns from an uploaded sheet (e.g. "JanRanking", old dates), shown read-only in the table. |
| `ProjectSheet` | project_id (unique), file_name, file_data (bytea), header_row, keyword_col, url_col, volume_col, date_row | The original uploaded `.xlsx`, kept untouched; download appends to a copy of it. |
| `TrackedUrl` | id, project_id, position, keyword, url, normalized_url, search_volume (nullable), sheet_row (nullable), imported_values (JSON text array), source (`manual`/`upload`) | One row of the sheet. `sheet_row` maps it back to the uploaded file. |
| `ScrapeRun` | id, project_id, run_date (IST date), status (`running`/`completed`/`partial`/`failed`), total, done, failed, credits_used, started_at, finished_at | **Unique (project_id, run_date)** makes "once per day" safe even if two people click at the same moment. |
| `RankResult` | id, tracked_url_id, scrape_run_id, rank_date, rank (int), status (`found`/`not_found`/`failed`), matched_url, error | **Unique (tracked_url_id, rank_date)**. `not_found` stores `max+1` (e.g. 101). |
| `SerpCache` | query (normalized keyword), country, device, date, page, results (JSON) | Same keyword on the same day (your sample has "Chembur Mumbai" twice) costs credits only once. |

## 6. API (all under `/api`)

| Verb + path | Purpose |
|---|---|
| `GET /health` | Health check |
| `GET /projects` | List projects with row count, last scrape date, avg latest rank |
| `POST /projects` | Create project (rate limited per IP) |
| `GET /projects/:id` | Project + rows + date columns + ranks + latest run (one call, bulk queries) |
| `DELETE /projects/:id` | Soft delete |
| `POST /projects/:id/urls` | Add one or many rows (keyword, url, optional volume) |
| `DELETE /projects/:id/urls/:url_id` | Delete a manual row |
| `POST /projects/:id/upload` | Upload `.xlsx` (multipart, 5 MB cap on this route only) |
| `POST /projects/:id/scrape` | Start today's run → `202` with run, or `409` "Already scraped today" |
| `POST /projects/:id/scrape/retry-failed` | Only if open question 3 = yes |
| `GET /projects/:id/scrape-runs/latest` | Progress polling (done/total/status) |
| `GET /projects/:id/export` | Download `.xlsx` |

---

## 7. Phases

### Phase 0 — Verify Serper + set up accounts  ◐ (DB done; waiting for Serper key — code was built and tested against a local mock Serper meanwhile)
1. Neon connection string: **done**, saved as `POSTGRES_DSN` in `api/.env` (git-ignored by the root `.gitignore`). Still needed from you: Serper API key.
2. Run 3–5 real Serper calls (`gl=in`, `hl=en`, page 1 and page 2, and a `num=100` call) and record credits charged and result counts.
3. Decide `SERP_MAX_RESULTS` default with you based on real numbers (open question 1).
**Why first:** depth and paging logic depend on how Serper bills today; building before checking risks a rewrite.

### Phase 1 — Backend foundation  ✅
1. `go mod init <app>`; add gin, gorm, postgres driver, godotenv, gin-contrib/cors, excelize.
2. `config/config.go`: `PORT`, `POSTGRES_DSN`, `SERPER_API_KEY`, `SERP_MAX_RESULTS`, `SERP_COUNTRY`, `SERP_LANGUAGE`, `CORS_ORIGINS`, `MAX_ROWS_PER_PROJECT`, `DAILY_ROW_CHECK_LIMIT`, `SCRAPE_CONCURRENCY`. Warn (not crash) if the Serper key is missing; scrape returns a clear 503.
3. `database/postgres.go`: connect, pool, AutoMigrate all models.
4. `main.go`: body-size cap (1 MB default, upload route raised to 5 MB), CORS with **`Content-Disposition` exposed** (otherwise the browser can't read the download file name), routes, start the run-recovery service (Phase 4).
5. `routes.go` skeleton + `/api/health`; rate limit middleware.
6. `Dockerfile` (multi-stage Alpine, includes `tzdata` for IST), `.env.example`, `.air.toml`.
7. DB connection uses the Neon **pooler** URL, so keep CostOp's `PrepareStmt: false` (prepared statements break through the pooler). Verify the Go Postgres driver accepts `channel_binding=require`; if it doesn't, drop only that parameter and keep `sslmode=require`.
**Check:** `go build`, `go vet`, server starts, `/api/health` returns ok against the Neon DB.

### Phase 2 — Projects and rows API  ✅
1. Models `Project`, `TrackedUrl`.
2. Controllers `project.go`, `tracked_url.go`: list/create/get/delete project; add/delete rows.
3. Validation: trim (keywords in your sheet contain line breaks, e.g. "Dwarka Mor Del…"), required keyword/url, add `https://` if missing, reject non-http URLs, keyword ≤ 200 chars, volume ≥ 0, max rows per project, duplicate keyword+URL in the same project → `409`.
4. `services/url_match.go`: normalize URLs (lowercase host, drop `www.`, scheme, trailing slash, fragment, tracking params like `utm_*`).
5. `GET /projects/:id` assembles rows + ranks with bulk queries (no N+1).
**Check:** unit tests for validation and normalization; manual curl of every route incl. 400/404/409 cases.

### Phase 3 — Excel import  ✅
1. Model `ProjectSheet`; `services/sheet_import.go`.
2. Read the first sheet; find the header row in the first 10 rows by "Keywords" and "Urls" (case/space-insensitive); "Search Volume" and "SN" optional.
3. URL cells may be hyperlinks (your sheet shows shortened link text), so read the hyperlink target first, the cell text second.
4. Columns after the known ones (JanRanking, earlier dates) are saved as `imported_headers` / `imported_values` and shown read-only.
5. Skip empty rows; collect skipped rows (missing keyword/URL, bad URL) and return a summary: "48 rows imported, 2 skipped (rows 23, 31: missing URL)".
6. Reject: not `.xlsx`, > 5 MB, no header row found, 0 valid rows, more rows than the limit, project already has a sheet or already scraped (open question 4).
**Check:** tests with your sample layout (I'll recreate it from the screenshot as a fixture), plus broken files.

### Phase 4 — Scraper  ✅
1. `services/serp/` — `Provider` interface + `serper.go` client (timeout 15 s, 1 retry with backoff on 5xx/timeout, no retry on 4xx; key only from config, never logged).
2. Ranking: fetch page by page up to `SERP_MAX_RESULTS`, stop as soon as the URL matches. Rank = position among organic results. URL with only a domain (no path) matches any page of that domain; URL with a path matches that exact page.
3. `SerpCache`: same keyword + country + device + date → reuse the stored page.
4. `POST /scrape`: create `ScrapeRun` (unique per project per IST day → 409 on second click), check the global daily limit, return `202` immediately, run in a goroutine with `SCRAPE_CONCURRENCY` workers (default 3), update `done/failed` as rows finish, final status `completed` / `partial` / `failed`. Panics recovered (CostOp cron pattern).
5. **Restart safety:** Render's free tier sleeps or restarts; on boot, any run still `running` is resumed (only rows without a result for that date are processed).
6. Concurrency edge: rows added or a sheet uploaded while a run is in progress are blocked (`409 "Scrape in progress"`) so `total` stays correct.
**Check:** tests with a fake provider (found on page 1, page 3, not found, error, timeout), double-click race test, restart-resume test.

### Phase 5 — Excel export  ✅
1. `services/sheet_export.go`.
2. **Manual project:** generate a sheet like yours: row 1 day names ("Thursday") over date columns, row 2 headers (SN, Keywords, Urls, Search Volume, imported columns, then dates `2/5/2026`), navy header with white bold text, URL as clickable link, frozen panes at the first date column, sensible widths, rank cells colored by the previous-day rule (first column: no color), failed = empty.
3. **Uploaded project:** open a copy of the stored original, find the last used column in the header row, append one column per scraped date not already present (if today's date column already exists in their file, fill it instead of duplicating), copy the header style of their last date column, write ranks to each row's `sheet_row`, color by comparing with the previous column's value. Manually added rows go below their last row, copying that row's style. The stored original is never modified, so every download is rebuilt the same way.
4. File name: `<project-name>-ranks-<YYYY-MM-DD>.xlsx`.
**Check:** round-trip tests: export → re-open with excelize → assert values, colors, untouched original cells.

### Phase 6 — Frontend foundation  ✅
1. Remove scaffold demo (`App.css`, demo assets, demo markup), set the title and favicon.
2. Install react-router-dom, axios, tailwindcss + @tailwindcss/vite, framer-motion, lucide-react, react-hot-toast, lodash (+ types).
3. `vite.config.ts`: Tailwind plugin, `@` alias, keep your devtools setting; `vercel.json` SPA rewrite; `.env.example` with `VITE_API_URL`.
4. `utils/api_request/utils.ts` (CostOp wrapper minus auth; supports `responseType: "blob"` and `FormData`), `projects.ts` API file, `constants.ts` (`METHODS`, `APP_NAME`, limits, polling interval, rank color thresholds), `helpers.tsx` (date/IST format, rank color, file download), `types/index.ts`.
5. `index.css`: Tailwind v4 `@theme` tokens (colors, radius, shadows, font), reduced-motion support.
6. Shared components: `AppHeader`, `Button`, `Modal` (framer-motion + AnimatePresence), `EmptyState`, `Skeleton/Shimmer`, `ConfirmModal`, `RankBadge`.
7. `App.tsx` routes (lazy): `/` Landing, `/projects`, `/projects/:id`, `*` NotFound; one `<Toaster>`.
**Check:** `npm run build` and `npm run lint` pass.

### Phase 7 — Landing page  ✅
Sections: header; hero ("Know where you rank on Google, every day" + CTA to projects) with an animated product preview of the rank table; how it works (create project → add or upload → scrape → download); features; **Future Scope** section; footer.
Future Scope items:
- Scheduled automatic scraping (e.g. every day 10 AM) with results sent to **Slack, Microsoft Teams, WhatsApp, email**
- Rank-drop alerts ("dropped 10+ places", "left top 10")
- Choose country, city, language and mobile/desktop per project
- Historical trend charts and weekly/monthly reports (PDF, white-label for clients)
- Competitor tracking (who ranks above you)
- SERP features: featured snippet, local pack/map, People Also Ask
- Google Search Console integration (clicks, impressions, avg position)
- Live Google Sheets sync instead of file download
- Keyword suggestions and search-volume lookup
- Team accounts, login and roles
- Bing and other search engines
- AI summary: why ranks moved this week

### Phase 8 — Projects screen  ✅
Grid of project cards (name, rows, last scraped, avg rank, mini trend), search box (400 ms debounce, synced to URL like CostOp), "New project" modal (name, optional description), delete with confirm, skeleton while loading, friendly empty state.

### Phase 9 — Project detail screen  ✅
1. Header: name, row count, last scraped. Actions: **Add URLs**, **Upload sheet**, **Scrape Now**, **Download Excel**.
2. Stats row: avg rank, in top 10, improved, dropped (vs previous day).
3. Rank table like your sheet: sticky SN/Keyword/URL columns, horizontal scroll for dates, auto-scrolls to the latest date, colored cells, "101" shown as "100+".
4. Add URLs modal: repeatable keyword/URL/volume rows, plus "paste many" (one `keyword, url, volume` per line) with inline validation.
5. Upload: drag & drop, shows the import summary (imported / skipped with reasons).
6. Scrape Now: confirm → progress bar polling every 3 s → toast when done; disabled with the reason ("Already scraped today, available after 12:00 AM IST", "Add at least one URL", "Scrape in progress"); polling stops on unmount or when the tab is hidden.
7. Download: blob download with the server's file name.
8. Responsive: on phones the action bar collapses into a menu, stats become 2×2, table keeps the sticky keyword column with swipeable dates.

### Phase 10 — QA pass  ✅
- Go: `go test ./...`, `go vet`. Client: `npm run build`, `npm run lint`.
- Run both locally and click through every journey in the browser at desktop, tablet and phone widths.
- Edge-case checklist: empty project scrape, double click on Scrape Now (two tabs), server restart mid-run, Serper key missing / out of credits (clear message, run marked failed), daily limit reached, upload of `.xls`/`.csv`/corrupt/huge file, sheet with no header, duplicate rows, URLs with/without `www`/slash/`utm`, keyword with line breaks, today's date already in the uploaded file, download before any scrape (just the rows), project deleted while open, IST midnight boundary, slow network/loading states.

### Phase 11 — CI/CD, deploy config + docs  ✅
Copied from CostOp's `.github/workflows/`, adapted (no `health_api`, no staging branch unless you want one):
1. `.github/workflows/ci.yml` — on push/PR to `main`: `go vet` + `go test ./...` in `api/`; `npm ci` + `npm run lint` + `npm run build` in `client/`. **Node 22** instead of CostOp's 20, because Vite 8 needs a newer Node.
2. `.github/workflows/deploy.prod.yml` — on push to `main`, only when `api/**` changed (`dorny/paths-filter`): Docker login → build `api/Dockerfile` → push `<DOCKERHUB_USERNAME>/<app>-api:latest` and `:<git sha>` → `curl` the Render deploy hook. Deploy waits for the CI tests to pass first (CostOp deploys even if tests fail; this is the one improvement).
3. GitHub repo secrets you'll add: `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`, `RENDER_API_DEPLOY_HOOK`. On Render: a Docker-image web service pointing at that image, with env vars `POSTGRES_DSN`, `SERPER_API_KEY`, `CORS_ORIGINS`, etc. set in the Render dashboard (never in the repo).
4. Client: Vercel builds `client/` from GitHub on its own (same as CostOp), with `VITE_API_URL` set in Vercel.
5. `README.md` with setup + env var list; `agent.md` for this repo (CostOp rules adapted).
Note: this folder isn't a git repo yet. I'll `git init` locally when we reach this phase; creating the GitHub repo and pushing is your call.
- `agent.md` for this repo (CostOp rules adapted: no auth, scraper/export services) so future changes follow the same rules.

---

## 8. Risks to know before approving

- **Credits:** at top-100 depth, the free 2,500 Serper credits may last only ~10 days at 50 rows/day. Phase 0 measures this.
- **Render free tier** sleeps after ~15 min idle; the first request after sleep is slow (~30–60 s). Runs survive restarts via resume (Phase 4.5).
- **Ranks differ** slightly from what an employee sees in their own browser (personalization, location). The API result is the neutral India-desktop view, which is more consistent day to day.
- **DB password was shared in chat.** It's only stored in the git-ignored `api/.env`, but consider resetting the Neon password before going live and putting the new one in Render.
- **No login** means anyone with the link can create projects and spend credits; the per-IP rate limits and daily cap reduce the risk until login is added.
