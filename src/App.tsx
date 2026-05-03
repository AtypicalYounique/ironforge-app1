import { useMemo, useRef, useState, type CSSProperties } from "react";
import { BRAND } from "./brand";

const APP_TITLE_PRE = "Is your Solana RPC stack ";
const APP_TITLE_HL = "production ready";
const APP_TITLE_POST = "?";
const APP_TAGLINE =
  "A 7 question audit that maps your Solana traffic profile, routing strategy, firewall posture, and observability needs to the right Ironforge plan tier: free, hobby $49, scale $249, or business $999.";

type SingleQuestion = {
  id: string;
  type: "single";
  label: string;
  options: { text: string; score: number }[];
};
type MultiQuestion = {
  id: string;
  type: "multi";
  label: string;
  options: string[];
  capScore: number;
};
type Question = SingleQuestion | MultiQuestion;

const Q: Question[] = [
  {
    id: "orgType",
    type: "single",
    label: "Which best describes your team today?",
    options: [
      { text: "Solo builder or hobby project", score: 0 },
      { text: "Funded Solana startup or DAO", score: 2 },
      { text: "Production team or enterprise", score: 3 },
    ],
  },
  {
    id: "useCase",
    type: "multi",
    label: "Which Solana workloads do you run? (multi-select, score caps at 3)",
    options: [
      "DeFi protocol",
      "Wallet / mobile app",
      "Trading bot or MEV",
      "NFT marketplace or mint",
      "Gaming or consumer dApp",
      "Indexer or analytics",
      "Validator operator",
      "Other",
    ],
    capScore: 3,
  },
  {
    id: "requestVolume",
    type: "single",
    label: "Monthly Solana RPC requests across all your endpoints?",
    options: [
      { text: "Under 100k (proof of concept)", score: 0 },
      { text: "100k to 1M", score: 1 },
      { text: "1M to 250M", score: 2 },
      { text: "Over 250M", score: 3 },
    ],
  },
  {
    id: "routingNeed",
    type: "single",
    label: "How do you handle RPC failures today?",
    options: [
      { text: "We hit one public RPC and hope it works", score: 0 },
      { text: "We have a try/catch fallback in code", score: 1 },
      { text: "We use a load balancer with sequential failover", score: 2 },
      { text: "We need parallel routing for lowest latency landing", score: 3 },
    ],
  },
  {
    id: "firewallNeed",
    type: "single",
    label: "Do you need to lock down your RPC endpoint by IP, domain, rate, or method?",
    options: [
      { text: "No, we don't expose our RPC publicly", score: 0 },
      { text: "Basic rate limiting would help", score: 1 },
      { text: "Yes, we need IP and domain whitelisting", score: 2 },
      { text: "Yes, full method blocking and per-key quotas for our SDK", score: 3 },
    ],
  },
  {
    id: "observabilityNeed",
    type: "single",
    label: "How deep is your current Solana observability?",
    options: [
      { text: "We tail logs and check status pages", score: 0 },
      { text: "We have basic uptime pings", score: 1 },
      { text: "We track p95 latency and error rate per method", score: 2 },
      { text: "We track CU consumption, priority fees, confirmation rates per program", score: 3 },
    ],
  },
  {
    id: "teamSize",
    type: "single",
    label: "How many engineers will manage Solana infrastructure?",
    options: [
      { text: "Just me", score: 0 },
      { text: "2 to 5", score: 1 },
      { text: "6 to 15", score: 2 },
      { text: "16+", score: 3 },
    ],
  },
];

const MAX_SCORE = 21;

type Answers = {
  orgType?: string;
  useCase: string[];
  requestVolume?: string;
  routingNeed?: string;
  firewallNeed?: string;
  observabilityNeed?: string;
  teamSize?: string;
};

