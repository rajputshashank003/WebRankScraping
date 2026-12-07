import AppHeader from "../../components/AppHeader/AppHeader";
import ProjectsHeader from "./components/ProjectsHeader";
import ProjectGrid from "./components/ProjectGrid";
import CreateProjectModal from "./components/CreateProjectModal";
import DeleteProjectModal from "./components/DeleteProjectModal";
import ProjectsContext from "./context";
import useProjects from "./useProjects";

const ProjectsComp = () => {
    return (
        <div className="min-h-screen bg-canvas">
            <AppHeader />
            <main className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
                <ProjectsHeader />
                <ProjectGrid />
            </main>
            <CreateProjectModal />
            <DeleteProjectModal />
        </div>
    );
};

export default function Projects() {
    const value = useProjects();
    return (
        <ProjectsContext.Provider value={value}>
            <ProjectsComp />
        </ProjectsContext.Provider>
    );
}
