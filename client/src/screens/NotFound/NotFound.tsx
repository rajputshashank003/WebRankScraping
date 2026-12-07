import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Logo from "../../components/Logo/Logo";
import { ROUTES } from "../../utils/constants";

export default function NotFound() {
    return (
        <div className="relative grid min-h-screen place-items-center overflow-hidden bg-canvas px-6">
            <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[40rem] -translate-x-1/2 rounded-full bg-brand/15 blur-3xl" />
            <div className="relative text-center">
                <Logo className="mb-10" />
                <p className="font-display text-8xl font-extrabold tracking-tight text-ink/10">404</p>
                <h1 className="mt-2 font-display text-2xl font-bold tracking-tight">This page didn’t make the first page</h1>
                <p className="mt-2 text-sm text-muted">The link may be broken or the project was deleted.</p>
                <Link
                    to={ROUTES.PROJECTS}
                    className="mt-8 inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
                >
                    <ArrowLeft size={16} />
                    Back to projects
                </Link>
            </div>
        </div>
    );
}