function answerScore(q: Question, answers: Answers): number {
  if (q.type === "single") {
    const v = (answers as any)[q.id] as string | undefined;
    if (!v) return 0;
    const opt = q.options.find((o) => o.text === v);
    return opt ? opt.score : 0;
  }
  const arr = (answers as any)[q.id] as string[] | undefined;
  if (!arr) return 0;
  return Math.min(q.capScore, arr.length);
}

function totalScore(answers: Answers): number {
  let s = 0;
  for (const q of Q) s += answerScore(q, answers);
  return Math.min(MAX_SCORE, s);
}

type Band = { label: string; tone: "good" | "warn" | "bad"; color: string; copy: string };

function band(score: number): Band {
  if (score <= 7)
    return {
      label: "Light fit",
      tone: "good",
      color: "var(--good)",
      copy: "free or hobby plan likely sufficient. Start at ironforge.sanctum.so.",
    };
  if (score <= 14)
    return {
      label: "Strong fit",
      tone: "warn",
      color: "var(--accent-2)",
      copy: "scale $249/mo gives 250M requests, unlimited RPC endpoints, and email support.",
    };
  return {
    label: "Enterprise fit",
    tone: "bad",
    color: "var(--accent)",
    copy: "business $999/mo with 750M requests, RPC Colocation, 99.95% SLA, Slack/Telegram support.",
  };
}

type PlanCard = {
  key: "free" | "hobby" | "scale" | "business";
  name: string;
  price: string;
  quotas: string[];
  cta: { label: string; href: string };
  weight: number;
};

function planCards(answers: Answers, score: number): PlanCard[] {
  const reqQ = Q.find((q) => q.id === "requestVolume") as SingleQuestion;
  const rqIdx = answers.requestVolume
    ? reqQ.options.findIndex((o) => o.text === answers.requestVolume)
    : -1;
  const team = answerScore(Q.find((q) => q.id === "teamSize")!, answers);
  const fw = answerScore(Q.find((q) => q.id === "firewallNeed")!, answers);

  const cards: PlanCard[] = [];

  cards.push({
    key: "free",
    name: "free plan",
    price: "$0/mo",
    quotas: [
      "100k Solana RPC requests per month",
      "2 RPC Endpoints, 1 team member",
      "Analytics, logs, unlimited projects, firewall rules, and alerts",
      "Discord support",
    ],
    cta: { label: "Start free", href: "https://www.ironforge.sanctum.so/load-balancer/projects" },
    weight: score <= 4 && rqIdx <= 1 ? 4 : score <= 6 ? 2 : 0,
  });

  cards.push({
    key: "hobby",
    name: "hobby $49/mo",
    price: "$49/mo",
    quotas: [
      "1M requests, then $3 per million overage",
      "3 RPC Endpoints, 2 team members",
      "Everything in free, Discord support",
    ],
    cta: { label: "Start hobby", href: "https://www.ironforge.sanctum.so/load-balancer/projects" },
    weight: score >= 5 && score <= 9 && rqIdx <= 2 ? 4 : score <= 11 ? 2 : 0,
  });

  cards.push({
    key: "scale",
    name: "scale $249/mo (most popular)",
    price: "$249/mo",
    quotas: [
      "250M requests, then $3 per million overage",
      "Unlimited RPC Endpoints, 10 team members",
      "Everything in hobby plus Email support",
      "Sequential and Parallel RPC Routing, full observability",
    ],
    cta: { label: "Start scale", href: "https://www.ironforge.sanctum.so/load-balancer/projects" },
    weight: (score >= 10 && score <= 14) || rqIdx === 2 ? 4 : score >= 8 ? 2 : 0,
  });

  cards.push({
    key: "business",
    name: "business $999/mo",
    price: "$999/mo",
    quotas: [
      "750M requests, then $3 per million overage",
      "Unlimited RPC Endpoints, 20 team members",
      "RPC Colocation included, 99.95% Reliability SLA",
      "Slack/Telegram support, onboarding support, SOC2 Type 1 + GDPR (coming soon)",
    ],
    cta: { label: "Talk to sales", href: "mailto:sales@ironforge.cloud" },
    weight: score >= 15 || team >= 3 || rqIdx === 3 || fw === 3 ? 4 : 0,
  });

  return cards.sort((a, b) => b.weight - a.weight).slice(0, 2);
}

