// Shapes returned by the Go API (api/internal/models and controllers)

export type RankStatus = "found" | "not_found" | "failed";
export type RunStatus = "running" | "completed" | "partial" | "failed";
export type Trend = "better" | "worse" | "same" | "";

export interface Project {
    id: number;
    name: string;
    description: string;
    country: string;
    device: string;
    imported_headers: string[];
    created_at: string;
    updated_at: string;
    row_count: number;
    has_sheet: boolean;
    last_scraped_on: string;
    avg_rank: number | null;
    recent_avg_ranks: number[];
}

export interface TrackedUrl {
    id: number;
    project_id: number;
    position: number;
    keyword: string;
    url: string;
    search_volume: number | null;
    imported_values: string[];
    source: "manual" | "upload";
    created_at: string;
}

export interface RankCell {
    rank: number;
    status: RankStatus;
}

export interface ScrapeRun {
    id: number;
    project_id: number;
    run_date: string;
    status: RunStatus;
    total: number;
    done: number;
    failed: number;
    credits_used: number;
    error: string;
    started_at: string;
    finished_at: string | null;
}

export interface ScrapeState {
    today: string;
    latest_run: ScrapeRun | null;
    can_scrape: boolean;
    block_reason: string;
    can_retry_failed: boolean;
    daily_remaining: number;
}

export interface ProjectSheetInfo {
    id: number;
    file_name: string;
    created_at: string;
}

export interface ProjectDetail {
    project: Project;
    rows: TrackedUrl[];
    dates: string[];
    ranks: Record<string, Record<string, RankCell>>;
    sheet: ProjectSheetInfo | null;
    scrape: ScrapeState;
    max_results: number;
    max_rows: number;
}

export interface NewRowInput {
    keyword: string;
    url: string;
    search_volume: number | null;
}

export interface SkippedRow {
    row: number;
    reason: string;
}

export interface UploadResult {
    imported: number;
    skipped: SkippedRow[];
    file_name: string;
}
