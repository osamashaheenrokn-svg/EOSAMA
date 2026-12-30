"use client";

import { useState } from "react";
import { Plus, Pencil } from "lucide-react";
import { PrintHeader } from "../PrintHeader";
import { PrintButton } from "../PrintButton";
import { AttachmentCell } from "../AttachmentCell";
import { MergedAttachmentsButton } from "../MergedAttachmentsButton";
import { RowActions } from "../RowActions";
import { AutoInput } from "../AutoField";

function LaborCostRow({ l, canEditDelete, updateRow, deleteRow, attachFile }) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <tr className="border-t border-stone-100 bg-amber-50">
        <td className="p-2"><AutoInput value={l.week ?? ""} clean={(v) => v.replace(/[^0-9]/g, "")} onSave={(v) => updateRow("labor_costs", l.id, { week: (v ? Number(v) : null) })} className="w-16 border border-stone-300 rounded px-2 py-1 text-sm" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }} /></td>
        <td className="p-2"><AutoInput debounce={0} type="date" value={l.from_date ?? ""} onSave={(v) => updateRow("labor_costs", l.id, { from_date: (v || null) })} className="border border-stone-300 rounded px-2 py-1 text-sm" /></td>
        <td className="p-2"><AutoInput debounce={0} type="date" value={l.to_date ?? ""} onSave={(v) => updateRow("labor_costs", l.id, { to_date: (v || null) })} className="border border-stone-300 rounded px-2 py-1 text-sm" /></td>
        <td className="p-2"><AutoInput value={l.count ?? ""} clean={(v) => v.replace(/[^0-9]/g, "")} onSave={(v) => updateRow("labor_costs", l.id, { count: (v ? Number(v) : null) })} className="w-16 border border-stone-300 rounded px-2 py-1 text-sm" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }} /></td>
        <td className="p-2"><AutoInput value={l.cost ?? ""} clean={(v) => v.replace(/[^0-9]/g, "")} validate={(v) => (String(v).trim() ? true : "حقل مطلوب")} onSave={(v) => updateRow("labor_costs", l.id, { cost: Number(v) })} className="w-28 border border-stone-300 rounded px-2 py-1 text-sm" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }} /></td>
        <td className="p-2"><AutoInput value={l.notes ?? ""} onSave={(v) => updateRow("labor_costs", l.id, { notes: v.trim() })} className="w-full border border-stone-300 rounded px-2 py-1 text-sm" /></td>
        <td className="p-2"></td>
        <td className="p-2">
          <div className="flex items-center gap-1">
            <button onClick={() => setEditing(false)} title="إغلاق التعديل (التغييرات بتتحفظ تلقائيًا)" className="text-slate-700 border border-stone-300 bg-white rounded px-2 py-0.5 text-xs font-bold">تم</button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr className="border-t border-stone-100">
      <td className="p-2 font-bold" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{l.week}</td>
      <td className="p-2 text-stone-500" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{l.from_date}</td>
      <td className="p-2 text-stone-500" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{l.to_date}</td>
      <td className="p-2" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{l.count}</td>
      <td className="p-2 font-bold" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{Number(l.cost).toLocaleString()}</td>
      <td className="p-2 text-stone-600">{l.notes}</td>
      <td className="p-2"><AttachmentCell path={l.attachment_path} canEdit={canEditDelete} inputId={`lc-${l.id}`} onUpload={(file) => attachFile("labor_costs", l.id, file)} /></td>
      <td className="p-2">
        <div className="flex items-center gap-1">
          {canEditDelete && (
            <button onClick={() => setEditing(true)} title="تعديل" className="text-slate-500 hover:text-slate-900 border border-stone-300 rounded px-1.5 py-1">
              <Pencil className="w-3.5 h-3.5" />
            </button>
          )}
          <RowActions canManage={canEditDelete} onDelete={() => deleteRow("labor_costs", l.id)} />
        </div>
      </td>
    </tr>
  );
}

