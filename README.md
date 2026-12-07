# SerpTrail

Daily Google rank tracking for SEO teams. Add keywords and URLs (or upload the Excel sheet you already use), click **Scrape now** once a day, and download the sheet back with a new, color-coded date column.

- **Search:** Google India, desktop, top 100 (via [Serper.dev](https://serper.dev))
- **Colors:** green = improved, red = dropped, yellow = same, compared with the previous date column
- **No login** in the MVP: everyone with the link sees every project

| Folder | Stack | Hosted on |
| --- | --- | --- |
| `api/` | Go 1.26, Gin, GORM, PostgreSQL, excelize | Render (Docker image from Docker Hub) |
| `client/` | React 19, TypeScript, Vite, Tailwind v4, framer-motion | Vercel |
| database | PostgreSQL | Neon |

Coding rules for humans and AI agents: [agent.md](agent.md). Build plan and phase status: [PLAN.md](PLAN.md).

---

## Run locally

**API** (needs Go 1.26+):

```bash
cd api
cp .env.example .env   # then set POSTGRES_DSN and SERPER_API_KEY
go run ./cmd/server    # or `air` for live reload
```

**Client** (needs Node 20.19+ / 22):

```bash
cd client
cp .env.example .env.local   # VITE_API_URL=http://localhost:8081/api
npm install
npm run dev                  # http://localhost:5173
```

Tables are created automatically on startup (GORM AutoMigrate).

## Environment variables (API)

All are read in `api/internal/config/config.go` only.

| Variable | Default | Notes |
| --- | --- | --- |
| `POSTGRES_DSN` | local Postgres | Neon: use the **pooled** URL with `sslmode=require` |
| `PORT` | `8081` | Render sets this automatically |
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated, e.g. the Vercel domain |
| `SERPER_API_KEY` | empty | Scrape now is disabled (503) until set. Never commit it |
| `SERP_MAX_RESULTS` | `100` | 10–100. Not found is stored as this + 1 and shown as `100+` |
| `SERP_COUNTRY` / `SERP_LANGUAGE` | `in` / `en` | |
| `MAX_ROWS_PER_PROJECT` | `100` | |
| `DAILY_ROW_CHECK_LIMIT` | `100` | Rows checked per day across all projects (protects Serper credits) |
| `SCRAPE_CONCURRENCY` | `3` | Parallel searches per run |
| `APP_TIMEZONE` | `Asia/Kolkata` | Decides "today" for the once-a-day rule |
| `CLIENT_IP_HEADER` | empty | e.g. `CF-Connecting-IP` behind a CDN; empty = `X-Forwarded-For` |

Client: `VITE_API_URL` (e.g. `https://<render-service>.onrender.com/api`).

## Tests

```bash
cd api && go vet ./... && go test ./...
cd client && npm run lint && npm run build
```

## CI/CD

Both workflows live in `.github/workflows/` and mirror CostOp.

- **`ci.yml`**: on every push and PR to `main`, runs Go vet and tests, then client lint and build.
- **`deploy.prod.yml`**: on push to `main`, when anything in `api/` changed:
  1. Runs the Go tests (the deploy stops if they fail).
  2. Builds `api/Dockerfile` and pushes `<DOCKERHUB_USERNAME>/serptrail-api:latest` and `:<sha>`.
  3. Calls the Render deploy hook.
- **The client** deploys through Vercel's GitHub integration: root directory `client/`, env `VITE_API_URL`.

### One-time setup

1. **GitHub → Settings → Secrets → Actions:** add `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN` (a Docker Hub access token) and `RENDER_API_DEPLOY_HOOK`.
2. **Render:**
   1. Create a *Web Service* from the existing image `docker.io/<DOCKERHUB_USERNAME>/serptrail-api:latest`.
   2. Pick the **Ohio (us-east)** region, which is closest to Neon `us-east-2` (every query crosses this link).
   3. Set the API env vars above.
   4. Copy its *Deploy Hook* URL into the `RENDER_API_DEPLOY_HOOK` secret.
3. **Vercel:** import the repo with root `client/`, set `VITE_API_URL`, then add the Vercel domain to the API's `CORS_ORIGINS`.

## Limits worth knowing

- One scrape per project per IST day. *Retry failed rows* re-checks only rows that failed and isn't a new scrape.
- Uploads: `.xlsx` only, 5 MB, one sheet per project, and only before the first scrape. The original file is kept and new date columns are appended to it on download.
- Only manually added rows can be deleted. Deleting a project is a soft delete.
- The same keyword is searched once per day, even if it's in several rows or projects (`serp_caches`).
