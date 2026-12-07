import { Link } from "react-router-dom";
import { APP_NAME, ROUTES } from "../../utils/constants";
import { cn } from "../../utils/helpers";

interface LogoProps {
    to?: string;
    inverted?: boolean;
    className?: string;
}

export default function Logo({ to = ROUTES.LANDING, inverted = false, className }: LogoProps) {
    return (
        <Link to={to} className={cn("group inline-flex items-center gap-2.5", className)} aria-label={`${APP_NAME} home`}>
            <span className="relative grid size-8 place-items-center rounded-[10px] bg-gradient-to-br from-brand to-violet shadow-glow transition-transform duration-300 group-hover:-rotate-6">
                <svg viewBox="0 0 32 32" className="size-5" aria-hidden="true">
                    <path d="M5 21.5l5.5-5.5 4 3.5L25 10.5" fill="none" stroke="white" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="25" cy="10.5" r="2.6" fill="white" />
                </svg>
            </span>
            <span className={cn("font-display text-[19px] font-bold tracking-tight", inverted ? "text-white" : "text-ink")}>
                Serp<span className="bg-gradient-to-r from-brand to-violet bg-clip-text text-transparent">Trail</span>
            </span>
        </Link>
    );
}
