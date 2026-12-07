import { useContext } from "react";
import { FolderPlus } from "lucide-react";
import Modal from "../../../components/Modal/Modal";
import Spinner from "../../../components/Spinner/Spinner";
import ProjectsContext from "../context";
import { MAX_PROJECT_DESCRIPTION_LENGTH, MAX_PROJECT_NAME_LENGTH } from "../../../utils/constants";

export default function CreateProjectModal() {
    const { isCreateOpen, closeCreate, newName, setNewName, newDescription, setNewDescription, isCreating, canCreate, createProject } = useContext(ProjectsContext);

    return (
        <Modal
            open={isCreateOpen}
            onClose={closeCreate}
            title="New project"
            description="Next you’ll add keywords and URLs, or upload your Excel sheet."
            icon={<FolderPlus size={19} />}
            dismissible={!isCreating}
            footer={
                <>
                    <button type="button" onClick={closeCreate} disabled={isCreating} className="h-11 cursor-pointer rounded-xl border border-line bg-white px-5 text-sm font-semibold hover:bg-canvas disabled:opacity-50">
                        Cancel
                    </button>
                    <button
                        type="submit"
                        form="create-project-form"
                        disabled={!canCreate}
                        className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand to-violet px-5 text-sm font-semibold text-white shadow-glow transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
                    >
                        {isCreating && <Spinner />}
                        Create project
                    </button>
                </>
            }
        >
            <form
                id="create-project-form"
                className="space-y-5"
                onSubmit={(e) => {
                    e.preventDefault();
                    createProject();
                }}
            >
                <div>
                    <label htmlFor="project-name" className="mb-1.5 block text-sm font-semibold">Project name</label>
                    <input
                        id="project-name"
                        autoFocus
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        maxLength={MAX_PROJECT_NAME_LENGTH}
                        placeholder="e.g. City pages – Bangalore"
                        className="h-11 w-full rounded-xl border border-line bg-white px-3.5 text-sm outline-none transition-shadow placeholder:text-subtle focus:border-brand/40 focus:ring-4 focus:ring-brand/10"
                    />
                </div>
                <div>
                    <label htmlFor="project-description" className="mb-1.5 flex items-center justify-between text-sm font-semibold">
                        Description <span className="text-xs font-medium text-subtle">Optional</span>
                    </label>
                    <textarea
                        id="project-description"
                        value={newDescription}
                        onChange={(e) => setNewDescription(e.target.value)}
                        maxLength={MAX_PROJECT_DESCRIPTION_LENGTH}
                        rows={3}
                        placeholder="Who or what this project is for"
                        className="w-full resize-none rounded-xl border border-line bg-white px-3.5 py-3 text-sm outline-none transition-shadow placeholder:text-subtle focus:border-brand/40 focus:ring-4 focus:ring-brand/10"
                    />
                </div>
            </form>
        </Modal>
    );
}
