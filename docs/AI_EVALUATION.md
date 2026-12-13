# Macar — AI Feature Design, Validation & Measured Evaluation (Criterion 3)

## 1. Defined Task Inside a Use Case
Inside **UC-05 (Generate Rule-Validated AI Operational Digest & Margin Recommendations)** and functional requirements **FR-10** & **FR-11**, the AI Copilot transforms raw restaurant data (POS sales totals, food-cost percentages, >35% margin alerts, and low-stock ingredients) stored in SQLite into:
1. A **3–4 sentence plain-language operational digest** for busy restaurant managers (`POST /api/v1/ai/summary`).
2. **Structured, quantified cost-reduction and stockout-mitigation cards** (`POST /api/v1/ai/recommendations`).

## 2. Why We Chose This Approach
Purely unconstrained LLM calls risk hallucinated currency figures, broken JSON, or silent failures when API quotas/keys are unavailable during service. Conversely, static hardcoded text ignores live database state. Team 11 therefore implemented a **Hybrid Grounded AI + Rule-Validated Fallback Architecture**:
- **Server-Side Security:** `GEMINI_API_KEY` lives exclusively in server `.env` (`process.env.GEMINI_API_KEY`) and is **never** sent to or stored in the React frontend.
- **SQLite Grounding:** Prompts are constructed on the backend directly from live SQLite tables (`sales`, `menu_items`, `recipe_ingredients`, `ingredients`).
- **Rule Validation Gate:** Every LLM response must pass deterministic format and domain rules before reaching the UI.
- **Deterministic Heuristic Fallback:** When `GEMINI_API_KEY` is absent, upstream Gemini fails/times out (>8,000 ms), or LLM output violates validation rules, the backend safely generates data-driven recommendations directly from the live SQLite rows and records the fallback event in AI monitoring telemetry.

## 3. Output Validation Rules (`backend/src/services/aiService.ts`)
- **Summary Rules (`validateAISummaryOutput`):**
  1. Must be a plain string between `60` and `1,400` characters.
  2. Must not contain markdown code fences (```` ``` ````) or raw JSON prefixes (`{`, `[`).
  3. Must reference operational/currency terminology (`AZN`, `%`, `margin`, `stock`, `sales`, or `revenue`).
  4. Must contain at least `2` complete sentences.
- **Recommendations Rules (`validateAIRecommendationsOutput`):**
  1. Must parse cleanly as a JSON array containing `2` to `5` objects.
  2. Every object must have `type` in `['COST_REDUCTION', 'INVENTORY_SHORTAGE', 'MENU_ENGINEERING']`.
  3. Every object must have `priority` in `['HIGH', 'MEDIUM', 'LOW']`.
  4. `title` must be `5–140` chars; `detail` must be `20–700` chars.
  5. `estimatedSavings` must contain quantified numeric, currency (`AZN`), or `%` impact.

## 4. Measured Test-Set Evaluation (`npm run eval:ai`)
Executed via `backend/src/scripts/evaluateAi.ts` across **12 test scenarios** spanning operational grounding, adversarial rule rejection, and fault-tolerance fallback:

| Metric | Measured Result | Scope |
| :--- | :---: | :--- |
| **Overall Benchmark Pass Rate** | **12 / 12 (100%)** | `TC-01` through `TC-12` |
| **Operational Issue Detection Accuracy** | **4 / 4 (100%)** | Accurately identifies low-stock items, >35% high-cost dishes, 0-sales safety, and healthy baselines |
| **Malformed / Rule-Violating Output Rejection** | **5 / 5 (100%)** | Catches code fences, ungrounded prose, broken JSON, invalid enums, and unquantified savings |
| **Safe Fallback Recovery Rate** | **3 / 3 (100%)** | Zero unhandled crashes on rule failure, simulated HTTP 503 outage, and valid LLM acceptance |
| **Mean Pipeline Latency (Heuristic / Validation)** | **0.6 ms** | Measured via `performance.now()` across all 12 cases |
| **P95 Pipeline Latency** | **1 ms** | Measured across all 12 cases |

To reproduce these numbers at any time from the repository root:
```bash
npm run eval:ai
```
