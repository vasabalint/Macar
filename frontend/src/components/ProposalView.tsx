import React, { useState } from 'react';
import { Printer, Users, CheckCircle2, AlertTriangle } from 'lucide-react';

interface UseCaseSpec {
  id: string;
  title: string;
  actor: string;
  goal: string;
  demoTab: string;
  mainSteps: string[];
  errorPath: string;
  result: string;
}

const USE_CASES: UseCaseSpec[] = [
  {
    id: 'UC-01',
    title: 'Process POS Order & Atomically Deplete Recipe Stock',
    actor: 'Floor Staff (Leyla / Elvin) or Manager',
    goal: 'Record a customer dine-in order and automatically deduct every recipe ingredient from SQLite inventory.',
    demoTab: 'POS Terminal → Inventory & Stock',
    mainSteps: [
      'Staff opens POS Terminal and selects dishes (e.g., 1x Royal Shah Pilaf with Chestnuts).',
      'System previews gross revenue (28.00 AZN), food cost (11.41 AZN), and margin.',
      'Staff clicks "Execute Sale & Deduct Stock" (POST /api/v1/sales).',
      'Backend begins an atomic SQLite transaction, validates stock >= required quantities, deducts each ingredient, and saves the sale.'
    ],
    errorPath: 'If an order requires more stock than available (e.g. 500x Shah Pilaf), the backend rejects with 409 INSUFFICIENT_STOCK, rolls back the transaction with zero partial deductions, and displays a toast warning.',
    result: 'Sale revenue is persisted in SQLite, inventory quantities decrease accurately, and low-stock badges update in real time.'
  },
  {
    id: 'UC-02',
    title: 'Create Menu Item & Calculate Portion Food Cost',
    actor: 'General Manager / Admin (Basam / Balint / Bilal)',
    goal: 'Define a new dish with multi-ingredient quantities and evaluate its food-cost ratio against the 35% threshold.',
    demoTab: 'Menu & Recipes',
    mainSteps: [
      'Manager clicks "Create New Dish" and enters dish name, category, selling price, and component ingredients.',
      'UI previews estimated food cost and gross margin live as quantities change.',
      'Manager submits the form (POST /api/v1/menu-items).',
      'Backend validates fields, checks case-insensitive duplicate names, persists to menu_items + recipe_ingredients, and returns computed economics.'
    ],
    errorPath: 'If a Staff role attempts POST/PUT/DELETE, the server enforces RBAC and returns 403 FORBIDDEN; duplicate dish names return 409 CONFLICT; negative prices return 400 VALIDATION_ERROR.',
    result: 'New dish appears immediately in Menu & Recipes and POS Terminal with >35% cost warning badges if applicable.'
  },
  {
    id: 'UC-03',
    title: 'Record Supplier Delivery & Update Weighted Average Cost',
    actor: 'Manager or Receiving Staff',
    goal: 'Log an incoming supplier invoice so inventory stock increases and ingredient unit cost updates accurately.',
    demoTab: 'Inventory & Stock → Delivery History',
    mainSteps: [
      'User clicks "Record Delivery" and selects Supplier, Ingredient, Quantity, and Invoice Number.',
      'User submits (POST /api/v1/deliveries).',
      'Backend runs a SQLite transaction computing Moving Weighted Average Cost (WAC) and updating ingredient stock.',
      'Delivery appears in Delivery History and recipe food costs recompute automatically.'
    ],
    errorPath: 'If delivered quantity <= 0 or supplier/ingredient ID is invalid, server returns 400 VALIDATION_ERROR or 404 NOT_FOUND without altering stock.',
    result: 'Inventory levels replenish, low-stock warnings clear when above threshold, and recipe margins reflect updated WAC.'
  },
  {
    id: 'UC-04',
    title: 'Assign Staff Shift with Overlap Conflict Detection',
    actor: 'Manager / Admin',
    goal: 'Schedule employee shifts on the rota while preventing accidental double-booking on overlapping hours.',
    demoTab: 'Staff Shifts',
    mainSteps: [
      'Manager clicks "Assign Work Shift" and picks employee, role, date, start time, and end time.',
      'Scheduling engine checks interval overlap (newStart < existEnd && newEnd > existStart) against existing shifts.',
      'If clear, manager submits (POST /api/v1/shifts) and shift persists in SQLite.'
    ],
    errorPath: 'If the employee already has an overlapping shift on that date (e.g., Leyla 09:00-16:00 vs 14:00-20:00), a live conflict banner appears and the API returns 409 SHIFT_CONFLICT unless an explicit override is confirmed.',
    result: 'Employee schedule updates cleanly with zero unnoticed double-bookings.'
  },
  {
    id: 'UC-05',
    title: 'Generate Rule-Validated AI Digest & Margin Recommendations',
    actor: 'Manager / Admin',
    goal: 'Synthesize sales, food-cost ratios, and stock warnings into plain-language summaries and cost-saving actions.',
    demoTab: 'AI Operational Copilot',
    mainSteps: [
      'Manager selects a period and clicks "Generate Digest" or "Formulate Recommendations".',
      'Backend queries live SQLite metrics and invokes Gemini (configured server model) using the server-only GEMINI_API_KEY.',
      'Backend validates output against strict format, length, enum, and AZN-quantification rules.',
      'UI renders the verified digest with engine source, validation status, and latency.'
    ],
    errorPath: 'If GEMINI_API_KEY is absent, upstream returns 5xx/timeout, or LLM output fails rule checks, the backend increments AI telemetry and safely returns deterministic SQLite-grounded heuristics.',
    result: 'Managers always receive accurate, grounded recommendations without exposing API keys on the frontend.'
  }
];

