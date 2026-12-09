"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";

// Chart roles. Series slots 1–3 of the validated categorical palette (fixed order,
// checked for colour-blind separation); status colours only for profit / loss.
const C = {
  paid: "#257de0",     // series 1 — capital paid in
  returned: "#f47230", // series 2 — returned to partners
  net: "#00b894",      // series 3 — net invested
  good: "#0aac23",
  critical: "#dc3c3d",
  ink: "#191919",
  ink2: "#666666",
  grid: "#e7e7e7",
  axis: "#c2c2c2",
  surface: "#ffffff",
};
const MONO = { fontFamily: "var(--font-jetbrains-mono), monospace" };

function fmt(n) {
  return Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 0 });
}
function compact(n) {
  const a = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (a >= 1e6) return `${sign}${+(a / 1e6).toFixed(a >= 1e7 ? 0 : 1)} مليون`;
  if (a >= 1e3) return `${sign}${+(a / 1e3).toFixed(a >= 1e4 ? 0 : 1)} ألف`;
  return `${sign}${a}`;
}
function niceStep(range, count) {
  const raw = range / Math.max(1, count);
  const pow = 10 ** Math.floor(Math.log10(raw || 1));
  const m = raw / pow;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * pow;
}
function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const dayMs = (iso) => Date.parse(`${iso}T00:00:00Z`);
const dateLabel = (iso, opts) => new Date(dayMs(iso)).toLocaleDateString("ar-EG-u-nu-latn", { timeZone: "UTC", ...opts });

function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

function Legend({ items }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs mb-3" style={{ color: C.ink2 }}>
      {items.map((it) => (
        <span key={it.label} className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-[3px] rounded-full" style={{ background: it.color }} />
          {it.label}
        </span>
      ))}
    </div>
  );
}

