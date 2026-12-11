import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";

// ─── CONFIGURE YOUR REPORTS HERE ─────────────────────────────────────────────
// Each entry maps to a folder on your server.
// `path` must match the folder name where the Allure report is served.
// The app will fetch `/<path>/widgets/summary.json` for live stats.
// `dataPath` (optional) is where the Allure 2 JSON for stats/PDF lives when it
// isn't `path` — Allure 3 reports keep it in `<path>/allure2-data`
// (see scripts/migrate-to-allure3.mjs).
// `color` drives the accent bar and button for that card.
// ─────────────────────────────────────────────────────────────────────────────
const REPORTS = [
  {
    id: 1,
    company: "AutoChek",
    name: "Loan Flow – All 3 Job Types",
    path: "ConditionalOffersIssue",
    category: "api",
    description: "Loan flow covering the end-to-end process across all three job types.",
  },
  {
    id: 2,
    company: "AutoChek",
    name: "Autochek – All APIs Automation",
    path: "All-APIs-report",
    dataPath: "All-APIs-report/allure2-data",
    category: "api",
    description: "End-to-end API automation test results covering all Autochek APIs.",
  },
  {
    id: 3,
    company: "Online Sales",
    name: "Ads Campaign Flow – 83 Scen.",
    path: "OnlineSales",
    category: "web",
    description: "Complete flow covering the Ads Campaign process.",
  },
  {
    id: 4,
    company: "Hafnia",
    name: "Hafnia - All APIs Automation",
    path: "Hafnia",
    dataPath: "Hafnia/allure2-data",
    category: "api",
    description: "Complete API automation test results covering all Hafnia APIs.",
  },
  {
    id: 5,
    company: "Sacred Groves",
    name: "SG - Website Automation",
    path: "SacredGroves",
    category: "web",
    description: "Full Website Test Automation & Functional Validation Results",
  },
  {
    id: 6,
    company: "Blue Elephants",
    name: "Website Auth - 10 Websites",
    path: "BlueElephants",
    category: "web",
    description: "Authentication testing results covering login and access validation across 10 websites.",
  },
  {
    id: 7,
    company: "FlexiQuote",
    name: "Web E2E Automation",
    path: "FlexiQuote",
    category: "web",
    description: "End-to-end web automation across CSR, User, and Admin role flows.",
  },
  {
    id: 8,
    company: "Capital Now",
    name: "Mobile Testing Journey",
    path: "Capital Now",
    category: "mobile",
    description: "End-to-end mobile test results covering all major user journeys.",
  },
  {
    id: 9,
    company: "Titan",
    name: "Mobile Automation Report",
    path: "Titan",
    category: "mobile",
    description: "Automated end-to-end test results across Titan mobile app user flows.",
  },
  {
    id: 10,
    kind: "jmeter",
    company: "IPAC",
    name: "Load Test – Social APIs (15k)",
    path: "IPAC",
    category: "load",
    description: "JMeter load test across all core APIs - 5.8M samples, 2.73% error rate.",
    date: "2025-04-28",
  },
  {
    id: 11,
    kind: "jmeter",
    company: "JM Financial",
    name: "Load Test – Trading APIs",
    path: "JMFL",
    category: "load",
    description: "JMeter load test across trading, and market-data APIs - 2.6M samples, 9.23% error rate.",
    date: "2026-02-14",
  },
  {
    id: 12,
    kind: "jmeter",
    company: "STRIVE-Blue Elephants",
    name: "Load Test – Training APIs",
    path: "Blue Elephants LT",
    category: "load",
    description: "JMeter load test across training, video, and AI question APIs - 85K samples, 1.83% error rate.",
    date: "2026-09-03",
  },
  {
    id: 13,
    kind: "jmeter",
    company: "SIT-eDOC-Blue Elephants",
    name: "Load Test – Training APIs",
    path: "SIT-eDOC - Blue Elephants",
    category: "load",
    description: "JMeter load test across training, video, and AI question APIs - 85K samples, 1.83% error rate.",
    date: "2026-09-03",
  },
  {
    id: 14,
    company: "sarvam",
    name: "Sarvam AI – Web Automation",
    path: "Sarvam-AllureReport",
    category: "web",
    description: "Automated end-to-end testing across Sarvam AI web application user flows.",
  },
];

// A report is an Allure report unless it says otherwise. JMeter dashboards expose
// a `statistics.json` (with a "Total" row) instead of Allure's widgets/summary.json.
const kindOf = (r) => r.kind ?? "allure";

// Automation categories: one tab + one page section each, in this order.
// Every report's `category` must be one of these ids. `color` drives that
// category's cards: hover glow, accent bar, company badge, Open Report button,
// download menu and the PDF export.
const CATEGORIES = [
  { id: "web",    label: "Web Automation",    color: "#0E7C7B", icon: "M3 4h18v12H3zM8 20h8M12 16v4" },
  { id: "api",    label: "API Automation",    color: "#2E7D32", icon: "M8 6l-6 6 6 6M16 6l6 6-6 6" },
  { id: "mobile", label: "Mobile Automation", color: "#6A3FA0", icon: "M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM11 18h2" },
  { id: "load",   label: "Load Testing",      color: "#B23A48", icon: "M3 3v18h18M7 15l4-4 3 3 6-7" },
];
const sectionId = (catId) => `section-${catId}`;

