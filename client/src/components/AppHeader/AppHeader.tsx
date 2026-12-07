import { NavLink } from "react-router-dom";
import { Globe2, LayoutGrid } from "lucide-react";
import Logo from "../Logo/Logo";
import { ROUTES, SEARCH_LOCATION_LABEL } from "../../utils/constants";
import { cn } from "../../utils/helpers";

// Top bar of the app screens (projects list and project page)
export default function AppHeader() {
    return (
        <header className="sticky top-0 z-30 border-b border-line/80 bg-white/75 backdrop-blur-xl">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
                <div className="flex items-center gap-6">
                    <Logo />
                    <nav className="hidden items-center gap-1 sm:flex">
                        <NavLink
                            to={ROUTES.PROJECTS}
                            className={({ isActive }) =>
                                cn(
                                    "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors",
                                    isActive ? "bg-brand-soft text-brand-strong" : "text-muted hover:bg-canvas hover:text-ink"
                                )
                            }
                        >
                            <LayoutGrid size={15} />
                            Projects
                        </NavLink>
                    </nav>
                </div>
                <div className="flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-muted">
                    <Globe2 size={13} className="text-brand" />
                    <span className="hidden sm:inline">{SEARCH_LOCATION_LABEL}</span>
                    <span className="sm:hidden">India</span>
                </div>
            </div>
        </header>
    );
}
