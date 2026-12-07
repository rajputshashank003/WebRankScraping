import { useContext } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, RotateCw } from "lucide-react";
import AppHeader from "../../components/AppHeader/AppHeader";
import EmptyState from "../../components/EmptyState/EmptyState";
import DetailHeader from "./components/DetailHeader";
import ScrapeStatusBanner from "./components/ScrapeStatusBanner";
import StatsRow from "./components/StatsRow";
import RankTable from "./components/RankTable";
import EmptyRows from "./components/EmptyRows";
import DetailSkeleton from "./components/DetailSkeleton";
import AddUrlsModal from "./components/AddUrlsModal";
import UploadSheetModal from "./components/UploadSheetModal";
import DetailModals from "./components/DetailModals";
import ProjectDetailContext from "./context";
import useProjectDetail from "./useProjectDetail";
import { ROUTES } from "../../utils/constants";

const ProjectDetailComp = () => {
    const { detail, isLoading, notFound, loadError, reload, rows } = useContext(ProjectDetailContext);

    if (isLoading && !detail) return <DetailSkeleton />;

    if (notFound || (!detail && loadError)) {
        return (
            <div className="min-h-screen bg-canvas">
                <AppHeader />
                <main className="mx-auto max-w-3xl px-4 pt-16 sm:px-6">
                    <EmptyState
                        icon={notFound ? <ArrowLeft size={24} /> : <RotateCw size={24} />}
                        title={notFound ? "Project not found" : "Couldn’t load this project"}
                        description={notFound ? "It may have been deleted, or the link is wrong." : loadError}
                    >
                        {!notFound && (
                            <button type="button" onClick={reload} className="h-11 cursor-pointer rounded-xl bg-ink px-5 text-sm font-semibold text-white">
                                Try again
                            </button>
                        )}
                        <Link to={ROUTES.PROJECTS} className="inline-flex h-11 items-center rounded-xl border border-line bg-white px-5 text-sm font-semibold">
                            All projects
                        </Link>
                    </EmptyState>
                </main>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-canvas">
            <AppHeader />
            <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 sm:pt-8">
                <DetailHeader />
                <ScrapeStatusBanner />
                {rows.length === 0 ? (
                    <EmptyRows />
                ) : (
                    <>
                        <StatsRow />
                        <RankTable />
                    </>
                )}
            </main>
            <AddUrlsModal />
            <UploadSheetModal />
            <DetailModals />
        </div>
    );
};

export default function ProjectDetail() {
    const value = useProjectDetail();
    return (
        <ProjectDetailContext.Provider value={value}>
            <ProjectDetailComp />
        </ProjectDetailContext.Provider>
    );
}
