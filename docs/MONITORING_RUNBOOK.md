# Monitoring and alerts

The backend watches five things while the app runs. When one passes its limit, it saves an alert in the database (the `alerts` table) and sends a message to Telegram. The code is in `backend/src/services/monitoringService.ts` and `telegramService.ts`.

## The five metrics

| Type | Metric | Alert when | Why this limit |
| --- | --- | --- | --- |
| System | API response time | Average is over 1,500 ms | Slower than this and POS checkouts stall in the middle of service. |
| System | Server errors | 5 or more server (5xx) errors in 5 minutes | A burst of errors means the backend is failing and live sales are affected. |
| System | Database failures | 3 failed database calls in a row | After three, sales and stock changes cannot be saved safely. |
| Business | Critical stockout | 1 or more ingredients at 0 stock | A dish with no ingredient has to come off the menu, and that loses sales. |
| AI | AI failures and speed | 3 failures in a row, or a response over 8,000 ms | Gemini is down, out of quota or slow, and the AI copilot is on its fallback. |

The limits can be changed with the `MONITOR_...` settings in `.env`. The defaults are in `.env.example`.

## What an alert says

Every alert is shown in the app under **Monitoring and alerts** and sent to Telegram. It has:

- the category and severity, for example BUSINESS and ALERT
- the metric name
- the current value
- the threshold
- why: the reason for the threshold
- response steps, numbered
- the time

Example of the Telegram message:

```text
Macar Operations Alert [BUSINESS]

Severity: ALERT
Metric: Critical Ingredient Stockouts
Current Value: 1 ingredient at 0.00 kg (Prime Ribeye Beef)
Threshold: 1 ingredient at 0 stock
Why: A dish with no ingredient has to come off the menu, and that loses sales.

Response Steps:
1. Open Inventory to find the ingredient.
2. Call the supplier.
3. Record the delivery.
```

In the app, each alert also shows whether Telegram delivery worked. `sent` means Telegram accepted it. `mock_delivered` means no bot is set up, so it was only recorded in the app.

## What to do when an alert fires

**System: API response time over 1,500 ms**
1. Open `GET /api/v1/health` and look at the slow requests in the backend console.
2. Check for slow database queries or a locked database file.
3. Restart the backend if needed, and check that the average time falls below 500 ms.

**System: 5 server errors in 5 minutes**
1. Read the backend error log to find which route is failing and what was sent to it.
2. Check the permissions on `backend/data/macar.sqlite` and the free disk space.
3. Fix the route or roll back the last change, then run `npm test` in `backend/`.

**System: 3 database failures in a row**
1. Open `GET /api/v1/health` to see whether the database can be read and written.
2. Check that `SQLITE_DB_PATH` is correct and that no other program has the file locked.
3. Restore from a backup or the seed data if needed, then check that a test sale saves.

**Business: an ingredient at 0 stock**
1. Open **Inventory** to see which ingredient ran out and who supplies it.
2. Call the supplier. Their phone number and lead time are in the supplier list.
3. Record the delivery with **Record Delivery**, or mark the dishes that use it as unavailable until it arrives.

**AI: 3 failures in a row, or a slow response**
1. Open `GET /api/v1/ai/status` to confirm the fallback is covering for Gemini.
2. Check that the Gemini key is valid and still has quota in Google AI Studio.
3. If the key has expired, put a new one in `.env`, restart the backend, then click **Reset to healthy** on the **Monitoring and alerts** page.

## Trying it yourself

On **Monitoring and alerts**, the test buttons simulate each problem. Use **Send Live Test Alert** to send a real message to Telegram. **Reset to healthy** clears the simulated problems. Simulated incidents are labeled as simulations in the alert history.
