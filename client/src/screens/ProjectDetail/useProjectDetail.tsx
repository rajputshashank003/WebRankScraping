import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import filter from "lodash/filter";
import { projectsApi } from "../../utils/api_request/projects";
import { MAX_UPLOAD_BYTES, POLL_INTERVAL_MS, RUN_STATUS, TOP_RANK_THRESHOLD } from "../../utils/constants";
import { downloadBlob, errorMessage, errorStatus, fileNameFromDisposition, looksLikeUrl, parsePastedRows, rankTrend, rankValue } from "../../utils/helpers";
import type { NewRowInput, ProjectDetail, ScrapeRun, ScrapeState, TrackedUrl, UploadResult } from "../../types";

export type AddMode = "rows" | "paste";

interface DraftRow {
    keyword: string;
    url: string;
    volume: string;
}

const emptyDraft = (): DraftRow => ({ keyword: "", url: "", volume: "" });
const INITIAL_DRAFT_ROWS = 3;

const runFinishedMessage = (run: ScrapeRun) => {
    if (run.status === RUN_STATUS.COMPLETED) return { ok: true, text: `Scrape finished: ${run.total} ${run.total === 1 ? "keyword" : "keywords"} ranked` };
    if (run.status === RUN_STATUS.PARTIAL) return { ok: false, text: `Scrape finished with ${run.failed} failed ${run.failed === 1 ? "row" : "rows"}. You can retry them.` };
    return { ok: false, text: run.error || "The scrape failed." };
};

// Loads a project without touching state, so the effect below can apply it asynchronously
const loadProject = (id: string): Promise<{ data?: ProjectDetail; error?: unknown }> =>
    projectsApi.get(id, false).then(
        (data: ProjectDetail) => ({ data }),
        (error: unknown) => ({ error })
    );

