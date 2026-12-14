import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X, RefreshCw } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { PosSalesView } from './components/PosSalesView';
import { InventoryView } from './components/InventoryView';
import { MenuRecipesView } from './components/MenuRecipesView';
import { ShiftsView } from './components/ShiftsView';
import { ExpensesView } from './components/ExpensesView';
import { AICopilotView } from './components/AICopilotView';
import { MonitoringView } from './components/MonitoringView';
import { ProposalView } from './components/ProposalView';
import { useStore, store } from './services/store';
import { LoginView } from './components/LoginView';

export function App() {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { toast, isBackendDown, isAuthenticated, isLoading } = useStore();

  if (isLoading) return <div className="min-h-screen bg-canvas text-ink-3 grid place-items-center text-sm">Loading Macar…</div>;
  if (!isAuthenticated) return <LoginView />;

  return (
    <div className="min-h-screen bg-canvas text-ink flex font-sans antialiased relative selection:bg-accent/25">
      
      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 lg:hidden transition-opacity"
        />
      )}

      {/* Left Sidebar Navigation */}
      <Sidebar
        currentTab={currentTab}
        setTab={setCurrentTab}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Header */}
        <Header
          currentTab={currentTab}
          setTab={setCurrentTab}
          onToggleSidebar={() => setSidebarOpen(prev => !prev)}
          onOpenLowStock={() => setCurrentTab('inventory')}
        />

        {isBackendDown && (
          <div className="mx-4 sm:mx-6 lg:mx-8 mt-4 p-3 rounded-lg bg-danger/10 border border-danger/30 flex items-center justify-between gap-3 text-sm">
            <span className="text-danger-text flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>The server (port 3000) is unreachable. Start it so changes are saved.</span>
            </span>
            <button
              onClick={() => void store.initialize()}
              className="px-3 py-1 rounded-md bg-danger text-white flex items-center gap-1.5 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Dynamic View Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {currentTab === 'dashboard' && <DashboardView setTab={setCurrentTab} />}
          {currentTab === 'pos' && <PosSalesView setTab={setCurrentTab} />}
          {currentTab === 'inventory' && <InventoryView />}
          {currentTab === 'menu' && <MenuRecipesView />}
          {currentTab === 'shifts' && <ShiftsView />}
          {currentTab === 'expenses' && <ExpensesView />}
          {currentTab === 'ai' && <AICopilotView />}
          {currentTab === 'monitoring' && <MonitoringView />}
          {currentTab === 'proposal' && <ProposalView />}
        </main>

      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm glass-modal px-4 py-3 flex items-start gap-3 text-sm">
          {toast.variant === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-success-text shrink-0 mt-0.5" />
          ) : toast.variant === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-danger-text shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-accent-text shrink-0 mt-0.5" />
          )}
          <span className="text-ink leading-relaxed flex-1">{toast.text}</span>
          <button
            onClick={() => store.dismissToast()}
            className="text-ink-3 hover:text-ink p-0.5"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

    </div>
  );
}

export default App;
