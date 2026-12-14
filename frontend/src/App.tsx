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

  if (isLoading) return <div className="min-h-screen bg-[#11100E] text-[#FBF9F5] grid place-items-center">Loading Macar…</div>;
  if (!isAuthenticated) return <LoginView />;

  return (
    <div className="min-h-screen bg-[#11100E] text-[#FBF9F5] flex font-sans antialiased relative selection:bg-[#D97043]/30 selection:text-[#FBF9F5]">
      
      {/* Warm Ambient Gastronomy Lighting (Underneath Frosted Glass) */}
      <div 
        aria-hidden="true" 
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -top-40 right-1/4 w-[500px] h-[500px] bg-[#D97043]/[0.06] rounded-full blur-[140px]" />
        <div className="absolute top-1/2 -left-32 w-[450px] h-[450px] bg-[#D49B45]/[0.04] rounded-full blur-[130px]" />
        <div className="absolute -bottom-32 right-12 w-[600px] h-[600px] bg-[#729B79]/[0.03] rounded-full blur-[160px]" />
      </div>

      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-md lg:hidden transition-opacity"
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
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        
        {/* Top Header */}
        <Header
          currentTab={currentTab}
          setTab={setCurrentTab}
          onToggleSidebar={() => setSidebarOpen(prev => !prev)}
          onOpenLowStock={() => setCurrentTab('inventory')}
        />

        {isBackendDown && (
          <div className="mx-4 sm:mx-6 lg:mx-8 mt-4 p-3.5 rounded-xl bg-[#C85444]/15 border border-[#C85444]/40 flex items-center justify-between gap-3 text-xs font-mono">
            <span className="text-[#E0796B] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Backend API (:3000) is unreachable. Start the backend server to persist changes to SQLite.</span>
            </span>
            <button
              onClick={() => void store.initialize()}
              className="px-3 py-1 rounded-lg bg-[#C85444]/30 hover:bg-[#C85444]/45 text-white flex items-center gap-1.5 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Dynamic View Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-8">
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

        {/* Subtle Editorial Footer */}
        <footer className="py-6 border-t border-white/[0.05] text-center text-xs text-[#8C847A] font-mono">
          <span>Macar Restaurant Operations &amp; Analytics • Team 11 • ADA University CSCI 3509</span>
        </footer>

      </div>

      {/* Non-blocking Glassmorphism Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm glass-modal rounded-2xl px-4 py-3 border border-white/[0.12] shadow-2xl flex items-start gap-3 text-xs font-mono">
          {toast.variant === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#729B79] shrink-0 mt-0.5" />
          ) : toast.variant === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-[#E0796B] shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-[#D97043] shrink-0 mt-0.5" />
          )}
          <span className="text-[#FBF9F5] leading-relaxed flex-1">{toast.text}</span>
          <button
            onClick={() => store.dismissToast()}
            className="text-[#8C847A] hover:text-[#FBF9F5] p-0.5"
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
