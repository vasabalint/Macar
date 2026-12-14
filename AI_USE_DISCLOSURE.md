# AI-use disclosure: Macar, Team 11

CSCI 3509, Fall 2026. Bilal Hasanov (17533), Basam Abdulhakeem Ismaeel (18973), Balint Vasa (27721).

## AI tools we used and where

| Tool | Where we used it |
| --- | --- |
| Antigravity | Putting the whole app together, setting up SQLite, connecting React to the API, and help with integration tests. |
| Claude (chat and Claude Code) | Reviewing the architecture, the cost formulas and the validation. In Claude Code: the light and dark redesign, the plain-language text in the interface, the landing page animation, password hashing, login sessions and the sign-in limit, the Telegram bot setup, the documents, and the tests for these changes. |
| ChatGPT / Codex | Reading through the repository, checking against the rubric, study notes, preparing the presentation, moving the code into the original repository, and fixes for login, data checks, validation, reports, monitoring and tests. |
| Google Gemini | Help with documents and boilerplate code. The app also calls Gemini from the server to write the sales summary and cost suggestions (model `gemini-flash-lite-latest`). |
| AI video generator | The burger video clips on the landing page were made with an AI tool. We use them as they came. |

## How we checked the output

A team member read every change before it was committed. The TypeScript compiler and the production builds check that the frontend and backend fit together. We have 60 backend tests, 14 frontend tests and a separate 12-scenario AI evaluation. They cover login, roles, hashed passwords, session expiry, the sign-in limit, validation, stock changes, shift overlaps, database constraints, monitoring counts, and the AI checks and fallback. We also ran the app in a browser, signed in with each role, and sent a real Telegram alert to confirm that it arrived.

While the app runs, Gemini's answers must pass rules for format, suggestion type and length, savings that include a number, and the key figures in the summary. If a rule fails or Gemini is not available, the app shows a rule-based summary instead. These rules do not prove that every sentence or savings estimate is right, so a manager should review the suggestions.

## Limits

Our AI evaluation uses fixed test scenarios and made-up provider answers, so it does not measure how accurate live Gemini is. API keys and the Telegram token are kept in server settings and are not uploaded to Git. The demo passwords are only for the demo. Each of us has checked these statements and understands the code we are submitting, and we are responsible for everything we hand in.
