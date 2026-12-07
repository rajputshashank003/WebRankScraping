import { useContext } from "react";
import { Plus, Search, X } from "lucide-react";
import Spinner from "../../../components/Spinner/Spinner";
import ProjectsContext from "../context";

export default function ProjectsHeader() {
    const { projects, localSearch, setLocalSearch, isRefetching, openCreate, isInitialLoading, searchQuery } = useContext(ProjectsContext);
    const showSearch = !isInitialLoading && (projects.length > 0 || searchQuery);

    return (
        <div className="mb-8 flex flex-col gap-5 sm:mb-10 lg:flex-row lg:items-end lg:justify-between">
            <div>
                <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Projects</h1>
                <p className="mt-1.5 text-[15px] text-muted">Each project is one sheet of keywords and URLs, ranked once a day.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
                {showSearch && (
                    <label className="relative flex h-11 items-center rounded-xl border border-line bg-white shadow-card transition-shadow focus-within:border-brand/40 focus-within:ring-4 focus-within:ring-brand/10 sm:w-72">
                        <Search size={16} className="ml-3.5 shrink-0 text-subtle" />
                        <input
                            value={localSearch}
                            onChange={(e) => setLocalSearch(e.target.value)}
                            placeholder="Search projects"
                            className="h-full w-full bg-transparent px-2.5 text-sm outline-none placeholder:text-subtle"
                            aria-label="Search projects"
                        />
                        {isRefetching ? (
                            <Spinner className="mr-3.5 shrink-0 text-subtle" />
                        ) : (
                            localSearch && (
                                <button type="button" onClick={() => setLocalSearch("")} className="mr-2 grid size-7 shrink-0 cursor-pointer place-items-center rounded-lg text-subtle hover:bg-canvas" aria-label="Clear search">
                                    <X size={14} />
                                </button>
                            )
                        )}
                    </label>
                )}
                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand to-violet px-5 text-sm font-semibold text-white shadow-glow transition-all hover:brightness-110 active:scale-[0.98]"
                >
                    <Plus size={17} strokeWidth={2.5} />
                    New project
                </button>
            </div>
        </div>
    );
}
