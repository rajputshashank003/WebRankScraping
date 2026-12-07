import { motion } from "framer-motion";
import { FileSpreadsheet, Gauge, Layers, Palette, ShieldCheck, Users } from "lucide-react";
import map from "lodash/map";
import { cn } from "../../../utils/helpers";

// 3-column bento: 2+1, 1+1+1, then one full-width card so no cell is left empty
const FEATURES: { icon: typeof Users; title: string; text: string; wide?: boolean; full?: boolean }[] = [
    {
        icon: FileSpreadsheet,
        title: "Your Excel, kept intact",
        text: "Upload the sheet you already use. We append new date columns and keep every existing column, color and note exactly as it was.",
        wide: true,
    },
    { icon: Palette, title: "Color-coded trends", text: "Green when a page climbs, red when it drops, yellow when it holds. Same rule in the app and in the download." },
    { icon: Gauge, title: "Top 100, accurately", text: "Every keyword is checked down to position 100. Anything further shows as 100+." },
    { icon: Layers, title: "Smart searching", text: "The same keyword in two rows or two projects is searched once a day, so checks stay fast and cheap." },
    { icon: ShieldCheck, title: "Once a day, by design", text: "Each project can be scraped once per day, so the team never doubles up or burns through searches." },
    {
        icon: Users,
        title: "Shared with the whole team",
        text: "Projects are visible to everyone with the link: SEO leads, writers and clients see the same numbers.",
        full: true,
    },
];

export default function FeaturesGrid() {
    return (
        <section id="features" className="scroll-mt-20 bg-canvas py-24 sm:py-32">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
                <div className="max-w-2xl">
                    <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand">Features</p>
                    <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">Built around the sheet your team already trusts</h2>
                </div>

                <div className="mt-14 grid gap-5 md:grid-cols-3">
                    {map(FEATURES, (feature, i) => (
                        <motion.div
                            key={feature.title}
                            initial={{ opacity: 0, y: 24 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-60px" }}
                            transition={{ delay: (i % 3) * 0.08, duration: 0.5, ease: "easeOut" }}
                            className={cn(
                                "group relative overflow-hidden rounded-3xl border border-line bg-white p-7 shadow-card transition-all hover:-translate-y-1 hover:shadow-lift",
                                feature.wide && "md:col-span-2",
                                feature.full && "md:col-span-3"
                            )}
                        >
                            <div className="pointer-events-none absolute -right-16 -top-16 size-40 rounded-full bg-brand/10 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100" />
                            <span className="grid size-11 place-items-center rounded-2xl bg-brand-soft text-brand ring-1 ring-brand/10">
                                <feature.icon size={20} />
                            </span>
                            <h3 className="mt-5 font-display text-xl font-bold tracking-tight">{feature.title}</h3>
                            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">{feature.text}</p>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
