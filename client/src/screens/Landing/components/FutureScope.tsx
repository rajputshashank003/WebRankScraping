import { motion } from "framer-motion";
import { BellRing, Bot, Building2, ChartLine, Clock3, FileText, Globe2, KeyRound, Lightbulb, MapPin, Search, Sheet, Swords } from "lucide-react";
import map from "lodash/map";

const CHANNELS = ["Slack", "Microsoft Teams", "WhatsApp", "Email"];

const ROADMAP = [
    { icon: BellRing, title: "Rank-drop alerts", text: "Get pinged when a page drops 10+ places or falls out of the top 10." },
    { icon: MapPin, title: "Any city, any device", text: "Choose country, city, language and mobile or desktop per project." },
    { icon: ChartLine, title: "Trend charts", text: "Weekly and monthly movement per keyword, with best and worst movers." },
    { icon: FileText, title: "Client-ready reports", text: "White-label PDF reports with your agency’s logo, sent on a schedule." },
    { icon: Swords, title: "Competitor tracking", text: "See which sites outrank you for each keyword and how they move." },
    { icon: Search, title: "SERP features", text: "Track featured snippets, the local map pack and People Also Ask." },
    { icon: KeyRound, title: "Search Console sync", text: "Bring in clicks, impressions and average position from Google." },
    { icon: Sheet, title: "Live Google Sheets", text: "Write ranks straight into a Google Sheet instead of downloading a file." },
    { icon: Lightbulb, title: "Keyword ideas", text: "Suggestions and search volume lookup for new pages you plan to build." },
    { icon: Building2, title: "Teams & roles", text: "Sign in, invite teammates and control who can scrape or edit." },
    { icon: Globe2, title: "More search engines", text: "Bing and other engines next to Google, in the same table." },
    { icon: Bot, title: "AI weekly summary", text: "A plain-English note on what moved this week and what to fix first." },
];

export default function FutureScope() {
    return (
        <section id="roadmap" className="relative scroll-mt-20 overflow-hidden bg-white py-24 sm:py-32">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
                <div className="mx-auto max-w-2xl text-center">
                    <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand">Roadmap</p>
                    <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">What’s coming next</h2>
                    <p className="mt-4 text-base text-muted sm:text-lg">Today you click once a day. Next, the ranks come to you.</p>
                </div>

                {/* Headline future feature: scheduled reports to chat apps */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-80px" }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                    className="relative mt-14 overflow-hidden rounded-[2rem] bg-ink p-7 text-white sm:p-12"
                >
                    <div className="absolute -right-24 -top-24 size-96 rounded-full bg-brand/40 blur-[110px]" />
                    <div className="absolute -bottom-32 left-10 size-80 rounded-full bg-violet/30 blur-[100px]" />
                    <div className="relative grid items-center gap-10 lg:grid-cols-2">
                        <div>
                            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white/80">
                                <Clock3 size={13} /> Coming soon
                            </span>
                            <h3 className="mt-5 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Automatic daily scraping, delivered at 10 AM</h3>
                            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-white/65">
                                Every project scraped on a schedule you pick, with a short summary posted where your team already talks. No one has to remember to click.
                            </p>
                            <div className="mt-6 flex flex-wrap gap-2">
                                {map(CHANNELS, (channel) => (
                                    <span key={channel} className="rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-sm font-semibold text-white/85">
                                        {channel}
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* Mock chat message (illustrative) */}
                        <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur">
                            <div className="flex items-start gap-3">
                                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand to-violet font-display text-sm font-extrabold">ST</span>
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-baseline gap-2">
                                        <span className="font-bold">SerpTrail</span>
                                        <span className="text-xs text-white/40">10:00 AM</span>
                                    </div>
                                    <p className="mt-1 text-sm text-white/80">Daily ranks for <span className="font-semibold text-white">City pages</span> are ready.</p>
                                    <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                                        <div className="rounded-xl bg-up/15 px-2 py-2.5">
                                            <div className="font-display text-xl font-extrabold text-[#6ee7b7]">12</div>
                                            <div className="text-[11px] font-semibold text-white/60">improved</div>
                                        </div>
                                        <div className="rounded-xl bg-down/15 px-2 py-2.5">
                                            <div className="font-display text-xl font-extrabold text-[#fda4af]">4</div>
                                            <div className="text-[11px] font-semibold text-white/60">dropped</div>
                                        </div>
                                        <div className="rounded-xl bg-white/10 px-2 py-2.5">
                                            <div className="font-display text-xl font-extrabold">18</div>
                                            <div className="text-[11px] font-semibold text-white/60">in top 10</div>
                                        </div>
                                    </div>
                                    <div className="mt-3 rounded-xl border border-white/10 px-3 py-2 text-xs text-white/70">
                                        Biggest move: <span className="font-semibold text-white">Indiranagar Bangalore</span> 23 → 4
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>

                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {map(ROADMAP, (item, i) => (
                        <motion.div
                            key={item.title}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-40px" }}
                            transition={{ delay: (i % 4) * 0.06, duration: 0.45, ease: "easeOut" }}
                            className="group rounded-3xl border border-line bg-canvas/60 p-6 transition-colors hover:border-brand/30 hover:bg-white"
                        >
                            <div className="flex items-center justify-between">
                                <span className="grid size-10 place-items-center rounded-xl bg-white text-brand shadow-card ring-1 ring-line transition-transform group-hover:scale-105">
                                    <item.icon size={18} />
                                </span>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-subtle">Planned</span>
                            </div>
                            <h3 className="mt-4 font-display text-base font-bold tracking-tight">{item.title}</h3>
                            <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.text}</p>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
