import { useContext } from "react";
import { AlertCircle, ClipboardList, ListPlus, Plus, X } from "lucide-react";
import map from "lodash/map";
import Modal from "../../../components/Modal/Modal";
import Spinner from "../../../components/Spinner/Spinner";
import ProjectDetailContext from "../context";
import type { AddMode } from "../useProjectDetail";
import { MAX_KEYWORD_LENGTH } from "../../../utils/constants";
import { cn } from "../../../utils/helpers";

const inputClass =
    "h-10 w-full min-w-0 rounded-xl border border-line bg-white px-3 text-sm outline-none transition-shadow placeholder:text-subtle focus:border-brand/40 focus:ring-4 focus:ring-brand/10";

export default function AddUrlsModal() {
    const {
        isAddOpen, closeAdd, addMode, setAddMode, draftRows, updateDraftRow, addDraftRow, removeDraftRow,
        pasteText, setPasteText, pastedRows, addError, isAdding, submitAdd, rowsLeft,
    } = useContext(ProjectDetailContext);

    const tabs: { key: AddMode; label: string; icon: typeof ListPlus }[] = [
        { key: "rows", label: "Row by row", icon: ListPlus },
        { key: "paste", label: "Paste a list", icon: ClipboardList },
    ];

    return (
        <Modal
            open={isAddOpen}
            onClose={closeAdd}
            title="Add keywords & URLs"
            description={`Keyword and URL are required, search volume is optional. ${rowsLeft} more ${rowsLeft === 1 ? "row" : "rows"} allowed.`}
            icon={<ListPlus size={19} />}
            size="lg"
            dismissible={!isAdding}
            footer={
                <>
                    <button type="button" onClick={closeAdd} disabled={isAdding} className="h-11 cursor-pointer rounded-xl border border-line bg-white px-5 text-sm font-semibold hover:bg-canvas disabled:opacity-50">
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={submitAdd}
                        disabled={isAdding}
                        className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand to-violet px-5 text-sm font-semibold text-white shadow-glow transition-all hover:brightness-110 disabled:opacity-60"
                    >
                        {isAdding && <Spinner />}
                        Add to project
                    </button>
                </>
            }
        >
            <div className="mb-5 inline-flex rounded-xl bg-canvas p-1">
                {map(tabs, (tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => setAddMode(tab.key)}
                        className={cn(
                            "inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-all",
                            addMode === tab.key ? "bg-white text-ink shadow-card" : "text-muted hover:text-ink"
                        )}
                    >
                        <tab.icon size={15} />
                        {tab.label}
                    </button>
                ))}
            </div>

            {addMode === "rows" ? (
                <div className="space-y-3">
                    <div className="hidden grid-cols-[1fr_1.3fr_110px_36px] gap-2 px-1 text-xs font-bold uppercase tracking-wider text-subtle sm:grid">
                        <span>Keyword</span>
                        <span>URL</span>
                        <span>Volume</span>
                        <span />
                    </div>
                    {map(draftRows, (row, i) => (
                        <div key={i} className="grid grid-cols-[1fr_36px] gap-2 rounded-2xl border border-line p-3 sm:grid-cols-[1fr_1.3fr_110px_36px] sm:rounded-none sm:border-0 sm:p-0">
                            <input
                                value={row.keyword}
                                onChange={(e) => updateDraftRow(i, "keyword", e.target.value)}
                                placeholder="Indiranagar Bangalore"
                                maxLength={MAX_KEYWORD_LENGTH}
                                className={inputClass}
                                aria-label={`Keyword ${i + 1}`}
                                autoFocus={i === 0}
                            />
                            <button
                                type="button"
                                onClick={() => removeDraftRow(i)}
                                disabled={draftRows.length === 1}
                                className="col-start-2 row-start-1 grid size-10 cursor-pointer place-items-center rounded-xl text-subtle hover:bg-canvas hover:text-down disabled:cursor-not-allowed disabled:opacity-30 sm:col-start-4"
                                aria-label={`Remove row ${i + 1}`}
                            >
                                <X size={16} />
                            </button>
                            <input
                                value={row.url}
                                onChange={(e) => updateDraftRow(i, "url", e.target.value)}
                                placeholder="https://yoursite.com/indiranagar"
                                className={cn(inputClass, "col-span-2 sm:col-span-1 sm:col-start-2 sm:row-start-1")}
                                aria-label={`URL ${i + 1}`}
                                inputMode="url"
                            />
                            <input
                                value={row.volume}
                                onChange={(e) => updateDraftRow(i, "volume", e.target.value)}
                                placeholder="Volume"
                                className={cn(inputClass, "col-span-2 sm:col-span-1 sm:col-start-3 sm:row-start-1")}
                                aria-label={`Search volume ${i + 1}`}
                                inputMode="numeric"
                            />
                        </div>
                    ))}
                    <button
                        type="button"
                        onClick={addDraftRow}
                        disabled={draftRows.length >= rowsLeft}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2 py-2 text-sm font-semibold text-brand hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <Plus size={16} />
                        Add another row
                    </button>
                </div>
            ) : (
                <div>
                    <textarea
                        value={pasteText}
                        onChange={(e) => setPasteText(e.target.value)}
                        rows={8}
                        autoFocus
                        placeholder={"Indiranagar Bangalore, https://yoursite.com/indiranagar, 823000\nPowai Mumbai, https://yoursite.com/powai"}
                        className="w-full resize-y rounded-2xl border border-line bg-white p-4 font-mono text-[13px] leading-relaxed outline-none transition-shadow placeholder:text-subtle focus:border-brand/40 focus:ring-4 focus:ring-brand/10"
                        aria-label="Paste rows"
                    />
                    <p className="mt-2 text-xs text-muted">
                        One row per line: <span className="font-semibold text-ink">keyword, URL, volume</span>. Rows copied straight from Excel or Google Sheets work too.
                        {pastedRows.length > 0 && <span className="font-semibold text-brand"> {pastedRows.length} {pastedRows.length === 1 ? "row" : "rows"} detected.</span>}
                    </p>
                </div>
            )}

            {addError && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-down/20 bg-down-soft px-3.5 py-3 text-sm font-medium text-down" role="alert">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    {addError}
                </div>
            )}
        </Modal>
    );
}
