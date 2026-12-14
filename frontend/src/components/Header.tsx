import React, { useState } from 'react';
import {
  Bell, AlertTriangle, Menu, ChevronDown, CheckCircle2,
  X, KeyRound, LogOut
} from 'lucide-react';
import { useStore, store } from '../services/store';

interface HeaderProps {
  currentTab: string;
  setTab: (tab: string) => void;
  onToggleSidebar: () => void;
  onOpenLowStock: () => void;
}

export const Header: React.FC<HeaderProps> = ({ currentTab, setTab, onToggleSidebar, onOpenLowStock }) => {
  const { currentUser, users, ingredients, deliveries, monitoring, isBackendDown } = useStore();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginEmail, setLoginEmail] = useState('balint@macar.az');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const lowStockItems = ingredients.filter(i => i.quantity <= i.reorderThreshold && i.active);
  const lowStockCount = lowStockItems.length;
  const dbMetricBreached = monitoring?.metrics?.some(m => m.id === 'db_consecutive_failures' && m.isBreached);

  const getTabLabel = (id: string) => {
    switch (id) {
      case 'dashboard': return 'Executive Operations & Financial Analytics';
      case 'pos': return 'Point of Sale & Recipe Stock Depletion Terminal';
      case 'inventory': return 'Raw Ingredients, Deliveries & Supplier Directory';
      case 'menu': return 'Menu Items, Recipe Composition & Margin Costing';
      case 'shifts': return 'Staff Work Schedules & Collision Detection';
      case 'expenses': return 'Monthly Operating Overhead & P&L Statement';
      case 'ai': return 'AI Operations Consultant & Margin Engineering';
      case 'monitoring': return 'DevOps Telemetry & Telegram Alert Center';
      case 'proposal': return 'Use Cases, Course Proposal & Requirements Matrix';
      default: return 'Macar Platform';
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setSigningIn(true);
    try {
      await store.loginWithCredentials(loginEmail, loginPassword);
      setShowLoginModal(false);
      setLoginPassword('');
    } catch (err: any) {
      setLoginError(err.message || 'Authentication failed.');
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#161412]/85 backdrop-blur-xl border-b border-white/[0.07] px-4 sm:px-6 lg:px-8 py-3.5 transition-all">
        <div className="flex items-center justify-between gap-4">
          
          {/* Left: Hamburger + Section Breadcrumb */}
          <div className="flex items-center gap-3.5">
            <button
              onClick={onToggleSidebar}
              className="lg:hidden p-2 rounded-xl text-[#C5BCB1] hover:text-[#FBF9F5] hover:bg-white/[0.05] border border-white/[0.08] transition"
              aria-label="Toggle navigation menu"
            >
              <Menu className="w-5 h-5" strokeWidth={1.75} />
            </button>

            <div className="hidden sm:block">
              <div className="flex items-center gap-2 text-[11px] font-mono text-[#8C847A] tracking-wider uppercase">
                <span>Macar</span>
                <span>/</span>
                <span className="text-[#D97043] font-semibold">{currentTab.toUpperCase()}</span>
              </div>
              <h2 className="text-sm font-serif font-medium text-[#FBF9F5] tracking-tight">
                {getTabLabel(currentTab)}
              </h2>
            </div>
          </div>

          {/* Right: Quick Actions, Alerts, Status & User Switcher */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            
            {/* Low Stock Warning Badge (FR-07) */}
            {lowStockCount > 0 && (
              <button
                onClick={onOpenLowStock}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#C85444]/15 hover:bg-[#C85444]/25 text-[#E0796B] border border-[#C85444]/35 text-xs font-medium transition shadow-[0_0_15px_rgba(200,84,68,0.2)] animate-pulse"
                title={`${lowStockCount} raw ingredients have dropped below configured reorder thresholds`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-[#C85444]" strokeWidth={2} />
                <span className="hidden md:inline font-mono font-semibold">{lowStockCount} Low Stock</span>
                <span className="md:hidden font-mono font-bold">{lowStockCount}</span>
              </button>
            )}

            {/* Backend & SQLite Status Pill */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.07] text-xs font-mono">
              <span className={`w-2 h-2 rounded-full ${isBackendDown || dbMetricBreached ? 'bg-red-500 animate-ping' : 'bg-[#729B79]'}`} />
              <span className={isBackendDown || dbMetricBreached ? 'text-red-400' : 'text-[#A9C1A8]'}>
                {isBackendDown ? 'API Offline' : dbMetricBreached ? 'DB Degraded' : 'SQLite + API Active'}
              </span>
            </div>

            {/* Notifications Center Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-xl text-[#C5BCB1] hover:text-[#FBF9F5] hover:bg-white/[0.05] border border-white/[0.08] transition"
                title="Operational Activity & Notifications"
              >
                <Bell className="w-4 h-4" strokeWidth={1.75} />
                {lowStockCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#D97043] shadow-[0_0_8px_#D97043]" />
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 sm:w-96 glass-modal rounded-2xl p-4 shadow-2xl z-50 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-white/[0.07]">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-[#D97043]" />
                      <span className="font-serif text-sm font-medium text-[#FBF9F5]">Restaurant Alerts</span>
                    </div>
                    <button
                      onClick={() => setShowNotifications(false)}
                      className="p-1 rounded-lg text-[#8C847A] hover:text-[#FBF9F5] hover:bg-white/[0.05]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="max-h-72 overflow-y-auto space-y-2 pr-1 text-xs">
                    {lowStockItems.length > 0 ? (
                      lowStockItems.map(item => (
                        <div
                          key={item.id}
                          onClick={() => {
                            setTab('inventory');
                            setShowNotifications(false);
                          }}
                          className="p-2.5 rounded-xl bg-[#C85444]/10 border border-[#C85444]/25 hover:bg-[#C85444]/15 cursor-pointer transition space-y-1"
                        >
                          <div className="flex justify-between items-center text-[#E0796B] font-semibold">
                            <span className="flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 text-[#C85444]" />
                              {item.name}
                            </span>
                            <span className="font-mono text-[11px]">{item.quantity} {item.unit} left</span>
                          </div>
                          <p className="text-[11px] text-[#C5BCB1]">
                            Below safety minimum ({item.reorderThreshold} {item.unit}). Click to restock from {item.supplierName || 'supplier'}.
                          </p>
                        </div>
                      ))
                    ) : (
                      <div className="py-6 text-center text-xs text-[#8C847A] flex flex-col items-center gap-2">
                        <CheckCircle2 className="w-6 h-6 text-[#729B79]" />
                        <span>All inventory levels are above configured safety thresholds.</span>
                      </div>
                    )}

                    {deliveries.slice(0, 2).map(del => (
                      <div key={del.id} className="p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.05] text-[#C5BCB1] space-y-0.5">
                        <div className="flex justify-between text-[11px] font-mono text-[#8C847A]">
                          <span>Delivery Verified</span>
                          <span>{new Date(del.date).toLocaleDateString()}</span>
                        </div>
                        <div className="font-medium text-[#FBF9F5]">+{del.quantity} {del.unit} {del.ingredientName}</div>
                        <div className="text-[11px] text-[#8C847A]">{del.supplierName} • {del.invoiceNumber}</div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-white/[0.05] text-right">
                    <button
                      onClick={() => {
                        setTab('inventory');
                        setShowNotifications(false);
                      }}
                      className="text-xs text-[#D97043] hover:text-[#E28662] font-medium transition"
                    >
                      View All Stock &amp; Invoices →
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Credential Sign-In Modal Trigger */}
            <button
              onClick={() => setShowLoginModal(true)}
              className="p-2 rounded-xl text-[#C5BCB1] hover:text-[#FBF9F5] hover:bg-white/[0.05] border border-white/[0.08] transition"
              title="Sign in with email and password (FR-01)"
            >
              <KeyRound className="w-4 h-4 text-[#D49B45]" strokeWidth={1.75} />
            </button>

            <button onClick={() => store.logout()} title="Sign out" className="p-2 rounded-xl text-[#C5BCB1] hover:text-white border border-white/[0.08]">
              <LogOut className="w-4 h-4" />
            </button>

            {/* User Persona Switcher (Server-Authenticated FR-01) */}
            <div className="flex items-center gap-2.5 pl-2.5 sm:pl-3 border-l border-white/[0.08]">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#D97043]/30 to-[#D49B45]/20 border border-[#D97043]/40 text-[#FBF9F5] font-serif font-medium text-xs flex items-center justify-center shadow-xs">
                {currentUser.name.charAt(0)}
              </div>

              <div className="hidden sm:block text-left">
                <div className="text-xs font-semibold text-[#FBF9F5] leading-tight">
                  {currentUser.name}
                </div>
                <div className="text-[10px] uppercase font-mono font-bold tracking-wider text-[#D97043]">
                  {currentUser.role}
                </div>
              </div>

              <div className="relative">
                <select
                  value={currentUser.id}
                  onChange={e => {
                    const u = users.find(user => user.id === e.target.value);
                    if (u) {
                      setLoginEmail(u.email);
                      setLoginPassword('');
                      setLoginError(null);
                      setShowLoginModal(true);
                    }
                  }}
                  className="opacity-0 absolute inset-0 w-full h-full cursor-pointer z-10"
                  title="Choose an account, then enter its password to switch users"
                >
                  {users.map(u => (
                    <option key={u.id} value={u.id} className="bg-[#1C1A18] text-[#FBF9F5]">
                      {u.name} ({u.role.toUpperCase()})
                    </option>
                  ))}
                </select>
                <div className="p-1 rounded-lg text-[#8C847A] hover:text-[#FBF9F5] hover:bg-white/[0.05] transition">
                  <ChevronDown className="w-4 h-4" strokeWidth={1.75} />
                </div>
              </div>

            </div>

          </div>

        </div>
      </header>

      {/* Server-Backed Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <form onSubmit={handleLoginSubmit} className="glass-modal rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-white/[0.1]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-serif font-medium text-[#FBF9F5] flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#D97043]" strokeWidth={1.75} />
                <span>Server Authentication (FR-01)</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="p-1 rounded-lg text-[#8C847A] hover:text-[#FBF9F5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#8C847A]">
              Authenticate against SQLite via <code className="text-[#D97043]">POST /api/v1/auth/login</code>. Demo passwords: <code className="text-[#C5BCB1]">macar-admin</code>, <code className="text-[#C5BCB1]">macar-manager</code>, <code className="text-[#C5BCB1]">macar-staff</code>.
            </p>

            <div>
              <label className="block text-xs font-mono uppercase text-[#8C847A] mb-1">Email</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={e => setLoginEmail(e.target.value)}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-[#8C847A] mb-1">Password</label>
              <input
                type="password"
                required
                placeholder="Enter account password"
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
              />
            </div>

            {loginError && (
              <div className="p-2.5 rounded-xl bg-[#C85444]/15 border border-[#C85444]/40 text-xs font-mono text-[#E0796B]">
                {loginError}
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="w-1/3 py-2.5 glass-card hover:bg-white/[0.08] text-[#C5BCB1] rounded-xl text-xs font-mono"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={signingIn}
                className="w-2/3 py-2.5 bg-[#D97043] hover:bg-[#C25E34] text-white rounded-xl text-xs font-mono font-bold uppercase tracking-wider shadow-glass"
              >
                {signingIn ? 'Verifying...' : 'Sign In'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
