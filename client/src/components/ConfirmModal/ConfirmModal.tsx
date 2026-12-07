import type { ReactNode } from "react";
import Modal from "../Modal/Modal";
import Spinner from "../Spinner/Spinner";
import { cn } from "../../utils/helpers";

interface ConfirmModalProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description: string;
    confirmLabel: string;
    icon?: ReactNode;
    tone?: "brand" | "danger";
    loading?: boolean;
    children?: ReactNode;
}

export default function ConfirmModal({ open, onClose, onConfirm, title, description, confirmLabel, icon, tone = "brand", loading = false, children }: ConfirmModalProps) {
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={title}
            description={description}
            icon={icon}
            size="sm"
            dismissible={!loading}
            footer={
                <>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="h-11 cursor-pointer rounded-xl border border-line bg-white px-5 text-sm font-semibold text-ink transition-colors hover:bg-canvas disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading}
                        className={cn(
                            "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white transition-all disabled:cursor-not-allowed disabled:opacity-70",
                            tone === "danger" ? "bg-down hover:brightness-95" : "bg-gradient-to-r from-brand to-violet shadow-glow hover:brightness-105"
                        )}
                    >
                        {loading && <Spinner />}
                        {confirmLabel}
                    </button>
                </>
            }
        >
            {children}
        </Modal>
    );
}
