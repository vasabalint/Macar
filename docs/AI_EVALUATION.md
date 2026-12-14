# AI feature: what it does, why, and how we tested it

## The task

The AI is part of use case UC-05 (see [USE_CASES.md](./USE_CASES.md)). It takes figures from the database (sales, food cost, dishes over 35%, low-stock ingredients) and produces two things:

1. A short summary, 3 to 4 sentences, written for a busy manager (`POST /api/v1/ai/summary`).
2. A few cost-saving or stock suggestions, each with a type, a priority and an estimated saving (`POST /api/v1/ai/recommendations`).

## Why we built it this way

A model on its own can invent numbers, return broken JSON, or fail when the key or quota runs out. Fixed text avoids those problems, but it ignores the real data. So we use both:

- **Gemini writes the text.** The prompt is built on the server from the real database tables.
- **Rules check the answer.** If the answer breaks a rule, it is not shown.
- **A fallback takes over.** If there is no key, Gemini fails or takes longer than 15 seconds, or the answer fails the rules, the backend writes a plain summary from the same figures with fixed rules.
- **The key stays on the server.** `GEMINI_API_KEY` is read from `.env` and is never sent to the browser.

The monitoring system has its own limit for slow AI calls, which is 8 seconds. That is separate from the 15 second timeout.

## The rules (in `backend/src/services/aiService.ts`)

**Summary**
1. A plain string between 60 and 1,400 characters.
2. No code fences and it must not start with `{` or `[`.
3. It must use words about the business, such as AZN, %, margin, stock, sales or revenue.
4. At least two full sentences.
5. It must include the revenue, food-cost percentage and gross-margin percentage that we sent. This checks the key figures. It does not prove every other sentence is true.

**Suggestions**
1. Valid JSON: an array of 2 to 5 objects.
2. `type` is one of `COST_REDUCTION`, `INVENTORY_SHORTAGE`, `MENU_ENGINEERING`.
3. `priority` is one of `HIGH`, `MEDIUM`, `LOW`.
4. `title` is 5 to 140 characters and `detail` is 20 to 700.
5. `estimatedSavings` has a number, an AZN amount or a percentage.

## Test results

Run `npm run eval:ai` from the project folder. It runs 12 test scenarios from `backend/src/scripts/evaluateAi.ts`. They cover normal data, answers that break the rules, and failures.

| What we measured | Result | Notes |
| --- | --- | --- |
| All scenarios | 12 of 12 passed | TC-01 to TC-12 |
| Spotting operational problems | 4 of 4 | Low stock, dishes over 35%, no sales, and a healthy day |
| Rejecting bad answers | 5 of 5 | Code fences, ungrounded text, broken JSON, wrong type or priority, and savings with no number |
| Falling back safely | 2 of 2 | One rule failure and one simulated HTTP 503 |
| Accepting a good answer | 1 of 1 | A valid answer is let through |
| Average time for the checks | 0.6 ms | Local run on 14 December 2026. This is not the time Gemini takes |
| Slowest time (95th percentile) | 1 ms | Across all 12 scenarios |

## What these numbers do not show

The scenarios are fixed examples with made-up provider answers, so they do not measure how accurate Gemini is in real use. A live Gemini call has to be checked separately, and the screen shows the source of every answer so you can see it. Speed varies from run to run. Savings are estimates for a manager to review. The default model is `gemini-flash-lite-latest`.