// Each report takes its colour from its category.
for (const r of REPORTS) {
  const cat = CATEGORIES.find(c => c.id === r.category);
  if (!cat) throw new Error(`Report "${r.name}" has unknown category "${r.category}"`);
  r.color = cat.color;
}
// ─────────────────────────────────────────────────────────────────────────────

// ── Inline SVG logos (replace src attrs with your real image imports if needed)
const PCLogoSVG = () => (
  <img
    src="https://cdn.prod.website-files.com/64afb26dde3a7b4d2e104692/6a473117cae8a69f99743f2a_Frugal-Logo-1.png"
    alt="FT Automation Runs"
    width="200"
    height="50"
    style={{ objectFit: "contain" }}
  />
);

const AllureLogoSVG = () => (
  <img
    src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR1Jeuz6k23eO5feHb7tLxqCBTT_DkeZuRoeFTu7Pjil26WCcDs3K4NUOKT&s=10"
    alt="Allure"
    width="22"
    height="22"
    style={{ objectFit: "contain" }}
  />
);

// ── Skeleton shimmer for loading state
function MetricsSkeleton() {
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(4, 1fr)",
      gap: 6,
      marginBottom: 20,
    }}>
      {[0,1,2,3].map(i => (
        <div key={i} style={{
          height: 56,
          borderRadius: 8,
          background: "linear-gradient(90deg, #f1f5f9 25%, #e8edf3 50%, #f1f5f9 75%)",
          backgroundSize: "200% 100%",
          animation: "shimmer 1.4s infinite",
        }} />
      ))}
    </div>
  );
}

// ── Single metric box
function Metric({ value, label, bg, valueColor, borderColor }) {
  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      padding: "8px 4px",
      borderRadius: 8,
      border: `1px solid ${borderColor}`,
      background: bg,
    }}>
      <span style={{
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: "1.1rem",
        fontWeight: 700,
        color: valueColor,
        lineHeight: 1,
      }}>{value}</span>
      <span style={{
        fontSize: ".52rem",
        fontWeight: 600,
        letterSpacing: ".06em",
        textTransform: "uppercase",
        color: "#64748b",
        textAlign: "center",
      }}>{label}</span>
    </div>
  );
}

// Compact number: 5804660 → "5.8M", 15001 → "15K", 640 → "640"
const compact = (n) =>
  n == null ? "0"
  : n >= 1e6 ? (n / 1e6).toFixed(1) + "M"
  : n >= 1e3 ? (n / 1e3).toFixed(0) + "K"
  : String(Math.round(n));

const menuItemStyle = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  width: "100%",
  padding: "8px 10px",
  background: "transparent",
  border: "none",
  borderRadius: 7,
  color: "#0f172a",
  fontFamily: "'Inter', sans-serif",
  fontSize: ".74rem",
  fontWeight: 500,
  textAlign: "left",
  textDecoration: "none",
  whiteSpace: "nowrap",
  cursor: "pointer",
  boxSizing: "border-box",
  transition: "background .15s",
};

