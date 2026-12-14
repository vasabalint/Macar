import React, { useEffect, useState } from 'react';
import {
  AlertTriangle, Zap, Send, Settings, CheckCircle2,
  RefreshCw, Bell, ShieldAlert, BookOpen
} from 'lucide-react';
import { useStore, store } from '../services/store';

export const MonitoringView: React.FC = () => {
  const { monitoring, currentUser } = useStore();
  const [simulating, setSimulating] = useState<string | null>(null);
  const [simNote, setSimNote] = useState<string | null>(null);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [chatIdInput, setChatIdInput] = useState('');
  const [testingTelegram, setTestingTelegram] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  useEffect(() => {
    void store.refreshMonitoring();
  }, []);

  const metrics = monitoring?.metrics || [];
  const alerts = monitoring?.alerts || [];
  const telegram = monitoring?.telegram;

  const handleSimulate = async (scenario: string) => {
    setSimulating(scenario);
    setSimNote(null);
    try {
      const msg = await store.simulateIncident(scenario);
      setSimNote(msg);
      store.showToast(msg, scenario === 'recover' ? 'success' : 'info');
    } catch (e: any) {
      setSimNote(`Simulation error: ${e.message}`);
      store.showToast(`Simulation error: ${e.message}`, 'error');
    } finally {
      setSimulating(null);
    }
  };

  const handleSaveAndTestTelegram = async (sendTest: boolean) => {
    setTestingTelegram(true);
    setTestResult(null);
    try {
      if (chatIdInput.trim() && currentUser.role === 'admin') {
        await store.updateTelegramChatId(chatIdInput.trim());
      }
      if (sendTest) {
        const status = await store.sendTestTelegramAlert();
        const latest = status.alerts[0];
        setTestResult(
          latest
            ? `Status = ${latest.status}. ${latest.detail || ''}`
            : 'Test alert processed.'
        );
      } else {
        setTestResult('Chat ID updated on server.');
      }
    } catch (err: any) {
      setTestResult(`Error: ${err.message}`);
    } finally {
      setTestingTelegram(false);
    }
  };

  const getCategoryBadgeClass = (cat: string) => {
    if (cat === 'SYSTEM') return 'bg-[#38bdf8]/15 text-[#38bdf8] border-[#38bdf8]/30';
    if (cat === 'BUSINESS') return 'bg-[#D97043]/15 text-[#D97043] border-[#D97043]/30';
    return 'bg-[#D49B45]/15 text-[#E8B85D] border-[#D49B45]/30';
  };

  return (
    <div className="space-y-8">
      
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/[0.06]">
        <div>
          <div className="text-xs font-mono text-[#D97043] tracking-widest uppercase mb-1">
            FR-14 &amp; Criterion 4 / System, Business &amp; AI Monitoring
          </div>
          <h1 className="text-2xl font-serif font-normal text-[#FBF9F5] tracking-tight">
            DevOps Incident Center &amp; Live Telegram Push Dispatcher
          </h1>
          <p className="text-xs text-[#8C847A] mt-1 max-w-2xl">
            Server-side telemetry monitoring System, Business, and AI metrics with justified thresholds, metric/value/threshold alert payloads, and incident response playbooks.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => void handleSaveAndTestTelegram(true)}
            disabled={testingTelegram}
            className="px-3.5 py-2 bg-[#D97043] hover:bg-[#C25E34] text-white text-xs font-mono font-semibold rounded-xl flex items-center gap-2 shadow-glass"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{testingTelegram ? 'Sending...' : 'Send Live Test Alert'}</span>
          </button>
          <button
            onClick={() => setShowConfigModal(true)}
            className="px-3.5 py-2 glass-card-interactive text-xs font-mono text-[#C5BCB1] hover:text-[#FBF9F5] rounded-xl flex items-center gap-2"
          >
            <Settings className="w-4 h-4 text-[#D97043]" strokeWidth={1.75} />
            <span>Telegram Status</span>
          </button>
        </div>
      </div>

      {/* 5 Monitored Metrics Across System, Business, and AI */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {metrics.map(m => (
          <div
            key={m.id}
            className={`p-4 rounded-2xl glass-card transition-all flex flex-col justify-between space-y-3 ${
              m.isBreached
                ? 'border-[#C85444]/55 bg-[#C85444]/10 shadow-[0_0_20px_rgba(200,84,68,0.2)]'
                : 'border-white/[0.07]'
            }`}
          >
            <div>
              <div className="flex justify-between items-center gap-2 mb-2">
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${getCategoryBadgeClass(m.category)}`}>
                  {m.category}
                </span>
                <span className="text-[10px] font-mono text-[#8C847A]">
                  {m.thresholdDisplay}
                </span>
              </div>

              <div className="text-xs font-serif font-medium text-[#FBF9F5] mb-1">
                {m.label}
              </div>

              <div className="text-lg font-bold font-mono text-[#FBF9F5] leading-snug">
                {m.currentValueDisplay}
              </div>

              <p className="text-[11px] text-[#8C847A] mt-2 leading-relaxed">
                {m.reason}
              </p>
            </div>

            <div className="pt-2 border-t border-white/[0.06] text-xs font-mono">
              {m.isBreached ? (
                <span className="text-[#E0796B] font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Threshold Breached
                </span>
              ) : (
                <span className="text-[#729B79] font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Nominal
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Incident Simulator */}
      <div className="glass-card p-6 rounded-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-white/[0.06] gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#D97043]/15 text-[#D97043] border border-[#D97043]/30 flex items-center justify-center">
              <Zap className="w-4 h-4" strokeWidth={2} />
            </div>
            <div>
              <h3 className="text-base font-serif font-medium text-[#FBF9F5]">
                Live Incident Simulator (System, Business &amp; AI Triggers)
              </h3>
              <p className="text-xs text-[#8C847A]">
                Trigger threshold breaches on the backend to verify alert payloads (metric + value + threshold) and Telegram delivery.
              </p>
            </div>
          </div>

          {simNote && (
            <span className="text-xs font-mono bg-[#D97043]/15 text-[#D97043] border border-[#D97043]/30 px-3 py-1 rounded-xl">
              {simNote}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <button
            onClick={() => void handleSimulate('api_latency')}
            disabled={simulating === 'api_latency'}
            className="p-4 glass-card-interactive rounded-xl text-left group"
          >
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-mono font-bold text-[#FBF9F5] group-hover:text-[#D97043]">
                1. [SYSTEM] High Latency (&gt;1500ms)
              </span>
              <span className="text-[10px] font-mono text-[#E8B85D] font-bold">[WARNING]</span>
            </div>
            <p className="text-xs text-[#8C847A] font-mono">
              Simulates 2,150 ms response time against 1,500 ms threshold.
            </p>
          </button>

          <button
            onClick={() => void handleSimulate('server_errors')}
            disabled={simulating === 'server_errors'}
            className="p-4 glass-card-interactive rounded-xl text-left group"
          >
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-mono font-bold text-[#FBF9F5] group-hover:text-[#D97043]">
                2. [SYSTEM] 5xx Error Surge (6/5m)
              </span>
              <span className="text-[10px] font-mono text-[#E0796B] font-bold">[ALERT]</span>
            </div>
            <p className="text-xs text-[#8C847A] font-mono">
              Simulates 6 HTTP 500 errors in 5 min (&gt;=5 threshold).
            </p>
          </button>

          <button
            onClick={() => void handleSimulate('db_connectivity')}
            disabled={simulating === 'db_connectivity'}
            className="p-4 glass-card-interactive rounded-xl text-left group"
          >
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-mono font-bold text-[#FBF9F5] group-hover:text-[#D97043]">
                3. [SYSTEM] SQLite DB Failure (3x)
              </span>
              <span className="text-[10px] font-mono text-[#E0796B] font-bold">[ALERT]</span>
            </div>
            <p className="text-xs text-[#8C847A] font-mono">
              Simulates 3 consecutive SQLite connection failures.
            </p>
          </button>

          <button
            onClick={() => void handleSimulate('critical_stockout')}
            disabled={simulating === 'critical_stockout'}
            className="p-4 glass-card-interactive rounded-xl text-left group"
          >
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-mono font-bold text-[#FBF9F5] group-hover:text-[#D97043]">
                4. [BUSINESS] Critical Stockout (0 kg)
              </span>
              <span className="text-[10px] font-mono text-[#E0796B] font-bold">[ALERT]</span>
            </div>
            <p className="text-xs text-[#8C847A] font-mono">
              Simulates active recipe ingredient hitting 0 stock.
            </p>
          </button>

          <button
            onClick={() => void handleSimulate('ai_failures')}
            disabled={simulating === 'ai_failures'}
            className="p-4 glass-card-interactive rounded-xl text-left group"
          >
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-mono font-bold text-[#FBF9F5] group-hover:text-[#D49B45]">
                5. [AI] Gemini Outage / Latency (3x)
              </span>
              <span className="text-[10px] font-mono text-[#E8B85D] font-bold">[WARNING]</span>
            </div>
            <p className="text-xs text-[#8C847A] font-mono">
              Simulates 3 consecutive AI failures (8,450 ms fallback streak).
            </p>
          </button>

          <button
            onClick={() => void handleSimulate('recover')}
            className="p-4 glass-card hover:bg-[#729B79]/15 border border-[#729B79]/30 rounded-xl text-left transition group flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4 text-[#729B79]" strokeWidth={2} />
            <span className="text-xs font-mono font-bold text-[#729B79]">Restore Nominal Telemetry</span>
          </button>
        </div>
      </div>

      {/* Written Incident Response Playbooks (Criterion 4) */}
      <div className="glass-card p-6 rounded-2xl space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-white/[0.06]">
          <BookOpen className="w-4 h-4 text-[#D49B45]" />
          <div>
            <h3 className="text-base font-serif font-medium text-[#FBF9F5]">
              Written Incident Response Playbooks
            </h3>
            <p className="text-xs text-[#8C847A]">
              Standardized on-call response steps attached to every fired alert.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {metrics.map(m => (
            <div key={m.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-serif font-medium text-[#FBF9F5]">{m.label}</span>
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${getCategoryBadgeClass(m.category)}`}>
                  {m.category}
                </span>
              </div>
              <ol className="list-decimal list-inside space-y-1 text-[11px] text-[#C5BCB1] font-sans">
                {m.responseSteps.map((step, idx) => (
                  <li key={idx} className="leading-relaxed">{step}</li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>

      {/* Live Telegram Alert Audit Stream */}
      <div className="glass-card p-6 rounded-2xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#D97043]/15 text-[#D97043] border border-[#D97043]/30 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" strokeWidth={2} />
            </div>
            <div>
              <h3 className="text-base font-serif font-medium text-[#FBF9F5]">SQLite Incident Audit Log &amp; Telegram Stream</h3>
              <p className="text-xs text-[#8C847A]">
                Every alert records Metric, Measured Value, Threshold, and delivery outcome
              </p>
            </div>
          </div>
          <button
            onClick={() => void store.clearAlerts()}
            className="text-xs font-mono text-[#8C847A] hover:text-[#FBF9F5] transition"
          >
            Clear Incident History
          </button>
        </div>

        {alerts.length === 0 ? (
          <div className="text-center py-12 text-xs text-[#8C847A] flex flex-col items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-[#729B79]" strokeWidth={2} />
            <span>No system alerts recorded. All telemetry indicates healthy, nominal operations.</span>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
            {alerts.map(a => (
              <div
                key={a.id}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                  a.severity === 'ALERT'
                    ? 'bg-[#C85444]/15 border-[#C85444]/35 text-[#FBF9F5]'
                    : a.severity === 'WARNING'
                    ? 'bg-[#D49B45]/15 border-[#D49B45]/35 text-[#FBF9F5]'
                    : 'bg-white/[0.03] border-white/[0.06] text-[#FBF9F5]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                      a.severity === 'ALERT'
                        ? 'bg-[#C85444] text-white'
                        : a.severity === 'WARNING'
                        ? 'bg-[#D49B45] text-black'
                        : 'bg-white/[0.12] text-[#FBF9F5]'
                    }`}>
                      {a.severity}
                    </span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${getCategoryBadgeClass(a.category)}`}>
                      {a.category}
                    </span>
                    <span className="text-xs font-serif font-medium text-[#FBF9F5]">{a.metricName}</span>
                    <span className="text-[11px] text-[#8C847A] font-mono">
                      Value: <b className="text-[#FBF9F5]">{a.measuredValue}</b> / Threshold: <b className="text-[#D97043]">{a.thresholdValue}</b>
                    </span>
                  </div>
                  <p className="text-xs font-mono text-[#C5BCB1]">
                    {a.message}
                  </p>
                  {a.detail && (
                    <p className="text-[11px] font-mono text-[#8C847A]">{a.detail}</p>
                  )}
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between text-xs text-[#8C847A] font-mono gap-1 shrink-0">
                  <span>{new Date(a.timestamp).toLocaleTimeString()}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-medium ${
                    a.status === 'sent'
                      ? 'bg-[#729B79]/20 text-[#729B79] border border-[#729B79]/40'
                      : a.status === 'failed'
                      ? 'bg-[#C85444]/20 text-[#E0796B] border border-[#C85444]/40'
                      : 'bg-white/[0.05] text-[#C5BCB1] border border-white/[0.08]'
                  }`}>
                    {a.status === 'sent' ? '✓ Sent to Telegram' : a.status === 'failed' ? 'Delivery Failed' : 'Logged (Sandbox)'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Server-Side Telegram Status & Chat ID Modal (Bot Token Never Shown on Frontend) */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-modal rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl border border-white/[0.1]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#D97043]/15 text-[#D97043] flex items-center justify-center border border-[#D97043]/30">
                <Bell className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <div>
                <h3 className="text-base font-serif font-medium text-[#FBF9F5]">Server-Side Telegram Bot Configuration</h3>
                <p className="text-xs text-[#8C847A] mt-0.5">
                  Bot token lives strictly in server <code className="text-[#D97043]">.env</code> (off the frontend).
                </p>
              </div>
            </div>

            <div className="p-3.5 glass-card rounded-xl text-xs font-mono space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#8C847A]">Bot Handle:</span>
                <span className="text-[#FBF9F5] font-bold">{telegram?.botHandle || '@MacarRestaurant_Bot'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8C847A]">Server Bot Token:</span>
                <span className={telegram?.botConfigured ? 'text-[#729B79]' : 'text-[#E0796B]'}>
                  {telegram?.botConfigured ? 'Configured in .env (Hidden)' : 'Not configured'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8C847A]">Target Chat ID:</span>
                <span className="text-[#FBF9F5]">
                  {telegram?.chatIdConfigured ? `Active (${telegram.chatIdMasked})` : 'Auto-discovered on /start'}
                </span>
              </div>
            </div>

            {currentUser.role === 'admin' && (
              <div className="space-y-1 font-mono text-xs">
                <label className="block text-xs uppercase text-[#8C847A]">
                  Optional Target Chat ID Override
                </label>
                <input
                  type="text"
                  placeholder="e.g. 987654321 or -1001234567890"
                  value={chatIdInput}
                  onChange={e => setChatIdInput(e.target.value)}
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs"
                />
              </div>
            )}

            {testResult && (
              <div className="p-3 bg-[#D97043]/15 border border-[#D97043]/30 text-xs text-[#D97043] rounded-xl font-mono">
                {testResult}
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfigModal(false)}
                className="w-1/3 py-2.5 glass-card hover:bg-white/[0.08] text-[#C5BCB1] rounded-xl text-xs font-mono"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => void handleSaveAndTestTelegram(true)}
                disabled={testingTelegram}
                className="w-2/3 py-2.5 bg-[#D97043] hover:bg-[#C25E34] text-white rounded-xl text-xs font-mono font-bold uppercase tracking-wider shadow-glass flex items-center justify-center gap-2"
              >
                <Send className="w-3.5 h-3.5" strokeWidth={2} />
                <span>{testingTelegram ? 'Sending...' : 'Send Live Test Alert'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
