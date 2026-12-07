import Logo from "../../../components/Logo/Logo";
import { APP_NAME, SEARCH_LOCATION_LABEL } from "../../../utils/constants";

export default function LandingFooter() {
    return (
        <footer className="border-t border-line bg-white">
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-10 text-sm text-muted sm:flex-row sm:px-6">
                <Logo />
                <p className="text-center">Rankings from {SEARCH_LOCATION_LABEL} · © {new Date().getFullYear()} {APP_NAME}</p>
            </div>
        </footer>
    );
}
