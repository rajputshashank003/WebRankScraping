import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { ROUTES } from "../../../utils/constants";

export default function CtaBand() {
    return (
        <section className="bg-white pb-24 sm:pb-32">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
                <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand via-[#6d5cf6] to-violet px-6 py-14 text-center text-white sm:px-12 sm:py-20">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgb(255_255_255/0.25),transparent_45%)]" />
                    <h2 className="relative mx-auto max-w-2xl font-display text-3xl font-extrabold tracking-tight sm:text-5xl">Your first rank sheet is a minute away</h2>
                    <p className="relative mx-auto mt-4 max-w-xl text-base text-white/80 sm:text-lg">Create a project, drop in your Excel and click Scrape Now.</p>
                    <Link
                        to={ROUTES.PROJECTS}
                        className="group relative mt-9 inline-flex h-12 items-center gap-2 rounded-2xl bg-white px-7 text-[15px] font-semibold text-ink shadow-lift transition-transform hover:-translate-y-0.5"
                    >
                        Create a project
                        <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
                    </Link>
                </div>
            </div>
        </section>
    );
}
