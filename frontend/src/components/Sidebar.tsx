import React from 'react';
import {
  LayoutDashboard, ShoppingCart, Boxes,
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
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, staffAllowed: !isStaff },
    { id: 'pos', label: 'POS terminal', icon: ShoppingCart, staffAllowed: true },
    { id: 'inventory', label: 'Inventory', icon: Boxes, badge: lowStockCount > 0 ? lowStockCount : null, staffAllowed: true },
    { id: 'menu', label: 'Menu and recipes', icon: BookOpen, staffAllowed: true },
    { id: 'shifts', label: 'Staff shifts', icon: Calendar, staffAllowed: true },
    { id: 'expenses', label: 'Operating P&L', icon: Receipt, staffAllowed: !isStaff },
  ];

  const systemNav = [
    { id: 'ai', label: 'AI copilot', icon: Sparkles, staffAllowed: !isStaff },
    { id: 'monitoring', label: 'Monitoring and alerts', icon: Activity, staffAllowed: !isStaff },
    { id: 'proposal', label: 'Use cases and docs', icon: FileText, staffAllowed: true }
  ];

  const handleSelect = (id: string, allowed: boolean) => {
    if (!allowed) {
      store.showToast(
        'This page is available to managers and administrators.',
        'error'
      );
      return;
    }
    setTab(id);
    if (onClose) onClose();
  };

  const NavGroup = ({ title, items }: { title: string; items: Array<{ id: string; label: string; icon: any; staffAllowed: boolean; badge?: number | null }> }) => (
    <div>
      <div className="px-3 mb-1.5 text-xs font-medium text-ink-3">{title}</div>
      <nav className="space-y-0.5">
        {items.map(item => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          const isRestricted = !item.staffAllowed;
          return (
            <button
              key={item.id}
              onClick={() => handleSelect(item.id, item.staffAllowed)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-[13px] transition-colors ${
                isActive
                  ? 'bg-surface text-ink font-medium shadow-glass-sm border border-line'
                  : isRestricted
                  ? 'text-ink-4 cursor-not-allowed'
                  : 'text-ink-2 hover:text-ink hover:bg-surface/70 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 ${isActive ? 'text-ink' : 'text-ink-3'}`} strokeWidth={1.75} />
                <span>{item.label}</span>
              </span>
              {isRestricted && <span className="text-[11px] text-ink-4">Managers</span>}
              {item.badge ? (
                <span className="min-w-5 px-1.5 text-[11px] font-medium text-center rounded-full bg-danger/10 text-danger-text tabular-nums">{item.badge}</span>
              ) : null}
            </button>
          );
        })}
      </nav>
    </div>
  );

  return (
    <aside className={`
      fixed inset-y-0 left-0 z-50 w-60 bg-surface-2 border-r border-line flex flex-col justify-between
      transition-transform duration-200 ease-out
      lg:static lg:translate-x-0
      ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
    `}>
      <div className="flex flex-col flex-1 overflow-y-auto">
        <div className="h-14 px-5 flex items-center border-b border-line">
          <span className="text-[17px] font-semibold tracking-tight text-ink">Macar</span>
        </div>
        <div className="px-3 py-5 space-y-6 flex-1">
          <NavGroup title="Operations" items={menuNav} />
          <NavGroup title="Insights" items={systemNav} />
        </div>
      </div>

      {!isStaff && (
        <div className="p-3 border-t border-line">
          <button
            onClick={async () => {
              if (confirm('Reset the database to the demo seed data? Current data will be replaced.')) {
                try {
                  await store.resetAllData();
                } catch (err: any) {
                  store.showToast(`Reset failed: ${err.message}`, 'error');
                }
              }
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-ink-3 hover:text-ink hover:bg-surface/70 transition-colors"
          >
            <RotateCcw className="w-4 h-4" strokeWidth={1.75} />
            Reset demo data
          </button>
        </div>
      )}
    </aside>
  );
};
