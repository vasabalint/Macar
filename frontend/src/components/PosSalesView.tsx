import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { chartColors } from '../services/theme';
import {
  ShoppingCart, Plus, Minus, Trash2, CheckCircle2,
  Utensils, AlertTriangle, Search
} from 'lucide-react';
import { useStore, store } from '../services/store';

export const PosSalesView: React.FC<{ setTab: (t: string) => void }> = ({ setTab: _setTab }) => {
  const { menuItems, currentUser } = useStore();
  const [cart, setCart] = useState<{ menuItemId: string; quantity: number }[]>([]);
  const [completedDeductions, setCompletedDeductions] = useState<any[] | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const isStaff = currentUser.role === 'staff';

  const categories = ['All', 'Main Course', 'Appetizer', 'Dessert', 'Beverage'];

  const filteredDishes = menuItems.filter(item => {
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const addToCart = (menuItemId: string) => {
    setCart(prev => {
      const existing = prev.find(item => item.menuItemId === menuItemId);
      if (existing) {
        return prev.map(item =>
          item.menuItemId === menuItemId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { menuItemId, quantity: 1 }];
    });
  };

  const updateQuantity = (menuItemId: string, delta: number) => {
    setCart(prev =>
      prev
        .map(item => {
          if (item.menuItemId === menuItemId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as { menuItemId: string; quantity: number }[]
    );
  };

  const removeFromCart = (menuItemId: string) => {
    setCart(prev => prev.filter(item => item.menuItemId !== menuItemId));
  };

  const cartDetails = cart.map(c => {
    const dish = menuItems.find(m => m.id === c.menuItemId);
    const linePrice = (dish?.sellingPrice || 0) * c.quantity;
    const lineCost = (dish?.estimatedFoodCost || 0) * c.quantity;
    return {
      dish,
      quantity: c.quantity,
      linePrice,
      lineCost,
      lineProfit: linePrice - lineCost
    };
  });

  const subtotal = cartDetails.reduce((sum, item) => sum + item.linePrice, 0);
  const totalCost = cartDetails.reduce((sum, item) => sum + item.lineCost, 0);
  const grossProfit = subtotal - totalCost;

  // FR-06: Confirm Sale & Execute Atomic SQLite Recipe Deductions
  const handleCheckout = async () => {
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);
    try {
      const result = await store.recordSale(
        cart.map(c => ({ menuItemId: c.menuItemId, quantity: c.quantity })),
        currentUser.name
      );

      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.8 },
        colors: chartColors(document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light').series.slice(0, 3)
      });

      setCompletedDeductions(result.stockDeductions);
      setCart([]);
      store.showToast(
        `Sale confirmed (+${result.sale.totalRevenue.toFixed(2)} AZN). Stock updated.`,
        'success'
      );
    } catch (err: any) {
      store.showToast(`Sale blocked & rolled back: ${err.message}`, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Editorial Title Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-ink/[0.06]">
        <div>
          <h1 className="text-xl font-semibold text-ink tracking-tight">
            New order
          </h1>
          <p className="text-xs text-ink-3 mt-1">
            Confirming an order records the sale and takes the used ingredients out of stock.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-ink-3 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search menu items..."
            className="w-full glass-input rounded-xl pl-9 pr-3 py-2 text-xs placeholder:text-ink-4"
          />
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left: Dishes */}
        <div className="lg:col-span-8 space-y-4">
          
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-mono font-medium whitespace-nowrap transition ${
                  selectedCategory === cat
                    ? 'bg-accent text-white'
                    : 'glass-card text-ink-2 hover:text-ink hover:bg-ink/[0.06]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredDishes.map(dish => (
              <div
                key={dish.id}
                onClick={() => { if (dish.isAvailable !== false) addToCart(dish.id); }}
                aria-disabled={dish.isAvailable === false}
                className="glass-card-interactive p-5 rounded-2xl cursor-pointer flex flex-col justify-between group"
              >
                <div>
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-ink/[0.05] text-accent-text border border-ink/[0.08]">
                      {dish.category}
                    </span>
                    <span className="font-mono font-bold text-sm text-ink tracking-tight">
                      {dish.sellingPrice.toFixed(2)} AZN
                    </span>
                  </div>
                  <h3 className="font-serif font-medium text-base text-ink group-hover:text-accent-text transition">
                    {dish.name}
                  </h3>
                  <p className="text-xs text-ink-3 mt-1.5 line-clamp-2 leading-relaxed">
                    {dish.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-ink/[0.06] flex items-center justify-between">
                  {!isStaff ? (
                    <div className="text-xs font-mono text-ink-3 flex items-center gap-2">
                      <span>Cost: ₼{(dish.estimatedFoodCost || 0).toFixed(2)}</span>
                      <span>•</span>
                      <span className="text-success-text font-medium">+{dish.grossMarginPercent ?? 0}% Margin</span>
                    </div>
                  ) : (
                    <span className="text-xs font-mono text-ink-3">
                      {dish.isAvailable === false ? 'Unavailable' : 'Tap to add'}
                    </span>
                  )}

                  <button
                    type="button"
                    className="p-1.5 rounded-lg bg-accent/15 text-accent-text border border-accent/30 group-hover:bg-accent group-hover:text-white transition"
                    title="Add to order"
                  >
                    <Plus className="w-4 h-4" strokeWidth={2} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Order Basket */}
        <div className="lg:col-span-4 sticky top-24 space-y-4">
          <div className="glass-panel p-5 rounded-2xl space-y-4 shadow-glass">
            
            <div className="flex items-center justify-between pb-3 border-b border-ink/[0.07]">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-accent-text" strokeWidth={1.75} />
                <h3 className="font-serif text-base font-medium text-ink">Current Order</h3>
              </div>
              <span className="text-xs font-mono text-ink-3">
                Staff: <b className="text-ink-2">{currentUser.name.split(' ')[0]}</b>
              </span>
            </div>

            {cart.length === 0 ? (
              <div className="py-12 text-center text-xs text-ink-3 flex flex-col items-center gap-2.5">
                <div className="w-12 h-12 rounded-2xl bg-ink/[0.03] border border-ink/[0.06] flex items-center justify-center text-ink-4">
                  <Utensils className="w-6 h-6" strokeWidth={1.5} />
                </div>
                <span>Select dishes from the menu to start an order.</span>
              </div>
            ) : (
              <div className="space-y-3.5">
                
                <div className="max-h-60 overflow-y-auto space-y-2 pr-1 text-xs">
                  {cartDetails.map(({ dish, quantity, linePrice }) => (
                    <div
                      key={dish?.id}
                      className="p-2.5 rounded-xl bg-ink/[0.03] border border-ink/[0.06] flex items-center justify-between"
                    >
                      <div className="truncate mr-2">
                        <div className="font-medium text-ink truncate">{dish?.name}</div>
                        <div className="text-[11px] font-mono text-ink-3">
                          {dish?.sellingPrice.toFixed(2)} AZN each
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <div className="flex items-center bg-ink/[0.04] rounded-lg border border-ink/[0.08]">
                          <button
                            onClick={() => dish && updateQuantity(dish.id, -1)}
                            className="p-1 text-ink-3 hover:text-ink"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <input
                            aria-label={`Quantity for ${dish?.name}`}
                            type="number" min="1" step="1" value={quantity}
                            onChange={event => {
                              const value = Number(event.target.value);
                              if (dish && Number.isSafeInteger(value) && value > 0) {
                                setCart(previous => previous.map(item => item.menuItemId === dish.id ? { ...item, quantity: value } : item));
                              }
                            }}
                            className="w-14 bg-transparent text-center font-mono font-bold text-ink text-xs"
                          />
                          <button
                            onClick={() => dish && updateQuantity(dish.id, 1)}
                            className="p-1 text-ink-3 hover:text-ink"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="w-16 text-right font-mono font-bold text-ink">
                          {linePrice.toFixed(2)} ₼
                        </div>

                        <button
                          onClick={() => dish && removeFromCart(dish.id)}
                          className="text-ink-3 hover:text-danger-text p-1 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-3.5 rounded-xl bg-ink/[0.02] border border-ink/[0.06] space-y-2 text-xs font-mono">
                  <div className="flex justify-between text-ink-3">
                    <span>Order total:</span>
                    <span className="text-ink font-bold">{subtotal.toFixed(2)} AZN</span>
                  </div>
                  {!isStaff && (
                    <>
                      <div className="flex justify-between text-ink-3">
                        <span>Food cost:</span>
                        <span className="text-warn-text font-semibold">-{totalCost.toFixed(2)} AZN</span>
                      </div>
                      <div className="flex justify-between text-ink font-bold pt-2 border-t border-ink/[0.06]">
                        <span>Margin:</span>
                        <span className="text-success-text text-sm">+{grossProfit.toFixed(2)} AZN</span>
                      </div>
                    </>
                  )}
                </div>

                <button
                  onClick={handleCheckout}
                  disabled={submitting}
                  className="w-full py-3 bg-accent hover:bg-accent-strong text-white rounded-xl text-xs font-mono font-bold transition flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
                  <span>{submitting ? 'Saving sale...' : 'Confirm sale'}</span>
                </button>

              </div>
            )}

          </div>
        </div>

      </div>

      {/* Stock Deduction Verification Modal */}
      {completedDeductions && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="glass-modal rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl border border-ink/[0.1]">
            <div className="text-center">
              <div className="w-12 h-12 bg-success/20 text-success-text rounded-2xl flex items-center justify-center mx-auto mb-3 border border-success/40">
                <CheckCircle2 className="w-6 h-6" strokeWidth={2} />
              </div>
              <h3 className="text-lg font-serif font-medium text-ink">Sale confirmed</h3>
              <p className="text-xs text-ink-3 mt-1">
                Revenue recorded and ingredients taken out of stock.
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-mono font-semibold text-ink-3">
                Stock used:
              </h4>
              <div className="max-h-52 overflow-y-auto space-y-2 pr-1 font-mono text-xs">
                {completedDeductions.map((d, i) => (
                  <div
                    key={i}
                    className={`p-2.5 rounded-xl border flex justify-between items-center ${
                      d.isLowStock
                        ? 'bg-danger/15 border-danger/35 text-ink'
                        : 'bg-ink/[0.03] border-ink/[0.06] text-ink-2'
                    }`}
                  >
                    <div>
                      <span className="font-semibold text-ink">{d.name}</span>
                      <span className="text-[11px] text-ink-3 ml-2">
                        Deducted: <b className="text-accent-text">-{Number(d.deducted).toFixed(3)} {d.unit}</b>
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-ink">
                        Remaining: {Number(d.remaining).toFixed(2)} {d.unit}
                      </span>
                      {d.isLowStock && (
                        <div className="text-[10px] text-danger-text font-bold flex items-center gap-1 justify-end">
                          <AlertTriangle className="w-3 h-3" /> {d.isStockOut ? 'Stockout (0)' : 'Low Stock'}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => setCompletedDeductions(null)}
              className="w-full py-2.5 bg-accent hover:bg-accent-strong text-white rounded-xl text-xs font-mono font-bold transition shadow-glass"
            >
              Close
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
