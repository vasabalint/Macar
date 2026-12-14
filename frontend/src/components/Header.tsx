import React, { useEffect, useRef, useState } from 'react';
import {
  Bell, AlertTriangle, Menu, ChevronDown, CheckCircle2,
  X, KeyRound, LogOut, Sun, Moon
} from 'lucide-react';
import { useStore, store } from '../services/store';
import { useTheme, toggleTheme } from '../services/theme';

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
  const [showUserMenu, setShowUserMenu] = useState(false);
  const theme = useTheme();
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setShowUserMenu(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const lowStockItems = ingredients.filter(i => i.quantity <= i.reorderThreshold && i.active);
  const lowStockCount = lowStockItems.length;
  const dbMetricBreached = monitoring?.metrics?.some(m => m.id === 'db_consecutive_failures' && m.isBreached);

  const getTabLabel = (id: string) => {
    switch (id) {
      case 'dashboard': return 'Overview';
      case 'pos': return 'POS terminal';
      case 'inventory': return 'Inventory';
      case 'menu': return 'Menu and recipes';
      case 'shifts': return 'Staff shifts';
      case 'expenses': return 'Operating P&L';
      case 'ai': return 'AI copilot';
      case 'monitoring': return 'Monitoring and alerts';
      case 'proposal': return 'Use cases and docs';
      default: return 'Macar';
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

  const apiProblem = isBackendDown || dbMetricBreached;
  const iconBtn = 'relative p-2 rounded-lg text-ink-3 hover:text-ink hover:bg-surface-2 transition-colors';

  return (
    <>
      <header className="sticky top-0 z-40 bg-surface border-b border-line px-4 sm:px-6 lg:px-8 h-14 flex items-center">
        <div className="flex items-center justify-between gap-4 w-full">

          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={onToggleSidebar}
              className="lg:hidden p-2 -ml-2 rounded-lg text-ink-2 hover:bg-surface-2"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" strokeWidth={1.75} />
            </button>
            <h2 className="text-[15px] font-semibold text-ink truncate">{getTabLabel(currentTab)}</h2>
            {apiProblem && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-danger-text bg-danger/10 px-2 py-1 rounded-md">
                <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2} />
                {isBackendDown ? 'API offline' : 'Database degraded'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={toggleTheme}
              className={iconBtn}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" strokeWidth={1.75} /> : <Moon className="w-[18px] h-[18px]" strokeWidth={1.75} />}
            </button>

            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className={iconBtn}
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell className="w-[18px] h-[18px]" strokeWidth={1.75} />
                {lowStockCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-danger ring-2 ring-surface" />
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 glass-modal p-4 z-50 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-line">
                    <span className="text-sm font-semibold text-ink">Notifications</span>
                    <button
                      onClick={() => setShowNotifications(false)}
                      className="p-1 rounded-md text-ink-3 hover:text-ink hover:bg-surface-2"
                      aria-label="Close notifications"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="max-h-72 overflow-y-auto space-y-2 text-xs">
                    {lowStockItems.length > 0 ? (
                      lowStockItems.map(item => (
                        <button
                          key={item.id}
                          onClick={() => { setTab('inventory'); setShowNotifications(false); }}
                          className="w-full text-left p-3 rounded-lg border border-line hover:bg-surface-2 transition-colors"
                        >
                          <div className="flex justify-between items-center font-medium text-ink">
                            <span>{item.name}</span>
                            <span className="text-danger-text tabular-nums">{item.quantity} {item.unit} left</span>
                          </div>
                          <p className="text-ink-3 mt-0.5">
                            Below the {item.reorderThreshold} {item.unit} reorder level. Supplier: {item.supplierName || 'not set'}.
                          </p>
                        </button>
                      ))
                    ) : (
                      <div className="py-6 text-center text-ink-3 flex flex-col items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-success-text" />
                        <span>All stock is above reorder levels.</span>
                      </div>
                    )}

                    {deliveries.slice(0, 2).map(del => (
                      <div key={del.id} className="p-3 rounded-lg border border-line text-ink-2">
                        <div className="flex justify-between text-ink-3">
                          <span>Delivery received</span>
                          <span>{new Date(del.date).toLocaleDateString()}</span>
                        </div>
                        <div className="font-medium text-ink mt-0.5">+{del.quantity} {del.unit} {del.ingredientName}</div>
                        <div className="text-ink-3">{del.supplierName} · {del.invoiceNumber}</div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-line text-right">
                    <button
                      onClick={() => { setTab('inventory'); setShowNotifications(false); }}
                      className="text-xs text-accent-text hover:underline font-medium"
                    >
                      View stock and deliveries
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="relative ml-2 pl-3 border-l border-line" ref={userMenuRef}>
              <button
                onClick={() => setShowUserMenu(v => !v)}
                className="flex items-center gap-2.5 rounded-lg px-1.5 py-1 hover:bg-surface-2 transition-colors"
                aria-haspopup="menu"
                aria-expanded={showUserMenu}
              >
                <span className="w-7 h-7 rounded-full bg-accent/15 text-accent-text text-xs font-semibold flex items-center justify-center">
                  {currentUser.name.charAt(0)}
                </span>
                <span className="hidden sm:block text-left leading-tight">
                  <span className="block text-[13px] font-medium text-ink">{currentUser.name}</span>
                  <span className="block text-[11px] text-ink-3 capitalize">{currentUser.role}</span>
                </span>
                <ChevronDown className="w-4 h-4 text-ink-3" strokeWidth={1.75} />
              </button>

              {showUserMenu && (
                <div role="menu" className="absolute right-0 mt-2 w-56 glass-modal p-1.5 z-50">
                  <button
                    role="menuitem"
                    onClick={() => { setShowUserMenu(false); setShowLoginModal(true); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] text-ink-2 hover:bg-surface-2 hover:text-ink"
                  >
                    <KeyRound className="w-4 h-4" strokeWidth={1.75} /> Switch account
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => { setShowUserMenu(false); store.logout(); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] text-ink-2 hover:bg-surface-2 hover:text-ink"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={1.75} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>

        </div>
      </header>

      {/* Server-Backed Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleLoginSubmit} className="glass-modal rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-ink/[0.1]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-serif font-medium text-ink flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-accent-text" strokeWidth={1.75} />
                <span>Switch account</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="p-1 rounded-lg text-ink-3 hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-ink-3">
              Sign in with another account. Demo passwords are listed in the README.
            </p>

            <div>
              <label className="block text-sm text-ink-3 mb-1">Email</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={e => setLoginEmail(e.target.value)}
                className="w-full glass-input rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm text-ink-3 mb-1">Password</label>
              <input
                type="password"
                required
                placeholder="Enter account password"
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                className="w-full glass-input rounded-lg px-3 py-2 text-sm"
              />
            </div>

            {loginError && (
              <div className="p-2.5 rounded-lg bg-danger/15 border border-danger/40 text-sm text-danger-text">
                {loginError}
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="w-1/3 py-2.5 glass-card hover:bg-ink/[0.08] text-ink-2 rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={signingIn}
                className="w-2/3 py-2.5 bg-accent hover:bg-accent-strong text-white rounded-lg text-sm font-bold shadow-glass"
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
