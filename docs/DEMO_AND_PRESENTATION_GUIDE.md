# Macar — 10-Minute Presentation & Live Demo Script (Criterion 5)

**Constraints Checked:**
- **Time Limit:** Strictly **<= 10 minutes** total (`9:00` target with `1:00` buffer).
- **Everyone Speaks:** Equal speaking time across all 3 Team 11 members (**Balint Vasa**, **Basam Abdulhakeem Ismaeel**, **Bilal Hasanov**).
- **Flow:** `Problem → Use Cases → System (FE + BE + DB) → AI → Monitoring → Live Demo (Zero Restarts)`.

---

## Pre-Demo Checklist (30 Seconds Before Starting)
1. Start backend + frontend once via `start_macar.bat` (or `npm run dev:backend` + `npm run dev:frontend`).
2. Keep 3 browser tabs open:
   - Tab 1: `http://localhost:5173` (Macar Web App — starting on **Overview & KPIs**)
   - Tab 2: `http://localhost:3000/api/v1/greeting` (REST API Greeting & Contract Examples)
   - Tab 3: Telegram Desktop / Phone open to `@MacarRestaurant_Bot`
3. Verify `API Active` / `SQLite + API Active` green pill in the top header.

---

## Timed Runbook

### Part 1 — Problem, Use Cases & Live Operations Demo (`0:00 – 3:15` | Speaker: **Basam Abdulhakeem Ismaeel — 18973**)
- **0:00 – 1:00 (Problem & Architecture):** Explain how Baku independent restaurants lose 5–12% margin due to disconnected Excel sheets, manual shift WhatsApp chats, and unlinked POS stock. Introduce **Macar** (React + Express TypeScript + SQLite).
- **1:00 – 1:45 (Use Cases):** Open **Use Cases & Docs** tab inside Macar and highlight **UC-01 through UC-05** (actors, steps, error paths, results).
- **1:45 – 3:15 (Live Demo — UC-01, UC-02, UC-04):**
  1. Switch user persona in Header (`Staff: Leyla`) → try clicking **Operating P&L** or creating a dish → show server-enforced RBAC (`403 FORBIDDEN` / `LOCKED`).
  2. In **POS Terminal**, order `2x Royal Shah Pilaf` → click **Execute Sale & Deduct Stock** → show atomic SQLite deduction receipt.
  3. Show **UC-01 Error Path**: attempt `999x` order → show `409 INSUFFICIENT_STOCK` atomic rollback.
  4. Switch back to `Admin: Bálint`, open **Staff Shifts**, and trigger a live overlap check warning (`UC-04`).

### Part 2 — Backend, SQLite Database, REST API & AI Feature (`3:15 – 6:30` | Speaker: **Balint Vasa — 27721**)
- **3:15 – 4:15 (System & Database):** Explain the SQLite schema (`11` tables with `PK`, `FK`, `UNIQUE`, `CHECK` constraints) and show Tab 2 (`http://localhost:3000/api/v1/greeting`) demonstrating the integrated Assignment 2 REST API (`/api/v1/menu-items` CRUD, strict validation, `409` duplicate checks).
- **4:15 – 5:15 (Live Demo — UC-03 & UC-02):** In **Menu & Recipes**, expand `Royal Shah Pilaf` (`>35% Cost` flag); in **Inventory & Stock**, record a supplier delivery (`UC-03`) to replenish `Prime Ribeye Beef` and show Weighted Average Cost updating.
- **5:15 – 6:30 (AI Feature — UC-05 & Criterion 3):**
  1. Open **AI Operational Copilot** → show **Server Key Secured (Off-Frontend)** badge.
  2. Click **Generate Digest** (`FR-10`) and **Formulate Recommendations** (`FR-11`) → highlight output rule-validation pass badge and latency (`ms`).
  3. Explain why we chose grounded Gemini 2.5 Flash + deterministic heuristic fallback, and state the measured benchmark (`12/12 = 100%` pass rate, `5/5` malformed outputs rejected, `0.6 ms` heuristic mean latency).

### Part 3 — Monitoring, Live Telegram Alert & Wrap-Up (`6:30 – 9:00` | Speaker: **Bilal Hasanov — 17533**)
- **6:30 – 7:30 (Monitoring Architecture):** Open **Monitoring & Alerts** → walk through the **5 metrics** across **System** (Latency, 5xx, DB), **Business** (Critical Stockouts / Orders), and **AI** (Failure Streak & Latency), pointing out each threshold's 1-sentence reason and written Incident Response Playbook.
- **7:30 – 8:30 (Live Alert Demo):**
  1. Click **`4. [BUSINESS] Critical Stockout`** simulation button (and/or **Send Live Test Alert**).
  2. Show the SQLite Alert Audit Log entry containing **Metric**, **Current Value**, and **Threshold**.
  3. Show the live push notification received on `@MacarRestaurant_Bot` in Telegram.
  4. Click **Restore Nominal Telemetry**.
- **8:30 – 9:00 (Closing):** Summarize test suite verification (`37` backend API/SQLite tests + `14` domain unit tests + `12` AI evaluation scenarios) and invite questions.
