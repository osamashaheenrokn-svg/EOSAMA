"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AlertTriangle, Check, Loader2, RefreshCw } from "lucide-react";
import { getSaveStatus, getServerSaveStatus, subscribeSaveStatus } from "@/lib/saveStatus";

const T = {
  ar: { saving: "جاري الحفظ...", saved: "تم الحفظ ✓", retrying: "فشل الحفظ – جاري إعادة المحاولة", failed: "فشل الحفظ", idle: "كل التغييرات محفوظة", next: "المحاولة التالية بعد" },
  en: { saving: "Saving...", saved: "Saved ✓", retrying: "Save failed – retrying", failed: "Save failed", idle: "All changes saved", next: "next try in" },
};

function hhmm(d, lang) {
  return d.toLocaleTimeString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { hour: "2-digit", minute: "2-digit" });
}

// Always-visible save status for the header: Saving… / Saved ✓ HH:MM / Save failed – retrying.
export function SaveIndicator({ lang = "ar" }) {
  const s = useSyncExternalStore(subscribeSaveStatus, getSaveStatus, getServerSaveStatus);
  const t = T[lang] || T.ar;
  let cls = "bg-slate-800 text-stone-300";
  let icon = <Check className="w-3.5 h-3.5" />;
  let text = s.lastSavedAt ? `${t.saved} ${hhmm(s.lastSavedAt, lang)}` : t.idle;
  if (s.status === "saving") {
    icon = <Loader2 className="w-3.5 h-3.5 animate-spin" />;
    text = t.saving;
  } else if (s.status === "retrying") {
    cls = "bg-rose-700 text-white";
    icon = <RefreshCw className="w-3.5 h-3.5 animate-spin [animation-duration:2s]" />;
    text = t.retrying;
  } else if (s.status === "failed") {
    cls = "bg-rose-700 text-white";
    icon = <AlertTriangle className="w-3.5 h-3.5" />;
    text = t.failed;
  } else if (s.status === "saved" && s.lastSavedAt) {
    cls = "bg-slate-800 text-emerald-300";
  }
  const detail = s.status === "retrying" || s.status === "failed" ? s.error : null;
  return (
    <div
      role="status"
      aria-live="polite"
      data-save-status={s.status}
      title={detail || undefined}
      className={`no-print text-xs px-3 py-2 rounded flex items-center gap-1.5 font-bold whitespace-nowrap ${cls}`}
    >
      {icon}
      <span>{text}</span>
    </div>
  );
}

// Small toast: "Ahmed updated the custody table — the page was refreshed".
export function RemoteChangeNotice({ notice, onClose }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!notice) return;
    const show = setTimeout(() => setVisible(true), 0);
    const hide = setTimeout(() => { setVisible(false); onClose?.(); }, 7000);
    return () => { clearTimeout(show); clearTimeout(hide); };
  }, [notice, onClose]);
  if (!notice || !visible) return null;
  return (
    <div role="status" className="no-print fixed bottom-4 left-4 z-50 max-w-sm bg-white border border-amber-300 shadow-lg rounded-lg px-4 py-3 text-sm flex items-start gap-2">
      <RefreshCw className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
      <div>
        <div className="font-bold text-stone-800">{notice.text}</div>
        <div className="text-xs text-stone-500 mt-0.5">{notice.sub}</div>
      </div>
    </div>
  );
}