// ── Report card
function ReportCard({ report, index, visible, stats, reportDate }) {
  const handleOpen = (e) => {
    e.stopPropagation();
    window.open(`/${report.path}/index.html`, "_blank", "noopener,noreferrer");
  };

  const [pdfBusy, setPdfBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Close the download menu on any click outside it, or on Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (e) => { if (!menuRef.current?.contains(e.target)) setMenuOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const handlePdf = async (e) => {
    e.stopPropagation();
    setMenuOpen(false);
    if (pdfBusy) return;
    setPdfBusy(true);
    try {
      const { downloadReportPdf } = await import("./reportPdf.js");
      await downloadReportPdf(report, kindOf(report));
    } catch (err) {
      console.error(err);
      alert(`Couldn't create the PDF for "${report.name}".\n${err.message}`);
    } finally {
      setPdfBusy(false);
    }
  };

  const total = stats && !stats.jmeter
    ? (stats.total ?? stats.passed + stats.failed + (stats.broken ?? 0) + (stats.skipped ?? 0))
    : 0;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleOpen}
      onKeyDown={e => (e.key === "Enter" || e.key === " ") && handleOpen(e)}
      style={{
        position: "relative",
        background: "#ffffff",
        border: "1px solid rgba(15,23,42,0.09)",
        borderRadius: 16,
        overflow: "hidden",
        cursor: "pointer",
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(18px)",
        transition: `opacity .4s ease ${index * 70}ms, transform .4s ease ${index * 70}ms, border-color .2s, box-shadow .25s`,
        outline: "none",
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = "rgba(15,23,42,0.18)";
        e.currentTarget.style.boxShadow = `0 8px 32px rgba(15,23,42,0.10), 0 0 40px ${report.color}1a`;
        e.currentTarget.style.transform = "translateY(-3px)";
        e.currentTarget.querySelector(".accent-bar").style.opacity = "1";
        e.currentTarget.querySelector(".card-btn").style.transform = "scale(1.03)";
        e.currentTarget.querySelector(".card-btn").style.boxShadow = `0 4px 16px ${report.color}66`;
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = "rgba(15,23,42,0.09)";
        e.currentTarget.style.boxShadow = "none";
        e.currentTarget.style.transform = visible ? "translateY(0)" : "translateY(18px)";
        e.currentTarget.querySelector(".accent-bar").style.opacity = "0";
        e.currentTarget.querySelector(".card-btn").style.transform = "scale(1)";
        e.currentTarget.querySelector(".card-btn").style.boxShadow = "none";
      }}
    >
      {/* Accent bar */}
      <div className="accent-bar" style={{
        height: 3,
        background: report.color,
        opacity: 0,
        transition: "opacity .25s ease",
      }} />

      <div style={{ padding: 20 }}>
        {/* Company + name + description */}
        <div style={{ marginBottom: 14 }}>
          <span style={{
            display: "inline-block",
            fontSize: ".58rem",
            fontWeight: 700,
            letterSpacing: ".1em",
            textTransform: "uppercase",
            color: report.color,
            background: "#fff",
            border: `1px solid ${report.color}33`,
            borderRadius: 99,
            padding: "2px 8px",
            marginBottom: 8,
          }}>{report.company}</span>
          <div style={{
            fontSize: "1.05rem",
            fontWeight: 700,
            letterSpacing: "-.02em",
            color: "#0f172a",
            lineHeight: 1.25,
          }}>{report.name}</div>
          <div style={{
            fontSize: ".72rem",
            color: "#64748b",
            marginTop: 4,
            lineHeight: 1.4,
          }}>{report.description}</div>
        </div>

        {/* Metrics */}
        {stats ? (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 6,
            marginBottom: 20,
          }}>
            {stats.jmeter ? (
              <>
                <Metric value={compact(stats.samples)} label="Samples" bg="rgba(100,116,139,0.06)" valueColor="#64748b" borderColor="rgba(15,23,42,0.09)" />
                <Metric
                  value={`${(stats.errorPct ?? 0).toFixed(2)}%`}
                  label="Errors"
                  bg={stats.errorPct > 5 ? "rgba(239,68,68,0.08)" : stats.errorPct > 1 ? "rgba(245,158,11,0.08)" : "rgba(16,185,129,0.08)"}
                  valueColor={stats.errorPct > 5 ? "#dc2626" : stats.errorPct > 1 ? "#d97706" : "#0f9d63"}
                  borderColor={stats.errorPct > 5 ? "rgba(239,68,68,0.18)" : stats.errorPct > 1 ? "rgba(245,158,11,0.18)" : "rgba(16,185,129,0.18)"}
                />
                <Metric value={`${(stats.meanResTime / 1000).toFixed(2)}s`} label="Avg Resp" bg="rgba(100,116,139,0.06)" valueColor="#64748b" borderColor="rgba(15,23,42,0.09)" />
                <Metric value={compact(stats.throughput)} label="Req/sec" bg="rgba(37,99,235,0.08)" valueColor="#2563eb" borderColor="rgba(37,99,235,0.18)" />
              </>
            ) : (
              <>
                <Metric value={total}         label="Total"   bg="rgba(100,116,139,0.06)" valueColor="#64748b"  borderColor="rgba(15,23,42,0.09)" />
                <Metric value={stats.passed}  label="Passed"  bg="rgba(16,185,129,0.08)"  valueColor="#0f9d63"  borderColor="rgba(16,185,129,0.18)" />
                <Metric value={stats.failed}  label="Failed"  bg="rgba(239,68,68,0.08)"   valueColor="#dc2626"  borderColor="rgba(239,68,68,0.18)" />
                <Metric value={stats.broken ?? 0} label="Broken" bg="rgba(245,158,11,0.08)" valueColor="#d97706" borderColor="rgba(245,158,11,0.18)" />
              </>
            )}
          </div>
        ) : (
          <MetricsSkeleton />
        )}

        {/* Footer */}
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          paddingTop: 16,
          borderTop: "1px solid rgba(15,23,42,0.09)",
        }}>
          {reportDate ? (
            <span style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: ".68rem",
              fontWeight: 500,
              color: "#475569",
              whiteSpace: "nowrap",
            }}>
              {new Date(reportDate).toLocaleDateString("en-US", {
                day: "2-digit", month: "short", year: "numeric",
              })}
            </span>
          ) : <span />}

          <div ref={menuRef} style={{ position: "relative", display: "flex", alignItems: "stretch", gap: 8 }}>
          {/* Download menu: anchored to this group's right edge (the card's inner
              padding edge) and opening upward, so it never leaves the card. */}
          {menuOpen && (
            <div
              role="menu"
              onClick={e => e.stopPropagation()}
              onKeyDown={e => e.stopPropagation()}
              style={{
                position: "absolute",
                right: 0,
                bottom: "calc(100% + 8px)",
                zIndex: 5,
                minWidth: 180,
                padding: 4,
                background: "#fff",
                border: "1px solid rgba(15,23,42,0.12)",
                borderRadius: 10,
                boxShadow: "0 10px 28px rgba(15,23,42,0.14)",
                animation: "menuIn .14s ease-out",
              }}
            >
              {/* PDF summary built in the browser from the report's JSON (see reportPdf.js) */}
              <button role="menuitem" onClick={handlePdf} style={menuItemStyle}
                onMouseEnter={e => { e.currentTarget.style.background = `${report.color}12`; }}
                onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={report.color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14,2 14,8 20,8"/>
                  <line x1="8" y1="13" x2="16" y2="13"/>
                  <line x1="8" y1="17" x2="13" y2="17"/>
                </svg>
                Download PDF
              </button>
              {/* Full report folder, zipped at build time (see vite.config.js) */}
              <a role="menuitem" href={`/${encodeURIComponent(report.path)}.zip`} download={`${report.company} - ${report.name}.zip`}
                onClick={e => { e.stopPropagation(); setMenuOpen(false); }}
                style={menuItemStyle}
                onMouseEnter={e => { e.currentTarget.style.background = `${report.color}12`; }}
                onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={report.color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 8v13H3V8"/>
                  <rect x="1" y="3" width="22" height="5" rx="1"/>
                  <line x1="10" y1="12" x2="14" y2="12"/>
                </svg>
                Download Report
              </a>
            </div>
          )}

          <button
            onClick={e => { e.stopPropagation(); if (!pdfBusy) setMenuOpen(o => !o); }}
            onKeyDown={e => e.stopPropagation()}
            disabled={pdfBusy}
            title={pdfBusy ? "Preparing PDF…" : "Download"}
            aria-label={`Download options for ${report.name}`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 34,
              background: "#fff",
              color: report.color,
              borderRadius: 8,
              border: `1px solid ${report.color}55`,
              flexShrink: 0,
              cursor: pdfBusy ? "wait" : "pointer",
              transition: "background .15s",
            }}
            onMouseEnter={e => { e.currentTarget.style.background = `${report.color}12`; }}
            onMouseLeave={e => { e.currentTarget.style.background = "#fff"; }}
          >
            {pdfBusy ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ animation: "spin .8s linear infinite" }}>
                <path d="M21 12a9 9 0 1 1-9-9"/>
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7,10 12,15 17,10"/>
                <line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
            )}
          </button>

          <button
            className="card-btn"
            onClick={handleOpen}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: report.color,
              color: "#fff",
              fontFamily: "'Inter', sans-serif",
              fontSize: ".7rem",
              fontWeight: 600,
              letterSpacing: ".02em",
              padding: "8px 14px",
              borderRadius: 8,
              border: "none",
              flexShrink: 0,
              cursor: "pointer",
              transition: "transform .15s, box-shadow .2s",
            }}
          >
            Open Report
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
              <polyline points="15,3 21,3 21,9"/>
              <line x1="10" y1="14" x2="21" y2="3"/>
            </svg>
          </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Calendar day button