function LaborPaymentRow({ l, canEditDelete, updateRow, deleteRow, attachFile }) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <tr className="border-t border-stone-100 bg-amber-50">
        <td className="p-2"><AutoInput value={l.payment_number ?? ""} clean={(v) => v.replace(/[^0-9]/g, "")} validate={(v) => (String(v).trim() ? true : "حقل مطلوب")} onSave={(v) => updateRow("labor_payments", l.id, { payment_number: Number(v) })} className="w-20 border border-stone-300 rounded px-2 py-1 text-sm" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }} /></td>
        <td className="p-2"><AutoInput debounce={0} type="date" value={l.date ?? ""} onSave={(v) => updateRow("labor_payments", l.id, { date: (v || null) })} className="border border-stone-300 rounded px-2 py-1 text-sm" /></td>
        <td className="p-2"><AutoInput value={l.amount ?? ""} clean={(v) => v.replace(/[^0-9]/g, "")} validate={(v) => (String(v).trim() ? true : "حقل مطلوب")} onSave={(v) => updateRow("labor_payments", l.id, { amount: Number(v) })} className="w-28 border border-stone-300 rounded px-2 py-1 text-sm" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }} /></td>
        <td className="p-2"></td>
        <td className="p-2">
          <div className="flex items-center gap-1">
            <button onClick={() => setEditing(false)} title="إغلاق التعديل (التغييرات بتتحفظ تلقائيًا)" className="text-slate-700 border border-stone-300 bg-white rounded px-2 py-0.5 text-xs font-bold">تم</button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr className="border-t border-stone-100">
      <td className="p-2 font-bold" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>دفعة {l.payment_number}</td>
      <td className="p-2 text-stone-500" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{l.date}</td>
      <td className="p-2 font-bold text-emerald-700" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{Number(l.amount).toLocaleString()}</td>
      <td className="p-2"><AttachmentCell path={l.attachment_path} canEdit={canEditDelete} inputId={`lp-${l.id}`} onUpload={(file) => attachFile("labor_payments", l.id, file)} /></td>
      <td className="p-2">
        <div className="flex items-center gap-1">
          {canEditDelete && (
            <button onClick={() => setEditing(true)} title="تعديل" className="text-slate-500 hover:text-slate-900 border border-stone-300 rounded px-1.5 py-1">
              <Pencil className="w-3.5 h-3.5" />
            </button>
          )}
          <RowActions canManage={canEditDelete} onDelete={() => deleteRow("labor_payments", l.id)} />
        </div>
      </td>
    </tr>
  );
}

