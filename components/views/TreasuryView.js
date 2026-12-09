"use client";

import { Vault, FileSpreadsheet, Plus } from "lucide-react";
import { PrintHeader } from "../PrintHeader";
import { PrintButton } from "../PrintButton";
import { RowActions } from "../RowActions";
import { AttachmentCell } from "../AttachmentCell";
import { TreasuryCharts } from "../TreasuryCharts";

// Admins can change a row's date in place; everyone else just sees it.
function RowDate({ isAdmin, date, onChange }) {
  if (!isAdmin) return <span>{date}</span>;
  return (
    <input
      key={date}
      type="date"
      defaultValue={date || ""}
      onChange={(e) => { if (e.target.value && e.target.value !== date) onChange(e.target.value); }}
      className="border border-transparent hover:border-stone-300 focus:border-stone-400 rounded px-1 py-0.5 text-xs bg-transparent"
      title="تعديل التاريخ"
    />
  );
}

export function TreasuryView({
  isAdmin, treasuryData, t, totalDeposits, totalWithdrawals, netInvested, custodyRemaining, netProfit,
  setTreasuryField, setOverride, clearOverride, setTreasuryTextField, setView,
  newDeposit, setNewDeposit, addDeposit, deleteDeposit,
  newWithdrawal, setNewWithdrawal, addWithdrawal, deleteWithdrawal, updateTreasuryRowDate,
  attachTreasuryFile,
  overdueCustodyTotal, overdueLaborTotal, overdueSubcontractorsTotal, totalOverdueAmounts,
}) {
  if (!t) return null;

  return (
    <div className="p-6 max-w-3xl mx-auto print-area">
      <PrintHeader title="تقرير الخزينة الرئيسية" />
      <PrintButton />
      <div className="flex items-center gap-2 mb-1">
        <Vault className="w-5 h-5 text-amber-600" />
        <h1 className="text-2xl font-extrabold" style={{ fontFamily: "var(--font-cairo), sans-serif" }}>الخزينة الرئيسية</h1>
      </div>
      <div className="text-sm text-stone-500 mb-5">مرئية فقط للمدير، أو لمن يمنحه المدير الصلاحية صراحةً — لا تظهر لأي مهندس آخر.</div>

      <div className="bg-white border border-stone-200 rounded-lg p-4 mb-6">
        <div className="text-sm font-bold mb-3 flex items-center gap-1.5"><FileSpreadsheet className="w-4 h-4 text-emerald-700" /> ملفات مرجعية للاطّلاع</div>
        <div className="text-xs text-stone-500 mb-3">ملفات إكسل أو PDF يرفعها المدير كمرجع فقط — لا تُستخدم في أي حسابات تلقائية. أي شخص عنده صلاحية اطّلاع على الخزينة الرئيسية يقدر يفتح أو ينزّل هذه الملفات من عنده.</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="border border-stone-200 rounded-lg p-3 flex items-center justify-between gap-2">
            <span className="text-xs text-stone-600 font-bold">مصروفات العهدة (للاطّلاع)</span>
            <AttachmentCell
              path={t.custody_expenses_file_path} canEdit={isAdmin} inputId="treasury-custody-expenses"
              accept=".xlsx,.xls,.pdf" onUpload={(file) => attachTreasuryFile(file, "custody_expenses_file_path")}
            />
          </div>
          <div className="border border-stone-200 rounded-lg p-3 flex items-center justify-between gap-2">
            <span className="text-xs text-stone-600 font-bold">الداخل والخارج في حساب الشركة (للاطّلاع)</span>
            <AttachmentCell
              path={t.company_cashflow_file_path} canEdit={isAdmin} inputId="treasury-company-cashflow"
              accept=".xlsx,.xls,.pdf" onUpload={(file) => attachTreasuryFile(file, "company_cashflow_file_path")}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="bg-white border border-stone-200 rounded-lg p-4">
          <div className="text-xs text-stone-500 mb-1">صافي رأس المال المستثمر حتى تاريخه</div>
          <div className="text-lg font-bold text-slate-900" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{netInvested.toLocaleString()} ر.س</div>
        </div>
        <div className="bg-white border border-stone-200 rounded-lg p-4">
          <div className="text-xs text-stone-500 mb-1">صافي الربح / الخسارة</div>
          <div className={`text-lg font-bold ${netProfit < 0 ? "text-rose-700" : "text-emerald-700"}`} style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{netProfit.toLocaleString(undefined, { maximumFractionDigits: 2 })} ر.س</div>
        </div>
        <div className="bg-white border border-stone-200 rounded-lg p-4">
          <div className="text-xs text-stone-500 mb-1">إجمالي الرصيد المتبقي بالعهد</div>
          <div className="text-lg font-bold text-slate-900" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{custodyRemaining.toLocaleString()} ر.س</div>
        </div>
        <div className="bg-white border border-stone-200 rounded-lg p-4">
          <div className="text-xs text-stone-500 mb-1">مستخلصات خارجية وتعليات</div>
          <div className="text-lg font-bold text-slate-900" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{Number(t.external_claims).toLocaleString()} ر.س</div>
        </div>
      </div>

      <div className="bg-white border-2 border-rose-200 rounded-lg p-4 mb-6">
        <div className="text-sm font-bold mb-1 text-rose-800">المبالغ المتأخرة</div>
        <div className="text-xs text-stone-500 mb-3">مبالغ مستحقة من الخزينة الرئيسية لمواقع أو جهات معيّنة ولسه متسددتش — مخصومة أصلاً من صافي الربح أعلاه.</div>

        <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 mb-4 text-center">
          <div className="text-xs text-rose-700 mb-1">إجمالي المبالغ المتأخرة</div>
          <div className="text-xl font-bold text-rose-800" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{totalOverdueAmounts.toLocaleString(undefined, { maximumFractionDigits: 2 })} ر.س</div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
          <button onClick={() => setView("needs")} className="text-right bg-stone-50 border border-stone-200 rounded-lg p-3 hover:bg-stone-100">
            <div className="text-xs text-stone-500 mb-1">العهدة المتأخرة للمواقع</div>
            <div className="font-bold text-rose-700" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{overdueCustodyTotal.toLocaleString()} ر.س</div>
            <div className="text-[10px] text-stone-400 mt-1">دوس لتفاصيل كل موقع</div>
          </button>
          <button onClick={() => setView("needs")} className="text-right bg-stone-50 border border-stone-200 rounded-lg p-3 hover:bg-stone-100">
            <div className="text-xs text-stone-500 mb-1">المبالغ المتأخرة للعمالة</div>
            <div className="font-bold text-rose-700" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{overdueLaborTotal.toLocaleString()} ر.س</div>
            <div className="text-[10px] text-stone-400 mt-1">دوس لتفاصيل كل موقع</div>
          </button>
          <button onClick={() => setView("needs")} className="text-right bg-stone-50 border border-stone-200 rounded-lg p-3 hover:bg-stone-100">
            <div className="text-xs text-stone-500 mb-1">مقاولو الباطن المتأخرين</div>
            <div className="font-bold text-rose-700" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{overdueSubcontractorsTotal.toLocaleString()} ر.س</div>
            <div className="text-[10px] text-stone-400 mt-1">دوس لتفاصيل كل موقع</div>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="text-xs text-stone-500">
            مبلغ الضريبة المتأخر <span className="text-stone-400">(يدوي)</span>
            {isAdmin ? (
              <input
                defaultValue={t.overdue_tax}
                onBlur={(e) => setTreasuryField("overdue_tax", e.target.value.replace(/[^0-9.-]/g, ""))}
                className="mt-1 w-full border border-stone-300 rounded-lg px-3 py-2 text-sm text-rose-700 font-bold"
                style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}
              />
            ) : (
              <div className="mt-1 font-bold text-rose-700" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{Number(t.overdue_tax).toLocaleString()} ر.س</div>
            )}
          </label>
          <div className="text-xs text-stone-500">
            متعلقات أخرى متأخرة <span className="text-stone-400">(بيان ومبلغ يدوي)</span>
            {isAdmin ? (
              <div className="flex flex-col gap-1.5 mt-1">
                <input
                  defaultValue={t.other_pending_description}
                  onBlur={(e) => setTreasuryTextField("other_pending_description", e.target.value)}
                  placeholder="وصف المبلغ (اختياري)"
                  className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  defaultValue={t.other_pending_amount}
                  onBlur={(e) => setTreasuryField("other_pending_amount", e.target.value.replace(/[^0-9.-]/g, ""))}
                  placeholder="المبلغ"
                  className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm text-rose-700 font-bold"
                  style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}
                />
              </div>
            ) : (
              <div className="mt-1">
                {t.other_pending_description && <div className="text-stone-600 mb-0.5">{t.other_pending_description}</div>}
                <div className="font-bold text-rose-700" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{Number(t.other_pending_amount).toLocaleString()} ر.س</div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white border border-stone-200 rounded-lg p-4 mb-6">
        <div className="text-sm font-bold mb-3">بيان حركة الحسابات</div>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs text-stone-500">
            المدفوع من رأس المال <span className="text-stone-400">({t.override_capital_paid != null ? "معدَّل يدويًا" : "محسوب تلقائيًا"})</span>
            {isAdmin ? (
              <div className="flex items-center gap-1 mt-1">
                <input defaultValue={totalDeposits} onBlur={(e) => setOverride("override_capital_paid", e.target.value.replace(/[^0-9.-]/g, ""))} className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm text-slate-900" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }} />
                {t.override_capital_paid != null && <button onClick={() => clearOverride("override_capital_paid")} className="text-xs text-amber-700 border border-amber-300 rounded px-2 py-2 whitespace-nowrap">تلقائي</button>}
              </div>
            ) : (
              <div className="mt-1 font-bold text-slate-900" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{totalDeposits.toLocaleString()}</div>
            )}
          </label>
          <label className="text-xs text-stone-500">
            الراجع من رأس المال للشركاء <span className="text-stone-400">({t.override_capital_returned != null ? "معدَّل يدويًا" : "محسوب تلقائيًا"})</span>
            {isAdmin ? (
              <div className="flex items-center gap-1 mt-1">
                <input defaultValue={totalWithdrawals} onBlur={(e) => setOverride("override_capital_returned", e.target.value.replace(/[^0-9.-]/g, ""))} className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm text-slate-900" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }} />
                {t.override_capital_returned != null && <button onClick={() => clearOverride("override_capital_returned")} className="text-xs text-amber-700 border border-amber-300 rounded px-2 py-2 whitespace-nowrap">تلقائي</button>}
              </div>
            ) : (
              <div className="mt-1 font-bold text-slate-900" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{totalWithdrawals.toLocaleString()}</div>
            )}
          </label>
          <label className="text-xs text-stone-500">
            صافي الربح والخسارة <span className="text-stone-400">({t.override_net_profit != null ? "معدَّل يدويًا" : "محسوب تلقائيًا"})</span>
            {isAdmin ? (
              <div className="flex items-center gap-1 mt-1">
                <input defaultValue={netProfit} onBlur={(e) => setOverride("override_net_profit", e.target.value.replace(/[^0-9.-]/g, ""))} className={`w-full border border-stone-300 rounded-lg px-3 py-2 text-sm font-bold ${netProfit < 0 ? "text-rose-700" : "text-emerald-700"}`} style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }} />
                {t.override_net_profit != null && <button onClick={() => clearOverride("override_net_profit")} className="text-xs text-amber-700 border border-amber-300 rounded px-2 py-2 whitespace-nowrap">تلقائي</button>}
              </div>
            ) : (
              <div className={`mt-1 font-bold ${netProfit < 0 ? "text-rose-700" : "text-emerald-700"}`} style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{netProfit.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
            )}
          </label>
          {[
            ["external_claims", "رصيد الشركة من مستخلصات خارجية وتعليات"],
            ["cash_custody_remaining", "المتبقي بالعهدة (كاش)"],
            ["company_sheet_remaining", "المتبقي بشيت الشركة"],
          ].map(([key, label]) => (
            <label key={key} className="text-xs text-stone-500">
              {label}
              {isAdmin ? (
                <input defaultValue={t[key]} onBlur={(e) => setTreasuryField(key, e.target.value.replace(/[^0-9.-]/g, ""))} className="mt-1 w-full border border-stone-300 rounded-lg px-3 py-2 text-sm text-slate-900" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }} />
              ) : (
                <div className="mt-1 font-bold text-slate-900" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{Number(t[key]).toLocaleString()}</div>
              )}
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div>
          <div className="text-sm font-bold mb-2">إيداعات رأس المال</div>
          {isAdmin && (
            <div className="flex flex-wrap gap-2 mb-3">
              <input value={newDeposit.amount} onChange={(e) => setNewDeposit((f) => ({ ...f, amount: e.target.value.replace(/[^0-9]/g, "") }))} placeholder="المبلغ" className="w-24 border border-stone-300 rounded-lg px-2 py-2 text-sm" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }} />
              <input value={newDeposit.desc} onChange={(e) => setNewDeposit((f) => ({ ...f, desc: e.target.value }))} placeholder="البيان" className="flex-1 min-w-0 border border-stone-300 rounded-lg px-2 py-2 text-sm" />
              <input type="date" value={newDeposit.date} onChange={(e) => setNewDeposit((f) => ({ ...f, date: e.target.value }))} title="تاريخ الإيداع" className="border border-stone-300 rounded-lg px-2 py-2 text-xs" />
              <button onClick={addDeposit} className="bg-slate-900 text-white px-3 py-2 rounded-lg"><Plus className="w-4 h-4" /></button>
            </div>
          )}
          <div className="bg-white border border-stone-200 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 text-stone-500 text-xs"><tr><th className="text-right p-2">التاريخ</th><th className="text-right p-2">المبلغ</th><th className="text-right p-2">البيان</th>{isAdmin && <th className="text-right p-2">إجراءات</th>}</tr></thead>
              <tbody>
                {treasuryData.deposits.map((dep) => (
                  <tr key={dep.id} className="border-t border-stone-100">
                    <td className="p-2 text-stone-500" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}><RowDate isAdmin={isAdmin} date={dep.date} onChange={(v) => updateTreasuryRowDate("treasury_deposits", dep.id, v)} /></td>
                    <td className="p-2 font-bold" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{Number(dep.amount).toLocaleString()}</td>
                    <td className="p-2 text-stone-600">{dep.description}</td>
                    {isAdmin && <td className="p-2"><RowActions canManage={true} onDelete={() => deleteDeposit(dep.id)} /></td>}
                  </tr>
                ))}
                <tr className="border-t border-stone-200 bg-stone-50 font-bold"><td className="p-2" colSpan={2}>الإجمالي</td><td className="p-2" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{totalDeposits.toLocaleString()}</td>{isAdmin && <td className="p-2"></td>}</tr>
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div className="text-sm font-bold mb-2">الراجع للشركاء من رأس المال</div>
          {isAdmin && (
            <div className="flex flex-wrap gap-2 mb-3">
              <input value={newWithdrawal.amount} onChange={(e) => setNewWithdrawal((f) => ({ ...f, amount: e.target.value.replace(/[^0-9]/g, "") }))} placeholder="المبلغ" className="w-24 border border-stone-300 rounded-lg px-2 py-2 text-sm" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }} />
              <input value={newWithdrawal.notes} onChange={(e) => setNewWithdrawal((f) => ({ ...f, notes: e.target.value }))} placeholder="ملاحظات" className="flex-1 min-w-0 border border-stone-300 rounded-lg px-2 py-2 text-sm" />
              <input type="date" value={newWithdrawal.date} onChange={(e) => setNewWithdrawal((f) => ({ ...f, date: e.target.value }))} title="تاريخ الدفعة" className="border border-stone-300 rounded-lg px-2 py-2 text-xs" />
              <button onClick={addWithdrawal} className="bg-slate-900 text-white px-3 py-2 rounded-lg"><Plus className="w-4 h-4" /></button>
            </div>
          )}
          <div className="bg-white border border-stone-200 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 text-stone-500 text-xs"><tr><th className="text-right p-2">التاريخ</th><th className="text-right p-2">المبلغ</th><th className="text-right p-2">ملاحظات</th>{isAdmin && <th className="text-right p-2">إجراءات</th>}</tr></thead>
              <tbody>
                {treasuryData.withdrawals.map((w) => (
                  <tr key={w.id} className="border-t border-stone-100">
                    <td className="p-2 text-stone-500" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}><RowDate isAdmin={isAdmin} date={w.date} onChange={(v) => updateTreasuryRowDate("treasury_withdrawals", w.id, v)} /></td>
                    <td className="p-2 font-bold" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{Number(w.amount).toLocaleString()}</td>
                    <td className="p-2 text-stone-600">{w.notes}</td>
                    {isAdmin && <td className="p-2"><RowActions canManage={true} onDelete={() => deleteWithdrawal(w.id)} /></td>}
                  </tr>
                ))}
                <tr className="border-t border-stone-200 bg-stone-50 font-bold"><td className="p-2" colSpan={2}>الإجمالي</td><td className="p-2" style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}>{totalWithdrawals.toLocaleString()}</td>{isAdmin && <td className="p-2"></td>}</tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <TreasuryCharts
        deposits={treasuryData.deposits} withdrawals={treasuryData.withdrawals}
        totalDeposits={totalDeposits} totalWithdrawals={totalWithdrawals} netInvested={netInvested} netProfit={netProfit}
        hasOverrides={t.override_capital_paid != null || t.override_capital_returned != null}
      />

      {isAdmin && (
        <div className="bg-stone-50 border border-stone-200 rounded-lg p-3 text-xs text-stone-500">
          منح صلاحية الاطّلاع على الخزينة الرئيسية، والتعديل والحذف على العهدة والمصروفات، وصلاحيات تبويبات &quot;المزيد&quot;، كلها بقت من صفحة &quot;إدارة المستخدمين&quot;.
        </div>
      )}
    </div>
  );
}
