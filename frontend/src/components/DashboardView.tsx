import React, { useState } from 'react';
import {
  TrendingUp, AlertTriangle, ArrowUpRight,
  Layers, PieChart as PieIcon,
  Calendar, SlidersHorizontal, Utensils,
  Percent, Sparkles, ChevronRight, DollarSign, Wallet
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend, Cell, PieChart, Pie
} from 'recharts';
import { useStore } from '../services/store';

export const DashboardView: React.FC<{ setTab: (t: string) => void }> = ({ setTab }) => {
  const { sales, ingredients, menuItems, expenses } = useStore();
  const [activeFilterTab, setActiveFilterTab] = useState<'overview' | 'profitability'>('overview');

  // Aggregate Metrics
  const totalRevenue = sales.reduce((acc, s) => acc + s.totalRevenue, 0);
  const totalFoodCost = sales.reduce((acc, s) => acc + s.totalFoodCost, 0);
  const grossProfit = totalRevenue - totalFoodCost;
  const grossMarginPercent = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;
  const foodCostPercent = totalRevenue > 0 ? (totalFoodCost / totalRevenue) * 100 : 0;

  const totalExpenses = expenses.reduce((acc, e) => acc + e.amount, 0);
  const netOperatingProfit = grossProfit - totalExpenses;
  const netOperatingMarginPercent = totalRevenue > 0 ? (netOperatingProfit / totalRevenue) * 100 : 0;

  const lowStockItems = ingredients.filter(i => i.quantity <= i.reorderThreshold && i.active);

  // Daily Trends for Chart
  const salesMap: Record<string, { date: string; revenue: number; foodCost: number; profit: number }> = {};
  sales.forEach(s => {
    const d = s.timestamp.slice(0, 10);
    if (!salesMap[d]) {
      salesMap[d] = { date: d.slice(5), revenue: 0, foodCost: 0, profit: 0 };
    }
    salesMap[d].revenue += s.totalRevenue;
    salesMap[d].foodCost += s.totalFoodCost;
    salesMap[d].profit += s.grossProfit;
  });
  const trendData = Object.values(salesMap);

  // Expense categories for PieChart
  const expCatMap: Record<string, number> = {};
  expenses.forEach(e => {
    expCatMap[e.category] = (expCatMap[e.category] || 0) + e.amount;
  });
  const expensePieData = Object.entries(expCatMap).map(([name, value]) => ({ name, value }));

  // Warm Gastronomy Palette (Terracotta, Cognac Amber, Sage, Warm Gold, Muted Stone)
  const PIE_COLORS = ['#D97043', '#D49B45', '#729B79', '#E8B85D', '#8C847A', '#C85444'];

  return (
    <div className="space-y-8">
      
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/[0.06]">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#D97043] tracking-widest uppercase mb-1">
            <span>Executive Terminal</span>
            <span>•</span>
            <span>Baku Bistro Operations</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-normal text-[#FBF9F5] tracking-tight">
            Financial & Operational Overview
          </h1>
          <p className="text-sm text-[#C5BCB1] font-normal mt-1 max-w-2xl">
            Real-time synchronization of POS receipts, atomic recipe depletions, gross margins, and monthly operating overhead.
          </p>
        </div>

        {/* Date Filter & Status */}
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <div className="flex items-center gap-2 glass-card px-3.5 py-2 rounded-xl text-xs font-mono text-[#C5BCB1]">
            <Calendar className="w-3.5 h-3.5 text-[#D97043]" strokeWidth={1.75} />
            <span>All recorded sales &amp; expenses</span>
          </div>

          <button
            onClick={() => setTab('monitoring')}
            className="flex items-center gap-1.5 glass-card-interactive px-3.5 py-2 rounded-xl text-xs font-mono text-[#C5BCB1] hover:text-[#FBF9F5]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#D49B45]" strokeWidth={1.75} />
            <span>DevOps Status</span>
          </button>
        </div>
      </div>

      {/* Sub-Tabs: Overview vs Recipe Profitability */}
      <div className="flex items-center gap-6 border-b border-white/[0.06] text-xs font-mono uppercase tracking-wider">
        <button
          onClick={() => setActiveFilterTab('overview')}
          className={`pb-3 transition-colors relative flex items-center gap-2 ${
            activeFilterTab === 'overview'
              ? 'text-[#D97043] font-bold'
              : 'text-[#8C847A] hover:text-[#C5BCB1]'
          }`}
        >
          <span>Macro Economics</span>
          {activeFilterTab === 'overview' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#D97043] shadow-[0_0_8px_#D97043]" />
          )}
        </button>

        <button
          onClick={() => setActiveFilterTab('profitability')}
          className={`pb-3 transition-colors relative flex items-center gap-2 ${
            activeFilterTab === 'profitability'
              ? 'text-[#D97043] font-bold'
              : 'text-[#8C847A] hover:text-[#C5BCB1]'
          }`}
        >
          <span>Recipe Profitability Matrix</span>
          {activeFilterTab === 'profitability' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#D97043] shadow-[0_0_8px_#D97043]" />
          )}
        </button>
      </div>

      {/* Low-Stock Warning Alert Banner (FR-07) */}
      {lowStockItems.length > 0 && (
        <div className="glass-card p-5 rounded-2xl border-l-4 border-l-[#C85444] border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-glass">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#C85444]/20 text-[#E0796B] border border-[#C85444]/40 flex items-center justify-center flex-shrink-0 shadow-[0_0_15px_rgba(200,84,68,0.2)]">
              <AlertTriangle className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-semibold text-[#FBF9F5]">
                  Critical Ingredient Shortage Warning
                </h4>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#C85444]/20 text-[#E0796B] border border-[#C85444]/40">
                  {lowStockItems.length} items below minimum safety threshold
                </span>
              </div>
              <p className="text-xs text-[#C5BCB1] mt-1 font-mono">
                {lowStockItems.map(i => `${i.name} (${i.quantity} ${i.unit})`).join(' • ')}
              </p>
            </div>
          </div>

          <button
            onClick={() => setTab('inventory')}
            className="px-4 py-2 bg-gradient-to-r from-[#C85444] to-[#B84232] hover:from-[#B84232] hover:to-[#9C3224] text-white text-xs font-semibold rounded-xl shadow-glass transition whitespace-nowrap self-start sm:self-auto"
          >
            Review Vendors & Reorder
          </button>
        </div>
      )}

      {/* Top 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* KPI 1: Gross Sales Revenue */}
        <div className="glass-card p-5 rounded-2xl flex flex-col justify-between group hover:border-[#D97043]/30 transition-all">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-[#8C847A]">Gross Sales Revenue</span>
              <div className="w-8 h-8 rounded-xl bg-[#D97043]/15 text-[#D97043] border border-[#D97043]/30 flex items-center justify-center">
                <Utensils className="w-4 h-4" strokeWidth={1.75} />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-mono font-bold text-[#FBF9F5] tracking-tight">
                {totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="text-xs font-mono text-[#D97043]">AZN</span>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-white/[0.05] flex items-center justify-between text-xs font-mono">
            <span className="inline-flex items-center gap-1 text-[#729B79]">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>{sales.length} transactions</span>
            </span>
            <span className="text-[#8C847A]">Real-time POS</span>
          </div>
        </div>

        {/* KPI 2: Food Cost Ratio */}
        <div className="glass-card p-5 rounded-2xl flex flex-col justify-between group hover:border-[#D49B45]/30 transition-all">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-[#8C847A]">Food Cost Ratio</span>
              <div className="w-8 h-8 rounded-xl bg-[#D49B45]/15 text-[#D49B45] border border-[#D49B45]/30 flex items-center justify-center">
                <Percent className="w-4 h-4" strokeWidth={1.75} />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-mono font-bold text-[#FBF9F5] tracking-tight">
                {foodCostPercent.toFixed(1)}%
              </span>
              <span className="text-xs font-mono text-[#8C847A]">
                ({totalFoodCost.toFixed(0)} ₼ raw cost)
              </span>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-white/[0.05] flex items-center justify-between text-xs font-mono">
            <span className={`px-2 py-0.5 rounded text-[11px] ${foodCostPercent <= 35 ? 'text-[#729B79] bg-[#729B79]/10' : 'text-[#C85444] bg-[#C85444]/10'}`}>
              Target: 28% – 32%
            </span>
            <span className="text-[#8C847A]">Recipe basis</span>
          </div>
        </div>

        {/* KPI 3: Gross Margin AZN */}
        <div className="glass-card p-5 rounded-2xl flex flex-col justify-between group hover:border-[#729B79]/30 transition-all">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-[#8C847A]">Gross Kitchen Profit</span>
              <div className="w-8 h-8 rounded-xl bg-[#729B79]/15 text-[#729B79] border border-[#729B79]/30 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" strokeWidth={1.75} />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-mono font-bold text-[#729B79] tracking-tight">
                {grossProfit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="text-xs font-mono text-[#729B79]">AZN</span>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-white/[0.05] flex items-center justify-between text-xs font-mono">
            <span className="text-[#A9C1A8]">
              {grossMarginPercent.toFixed(1)}% contribution
            </span>
            <span className="text-[#8C847A]">Sales - Food Cost</span>
          </div>
        </div>

        {/* KPI 4: Operating Overhead & Net Operating Income */}
        <div className="glass-card p-5 rounded-2xl flex flex-col justify-between group hover:border-white/[0.15] transition-all">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-[#8C847A]">Operating Overhead</span>
              <div className="w-8 h-8 rounded-xl bg-white/[0.06] text-[#C5BCB1] border border-white/[0.1] flex items-center justify-center">
                <Layers className="w-4 h-4" strokeWidth={1.75} />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-mono font-bold text-[#FBF9F5] tracking-tight">
                {totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="text-xs font-mono text-[#8C847A]">AZN</span>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-white/[0.05] flex items-center justify-between text-xs font-mono">
            <span className="text-[#8C847A]">
              {expenses.length} operating bills
            </span>
            <span className="text-[#C5BCB1] font-semibold">Rent, Payroll, Utilities</span>
          </div>
        </div>

      </div>

      {/* Middle Grid: Main Revenue vs Food Cost Chart & Expense Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Total Revenue vs Food Cost (Clean Editorial Rechart) */}
        <div className="lg:col-span-8 glass-card p-6 rounded-2xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-white/[0.06] gap-2">
            <div>
              <h3 className="text-base font-serif font-medium text-[#FBF9F5]">
                Daily Sales Revenue vs Raw Food Cost
              </h3>
              <p className="text-xs text-[#8C847A] mt-0.5">
                Visualizing daily revenue alongside ingredient costs to track margin stability
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#D97043] shadow-[0_0_8px_#D97043]" />
                <span className="text-[#C5BCB1]">Sales Revenue</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#D49B45]/60" />
                <span className="text-[#C5BCB1]">Food Cost</span>
              </div>
            </div>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData} barGap={8} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="date" stroke="#5E564B" tick={{ fill: '#8C847A', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} />
                <YAxis stroke="#5E564B" tick={{ fill: '#8C847A', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} unit=" ₼" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(26, 24, 22, 0.95)',
                    borderColor: 'rgba(255, 255, 255, 0.12)',
                    borderRadius: '14px',
                    boxShadow: '0 12px 36px rgba(0,0,0,0.6)',
                    color: '#FBF9F5',
                    fontFamily: 'JetBrains Mono',
                    fontSize: '12px'
                  }}
                  itemStyle={{ color: '#FBF9F5' }}
                  labelStyle={{ color: '#D97043', fontWeight: 600, marginBottom: '4px' }}
                  formatter={(val: number) => [`${val.toFixed(2)} AZN`]}
                />
                <Bar dataKey="revenue" name="Sales Revenue" fill="#D97043" radius={[6, 6, 0, 0]} />
                <Bar dataKey="foodCost" name="Food Cost" fill="#D49B45" fillOpacity={0.65} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Operating Expense Distribution Donut Chart */}
        <div className="lg:col-span-4 glass-card p-6 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
              <h3 className="text-base font-serif font-medium text-[#FBF9F5] flex items-center gap-2">
                <PieIcon className="w-4 h-4 text-[#D97043]" strokeWidth={1.75} />
                <span>Overhead Breakdown</span>
              </h3>
              <span className="text-xs font-mono text-[#D97043] font-bold">
                {totalExpenses.toFixed(0)} ₼ Total
              </span>
            </div>
            <p className="text-xs text-[#8C847A] mt-1.5">
              Monthly operational expenses across kitchen, lease, and staff
            </p>

            <div className="h-44 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expensePieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={72}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {expensePieData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                        stroke="#161412"
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(26, 24, 22, 0.95)',
                      borderColor: 'rgba(255, 255, 255, 0.12)',
                      borderRadius: '12px',
                      color: '#FBF9F5',
                      fontFamily: 'JetBrains Mono',
                      fontSize: '12px'
                    }}
                    formatter={(val: number) => [`${val.toFixed(2)} AZN`, 'Amount']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Clean Numerical Legend with Dotted Leader Lines */}
          <div className="space-y-2 mt-3 pt-3 border-t border-white/[0.06] text-xs">
            {expensePieData.map((item, idx) => (
              <div
                key={item.name}
                className="flex justify-between items-center px-1.5 py-0.5 rounded-lg text-[#C5BCB1] hover:bg-white/[0.03] transition"
              >
                <span className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  <span className="truncate max-w-[120px]">{item.name}</span>
                </span>
                <span className="flex-1 mx-2 border-b border-dotted border-white/[0.1]" />
                <span className="font-mono font-medium text-[#FBF9F5]">
                  {item.value.toFixed(2)} AZN
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Bottom Section: Featured Dishes with Recipe Economics */}
      <div className="glass-card p-6 rounded-2xl space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
          <div>
            <h3 className="text-base font-serif font-medium text-[#FBF9F5]">
              Featured Dishes & Recipe Margins
            </h3>
            <p className="text-xs text-[#8C847A] mt-0.5">
              Portion food cost, retail selling price, and gross margin contribution per serving
            </p>
          </div>
          <button
            onClick={() => setTab('menu')}
            className="text-xs font-mono text-[#D97043] hover:text-[#E28662] font-semibold flex items-center gap-1 transition"
          >
            <span>Full Recipe Catalog</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {menuItems.map(dish => (
            <div
              key={dish.id}
              className="glass-card-interactive p-4 rounded-xl flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white/[0.05] text-[#D97043] border border-white/[0.08]">
                    {dish.category}
                  </span>
                  <span className="font-mono font-bold text-sm text-[#FBF9F5]">
                    {dish.sellingPrice.toFixed(2)} AZN
                  </span>
                </div>
                <h4 className="font-serif font-medium text-sm text-[#FBF9F5] line-clamp-1">{dish.name}</h4>
                <p className="text-xs text-[#8C847A] mt-1.5 line-clamp-2 leading-relaxed">
                  {dish.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono">
                <span className="text-[#8C847A]">
                  Cost: <b className="text-[#FBF9F5]">{dish.estimatedFoodCost?.toFixed(2)} ₼</b>
                </span>
                <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                  (dish.foodCostPercent || 0) <= 35
                    ? 'text-[#729B79] bg-[#729B79]/15 border border-[#729B79]/30'
                    : 'text-[#C85444] bg-[#C85444]/15 border border-[#C85444]/30'
                }`}>
                  +{dish.grossMarginPercent}% Margin
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
