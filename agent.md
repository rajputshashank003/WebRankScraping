# SerpTrail — Agent Coding Rules

Read this whole file before changing code. The conventions follow the CostOp project. When a rule here and the existing code disagree, match the code around you and flag it.

## Project overview

- **Backend:** `api/` — Go 1.26, Gin, GORM (pgx), PostgreSQL (Neon), excelize. Module name `serptrail`.
- **Frontend:** `client/` — React 19, TypeScript, Vite, Tailwind CSS v4, framer-motion, lucide-react.
- **Product:**
  - Projects hold keyword + URL rows, entered by hand or imported from an uploaded `.xlsx`.
  - A scrape run checks each row's Google position (India, desktop, top `SERP_MAX_RESULTS`) through Serper.dev. Runs are limited to one per project per IST day.
  - Export returns the uploaded file with date columns appended, or generates a sheet in the same layout.

## Repository structure

```
api/
├── cmd/server/main.go          # Wiring only: config → DB → resume runs → CORS → routes
└── internal/
    ├── config/config.go        # The ONLY place env vars are read
    ├── database/postgres.go    # DB singleton + AutoMigrate
    ├── models/                 # One file per GORM model
    ├── controllers/            # One file per domain; func X(c *gin.Context)
    ├── routes/routes.go        # All routes, grouped with // ── Section ── comments
    ├── middleware/             # Rate limit, body limit
    └── services/               # Business logic (scraper, ranker, sheet import/export, url matching)
        └── serp/               # SERP provider interface + Serper client
client/src/
├── App.tsx                     # Routes (lazy screens) + the single <Toaster />
├── main.tsx                    # Providers only
├── screens/<Screen>/           # <Screen>.tsx, use<Screen>.tsx, context.ts, components/
├── components/<Name>/<Name>.tsx  # Shared UI, default-export function components
├── utils/api_request/          # utils.ts (the only axios caller) + one file per domain
├── utils/constants.ts          # Named constants, no magic strings
├── utils/helpers.tsx           # Pure helpers
└── types/index.ts              # Shared types
```

## Backend rules

1. **Env vars** are read only in `config.go`, via `getEnvOrDefault` / `getIntOrDefault`. Everything else uses `config.X`.
2. **Errors** are returned as `c.JSON(status, gin.H{"error": "Human readable message"})`. Messages start with a capital letter and leak no internals.
3. **Controllers:**
   - They parse and validate input, then call services. Heavy logic belongs in `services/`.
   - Use `parseUintParam` / `loadProject` from `controllers/helpers.go`.
4. **No N+1 queries.** Load related data in bulk with `IN ?` (see `EnrichProjects`).
5. **Transactions:**
   - Multi-step writes use `database.DB.Transaction(func(tx *gorm.DB) error {...})` and only `tx` inside.
   - The daily limit check runs under `pg_advisory_xact_lock`.
6. **Soft deletes everywhere.** Never hard-delete user data.
7. **Uniqueness lives in the database:**
   - One run per project per day: `idx_run_project_date`.
   - One rank per row per day: `idx_rank_row_date`, written with `ON CONFLICT` upserts.
8. **Dates:**
   - "Today" comes from `services.Today()` (IST, `config.AppLocation`).
   - Rank and run dates are `YYYY-MM-DD` strings.
9. **Rank encoding:** a found row stores its position; not found stores `SERP_MAX_RESULTS + 1`; a failed check stores no rank and status `failed`.
10. **Search via `serp.Provider` only.**
    - Scrapes go through `newProvider` (a variable, so tests can swap it).
    - `ErrAuth` stops a run; `ErrTemporary` is retried once.
11. **Never log** `SERPER_API_KEY` or `POSTGRES_DSN`.
12. **Tests:** `go test ./...` must pass. Add table tests next to the service you change (`*_test.go`).

## Frontend rules

1. **Screen pattern:**
   - `<Screen>.tsx` wraps `use<Screen>()` in `<Context.Provider>`.
   - Child components read state with `useContext`.
   - Contexts are typed: `createContext<ReturnType<typeof useX>>(null!)`.
2. **HTTP only through `utils/api_request`:**
   - Methods are snake_case (`projectsApi.start_scrape`).
   - Failures throw `ApiError`; read them with `errorMessage()` / `errorStatus()`.
3. **No setState synchronously inside effects** (react-hooks v7). Derive state, or set it inside promise callbacks.
4. **Styling:**
   - Tailwind with the tokens in `index.css` (`bg-ink`, `text-muted`, `bg-up-soft`…), not raw hex in JSX.
   - Join conditional classes with `cn()`.
5. **Libraries:** import lodash per function (`import map from "lodash/map"`), use icons from `lucide-react`, animate with framer-motion, and keep exactly one `<Toaster />` (in `App.tsx`).
6. **Trend colors** must match the export: lower rank is better, compared with the previous date column, including the uploaded sheet's last column when its header is a date.
7. **Responsive:**
   - Check every screen at 375px and desktop.
   - Modals become bottom sheets on mobile.
   - The rank table keeps `#` and Keyword sticky.

## Naming

- Match whichever of camelCase or snake_case the file already uses.
- New API JSON fields, API client methods and DB columns use snake_case.
- Go follows Go conventions (exported PascalCase).

## Before you finish a change

```bash
cd api && go vet ./... && go test ./...
cd client && npm run lint && npm run build
```

Keep changes minimal, don't alter unrelated flows, and never commit `.env` files or secrets.
