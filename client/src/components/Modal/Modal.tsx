import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "../../utils/helpers";

interface ModalProps {
    open: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    icon?: ReactNode;
    children?: ReactNode;
    footer?: ReactNode;
    size?: "sm" | "md" | "lg";
    dismissible?: boolean; // false while a request is in flight
}

const SIZES = { sm: "sm:max-w-md", md: "sm:max-w-lg", lg: "sm:max-w-2xl" };

// Centered dialog on desktop, bottom sheet on phones. Escape and backdrop click close it.
export default function Modal({ open, onClose, title, description, icon, children, footer, size = "md", dismissible = true }: ModalProps) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape" && dismissible) onClose();
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", onKey);
        };
    }, [open, onClose, dismissible]);

    return createPortal(
        <AnimatePresence>
            {open && (
                <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
                    <motion.div
                        className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => dismissible && onClose()}
                    />
                    <motion.div
                        initial={{ opacity: 0, y: 40, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 30, scale: 0.98 }}
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className={cn(
                            "relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-lift sm:rounded-3xl",
                            SIZES[size]
                        )}
                    >
                        <div className={cn("flex items-start gap-4 px-5 pb-4 pt-5 sm:px-6", children ? "border-b border-line" : "")}>
                            {icon && <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">{icon}</div>}
                            <div className="min-w-0 flex-1">
                                <h2 className="font-display text-lg font-bold tracking-tight">{title}</h2>
                                {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={!dismissible}
                                className="-mr-1 grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl text-subtle transition-colors hover:bg-canvas hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                                aria-label="Close"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        {children && <div className="scrollbar-thin flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>}
                        {footer && <div className="flex flex-col-reverse gap-2 border-t border-line bg-canvas/60 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">{footer}</div>}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body
    );
}
