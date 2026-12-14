import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid
} from 'recharts';
import { useStore } from '../services/store';
import { useTheme, chartColors } from '../services/theme';

const fmt = (n: number) =>
  n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type DetailTab = 'menu' | 'overhead';

export const DashboardView: React.FC<{ setTab: (t: string) => void }> = ({ setTab }) => {
  const { sales, ingredients, menuItems, expenses, currentUser } = useStore();
  // Staff cannot read expenses, so overhead figures would show a misleading zero.
  const showOverhead = currentUser.role !== 'staff';
  const [detailTab, setDetailTab] = useState<DetailTab>('menu');
  const theme = useTheme();
  const colors = chartColors(theme);

  // Headline figures
  const totalRevenue = sales.reduce((acc, s) => acc + s.totalRevenue, 0);
  const totalFoodCost = sales.reduce((acc, s) => acc + s.totalFoodCost, 0);
  const grossProfit = totalRevenue - totalFoodCost;
  const grossMarginPercent = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;
  const foodCostPercent = totalRevenue > 0 ? (totalFoodCost / totalRevenue) * 100 : 0;
  const totalExpenses = expenses.reduce((acc, e) => acc + e.amount, 0);
  const lowStockItems = ingredients.filter(i => i.quantity <= i.reorderThreshold && i.active);

  // Food cost status against the 28-32% target and the 35% alert level
  const foodCostStatus =
    sales.length === 0
      ? { text: 'No sales yet', cls: 'text-ink-3' }
      : foodCostPercent <= 32
      ? { text: 'Within target', cls: 'text-success-text' }
      : foodCostPercent <= 35
      ? { text: 'Near the limit', cls: 'text-warn-text' }
      : { text: 'Above the 35% alert level', cls: 'text-danger-text' };

  // Daily series
  const byDay: Record<string, { date: string; revenue: number; foodCost: number }> = {};
  sales.forEach(s => {
    const d = s.timestamp.slice(0, 10);
    if (!byDay[d]) byDay[d] = { date: d.slice(5), revenue: 0, foodCost: 0 };
    byDay[d].revenue += s.totalRevenue;
    byDay[d].foodCost += s.totalFoodCost;
  });
  const trendData = Object.values(byDay);

  // Overhead by category
  const byCategory: Record<string, number> = {};
  expenses.forEach(e => { byCategory[e.category] = (byCategory[e.category] || 0) + e.amount; });
  const overheadRows = Object.entries(byCategory)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const dishRows = [...menuItems].sort((a, b) => (b.foodCostPercent || 0) - (a.foodCostPercent || 0));

  const tabBtn = (id: DetailTab, label: string) => (
    <button
      role="tab"
      aria-selected={detailTab === id}
      onClick={() => setDetailTab(id)}
      className={`relative pb-3 text-sm transition-colors ${
        detailTab === id ? 'text-ink font-medium' : 'text-ink-3 hover:text-ink-2'
      }`}
    >
      {label}
      {detailTab === id && <span className="absolute left-0 right-0 -bottom-px h-0.5 bg-accent" />}
    </button>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-sm text-ink-3">Baku Bistro · all recorded sales and expenses</p>
        <button
          onClick={() => setTab('monitoring')}
          className="text-sm text-ink-3 hover:text-ink transition-colors"
        >
          System status
        </button>
      </div>

      {/* 1. What needs attention (only when something does) */}
      {lowStockItems.length > 0 && (
        <section aria-labelledby="attention-h" className="glass-card">
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-line">
            <div>
              <h3 id="attention-h" className="text-sm font-semibold text-ink">Needs attention</h3>
              <p className="text-sm text-ink-3 mt-0.5">
                {lowStockItems.length} {lowStockItems.length === 1 ? 'ingredient is' : 'ingredients are'} below the reorder level.
              </p>
            </div>
            <button
              onClick={() => setTab('inventory')}
              className="px-3.5 py-2 bg-accent hover:bg-accent-strong text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              Review stock
            </button>
          </div>
          <ul className="divide-y divide-line">
            {lowStockItems.map(i => (
              <li key={i.id} className="flex items-center justify-between gap-4 px-5 py-2.5 text-sm">
                <span className="text-ink">{i.name}</span>
                <span className="tabular-nums text-ink-3">
                  <span className="text-danger-text font-medium">{i.quantity} {i.unit}</span>
                  {' '}left, reorder at {i.reorderThreshold} {i.unit}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 2. Four headline numbers */}
      <section aria-label="Key figures" className={`glass-card grid grid-cols-2 ${showOverhead ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} max-lg:[&>*:nth-child(n+3)]:border-t max-lg:[&>*:nth-child(even)]:border-l lg:divide-x divide-line [&>*]:border-line`}>
        <div className="p-5">
          <div className="text-sm text-ink-3">Revenue</div>
          <div className="mt-1.5 text-[26px] leading-8 font-semibold text-ink tabular-nums tracking-tight">
            {fmt(totalRevenue)} <span className="text-sm font-normal text-ink-3">AZN</span>
          </div>
          <div className="mt-1 text-sm text-ink-3">{sales.length} {sales.length === 1 ? 'sale' : 'sales'}</div>
        </div>
        <div className="p-5">
          <div className="text-sm text-ink-3">Food cost</div>
          <div className="mt-1.5 text-[26px] leading-8 font-semibold text-ink tabular-nums tracking-tight">
            {foodCostPercent.toFixed(1)}<span className="text-lg font-medium text-ink-3">%</span>
          </div>
          <div className="mt-1 text-sm">
            <span className={`font-medium ${foodCostStatus.cls}`}>{foodCostStatus.text}</span>
            <span className="text-ink-3"> · target 28 to 32%</span>
          </div>
        </div>
        <div className="p-5">
          <div className="text-sm text-ink-3">Gross profit</div>
          <div className="mt-1.5 text-[26px] leading-8 font-semibold text-ink tabular-nums tracking-tight">
            {fmt(grossProfit)} <span className="text-sm font-normal text-ink-3">AZN</span>
          </div>
          <div className="mt-1 text-sm text-ink-3">{grossMarginPercent.toFixed(1)}% of revenue</div>
        </div>
        {showOverhead && (
          <div className="p-5">
            <div className="text-sm text-ink-3">Overhead</div>
            <div className="mt-1.5 text-[26px] leading-8 font-semibold text-ink tabular-nums tracking-tight">
              {fmt(totalExpenses)} <span className="text-sm font-normal text-ink-3">AZN</span>
            </div>
            <div className="mt-1 text-sm text-ink-3">{expenses.length} {expenses.length === 1 ? 'bill' : 'bills'}</div>
          </div>
        )}
      </section>

      {/* 3. One trend chart */}
      <section aria-labelledby="trend-h" className="glass-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 id="trend-h" className="text-sm font-semibold text-ink">Revenue and food cost by day</h3>
          <div className="flex items-center gap-4 text-sm text-ink-3">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-accent" />Revenue</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: colors.muted }} />Food cost</span>
          </div>
        </div>

        {trendData.length === 0 ? (
          <div className="h-56 grid place-items-center text-center">
            <div>
              <p className="text-sm text-ink-2">No sales recorded yet.</p>
              <button onClick={() => setTab('pos')} className="mt-2 text-sm text-accent-text hover:underline font-medium">
                Record a sale in the POS terminal
              </button>
            </div>
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData} barGap={4} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={colors.grid} vertical={false} />
                <XAxis dataKey="date" tickLine={false} axisLine={{ stroke: colors.grid }} tick={{ fill: colors.axis, fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} width={48} tick={{ fill: colors.axis, fontSize: 12 }} />
                <Tooltip
                  cursor={{ fill: colors.grid, opacity: 0.5 }}
                  contentStyle={{
                    backgroundColor: colors.tipBg,
                    border: `1px solid ${colors.tipBorder}`,
                    borderRadius: 8,
                    color: colors.tipText,
                    fontSize: 13,
                    boxShadow: 'none'
                  }}
                  itemStyle={{ color: colors.tipText }}
                  labelStyle={{ color: colors.axis, marginBottom: 4 }}
                  formatter={(val: number, name: string) => [`${val.toFixed(2)} AZN`, name]}
                />
                <Bar dataKey="revenue" name="Revenue" fill={colors.accent} radius={[3, 3, 0, 0]} maxBarSize={36} />
                <Bar dataKey="foodCost" name="Food cost" fill={colors.muted} radius={[3, 3, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* 4. Details, one tab at a time */}
      <section aria-label="Details" className="glass-card">
        <div className="flex items-end justify-between gap-4 px-5 pt-4 border-b border-line">
          <div role="tablist" className="flex items-center gap-6">
            {tabBtn('menu', 'Menu margins')}
            {showOverhead && tabBtn('overhead', 'Overhead')}
          </div>
          <button
            onClick={() => setTab(detailTab === 'menu' ? 'menu' : 'expenses')}
            className="pb-3 text-sm text-ink-3 hover:text-ink inline-flex items-center gap-0.5 transition-colors"
          >
            {detailTab === 'menu' ? 'Open recipes' : 'Open P&L'}
            <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        {detailTab === 'menu' ? (
          dishRows.length === 0 ? (
            <p className="p-6 text-sm text-ink-3">No dishes yet. Add one in Menu and recipes.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-[560px]">
                <thead>
                  <tr>
                    <th className="px-5 py-3">Dish</th>
                    <th className="px-3 py-3 text-right">Price</th>
                    <th className="px-3 py-3 text-right">Food cost</th>
                    <th className="px-3 py-3 text-right">Food cost %</th>
                    <th className="px-5 py-3 text-right">Margin</th>
                  </tr>
                </thead>
                <tbody>
                  {dishRows.map(d => {
                    const high = (d.foodCostPercent || 0) > 35;
                    return (
                      <tr key={d.id} className="text-sm">
                        <td className="px-5 py-3">
                          <div className="font-medium text-ink">{d.name}</div>
                          <div className="text-ink-3 text-[13px]">{d.category}</div>
                        </td>
                        <td className="px-3 py-3 text-right text-ink-2">{d.sellingPrice.toFixed(2)}</td>
                        <td className="px-3 py-3 text-right text-ink-2">{d.estimatedFoodCost?.toFixed(2)}</td>
                        <td className={`px-3 py-3 text-right ${high ? 'text-danger-text font-medium' : 'text-ink-2'}`}>
                          {d.foodCostPercent}%{high && <span className="sr-only"> (above alert level)</span>}
                        </td>
                        <td className="px-5 py-3 text-right text-ink">{d.grossMarginPercent}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="px-5 py-3 text-[13px] text-ink-3 border-t border-line">Prices and costs in AZN per serving.</p>
            </div>
          )
        ) : overheadRows.length === 0 ? (
          <p className="p-6 text-sm text-ink-3">No expenses recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-[480px]">
              <thead>
                <tr>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-3 py-3 text-right">Amount (AZN)</th>
                  <th className="px-5 py-3 w-48">Share</th>
                </tr>
              </thead>
              <tbody>
                {overheadRows.map(r => {
                  const share = totalExpenses > 0 ? (r.value / totalExpenses) * 100 : 0;
                  return (
                    <tr key={r.name} className="text-sm">
                      <td className="px-5 py-3 text-ink">{r.name}</td>
                      <td className="px-3 py-3 text-right text-ink-2">{fmt(r.value)}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="h-1.5 flex-1 rounded-full bg-surface-2 overflow-hidden">
                            <div className="h-full bg-accent rounded-full" style={{ width: `${share}%` }} />
                          </div>
                          <span className="w-10 text-right text-ink-3 text-[13px] tabular-nums">{share.toFixed(0)}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="flex items-center justify-between px-5 py-3 border-t border-line text-sm">
              <span className="text-ink-3">Gross profit minus overhead</span>
              <span className={`font-medium tabular-nums ${grossProfit - totalExpenses < 0 ? 'text-danger-text' : 'text-ink'}`}>
                {fmt(grossProfit - totalExpenses)} AZN
              </span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
