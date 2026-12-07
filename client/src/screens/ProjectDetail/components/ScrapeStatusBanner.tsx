import { useContext } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, Radar, RotateCw } from "lucide-react";
import Spinner from "../../../components/Spinner/Spinner";
import ProjectDetailContext from "../context";
import { BLOCK_REASON, RUN_STATUS } from "../../../utils/constants";
import { formatDayLong, scrapeBlockMessage } from "../../../utils/helpers";

// Shows the state of today's run: progress while running, failures with a retry, or a quiet note
export default function ScrapeStatusBanner() {
    const { detail, isRunning, retryFailed, isRetrying } = useContext(ProjectDetailContext);
    if (!detail) return null;
    const { scrape } = detail;
    const run = scrape.latest_run;
    const isToday = run?.run_date === scrape.today;

    let content = null;
    if (run && isRunning) {
        const percent = run.total ? Math.round((run.done / run.total) * 100) : 0;
        content = (
            <div className="rounded-2xl border border-brand/20 bg-white p-4 shadow-card sm:p-5">
                <div className="flex items-center gap-3">
                    <span className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                        <Radar size={19} className="animate-pulse" />
                    </span>
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-3">
                            <p className="text-sm font-bold">Searching Google…</p>
                            <p className="text-sm font-bold tabular-nums text-brand">{run.done} / {run.total}</p>
                        </div>
                        <p className="text-xs text-muted">You can leave this page; the scrape keeps running on the server.</p>
                    </div>
                </div>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-brand-soft">
                    <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-brand to-violet"
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.max(percent, 4)}%` }}
                        transition={{ duration: 0.6, ease: "easeOut" }}
                    />
                </div>
            </div>
        );
    } else if (run && isToday && (run.status === RUN_STATUS.PARTIAL || run.status === RUN_STATUS.FAILED)) {
        content = (
            <div className="flex flex-col gap-3 rounded-2xl border border-down/20 bg-down-soft/60 p-4 sm:flex-row sm:items-center sm:p-5">
                <AlertTriangle size={20} className="shrink-0 text-down" />
                <div className="min-w-0 flex-1 text-sm">
                    <p className="font-bold text-ink">
                        {run.status === RUN_STATUS.FAILED ? "Today’s scrape failed" : `${run.failed} of ${run.total} ${run.total === 1 ? "keyword" : "keywords"} couldn’t be checked`}
                    </p>
                    <p className="text-muted">{run.error || "Google results couldn’t be fetched for these rows. Retrying doesn’t count as a new scrape."}</p>
                </div>
                {scrape.can_retry_failed && (
                    <button
                        type="button"
                        onClick={retryFailed}
                        disabled={isRetrying}
                        className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 disabled:opacity-60"
                    >
                        {isRetrying ? <Spinner /> : <RotateCw size={15} />}
                        Retry failed rows
                    </button>
                )}
            </div>
        );
    } else if (run && isToday && run.status === RUN_STATUS.COMPLETED) {
        content = (
            <div className="flex items-center gap-3 rounded-2xl border border-up/20 bg-up-soft/60 px-4 py-3 text-sm">
                <CheckCircle2 size={18} className="shrink-0 text-up" />
                <p className="text-muted">
                    <span className="font-semibold text-ink">Scraped today</span> ({formatDayLong(run.run_date)}). The next scrape is available after midnight IST.
                </p>
            </div>
        );
    } else if (!scrape.can_scrape && (scrape.block_reason === BLOCK_REASON.NOT_CONFIGURED || scrape.block_reason === BLOCK_REASON.DAILY_LIMIT)) {
        content = (
            <div className="flex items-center gap-3 rounded-2xl border border-same/25 bg-same-soft/70 px-4 py-3 text-sm">
                <Info size={18} className="shrink-0 text-same" />
                <p className="text-muted">{scrapeBlockMessage(scrape.block_reason)}</p>
            </div>
        );
    }

    return (
        <AnimatePresence mode="wait">
            {content && (
                <motion.div
                    key={run?.status ?? scrape.block_reason}
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="mb-6"
                >
                    {content}
                </motion.div>
            )}
        </AnimatePresence>
    );
}
