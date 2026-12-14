import React, { useState } from 'react';
import { Receipt, Plus } from 'lucide-react';
import { useStore, store } from '../services/store';
import { OperatingExpense } from '../types';

export const ExpensesView: React.FC = () => {
  const { expenses, sales, currentUser } = useStore();
  const [showAddModal, setShowAddModal] = useState(false);

  const [date, setDate] = useState('2026-10-20');
  const [category, setCategory] = useState<OperatingExpense['category']>('Utilities');
  const [amount, setAmount] = useState(250.00);
  const [description, setDescription] = useState('');

  const isStaff = currentUser.role === 'staff';

  const totalRevenue = sales.reduce((acc, s) => acc + s.totalRevenue, 0);
  const totalFoodCost = sales.reduce((acc, s) => acc + s.totalFoodCost, 0);
  const grossProfit = totalRevenue - totalFoodCost;
  const totalExpenses = expenses.reduce((acc, e) => acc + e.amount, 0);
  const netProfit = grossProfit - totalExpenses;
  const netMarginPercent = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await store.addExpense({
        date,
        category,
        amount: Number(amount),
        description
      });
      setShowAddModal(false);
      setDescription('');
    } catch (err: any) {
      store.showToast(`Expense failed: ${err.message}`, 'error');
    }
  };

  return (
    <div className="space-y-8">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/[0.06]">
        <div>
          <div className="text-xs font-mono text-[#D97043] tracking-widest uppercase mb-1">
            FR-13 / Financial Operations &amp; Overhead
          </div>
          <h1 className="text-2xl font-serif font-normal text-[#FBF9F5] tracking-tight">
            Operating Expenses &amp; Net Profit Analysis
          </h1>
          <p className="text-xs text-[#8C847A] mt-1">
            Record monthly overhead expenses (lease, utilities, payroll, equipment) and compare directly against sales to evaluate bottom-line viability.
          </p>
        </div>

        {!isStaff && (
          <button
            onClick={() => setShowAddModal(true)}
            className="px-3.5 py-2 bg-[#D97043] hover:bg-[#C25E34] text-white rounded-xl text-xs font-mono font-semibold transition flex items-center gap-1.5 shadow-glass"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>Record Expense</span>
          </button>
        )}
      </div>

      <div className="glass-card p-6 rounded-2xl space-y-4">
        <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-[#8C847A]">
          Executive Profit &amp; Loss Statement (All Recorded Data):
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-center font-mono">
          <div className="p-4 glass-card rounded-xl border border-white/[0.06]">
            <span className="text-xs font-sans text-[#8C847A] uppercase font-semibold">Gross Sales Revenue</span>
            <div className="text-xl font-bold text-[#FBF9F5] mt-1.5">+{totalRevenue.toFixed(2)} AZN</div>
            <span className="text-[11px] text-[#729B79] font-sans font-medium mt-1 block">100% Top-line</span>
          </div>

          <div className="p-4 glass-card rounded-xl border border-white/[0.06]">
            <span className="text-xs font-sans text-[#8C847A] uppercase font-semibold">Ingredient Food Cost</span>
            <div className="text-xl font-bold text-[#D49B45] mt-1.5">-{totalFoodCost.toFixed(2)} AZN</div>
            <span className="text-[11px] text-[#8C847A] font-sans mt-1 block">
              {totalRevenue > 0 ? ((totalFoodCost / totalRevenue) * 100).toFixed(1) : 0}% food cost ratio
            </span>
          </div>

          <div className="p-4 glass-card rounded-xl border border-white/[0.06]">
            <span className="text-xs font-sans text-[#8C847A] uppercase font-semibold">Operating Overhead</span>
            <div className="text-xl font-bold text-[#E0796B] mt-1.5">-{totalExpenses.toFixed(2)} AZN</div>
            <span className="text-[11px] text-[#8C847A] font-sans mt-1 block">{expenses.length} bills categorized</span>
          </div>

          <div className="p-4 glass-card rounded-xl border border-white/[0.06]">
            <span className="text-xs font-sans text-[#8C847A] uppercase font-semibold">Net Operating Income</span>
            <div className={`text-xl font-bold mt-1.5 ${netProfit >= 0 ? 'text-[#729B79]' : 'text-[#E0796B]'}`}>
              {netProfit.toFixed(2)} AZN
            </div>
            <span className="text-[11px] text-[#8C847A] font-sans mt-1 block">
              {netMarginPercent.toFixed(1)}% net margin
            </span>
          </div>
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden shadow-glass border border-white/[0.07]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white/[0.02] text-[#8C847A] font-mono uppercase tracking-wider border-b border-white/[0.06]">
              <tr>
                <th className="p-4">Transaction Date</th>
                <th className="p-4">Expense Classification</th>
                <th className="p-4">Description / Memo</th>
                <th className="p-4 text-right">Amount (AZN)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04] text-[#C5BCB1]">
              {expenses.map(exp => (
                <tr key={exp.id} className="hover:bg-white/[0.02] transition">
                  <td className="p-4 font-mono text-[#8C847A]">{exp.date}</td>
                  <td className="p-4">
                    <span className="px-2.5 py-1 rounded bg-white/[0.04] text-[#C5BCB1] text-xs font-mono border border-white/[0.06]">
                      {exp.category}
                    </span>
                  </td>
                  <td className="p-4 font-serif font-medium text-sm text-[#FBF9F5]">{exp.description}</td>
                  <td className="p-4 text-right font-mono font-bold text-[#D97043]">
                    -{exp.amount.toFixed(2)} AZN
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <form onSubmit={handleAddExpense} className="glass-modal rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-white/[0.1]">
            <div>
              <h3 className="text-base font-serif font-medium text-[#FBF9F5] flex items-center gap-2">
                <Receipt className="w-5 h-5 text-[#D97043]" strokeWidth={1.75} />
                <span>Record Operational Expense Bill</span>
              </h3>
              <p className="text-xs text-[#8C847A] mt-1">
                Enter expense details to update monthly operating overhead and net financial calculations.
              </p>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-[#8C847A] mb-1">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-[#8C847A] mb-1">Expense Category</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as any)}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs bg-[#1C1A18]"
              >
                <option value="Rent">Rent &amp; Commercial Lease</option>
                <option value="Utilities">Utilities (Gas, Electric, Water)</option>
                <option value="Staff Wages">Staff Wages &amp; Kitchen Payroll</option>
                <option value="Equipment Maintenance">Equipment Maintenance &amp; Service</option>
                <option value="Marketing">Marketing &amp; Guest Acquisition</option>
                <option value="Miscellaneous">Miscellaneous Overhead</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-[#8C847A] mb-1">Amount (AZN)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={e => setAmount(Number(e.target.value))}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-[#8C847A] mb-1">Description / Memo</label>
              <input
                type="text"
                required
                placeholder="e.g. Weekly restaurant linen service, Coffee machine repair"
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-1/3 py-2.5 glass-card hover:bg-white/[0.08] text-[#C5BCB1] rounded-xl text-xs font-mono"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="w-2/3 py-2.5 bg-[#D97043] hover:bg-[#C25E34] text-white rounded-xl text-xs font-mono font-bold uppercase tracking-wider shadow-glass"
              >
                Save Expense Record
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
