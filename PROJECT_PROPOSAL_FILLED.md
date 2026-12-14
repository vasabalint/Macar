# Macar: Project Proposal

**ADA University, School of Information Technologies and Engineering (SITE)**
**Course:** CSCI 3509, Introduction to Software Engineering (Fall 2026)
**Instructor:** Kamila Ismayilova
**Team:** Team 11
**Date submitted:** October 20, 2026

**Team members**
- Basam Abdulhakeem Ismaeel, software architect and full-stack engineer
- Balint Vasa, product owner and frontend
- Bilal Hasanov, DevOps, data model and integration

> **Note added for the final project.** This is the proposal as we wrote it in October. The final app changed in a few places: the data is stored in a SQLite database behind an Express API (not in the browser), the monitoring uses the five metrics in [docs/MONITORING_RUNBOOK.md](./docs/MONITORING_RUNBOOK.md), and the front end uses React 19. See the [README](./README.md) for how the finished app works.

## 1. The problem

### 1.1 Background

Restaurants in Baku work on small profit margins, often 5% to 12%. Many keep stock on paper or in Excel, record sales on a separate POS machine, plan shifts in WhatsApp groups, and rarely update menu prices when supplier prices change.

### 1.2 What goes wrong

1. **Waste goes unnoticed.** Without recipe-level stock tracking, a kitchen manager only finds over-portioning or missing stock at the monthly count.
2. **Costs are seen late.** Dishes keep their old price while ingredient prices rise, and the margin shrinks.
3. **Shifts clash.** Planning by hand leads to double-booked staff, or too few people at the busiest hours.
4. **Technical problems go unseen.** Small restaurants have no IT team, so a slow system or an ingredient that runs out in the middle of service is only noticed when guests are already waiting.

### 1.3 Our solution

Macar is a restaurant operations app. It links the POS terminal to stock, so each sale removes the right amount of each ingredient. It works out the food cost of every dish, warns about overlapping shifts, and shows profit and loss. An AI assistant writes a plain-language summary, and a monitoring page sends alerts to Telegram when something needs attention.

## 2. Who it is for

- **Owners:** want a clear view of sales, profit and margins.
- **General managers and kitchen leads:** want recipe costs, a shift board with clash warnings, and reorder warnings.
- **Service and kitchen staff:** want a fast, simple POS terminal.
- **Technical administrators:** want to know about system problems quickly, through Telegram.

## 3. Functional requirements

| ID | Requirement | What it means | How we check it |
| --- | --- | --- | --- |
| FR-01 | Roles | There are three roles: admin, manager and staff. Expenses and system pages are hidden from staff. | Each role sees and can do only what it should. |
| FR-02 | Ingredients | Keep a list of ingredients with unit (kg, g, L, ml, pcs), quantity, reorder level and cost in AZN. | Ingredients can be added, changed, searched and deleted. |
| FR-03 | Suppliers | Keep suppliers with name, phone, email, delivery terms and their ingredients. | Suppliers can be saved and linked to ingredients. |
| FR-04 | Recipes | A dish is made of set amounts of ingredients per portion. | A dish can use several ingredients, for example 250 g ribeye, 20 g butter and 5 g rosemary. |
| FR-05 | Food cost and margin | Work out the cost per portion and the margin, and flag dishes over 35% food cost. | The percentage updates when a price changes. |
| FR-06 | Stock removal on sale | A sale removes the exact recipe amounts from stock in one step. | Selling 2 ribeye steaks removes 500 g of ribeye and 40 g of butter. |
| FR-07 | Low-stock warnings | Show a warning when stock is below the reorder level. | The count next to Inventory updates straight away. |
| FR-08 | Shift planning | Assign people to shifts with start and end times. | Shifts can be added, changed and filtered by role. |
| FR-09 | Charts | Show daily revenue against food cost, expenses by type, and profit by dish. | Charts show tooltips and resize with the window. |
| FR-10 | Plain-language summaries | An AI feature writes a short summary of recent sales. | The summary is clear and has no technical jargon. |
| FR-11 | Cost-saving suggestions | The AI suggests ways to save, such as a new price or a cheaper supplier. | Costly dishes come with concrete steps. |
| FR-12 | Shift clash check | Stop one person being booked into two overlapping shifts on the same day. | An overlapping shift is refused or flagged. |
| FR-13 | Expenses | Record rent, utilities, payroll, maintenance and marketing. | Expenses sit next to sales to show net profit. |
| FR-14 | Monitoring and Telegram alerts | Watch key metrics, let us simulate incidents, and send alerts to Telegram. | An alert reaches Telegram and is also saved in the app. |

## 4. Monitoring plan

We planned a monitoring page that checks the system against limits and sends a Telegram message when one is crossed. The alert is also saved in an in-app log.

The five rules in this proposal were:

1. **API latency.** The slowest 5% of responses take over 1,500 ms for more than 2 minutes.
2. **Database connections.** More than 85% of the connection pool is in use for 3 minutes.
3. **Server errors.** More than 5% of requests fail with a 5xx error over 5 minutes.
4. **No sales.** No POS sales for 30 minutes during opening hours (12:00 to 22:00).
5. **Critical stockout.** An important ingredient reaches 0.

When we built the app, we changed the rules to fit it. SQLite has no connection pool, so rule 2 became "3 database failures in a row". We replaced the no-sales rule with an AI failure and speed rule, so that the system, business and AI categories are all covered. The final rules, limits and response steps are in [docs/MONITORING_RUNBOOK.md](./docs/MONITORING_RUNBOOK.md).

## 5. Non-functional requirements

- **Speed:** everyday actions such as adding to the cart or switching tabs feel instant, and charts draw in under 200 ms.
- **Usability:** the layout works on a kitchen tablet and a phone, with clear contrast and touch targets of at least 44 by 44 px.
- **Security:** API keys (Telegram and Gemini) are kept in environment settings, and staff cannot reach admin features.
- **Maintainability:** the whole project is in TypeScript with strict checks, split into small modules.
- **Working without the internet:** without a connection or API keys, the AI falls back to built-in rules, and alerts are saved in the app.

## 6. Technology

- **Front end:** React with TypeScript, built with Vite, styled with Tailwind CSS, icons from Lucide, charts from Recharts.
- **AI:** Google Gemini, with a rule-based fallback.
- **Alerts:** the Telegram Bot API, with an in-app log.
- **Back end and database (final version):** Express with TypeScript and SQLite.

## 7. Plan

We worked in four two-week sprints.

1. **Foundations:** data types, seed data for the sample restaurant (Baku Bistro), user roles, and ingredient and supplier screens.
2. **Core operations:** recipe costing, the POS terminal with stock removal, and the shift board with clash checks.
3. **Analytics and AI:** the dashboard charts, expenses, and the AI summaries and suggestions.
4. **Monitoring and polish:** the monitoring page, incident simulation, browser testing and documents.

## 8. Sign-off

Approved by Team 11: Basam Abdulhakeem Ismaeel, Balint Vasa, Bilal Hasanov.
