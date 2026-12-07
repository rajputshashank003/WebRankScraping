import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import PageFallback from "./components/Skeleton/PageFallback";

const Landing = lazy(() => import("./screens/Landing/Landing"));
const Projects = lazy(() => import("./screens/Projects/Projects"));
const ProjectDetail = lazy(() => import("./screens/ProjectDetail/ProjectDetail"));
const NotFound = lazy(() => import("./screens/NotFound/NotFound"));

function App() {
    return (
        <>
            <Suspense fallback={<PageFallback />}>
                <Routes>
                    <Route path="/" element={<Landing />} />
                    <Route path="/projects" element={<Projects />} />
                    <Route path="/projects/:id" element={<ProjectDetail />} />
                    <Route path="*" element={<NotFound />} />
                </Routes>
            </Suspense>
            <Toaster
                position="bottom-right"
                toastOptions={{
                    style: {
                        background: "var(--color-surface)",
                        color: "var(--color-ink)",
                        border: "1px solid var(--color-line)",
                        boxShadow: "var(--shadow-lift)",
                        borderRadius: "14px",
                        fontSize: "13px",
                        fontWeight: 600,
                        padding: "12px 16px",
                    },
                    success: { iconTheme: { primary: "var(--color-up)", secondary: "#ffffff" } },
                    error: { iconTheme: { primary: "var(--color-down)", secondary: "#ffffff" } },
                }}
            />
        </>
    );
}

export default App;
