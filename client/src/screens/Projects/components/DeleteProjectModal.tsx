import { useContext } from "react";
import { Trash2 } from "lucide-react";
import ConfirmModal from "../../../components/ConfirmModal/ConfirmModal";
import ProjectsContext from "../context";

export default function DeleteProjectModal() {
    const { deleteTarget, setDeleteTarget, isDeleting, confirmDelete } = useContext(ProjectsContext);

    return (
        <ConfirmModal
            open={!!deleteTarget}
            onClose={() => !isDeleting && setDeleteTarget(null)}
            onConfirm={confirmDelete}
            title={`Delete “${deleteTarget?.name ?? ""}”?`}
            description="The project, its keywords and its rank history will no longer be visible to anyone."
            confirmLabel="Delete project"
            icon={<Trash2 size={18} />}
            tone="danger"
            loading={isDeleting}
        />
    );
}
