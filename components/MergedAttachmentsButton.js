"use client";

import { useState } from "react";
import { FileStack } from "lucide-react";

// "Download all attachments as one PDF" for a table. Built on click from the rows the page
// already shows, so it always includes the latest uploads.
// items: [{ label, cells, path }] already in the order they were added.
export function MergedAttachmentsButton({ title, subtitle, columns, items, fileName }) {
  const [busy, setBusy] = useState(null);
  const attached = items.filter((i) => i.path).length;

  async function run() {
    setBusy({ done: 0, total: items.length });
    try {
      const { buildMergedPdf } = await import("@/lib/mergeAttachments");
      const { bytes, missing } = await buildMergedPdf({
        title, subtitle, columns, items,
        onProgress: (done, total) => setBusy({ done, total }),
      });
      const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      if (missing > 0) alert(`تم التنزيل. ${missing} سطر بدون مرفق — مكتوب في الفهرس "بدون مرفق".`);
    } catch (err) {
      alert("تعذّر تجهيز الملف المدمج: " + (err?.message || ""));
    } finally {
      setBusy(null);
    }
  }

  return (
    <button
      onClick={run}
      disabled={!!busy || attached === 0}
      title={attached === 0 ? "لا توجد مرفقات مرفوعة بعد" : "كل مرفقات الجدول في ملف PDF واحد، بترتيب الإضافة، مع فهرس في أول صفحة"}
      className="no-print border border-slate-300 bg-white text-slate-800 hover:bg-stone-50 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
    >
      <FileStack className="w-3.5 h-3.5" />
      {busy ? `جاري التجهيز ${busy.done}/${busy.total}...` : `تنزيل كل المرفقات PDF (${attached})`}
    </button>
  );
}
