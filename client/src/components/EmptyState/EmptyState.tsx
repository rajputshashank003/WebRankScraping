import type { ReactNode } from "react";
import { motion } from "framer-motion";

interface EmptyStateProps {
    icon: ReactNode;
    title: string;
    description: string;
    children?: ReactNode;
}

export default function EmptyState({ icon, title, description, children }: EmptyStateProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="relative overflow-hidden rounded-3xl border border-dashed border-line-strong bg-white px-6 py-14 text-center"
        >
            <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-48 w-[28rem] rounded-full bg-brand/10 blur-3xl" />
            <div className="relative mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-soft to-white text-brand shadow-card ring-1 ring-brand/10">
                {icon}
            </div>
            <h3 className="relative font-display text-xl font-bold tracking-tight">{title}</h3>
            <p className="relative mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>
            {children && <div className="relative mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">{children}</div>}
        </motion.div>
    );
}