const useProjectDetail = () => {
    const { id = "" } = useParams();
    const navigate = useNavigate();

    const [detail, setDetail] = useState<ProjectDetail | null>(null);
    // Which project id the shown state belongs to; differs from the URL id while loading
    // (first visit, or moving from one project page to another)
    const [loadedId, setLoadedId] = useState("");
    const isLoading = loadedId !== id;
    const [notFound, setNotFound] = useState(false);
    const [loadError, setLoadError] = useState("");

    const [tableSearch, setTableSearch] = useState("");

    // Add rows
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [addMode, setAddMode] = useState<AddMode>("rows");
    const [draftRows, setDraftRows] = useState<DraftRow[]>(() => Array.from({ length: INITIAL_DRAFT_ROWS }, emptyDraft));
    const [pasteText, setPasteText] = useState("");
    const [addError, setAddError] = useState("");
    const [isAdding, setIsAdding] = useState(false);

    // Upload sheet
    const [isUploadOpen, setIsUploadOpen] = useState(false);
    const [uploadFile, setUploadFile] = useState<File | null>(null);
    const [uploadError, setUploadError] = useState("");
    const [isUploading, setIsUploading] = useState(false);
    const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);

    // Scrape / download / delete
    const [isScrapeConfirmOpen, setIsScrapeConfirmOpen] = useState(false);
    const [isStartingScrape, setIsStartingScrape] = useState(false);
    const [isRetrying, setIsRetrying] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [rowToDelete, setRowToDelete] = useState<TrackedUrl | null>(null);
    const [isDeletingRow, setIsDeletingRow] = useState(false);
    const [isDeleteProjectOpen, setIsDeleteProjectOpen] = useState(false);
    const [isDeletingProject, setIsDeletingProject] = useState(false);
    const [isMoreOpen, setIsMoreOpen] = useState(false);

    // Applies a load result to state; called from promise callbacks only (never synchronously in an effect)
    const applyLoad = useCallback((loadedFor: string, result: { data?: ProjectDetail; error?: unknown }) => {
        if (result.data) {
            setDetail(result.data);
            setNotFound(false);
            setLoadError("");
        } else {
            const status = errorStatus(result.error);
            if (status === 404 || status === 400) setNotFound(true);
            else setLoadError(errorMessage(result.error, "Could not load the project."));
        }
        setLoadedId(loadedFor);
    }, []);

    const fetchDetail = useCallback(() => loadProject(id).then((result) => applyLoad(id, result)), [id, applyLoad]);

    useEffect(() => {
        let active = true; // ignore a slow response after moving to another project
        loadProject(id).then((result) => active && applyLoad(id, result));
        return () => {
            active = false;
        };
    }, [id, applyLoad]);

    // ── Polling while a scrape runs ──────────────────────────────────────────
    const isRunning = detail?.scrape.latest_run?.status === RUN_STATUS.RUNNING;
    const wasRunning = useRef(false);

    useEffect(() => {
        if (!isRunning) return;
        wasRunning.current = true;
        let timer: ReturnType<typeof setTimeout> | undefined;
        let cancelled = false;

        const poll = async () => {
            if (document.hidden) {
                timer = setTimeout(poll, POLL_INTERVAL_MS); // don't poll a background tab, check again later
                return;
            }
            try {
                const state: ScrapeState = await projectsApi.get_scrape_state(id);
                if (cancelled) return;
                setDetail((d) => (d ? { ...d, scrape: state } : d));
                if (state.latest_run?.status === RUN_STATUS.RUNNING) {
                    timer = setTimeout(poll, POLL_INTERVAL_MS);
                }
            } catch {
                if (!cancelled) timer = setTimeout(poll, POLL_INTERVAL_MS * 2); // server waking up / network blip
            }
        };
        timer = setTimeout(poll, POLL_INTERVAL_MS);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [isRunning, id]);

    // When a run we watched finishes: reload the table and tell the user how it went
    const latestRun = detail?.scrape.latest_run;
    useEffect(() => {
        if (!latestRun || latestRun.status === RUN_STATUS.RUNNING || !wasRunning.current) return;
        wasRunning.current = false;
        fetchDetail();
        const message = runFinishedMessage(latestRun);
        if (message.ok) toast.success(message.text);
        else toast.error(message.text, { duration: 6000 });
    }, [latestRun, fetchDetail]);

    // ── Derived data ─────────────────────────────────────────────────────────
    const rows = useMemo(() => detail?.rows ?? [], [detail]);
    const dates = useMemo(() => detail?.dates ?? [], [detail]);
    const ranks = useMemo(() => detail?.ranks ?? {}, [detail]);
    const maxResults = detail?.max_results ?? 100;
    const latestDate = dates[dates.length - 1] || "";
    const previousDate = dates[dates.length - 2] || "";

    const filteredRows = useMemo(() => {
        const q = tableSearch.trim().toLowerCase();
        if (!q) return rows;
        return filter(rows, (r: TrackedUrl) => r.keyword.toLowerCase().includes(q) || r.url.toLowerCase().includes(q));
    }, [rows, tableSearch]);

    const stats = useMemo(() => {
        let found = 0;
        let sum = 0;
        let top10 = 0;
        let improved = 0;
        let dropped = 0;
        for (const row of rows) {
            const cell = ranks[row.id]?.[latestDate];
            const cur = rankValue(cell);
            if (cell?.status === "found" && cur !== null) {
                found++;
                sum += cur;
                if (cur <= TOP_RANK_THRESHOLD) top10++;
            }
            const trend = rankTrend(rankValue(ranks[row.id]?.[previousDate]), cur);
            if (trend === "better") improved++;
            if (trend === "worse") dropped++;
        }
        return { avgRank: found ? sum / found : null, found, top10, improved, dropped, hasPrevious: !!previousDate };
    }, [rows, ranks, latestDate, previousDate]);

    const hasAnyRun = !!detail?.scrape.latest_run;
    const canUpload = !!detail && !detail.sheet && !hasAnyRun && !isRunning;
    const uploadBlockedReason = detail?.sheet
        ? "This project already has a sheet. Create a new project to upload another one."
        : hasAnyRun
            ? "Sheets can only be uploaded before the first scrape. Create a new project to upload one."
            : isRunning
                ? "Wait for the scrape to finish."
                : "";
    const rowsLeft = detail ? Math.max(detail.max_rows - rows.length, 0) : 0;
    const canAddRows = !!detail && !isRunning && rowsLeft > 0;

    // ── Add rows ─────────────────────────────────────────────────────────────
    const openAdd = (mode: AddMode = "rows") => {
        setAddMode(mode);
        setDraftRows(Array.from({ length: INITIAL_DRAFT_ROWS }, emptyDraft));
        setPasteText("");
        setAddError("");
        setIsAddOpen(true);
    };
    const closeAdd = () => !isAdding && setIsAddOpen(false);

    const updateDraftRow = (index: number, field: keyof DraftRow, value: string) => {
        setDraftRows((list) => list.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
        setAddError("");
    };
    const addDraftRow = () => setDraftRows((list) => [...list, emptyDraft()]);
    const removeDraftRow = (index: number) => setDraftRows((list) => (list.length > 1 ? list.filter((_, i) => i !== index) : list));

    const pastedRows = useMemo(() => parsePastedRows(pasteText), [pasteText]);

    // Rows the user actually filled in; returns an error message for the first bad row
    const collectRows = (): { rows: NewRowInput[]; error: string } => {
        const source =
            addMode === "paste"
                ? pastedRows.map((r) => ({ label: `Line ${r.line}`, keyword: r.keyword, url: r.url, search_volume: r.search_volume, volumeText: "" }))
                : draftRows
                    .map((r, i) => ({ label: `Row ${i + 1}`, keyword: r.keyword, url: r.url, search_volume: null as number | null, volumeText: r.volume }))
                    .filter((r) => r.keyword.trim() || r.url.trim() || r.volumeText.trim());

        const out: NewRowInput[] = [];
        for (const r of source) {
            if (!r.keyword.trim()) return { rows: [], error: `${r.label}: keyword is required` };
            if (!r.url.trim()) return { rows: [], error: `${r.label}: URL is required` };
            if (!looksLikeUrl(r.url)) return { rows: [], error: `${r.label}: “${r.url}” doesn’t look like a URL` };
            let volume = r.search_volume;
            if (r.volumeText.trim()) {
                const n = Number(r.volumeText.replace(/,/g, ""));
                if (!Number.isFinite(n) || n < 0) return { rows: [], error: `${r.label}: search volume must be a positive number` };
                volume = Math.round(n);
            }
            out.push({ keyword: r.keyword.trim(), url: r.url.trim(), search_volume: volume });
        }
        if (out.length === 0) return { rows: [], error: "Add at least one keyword and URL" };
        if (out.length > rowsLeft) return { rows: [], error: `You can add ${rowsLeft} more ${rowsLeft === 1 ? "row" : "rows"} to this project` };
        return { rows: out, error: "" };
    };

    const submitAdd = async () => {
        const { rows: newRows, error } = collectRows();
        if (error) {
            setAddError(error);
            return;
        }
        setIsAdding(true);
        try {
            await projectsApi.add_urls(id, newRows);
            toast.success(`Added ${newRows.length} ${newRows.length === 1 ? "keyword" : "keywords"}`);
            setIsAddOpen(false);
            fetchDetail();
        } catch (error) {
            setAddError(errorMessage(error, "Could not add the rows."));
        } finally {
            setIsAdding(false);
        }
    };

    // ── Upload ───────────────────────────────────────────────────────────────
    const openUpload = () => {
        setUploadFile(null);
        setUploadError("");
        setUploadResult(null);
        setIsUploadOpen(true);
    };
    const closeUpload = () => !isUploading && setIsUploadOpen(false);

    const selectUploadFile = (file: File | null) => {
        setUploadResult(null);
        if (!file) {
            setUploadFile(null);
            return;
        }
        if (!file.name.toLowerCase().endsWith(".xlsx")) {
            setUploadFile(null);
            setUploadError("Only .xlsx files are supported. In Google Sheets use File → Download → Microsoft Excel (.xlsx).");
            return;
        }
        if (file.size > MAX_UPLOAD_BYTES) {
            setUploadFile(null);
            setUploadError("File is too large (max 5 MB).");
            return;
        }
        setUploadError("");
        setUploadFile(file);
    };

    const submitUpload = async () => {
        if (!uploadFile) return;
        setIsUploading(true);
        setUploadError("");
        try {
            const result: UploadResult = await projectsApi.upload_sheet(id, uploadFile);
            setUploadResult(result);
            toast.success(`Imported ${result.imported} ${result.imported === 1 ? "row" : "rows"}`);
            fetchDetail();
        } catch (error) {
            setUploadError(errorMessage(error, "Could not import the sheet."));
        } finally {
            setIsUploading(false);
        }
    };

    // ── Scrape ───────────────────────────────────────────────────────────────
    const markRunStarted = (run: ScrapeRun) =>
        setDetail((d) => (d ? { ...d, scrape: { ...d.scrape, latest_run: run, can_scrape: false, can_retry_failed: false, block_reason: "in_progress" } } : d));

    const startScrape = async () => {
        setIsStartingScrape(true);
        try {
            const run: ScrapeRun = await projectsApi.start_scrape(id);
            setIsScrapeConfirmOpen(false);
            markRunStarted(run);
            toast.success("Scrape started. You can keep working, the table updates when it’s done.");
        } catch {
            setIsScrapeConfirmOpen(false);
            fetchDetail(); // the server said no (already scraped, limit…): show its current state
        } finally {
            setIsStartingScrape(false);
        }
    };

    const retryFailed = async () => {
        setIsRetrying(true);
        try {
            const run: ScrapeRun = await projectsApi.retry_failed(id);
            markRunStarted(run);
        } catch {
            fetchDetail();
        } finally {
            setIsRetrying(false);
        }
    };

    // ── Download ─────────────────────────────────────────────────────────────
    const downloadSheet = async () => {
        setIsDownloading(true);
        try {
            const res = await projectsApi.export_sheet(id);
            const fileName = fileNameFromDisposition(res.headers?.["content-disposition"], `${detail?.project.name || "project"}-ranks.xlsx`);
            downloadBlob(res.data, fileName);
        } catch {
            // toast shown by the request wrapper
        } finally {
            setIsDownloading(false);
        }
    };

    // ── Delete row / project ─────────────────────────────────────────────────
    const confirmDeleteRow = async () => {
        if (!rowToDelete) return;
        setIsDeletingRow(true);
        try {
            await projectsApi.delete_url(id, rowToDelete.id);
            toast.success("Keyword removed");
            setRowToDelete(null);
            fetchDetail();
        } catch {
            // toast shown by the request wrapper
        } finally {
            setIsDeletingRow(false);
        }
    };

    const confirmDeleteProject = async () => {
        setIsDeletingProject(true);
        try {
            await projectsApi.remove(id);
            toast.success("Project deleted");
            navigate("/projects", { replace: true });
        } catch {
            setIsDeletingProject(false);
        }
    };

    return {
        id,
        detail,
        isLoading,
        notFound,
        loadError,
        reload: fetchDetail,
        rows,
        filteredRows,
        dates,
        ranks,
        maxResults,
        latestDate,
        stats,
        isRunning,
        tableSearch,
        setTableSearch,
        canUpload,
        uploadBlockedReason,
        canAddRows,
        rowsLeft,
        // add rows
        isAddOpen,
        openAdd,
        closeAdd,
        addMode,
        setAddMode,
        draftRows,
        updateDraftRow,
        addDraftRow,
        removeDraftRow,
        pasteText,
        setPasteText,
        pastedRows,
        addError,
        isAdding,
        submitAdd,
        // upload
        isUploadOpen,
        openUpload,
        closeUpload,
        uploadFile,
        selectUploadFile,
        uploadError,
        isUploading,
        uploadResult,
        submitUpload,
        // scrape
        isScrapeConfirmOpen,
        setIsScrapeConfirmOpen,
        isStartingScrape,
        startScrape,
        isRetrying,
        retryFailed,
        // download / delete
        isDownloading,
        downloadSheet,
        rowToDelete,
        setRowToDelete,
        isDeletingRow,
        confirmDeleteRow,
        isDeleteProjectOpen,
        setIsDeleteProjectOpen,
        isDeletingProject,
        confirmDeleteProject,
        isMoreOpen,
        setIsMoreOpen,
    };
};

export default useProjectDetail;
