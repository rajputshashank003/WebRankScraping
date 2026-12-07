import { useContext } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Menu, X } from "lucide-react";
import map from "lodash/map";
import Logo from "../../../components/Logo/Logo";
import LandingContext from "../context";
import { ROUTES } from "../../../utils/constants";
import { cn } from "../../../utils/helpers";

const NAV_LINKS = [
    { label: "How it works", href: "#how-it-works" },
    { label: "Features", href: "#features" },
    { label: "Roadmap", href: "#roadmap" },
];

export default function LandingHeader() {
    const { isScrolled, isMenuOpen, toggleMenu, closeMenu } = useContext(LandingContext);
    const solid = isScrolled || isMenuOpen;

    return (
        <header className={cn("fixed inset-x-0 top-0 z-40 transition-all duration-300", solid ? "border-b border-white/10 bg-ink/85 backdrop-blur-xl" : "bg-transparent")}>
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-18 sm:px-6">
                <Logo inverted />

                <nav className="hidden items-center gap-1 md:flex">
                    {map(NAV_LINKS, (link) => (
                        <a key={link.href} href={link.href} className="rounded-lg px-3.5 py-2 text-sm font-medium text-white/70 transition-colors hover:text-white">
                            {link.label}
                        </a>
                    ))}
                </nav>

                <div className="flex items-center gap-2">
                    <Link
                        to={ROUTES.PROJECTS}
                        className="group hidden h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-ink transition-all hover:shadow-[0_0_0_4px_rgb(255_255_255/0.15)] sm:inline-flex"
                    >
                        Open dashboard
                        <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                    </Link>
                    <button
                        type="button"
                        onClick={toggleMenu}
                        className="grid size-10 cursor-pointer place-items-center rounded-xl text-white/80 hover:bg-white/10 md:hidden"
                        aria-label={isMenuOpen ? "Close menu" : "Open menu"}
                        aria-expanded={isMenuOpen}
                    >
                        {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>
            </div>

            <AnimatePresence>
                {isMenuOpen && (
                    <motion.nav
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden border-t border-white/10 md:hidden"
                    >
                        <div className="flex flex-col gap-1 px-4 py-4">
                            {map(NAV_LINKS, (link) => (
                                <a key={link.href} href={link.href} onClick={closeMenu} className="rounded-xl px-3 py-3 text-base font-medium text-white/80 hover:bg-white/5">
                                    {link.label}
                                </a>
                            ))}
                            <Link to={ROUTES.PROJECTS} className="mt-2 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white text-sm font-semibold text-ink">
                                Open dashboard
                                <ArrowRight size={15} />
                            </Link>
                        </div>
                    </motion.nav>
                )}
            </AnimatePresence>
        </header>
    );
}
