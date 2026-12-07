import { useContext, useEffect, useRef } from "react";
import { ExternalLink, Search, Trash2, X } from "lucide-react";
import map from "lodash/map";
import RankChip from "../../../components/RankChip/RankChip";
import ProjectDetailContext from "../context";
import { RANK_STATUS, ROW_SOURCE } from "../../../utils/constants";
import { cn, displayUrl, formatDayShort, formatNumber, formatRank, formatWeekday, isSheetDateHeader, rankTrend, rankValue, sheetRankValue } from "../../../utils/helpers";
import type { RankCell, TrackedUrl } from "../../../types";

const LEGEND = [
    { label: "Improved", className: "bg-up-soft ring-up/20" },
    { label: "Dropped", className: "bg-down-soft ring-down/20" },
    { label: "Same", className: "bg-same-soft ring-same/20" },
];

const cellTitle = (cell: RankCell | undefined, maxResults: number) => {
    if (!cell) return "Not checked on this day";
    if (cell.status === RANK_STATUS.FAILED) return "Couldn’t be checked";
    if (cell.status === RANK_STATUS.NOT_FOUND) return `Not in the top ${maxResults}`;
    return `Position ${cell.rank} on Google`;
};

export default function RankTable() {
    const { detail, rows, filteredRows, dates, ranks, maxResults, tableSearch, setTableSearch, isRunning, setRowToDelete } = useContext(ProjectDetailContext);
    const importedHeaders: string[] = detail?.project.imported_headers || [];
    const scrollRef = useRef<HTMLDivElement>(null);
    // Like the download: the first scraped day is compared with the sheet's last column when that column is a date
    const lastImportedIndex = importedHeaders.length - 1;
    const compareWithSheet = lastImportedIndex >= 0 && isSheetDateHeader(importedHeaders[lastImportedIndex]);

    // Newest dates are on the right, like the sheet: start scrolled to them
    useEffect(() => {
        const el = scrollRef.current;
        if (el) el.scrollLeft = el.scrollWidth;
    }, [dates.length]);

    return (
        <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-card">
            <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <label className="relative flex h-10 items-center rounded-xl border border-line bg-canvas/60 transition-shadow focus-within:border-brand/40 focus-within:bg-white focus-within:ring-4 focus-within:ring-brand/10 sm:w-72">
                    <Search size={15} className="ml-3 shrink-0 text-subtle" />
                    <input
                        value={tableSearch}
                        onChange={(e) => setTableSearch(e.target.value)}
                        placeholder="Filter keywords or URLs"
                        className="h-full w-full bg-transparent px-2.5 text-sm outline-none placeholder:text-subtle"
                        aria-label="Filter keywords"
                    />
                    {tableSearch && (
                        <button type="button" onClick={() => setTableSearch("")} className="mr-1.5 grid size-7 shrink-0 cursor-pointer place-items-center rounded-lg text-subtle hover:bg-line/60" aria-label="Clear filter">
                            <X size={14} />
                        </button>
                    )}
                </label>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-muted">
                    {map(LEGEND, (item) => (
                        <span key={item.label} className="inline-flex items-center gap-1.5">
                            <span className={cn("size-3 rounded ring-1 ring-inset", item.className)} />
                            {item.label}
                        </span>
                    ))}
                    <span className="inline-flex items-center gap-1.5">
                        <span className="font-bold text-ink">{maxResults}+</span> not in top {maxResults}
                    </span>
                </div>
            </div>

            <div ref={scrollRef} className="scrollbar-thin overflow-x-auto">
                <table className="w-full border-separate border-spacing-0 text-sm">
                    <thead>
                        <tr className="text-left text-[11px] font-bold uppercase tracking-wider text-subtle">
                            <th className="sticky left-0 z-20 w-12 min-w-12 max-w-12 border-b border-line bg-canvas px-3 py-3 text-center sm:px-4">#</th>
                            <th className="sticky left-12 z-20 min-w-[190px] border-b border-r border-line bg-canvas px-3 py-3 shadow-[6px_0_12px_-10px_rgb(16_24_40/0.25)] sm:min-w-[300px] sm:px-4">
                                Keyword &amp; URL
                            </th>
                            <th className="whitespace-nowrap border-b border-line bg-canvas px-4 py-3 text-right">Volume</th>
                            {map(importedHeaders, (header, i) => (
                                <th key={`imp-${i}`} className="whitespace-nowrap border-b border-line bg-canvas px-3 py-3 text-center normal-case tracking-normal" title="Column from your uploaded sheet">
                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-subtle/80">Sheet</span>
                                    <div className="text-xs font-bold text-muted">{header}</div>
                                </th>
                            ))}
                            {map(dates, (date) => (
                                <th key={date} className="whitespace-nowrap border-b border-line bg-canvas px-2 py-3 text-center">
                                    <span className="text-[10px] font-semibold text-subtle">{formatWeekday(date)}</span>
                                    <div className="text-xs font-bold normal-case tracking-normal text-ink">{formatDayShort(date)}</div>
                                </th>
                            ))}
                            {dates.length === 0 && (
                                <th className="border-b border-line bg-canvas px-4 py-3 text-left normal-case tracking-normal">
                                    <span className="text-xs font-semibold text-subtle">Ranks appear here after the first scrape</span>
                                </th>
                            )}
                            <th className="w-12 border-b border-line bg-canvas" />
                        </tr>
                    </thead>
                    <tbody>
                        {map(filteredRows, (row: TrackedUrl, index: number) => {
                            let prev: number | null = compareWithSheet ? sheetRankValue(row.imported_values?.[lastImportedIndex]) : null;
                            return (
                                <tr key={row.id} className="group">
                                    <td className="sticky left-0 z-10 w-12 min-w-12 max-w-12 border-b border-line bg-white px-3 py-3 text-center text-xs font-semibold tabular-nums text-subtle transition-colors group-hover:bg-canvas sm:px-4">
                                        {rows.indexOf(row) + 1 || index + 1}
                                    </td>
                                    <td className="sticky left-12 z-10 max-w-[190px] border-b border-r border-line bg-white px-3 py-3 shadow-[6px_0_12px_-10px_rgb(16_24_40/0.25)] transition-colors group-hover:bg-canvas sm:max-w-[300px] sm:px-4">
                                        <div className="truncate font-semibold text-ink" title={row.keyword}>{row.keyword}</div>
                                        <a
                                            href={row.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="mt-0.5 flex items-center gap-1 truncate text-xs font-medium text-brand hover:underline"
                                            title={row.url}
                                        >
                                            <span className="truncate">{displayUrl(row.url)}</span>
                                            <ExternalLink size={11} className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                                        </a>
                                    </td>
                                    <td className="whitespace-nowrap border-b border-line px-4 py-3 text-right text-xs font-semibold tabular-nums text-muted transition-colors group-hover:bg-canvas">
                                        {formatNumber(row.search_volume)}
                                    </td>
                                    {map(importedHeaders, (_, i) => (
                                        <td key={`imp-${i}`} className="whitespace-nowrap border-b border-line px-3 py-3 text-center text-xs font-semibold tabular-nums text-muted transition-colors group-hover:bg-canvas">
                                            {row.imported_values?.[i] || "—"}
                                        </td>
                                    ))}
                                    {map(dates, (date) => {
                                        const cell = ranks[row.id]?.[date];
                                        const cur = rankValue(cell);
                                        const trend = rankTrend(prev, cur);
                                        prev = cur;
                                        return (
                                            <td key={date} className="border-b border-line px-2 py-2.5 text-center transition-colors group-hover:bg-canvas">
                                                <RankChip label={formatRank(cell, maxResults)} trend={trend} muted={cur === null} title={cellTitle(cell, maxResults)} />
                                            </td>
                                        );
                                    })}
                                    {dates.length === 0 && <td className="border-b border-line transition-colors group-hover:bg-canvas" />}
                                    <td className="border-b border-line px-2 text-center transition-colors group-hover:bg-canvas">
                                        {row.source === ROW_SOURCE.MANUAL && !isRunning && (
                                            <button
                                                type="button"
                                                onClick={() => setRowToDelete(row)}
                                                className="grid size-8 cursor-pointer place-items-center rounded-lg text-subtle opacity-100 transition-all hover:bg-down-soft hover:text-down sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                                                aria-label={`Remove ${row.keyword}`}
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                {filteredRows.length === 0 && (
                    <div className="px-6 py-14 text-center text-sm text-muted">
                        No keywords match “<span className="font-semibold text-ink">{tableSearch}</span>”.
                    </div>
                )}
            </div>
            <div className="border-t border-line px-5 py-3 text-xs font-medium text-subtle">
                {filteredRows.length === rows.length ? `${rows.length} ${rows.length === 1 ? "keyword" : "keywords"}` : `Showing ${filteredRows.length} of ${rows.length} keywords`}
                {dates.length > 0 && ` · ${dates.length} ${dates.length === 1 ? "day" : "days"} of history`}
            </div>
        </div>
    );
}
