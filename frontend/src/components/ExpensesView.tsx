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
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-ink/[0.06]">
        <div>
          <h1 className="text-xl font-semibold text-ink tracking-tight">
            Expenses and profit
          </h1>
          <p className="text-xs text-ink-3 mt-1">
            Record overhead such as rent, utilities and payroll, and see what is left after sales.
          </p>
        </div>

        {!isStaff && (
          <button
            onClick={() => setShowAddModal(true)}
            className="px-3.5 py-2 bg-accent hover:bg-accent-strong text-white rounded-xl text-xs font-mono font-semibold transition flex items-center gap-1.5 shadow-glass"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>Record Expense</span>
          </button>
        )}
      </div>

      <div className="glass-card p-6 rounded-2xl space-y-4">
        <h3 className="text-xs font-mono font-semibold text-ink-3">
          Profit and loss, all recorded data
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-center font-mono">
          <div className="p-4 glass-card rounded-xl border border-ink/[0.06]">
            <span className="text-xs font-sans text-ink-3 font-semibold">Sales revenue</span>
            <div className="text-xl font-bold text-ink mt-1.5">+{totalRevenue.toFixed(2)} AZN</div>
            <span className="text-[11px] text-success-text font-sans font-medium mt-1 block">100% of sales</span>
          </div>

          <div className="p-4 glass-card rounded-xl border border-ink/[0.06]">
            <span className="text-xs font-sans text-ink-3 font-semibold">Food cost</span>
            <div className="text-xl font-bold text-warn-text mt-1.5">-{totalFoodCost.toFixed(2)} AZN</div>
            <span className="text-[11px] text-ink-3 font-sans mt-1 block">
              {totalRevenue > 0 ? ((totalFoodCost / totalRevenue) * 100).toFixed(1) : 0}% of sales
            </span>
          </div>

          <div className="p-4 glass-card rounded-xl border border-ink/[0.06]">
            <span className="text-xs font-sans text-ink-3 font-semibold">Overhead</span>
            <div className="text-xl font-bold text-danger-text mt-1.5">-{totalExpenses.toFixed(2)} AZN</div>
            <span className="text-[11px] text-ink-3 font-sans mt-1 block">{expenses.length} bills</span>
          </div>

          <div className="p-4 glass-card rounded-xl border border-ink/[0.06]">
            <span className="text-xs font-sans text-ink-3 font-semibold">Net profit</span>
            <div className={`text-xl font-bold mt-1.5 ${netProfit >= 0 ? 'text-success-text' : 'text-danger-text'}`}>
              {netProfit.toFixed(2)} AZN
            </div>
            <span className="text-[11px] text-ink-3 font-sans mt-1 block">
              {netMarginPercent.toFixed(1)}% net margin
            </span>
          </div>
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden shadow-glass border border-ink/[0.07]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-ink/[0.02] text-ink-3 font-mono border-b border-ink/[0.06]">
              <tr>
                <th className="p-4">Date</th>
                <th className="p-4">Category</th>
                <th className="p-4">Description</th>
                <th className="p-4 text-right">Amount (AZN)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/[0.04] text-ink-2">
              {expenses.map(exp => (
                <tr key={exp.id} className="hover:bg-ink/[0.02] transition">
                  <td className="p-4 font-mono text-ink-3">{exp.date}</td>
                  <td className="p-4">
                    <span className="px-2.5 py-1 rounded bg-ink/[0.04] text-ink-2 text-xs font-mono border border-ink/[0.06]">
                      {exp.category}
                    </span>
                  </td>
                  <td className="p-4 font-serif font-medium text-sm text-ink">{exp.description}</td>
                  <td className="p-4 text-right font-mono font-bold text-accent-text">
                    -{exp.amount.toFixed(2)} AZN
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleAddExpense} className="glass-modal rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-ink/[0.1]">
            <div>
              <h3 className="text-base font-serif font-medium text-ink flex items-center gap-2">
                <Receipt className="w-5 h-5 text-accent-text" strokeWidth={1.75} />
                <span>Add expense</span>
              </h3>
              <p className="text-xs text-ink-3 mt-1">
                Enter the bill details. Overhead and profit update automatically.
              </p>
            </div>

            <div>
              <label className="block text-xs font-mono text-ink-3 mb-1">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-ink-3 mb-1">Category</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as any)}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs bg-surface-2"
              >
                <option value="Rent">Rent</option>
                <option value="Utilities">Utilities</option>
                <option value="Staff Wages">Staff wages</option>
                <option value="Equipment Maintenance">Equipment maintenance</option>
                <option value="Marketing">Marketing</option>
                <option value="Miscellaneous">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono text-ink-3 mb-1">Amount (AZN)</label>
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
              <label className="block text-xs font-mono text-ink-3 mb-1">Description</label>
              <input
                type="text"
                required
                placeholder="e.g. Linen service, coffee machine repair"
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-1/3 py-2.5 glass-card hover:bg-ink/[0.08] text-ink-2 rounded-xl text-xs font-mono"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="w-2/3 py-2.5 bg-accent hover:bg-accent-strong text-white rounded-xl text-xs font-mono font-bold shadow-glass"
              >
                Save expense
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