function CalDay({ date, isToday, isSelected, onClick }) {
  const [hov, setHov] = useState(false);
  if (!date) return <span style={{ aspectRatio: 1 }} />;
  return (
    <button
      onClick={() => onClick(date)}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        aspectRatio: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: isSelected ? "#13a538" : hov ? "#f1f5f9" : "transparent",
        border: "none",
        borderRadius: 8,
        color: isSelected ? "#fff" : isToday ? "#0d7a2b" : "#0f172a",
        fontFamily: "'Inter', sans-serif",
        fontSize: ".74rem",
        fontWeight: isToday ? 700 : 400,
        cursor: "pointer",
        transition: "background .15s, color .15s",
      }}
    >{date.getDate()}</button>
  );
}

// ── Main App
export default function App() {
  const [visible, setVisible]         = useState(false);
  const [search, setSearch]           = useState("");
  const [dateFrom, setDateFrom]       = useState("");
  const [dateTo, setDateTo]           = useState("");
  const [reportData, setReportData]   = useState({});
  const [calOpen, setCalOpen]         = useState(false);
  const [activePreset, setActivePreset] = useState(null);
  const [calMonth, setCalMonth]       = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const calRef = useRef(null);
  const [activeCat, setActiveCat]     = useState(CATEGORIES[0].id);
  // While a tab click is smooth-scrolling, ignore scroll-spy updates so the
  // sections scrolled past don't steal the highlight from the clicked tab.
  const scrollLockRef = useRef(false);
  const lockTimerRef  = useRef(null);

  // Entrance animation
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 60);
    return () => clearTimeout(t);
  }, []);

  // Close calendar on outside click
  useEffect(() => {
    if (!calOpen) return;
    const fn = (e) => { if (calRef.current && !calRef.current.contains(e.target)) setCalOpen(false); };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, [calOpen]);

  // Fetch live stats for each report (Allure: widgets/summary.json, JMeter: statistics.json)
  useEffect(() => {
    REPORTS.forEach(report => {
      const set = (stats, date) =>
        setReportData(prev => ({ ...prev, [report.id]: { stats, date } }));

      if (kindOf(report) === "jmeter") {
        fetch(`/${report.path}/statistics.json`)
          .then(r => r.json())
          .then(data => {
            const t = data.Total ?? data.total;
            set(
              t
                ? {
                    jmeter: true,
                    samples: t.sampleCount,
                    errorPct: t.errorPct,
                    meanResTime: t.meanResTime,
                    throughput: t.throughput,
                  }
                : null,
              report.date ?? null,
            );
          })
          .catch(() => set(null, report.date ?? null));
        return;
      }

      fetch(`/${report.dataPath ?? report.path}/widgets/summary.json`)
        .then(r => r.json())
        .then(data => set(data.statistic, data.time?.stop ?? report.date ?? null))
        .catch(() => set(null, report.date ?? null));
    });
  }, []);

  // Helpers
  const toISO = (d) =>
    `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;

  const todayISO = toISO(new Date());
  const hasDateFilter = dateFrom || dateTo;

  const clearDate = () => { setDateFrom(""); setDateTo(""); setActivePreset(null); };

  const applyPreset = (preset) => {
    const today = new Date();
    if (preset === "today") {
      const iso = toISO(today); setDateFrom(iso); setDateTo(iso);
    } else if (preset === "week") {
      const wStart = new Date(today); wStart.setDate(today.getDate() - today.getDay());
      const lwStart = new Date(wStart); lwStart.setDate(wStart.getDate() - 7);
      const lwEnd   = new Date(wStart); lwEnd.setDate(wStart.getDate() - 1);
      setDateFrom(toISO(lwStart)); setDateTo(toISO(lwEnd));
    } else if (preset === "month") {
      const lmStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const lmEnd   = new Date(today.getFullYear(), today.getMonth(), 0);
      setDateFrom(toISO(lmStart)); setDateTo(toISO(lmEnd));
    }
    setActivePreset(preset);
    setCalOpen(false);
  };

  const selectDay = (date) => {
    const iso = toISO(date);
    setDateFrom(iso); setDateTo(iso);
    setActivePreset(null);
    setCalOpen(false);
  };

  // Calendar days grid
  const calDays = (() => {
    const y = calMonth.getFullYear(), m = calMonth.getMonth();
    const offset = new Date(y, m, 1).getDay();
    const dim    = new Date(y, m + 1, 0).getDate();
    return [
      ...Array.from({ length: offset }, () => null),
      ...Array.from({ length: dim }, (_, i) => new Date(y, m, i + 1)),
    ];
  })();

  const monthLabel = calMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  // Filtered + sorted reports
  const displayed = REPORTS.filter(r => {
    const q = search.toLowerCase();
    if (!r.name.toLowerCase().includes(q) && !(r.company ?? "").toLowerCase().includes(q)) return false;
    const date = reportData[r.id]?.date;
    if (dateFrom && (!date || new Date(date) < new Date(dateFrom))) return false;
    if (dateTo   && (!date || new Date(date) > new Date(`${dateTo}T23:59:59.999`))) return false;
    return true;
  }).sort((a, b) => {
    // Dates can be numeric timestamps (Allure) or ISO strings (JMeter) — coerce both.
    const t = (d) => (d ? new Date(d).getTime() : 0);
    return t(reportData[b.id]?.date) - t(reportData[a.id]?.date);
  });

  // Split the filtered reports into one group per category.
  const byCategory = CATEGORIES.map(c => ({ ...c, items: displayed.filter(r => r.category === c.id) }));

  // Which sections are currently rendered (changes with search/date filters).
  const sectionsKey = byCategory.filter(c => c.items.length).map(c => c.id).join(",");

  // If a filter hides the highlighted category, highlight the first category
  // that still has reports instead.
  const shownCat = byCategory.some(c => c.id === activeCat && c.items.length)
    ? activeCat
    : (byCategory.find(c => c.items.length)?.id ?? activeCat);

  // Highlight the tab of the section currently in view while the user scrolls.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (scrollLockRef.current) return;
        const hit = entries.filter(e => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActiveCat(hit.target.dataset.cat);
      },
      // A section counts as "current" once its top passes just under the sticky tabs.
      { rootMargin: "-90px 0px -60% 0px" },
    );
    CATEGORIES.forEach(c => {
      const el = document.getElementById(sectionId(c.id));
      if (el) observer.observe(el);
    });

    // The last section is often too short to ever scroll up under the tabs, so
    // once the page is scrolled to the bottom, highlight the last section.
    const rendered = sectionsKey ? sectionsKey.split(",") : [];
    const onScroll = () => {
      if (scrollLockRef.current || !rendered.length) return;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) setActiveCat(rendered[rendered.length - 1]);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
    // Re-observe only when the set of rendered sections changes (search/date filters).
  }, [sectionsKey]);

  // Tab click → smooth-scroll to that category's section.
  const goToCategory = (catId) => {
    setActiveCat(catId);
    scrollLockRef.current = true;
    // Release the lock when scrolling stops (scrollend), with a timeout fallback
    // for browsers without scrollend or when the page is already in place.
    // A quick second click cancels the first click's pending release.
    lockTimerRef.current?.();
    let timer;
    const release = () => {
      clearTimeout(timer);
      window.removeEventListener("scrollend", release);
      scrollLockRef.current = false;
      lockTimerRef.current = null;
    };
    const cancel = () => {
      clearTimeout(timer);
      window.removeEventListener("scrollend", release);
    };
    lockTimerRef.current = cancel;
    window.addEventListener("scrollend", release);
    timer = setTimeout(release, 1000);
    document.getElementById(sectionId(catId))?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // ── Shared tokens
  const border = "1px solid rgba(15,23,42,0.09)";

  // One titled category section (label + count + card grid), the target of its
  // tab. Plain function, not a component, so ReportCard identity is stable
  // across renders. `indexOffset` keeps the entrance animation cascading
  // across all sections.
  const renderSection = (catId, title, items, indexOffset) =>
    items.length === 0 ? null : (
      <section key={catId} id={sectionId(catId)} data-cat={catId} style={{ marginBottom: 36, scrollMarginTop: 80 }}>
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          fontSize: ".78rem",
          fontWeight: 800,
          letterSpacing: ".12em",
          textTransform: "uppercase",
          color: "#0f172a",
          marginBottom: 20,
          animation: "fadeDown .5s .12s ease both",
        }}>
          <span>{title}</span>
          <span style={{ color: "#334155", letterSpacing: "0" }}>{items.length}</span>
        </div>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))",
          gap: 16,
        }}>
          {items.map((report, i) => (
            <ReportCard
              key={report.id}
              report={report}
              index={indexOffset + i}
              visible={visible}
              stats={reportData[report.id]?.stats ?? null}
              reportDate={reportData[report.id]?.date ?? null}
            />
          ))}
        </div>
      </section>
    );

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          background: #ffffff;
          color: #0f172a;
          font-family: 'Inter', system-ui, sans-serif;
          min-height: 100vh;
          -webkit-font-smoothing: antialiased;
        }
        body::before {
          content: '';
          position: fixed; inset: 0;
          background-image:
            radial-gradient(ellipse 80% 50% at 50% -10%, rgba(19,165,56,0.10) 0%, transparent 60%),
            radial-gradient(ellipse 60% 40% at 80% 100%, rgba(19,165,56,0.06) 0%, transparent 55%);
          pointer-events: none; z-index: 0;
        }
        @keyframes shimmer {
          0%   { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        @keyframes fadeDown {
          from { opacity: 0; transform: translateY(-12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes menuIn {
          from { opacity: 0; transform: translateY(4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; } 50% { opacity: .4; }
        }
        /* Category tab hover: Frugal Testing logo yellow with black text */
        .cat-tab:not(:disabled):not([aria-current]):hover {
          background: #FFC72C !important;
          border-color: #FFC72C !important;
          color: #000000 !important;
        }
        .cat-tab:not(:disabled):not([aria-current]):hover span {
          background: rgba(0,0,0,0.10) !important;
          color: #000000 !important;
        }
        /* Footer */
        .footer-heading {
          font-size: .7rem; font-weight: 800; letter-spacing: .12em;
          text-transform: uppercase; color: #0f172a; margin-bottom: 14px;
        }
        .footer-list { list-style: none; display: flex; flex-direction: column; gap: 10px; }
        .footer-link {
          display: inline-flex; align-items: center; gap: 8px;
          background: none; border: none; padding: 0;
          font-family: 'Inter', sans-serif; font-size: .8rem; font-weight: 500;
          color: #334155; text-decoration: none; cursor: pointer;
          transition: color .15s;
        }
        .footer-link:hover:not(:disabled) { color: #1D6FB8; }
        .footer-link:disabled { opacity: .45; cursor: not-allowed; }
        .footer-link:focus-visible { outline: 2px solid #FFC72C; outline-offset: 2px; border-radius: 4px; }
        @media (max-width: 480px) { .footer-brand { grid-column: auto !important; } }

        .search-clear:hover { background: #f1f5f9 !important; color: #0f172a !important; }
        .search-clear:focus-visible { outline: 2px solid #FFC72C; outline-offset: 1px; }

        /* Keyboard users get the same yellow cue as the hover */
        .cat-tab:focus-visible {
          outline: 2px solid #FFC72C;
          outline-offset: 2px;
        }
        .search-input:focus {
          border-color: rgba(19,165,56,0.4) !important;
          box-shadow: 0 0 0 3px rgba(19,165,56,0.10) !important;
        }
      `}</style>

      <div style={{ position: "relative", zIndex: 1, maxWidth: 980, margin: "0 auto", padding: "20px 24px 48px" }}>

        {/* ── HEADER */}
        <header style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 48,
          flexWrap: "wrap",
          gap: 16,
          animation: "fadeDown .5s ease both",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <PCLogoSVG />
          </div>
          <h1 style={{
            flex: "1 1 260px",
            textAlign: "center",
            fontFamily: "'Inter', sans-serif",
            fontSize: "clamp(1.1rem, 2.4vw, 1.6rem)",
            fontWeight: 800,
            letterSpacing: "-.02em",
            color: "#0f172a",
            lineHeight: 1.2,
          }}>Automation Test Reports Dashboard</h1>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <AllureLogoSVG />
            <span style={{
              fontFamily: "Inter, sans-serif",
              fontSize: 16,
              fontWeight: 700,
              color: "#0f172a",
              letterSpacing: "-.01em",
            }}>Test Reports</span>
            <span style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "rgba(19,165,56,0.10)",
              border: "1px solid rgba(19,165,56,0.22)",
              borderRadius: 99,
              padding: "6px 14px",
              fontSize: ".7rem",
              fontWeight: 600,
              color: "#0d7a2b",
              letterSpacing: ".04em",
              marginLeft: 4,
            }}>
              <span style={{
                width: 6, height: 6,
                background: "#13a538",
                borderRadius: "50%",
                boxShadow: "0 0 8px #13a538",
                animation: "pulse 2s infinite",
                display: "inline-block",
              }} />
              LIVE
            </span>
          </div>
        </header>

        {/* ── FILTER BAR */}
        <div style={{
          position: "relative",
          zIndex: 10,
          display: "flex",
          gap: 12,
          marginBottom: 28,
          flexWrap: "wrap",
          animation: "fadeDown .5s .08s ease both",
        }}>
          {/* Search */}
          <div style={{ position: "relative", flex: "1 1 240px" }}>
            <svg style={{
              position: "absolute", left: 16, top: "50%",
              transform: "translateY(-50%)",
              color: "#64748b", pointerEvents: "none",
            }} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              className="search-input"
              placeholder="Search reports by name or company…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => { if (e.key === "Escape") setSearch(""); }}
              style={{
                width: "100%",
                background: "#fff",
                border,
                borderRadius: 12,
                padding: "13px 44px 13px 44px",
                fontSize: ".88rem",
                color: "#0f172a",
                fontFamily: "'Inter', sans-serif",
                outline: "none",
                transition: "border-color .2s, box-shadow .2s",
              }}
            />
            {/* Clear (×): only while there is text; refocuses the box so typing can continue */}
            {search && (
              <button
                className="search-clear"
                type="button"
                aria-label="Clear search"
                title="Clear search"
                onClick={e => { setSearch(""); e.currentTarget.parentElement.querySelector("input")?.focus(); }}
                style={{
                  position: "absolute", right: 10, top: "50%",
                  transform: "translateY(-50%)",
                  width: 28, height: 28,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  background: "transparent",
                  border: "none",
                  borderRadius: "50%",
                  color: "#64748b",
                  cursor: "pointer",
                  transition: "background .15s, color .15s",
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
          </div>

          {/* Calendar trigger */}
          <div style={{ position: "relative" }} ref={calRef}>
            <button
              onClick={() => setCalOpen(o => !o)}
              aria-label="Filter by date"
              style={{
                width: 46, height: 46,
                display: "flex", alignItems: "center", justifyContent: "center",
                background: calOpen ? "rgba(19,165,56,0.10)" : "#fff",
                border: calOpen ? "1px solid rgba(19,165,56,0.4)" : border,
                borderRadius: 12,
                color: calOpen ? "#0d7a2b" : "#475569",
                cursor: "pointer",
                position: "relative",
                transition: "border-color .2s, color .2s, background .2s",
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/>
                <line x1="8" y1="2" x2="8" y2="6"/>
                <line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
              {hasDateFilter && (
                <span style={{
                  position: "absolute", top: 6, right: 6,
                  width: 7, height: 7, borderRadius: "50%",
                  background: "#13a538", boxShadow: "0 0 6px #13a538",
                }} />
              )}
            </button>

            {/* Calendar dropdown */}
            {calOpen && (
              <div style={{
                position: "absolute", top: "calc(100% + 8px)", right: 0,
                zIndex: 30, width: 270,
                background: "#fff",
                border,
                borderRadius: 14,
                padding: 12,
                boxShadow: "0 16px 48px rgba(15,23,42,0.14)",
                animation: "fadeDown .18s ease both",
              }}>
                {/* Month navigator */}
                <div style={{ marginBottom: 12, paddingBottom: 12, borderBottom: border }}>
                  <div style={{
                    display: "flex", alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 10,
                    fontSize: ".78rem", fontWeight: 600, color: "#0f172a",
                  }}>
                    <button onClick={() => setCalMonth(m => new Date(m.getFullYear(), m.getMonth()-1, 1))}
                      style={{ display:"flex",alignItems:"center",justifyContent:"center",width:24,height:24,background:"transparent",border:"none",color:"#475569",cursor:"pointer",borderRadius:6 }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
                    </button>
                    <span>{monthLabel}</span>
                    <button onClick={() => setCalMonth(m => new Date(m.getFullYear(), m.getMonth()+1, 1))}
                      style={{ display:"flex",alignItems:"center",justifyContent:"center",width:24,height:24,background:"transparent",border:"none",color:"#475569",cursor:"pointer",borderRadius:6 }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                    </button>
                  </div>
                  <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:3 }}>
                    {["Su","Mo","Tu","We","Th","Fr","Sa"].map(d => (
                      <span key={d} style={{ textAlign:"center", fontSize:".6rem", fontWeight:600, letterSpacing:".04em", textTransform:"uppercase", color:"#64748b", paddingBottom:6 }}>{d}</span>
                    ))}
                    {calDays.map((date, i) => (
                      <CalDay
                        key={i}
                        date={date}
                        isToday={date ? toISO(date) === todayISO : false}
                        isSelected={date ? toISO(date) === dateFrom && toISO(date) === dateTo : false}
                        onClick={selectDay}
                      />
                    ))}
                  </div>
                </div>

                {/* Presets */}
                <div style={{ display:"flex", flexDirection:"column", gap:2 }}>
                  {[["today","Today"],["week","Last Week"],["month","Last Month"]].map(([key,label]) => (
                    <button key={key} onClick={() => applyPreset(key)}
                      style={{
                        background: activePreset === key ? "rgba(19,165,56,0.14)" : "transparent",
                        border: "none",
                        color: activePreset === key ? "#0d7a2b" : "#0f172a",
                        fontFamily:"'Inter',sans-serif",
                        fontSize:".82rem",
                        fontWeight: activePreset === key ? 600 : 500,
                        textAlign:"left",
                        padding:"9px 10px",
                        borderRadius:8,
                        cursor:"pointer",
                      }}>{label}</button>
                  ))}
                </div>

                {hasDateFilter && (
                  <button onClick={clearDate} style={{
                    width:"100%", marginTop:12,
                    background:"transparent",
                    border,
                    color:"#475569",
                    fontSize:".72rem", fontWeight:600,
                    padding:"8px 0",
                    borderRadius:8, cursor:"pointer",
                    fontFamily:"'Inter',sans-serif",
                  }}>Clear filter</button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── CATEGORY TABS (sticky; click scrolls to that section) */}
        <nav className="cat-tabs" aria-label="Report categories" style={{
          position: "sticky",
          top: 0,
          zIndex: 8,
          display: "flex",
          gap: 8,
          margin: "0 -24px 28px",
          padding: "12px 24px",
          background: "rgba(255,255,255,0.92)",
          backdropFilter: "blur(8px)",
          overflowX: "auto",
          animation: "fadeDown .5s .1s ease both",
        }}>
          {byCategory.map(c => {
            const active = shownCat === c.id;
            const empty = c.items.length === 0;
            return (
              <button
                key={c.id}
                className="cat-tab"
                onClick={() => goToCategory(c.id)}
                disabled={empty}
                aria-current={active ? "true" : undefined}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  flexShrink: 0,
                  padding: "9px 16px",
                  borderRadius: 99,
                  border: active ? "1px solid #1D6FB8" : border,
                  background: active ? "#1D6FB8" : "#fff",
                  color: active ? "#fff" : "#334155",
                  fontFamily: "'Inter', sans-serif",
                  fontSize: ".8rem",
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                  cursor: empty ? "not-allowed" : "pointer",
                  opacity: empty ? 0.45 : 1,
                  transition: "background .2s, color .2s, border-color .2s",
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d={c.icon} />
                </svg>
                {c.label}
                <span style={{
                  minWidth: 20,
                  padding: "1px 6px",
                  borderRadius: 99,
                  fontSize: ".66rem",
                  fontWeight: 700,
                  textAlign: "center",
                  background: active ? "rgba(255,255,255,0.25)" : "rgba(15,23,42,0.06)",
                  color: active ? "#fff" : "#64748b",
                }}>{c.items.length}</span>
              </button>
            );
          })}
        </nav>

        {/* ── REPORT SECTIONS (one per category) */}
        {displayed.length === 0 ? (
          <div style={{ textAlign:"center", padding:"60px 20px", color:"#64748b", fontSize:".9rem" }}>
            No reports match the current filters.
          </div>
        ) : (
          (() => {
            let offset = 0;
            return byCategory.map(c => {
              const el = renderSection(c.id, c.label, c.items, offset);
              offset += c.items.length;
              return el;
            });
          })()
        )}

      </div>

      {/* ── FOOTER (full width, outside the centred content column) */}
      <footer style={{ position: "relative", zIndex: 1, marginTop: 24, background: "#f8fafc", borderTop: border }}>
        {/* Brand stripe: logo blue → logo yellow */}
        <div style={{ height: 3, background: "linear-gradient(90deg, #1D6FB8, #FFC72C)" }} />

        <div style={{
          maxWidth: 980,
          margin: "0 auto",
          padding: "40px 24px 28px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 32,
        }}>
          {/* Brand */}
          <div style={{ gridColumn: "span 2", minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }} className="footer-brand">
            <PCLogoSVG />
            <p style={{ marginTop: 12, maxWidth: 360, fontSize: ".8rem", lineHeight: 1.6, color: "#475569", textAlign: "center" }}>
              One place for Frugal Testing's web, API and mobile automation results and
              JMeter load test reports across all client projects.
            </p>
          </div>

          {/* Category quick links: same scroll behaviour as the tabs */}
          <div>
            <h2 className="footer-heading">Report Categories</h2>
            <ul className="footer-list">
              {byCategory.map(c => (
                <li key={c.id}>
                  <button
                    className="footer-link"
                    disabled={!c.items.length}
                    onClick={() => { goToCategory(c.id); }}
                  >
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: c.color, flexShrink: 0 }} />
                    {c.label}
                    <span style={{ color: "#94a3b8", fontWeight: 500 }}>({c.items.length})</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Links */}
          <div>
            <h2 className="footer-heading">Frugal Testing</h2>
            <ul className="footer-list">
              <li>
                <a className="footer-link" href="https://www.frugaltesting.com" target="_blank" rel="noopener noreferrer">
                  Visit our website ↗
                </a>
              </li>
              <li>
                <button className="footer-link" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
                  Back to top ↑
                </button>
              </li>
              <li>
                <a className="footer-link" href="/api/auth/logout">Sign out</a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div style={{ borderTop: border }}>
          <div style={{
            maxWidth: 980,
            margin: "0 auto",
            padding: "16px 24px",
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
            fontSize: ".72rem",
            color: "#64748b",
          }}>
            <span>© {new Date().getFullYear()} Frugal Testing. All rights reserved.</span>
            <span>{REPORTS.length} reports · Internal use only</span>
          </div>
        </div>
      </footer>
    </>
  );
}

// ── Mount
createRoot(document.getElementById("root")).render(<App />);