export function LaborTab({
  active, isOwner, canEditDelete, projLaborCost, projLaborPaid, laborCosts, laborPayments,
  newLaborCost, setNewLaborCost, addLaborCost, newLaborPayment, setNewLaborPayment, addLaborPayment,
  deleteRow, attachFile, updateRow,
}) {
  return (
    <div className="print-area">
      <PrintHeader title="تقرير العمالة" />
      <PrintButton />
      <div className="text-xs text-stone-500 mb-3">العمالة مقسّمة لخانتين: التكاليف لوحدها، والمسدد لوحده. التعديل والحذف ورفع المرفقات متاح للمدير، أو لمن يمنحه المدير الصلاحية صراحةً.</div>
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-white border border-stone-200 rounded-lg p-3">
          <div className="text-xs text-stone-500 mb-1">إجمالي التكاليف</div>
          <div className="text-lg font-bold text-slate-900" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{projLaborCost.toLocaleString()} ر.س</div>
        </div>
        <div className="bg-white border border-stone-200 rounded-lg p-3">
          <div className="text-xs text-stone-500 mb-1">إجمالي المسدد</div>
          <div className="text-lg font-bold text-emerald-700" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{projLaborPaid.toLocaleString()} ر.س</div>
        </div>
        <div className="bg-white border border-stone-200 rounded-lg p-3">
          {/* Negative = paid more than the costs so far; it is used up by the next costs. */}
          <div className="text-xs text-stone-500 mb-1">
            {projLaborCost - projLaborPaid < 0 ? "مدفوع زيادة (يُخصم من التكاليف الجاية)" : "المتبقي (مطلوب سداده)"}
          </div>
          <div className={`text-lg font-bold ${projLaborCost - projLaborPaid > 0 ? "text-rose-700" : projLaborCost - projLaborPaid < 0 ? "text-amber-700" : "text-stone-500"}`} style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}><span dir="ltr">{(projLaborCost - projLaborPaid).toLocaleString()}</span> ر.س</div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
        <div className="text-sm font-bold">التكاليف</div>
        <MergedAttachmentsButton
          title={`مرفقات تكاليف العمالة${active?.name ? ` — ${active.name}` : ""}`}
          subtitle={`بترتيب الإضافة — تاريخ الإصدار ${new Date().toLocaleDateString("en-CA")}`}
          fileName={`labor-costs-attachments-${new Date().toLocaleDateString("en-CA")}.pdf`}
          columns={[
            { label: "م", width: 0.06 }, { label: "الأسبوع", width: 0.1 }, { label: "من", width: 0.15 }, { label: "إلى", width: 0.15 },
            { label: "العدد", width: 0.08 }, { label: "التكلفة", width: 0.13 }, { label: "ملاحظات", width: 0.19 }, { label: "يبدأ من صفحة", width: 0.14 },
          ]}
          items={[...laborCosts].sort((a, b) => (a.created_at || "").localeCompare(b.created_at || "")).map((l) => ({
            label: `الأسبوع ${l.week}${l.from_date ? ` (${l.from_date} إلى ${l.to_date || "—"})` : ""}`,
            cells: [l.week ?? "—", l.from_date || "—", l.to_date || "—", l.count ?? "—", Number(l.cost).toLocaleString("en-US"), l.notes || "—"],
            path: l.attachment_path,
          }))}
        />
      </div>
      {isOwner && (
        <div className="flex flex-wrap gap-2 mb-3">
          <input value={newLaborCost.week} onChange={(e) => setNewLaborCost((f) => ({ ...f, week: e.target.value.replace(/[^0-9]/g, "") }))} placeholder="رقم الأسبوع" className="border border-stone-300 rounded-lg px-3 py-2 text-sm w-28" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }} />
          <input type="date" value={newLaborCost.from} onChange={(e) => setNewLaborCost((f) => ({ ...f, from: e.target.value }))} className="border border-stone-300 rounded-lg px-3 py-2 text-sm" />
          <input type="date" value={newLaborCost.to} onChange={(e) => setNewLaborCost((f) => ({ ...f, to: e.target.value }))} className="border border-stone-300 rounded-lg px-3 py-2 text-sm" />
          <input value={newLaborCost.count} onChange={(e) => setNewLaborCost((f) => ({ ...f, count: e.target.value.replace(/[^0-9]/g, "") }))} placeholder="عدد العمالة" className="border border-stone-300 rounded-lg px-3 py-2 text-sm w-28" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }} />
          <input value={newLaborCost.cost} onChange={(e) => setNewLaborCost((f) => ({ ...f, cost: e.target.value.replace(/[^0-9]/g, "") }))} placeholder="تكاليف العمالة" className="border border-stone-300 rounded-lg px-3 py-2 text-sm w-36" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }} />
          <input value={newLaborCost.notes} onChange={(e) => setNewLaborCost((f) => ({ ...f, notes: e.target.value }))} placeholder="ملاحظات" className="flex-1 border border-stone-300 rounded-lg px-3 py-2 text-sm min-w-[160px]" />
          <button onClick={addLaborCost} className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-1"><Plus className="w-4 h-4" /> إضافة</button>
        </div>
      )}
      <div className="bg-white border border-stone-200 rounded-lg overflow-hidden mb-6">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-stone-500 text-xs">
            <tr><th className="text-right p-2">الأسبوع</th><th className="text-right p-2">من</th><th className="text-right p-2">إلى</th><th className="text-right p-2">عدد العمالة</th><th className="text-right p-2">التكلفة</th><th className="text-right p-2">ملاحظات</th><th className="text-right p-2">المرفق</th><th className="text-right p-2">إجراءات</th></tr>
          </thead>
          <tbody>
            {laborCosts.length === 0 && (<tr><td colSpan={8} className="text-center text-stone-400 p-4">لا توجد تكاليف مسجّلة بعد.</td></tr>)}
            {laborCosts.map((l) => (
              <LaborCostRow key={l.id} l={l} canEditDelete={canEditDelete} updateRow={updateRow} deleteRow={deleteRow} attachFile={attachFile} />
            ))}
            <tr className="border-t border-stone-200 bg-stone-50 font-bold">
              <td className="p-2" colSpan={4}>الإجمالي</td>
              <td className="p-2" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{projLaborCost.toLocaleString()}</td>
              <td className="p-2" colSpan={3}></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="text-sm font-bold mb-2">المسدد</div>
      {isOwner && (
        <div className="flex flex-wrap gap-2 mb-3">
          <input value={newLaborPayment.paymentNumber} onChange={(e) => setNewLaborPayment((f) => ({ ...f, paymentNumber: e.target.value.replace(/[^0-9]/g, "") }))} placeholder="رقم الدفعة" className="border border-stone-300 rounded-lg px-3 py-2 text-sm w-28" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }} />
          <input type="date" value={newLaborPayment.date} onChange={(e) => setNewLaborPayment((f) => ({ ...f, date: e.target.value }))} className="border border-stone-300 rounded-lg px-3 py-2 text-sm" />
          <input value={newLaborPayment.amount} onChange={(e) => setNewLaborPayment((f) => ({ ...f, amount: e.target.value.replace(/[^0-9]/g, "") }))} placeholder="المبلغ المسدد" className="border border-stone-300 rounded-lg px-3 py-2 text-sm w-32" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }} />
          <button onClick={addLaborPayment} className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-1"><Plus className="w-4 h-4" /> إضافة</button>
        </div>
      )}
      <div className="bg-white border border-stone-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-stone-500 text-xs">
            <tr><th className="text-right p-2">رقم الدفعة</th><th className="text-right p-2">التاريخ</th><th className="text-right p-2">المبلغ</th><th className="text-right p-2">المرفق</th><th className="text-right p-2">إجراءات</th></tr>
          </thead>
          <tbody>
            {laborPayments.length === 0 && (<tr><td colSpan={5} className="text-center text-stone-400 p-4">لا يوجد مسدد بعد.</td></tr>)}
            {laborPayments.map((l) => (
              <LaborPaymentRow key={l.id} l={l} canEditDelete={canEditDelete} updateRow={updateRow} deleteRow={deleteRow} attachFile={attachFile} />
            ))}
            <tr className="border-t border-stone-200 bg-stone-50 font-bold">
              <td className="p-2" colSpan={2}>الإجمالي</td>
              <td className="p-2 text-emerald-700" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{projLaborPaid.toLocaleString()}</td>
              <td className="p-2" colSpan={2}></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
