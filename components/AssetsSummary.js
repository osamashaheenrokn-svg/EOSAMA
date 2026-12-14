"use client";

import * as XLSX from "xlsx";
import { FileSpreadsheet, FileText, ListChecks } from "lucide-react";
import { daysUntil } from "@/lib/db";

// "سارية/ساري" (license is feminine, insurance masculine), "باقي N يوم", "منتهية/منتهي", or none.
export function expiryStatus(dateStr, feminine) {
  const days = daysUntil(dateStr);
  if (days === null) return { key: "none", label: "غير مسجّل", cls: "text-stone-400" };
  if (days < 0) return { key: "expired", label: `${feminine ? "منتهية" : "منتهي"} منذ ${Math.abs(days)} يوم`, cls: "bg-rose-100 text-rose-800" };
  if (days <= 30) return { key: "soon", label: `باقي ${days} يوم`, cls: "bg-amber-100 text-amber-800" };
  return { key: "valid", label: feminine ? "سارية" : "ساري", cls: "bg-emerald-100 text-emerald-800" };
}

function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function summaryRows(assets) {
  return assets.map((a, i) => {
    const lic = expiryStatus(a.license_expiry, true);
    const ins = expiryStatus(a.insurance_expiry, false);
    return { i: i + 1, a, lic, ins };
  });
}

function counts(rows) {
  const c = { licExpired: 0, licSoon: 0, insExpired: 0, insSoon: 0 };
  for (const r of rows) {
    if (r.lic.key === "expired") c.licExpired++;
    if (r.lic.key === "soon") c.licSoon++;
    if (r.ins.key === "expired") c.insExpired++;
    if (r.ins.key === "soon") c.insSoon++;
  }
  return c;
}

