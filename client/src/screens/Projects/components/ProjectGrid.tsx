import { useContext } from "react";
import { AnimatePresence } from "framer-motion";
import { FolderSearch, Plus, RotateCw, SearchX } from "lucide-react";
import map from "lodash/map";
import times from "lodash/times";
import EmptyState from "../../../components/EmptyState/EmptyState";
import Shimmer from "../../../components/Skeleton/Shimmer";
import ProjectCard from "./ProjectCard";
import ProjectsContext from "../context";
import type { Project } from "../../../types";

export default function ProjectGrid() {
    const { projects, isInitialLoading, loadError, retryLoad, searchQuery, setLocalSearch, openCreate } = useContext(ProjectsContext);

    if (isInitialLoading) {
        return (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {times(6, (i) => (
                    <div key={i} className="rounded-3xl border border-line bg-white p-6">
                        <div className="flex gap-3">
                            <Shimmer className="size-11 rounded-2xl" />
                            <div className="flex-1 space-y-2">
                                <Shimmer className="h-4 w-2/3" />
                                <Shimmer className="h-3 w-1/2" />
                            </div>
                        </div>
                        <Shimmer className="mt-6 h-10 w-full" />
                        <Shimmer className="mt-5 h-6 w-3/4" />
                    </div>
                ))}
            </div>
        );
    }

    if (loadError && projects.length === 0) {
        return (
            <EmptyState icon={<RotateCw size={24} />} title="Couldn’t load projects" description={loadError}>
                <button type="button" onClick={retryLoad} className="h-11 cursor-pointer rounded-xl bg-ink px-5 text-sm font-semibold text-white">
                    Try again
                </button>
            </EmptyState>
        );
    }

    if (projects.length === 0 && searchQuery) {
        return (
            <EmptyState icon={<SearchX size={24} />} title="No matching projects" description={`Nothing found for “${searchQuery}”.`}>
                <button type="button" onClick={() => setLocalSearch("")} className="h-11 cursor-pointer rounded-xl border border-line bg-white px-5 text-sm font-semibold">
                    Clear search
                </button>
            </EmptyState>
        );
    }

    if (projects.length === 0) {
        return (
            <EmptyState
                icon={<FolderSearch size={24} />}
                title="Create your first project"
                description="A project holds the keywords and URLs you want to track, like one client or one website. You can type them in or upload your Excel sheet."
            >
                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-brand to-violet px-5 text-sm font-semibold text-white shadow-glow"
                >
                    <Plus size={17} strokeWidth={2.5} />
                    New project
                </button>
            </EmptyState>
        );
    }

    return (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence mode="popLayout">
                {map(projects, (project: Project, index: number) => (
                    <ProjectCard key={project.id} project={project} index={index} />
                ))}
            </AnimatePresence>
        </div>
    );
}
