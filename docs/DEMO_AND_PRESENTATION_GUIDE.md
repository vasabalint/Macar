# Macar: nine-minute presentation and demo

Target nine minutes, leaving one minute before the rubric's ten-minute cutoff. Everyone speaks. No restarts during the demonstration.

## Before the presentation

1. Follow README setup on the final-project branch. Run npm test, npm run eval:ai, and npm run build. Current checks: 60 backend tests, 14 frontend domain tests, 12 fixture scenarios.
2. Start backend on 3000 and frontend on 5173. Open the application and /api/v1/greeting.
3. Check /api/v1/health. Sign in with email and password. Choosing a header account requires that account's password.
4. Configure server .env with GEMINI_API_KEY and the Telegram bot token/chat ID. Run a provider request beforehand and confirm source=gemini. Test an alert yourself and confirm its message actually arrives. A configured key, an audit row, or mock_delivered alone does not prove receipt.
5. Prepare the Telegram conversation on a phone or another visible window. Have the seeded manager/staff demo credentials from README ready. Use a separate staff browser session if switching would waste time.
6. Keep the dataset ready. POS quantities are editable, so an insufficient-stock order does not require hundreds of clicks. Set up any test data before the timed demonstration.
7. The first visit to http://localhost:5173 shows the burger landing page, which loads video and fonts from the internet. Open it once before the timed demo. If the connection is weak, add ?skipintro to the address or sign in beforehand. Never restart the servers once the demo has started.

## Timed delivery

| Time | Speaker | Content |
| --- | --- | --- |
| 0:00-0:45 | Basam | Problem: separate sales, recipe, stock, and scheduling records make restaurant operations hard to coordinate. Explain Macar without unsupported percentage-loss claims. |
| 0:45-1:30 | Basam | Show the five use cases. Identify actors, goals, one alternative path, and the matching application screen. |
| 1:30-3:00 | Balint | Explain React, Express, SQLite, the 11-table schema, recipe costing, and atomic sale writes. Show the architecture and database diagrams when the deck is ready. |
| 3:00-4:00 | Balint | Explain the AI task, server-only key, rules, and fallback. The default model is gemini-flash-lite-latest. Report 12/12 fixture scenarios, not general model accuracy. The two injected recovery cases pass; a third case verifies valid output acceptance. |
| 4:00-5:00 | Bilal | Explain five monitoring cards across system, business, and AI. Show threshold, reason, and response steps. Clarify that the latency card uses recent request measurements and the database counter checks the health route. |
| 5:00-6:30 | Basam | Live POS demo: staff records two pilaf portions; show ingredient deductions and updated inventory. Set quantity to 999 and show insufficient-stock rejection without a partial sale. Show a staff restriction. |
| 6:30-7:30 | Balint | Live manager demo: recipe cost flag, delivery/WAC, shift conflict. Generate an AI digest. Use All Recorded Sales for the seeded dataset; date windows use UTC and current stock warnings remain current. |
| 7:30-8:45 | Bilal | Trigger a labeled incident simulation. Show the audit record's metric/value/threshold and the actual received Telegram notification. Select Reset to healthy. An audit row marked mock_delivered must be described as a simulation and leaves the live receipt requirement incomplete. |
| 8:45-9:00 | Bilal | State verified checks and the remaining prototype limits. Finish and invite questions. |

## Accurate statements

- SQLite is the real persistent database. It is allowed by the instructor. There is no JSON-file database.
- Unavailable dishes cannot be sold. Dishes with historical sales cannot be deleted; managers can mark them unavailable instead.
- Invalid calendar dates and nonboolean overlap overrides are rejected by the server.
- Summary rules check format and key financial figures. They do not prove every sentence is factual. Savings are suggestions.
- Eight seconds is the slow-AI alert threshold. The provider request timeout is fifteen seconds.
- The UI benchmark percentages describe documented fixture results. They are not live production accuracy measurements.
- Demo accounts and passwords are seeded for the course. Passwords are stored as salted hashes and every sign-in gets a random session token that expires after 8 hours. Five wrong passwords for one account pause sign-in for 15 minutes (in-memory, so a server restart clears it). Larger-scale deployment hardening is future work.

## Final evidence still required

A live Gemini success, an actually received notification, a timed all-member rehearsal without restarts, a final claim-by-claim slide review, and submission of the one-page disclosure. These cannot be established by a script or a test count alone.