export const ProposalView: React.FC = () => {
  const [subTab, setSubTab] = useState<'use-cases' | 'proposal'>('use-cases');

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-card p-5 rounded-2xl print:hidden shadow-glass border border-ink/[0.08]">
        <div>
          <h2 className="text-sm font-serif font-medium text-ink flex items-center gap-2">
            <span>CSCI 3509: Intro to Software Engineering: Use Cases &amp; Proposal</span>
            <span className="text-[10px] font-mono bg-accent/20 text-accent-text border border-accent/30 px-2.5 py-0.5 rounded-full font-bold">
              Team 11
            </span>
          </h2>
          <p className="text-xs text-ink-3 mt-0.5 font-mono">
            Instructor: Kamila Ismayilova • ADA University SITE (Fall 2026)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSubTab('use-cases')}
            className={`px-3 py-2 rounded-xl text-xs font-mono transition ${
              subTab === 'use-cases'
                ? 'bg-accent/20 text-ink border border-accent/40 font-bold'
                : 'glass-card text-ink-3 hover:text-ink'
            }`}
          >
            Use Cases (5)
          </button>
          <button
            onClick={() => setSubTab('proposal')}
            className={`px-3 py-2 rounded-xl text-xs font-mono transition ${
              subTab === 'proposal'
                ? 'bg-accent/20 text-ink border border-accent/40 font-bold'
                : 'glass-card text-ink-3 hover:text-ink'
            }`}
          >
            Proposal &amp; FRs
          </button>
          <button
            onClick={handlePrint}
            className="px-3.5 py-2 bg-accent hover:bg-accent-strong text-white rounded-xl text-xs font-mono font-semibold shadow-glass transition flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" strokeWidth={2} />
            <span>Print</span>
          </button>
        </div>
      </div>

      {subTab === 'use-cases' ? (
        <div className="space-y-4">
          {USE_CASES.map(uc => (
            <div key={uc.id} className="glass-panel rounded-2xl p-6 space-y-4 border border-ink/[0.08]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-ink/[0.06]">
                <div className="flex items-center gap-2.5">
                  <span className="px-2.5 py-1 rounded-lg bg-accent/20 text-accent-text border border-accent/35 text-xs font-mono font-bold">
                    {uc.id}
                  </span>
                  <h3 className="font-serif text-lg font-medium text-ink">{uc.title}</h3>
                </div>
                <span className="text-[11px] font-mono text-ink-3 bg-ink/[0.04] px-2.5 py-1 rounded-lg border border-ink/[0.06]">
                  Demo: {uc.demoTab}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-ink/[0.02] border border-ink/[0.05]">
                  <span className="font-mono text-[10px] text-ink-3 block mb-1">Actor (User)</span>
                  <span className="text-ink font-medium">{uc.actor}</span>
                </div>
                <div className="p-3 rounded-xl bg-ink/[0.02] border border-ink/[0.05]">
                  <span className="font-mono text-[10px] text-ink-3 block mb-1">Goal</span>
                  <span className="text-ink-2">{uc.goal}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="font-mono text-[10px] text-accent-text font-bold block">Main Flow Steps</span>
                <ol className="list-decimal list-inside space-y-1 text-xs text-ink-2">
                  {uc.mainSteps.map((step, i) => (
                    <li key={i} className="leading-relaxed">{step}</li>
                  ))}
                </ol>
              </div>

              <div className="p-3 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger-text flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <b className="font-mono text-[10px] block mb-0.5">Error / Alternative Path</b>
                  <span className="text-ink/90">{uc.errorPath}</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-success/10 border border-success/30 text-xs text-success-text flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <b className="font-mono text-[10px] block mb-0.5">Result</b>
                  <span className="text-ink/90">{uc.result}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-8 sm:p-12 text-ink space-y-10 shadow-glass-lg border border-ink/[0.08] print:bg-white print:text-black print:border-none print:p-0">
          
          {/* Document Header */}
          <div className="border-b border-ink/[0.08] pb-8 text-center space-y-3 print:border-black">
            <div className="flex justify-center items-center gap-2 text-xs font-mono font-bold text-accent-text">
              <span>ADA UNIVERSITY</span>
              <span>•</span>
              <span>SCHOOL OF INFORMATION TECHNOLOGIES AND ENGINEERING</span>
            </div>
            <div className="text-xs text-ink-3 font-mono">
              CSCI 3509: Intro to Software Engineering | Fall 2026
            </div>

            <div style={{ margin: '28px 0 20px 0' }}>
              <div className="text-xs font-mono font-bold text-ink-3 mb-1">Project Proposal</div>
              <h1 className="text-3xl sm:text-4xl font-serif font-normal tracking-tight text-ink print:text-black">
                Macar: Restaurant Operations &amp; Analytics Platform
              </h1>
            </div>

            <div className="pt-2 flex flex-wrap justify-center gap-6 text-xs text-ink-2 font-mono print:text-black">
              <div><b>Project team:</b> Team 11</div>
              <div><b>Instructor:</b> Kamila Ismayilova</div>
              <div><b>Term:</b> Fall 2026</div>
            </div>
          </div>

          {/* Team Contributions Table */}
          <div className="space-y-3">
            <h3 className="text-xs font-mono font-bold text-accent-text flex items-center gap-2">
              <Users className="w-4 h-4" />
              <span>Team Members &amp; Responsibilities</span>
            </h3>
            <div className="overflow-x-auto glass-card rounded-2xl border border-ink/[0.07]">
              <table className="w-full text-left text-xs">
                <thead className="bg-ink/[0.02] text-ink-3 font-mono border-b border-ink/[0.06]">
                  <tr>
                    <th className="p-4 w-1/3">Team Member (Student ID)</th>
                    <th className="p-4">Contribution</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/[0.04] text-ink-2">
                  <tr>
                    <td className="p-4 font-serif font-medium text-sm text-ink">Basam Abdulhakeem Ismaeel (18973)</td>
                    <td className="p-4">Functional requirements matrix, Express + TypeScript menu-item CRUD routes, token auth, and ownership checks.</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-serif font-medium text-sm text-ink">Balint Vasa (27721)</td>
                    <td className="p-4">Business domain engines (recipe costing, WAC, P&amp;L), SQLite relational persistence, AI benchmark evaluation, and React integration.</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-serif font-medium text-sm text-ink">Bilal Hasanov (17533)</td>
                    <td className="p-4">Payload validation, duplicate/error handling, HTML greeting page, API test suites, and monitoring/Telegram alerting.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Tech Stack */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-ink/[0.06]">
              <span className="text-accent-text font-mono text-sm font-bold">2.</span>
              <h2 className="text-base font-serif font-medium text-ink">Full-Stack Technology Stack</h2>
            </div>

            <div className="overflow-x-auto glass-card rounded-2xl border border-ink/[0.07]">
              <table className="w-full text-left text-xs">
                <thead className="bg-ink/[0.02] text-ink-3 font-mono border-b border-ink/[0.06]">
                  <tr>
                    <th className="p-4 w-1/4">Layer</th>
                    <th className="p-4 w-1/3">Technology</th>
                    <th className="p-4">Rationale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/[0.04] text-ink-2">
                  <tr>
                    <td className="p-4 font-serif font-medium text-ink">Frontend (UI)</td>
                    <td className="p-4 font-mono text-accent-text font-semibold">React 19, TypeScript, Tailwind CSS, Recharts</td>
                    <td className="p-4">Modular interactive UI connected via REST API proxy to the Express backend.</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-serif font-medium text-ink">Backend API</td>
                    <td className="p-4 font-mono text-accent-text font-semibold">Node.js 24, Express 4, TypeScript</td>
                    <td className="p-4">Server-side validation, Bearer RBAC guards, structured JSON envelopes, and telemetry middleware.</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-serif font-medium text-ink">Database</td>
                    <td className="p-4 font-mono text-accent-text font-semibold">Embedded SQLite (node:sqlite)</td>
                    <td className="p-4">Relational schema with PK/FK/UNIQUE/CHECK constraints and ACID transactions for POS stock depletion.</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-serif font-medium text-ink">AI Service</td>
                    <td className="p-4 font-mono text-accent-text font-semibold">Server-Side Gemini (configured server model) + Rule Fallback</td>
                    <td className="p-4">API key stays strictly on backend; outputs pass rule checks or fall back deterministically.</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-serif font-medium text-ink">Monitoring &amp; Alerting</td>
                    <td className="p-4 font-mono text-accent-text font-semibold">System / Business / AI Metrics + Telegram Bot API</td>
                    <td className="p-4">Live threshold alerts sent via @MacarRestaurant_Bot with metric, measured value, threshold, and response steps.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 4 Rules (Macar unified) */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-ink/[0.06]">
              <span className="text-accent-text font-mono text-sm font-bold">4.</span>
              <h2 className="text-base font-serif font-medium text-ink">Monitoring &amp; Alerting Rules (Macar)</h2>
            </div>

            <div className="overflow-x-auto glass-card rounded-2xl border border-ink/[0.07]">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-ink/[0.02] text-ink-3 border-b border-ink/[0.06]">
                  <tr>
                    <th className="p-4">Category &amp; Metric</th>
                    <th className="p-4">Threshold</th>
                    <th className="p-4">Alert Payload Format</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/[0.04] text-ink-2">
                  <tr>
                    <td className="p-4 text-ink">[SYSTEM] API Response Latency</td>
                    <td className="p-4">&gt; 1,500 ms</td>
                    <td className="p-4 text-warn-text">[WARNING] Metric + Measured ms + Threshold + Steps</td>
                  </tr>
                  <tr>
                    <td className="p-4 text-ink">[SYSTEM] Server 5xx Error Rate</td>
                    <td className="p-4">&gt;= 5 errors in 5 min</td>
                    <td className="p-4 text-danger-text">[ALERT] Metric + Error Count + Threshold + Steps</td>
                  </tr>
                  <tr>
                    <td className="p-4 text-ink">[SYSTEM] Database Connectivity</td>
                    <td className="p-4">&gt;= 3 consecutive failures</td>
                    <td className="p-4 text-danger-text">[ALERT] Metric + Fail Count + Threshold + Steps</td>
                  </tr>
                  <tr>
                    <td className="p-4 text-ink">[BUSINESS] Critical Ingredient Stockout</td>
                    <td className="p-4">&gt;= 1 ingredient at 0 stock</td>
                    <td className="p-4 text-danger-text">[ALERT] Metric + Depleted Item + Threshold + Steps</td>
                  </tr>
                  <tr>
                    <td className="p-4 text-ink">[AI] AI Failures &amp; Latency</td>
                    <td className="p-4">&gt;= 3 failures or &gt; 8,000 ms</td>
                    <td className="p-4 text-warn-text">[WARNING] Metric + Fail/ms + Threshold + Steps</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

    </div>
  );
};
