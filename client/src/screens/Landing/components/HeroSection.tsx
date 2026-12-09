import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, FileSpreadsheet, Sparkles, TrendingUp } from "lucide-react";
import map from "lodash/map";
import RankChip from "../../../components/RankChip/RankChip";
import { ROUTES, TREND } from "../../../utils/constants";
import type { Trend } from "../../../types";

// Sample rows for the product preview (illustrative data, not real rankings)
const PREVIEW_DAYS = ["Thu", "Fri", "Sat", "Sun", "Mon"];
const PREVIEW_ROWS: { keyword: string; url: string; ranks: number[] }[] = [
    { keyword: "Indiranagar Bangalore", url: "/indiranagar", ranks: [23, 12, 9, 5, 4] },
    { keyword: "Marathahalli Bangalore", url: "/marathahalli", ranks: [45, 43, 39, 39, 38] },
    { keyword: "Gachibowli Hyderabad", url: "/gachibowli", ranks: [62, 51, 51, 67, 57] },
    { keyword: "Mira Road Thane", url: "/mira-road", ranks: [5, 5, 5, 4, 6] },
    { keyword: "Powai Mumbai", url: "/powai", ranks: [88, 74, 64, 64, 49] },
];

const trendOf = (prev: number | undefined, cur: number): Trend => {
    if (prev === undefined) return "";
    if (cur < prev) return TREND.BETTER;
    if (cur > prev) return TREND.WORSE;
    return TREND.SAME;
};

const fadeUp = {
    hidden: { opacity: 0, y: 24 },
    show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: 0.08 * i, duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } }),
};

