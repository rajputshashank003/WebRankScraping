import { motion } from "framer-motion";
import { Download, FolderPlus, MousePointerClick, Upload } from "lucide-react";
import map from "lodash/map";

const STEPS = [
    { icon: FolderPlus, title: "Create a project", text: "One project per client or website. Everyone on the team can open it, no login needed." },
    { icon: Upload, title: "Add keywords or upload Excel", text: "Type keyword + URL rows, paste a list, or drop in the sheet you already maintain." },
    { icon: MousePointerClick, title: "Click Scrape Now", text: "We search Google India for every keyword and find where your URL sits, down to position 100." },
    { icon: Download, title: "Download your sheet", text: "A new date column, colored green, red or yellow against yesterday. Your original columns stay untouched." },
];

export default function HowItWorks() {
    return (
        <section id="how-it-works" className="scroll-mt-20 bg-white py-24 sm:py-32">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
                <div className="mx-auto max-w-2xl text-center">
                    <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand">How it works</p>
                    <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">From manual checks to one click</h2>
                    <p className="mt-4 text-base text-muted sm:text-lg">The daily routine of opening Google, counting results and typing numbers into a sheet, done for you in about a minute.</p>
                </div>

                <div className="relative mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="absolute left-0 right-0 top-[3.25rem] -z-0 hidden h-px bg-gradient-to-r from-transparent via-line-strong to-transparent lg:block" />
                    {map(STEPS, (step, i) => (
                        <motion.div
                            key={step.title}
                            initial={{ opacity: 0, y: 24 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-60px" }}
                            transition={{ delay: i * 0.1, duration: 0.5, ease: "easeOut" }}
                            className="relative rounded-3xl border border-line bg-white p-6 shadow-card transition-shadow hover:shadow-lift"
                        >
                            <div className="flex items-center justify-between">
                                <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-brand to-violet text-white shadow-glow">
                                    <step.icon size={21} />
                                </span>
                                <span className="font-display text-5xl font-extrabold text-ink/[0.06]">0{i + 1}</span>
                            </div>
                            <h3 className="mt-6 font-display text-lg font-bold tracking-tight">{step.title}</h3>
                            <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
