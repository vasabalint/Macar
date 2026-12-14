# Macar: Formal Use Cases (Criterion 1)

Every use case below is implemented end-to-end across the React frontend, Express TypeScript backend, and SQLite database, and is demonstrated live in the platform UI.

---

## UC-01: Process POS Order & Atomically Deplete Recipe Stock
- **Actor:** Floor Staff (`Leyla Aliyeva`, `Elvin Mammadov`) or Manager/Admin
- **Goal:** Record a customer dining order and atomically deduct every component recipe ingredient from inventory.
- **Preconditions:** User is authenticated; menu items have linked recipe ingredients in SQLite.
- **Main Steps:**
  1. Actor opens **POS terminal** and adds one or more dishes (e.g., `2x Royal Shah Pilaf with Chestnuts`) to the order basket.
  2. UI previews total revenue (`56.00 AZN`), estimated ingredient cost, and gross margin.
  3. Actor clicks **Confirm sale** (`POST /api/v1/sales`).
  4. Backend starts an atomic SQLite `BEGIN IMMEDIATE` transaction, aggregates required recipe quantities, validates `currentStock >= required`, updates `ingredients`, inserts into `sales` and `sale_items`, and commits.
  5. Backend checks whether any ingredient dropped to `0` (Business stockout metric) and returns the exact per-ingredient deduction receipt.
- **Error / Alternative Path:**
  - *Insufficient Stock:* If the order requests more units than raw inventory can fulfill (e.g., `999x Royal Shah Pilaf`), the backend rejects the transaction with `409 INSUFFICIENT_STOCK`, rejects the order before writing, so zero partial deductions occur, and surfaces a toast alert in the POS terminal.
  - *Empty Order / Bad Input:* Returns `400 VALIDATION_ERROR`.
- **Result:** Sale revenue is persisted in SQLite, raw ingredient stock is accurately depleted, and the low-stock count beside **Inventory** in the sidebar updates.
- **Where to Find in Demo:** Sidebar → **POS terminal** → add dishes → **Confirm sale** → open **Inventory** to see the new stock levels.

---

## UC-02: Create & Manage Menu Items with Portion Food Costing
- **Actor:** General Manager or Administrator (`Bálint Vasa`, `Basam Ismaeel`, `Bilal Hasanov`)
- **Goal:** Create or update menu dishes with multi-ingredient recipes and evaluate food-cost percentage against the 35% threshold.
- **Preconditions:** Authenticated user holds `manager` or `admin` role.
- **Main Steps:**
  1. Actor opens **Menu and recipes** and clicks **Add dish** (or **Edit** on an existing dish).
  2. Actor enters dish name, category, selling price (AZN), description, and recipe ingredient quantities.
  3. UI previews live food cost and gross margin; actor submits (`POST /api/v1/menu-items` or `PUT /api/v1/menu-items/:id`).
  4. Backend validates payload types, checks normalized duplicate dish names, persists `menu_items` and `recipe_ingredients` in SQLite, and returns calculated food cost and margin metrics.
- **Error / Alternative Path:**
  - *Role Violation (`FR-01`):* If a `staff` user attempts `POST`, `PUT`, or `DELETE` on `/api/v1/menu-items`, the server enforces RBAC and returns `403 FORBIDDEN`.
  - *Duplicate Dish Name:* Returns `409 CONFLICT` (case- and whitespace-insensitive).
  - *Invalid Price or Unknown Fields:* Returns `400 VALIDATION_ERROR` with field-level `details[]`.
- **Result:** Dish is persisted in SQLite, immediately selectable in the **POS terminal**, and flagged with an **Over 35%** badge if food cost exceeds 35%.
- **Where to Find in Demo:** Sidebar → **Menu and recipes** → open a dish to see its recipe cost, or click **Add dish**.

---