export default function HeroSection() {
    return (
        <section className="relative isolate overflow-hidden bg-ink pb-24 pt-32 text-white sm:pb-32 sm:pt-40">
            {/* Background: grid + glows */}
            <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.06)_1px,transparent_1px)] bg-[size:48px_48px] opacity-[0.35] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
            <div className="absolute -top-40 left-1/2 -z-10 h-[36rem] w-[60rem] -translate-x-1/2 rounded-full bg-brand/30 blur-[120px]" />
            <div className="absolute -right-40 top-1/3 -z-10 h-80 w-80 rounded-full bg-violet/30 blur-[100px]" />

            <div className="mx-auto max-w-7xl px-4 sm:px-6">
                <div className="mx-auto max-w-3xl text-center">
                    <motion.div custom={0} variants={fadeUp} initial="hidden" animate="show" className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-white/80 backdrop-blur">
                        <Sparkles size={13} className="text-violet" />
                        Daily Google rank tracking for India
                    </motion.div>

                    <motion.h1 custom={1} variants={fadeUp} initial="hidden" animate="show" className="mt-7 font-display text-[2.6rem] font-extrabold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
                        Know where you rank.
                        <br />
                        <span className="bg-gradient-to-r from-[#a5b4fc] via-white to-[#c4b5fd] bg-clip-text text-transparent">Every single day.</span>
                    </motion.h1>

                    <motion.p custom={2} variants={fadeUp} initial="hidden" animate="show" className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-white/65 sm:text-lg">
                        Stop searching Google by hand and copying positions into a sheet. Add your keywords and URLs, or upload the Excel you already use. One click finds every rank, and your sheet comes back colored and ready.
                    </motion.p>

                    <motion.div custom={3} variants={fadeUp} initial="hidden" animate="show" className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
                        <Link
                            to={ROUTES.PROJECTS}
                            className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand to-violet px-7 text-[15px] font-semibold shadow-glow transition-all hover:brightness-110 sm:w-auto"
                        >
                            Start tracking free
                            <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
                        </Link>
                        <a
                            href="#how-it-works"
                            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-7 text-[15px] font-semibold text-white/90 backdrop-blur transition-colors hover:bg-white/10 sm:w-auto"
                        >
                            See how it works
                        </a>
                    </motion.div>
                    <motion.p custom={4} variants={fadeUp} initial="hidden" animate="show" className="mt-4 text-xs font-medium text-white/40">
                        No sign-up needed · Works with your existing Excel sheet
                    </motion.p>
                </div>

                {/* Product preview */}
                <motion.div
                    initial={{ opacity: 0, y: 60, rotateX: 12 }}
                    animate={{ opacity: 1, y: 0, rotateX: 0 }}
                    transition={{ delay: 0.45, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                    className="relative mx-auto mt-16 max-w-5xl [perspective:1200px] sm:mt-20"
                >
                    <div className="absolute -inset-x-8 -bottom-10 top-10 -z-10 rounded-[3rem] bg-gradient-to-r from-brand/40 to-violet/40 blur-3xl" />
                    <div className="overflow-hidden rounded-2xl border border-white/10 bg-white text-ink shadow-2xl sm:rounded-3xl">
                        <div className="flex items-center gap-2 border-b border-line bg-canvas px-4 py-3">
                            <span className="size-2.5 rounded-full bg-[#ff5f57]" />
                            <span className="size-2.5 rounded-full bg-[#febc2e]" />
                            <span className="size-2.5 rounded-full bg-[#28c840]" />
                            <div className="ml-3 hidden flex-1 items-center gap-2 text-xs font-semibold text-muted sm:flex">
                                <FileSpreadsheet size={14} className="text-up" />
                                City pages · Bangalore, Mumbai, Hyderabad
                            </div>
                            <span className="ml-auto rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-bold text-brand">Sample preview</span>
                        </div>
                        <div className="scrollbar-thin overflow-x-auto">
                            <table className="w-full min-w-[640px] text-left text-sm">
                                <thead>
                                    <tr className="text-[11px] font-semibold uppercase tracking-wider text-subtle">
                                        <th className="px-5 py-3">Keyword</th>
                                        {map(PREVIEW_DAYS, (day) => (
                                            <th key={day} className="px-2 py-3 text-center">{day}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {map(PREVIEW_ROWS, (row, r) => (
                                        <tr key={row.keyword} className="border-t border-line/70">
                                            <td className="px-5 py-3">
                                                <div className="font-semibold">{row.keyword}</div>
                                                <div className="text-xs text-brand">yoursite.com{row.url}</div>
                                            </td>
                                            {map(row.ranks, (rank, i) => (
                                                <td key={i} className="px-2 py-3 text-center">
                                                    <motion.span
                                                        className="inline-block"
                                                        initial={{ opacity: 0, scale: 0.6 }}
                                                        animate={{ opacity: 1, scale: 1 }}
                                                        transition={{ delay: 0.9 + i * 0.12 + r * 0.05, type: "spring", stiffness: 400, damping: 22 }}
                                                    >
                                                        <RankChip label={String(rank)} trend={trendOf(row.ranks[i - 1], rank)} />
                                                    </motion.span>
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Floating highlights */}
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0, y: [0, -6, 0] }}
                        transition={{ opacity: { delay: 1.6 }, x: { delay: 1.6 }, y: { delay: 2, duration: 4, repeat: Infinity, ease: "easeInOut" } }}
                        className="absolute -left-4 top-24 hidden items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-ink shadow-lift lg:flex"
                    >
                        <span className="grid size-9 place-items-center rounded-xl bg-up-soft text-up">
                            <TrendingUp size={18} />
                        </span>
                        <div>
                            <div className="text-xs font-medium text-muted">Indiranagar Bangalore</div>
                            <div className="text-sm font-bold">Up 19 places this week</div>
                        </div>
                    </motion.div>
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0, y: [0, 6, 0] }}
                        transition={{ opacity: { delay: 1.8 }, x: { delay: 1.8 }, y: { delay: 2.2, duration: 4.5, repeat: Infinity, ease: "easeInOut" } }}
                        className="absolute -right-4 bottom-10 hidden items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-ink shadow-lift lg:flex"
                    >
                        <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
                            <FileSpreadsheet size={18} />
                        </span>
                        <div>
                            <div className="text-xs font-medium text-muted">Your Excel, updated</div>
                            <div className="text-sm font-bold">New column added · 1 click</div>
                        </div>
                    </motion.div>
                </motion.div>
            </div>
        </section>
    );
}
