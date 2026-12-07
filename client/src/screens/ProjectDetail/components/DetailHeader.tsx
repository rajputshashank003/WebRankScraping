import { useContext, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Download, FileSpreadsheet, Globe2, MoreHorizontal, Plus, Radar, Trash2, Upload } from "lucide-react";
import Spinner from "../../../components/Spinner/Spinner";
import ProjectDetailContext from "../context";
import { ROUTES, SEARCH_LOCATION_LABEL } from "../../../utils/constants";
import { cn, scrapeBlockMessage } from "../../../utils/helpers";

export default function DetailHeader() {
    const {
        detail, rows, isRunning, canAddRows, rowsLeft, canUpload, uploadBlockedReason, openAdd, openUpload,
        setIsScrapeConfirmOpen, isStartingScrape, downloadSheet, isDownloading, isMoreOpen, setIsMoreOpen, setIsDeleteProjectOpen,
    } = useContext(ProjectDetailContext);
    const menuRef = useRef<HTMLDivElement>(null);

    // Close the "more" menu on outside click
    useEffect(() => {
        if (!isMoreOpen) return;
        const onClick = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) setIsMoreOpen(false);
        };
        document.addEventListener("mousedown", onClick);
        return () => document.removeEventListener("mousedown", onClick);
    }, [isMoreOpen, setIsMoreOpen]);

    if (!detail) return null;
    const { project, scrape, sheet } = detail;

    const scrapeHint = scrape.can_scrape ? `Checks ${rows.length} ${rows.length === 1 ? "keyword" : "keywords"} on Google` : scrapeBlockMessage(scrape.block_reason);
    const addHint = isRunning ? "Wait for the scrape to finish" : rowsLeft === 0 ? "This project reached its row limit" : "Add keywords and URLs";

    const secondaryButton =
        "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-ink shadow-card transition-all hover:border-line-strong hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50";

    return (
        <div className="mb-6">
            <Link to={ROUTES.PROJECTS} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition-colors hover:text-ink">
                <ArrowLeft size={15} />
                All projects
            </Link>

            <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                    <h1 className="break-words font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{project.name}</h1>
                    {project.description && <p className="mt-1.5 max-w-2xl text-[15px] text-muted">{project.description}</p>}
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-muted">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1">
                            <Globe2 size={13} className="text-brand" />
                            {SEARCH_LOCATION_LABEL}
                        </span>
                        {sheet && (
                            <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full border border-up/20 bg-up-soft px-2.5 py-1 text-up" title={sheet.file_name}>
                                <FileSpreadsheet size={13} className="shrink-0" />
                                <span className="truncate">{sheet.file_name}</span>
                            </span>
                        )}
                    </div>
                </div>

                {/* Phones: Scrape now on its own row first; larger screens: one row */}
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:items-center lg:justify-end">
                    <div className="flex gap-2">
                        <button type="button" onClick={() => openAdd("rows")} disabled={!canAddRows} title={addHint} className={cn(secondaryButton, "flex-1 sm:flex-none")}>
                            <Plus size={16} />
                            Add URLs
                        </button>
                        {canUpload && (
                            <button type="button" onClick={openUpload} className={cn(secondaryButton, "flex-1 sm:flex-none")}>
                                <Upload size={16} />
                                Upload Excel
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={downloadSheet}
                            disabled={isDownloading || rows.length === 0}
                            title="Download Excel"
                            className={cn(secondaryButton, "flex-1 sm:flex-none")}
                        >
                            {isDownloading ? <Spinner /> : <Download size={16} />}
                            Download
                        </button>
                    </div>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => setIsScrapeConfirmOpen(true)}
                            disabled={!scrape.can_scrape || isStartingScrape}
                            title={scrapeHint}
                            className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand to-violet px-5 text-sm font-semibold text-white shadow-glow transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:from-line-strong disabled:to-line-strong disabled:text-muted disabled:shadow-none sm:flex-none"
                        >
                            {isRunning || isStartingScrape ? <Spinner /> : <Radar size={17} />}
                            {isRunning ? "Scraping…" : "Scrape now"}
                        </button>
                        <div className="relative" ref={menuRef}>
                            <button
                                type="button"
                                onClick={() => setIsMoreOpen(!isMoreOpen)}
                                className="grid size-11 cursor-pointer place-items-center rounded-xl border border-line bg-white text-muted shadow-card hover:bg-canvas hover:text-ink"
                                aria-label="More actions"
                                aria-expanded={isMoreOpen}
                            >
                                <MoreHorizontal size={18} />
                            </button>
                            <AnimatePresence>
                                {isMoreOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -6, scale: 0.97 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: -6, scale: 0.97 }}
                                        transition={{ duration: 0.15 }}
                                        className="absolute right-0 top-13 z-20 w-60 overflow-hidden rounded-2xl border border-line bg-white p-1.5 shadow-lift"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsMoreOpen(false);
                                                openAdd("paste");
                                            }}
                                            disabled={!canAddRows}
                                            className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <Plus size={16} className="text-muted" />
                                            Paste a list of URLs
                                        </button>
                                        {!canUpload && (
                                            <div className="flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-sm text-subtle" title={uploadBlockedReason}>
                                                <Upload size={16} className="mt-0.5 shrink-0" />
                                                <span>
                                                    Upload Excel
                                                    <span className="mt-0.5 block text-xs leading-snug">{uploadBlockedReason}</span>
                                                </span>
                                            </div>
                                        )}
                                        <div className="my-1 h-px bg-line" />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsMoreOpen(false);
                                                setIsDeleteProjectOpen(true);
                                            }}
                                            disabled={isRunning}
                                            className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-down hover:bg-down-soft disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <Trash2 size={16} />
                                            Delete project
                                        </button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