function exportExcel(assets) {
  const rows = summaryRows(assets);
  const c = counts(rows);
  const today = localToday();
  const aoa = [
    ["شركة قمة الحضارة للمقاولات"],
    ["بيان المعدات والسيارات"],
    [`تاريخ الإصدار: ${today}`, "", "", `عدد المعدات: ${rows.length}`],
    [],
    ["م", "نوع المعدة", "رقم المعدة / اللوحة", "سنة الصنع", "نهاية الترخيص", "حالة الترخيص", "نهاية التأمين", "حالة التأمين"],
    ...rows.map((r) => [
      r.i, r.a.type || "", r.a.number || "", r.a.year_made || "",
      r.a.license_expiry || "—", r.lic.label, r.a.insurance_expiry || "—", r.ins.label,
    ]),
    [],
    ["الترخيص:", `منتهي ${c.licExpired}`, `قرب الانتهاء ${c.licSoon}`],
    ["التأمين:", `منتهي ${c.insExpired}`, `قرب الانتهاء ${c.insSoon}`],
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = [{ wch: 5 }, { wch: 28 }, { wch: 20 }, { wch: 10 }, { wch: 14 }, { wch: 20 }, { wch: 14 }, { wch: 20 }];
  ws["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 7 } }, { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } }];
  ws["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { r: 4, c: 0 }, e: { r: 4 + rows.length, c: 7 } }) };
  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: true }] };
  XLSX.utils.book_append_sheet(wb, ws, "بيان المعدات");
  // ASCII file name: some browsers replace an Arabic download name with "download" (no extension).
  const blob = new Blob([XLSX.write(wb, { bookType: "xlsx", type: "array" })], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `equipment-summary-${today}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// On-screen summary table + Excel / PDF buttons. The PDF uses the browser's print dialog
// ("Save as PDF") and prints only this table with the company letterhead.
export function AssetsSummary({ assets, onPrint, printing }) {
  const rows = summaryRows(assets);
  const c = counts(rows);
  const th = "text-right p-2 font-bold whitespace-nowrap print:whitespace-normal";
  const td = "p-2 whitespace-nowrap print:whitespace-normal";
  const pill = (s) => (
    <span className={`text-[11px] px-2 py-0.5 rounded-full ${s.cls}`} style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>{s.label}</span>
  );

  return (
    <div className="bg-white border border-stone-200 rounded-lg p-4 mb-6 print:border-0 print:p-0">
      {/* The summary prints on a landscape page so all eight columns fit. */}
      {printing && <style>{"@page { size: A4 landscape; margin: 12mm; }"}</style>}
      <div className={`flex items-center justify-between gap-2 flex-wrap mb-3 ${printing ? "print:hidden" : ""}`}>
        <div className="flex items-center gap-2">
          <ListChecks className="w-4 h-4 text-amber-600 no-print" />
          <div className="font-extrabold">{printing ? "بيان المعدات والسيارات" : "ملخص المعدات"}</div>
          <span className="text-xs text-stone-500">({rows.length} معدة)</span>
        </div>
        <div className="no-print flex gap-2">
          <button onClick={() => exportExcel(assets)} disabled={rows.length === 0} className="border border-emerald-300 text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 disabled:opacity-40">
            <FileSpreadsheet className="w-3.5 h-3.5" /> تنزيل Excel
          </button>
          <button onClick={onPrint} disabled={rows.length === 0} className="border border-rose-300 text-rose-800 bg-rose-50 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 disabled:opacity-40">
            <FileText className="w-3.5 h-3.5" /> تنزيل PDF
          </button>
        </div>
      </div>

      {(printing || (c.licExpired + c.licSoon + c.insExpired + c.insSoon) > 0) && (
        <div className="flex flex-wrap gap-2 text-xs mb-3">
          {printing && <span className="bg-stone-50 border border-stone-200 text-stone-700 rounded px-2 py-1">عدد المعدات: <b>{rows.length}</b></span>}
          {c.licExpired > 0 && <span className="bg-rose-50 border border-rose-200 text-rose-800 rounded px-2 py-1">ترخيص منتهي: <b>{c.licExpired}</b></span>}
          {c.licSoon > 0 && <span className="bg-amber-50 border border-amber-200 text-amber-800 rounded px-2 py-1">ترخيص قرب الانتهاء: <b>{c.licSoon}</b></span>}
          {c.insExpired > 0 && <span className="bg-rose-50 border border-rose-200 text-rose-800 rounded px-2 py-1">تأمين منتهي: <b>{c.insExpired}</b></span>}
          {c.insSoon > 0 && <span className="bg-amber-50 border border-amber-200 text-amber-800 rounded px-2 py-1">تأمين قرب الانتهاء: <b>{c.insSoon}</b></span>}
        </div>
      )}

      <div className="overflow-x-auto print:overflow-visible border border-stone-200 rounded-lg">
        <table className="w-full text-xs">
          <thead className="bg-stone-50 text-stone-600" style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>
            <tr>
              <th className={th}>م</th>
              <th className={th}>نوع المعدة</th>
              <th className={th}>رقم المعدة / اللوحة</th>
              <th className={th}>سنة الصنع</th>
              <th className={th}>نهاية الترخيص</th>
              <th className={th}>حالة الترخيص</th>
              <th className={th}>نهاية التأمين</th>
              <th className={th}>حالة التأمين</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={8} className="p-4 text-center text-stone-400">لا توجد معدات مسجّلة بعد.</td></tr>}
            {rows.map((r) => (
              <tr key={r.a.id} className="border-t border-stone-100">
                <td className={`${td} text-stone-500`}>{r.i}</td>
                <td className={`${td} font-bold`}>{r.a.type}</td>
                <td className={td}>{r.a.number}</td>
                <td className={td} style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{r.a.year_made || "—"}</td>
                <td className={td} style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{r.a.license_expiry || "—"}</td>
                <td className={td}>{pill(r.lic)}</td>
                <td className={td} style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{r.a.insurance_expiry || "—"}</td>
                <td className={td}>{pill(r.ins)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
