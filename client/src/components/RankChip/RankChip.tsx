import { ArrowDown, ArrowUp } from "lucide-react";
import { TREND } from "../../utils/constants";
import { cn } from "../../utils/helpers";
import type { Trend } from "../../types";

interface RankChipProps {
    label: string;
    trend: Trend;
    muted?: boolean; // failed / missing cell
    title?: string;
}

const TREND_STYLES: Record<string, string> = {
    [TREND.BETTER]: "bg-up-soft text-up ring-up/15",
    [TREND.WORSE]: "bg-down-soft text-down ring-down/15",
    [TREND.SAME]: "bg-same-soft text-same ring-same/15",
};

// One rank cell: green improved, red dropped, amber unchanged (same rule as the Excel export)
export default function RankChip({ label, trend, muted = false, title }: RankChipProps) {
    return (
        <span
            title={title}
            className={cn(
                "inline-flex min-w-[3.25rem] items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-[13px] font-semibold tabular-nums ring-1 ring-inset",
                muted ? "text-subtle ring-transparent" : TREND_STYLES[trend] || "bg-canvas text-ink ring-line"
            )}
        >
            {trend === TREND.BETTER && <ArrowUp size={11} strokeWidth={3} />}
            {trend === TREND.WORSE && <ArrowDown size={11} strokeWidth={3} />}
            {label}
        </span>
    );
}
