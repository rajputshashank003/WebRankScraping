import { useContext } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { CalendarCheck2, FileSpreadsheet, ListChecks, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import Sparkline from "../../../components/Sparkline/Sparkline";
import ProjectsContext from "../context";
import { ROUTES } from "../../../utils/constants";
import { cn, formatAvgRank, formatLastScraped } from "../../../utils/helpers";
import type { Project } from "../../../types";

interface ProjectCardProps {
    project: Project;
    index: number;
}

export default function ProjectCard({ project, index }: ProjectCardProps) {
    const { today, setDeleteTarget } = useContext(ProjectsContext);
    const recent = project.recent_avg_ranks;
    const change = recent.length >= 2 ? recent[recent.length - 2] - recent[recent.length - 1] : null; // positive = improved
    const scrapedToday = project.last_scraped_on === today;

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ delay: Math.min(index, 8) * 0.04, duration: 0.35, ease: "easeOut" }}
            className="group relative"
        >
            <Link
                to={ROUTES.PROJECT(project.id)}
                className="flex h-full flex-col rounded-3xl border border-line bg-white p-5 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-brand/25 hover:shadow-lift sm:p-6"
            >
                <div className="flex items-start gap-3 pr-8">
                    <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-soft to-white font-display text-lg font-extrabold text-brand ring-1 ring-brand/10">
                        {project.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                        <h3 className="truncate font-display text-lg font-bold tracking-tight">{project.name}</h3>
                        <p className="mt-0.5 line-clamp-1 text-sm text-muted">{project.description || "No description"}</p>
                    </div>
                </div>

                <div className="mt-6 flex items-end justify-between gap-4">
                    <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-subtle">Avg. rank</div>
                        <div className="mt-1 flex items-baseline gap-2">
                            <span className="font-display text-3xl font-extrabold tabular-nums tracking-tight">{formatAvgRank(project.avg_rank)}</span>
                            {change !== null && change !== 0 && (
                                <span className={cn("inline-flex items-center gap-0.5 text-xs font-bold", change > 0 ? "text-up" : "text-down")}>
                                    {change > 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                                    {Math.abs(change).toFixed(1)}
                                </span>
                            )}
                        </div>
                    </div>
                    <Sparkline values={recent} />
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-xs font-semibold text-muted">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-2.5 py-1">
                        <ListChecks size={13} />
                        {project.row_count} {project.row_count === 1 ? "keyword" : "keywords"}
                    </span>
                    {project.has_sheet && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-up-soft px-2.5 py-1 text-up">
                            <FileSpreadsheet size={13} />
                            From Excel
                        </span>
                    )}
                    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1", scrapedToday ? "bg-brand-soft text-brand-strong" : "bg-canvas")}>
                        <CalendarCheck2 size={13} />
                        {formatLastScraped(project.last_scraped_on, today)}
                    </span>
                </div>
            </Link>
            <button
                type="button"
                onClick={() => setDeleteTarget(project)}
                className="absolute right-4 top-4 grid size-9 cursor-pointer place-items-center rounded-xl text-subtle opacity-100 transition-all hover:bg-down-soft hover:text-down sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                aria-label={`Delete ${project.name}`}
            >
                <Trash2 size={16} />
            </button>
        </motion.div>
    );
}
