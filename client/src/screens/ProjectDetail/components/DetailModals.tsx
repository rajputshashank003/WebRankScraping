import { useContext } from "react";
import { Radar, Trash2 } from "lucide-react";
import ConfirmModal from "../../../components/ConfirmModal/ConfirmModal";
import ProjectDetailContext from "../context";
import { SEARCH_LOCATION_LABEL } from "../../../utils/constants";

// Confirmations: start scrape, remove a row, delete the project
export default function DetailModals() {
    const {
        detail, rows, isScrapeConfirmOpen, setIsScrapeConfirmOpen, isStartingScrape, startScrape,
        rowToDelete, setRowToDelete, isDeletingRow, confirmDeleteRow,
        isDeleteProjectOpen, setIsDeleteProjectOpen, isDeletingProject, confirmDeleteProject,
    } = useContext(ProjectDetailContext);

    return (
        <>
            <ConfirmModal
                open={isScrapeConfirmOpen}
                onClose={() => !isStartingScrape && setIsScrapeConfirmOpen(false)}
                onConfirm={startScrape}
                title="Scrape Google now?"
                description={`We’ll check ${rows.length} ${rows.length === 1 ? "keyword" : "keywords"} on ${SEARCH_LOCATION_LABEL}, down to position ${detail?.max_results ?? 100}.`}
                confirmLabel="Start scrape"
                icon={<Radar size={18} />}
                loading={isStartingScrape}
            >
                <div className="rounded-2xl bg-same-soft px-4 py-3 text-sm text-ink">
                    <span className="font-semibold">You can scrape each project once a day.</span> The next scrape is available after midnight IST. It usually takes about a minute.
                </div>
            </ConfirmModal>

            <ConfirmModal
                open={!!rowToDelete}
                onClose={() => !isDeletingRow && setRowToDelete(null)}
                onConfirm={confirmDeleteRow}
                title="Remove this keyword?"
                description={rowToDelete ? `“${rowToDelete.keyword}” and its rank history will be removed from this project.` : ""}
                confirmLabel="Remove"
                icon={<Trash2 size={18} />}
                tone="danger"
                loading={isDeletingRow}
            />

            <ConfirmModal
                open={isDeleteProjectOpen}
                onClose={() => !isDeletingProject && setIsDeleteProjectOpen(false)}
                onConfirm={confirmDeleteProject}
                title={`Delete “${detail?.project.name ?? ""}”?`}
                description="The project, its keywords and its rank history will no longer be visible to anyone."
                confirmLabel="Delete project"
                icon={<Trash2 size={18} />}
                tone="danger"
                loading={isDeletingProject}
            />
        </>
    );
}
