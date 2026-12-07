import { BLOCK_REASON, RANK_STATUS, TREND } from "./constants";
import type { RankCell, Trend } from "../types";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-02-05" → Date at local midnight (the API sends plain dates, no time zone)
export const parseDay = (day: string): Date => {
    const [y, m, d] = day.split("-").map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
};

export const formatDayShort = (day: string) => {
    const date = parseDay(day);
    return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
};

export const formatWeekday = (day: string) => WEEKDAYS[parseDay(day).getDay()];

export const formatDayLong = (day: string) => {
    const date = parseDay(day);
    return `${WEEKDAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
};

// Whole days between two "YYYY-MM-DD" dates (b - a)
const daysBetween = (a: string, b: string) => Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86_400_000);

export const formatLastScraped = (day: string, today: string) => {
    if (!day) return "Never scraped";
    const diff = daysBetween(day, today);
    if (diff <= 0) return "Scraped today";
    if (diff === 1) return "Scraped yesterday";
    if (diff < 30) return `Scraped ${diff} days ago`;
    return `Scraped ${formatDayShort(day)}`;
};

// Today in India, used only for display when the server's "today" isn't at hand
export const todayInIndia = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

export const formatNumber = (n: number | null | undefined) =>
    n === null || n === undefined ? "—" : new Intl.NumberFormat("en-US").format(n);

export const formatAvgRank = (n: number | null | undefined) =>
    n === null || n === undefined ? "—" : n.toFixed(1).replace(/\.0$/, "");

// "101" means "not in the top 100", shown as "100+"
export const formatRank = (cell: RankCell | undefined, maxResults: number) => {
    if (!cell || cell.status === RANK_STATUS.FAILED) return "—";
    if (cell.status === RANK_STATUS.NOT_FOUND || cell.rank > maxResults) return `${maxResults}+`;
    return String(cell.rank);
};

export const rankValue = (cell: RankCell | undefined): number | null =>
    !cell || cell.status === RANK_STATUS.FAILED ? null : cell.rank;

// Same rule as the exported sheet: lower is better, compared with the previous date column
export const rankTrend = (prev: number | null, cur: number | null): Trend => {
    if (prev === null || cur === null) return "";
    if (cur < prev) return TREND.BETTER;
    if (cur > prev) return TREND.WORSE;
    return TREND.SAME;
};

// A sheet header that names a day ("2/6/2026", "02/06/2026", "2026-02-06"), same formats the export recognises
export const isSheetDateHeader = (header: string) => /^(\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2})$/.test(header.trim());

// A rank typed in an uploaded sheet cell, or null when the cell isn't a plain positive number
export const sheetRankValue = (value: string | undefined): number | null => {
    const n = Number((value || "").trim());
    return value && Number.isInteger(n) && n > 0 ? n : null;
};

export const scrapeBlockMessage = (reason: string) => {
    switch (reason) {
        case BLOCK_REASON.IN_PROGRESS:
            return "A scrape is running right now.";
        case BLOCK_REASON.ALREADY_SCRAPED:
            return "Already scraped today. Available again after midnight (IST).";
        case BLOCK_REASON.NO_ROWS:
            return "Add at least one keyword and URL first.";
        case BLOCK_REASON.NOT_CONFIGURED:
            return "Scraping isn’t configured on the server yet.";
        case BLOCK_REASON.DAILY_LIMIT:
            return "Today’s scraping limit is reached. Try again tomorrow.";
        default:
            return "";
    }
};

export const displayUrl = (url: string) => url.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");

// Parses `attachment; filename="x.xlsx"`
export const fileNameFromDisposition = (header: string | undefined, fallback: string) => {
    const match = header?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
    return match ? decodeURIComponent(match[1]) : fallback;
};

export const downloadBlob = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const formatBytes = (bytes: number) =>
    bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

// Parses pasted lines: "keyword, url, volume". Rows copied from Excel/Sheets are tab separated,
// which keeps "823,000" intact; otherwise commas outside quotes separate the fields.
export const parsePastedRows = (text: string) =>
    text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line, index) => {
            const separator = line.includes("\t") ? /\t/ : /,(?=(?:[^"]*"[^"]*")*[^"]*$)/;
            const parts = line.split(separator).map((p) => p.trim().replace(/^"|"$/g, ""));
            const [keyword = "", url = "", volume = ""] = parts;
            const volumeNumber = Number(volume.replace(/,/g, ""));
            return {
                line: index + 1,
                keyword,
                url,
                search_volume: volume && Number.isFinite(volumeNumber) && volumeNumber >= 0 ? Math.round(volumeNumber) : null,
            };
        });

// Light client-side URL check; the server does the real validation
export const looksLikeUrl = (value: string) => /^(https?:\/\/)?[^\s/]+\.[^\s]+$/i.test(value.trim());

export const cn = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(" ");

// Message and status of a failed API call (see ApiError in api_request/utils.ts)
export const errorMessage = (error: unknown, fallback: string) =>
    (error as { user_message?: string } | null)?.user_message || fallback;

export const errorStatus = (error: unknown) => (error as { status?: number } | null)?.status;
