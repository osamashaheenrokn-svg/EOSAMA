"use client";

import { useEffect, useState } from "react";
import { PieChart, Printer } from "lucide-react";
import { PrintHeader } from "../PrintHeader";
import { PrintButton } from "../PrintButton";
import { AutoInput } from "../AutoField";

const MONO = { fontFamily: "var(--font-jetbrains-mono), monospace" };
const BAR = "#257de0"; // one series, one colour (validated palette slot 1)
const exact = { printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" };

function pct(part, total) {
  return total > 0 ? (part / total) * 100 : 0;
}
function fmtPct(p) {
  return `${p.toLocaleString("en-US", { maximumFractionDigits: 1, minimumFractionDigits: p > 0 && p < 10 ? 1 : 0 })}٪`;
}

// Table + bar chart of how the project's total spend splits across its four cost heads.
function ExpenseBreakdown({ items, total, onPrint, printing }) {
  const sorted = [...items].sort((a, b) => b.value - a.value);
  return (
    <div className="bg-white border border-stone-200 rounded-xl p-5 mb-6 print:border-0 print:p-0">
      <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
        <div className="flex items-center gap-2">
          <PieChart className="w-4 h-4 text-amber-600 no-print" />
          <div className="font-extrabold">توزيع مصروفات المشروع</div>
        </div>
        {!printing && (
          <button onClick={onPrint} disabled={total <= 0} className="no-print bg-slate-900 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 disabled:opacity-40">
            <Printer className="w-3.5 h-3.5" /> طباعة / PDF لتقرير التوزيع
          </button>
        )}
      </div>

      {total <= 0 ? (
        <div className="text-sm text-stone-400 py-4 text-center">لا توجد مصروفات مسجّلة على المشروع بعد.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-6 items-start">
          {/* table */}
          <table className="w-full text-sm border border-stone-200 rounded-lg overflow-hidden">
            <thead className="bg-stone-50 text-stone-600 text-xs" style={exact}>
              <tr><th className="text-right p-2">البند</th><th className="text-right p-2">المبلغ (ر.س)</th><th className="text-right p-2">النسبة</th></tr>
            </thead>
            <tbody>
              {sorted.map((i) => (
                <tr key={i.key} className="border-t border-stone-100">
                  <td className="p-2 font-bold">{i.label}</td>
                  <td className="p-2" style={MONO}>{i.value.toLocaleString("en-US", { maximumFractionDigits: 2 })}</td>
                  <td className="p-2 font-bold" style={MONO}>{fmtPct(pct(i.value, total))}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-slate-900 bg-stone-50 font-extrabold" style={exact}>
                <td className="p-2">الإجمالي</td>
                <td className="p-2" style={MONO}>{total.toLocaleString("en-US", { maximumFractionDigits: 2 })}</td>
                <td className="p-2" style={MONO}>100٪</td>
              </tr>
            </tbody>
          </table>

          {/* chart: one bar per cost head, length = its share of the total */}
          <div role="img" aria-label="رسم أعمدة لنسبة كل بند من إجمالي مصروفات المشروع">
            <div className="text-xs text-stone-500 mb-3">نسبة كل بند من إجمالي المصروفات</div>
            <div className="space-y-4">
              {sorted.map((i) => {
                const p = pct(i.value, total);
                return (
                  <div key={i.key} title={`${i.label}: ${i.value.toLocaleString("en-US")} ر.س (${fmtPct(p)})`}>
                    <div className="flex items-baseline justify-between gap-2 text-xs mb-1">
                      <span className="font-bold text-stone-800">{i.label}</span>
                      <span className="font-extrabold text-stone-900" style={MONO}>{fmtPct(p)}</span>
                    </div>
                    <div className="h-3 bg-stone-100 rounded-sm overflow-hidden" style={exact}>
                      <div className="h-full" style={{ ...exact, width: `${Math.min(100, Math.max(p, i.value > 0 ? 0.6 : 0))}%`, background: BAR, borderRadius: "2px 0 0 2px" }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="text-[11px] text-stone-400 mt-3">طول العمود = نسبة البند من الإجمالي (العمود الكامل = 100٪).</div>
          </div>
        </div>
      )}
    </div>
  );
}

export function TotalsTab({
  active, isOwner, projGrandTotal, projCustodySpent, projLaborCost, projStaffPaid, projSubClaims,
  projRevenue, setProjectField, projProfit, projProfitPercent,
}) {
  // The breakdown's own print button prints only the breakdown (with the letterhead).
  const [printBreakdown, setPrintBreakdown] = useState(false);
  useEffect(() => {
    if (!printBreakdown) return;
    const done = () => setPrintBreakdown(false);
    window.addEventListener("afterprint", done);
    const t = setTimeout(() => window.print(), 50);
    return () => { clearTimeout(t); window.removeEventListener("afterprint", done); };
  }, [printBreakdown]);
  const rest = printBreakdown ? "no-print" : "";

  const items = [
    { key: "custody", label: "العهدة المصروفة", value: projCustodySpent },
    { key: "labor", label: "تكاليف العمالة", value: projLaborCost },
    { key: "staff", label: "رواتب الطاقم الفني", value: projStaffPaid },
    { key: "subs", label: "مقاولو الباطن والتوريدات", value: projSubClaims },
  ];

  return (
    <div className={printBreakdown ? "" : "print-area"}>
      <div className={rest}>
      <PrintHeader title={`تقرير إجمالي مصروفات وإيرادات مشروع: ${active.name}`} />
      <PrintButton />
      <div className="text-xs text-stone-500 mb-3">إجمالي تلقائي مربوط بالعهدة المصروفة، تكاليف العمالة، رواتب الطاقم الفني، وإيرادات المشروع. تفاصيل المستخلصات نفسها في تبويب &quot;المستخلصات&quot;.</div>

      <div className="bg-slate-900 text-white rounded-xl p-5 mb-4">
        <div className="text-xs text-stone-300 mb-1">إجمالي مصروفات المشروع (الكلي)</div>
        <div className="text-3xl font-extrabold text-amber-400" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{projGrandTotal.toLocaleString()} ر.س</div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 print:grid-cols-4 gap-3 mb-6">
        <div className="bg-white border border-stone-200 rounded-lg p-3">
          <div className="text-xs text-stone-500 mb-1">إجمالي العهدة المصروفة</div>
          <div className="text-lg font-bold text-slate-900" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{projCustodySpent.toLocaleString()} ر.س</div>
        </div>
        <div className="bg-white border border-stone-200 rounded-lg p-3">
          <div className="text-xs text-stone-500 mb-1">إجمالي تكاليف العمالة</div>
          <div className="text-lg font-bold text-slate-900" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{projLaborCost.toLocaleString()} ر.س</div>
        </div>
        <div className="bg-white border border-stone-200 rounded-lg p-3">
          <div className="text-xs text-stone-500 mb-1">إجمالي رواتب الطاقم الفني المصروفة فعليًا <span className="text-stone-400 font-normal">(تفاصيل في تبويب &quot;الطاقم الفني&quot;)</span></div>
          <div className="text-lg font-bold text-slate-900" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{projStaffPaid.toLocaleString()} ر.س</div>
        </div>
        <div className="bg-white border border-stone-200 rounded-lg p-3">
          <div className="text-xs text-stone-500 mb-1">المدفوع لمقاولي الباطن والتوريدات <span className="text-stone-400 font-normal">(بدون الضريبة المستردة، تفاصيل في تبويب &quot;مقاولو الباطن والتوريدات&quot;)</span></div>
          <div className="text-lg font-bold text-slate-900" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{projSubClaims.toLocaleString()} ر.س</div>
        </div>
      </div>

      </div>

      <div className={printBreakdown ? "print-area" : ""}>
        {printBreakdown && <PrintHeader title={`تقرير توزيع مصروفات مشروع: ${active.name}`} />}
        {printBreakdown && (
          <div className="border-2 border-slate-900 rounded-lg p-3 mb-4 flex justify-between font-extrabold">
            <span>إجمالي مصروفات المشروع</span>
            <span style={MONO}>{projGrandTotal.toLocaleString("en-US", { maximumFractionDigits: 2 })} ر.س</span>
          </div>
        )}
        <ExpenseBreakdown items={items} total={projGrandTotal} onPrint={() => setPrintBreakdown(true)} printing={printBreakdown} />
      </div>

      <div className={rest}>
      <div className="bg-emerald-700 text-white rounded-xl p-5 mb-6">
        <div className="text-xs text-emerald-100 mb-1">إجمالي إيرادات المشروع (مجموع المستخلصات) <span className="text-emerald-200">— تفاصيلها في تبويب &quot;المستخلصات&quot;</span></div>
        <div className="text-3xl font-extrabold text-white" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{projRevenue.toLocaleString()} ر.س</div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-8">
        <div className="text-xs text-stone-600 mb-1">الأعمال المنتهية ومتوقع رفعها بمستخلص جاري</div>
        {isOwner ? (
          <div className="flex items-center gap-2">
            <AutoInput
              value={active.pending_billing}
              onSave={(v) => setProjectField("pending_billing", Number(v.replace(/[^0-9]/g, "") || 0))}
              className="w-40 border border-amber-300 rounded-lg px-3 py-2 text-sm font-bold"
              style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}
            />
            <span className="text-xs text-stone-500">ر.س</span>
          </div>
        ) : (
          <div className="text-xl font-bold text-amber-700" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{Number(active.pending_billing).toLocaleString()} ر.س</div>
        )}
      </div>

      <div className={`rounded-2xl p-6 flex items-center justify-between flex-wrap gap-6 border-4 ${projProfit >= 0 ? "bg-emerald-100 border-emerald-500" : "bg-rose-100 border-rose-500"}`}>
        <div>
          <div className="text-sm font-bold text-stone-600 mb-1">صافي الربح أو الخسارة (الإيرادات − المصروفات)</div>
          <div className={`text-4xl font-extrabold ${projProfit >= 0 ? "text-emerald-700" : "text-rose-700"}`} style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>
            {projProfit >= 0 ? "+" : ""}{projProfit.toLocaleString()} ر.س
          </div>
        </div>
        <div>
          <div className="text-sm font-bold text-stone-600 mb-1">نسبة الربح / الخسارة</div>
          <div className={`text-4xl font-extrabold ${projProfit >= 0 ? "text-emerald-700" : "text-rose-700"}`} style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>
            {projProfit >= 0 ? "+" : ""}{projProfitPercent.toLocaleString(undefined, { maximumFractionDigits: 1 })}٪
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
