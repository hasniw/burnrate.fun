"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring } from "framer-motion";

type State = "input" | "loading" | "results";

interface Finances {
  cash: number;
  revenue: number;
  expenses: number;
}

interface Result {
  monthsLeft: number;
  burnRate: number;
  deathDate: string;
  status: "dead" | "dying" | "struggling" | "surviving" | "thriving";
  roast: string;
  tips: string[];
}

const MSGS = [
  "Reading your bank statements...",
  "Counting your subscriptions...",
  "Judging your spending habits...",
  "Calculating time of death...",
  "Writing your financial obituary...",
];

function SpringNum({ value, prefix = "", suffix = "" }: { value: number; prefix?: string; suffix?: string }) {
  const mv = useMotionValue(0);
  const sp = useSpring(mv, { stiffness: 80, damping: 15 });
  const [d, setD] = useState(0);
  useEffect(() => { mv.set(value); }, [value, mv]);
  useEffect(() => { const u = sp.on("change", (n: number) => setD(Math.round(n))); return u; }, [sp]);
  return <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{prefix}{d.toLocaleString()}{suffix}</span>;
}

function getResult(f: Finances): Result {
  const burn = f.expenses - f.revenue;
  const monthsLeft = burn <= 0 ? Infinity : Math.floor(f.cash / burn);
  
  const now = new Date();
  const death = new Date(now);
  death.setMonth(death.getMonth() + (monthsLeft === Infinity ? 999 : monthsLeft));
  const deathDate = monthsLeft === Infinity ? "Never (you're profitable!)" : death.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  let status: Result["status"];
  let roast: string;
  let tips: string[];

  if (burn <= 0) {
    status = "thriving";
    roast = "Wait... you're actually making money? That's illegal in the startup world. Most founders would kill for your position. You're basically a unicorn, except you actually have revenue. Boring, but effective.";
    tips = [
      "You're profitable. Most startups can't even spell that word.",
      "Reinvest in growth or stack more cash. Your choice, king.",
      "Don't get cocky. The market can humble anyone.",
    ];
  } else if (monthsLeft > 24) {
    status = "surviving";
    roast = `${monthsLeft} months of runway? That's almost responsible. You've got more time than most founders have excuses. But don't get comfortable. You're still bleeding $${burn.toLocaleString()}/month. That's a nice car payment going straight into the void every month.`;
    tips = [
      "Long runway is great but don't use it as an excuse to be lazy.",
      "Focus on getting to profitability, not just surviving longer.",
      "Every month of burn is a month closer to begging VCs for money.",
    ];
  } else if (monthsLeft > 12) {
    status = "struggling";
    roast = `${monthsLeft} months. You've got about a year before you're back on LinkedIn writing "excited to announce" posts. Your burn rate of $${burn.toLocaleString()}/month means you're basically setting a car on fire every 30 days. But hey, at least you've got time to pivot 3 more times.`;
    tips = [
      "Cut any expense you wouldn't pay for with your own money.",
      "Revenue is the best fundraising. Start selling harder.",
      "12 months is the sweet spot to start fundraising. Clock's ticking.",
    ];
  } else if (monthsLeft > 6) {
    status = "dying";
    roast = `${monthsLeft} months. The clock is LOUD. You can almost hear your bank account screaming. At $${burn.toLocaleString()}/month, you're speedrunning to bankruptcy. Your startup isn't pivoting, it's spiraling. Time to either find revenue or find a job. Preferably both.`;
    tips = [
      "STOP spending on nice-to-haves. Only essentials.",
      "Talk to customers TODAY. Not tomorrow. TODAY.",
      "Consider bridge financing or revenue-based funding. Now.",
      "Every dollar you save is a dollar of runway.",
    ];
  } else if (monthsLeft > 0) {
    status = "dead";
    roast = `${monthsLeft} months. That's not a runway, that's a diving board. You're burning $${burn.toLocaleString()}/month with $${f.cash.toLocaleString()} in the bank. A lemonade stand has better unit economics. Your "we're pre-revenue" excuse expired about 6 months ago. Start writing that "lessons learned" blog post.`;
    tips = [
      "Emergency mode. Cut EVERYTHING non-essential.",
      "Can you get paying customers THIS WEEK? Do it.",
      "Talk to your team honestly about the situation.",
      "Acqui-hire might be your best exit at this point.",
      "Update your resume. Not being dramatic, just practical.",
    ];
  } else {
    status = "dead";
    roast = "You have zero months of runway. You're not a startup, you're a memory. Your burn rate is so aggressive it makes SoftBank-backed companies look conservative. The only thing growing faster than your expenses is your denial. Time to accept that this particular dream has a hard expiration date: yesterday.";
    tips = [
      "It's over for this one. Learn the lesson.",
      "Talk to a financial advisor. Seriously.",
      "Your next venture will be smarter. This one taught you the price of ignoring unit economics.",
    ];
  }

  return { monthsLeft: monthsLeft === Infinity ? 999 : monthsLeft, burnRate: burn, deathDate, status, roast, tips };
}

