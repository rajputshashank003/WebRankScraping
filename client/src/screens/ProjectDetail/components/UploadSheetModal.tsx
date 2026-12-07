import { useContext, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, FileSpreadsheet, UploadCloud, X } from "lucide-react";
import map from "lodash/map";
import Modal from "../../../components/Modal/Modal";
import Spinner from "../../../components/Spinner/Spinner";
import ProjectDetailContext from "../context";
import { UPLOAD_ACCEPT } from "../../../utils/constants";
import { cn, formatBytes } from "../../../utils/helpers";

export default function UploadSheetModal() {
    const { isUploadOpen, closeUpload, uploadFile, selectUploadFile, uploadError, isUploading, uploadResult, submitUpload } = useContext(ProjectDetailContext);
    const inputRef = useRef<HTMLInputElement>(null);
    // Drag highlight is purely visual, so it stays local to the drop zone
    const [isDragging, setIsDragging] = useState(false);

    const done = !!uploadResult;

    return (
        <Modal
            open={isUploadOpen}
            onClose={closeUpload}
            title={done ? "Sheet imported" : "Upload your Excel sheet"}
            description={done ? "Your rows are in. New date columns will be added to this file when you download it." : "We keep your file exactly as it is and add a new date column after each scrape."}
            icon={done ? <CheckCircle2 size={19} /> : <FileSpreadsheet size={19} />}
            dismissible={!isUploading}
            footer={
                done ? (
                    <button type="button" onClick={closeUpload} className="h-11 cursor-pointer rounded-xl bg-ink px-6 text-sm font-semibold text-white">
                        Done
                    </button>
                ) : (
                    <>
                        <button type="button" onClick={closeUpload} disabled={isUploading} className="h-11 cursor-pointer rounded-xl border border-line bg-white px-5 text-sm font-semibold hover:bg-canvas disabled:opacity-50">
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={submitUpload}
                            disabled={!uploadFile || isUploading}
                            className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand to-violet px-5 text-sm font-semibold text-white shadow-glow transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
                        >
                            {isUploading && <Spinner />}
                            {isUploading ? "Importing…" : "Import sheet"}
                        </button>
                    </>
                )
            }
        >
            {done ? (
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-2xl bg-up-soft p-4">
                            <div className="font-display text-3xl font-extrabold text-up">{uploadResult.imported}</div>
                            <div className="text-sm font-semibold text-muted">rows imported</div>
                        </div>
                        <div className={cn("rounded-2xl p-4", uploadResult.skipped.length ? "bg-same-soft" : "bg-canvas")}>
                            <div className={cn("font-display text-3xl font-extrabold", uploadResult.skipped.length ? "text-same" : "text-subtle")}>{uploadResult.skipped.length}</div>
                            <div className="text-sm font-semibold text-muted">rows skipped</div>
                        </div>
                    </div>
                    {uploadResult.skipped.length > 0 && (
                        <div className="max-h-48 overflow-y-auto rounded-2xl border border-line">
                            {map(uploadResult.skipped, (s: { row: number; reason: string }) => (
                                <div key={s.row} className="flex items-center justify-between border-b border-line px-4 py-2.5 text-sm last:border-0">
                                    <span className="font-semibold">Row {s.row}</span>
                                    <span className="text-muted">{s.reason}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            ) : (
                <div className="space-y-4">
                    <div
                        role="button"
                        tabIndex={0}
                        onClick={() => inputRef.current?.click()}
                        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
                        onDragOver={(e) => {
                            e.preventDefault();
                            setIsDragging(true);
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={(e) => {
                            e.preventDefault();
                            setIsDragging(false);
                            selectUploadFile(e.dataTransfer.files?.[0] ?? null);
                        }}
                        className={cn(
                            "flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-10 text-center transition-all",
                            isDragging ? "border-brand bg-brand-soft" : "border-line-strong bg-canvas/50 hover:border-brand/40 hover:bg-brand-soft/40"
                        )}
                    >
                        <span className="grid size-14 place-items-center rounded-2xl bg-white text-brand shadow-card ring-1 ring-line">
                            <UploadCloud size={26} />
                        </span>
                        <p className="mt-4 text-sm font-semibold">
                            Drop your .xlsx here or <span className="text-brand">browse</span>
                        </p>
                        <p className="mt-1 text-xs text-muted">Up to 5 MB. Google Sheets: File → Download → Microsoft Excel</p>
                        <input
                            ref={inputRef}
                            type="file"
                            accept={UPLOAD_ACCEPT}
                            className="hidden"
                            onChange={(e) => {
                                selectUploadFile(e.target.files?.[0] ?? null);
                                e.target.value = "";
                            }}
                        />
                    </div>

                    {uploadFile && (
                        <div className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3">
                            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-up-soft text-up">
                                <FileSpreadsheet size={19} />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold">{uploadFile.name}</p>
                                <p className="text-xs text-muted">{formatBytes(uploadFile.size)}</p>
                            </div>
                            {!isUploading && (
                                <button type="button" onClick={() => selectUploadFile(null)} className="grid size-8 cursor-pointer place-items-center rounded-lg text-subtle hover:bg-canvas" aria-label="Remove file">
                                    <X size={16} />
                                </button>
                            )}
                        </div>
                    )}

                    {uploadError && (
                        <div className="flex items-start gap-2 rounded-xl border border-down/20 bg-down-soft px-3.5 py-3 text-sm font-medium text-down" role="alert">
                            <AlertCircle size={16} className="mt-0.5 shrink-0" />
                            {uploadError}
                        </div>
                    )}

                    <div className="rounded-2xl bg-canvas p-4 text-xs leading-relaxed text-muted">
                        <p className="font-semibold text-ink">What we look for</p>
                        <p className="mt-1">
                            A header row (in the first 10 rows) with columns named <b className="text-ink">Keywords</b> and <b className="text-ink">Urls</b>. <b className="text-ink">Search Volume</b> and <b className="text-ink">SN</b> are used if present. Other columns, like past dates, are kept and shown read-only. You can upload once, before the first scrape.
                        </p>
                    </div>
                </div>
            )}
        </Modal>
    );
}
