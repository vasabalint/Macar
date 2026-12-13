# Macar — Monitoring, Alerting & Incident Response Runbook (Criterion 4)

## 1. Monitored Metrics Across All 3 Categories

Macar's backend telemetry (`backend/src/services/monitoringService.ts`) continuously tracks **5 metrics** spanning **System**, **Business**, and **AI** categories:

| Category | Metric ID | Metric Name | Threshold | One-Sentence Threshold Reason |
| :--- | :--- | :--- | :--- | :--- |
| **SYSTEM** | `api_response_time_ms` | API Response Latency | `> 1500 ms` | API responses slower than 1,500 ms stall table-side POS checkouts and kitchen ticket printing during peak dining service. |
| **SYSTEM** | `http_5xx_errors_5m` | Server 5xx Error Rate (5m) | `>= 5 errors in 5 min` | Five or more HTTP 5xx errors within five minutes indicate an active backend crash disrupting live restaurant transactions. |
| **SYSTEM** | `db_consecutive_failures` | Database Connectivity Failures | `>= 3 consecutive failures` | Three consecutive SQLite query failures mean POS sales and atomic recipe stock deductions cannot persist safely. |
| **BUSINESS** | `critical_stockout_count` | Critical Ingredient Stockouts | `>= 1 ingredient at 0 stock` | Depleting an active recipe ingredient to zero immediately forces signature dishes off the menu and causes lost dining revenue. |
| **AI** | `ai_consecutive_failures` | AI Failures & Latency | `>= 3 failures or > 8000 ms` | Repeated Gemini failures or >8 s latency force the AI Copilot onto heuristic fallback and indicate quota exhaustion or upstream outage. |

---

## 2. Alert Message Format
Every fired alert is logged to SQLite (`alerts` table) and dispatched via `@MacarRestaurant_Bot` (`backend/src/services/telegramService.ts`) containing:
- **Severity & Category:** e.g. `[ALERT] [BUSINESS]`
- **Metric:** Exact metric name
- **Current Value:** Measured value with units
- **Threshold:** Configured threshold rule
- **Why:** One-sentence operational justification
- **Response Steps:** Numbered remediation checklist

Example payload:
```text
[ALERT] [BUSINESS] Metric: Critical Ingredient Stockouts | Value: 1 ingredient at 0.00 kg (Prime Ribeye Beef) | Threshold: >= 1 ingredient at 0 stock | Reason: Depleting an active recipe ingredient to zero immediately forces signature dishes off the menu and causes lost dining revenue.
```

---

## 3. Written Incident Response Procedures

### A. `[SYSTEM]` API Response Latency (`> 1500 ms`)
1. Inspect `GET /api/v1/health` and recent slow request logs on the backend console.
2. Check SQLite WAL lock contention or heavy aggregation queries.
3. Restart the API worker if needed and confirm average latency drops below `500 ms`.

### B. `[SYSTEM]` Server 5xx Error Rate (`>= 5 errors / 5 min`)
1. Inspect backend error logs to isolate the failing endpoint and request payload.
2. Verify SQLite file permissions (`backend/data/macar.sqlite`) and available disk space.
3. Patch or roll back the failing route handler and run `npm test` in `backend/`.

### C. `[SYSTEM]` Database Connectivity (`>= 3 consecutive failures`)
1. Probe `GET /api/v1/health` to verify SQLite read/write readiness.
2. Check `SQLITE_DB_PATH` permissions and confirm no external tool holds an exclusive lock.
3. Recover from WAL journal or seed backup and verify a test write transaction succeeds.

### D. `[BUSINESS]` Critical Ingredient Stockouts (`>= 1 ingredient at 0`)
1. Open **Inventory & Stock** in Macar to identify the depleted ingredient and its assigned supplier.
2. Contact the primary vendor using the **Suppliers Directory** phone number and lead-time record.
3. Record an emergency delivery intake (**Record Delivery**) or temporarily mark affected menu dishes unavailable.

### E. `[AI]` AI Failures & Latency (`>= 3 failures or > 8000 ms`)
1. Check `GET /api/v1/ai/status` to confirm the deterministic heuristic fallback is actively protecting manager workflows.
2. Verify `GEMINI_API_KEY` validity and quota limits in Google AI Studio.
3. Rotate the server `.env` key if expired, then click **Restore Nominal Telemetry** in **Monitoring & Alerts**.
