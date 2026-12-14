import React from 'react';
import {
  UtensilsCrossed, LayoutDashboard, ShoppingCart, Boxes,
  BookOpen, Calendar, Receipt, Sparkles, Activity, FileText,
  RotateCcw
} from 'lucide-react';
import { useStore, store } from '../services/store';

interface SidebarProps {
  currentTab: string;
  setTab: (tab: string) => void;
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, setTab, isOpen, onClose }) => {
  const { ingredients, currentUser } = useStore();

  const lowStockCount = ingredients.filter(i => i.quantity <= i.reorderThreshold && i.active).length;
  const isStaff = currentUser.role === 'staff';

  const menuNav = [
    { id: 'dashboard', label: 'Overview & KPIs', icon: LayoutDashboard, staffAllowed: !isStaff },
    { id: 'pos', label: 'POS Terminal', icon: ShoppingCart, staffAllowed: true },
    { id: 'inventory', label: 'Inventory & Stock', icon: Boxes, badge: lowStockCount > 0 ? lowStockCount : null, staffAllowed: true },
    { id: 'menu', label: 'Menu & Recipes', icon: BookOpen, staffAllowed: true },
    { id: 'shifts', label: 'Staff Shifts', icon: Calendar, staffAllowed: true },
    { id: 'expenses', label: 'Operating P&L', icon: Receipt, staffAllowed: !isStaff },
  ];

  const systemNav = [
    { id: 'ai', label: 'AI Operational Copilot', icon: Sparkles, staffAllowed: !isStaff },
    { id: 'monitoring', label: 'Monitoring & Alerts', icon: Activity, staffAllowed: !isStaff },
    { id: 'proposal', label: 'Use Cases & Docs', icon: FileText, staffAllowed: true }
  ];

  const handleSelect = (id: string, allowed: boolean) => {
    if (!allowed) {
      store.showToast(
        `Access Restricted (FR-01): "${id}" is reserved for Managers and Administrators.`,
        'error'
      );
      return;
    }
    setTab(id);
    if (onClose) onClose();
  };

  return (
    <aside className={`
      fixed inset-y-0 left-0 z-50 w-72 bg-[#161412]/90 backdrop-blur-2xl border-r border-white/[0.07] flex flex-col justify-between
      transition-transform duration-300 ease-in-out
      lg:static lg:translate-x-0
      ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
    `}>
      <div className="flex flex-col flex-1 overflow-y-auto">
        
        {/* Brand Logo & Editorial Header */}
        <div className="p-6 pb-5 border-b border-white/[0.05]">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#D97043]/20 to-[#A66B38]/10 border border-[#D97043]/35 flex items-center justify-center text-[#D97043] shadow-[0_0_20px_rgba(217,112,67,0.2)]">
              <UtensilsCrossed className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="font-serif text-2xl font-medium tracking-tight text-[#FBF9F5]">Macar</h1>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-[#D97043] border border-white/[0.08]">v2.0</span>
              </div>
              <p className="text-[11px] text-[#8C847A] font-medium tracking-wide uppercase mt-0.5">
                Operations &amp; Economics
              </p>
            </div>
          </div>

          {/* Active Persona Pill */}
          <div className="mt-4 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.05] flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 truncate">
              <div className={`w-2 h-2 rounded-full ${
                currentUser.role === 'admin' ? 'bg-[#D97043]' : currentUser.role === 'manager' ? 'bg-[#D49B45]' : 'bg-[#729B79]'
              }`} />
              <span className="text-[#C5BCB1] font-medium truncate">{currentUser.name}</span>
            </div>
            <span className="font-mono text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-white/[0.05] text-[#FBF9F5] border border-white/[0.06]">
              {currentUser.role}
            </span>
          </div>
        </div>

        {/* Navigation Sections */}
        <div className="px-4 py-5 space-y-7 flex-1">
          
          <div>
            <div className="px-3 mb-2.5 text-[10px] font-mono font-semibold tracking-wider text-[#8C847A] uppercase flex items-center justify-between">
              <span>01 / Restaurant Operations</span>
            </div>
            <nav className="space-y-1">
              {menuNav.map(item => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;
                const isRestricted = !item.staffAllowed;

                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelect(item.id, item.staffAllowed)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                      isActive
                        ? 'bg-[#D97043]/15 text-[#FBF9F5] border border-[#D97043]/30 shadow-[0_0_15px_rgba(217,112,67,0.15)] font-semibold'
                        : isRestricted
                        ? 'text-[#5E564B] hover:text-[#8C847A] hover:bg-white/[0.02] opacity-70 cursor-not-allowed'
                        : 'text-[#C5BCB1] hover:text-[#FBF9F5] hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 transition-colors ${
                        isActive ? 'text-[#D97043]' : isRestricted ? 'text-[#5E564B]' : 'text-[#8C847A] group-hover:text-[#FBF9F5]'
                      }`} strokeWidth={isActive ? 2 : 1.75} />
                      <span>{item.label}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {isRestricted && (
                        <span className="text-[10px] font-mono text-[#5E564B]">LOCKED</span>
                      )}
                      {item.badge && (
                        <span className="px-2 py-0.5 text-[11px] font-mono font-bold rounded-full bg-[#C85444]/20 text-[#C85444] border border-[#C85444]/40 animate-pulse">
                          {item.badge}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>

          <div>
            <div className="px-3 mb-2.5 text-[10px] font-mono font-semibold tracking-wider text-[#8C847A] uppercase flex items-center justify-between">
              <span>02 / Intelligence &amp; Monitoring</span>
            </div>
            <nav className="space-y-1">
              {systemNav.map(item => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;
                const isRestricted = !item.staffAllowed;

                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelect(item.id, item.staffAllowed)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                      isActive
                        ? 'bg-[#D97043]/15 text-[#FBF9F5] border border-[#D97043]/30 shadow-[0_0_15px_rgba(217,112,67,0.15)] font-semibold'
                        : isRestricted
                        ? 'text-[#5E564B] hover:text-[#8C847A] hover:bg-white/[0.02] opacity-70 cursor-not-allowed'
                        : 'text-[#C5BCB1] hover:text-[#FBF9F5] hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 transition-colors ${
                        isActive ? 'text-[#D97043]' : isRestricted ? 'text-[#5E564B]' : 'text-[#8C847A] group-hover:text-[#FBF9F5]'
                      }`} strokeWidth={isActive ? 2 : 1.75} />
                      <span>{item.label}</span>
                    </div>

                    {isRestricted && (
                      <span className="text-[10px] font-mono text-[#5E564B]">LOCKED</span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

        </div>

      </div>

      {/* Sidebar Footer with Reset Action */}
      <div className="p-4 border-t border-white/[0.05] bg-black/20">
        <div className="flex items-center justify-between text-xs text-[#8C847A]">
          <div>
            <div className="font-medium text-[#C5BCB1]">ADA University SITE</div>
            <div className="text-[11px] font-mono text-[#5E564B]">Team 11 • Fall 2026</div>
          </div>
          {!isStaff && (
            <button
              onClick={async () => {
                if (confirm('Reset SQLite database to authentic Baku Bistro seed state?')) {
                  try {
                    await store.resetAllData();
                  } catch (err: any) {
                    store.showToast(`Reset failed: ${err.message}`, 'error');
                  }
                }
              }}
              className="p-2 rounded-xl text-[#8C847A] hover:text-[#D97043] hover:bg-white/[0.05] border border-transparent hover:border-white/[0.06] transition"
              title="Reset SQLite database to default seed data"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};