## UC-03: Record Supplier Delivery & Recalculate Weighted Average Cost
- **Actor:** General Manager or Receiving Staff
- **Goal:** Log an incoming supplier invoice so raw inventory increases and ingredient unit cost updates via Moving Weighted Average Cost (WAC).
- **Preconditions:** Supplier and target ingredient exist in SQLite (`suppliers` / `ingredients`).
- **Main Steps:**
  1. Actor opens **Inventory** and clicks **Record Delivery**.
  2. Actor selects supplier, ingredient (e.g., `Prime Ribeye Beef`), delivered quantity, optional unit cost, and invoice number.
  3. Actor clicks **Save delivery** (`POST /api/v1/deliveries`).
  4. Backend executes a SQLite transaction calculating `newUnitCost = ((existingQty * existingCost) + (incomingQty * incomingCost)) / (existingQty + incomingQty)`, updates ingredient quantity and unit cost, and inserts the delivery invoice record.
- **Error / Alternative Path:**
  - *Invalid Quantity (`<= 0`):* Server returns `400 VALIDATION_ERROR`; stock remains unchanged.
  - *Missing Supplier or Ingredient:* Server returns `404 NOT_FOUND`.
- **Result:** Ingredient stock is replenished, low-stock warnings clear when quantity exceeds safety threshold, and linked menu recipe costs update automatically.
- **Where to Find in Demo:** Sidebar → **Inventory** → **Record Delivery** → **Deliveries** tab.

---

## UC-04: Schedule Staff Shifts with Automated Overlap Conflict Detection
- **Actor:** General Manager or Administrator
- **Goal:** Assign work shifts to restaurant staff while preventing accidental double-booking on overlapping hours.
- **Preconditions:** Target employee exists in `users`; actor holds `manager` or `admin` role.
- **Main Steps:**
  1. Actor opens **Staff shifts** and clicks **Assign shift**.
  2. Actor picks employee, station role, date (`YYYY-MM-DD`), start time, and end time.
  3. Domain engine (`detectShiftOverlap`) evaluates `(newStart < existEnd) && (newEnd > existStart)` for the same employee and date.
  4. Actor submits (`POST /api/v1/shifts`); backend validates hours, verifies no overlap, and inserts the shift into SQLite.
- **Error / Alternative Path:**
  - *Overlapping Shift:* UI displays an immediate conflict warning banner, and the server rejects unconfirmed overlaps with `409 SHIFT_CONFLICT` unless `allowOverlap: true` is explicitly confirmed (which saves the shift marked with `hasOverlapWarning: true`).
  - *Unauthorized Role:* `staff` user attempting to add/delete shifts receives `403 FORBIDDEN`.
- **Result:** Shift appears on the grouped daily schedule board with clear collision status.
- **Where to Find in Demo:** Sidebar → **Staff shifts** → **Assign shift**.

---

## UC-05: Generate Rule-Validated AI Operational Digest & Margin Recommendations
- **Actor:** General Manager or Administrator
- **Goal:** Produce plain-language sales/inventory summaries and quantified cost-reduction actions without exposing API keys to the browser.
- **Preconditions:** Authenticated user holds `manager` or `admin` role. A `GEMINI_API_KEY` in the server `.env` is needed to show live Gemini output.
- **Main Steps:**
  1. Actor opens **AI copilot**, selects a reporting period, and clicks **Generate digest** (`POST /api/v1/ai/summary`) or **Get suggestions** (`POST /api/v1/ai/recommendations`).
  2. Backend queries live SQLite sales, recipe margins, and low-stock items, and calls Google Gemini (configured server model) using the server-only `GEMINI_API_KEY`.
  3. Backend validates AI output against format, length, enum, and AZN-quantification rules (`validateAISummaryOutput`, `validateAIRecommendationsOutput`).
  4. UI displays the verified prose summary or recommendation cards alongside engine source, rule-check status, and response latency (`ms`).
- **Error / Alternative Path:**
  - *Missing Key, Upstream Error, or Rule Check Failure:* If `GEMINI_API_KEY` is unconfigured, Gemini times out/returns 5xx, or the LLM emits markdown code blocks / invalid JSON / missing AZN metrics, the backend logs the reason, updates AI monitoring telemetry, and safely returns deterministic SQLite-grounded heuristics.
- **Result:** Managers receive rule-checked summaries and suggestions with the engine source and latency shown. Cloud response times vary.
- **Where to Find in Demo:** Sidebar → **AI copilot** → **Generate digest** and **Get suggestions**. The source (Gemini Flash or built-in fallback) is shown under each result.
