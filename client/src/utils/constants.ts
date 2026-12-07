export const APP_NAME = "SerpTrail";

export const METHODS = {
    GET: "GET",
    POST: "POST",
    PUT: "PUT",
    DELETE: "DELETE",
    PATCH: "PATCH",
} as const;

export type HttpMethod = typeof METHODS[keyof typeof METHODS];

export const ROUTES = {
    LANDING: "/",
    PROJECTS: "/projects",
    PROJECT: (id: number | string) => `/projects/${id}`,
};

// Matches the backend statuses (api/internal/models)
export const RANK_STATUS = {
    FOUND: "found",
    NOT_FOUND: "not_found",
    FAILED: "failed",
} as const;

export const RUN_STATUS = {
    RUNNING: "running",
    COMPLETED: "completed",
    PARTIAL: "partial",
    FAILED: "failed",
} as const;

export const BLOCK_REASON = {
    IN_PROGRESS: "in_progress",
    ALREADY_SCRAPED: "already_scraped",
    NO_ROWS: "no_rows",
    NOT_CONFIGURED: "not_configured",
    DAILY_LIMIT: "daily_limit",
} as const;

export const ROW_SOURCE = {
    MANUAL: "manual",
    UPLOAD: "upload",
} as const;

export const TREND = {
    BETTER: "better",
    WORSE: "worse",
    SAME: "same",
} as const;

export const POLL_INTERVAL_MS = 3000;
export const SEARCH_DEBOUNCE_MS = 400;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const UPLOAD_ACCEPT = ".xlsx";
export const MAX_PROJECT_NAME_LENGTH = 80;
export const MAX_PROJECT_DESCRIPTION_LENGTH = 300;
export const MAX_KEYWORD_LENGTH = 200;
export const TOP_RANK_THRESHOLD = 10;
export const SEARCH_LOCATION_LABEL = "Google India · Desktop";