function statusColor(s: Result["status"]) {
  return { dead: "var(--pink)", dying: "var(--orange)", struggling: "var(--yellow)", surviving: "var(--blue)", thriving: "var(--green)" }[s];
}
function statusEmoji(s: Result["status"]) {
  return { dead: "💀", dying: "🔥", struggling: "😰", surviving: "😌", thriving: "🚀" }[s];
}
function statusLabel(s: Result["status"]) {
  return { dead: "FLATLINED", dying: "CRITICAL", struggling: "UNSTABLE", surviving: "STABLE", thriving: "PROFITABLE" }[s];
}

const PRESETS = [
  { label: "Solo bootstrapper", cash: 15000, revenue: 2000, expenses: 4000 },
  { label: "Funded startup", cash: 500000, revenue: 10000, expenses: 80000 },
  { label: "Freelancer", cash: 8000, revenue: 5000, expenses: 3500 },
  { label: "Dumpster fire", cash: 3000, revenue: 0, expenses: 12000 },
];

export default function Home() {
  const [state, setState] = useState<State>("input");
  const [finances, setFinances] = useState<Finances>({ cash: 50000, revenue: 5000, expenses: 15000 });
  const [result, setResult] = useState<Result | null>(null);
  const [progress, setProgress] = useState(0);
  const [msg, setMsg] = useState(MSGS[0]);
  const [copied, setCopied] = useState(false);

  const go = useCallback(() => {
    setState("loading"); setProgress(0); setMsg(MSGS[0]);
    let p = 0, mi = 0;
    const iv = setInterval(() => {
      p += Math.random() * 12 + 5;
      if (p > 100) p = 100;
      setProgress(p);
      const ni = Math.min(Math.floor(p / 20), MSGS.length - 1);
      if (ni !== mi) { mi = ni; setMsg(MSGS[mi]); }
      if (p >= 100) {
        clearInterval(iv);
        setTimeout(() => { setResult(getResult(finances)); setState("results"); }, 400);
      }
    }, 140);
  }, [finances]);

  const reset = useCallback(() => { setState("input"); setResult(null); setCopied(false); }, []);

  const share = useCallback(() => {
    if (!result) return;
    const txt = `Burn Rate Calculator 🔥\n\nBurn: $${result.burnRate.toLocaleString()}/mo\nRunway: ${result.monthsLeft > 900 ? "Infinite" : result.monthsLeft + " months"}\nDeath: ${result.deathDate}\nStatus: ${statusEmoji(result.status)} ${statusLabel(result.status)}\n\nCheck yours → burnrate.fun`;
    navigator.clipboard.writeText(txt).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  }, [result]);

  return (
    <main style={{ position: "relative", minHeight: "100vh", zIndex: 1 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: "40px 20px" }}>
        <AnimatePresence mode="wait">
          {/* INPUT */}
          {state === "input" && (
            <motion.div key="in" style={{ width: "100%", maxWidth: 600 }}
              initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -30, transition: { duration: 0.2 } }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>

              <div style={{ textAlign: "center", marginBottom: 48 }}>
                <motion.div className="status-pill" style={{ marginBottom: 28 }}
                  initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }}>
                  <span style={{ fontSize: 14 }}>🔥</span>
                  <span style={{ fontSize: 13, color: "var(--muted)" }}>Startup Death Calculator</span>
                </motion.div>

                <h1 style={{ fontSize: "clamp(2.8rem, 8vw, 5rem)", fontWeight: 700, lineHeight: 0.95, letterSpacing: "-0.05em", color: "var(--dark)" }}>
                  When does your<br />
                  <span style={{ color: "var(--pink)" }}>startup die?</span>
                </h1>

                <motion.p style={{ marginTop: 20, fontSize: 17, color: "var(--muted)", maxWidth: 420, margin: "20px auto 0" }}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
                  Enter your numbers. Get a brutal countdown.
                </motion.p>
              </div>

              {/* Presets */}
              <motion.div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", marginBottom: 28 }}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
                {PRESETS.map(p => (
                  <button key={p.label} onClick={() => setFinances({ cash: p.cash, revenue: p.revenue, expenses: p.expenses })}
                    className="quick-btn">{p.label}</button>
                ))}
              </motion.div>

              {/* Form */}
              <motion.div className="card-flat" style={{ padding: 28, borderRadius: 24 }}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 20 }}>
                  <div>
                    <label className="field-label">💰 Cash in bank</label>
                    <div style={{ position: "relative" }}>
                      <span style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: "var(--muted)", fontWeight: 700 }}>$</span>
                      <input type="number" value={finances.cash} onChange={e => setFinances({ ...finances, cash: +e.target.value || 0 })}
                        className="input-field" style={{ paddingLeft: 32 }} />
                    </div>
                  </div>
                  <div>
                    <label className="field-label">📈 Monthly revenue</label>
                    <div style={{ position: "relative" }}>
                      <span style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: "var(--muted)", fontWeight: 700 }}>$</span>
                      <input type="number" value={finances.revenue} onChange={e => setFinances({ ...finances, revenue: +e.target.value || 0 })}
                        className="input-field" style={{ paddingLeft: 32 }} />
                    </div>
                  </div>
                  <div>
                    <label className="field-label">📉 Monthly expenses</label>
                    <div style={{ position: "relative" }}>
                      <span style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: "var(--muted)", fontWeight: 700 }}>$</span>
                      <input type="number" value={finances.expenses} onChange={e => setFinances({ ...finances, expenses: +e.target.value || 0 })}
                        className="input-field" style={{ paddingLeft: 32 }} />
                    </div>
                  </div>
                </div>

                <motion.button onClick={go} className="btn-primary"
                  style={{ width: "100%", marginTop: 24, fontSize: 16, padding: "18px 36px" }}
                  whileTap={{ scale: 0.98 }}>
                  Calculate my death date →
                </motion.button>
              </motion.div>
            </motion.div>
          )}

          {/* LOADING */}
          {state === "loading" && (
            <motion.div key="ld" className="card" style={{ width: "100%", maxWidth: 460, padding: 36, textAlign: "center" }}
              initial={{ opacity: 0, scale: 0.95, rotate: -1 }} animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.4 }}>
              <motion.span style={{ fontSize: 48, display: "block" }}
                animate={{ rotate: [0, 10, -10, 10, 0] }}
                transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 1 }}>💸</motion.span>
              <h2 style={{ marginTop: 16, fontSize: 20, fontWeight: 700, color: "var(--dark)" }}>
                Analyzing your <span style={{ color: "var(--pink)" }}>finances</span>
              </h2>
              <motion.p key={msg} style={{ marginTop: 8, fontSize: 14, color: "var(--muted)" }}
                initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }}>{msg}</motion.p>
              <div className="progress-track" style={{ marginTop: 24 }}>
                <div className="progress-fill" style={{ width: `${progress}%`, background: "var(--pink)" }} />
              </div>
              <p style={{ marginTop: 8, textAlign: "right", fontSize: 13, color: "var(--muted)", fontFamily: "'JetBrains Mono', monospace" }}>
                {Math.round(progress)}%
              </p>
            </motion.div>
          )}

          {/* RESULTS */}
          {state === "results" && result && (
            <motion.div key="res" style={{ width: "100%", maxWidth: 680 }}
              initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>

              {/* Status + countdown */}
              <motion.div className="card" style={{ padding: 40, textAlign: "center", marginBottom: 20 }}
                initial={{ scale: 0.9, rotate: -2 }} animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.1, type: "spring", stiffness: 200 }}>
                <span style={{ fontSize: 56 }}>{statusEmoji(result.status)}</span>
                <div style={{ marginTop: 8, display: "inline-block", padding: "4px 16px", borderRadius: 8, border: "2px solid", borderColor: statusColor(result.status), background: statusColor(result.status) + "15", fontSize: 13, fontWeight: 700, letterSpacing: "0.1em", color: statusColor(result.status) }}>
                  {statusLabel(result.status)}
                </div>

                {result.monthsLeft <= 900 ? (
                  <>
                    <div style={{ marginTop: 20, fontSize: "clamp(4rem, 12vw, 8rem)", fontWeight: 800, lineHeight: 0.9, letterSpacing: "-0.05em", fontFamily: "'JetBrains Mono', monospace", color: statusColor(result.status) }}>
                      <SpringNum value={result.monthsLeft} />
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: "var(--muted)", marginTop: 4 }}>months left</div>
                  </>
                ) : (
                  <div style={{ marginTop: 20, fontSize: "clamp(2rem, 6vw, 3.5rem)", fontWeight: 800, color: "var(--green)" }}>
                    ∞ Profitable
                  </div>
                )}

                <div style={{ marginTop: 16, display: "flex", justifyContent: "center", gap: 24, flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Burn rate</div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: result.burnRate > 0 ? "var(--pink)" : "var(--green)", fontFamily: "'JetBrains Mono', monospace" }}>
                      {result.burnRate > 0 ? "-" : "+"}$<SpringNum value={Math.abs(result.burnRate)} /><span style={{ fontSize: 14 }}>/mo</span>
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Death date</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: "var(--dark)" }}>{result.deathDate}</div>
                  </div>
                </div>
              </motion.div>

              {/* Roast */}
              <motion.div className="card-flat" style={{ padding: 0, marginBottom: 20, overflow: "hidden" }}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                <div style={{ padding: "16px 24px", borderBottom: "2px solid var(--dark)", background: "var(--pink)", color: "white", fontWeight: 700, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.1em" }}>
                  🔥 Financial Roast
                </div>
                <div style={{ padding: 24 }}>
                  <p style={{ fontSize: 16, lineHeight: 1.7, color: "var(--dark)", fontStyle: "italic" }}>
                    &ldquo;{result.roast}&rdquo;
                  </p>
                </div>
              </motion.div>

              {/* Tips */}
              <motion.div className="card-flat" style={{ padding: 0, marginBottom: 20, overflow: "hidden" }}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
                <div style={{ padding: "16px 24px", borderBottom: "2px solid var(--dark)", background: "var(--green)", color: "white", fontWeight: 700, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.1em" }}>
                  🛡️ Survival Playbook
                </div>
                <div style={{ padding: 24 }}>
                  {result.tips.map((tip, i) => (
                    <motion.div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 14, padding: "12px 0", borderBottom: i < result.tips.length - 1 ? "1px solid rgba(0,0,0,0.08)" : "none" }}
                      initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 + i * 0.1 }}>
                      <span style={{ fontSize: 20, lineHeight: 1 }}>→</span>
                      <span style={{ fontSize: 15, color: "var(--dark)", lineHeight: 1.5 }}>{tip}</span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>

              {/* Actions */}
              <motion.div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>
                <button onClick={share} className="btn-secondary" style={{ flex: 1, minWidth: 140 }}>
                  {copied ? "✅ Copied!" : "📋 Share result"}
                </button>
                <button onClick={reset} className="btn-primary" style={{ flex: 1, minWidth: 140 }}>
                  Recalculate →
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <footer style={{ position: "absolute", bottom: 24 }}>
          <a href="https://x.com/wasss_im" target="_blank" rel="noopener noreferrer"
            style={{ fontSize: 13, color: "var(--muted)", textDecoration: "none", fontWeight: 600 }}>
            Built by @wasss_im
          </a>
        </footer>
      </div>
    </main>
  );
}
