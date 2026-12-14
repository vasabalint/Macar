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
    if (cat === 'SYSTEM') return 'bg-info/15 text-info border-info/30';
    if (cat === 'BUSINESS') return 'bg-accent/15 text-accent-text border-accent/30';
    return 'bg-warn/15 text-warn-text border-warn/30';
  };

  return (
    <div className="space-y-8">
      
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-ink/[0.06]">
        <div>
          <h1 className="text-xl font-semibold text-ink tracking-tight">
            Alerts and system health
          </h1>
          <p className="text-xs text-ink-3 mt-1 max-w-2xl">
            Tracks system, business and AI health. When a metric passes its limit, Macar records the alert and sends it to Telegram.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => void handleSaveAndTestTelegram(true)}
            disabled={testingTelegram}
            className="px-3.5 py-2 bg-accent hover:bg-accent-strong text-white text-xs font-mono font-semibold rounded-xl flex items-center gap-2 shadow-glass"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{testingTelegram ? 'Sending...' : 'Send Live Test Alert'}</span>
          </button>
          <button
            onClick={() => setShowConfigModal(true)}
            className="px-3.5 py-2 glass-card-interactive text-xs font-mono text-ink-2 hover:text-ink rounded-xl flex items-center gap-2"
          >
            <Settings className="w-4 h-4 text-accent-text" strokeWidth={1.75} />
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
                ? 'border-danger/55 bg-danger/10'
                : 'border-ink/[0.07]'
            }`}
          >
            <div>
              <div className="flex justify-between items-center gap-2 mb-2">
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${getCategoryBadgeClass(m.category)}`}>
                  {m.category}
                </span>
                <span className="text-[10px] font-mono text-ink-3">
                  {m.thresholdDisplay}
                </span>
              </div>

              <div className="text-xs font-serif font-medium text-ink mb-1">
                {m.label}
              </div>

              <div className="text-lg font-bold font-mono text-ink leading-snug">
                {m.currentValueDisplay}
              </div>

              <p className="text-[11px] text-ink-3 mt-2 leading-relaxed">
                {m.reason}
              </p>
            </div>

            <div className="pt-2 border-t border-ink/[0.06] text-xs font-mono">
              {m.isBreached ? (
                <span className="text-danger-text font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Limit exceeded
                </span>
              ) : (
                <span className="text-success-text font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Healthy
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Incident Simulator */}
      <div className="glass-card p-6 rounded-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-ink/[0.06] gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-accent/15 text-accent-text border border-accent/30 flex items-center justify-center">
              <Zap className="w-4 h-4" strokeWidth={2} />
            </div>
            <div>
              <h3 className="text-base font-serif font-medium text-ink">
                Test the alerts
              </h3>
              <p className="text-xs text-ink-3">
                Trigger each alert on the backend to check the message and the Telegram delivery.
              </p>
            </div>
          </div>

          {simNote && (
            <span className="text-xs font-mono bg-accent/15 text-accent-text border border-accent/30 px-3 py-1 rounded-xl">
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
              <span className="text-xs font-mono font-bold text-ink group-hover:text-accent-text">
                Slow responses (over 1,500 ms)
              </span>
              <span className="text-[10px] font-mono text-warn-text font-bold">[WARNING]</span>
            </div>
            <p className="text-xs text-ink-3 font-mono">
              Simulates a 2,150 ms response against the 1,500 ms limit.
            </p>
          </button>

          <button
            onClick={() => void handleSimulate('server_errors')}
            disabled={simulating === 'server_errors'}
            className="p-4 glass-card-interactive rounded-xl text-left group"
          >
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-mono font-bold text-ink group-hover:text-accent-text">
                Server errors (6 in 5 minutes)
              </span>
              <span className="text-[10px] font-mono text-danger-text font-bold">[ALERT]</span>
            </div>
            <p className="text-xs text-ink-3 font-mono">
              Simulates 6 server errors in 5 minutes. The limit is 5.
            </p>
          </button>

          <button
            onClick={() => void handleSimulate('db_connectivity')}
            disabled={simulating === 'db_connectivity'}
            className="p-4 glass-card-interactive rounded-xl text-left group"
          >
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-mono font-bold text-ink group-hover:text-accent-text">
                Database failures (3 in a row)
              </span>
              <span className="text-[10px] font-mono text-danger-text font-bold">[ALERT]</span>
            </div>
            <p className="text-xs text-ink-3 font-mono">
              Simulates 3 database connection failures in a row.
            </p>
          </button>

          <button
            onClick={() => void handleSimulate('critical_stockout')}
            disabled={simulating === 'critical_stockout'}
            className="p-4 glass-card-interactive rounded-xl text-left group"
          >
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-mono font-bold text-ink group-hover:text-accent-text">
                Critical stockout (0 kg)
              </span>
              <span className="text-[10px] font-mono text-danger-text font-bold">[ALERT]</span>
            </div>
            <p className="text-xs text-ink-3 font-mono">
              Simulates an ingredient used in a recipe running out.
            </p>
          </button>

          <button
            onClick={() => void handleSimulate('ai_failures')}
            disabled={simulating === 'ai_failures'}
            className="p-4 glass-card-interactive rounded-xl text-left group"
          >
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-mono font-bold text-ink group-hover:text-warn-text">
                AI outage or slow replies (3 in a row)
              </span>
              <span className="text-[10px] font-mono text-warn-text font-bold">[WARNING]</span>
            </div>
            <p className="text-xs text-ink-3 font-mono">
              Simulates 3 AI failures in a row, each taking 8,450 ms.
            </p>
          </button>

          <button
            onClick={() => void handleSimulate('recover')}
            className="p-4 glass-card hover:bg-success/15 border border-success/30 rounded-xl text-left transition group flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4 text-success-text" strokeWidth={2} />
            <span className="text-xs font-mono font-bold text-success-text">Reset to healthy</span>
          </button>
        </div>
      </div>

      {/* Response steps (Criterion 4) */}
      <div className="glass-card p-6 rounded-2xl space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-ink/[0.06]">
          <BookOpen className="w-4 h-4 text-warn-text" />
          <div>
            <h3 className="text-base font-serif font-medium text-ink">
              Response steps
            </h3>
            <p className="text-xs text-ink-3">
              Steps to follow, attached to every alert.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {metrics.map(m => (
            <div key={m.id} className="p-4 rounded-xl bg-ink/[0.02] border border-ink/[0.06] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-serif font-medium text-ink">{m.label}</span>
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${getCategoryBadgeClass(m.category)}`}>
                  {m.category}
                </span>
              </div>
              <ol className="list-decimal list-inside space-y-1 text-[11px] text-ink-2 font-sans">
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
        <div className="flex items-center justify-between pb-3 border-b border-ink/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-accent/15 text-accent-text border border-accent/30 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" strokeWidth={2} />
            </div>
            <div>
              <h3 className="text-base font-serif font-medium text-ink">Alert history</h3>
              <p className="text-xs text-ink-3">
                Each alert shows the metric, the measured value, the limit and whether it was delivered
              </p>
            </div>
          </div>
          <button
            onClick={() => void store.clearAlerts()}
            className="text-xs font-mono text-ink-3 hover:text-ink transition"
          >
            Clear history
          </button>
        </div>

        {alerts.length === 0 ? (
          <div className="text-center py-12 text-xs text-ink-3 flex flex-col items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-success-text" strokeWidth={2} />
            <span>No alerts yet. Everything is running normally.</span>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
            {alerts.map(a => (
              <div
                key={a.id}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                  a.severity === 'ALERT'
                    ? 'bg-danger/15 border-danger/35 text-ink'
                    : a.severity === 'WARNING'
                    ? 'bg-warn/15 border-warn/35 text-ink'
                    : 'bg-ink/[0.03] border-ink/[0.06] text-ink'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                      a.severity === 'ALERT'
                        ? 'bg-danger text-white'
                        : a.severity === 'WARNING'
                        ? 'bg-warn text-black'
                        : 'bg-ink/[0.12] text-ink'
                    }`}>
                      {a.severity}
                    </span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${getCategoryBadgeClass(a.category)}`}>
                      {a.category}
                    </span>
                    <span className="text-xs font-serif font-medium text-ink">{a.metricName}</span>
                    <span className="text-[11px] text-ink-3 font-mono">
                      Value: <b className="text-ink">{a.measuredValue}</b> / Threshold: <b className="text-accent-text">{a.thresholdValue}</b>
                    </span>
                  </div>
                  <p className="text-xs font-mono text-ink-2">
                    {a.message}
                  </p>
                  {a.detail && (
                    <p className="text-[11px] font-mono text-ink-3">{a.detail}</p>
                  )}
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between text-xs text-ink-3 font-mono gap-1 shrink-0">
                  <span>{new Date(a.timestamp).toLocaleTimeString()}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-medium ${
                    a.status === 'sent'
                      ? 'bg-success/20 text-success-text border border-success/40'
                      : a.status === 'failed'
                      ? 'bg-danger/20 text-danger-text border border-danger/40'
                      : 'bg-ink/[0.05] text-ink-2 border border-ink/[0.08]'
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
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="glass-modal rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl border border-ink/[0.1]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent/15 text-accent-text flex items-center justify-center border border-accent/30">
                <Bell className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <div>
                <h3 className="text-base font-serif font-medium text-ink">Telegram settings</h3>
                <p className="text-xs text-ink-3 mt-0.5">
                  The bot token is kept in the server <code className="text-accent-text">.env</code> file, never in the browser.
                </p>
              </div>
            </div>

            <div className="p-3.5 glass-card rounded-xl text-xs font-mono space-y-1.5">
              <div className="flex justify-between">
                <span className="text-ink-3">Bot Handle:</span>
                <span className="text-ink font-bold">{telegram?.botHandle || '@MacarRestaurant_Bot'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-3">Bot token:</span>
                <span className={telegram?.botConfigured ? 'text-success-text' : 'text-danger-text'}>
                  {telegram?.botConfigured ? 'Set in .env (hidden)' : 'Not configured'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-3">Chat ID:</span>
                <span className="text-ink">
                  {telegram?.chatIdConfigured ? `Active (${telegram.chatIdMasked})` : 'Found when you send /start to the bot'}
                </span>
              </div>
            </div>

            {currentUser.role === 'admin' && (
              <div className="space-y-1 font-mono text-xs">
                <label className="block text-xs text-ink-3">
                  Chat ID (optional)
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
              <div className="p-3 bg-accent/15 border border-accent/30 text-xs text-accent-text rounded-xl font-mono">
                {testResult}
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfigModal(false)}
                className="w-1/3 py-2.5 glass-card hover:bg-ink/[0.08] text-ink-2 rounded-xl text-xs font-mono"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => void handleSaveAndTestTelegram(true)}
                disabled={testingTelegram}
                className="w-2/3 py-2.5 bg-accent hover:bg-accent-strong text-white rounded-xl text-xs font-mono font-bold shadow-glass flex items-center justify-center gap-2"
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
