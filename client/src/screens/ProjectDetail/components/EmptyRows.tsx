import { useContext } from "react";
import { motion } from "framer-motion";
import { ClipboardList, FileSpreadsheet, ListPlus } from "lucide-react";
import ProjectDetailContext from "../context";

// First-time state: pick how to add rows
export default function EmptyRows() {
    const { openAdd, openUpload, canUpload } = useContext(ProjectDetailContext);

    const options = [
        { icon: ListPlus, title: "Add keywords", text: "Type keyword + URL rows one by one.", action: () => openAdd("rows"), show: true },
        { icon: ClipboardList, title: "Paste a list", text: "Paste rows copied from Excel or Google Sheets.", action: () => openAdd("paste"), show: true },
        { icon: FileSpreadsheet, title: "Upload your Excel", text: "Use your existing sheet. New date columns get added to it.", action: openUpload, show: canUpload, featured: true },
    ].filter((o) => o.show);

    return (
        <div className="rounded-3xl border border-dashed border-line-strong bg-white p-6 sm:p-10">
            <div className="mx-auto max-w-xl text-center">
                <h2 className="font-display text-2xl font-bold tracking-tight">Add what you want to track</h2>
                <p className="mt-2 text-sm text-muted">Each row is a keyword and the page that should rank for it. Search volume is optional.</p>
            </div>
            <div className="mx-auto mt-8 grid max-w-4xl gap-4 sm:grid-cols-3">
                {options.map((option, i) => (
                    <motion.button
                        key={option.title}
                        type="button"
                        onClick={option.action}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.06 }}
                        className={
                            option.featured
                                ? "group cursor-pointer rounded-3xl bg-gradient-to-br from-brand to-violet p-6 text-left text-white shadow-glow transition-transform hover:-translate-y-1"
                                : "group cursor-pointer rounded-3xl border border-line bg-canvas/50 p-6 text-left transition-all hover:-translate-y-1 hover:border-brand/30 hover:bg-white hover:shadow-lift"
                        }
                    >
                        <span className={option.featured ? "grid size-11 place-items-center rounded-2xl bg-white/20" : "grid size-11 place-items-center rounded-2xl bg-white text-brand shadow-card ring-1 ring-line"}>
                            <option.icon size={20} />
                        </span>
                        <h3 className="mt-5 font-display text-lg font-bold tracking-tight">{option.title}</h3>
                        <p className={option.featured ? "mt-1 text-sm text-white/80" : "mt-1 text-sm text-muted"}>{option.text}</p>
                    </motion.button>
                ))}
            </div>
        </div>
    );
}
