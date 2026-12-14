# AI-use disclosure: Macar, Team 11

CSCI 3509, Fall 2026. Bilal Hasanov (17533), Basam Abdulhakeem Ismaeel (18973), Balint Vasa (27721).

## Tools and where they were used

| Tool | Use |
| --- | --- |
| Antigravity | Full-stack integration, SQLite setup, React/API wiring, and integration-test assistance, as recorded in the team's original disclosure. |
| Claude | Architecture review, domain formulas, interface consistency, and validation review, as recorded in the original disclosure. |
| Google Gemini | Documentation and boilerplate assistance recorded by the team. The application also has an optional server-side Gemini integration for operational summaries and recommendations. Its default model is gemini-flash-lite-latest. |
| ChatGPT / Codex | Repository inspection, rubric review, study notes, presentation preparation, migration into the original repository, and focused fixes for login, data integrity, validation, reporting, monitoring, and tests. |

## How outputs were checked

TypeScript compilation and production builds check frontend/backend contracts. Automated checks cover authentication, role restrictions, validation, historical sale preservation, stock deductions, shift conflicts, persistence, database constraints, monitoring counts, and AI validation/fallback. The verified suite contains 46 backend tests, 14 frontend domain tests, and a separate 12-scenario AI evaluation. Browser checks supplement these automated checks.

Runtime AI output passes format checks, recommendation enums/length rules, numeric savings requirements, and key summary-figure checks. Failures return deterministic summaries/recommendations. These checks do not establish that every generated claim or savings estimate is correct. Managers must review recommendations.

## Limits and team responsibility

Fixture evaluation uses heuristics and injected provider responses. It does not establish live Gemini accuracy or Telegram notification receipt. Keys stay in server environment variables and are excluded from Git. Seeded credentials are for demonstration.

Each team member must verify the tool-use descriptions and understand the submitted code. Format this disclosure as one page for submission. The team remains responsible for all submitted material.
