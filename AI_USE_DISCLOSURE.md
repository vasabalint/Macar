# AI-Use Disclosure — Team 11 (Macar)

**Course:** CSCI 3509: Introduction to Software Engineering (Fall 2026)  
**Institution:** ADA University, School of Information Technologies and Engineering (SITE)  
**Team Members:** Bilal Hasanov (`17533`), Basam Abdulhakeem Ismaeel (`18973`), Balint Vasa (`27721`)

---

## 1. AI Tools Used

| Tool | Role | Scope of Use |
| :--- | :--- | :--- |
| **Antigravity** | Development Assistant (Agentic Coding & Refactoring) | Helped structure full-stack integration between the Express TypeScript backend, embedded SQLite schema, React API store, and automated integration tests. |
| **Claude** | Development Assistant (Architecture & Code Review) | Assisted in reviewing TypeScript domain formulas, UI layout consistency, and edge-case validation rules. |
| **Google Gemini** | Development Assistant & **In-Product AI Runtime (`gemini-2.5-flash`)** | Used during development for documentation drafting/boilerplate checks, and integrated server-side in `backend/src/services/aiService.ts` for operational digests (`FR-10`) and margin recommendations (`FR-11`). |

---

## 2. Where AI Was Used in the Project
1. **In-Product AI Feature (`backend/src/services/aiService.ts`, `frontend/src/components/AICopilotView.tsx`):**
   - Calls Google Gemini `2.5 Flash` exclusively from the backend (keeping `GEMINI_API_KEY` off the frontend) to summarize sales/inventory trends and suggest cost-reduction actions.
2. **Backend & SQLite Integration (`backend/src/`):**
   - Assisted with migrating our existing `macar-repo` Express routes into SQLite-backed endpoints (`node:sqlite`), transactional POS stock depletion, and monitoring telemetry.
3. **Frontend Styling & Store Wiring (`frontend/src/`):**
   - Assisted with Tailwind glassmorphism components, Recharts configuration, and replacing client-only `localStorage` calls with authenticated REST `fetch` requests.
4. **Tests & Documentation (`backend/tests/`, `docs/`):**
   - Assisted in expanding automated HTTP/SQLite test coverage and formatting project documentation.

---

## 3. How All AI Outputs Were Checked & Verified
Team 11 did not accept AI-generated code or runtime LLM responses blindly. Every output was verified using four concrete mechanisms:

1. **Automated Unit & Full-Stack Test Suites:**
   - Executed `backend` tests (`npm test`: **37 passing** tests covering Bearer auth, strict validation, duplicate handling, 405 `Allow` headers, RBAC `403`, atomic POS stock depletion/rollback, AI fallback, and monitoring alerts).
   - Executed `frontend` domain tests (`npm test`: **14 passing** tests covering recipe food-cost formulas, Weighted Average Cost, P&L math, and shift overlap detection).
2. **Strict TypeScript Compilation & Production Builds:**
   - Verified zero compiler errors via `tsc` (`backend`) and `tsc && vite build` (`frontend`), and audited the compiled `frontend/dist` bundle to verify zero secrets or API keys exist on the client.
3. **Runtime AI Output Rule Validation & Benchmark (`npm run eval:ai`):**
   - Runtime Gemini responses are checked programmatically by `validateAISummaryOutput()` and `validateAIRecommendationsOutput()` (enforcing length, plain-prose/JSON structure, valid enums, and quantified AZN savings) and benchmarked across **12 scenarios (100% rule-rejection accuracy and 100% safe fallback)**.
4. **Manual Team Review & End-to-End Verification:**
   - All three team members reviewed business formulas, SQLite foreign-key/check constraints, and live API responses (`curl` / Postman / browser walkthrough) against the course grading rubric.
