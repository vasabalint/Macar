# Presentation and demo guide

The limit is 10 minutes, so we plan for 9. All three of us speak. We do not restart anything during the demo.

The order follows the rubric: problem, use cases, system, AI, monitoring, then the live demo.

## Before the presentation

1. Set up the project from the README. Run `npm test`, `npm run eval:ai` and `npm run build`. Expect 60 backend tests, 14 frontend tests and 12 AI scenarios.
2. Start the backend (port 3000) and the frontend (port 5173). Open the app and `/api/v1/greeting`.
3. Check `/api/v1/health`.
4. Put `GEMINI_API_KEY`, `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` in `.env`. Generate one AI digest and check that it says Gemini as the source. Send one test alert and check that the message really arrives in Telegram. A saved alert or a `mock_delivered` status does not prove that.
5. Keep the Telegram chat open on a phone or in a second window.
6. Open one browser window signed in as staff and one as a manager, so we do not waste time switching.
7. The first visit to http://localhost:5173 shows the burger landing page. It loads video and fonts from the internet, so open it once before the timed demo. If the connection is weak, add `?skipintro` to the address or sign in beforehand.
8. In the POS terminal you can type the quantity, so the 999 test does not need hundreds of clicks. Set up any test data before the clock starts.
9. Never restart the servers once the demo has started. Do not type a wrong password five times for one account. That pauses sign-in for 15 minutes. If it happens, restart the backend before you start.

## Who says what

| Time | Speaker | What we cover |
| --- | --- | --- |
| 0:00 to 0:45 | Basam | The problem: sales, recipes, stock and shifts are kept in separate places, so a restaurant is hard to run. Say what Macar does. No made-up loss figures. |
| 0:45 to 1:30 | Basam | The five use cases. For each one, say who uses it, the goal, one error path, and which screen shows it. |
| 1:30 to 3:00 | Balint | The system: React, Express and SQLite, the 12 tables, recipe costing, and how a sale is saved in one transaction. Show the architecture diagram. |
| 3:00 to 4:00 | Balint | The AI: the task, why we check the output, the key staying on the server, and the fallback. Say that the 12 of 12 result comes from fixed test scenarios and is not live accuracy. |
| 4:00 to 5:00 | Bilal | The five monitored metrics. For each, say the limit and the reason, and show the response steps. |
| 5:00 to 6:30 | Basam | Live POS demo. As staff, sell two pilaf portions and show the stock going down. Try 999 and show that the sale is refused and nothing changes. Show something staff cannot do. |
| 6:30 to 7:30 | Balint | Live manager demo. Show the cost warning on a dish, record a delivery, show a shift overlap warning, and generate an AI digest for "all recorded sales". |
| 7:30 to 8:45 | Bilal | Trigger an alert from the Monitoring page. Show the saved alert with its metric, value and threshold, then show the message that arrived in Telegram. Click **Reset to healthy**. If an alert says `mock_delivered`, say it is a simulation. |
| 8:45 to 9:00 | Bilal | Sum up what we checked and what is still limited. Ask for questions. |

## Statements we can make safely

- SQLite is the real database, and the instructor allows it. Nothing is stored in JSON files.
- A dish that is marked unavailable cannot be sold. A dish that has been sold before cannot be deleted. Mark it unavailable instead.
- The server rejects dates that do not exist and overlap settings that are not true or false.
- The AI summary rules check the format and the key figures. They do not prove that every sentence is true. Savings are suggestions.
- 8 seconds is the limit for a slow AI alert. The request itself times out after 15 seconds.
- The AI percentages come from the fixed test scenarios. They are not accuracy in real use.
- The demo passwords are only for the course. Passwords are stored as salted hashes. Each sign-in gets a random token that lasts 8 hours. Five wrong passwords for one account pause sign-in for 15 minutes, and a server restart clears that. Hardening for a larger deployment is future work.

## Still to do before we present

- Check that a live Gemini answer shows on the screen.
- Check that a Telegram alert really arrives.
- Practice the whole thing once, all three of us, in under 10 minutes and without restarting.
- Check each claim on the slides against what the demo shows.
- Submit the one-page AI-use disclosure.