function brief(answers: Answers, score: number, b: Band, cards: PlanCard[]) {
  const pct = Math.round((score / MAX_SCORE) * 100);
  const lines: string[] = [];
  lines.push("Ironforge · Solana RPC Routing & Observability Readiness");
  lines.push(`Fit score: ${score} / ${MAX_SCORE} (${pct}%) · ${b.label}`);
  lines.push(`Recommendation: ${b.copy}`);
  lines.push("");
  lines.push("Profile:");
  for (const q of Q) {
    if (q.type === "single") {
      const v = (answers as any)[q.id];
      if (v) lines.push(`  - ${q.label.replace(/\?$/, "")}: ${v}`);
    } else {
      const arr = (answers as any)[q.id] as string[] | undefined;
      if (arr && arr.length) lines.push(`  - ${q.label.replace(/\(.*\)$/, "").trim()}: ${arr.join(", ")}`);
    }
  }
  lines.push("");
  lines.push("Top plan recommendations:");
  cards.forEach((c, i) => {
    lines.push(`  ${i + 1}. ${c.name} (${c.price})`);
    c.quotas.forEach((q) => lines.push(`     · ${q}`));
  });
  lines.push("");
  lines.push(
    "What this suggests: directional plan fit based on your inputs, not a measurement of your real Ironforge bill."
  );
  lines.push(
    "Useful next step: open a free workspace at ironforge.sanctum.so, point one Solana RPC endpoint at your top method, and read the request and CU report after 7 days."
  );
  return lines.join("\n");
}