// ---------------- summary bars ----------------
function SummaryBars({ totalDeposits, totalWithdrawals, netInvested, netProfit }) {
  const isProfit = netProfit >= 0;
  const rows = [
    { key: "paid", label: "المدفوع من رأس المال", value: totalDeposits, color: C.paid },
    { key: "returned", label: "الراجع للشركاء", value: totalWithdrawals, color: C.returned },
    { key: "net", label: "صافي المستثمر حاليًا", value: netInvested, color: C.net },
    { key: "profit", label: isProfit ? "صافي الربح" : "صافي الخسارة", value: netProfit, color: isProfit ? C.good : C.critical, status: true },
  ];
  // One shared scale for every bar. Zero sits at the right (RTL start) unless something is
  // negative; then negatives grow to the right of zero and positives to the left.
  const min = Math.min(0, ...rows.map((r) => r.value));
  const max = Math.max(0, ...rows.map((r) => r.value));
  const range = max - min || 1;
  const zero = (0 - min) / range; // fraction from the right edge

  return (
    <div className="space-y-3">
      {rows.map((r) => {
        const len = Math.abs(r.value) / range;
        const start = r.value >= 0 ? zero : zero - len; // fraction from the right edge
        const Icon = r.value >= 0 ? TrendingUp : TrendingDown;
        return (
          <div key={r.key} className="grid grid-cols-[minmax(110px,150px)_1fr] sm:grid-cols-[170px_1fr_auto] items-center gap-x-3 gap-y-1" title={`${r.label}: ${fmt(r.value)} ر.س`}>
            <div className="text-xs font-bold flex items-center gap-1" style={{ color: C.ink }}>
              {r.status && <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: r.color }} />}
              {r.label}
            </div>
            <div className="relative h-4">
              {min < 0 && <div className="absolute top-[-4px] bottom-[-4px] w-px" style={{ right: `${zero * 100}%`, background: C.axis }} />}
              <div
                className="absolute top-0 bottom-0 transition-all"
                style={{
                  right: `${start * 100}%`,
                  width: `max(${len * 100}%, ${r.value ? 2 : 0}px)`,
                  background: r.color,
                  // rounded only at the data end, square at the zero baseline
                  borderRadius: r.value >= 0 ? "4px 0 0 4px" : "0 4px 4px 0",
                }}
              />
            </div>
            <div className="text-xs font-bold col-start-2 sm:col-start-auto whitespace-nowrap" style={{ ...MONO, color: r.status ? r.color : C.ink }}>
              <span dir="ltr">{fmt(r.value)}</span> ر.س
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------------- cumulative timeline ----------------
const SERIES = [
  { key: "paid", label: "المدفوع من رأس المال (تراكمي)", short: "المدفوع", color: C.paid },
  { key: "returned", label: "الراجع للشركاء (تراكمي)", short: "الراجع", color: C.returned },
  { key: "net", label: "صافي المستثمر", short: "الصافي", color: C.net },
];

function buildTimeline(deposits, withdrawals) {
  const byDate = new Map();
  for (const d of deposits) if (d.date) {
    const e = byDate.get(d.date) || { paid: 0, returned: 0 };
    e.paid += Number(d.amount || 0);
    byDate.set(d.date, e);
  }
  for (const w of withdrawals) if (w.date) {
    const e = byDate.get(w.date) || { paid: 0, returned: 0 };
    e.returned += Number(w.amount || 0);
    byDate.set(w.date, e);
  }
  const dates = [...byDate.keys()].sort();
  let paid = 0, returned = 0;
  const points = dates.map((date) => {
    const e = byDate.get(date);
    paid += e.paid;
    returned += e.returned;
    return { date, paid, returned, net: paid - returned, dayPaid: e.paid, dayReturned: e.returned };
  });
  const today = localToday();
  if (points.length && points[points.length - 1].date < today) {
    const last = points[points.length - 1];
    points.push({ ...last, date: today, dayPaid: 0, dayReturned: 0, carried: true });
  }
  return points;
}

function Timeline({ deposits, withdrawals }) {
  const points = useMemo(() => buildTimeline(deposits, withdrawals), [deposits, withdrawals]);
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);

  if (points.length < 2) {
    return <div className="text-xs text-stone-400 py-6 text-center">محتاج دفعتين على الأقل بتاريخين مختلفين عشان يظهر المنحنى.</div>;
  }

  const H = 240;
  const m = { top: 12, right: 58, bottom: 28, left: 56 };
  const W = Math.max(width, 280);
  const iw = W - m.left - m.right;
  const ih = H - m.top - m.bottom;

  const t0 = dayMs(points[0].date);
  const t1 = dayMs(points[points.length - 1].date);
  const x = (iso) => m.left + ((dayMs(iso) - t0) / (t1 - t0 || 1)) * iw;

  const lo = Math.min(0, ...points.map((p) => p.net));
  const hiRaw = Math.max(...points.map((p) => Math.max(p.paid, p.returned, p.net)));
  const step = niceStep(hiRaw - lo, 4);
  const yMin = Math.floor(lo / step) * step;
  const yMax = Math.ceil(hiRaw / step) * step || step;
  const y = (v) => m.top + (1 - (v - yMin) / (yMax - yMin)) * ih;
  const yTicks = [];
  for (let v = yMin; v <= yMax + 1e-9; v += step) yTicks.push(v);

  // Cash moves on a given day, so each line is a step (flat until the next payment).
  const path = (key) => points.map((p, i) => (i === 0 ? `M${x(p.date)},${y(p[key])}` : `H${x(p.date)}V${y(p[key])}`)).join("");

  // One label per month start, thinned so they never crowd (≥ ~70px apart).
  const months = [];
  {
    const d = new Date(t0);
    let cur = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
    while (cur <= t1) {
      months.push(new Date(cur).toISOString().slice(0, 10));
      const c = new Date(cur);
      cur = Date.UTC(c.getUTCFullYear(), c.getUTCMonth() + 1, 1);
    }
  }
  const every = Math.max(1, Math.ceil(months.length / Math.max(1, Math.floor(iw / 70))));
  const xTicks = months.filter((_, i) => i % every === 0);

  // End labels, nudged apart so they never overlap.
  const last = points[points.length - 1];
  const ends = SERIES.map((s) => ({ ...s, y: y(last[s.key]) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 13) ends[i].y = ends[i - 1].y + 13;

  function onMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    let best = 0;
    for (let i = 1; i < points.length; i++) if (Math.abs(x(points[i].date) - px) < Math.abs(x(points[best].date) - px)) best = i;
    setHover(best);
  }

  const hp = hover != null ? points[hover] : null;
  const hx = hp ? x(hp.date) : 0;

  return (
    <div ref={ref} className="relative" dir="ltr">
      <svg width={W} height={H} className="block select-none" onMouseMove={onMove} onMouseLeave={() => setHover(null)} onTouchStart={(e) => onMove(e.touches[0] ? { currentTarget: e.currentTarget, clientX: e.touches[0].clientX } : e)} role="img" aria-label="منحنى المدفوع والراجع وصافي رأس المال المستثمر عبر الوقت">
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={m.left} x2={m.left + iw} y1={y(v)} y2={y(v)} stroke={v === 0 ? C.axis : C.grid} strokeWidth={1} />
            <text x={m.left - 6} y={y(v) + 3} fontSize="10" fill={C.ink2} textAnchor="end" style={MONO}>{compact(v)}</text>
          </g>
        ))}
        {xTicks.map((iso, i) => (
          <g key={i}>
            <line x1={x(iso)} x2={x(iso)} y1={m.top + ih} y2={m.top + ih + 4} stroke={C.axis} />
            <text x={x(iso)} y={H - 8} fontSize="10" fill={C.ink2} textAnchor="middle">
              {dateLabel(iso, { month: "short", year: "numeric" })}
            </text>
          </g>
        ))}

        {SERIES.map((s) => (
          <path key={s.key} d={path(s.key)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" />
        ))}

        {hp && (
          <g>
            <line x1={hx} x2={hx} y1={m.top} y2={m.top + ih} stroke={C.axis} strokeWidth={1} />
            {SERIES.map((s) => (
              <circle key={s.key} cx={hx} cy={y(hp[s.key])} r={4.5} fill={s.color} stroke={C.surface} strokeWidth={2} />
            ))}
          </g>
        )}
        {!hp && SERIES.map((s) => (
          <circle key={s.key} cx={x(last.date)} cy={y(last[s.key])} r={4} fill={s.color} stroke={C.surface} strokeWidth={2} />
        ))}
        {ends.map((s) => (
          <text key={s.key} x={m.left + iw + 8} y={s.y + 3.5} fontSize="11" fontWeight="700" fill={C.ink} textAnchor="start">{s.short}</text>
        ))}
        {/* transparent hit area over the whole plot */}
        <rect x={m.left} y={m.top} width={iw} height={ih} fill="transparent" />
      </svg>

      {hp && (
        <div
          dir="rtl"
          className="absolute pointer-events-none bg-white border border-stone-200 rounded-lg shadow-md px-3 py-2 text-xs z-10"
          style={{ top: 4, left: hx > W / 2 ? undefined : hx + 12, right: hx > W / 2 ? W - hx + 12 : undefined, minWidth: 180 }}
        >
          <div className="font-bold mb-1" style={{ color: C.ink }}>
            {hp.carried ? `حتى النهارده (${dateLabel(hp.date, { day: "numeric", month: "short", year: "numeric" })})` : dateLabel(hp.date, { day: "numeric", month: "short", year: "numeric" })}
          </div>
          {SERIES.map((s) => (
            <div key={s.key} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5" style={{ color: C.ink2 }}>
                <span className="inline-block w-2 h-2 rounded-full" style={{ background: s.color }} />{s.short}
              </span>
              <b style={{ ...MONO, color: C.ink }}>{fmt(hp[s.key])}</b>
            </div>
          ))}
          {(hp.dayPaid > 0 || hp.dayReturned > 0) && (
            <div className="mt-1 pt-1 border-t border-stone-100" style={{ color: C.ink2 }}>
              {hp.dayPaid > 0 && <div>إيداع في اليوم ده: <b style={MONO}>{fmt(hp.dayPaid)}</b></div>}
              {hp.dayReturned > 0 && <div>راجع في اليوم ده: <b style={MONO}>{fmt(hp.dayReturned)}</b></div>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function TreasuryCharts({ deposits, withdrawals, totalDeposits, totalWithdrawals, netInvested, netProfit, hasOverrides }) {
  return (
    <div className="bg-white border border-stone-200 rounded-lg p-4 mb-6 break-inside-avoid">
      <div className="text-sm font-bold mb-1" style={{ color: C.ink }}>حالة رأس المال</div>
      <div className="text-xs mb-4" style={{ color: C.ink2 }}>المستثمر والراجع للشركاء وصافي الربح أو الخسارة، بنفس أرقام الصفحة.</div>

      <SummaryBars totalDeposits={totalDeposits} totalWithdrawals={totalWithdrawals} netInvested={netInvested} netProfit={netProfit} />

      <div className="border-t border-stone-100 mt-5 pt-4">
        <div className="text-sm font-bold mb-1" style={{ color: C.ink }}>حركة رأس المال عبر الوقت</div>
        <div className="text-xs mb-2" style={{ color: C.ink2 }}>
          محسوبة من جدولي الإيداعات والراجع بتواريخهم. حرّك الماوس على المنحنى لتفاصيل أي يوم.
          {hasOverrides && " (فيه أرقام معدّلة يدويًا في بيان الحسابات، فالإجمالي فوق ممكن يختلف عن آخر نقطة في المنحنى.)"}
        </div>
        <Legend items={SERIES} />
        <Timeline deposits={deposits} withdrawals={withdrawals} />
      </div>
    </div>
  );
}
