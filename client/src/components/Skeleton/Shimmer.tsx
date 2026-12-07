import { cn } from "../../utils/helpers";

// Grey placeholder block with a moving highlight, for loading states
export default function Shimmer({ className }: { className?: string }) {
    return (
        <div className={cn("relative overflow-hidden rounded-xl bg-line/60", className)}>
            <div className="animate-shimmer absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/70 to-transparent" />
        </div>
    );
}
