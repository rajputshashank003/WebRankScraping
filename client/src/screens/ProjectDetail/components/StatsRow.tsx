import { useContext } from "react";
import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, Crosshair, Trophy } from "lucide-react";
import map from "lodash/map";
import ProjectDetailContext from "../context";
import { TOP_RANK_THRESHOLD } from "../../../utils/constants";
import { cn, formatAvgRank, formatDayShort } from "../../../utils/helpers";

export default function StatsRow() {
    const { stats, latestDate, rows } = useContext(ProjectDetailContext);
    const scraped = !!latestDate;
    const vsLabel = stats.hasPrevious ? "vs previous scrape" : "after 2 scrapes";

    const cards = [
        {
            label: "Average rank",
            value: scraped ? formatAvgRank(stats.avgRank) : "—",
            hint: scraped ? `${stats.found} of ${rows.length} found · ${formatDayShort(latestDate)}` : "Run your first scrape",
            icon: Crosshair,
            tone: "text-brand bg-brand-soft",
        },
        {
            label: `In top ${TOP_RANK_THRESHOLD}`,
            value: scraped ? String(stats.top10) : "—",
            hint: scraped ? "First page of Google" : "Run your first scrape",
            icon: Trophy,
            tone: "text-same bg-same-soft",
        },
        {
            label: "Improved",
            value: stats.hasPrevious ? String(stats.improved) : "—",
            hint: vsLabel,
            icon: ArrowUpRight,
            tone: "text-up bg-up-soft",
        },
        {
            label: "Dropped",
            value: stats.hasPrevious ? String(stats.dropped) : "—",
            hint: vsLabel,
            icon: ArrowDownRight,
            tone: "text-down bg-down-soft",
        },
    ];

    return (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {map(cards, (card, i) => (
                <motion.div
                    key={card.label}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05, duration: 0.35 }}
                    className="rounded-3xl border border-line bg-white p-4 shadow-card sm:p-5"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-subtle">{card.label}</span>
                        <span className={cn("grid size-8 place-items-center rounded-xl", card.tone)}>
                            <card.icon size={16} />
                        </span>
                    </div>
                    <div className="mt-3 font-display text-3xl font-extrabold tabular-nums tracking-tight sm:text-4xl">{card.value}</div>
                    <div className="mt-1 truncate text-xs font-medium text-muted">{card.hint}</div>
                </motion.div>
            ))}
        </div>
    );
}
