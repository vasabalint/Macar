# AI-use disclosure: Macar, Team 11

CSCI 3509, Fall 2026. Bilal Hasanov (17533), Basam Abdulhakeem Ismaeel (18973), Balint Vasa (27721).

## Tools and where they were used

| Tool | Use |
| --- | --- |
| Antigravity | Full-stack integration, SQLite setup, React and API wiring, and integration-test assistance. |
| Claude (chat and Claude Code) | Architecture review, domain formulas, and validation review. Later work in Claude Code: the light and dark interface redesign, plain-language interface copy, the landing-page scroll animation, password hashing and expiring session tokens, Telegram bot setup, updates to the documentation, and the tests for these changes. |
| ChatGPT / Codex | Repository inspection, rubric review, study notes, presentation preparation, migration into the original repository, and focused fixes for login, data integrity, validation, reporting, monitoring, and tests. |
| Google Gemini | Documentation and boilerplate assistance. The application also calls Gemini from the server to write sales summaries and cost suggestions (default model gemini-flash-lite-latest). |
| AI video generator | The burger video clips on the landing page were pre-rendered with an AI tool and are used as supplied. |

## How outputs were checked

Every change was reviewed by a team member before it was committed. TypeScript compilation and production builds check the frontend and backend contracts. The suite contains 60 backend tests, 14 frontend domain tests and a separate 12-scenario AI evaluation. They cover authentication, role restrictions, hashed passwords, session expiry, the sign-in rate limit, validation, stock deductions, shift conflicts, database constraints, monitoring counts, and AI validation and fallback. We also ran the application in a browser, signed in with each role, and sent a live Telegram alert to confirm receipt.

At runtime, Gemini output must pass format checks, recommendation type and length rules, numeric savings requirements, and key summary-figure checks. If a check fails or Gemini is unavailable, a rule-based summary is returned. These checks do not prove that every generated sentence or savings estimate is correct, so managers must review recommendations.

## Limits and responsibility

The AI evaluation uses fixed test scenarios and simulated provider responses, so it does not measure live Gemini accuracy. API keys and the Telegram token stay in server environment variables and are excluded from Git. Seeded demo passwords are for demonstration only. Each team member has verified these descriptions and understands the submitted code, and the team remains responsible for all submitted material.