export default function App() {
  const [answers, setAnswers] = useState<Answers>({ useCase: [] });
  const [showResult, setShowResult] = useState(false);
  const [toast, setToast] = useState(false);
  const resultRef = useRef<HTMLDivElement | null>(null);

  const setSingle = (id: string, v: string) =>
    setAnswers((a) => ({ ...a, [id]: v }));
  const toggleMulti = (id: string, v: string) =>
    setAnswers((a) => {
      const cur = ((a as any)[id] as string[]) || [];
      const next = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
      return { ...a, [id]: next };
    });

  const allAnswered = Q.every((q) => {
    if (q.type === "single") return !!(answers as any)[q.id];
    const arr = (answers as any)[q.id] as string[] | undefined;
    return !!arr && arr.length > 0;
  });

  const score = useMemo(() => totalScore(answers), [answers]);
  const pct = useMemo(() => Math.round((score / MAX_SCORE) * 100), [score]);
  const b = useMemo(() => band(score), [score]);
  const cards = useMemo(() => planCards(answers, score), [answers, score]);

  const onGenerate = () => {
    setShowResult(true);
    setTimeout(
      () => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      50
    );
  };

  const onCopy = async () => {
    const text = brief(answers, score, b, cards);
    try {
      await navigator.clipboard.writeText(text);
      setToast(true);
      setTimeout(() => setToast(false), 1600);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setToast(true);
      setTimeout(() => setToast(false), 1600);
    }
  };

  const reset = () => {
    setAnswers({ useCase: [] });
    setShowResult(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const ringStyle: CSSProperties = {
    ["--score" as any]: pct,
    ["--ring-color" as any]: b.color,
  };

  const answeredCount = Q.filter((q) => {
    if (q.type === "single") return !!(answers as any)[q.id];
    const arr = (answers as any)[q.id] as string[] | undefined;
    return !!arr && arr.length > 0;
  }).length;

  return (
    <div className="wrap">
      <header className="brand-bar">
        <a
          href={BRAND.homepage}
          target="_blank"
          rel="noopener noreferrer"
          className="brand-logo"
          aria-label={BRAND.company}
          dangerouslySetInnerHTML={{ __html: BRAND.logoSvg }}
        />
        <span className="brand-chip">Independent audit</span>
      </header>
      <div className="eyebrow">For Solana teams evaluating Ironforge · 7 question audit</div>
      <h1>
        {APP_TITLE_PRE}
        <span className="hl">{APP_TITLE_HL}</span>
        {APP_TITLE_POST}
      </h1>
      <p className="lede">{APP_TAGLINE}</p>

      <div className="card form-card">
        {Q.map((q) => (
          <div key={q.id} style={{ marginBottom: 16 }}>
            <label>{q.label}</label>
            <div className="pillgroup">
              {q.type === "single"
                ? q.options.map((opt) => (
                    <button
                      key={opt.text}
                      className={
                        "pill " + ((answers as any)[q.id] === opt.text ? "active" : "")
                      }
                      onClick={() => setSingle(q.id, opt.text)}
                      type="button"
                    >
                      {opt.text}
                    </button>
                  ))
                : q.options.map((opt) => {
                    const arr = ((answers as any)[q.id] as string[]) || [];
                    const active = arr.includes(opt);
                    return (
                      <button
                        key={opt}
                        className={"pill " + (active ? "active" : "")}
                        onClick={() => toggleMulti(q.id, opt)}
                        type="button"
                      >
                        {opt}
                      </button>
                    );
                  })}
            </div>
            {q.type === "multi" && (
              <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 6 }}>
                {((answers as any)[q.id] as string[] | undefined)?.length || 0} selected · score caps at {q.capScore}
              </div>
            )}
          </div>
        ))}

        <div
          style={{
            display: "flex",
            gap: 10,
            marginTop: 14,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <button
            className="btn"
            disabled={!allAnswered}
            onClick={onGenerate}
            style={{
              opacity: allAnswered ? 1 : 0.45,
              cursor: allAnswered ? "pointer" : "not-allowed",
            }}
          >
            Generate audit
          </button>
          <button className="btn secondary" onClick={reset}>
            Reset
          </button>
          <span style={{ color: "var(--muted)", fontSize: 12 }}>
            {allAnswered ? "Ready." : `${answeredCount}/${Q.length} answered`}
          </span>
        </div>
      </div>

      {showResult && allAnswered && (
        <div ref={resultRef}>
          <div className="pdf-date">
            Generated{" "}
            {new Date().toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </div>

          <div className="card">
            <h2>Your inputs</h2>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 6,
                fontSize: 14,
                lineHeight: 1.6,
              }}
            >
              {Q.map((q) => {
                if (q.type === "single") {
                  const v = (answers as any)[q.id];
                  return v ? (
                    <div key={q.id}>
                      <strong>{q.label.replace(/\?$/, "")}:</strong> {v}
                    </div>
                  ) : null;
                }
                const arr = ((answers as any)[q.id] as string[]) || [];
                if (!arr.length) return null;
                return (
                  <div key={q.id}>
                    <strong>{q.label.replace(/\(.*\)$/, "").trim()}:</strong> {arr.join(", ")}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="score-block">
              <div className="score-ring" style={ringStyle}>
                <div>{score}</div>
              </div>
              <div>
                <div className={"tag " + b.tone}>{b.label}</div>
                <h2 style={{ marginTop: 8 }}>
                  Your Ironforge fit score: {score} / {MAX_SCORE}
                </h2>
                <div style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.5 }}>
                  {b.copy} Higher means more of Ironforge's surface (Sequential and Parallel RPC Routing, Firewall Rules, Incident Management Alerts, In-depth Observability, Transactions Monitoring) maps onto Solana problems you already have.
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <h2>Top plan recommendations</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {cards.map((c) => (
                <div
                  key={c.key}
                  style={{
                    border: "1px solid rgba(167, 139, 250, 0.25)",
                    borderRadius: 13,
                    padding: 16,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                      flexWrap: "wrap",
                      gap: 8,
                    }}
                  >
                    <strong style={{ fontSize: 18 }}>{c.name}</strong>
                    <span className="num">{c.price}</span>
                  </div>
                  <ul className="ticks" style={{ marginTop: 10 }}>
                    {c.quotas.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                  <div style={{ marginTop: 10 }}>
                    <a
                      className="btn"
                      href={c.cta.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ textDecoration: "none", display: "inline-block" }}
                    >
                      {c.cta.label}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="row">
            <div className="card tight">
              <h2>What this suggests</h2>
              <div style={{ color: "#cdd3df", fontSize: 14, lineHeight: 1.6 }}>
                Where Ironforge's Solana-only surface (Sequential RPC Routing, Parallel RPC Routing, Firewall Rules, Incident Management Alerts, In-depth Observability, Transactions Monitoring, RPC Colocation on business) maps onto problems your team already has. The flat $3 per million overage rate keeps modeling simple even when traffic spikes during a Jupiter aggregator run, a Jito bundle competition, or an NFT mint.
              </div>
            </div>
            <div className="card tight">
              <h2>What this does not prove</h2>
              <div style={{ color: "#cdd3df", fontSize: 14, lineHeight: 1.6 }}>
                That Ironforge is cheaper on absolute dollars than your current Solana RPC vendor, that Parallel RPC Routing is required for your latency budget, or that RPC Colocation is justified at your traffic. Run a side-by-side proof of concept against your top getProgramAccounts and sendTransaction methods before committing.
              </div>
            </div>
          </div>

          <div className="card">
            <h2>Questions worth asking next</h2>
            <ul className="ticks">
              <li>What share of our monthly Solana RPC requests would land on getAccountInfo, getTransaction, getSignaturesForAddress, and getProgramAccounts with memcmp filters?</li>
              <li>Do we exceed the scale plan's 250M monthly request ceiling, where overage at $3 per million starts adding up?</li>
              <li>Is our worst case latency budget tight enough that Parallel RPC Routing (3 RPCs raced, 3x request consumption) is worth the extra spend?</li>
              <li>Do we need 99.95% Reliability SLA, RPC Colocation, and Slack/Telegram support, which would push us to business $999/mo regardless of volume?</li>
              <li>Are we tracking CU consumption and priority fees per program in micro-lamports per CU, or only request count and HTTP status codes?</li>
            </ul>
          </div>

          <div className="card actions-card">
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button className="btn" onClick={onCopy}>
                Copy this brief
              </button>
              <button className="btn secondary" onClick={() => window.print()}>
                Print to PDF
              </button>
              <button className="btn secondary" onClick={reset}>
                Run again with new inputs
              </button>
            </div>
          </div>

          <div className="pdf-footer print-only">
            An independent tool by Ryan Lacerda. Not affiliated with Ironforge. Visit ironforge at https://www.ironforge.sanctum.so.
          </div>
        </div>
      )}

      <div className="footer-note">
        Built around Ironforge's publicly documented surface: Solana-only RPC platform, Sequential and Parallel RPC Routing, Firewall Rules with rate limiting, IP/domain whitelisting, and method blocking, In-depth Observability with RPS charts and p50/p95/p99 latency, Transactions Monitoring on CU consumption and priority fees, Incident Management Alerts, RPC Colocation on business. Plan tiers free $0 (100k req, 2 endpoints, 1 seat), hobby $49 (1M req, 3 endpoints, 2 seats), scale $249 (250M req, unlimited endpoints, 10 seats), business $999 (750M req, unlimited endpoints, 20 seats, 99.95% SLA). Overage flat at $3 per million. This is a directional audit, not a measurement of your real workload.
        <div className="branding">Built as a value-first artifact. No accounts, no data collected, runs locally in your browser.</div>
      </div>

      <footer className="attribution">{BRAND.attribution}</footer>

      <div className={"toast " + (toast ? "show" : "")}>Brief copied to clipboard</div>
    </div>
  );
}
