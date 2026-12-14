# Macar

Macar is a web app for running a restaurant. It keeps sales, recipes, stock, deliveries, staff shifts and costs in one place. When you sell a dish, the ingredients come out of stock and the food cost is worked out for you. An AI assistant writes a short summary of how the restaurant is doing, and Telegram messages warn the team when something goes wrong.

This is the final project for CSCI 3509, Intro to Software Engineering (Fall 2026) at ADA University. Instructor: Kamila Ismayilova.

**Team 11**
- Balint Vasa (27721)
- Basam Abdulhakeem Ismaeel (18973)
- Bilal Hasanov (17533)

## What it does

- **POS terminal:** staff record a sale. Stock goes down by the exact recipe amounts. If there is not enough stock, the sale is refused and nothing changes.
- **Menu and recipes:** managers build dishes from ingredients and see the food cost and margin. Dishes over 35% food cost get a warning.
- **Inventory:** stock levels, suppliers and deliveries. A delivery adds stock and updates the average cost.
- **Staff shifts:** managers assign shifts. The app warns about overlapping shifts for the same person.
- **Overview and P&L:** sales, food cost, expenses and profit.
- **AI copilot:** a plain-language summary and cost-saving suggestions, written by Gemini and checked by rules.
- **Monitoring and alerts:** five metrics are watched. When one passes its limit, an alert is saved and sent to Telegram.

## How to set it up

You need Node.js 24 or newer, npm and Git. There is nothing else to install. The database is SQLite and it comes with Node.

**1. Get the code and make your settings file**

```bash
git clone https://github.com/vasabalint/Macar.git
cd Macar
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

The app runs without any keys. To use the real services, open `.env` and fill in:

- `GEMINI_API_KEY` for live AI summaries. Without it the app uses its built-in fallback text.
- `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` for real Telegram alerts. Without them, alerts are only saved in the app and marked as simulated.

Keep `.env` private. It is already in `.gitignore`, so Git will not upload it.

**2. Install the packages**

```bash
npm run install:all
```

**3. Start the app**

Open two terminals in the project folder.

```bash
# Terminal 1: backend, http://localhost:3000
npm run dev:backend
```

```bash
# Terminal 2: frontend, http://localhost:5173
npm run dev:frontend
```

On Windows you can double-click `start_macar.bat` instead. It starts both.

Then open http://localhost:5173. The first visit shows a short landing page. It loads its video and fonts from the internet, so it needs a connection. Add `?skipintro` to the address to skip it.

You can also check that the backend is running at http://localhost:3000/api/v1/health.

## Demo accounts

These are created automatically in the database the first time the backend starts.

| Role | Email | Password |
| --- | --- | --- |
| Admin | balint@macar.az | macar-admin |
| Manager | basam@macar.az | macar-manager |
| Manager | bilal@macar.az | macar-manager |
| Staff | leyla@macar.az | macar-staff |
| Staff | elvin@macar.az | macar-staff |

Staff can record sales and deliveries and look at menus, stock and shifts. They cannot change menus, shifts or expenses, and the server refuses their requests to the AI and monitoring routes. The server checks this on every request, not only in the browser.

Passwords are stored as salted hashes, never as plain text. Each sign-in gets a new random token that expires after 8 hours. Five wrong passwords for one account pause sign-in for 15 minutes. These demo passwords are only for the course.

## Tests

```bash
# 60 backend tests and 14 frontend tests
npm test

# the 12-scenario AI check
npm run eval:ai

# build both parts for production
npm run build
```

The same checks run on GitHub through `.github/workflows/ci.yml`.

## How it fits together

```text
React app (port 5173)
   |  calls /api/v1/... with a login token
   v
Express backend (port 3000)
   |-- checks the token and the user's role
   |-- validates every request
   |-- business rules: food cost, average cost, shift overlap, profit
   |-- AI service: calls Gemini from the server, checks the answer, falls back if needed
   |-- monitoring: watches five metrics and sends Telegram alerts
   v
SQLite database: 12 tables with keys and constraints
```

The Gemini key and the Telegram token only live on the server. The browser never sees them.

## Project documents

| Document | What is in it |
| --- | --- |
| [docs/USE_CASES.md](./docs/USE_CASES.md) | The five use cases, with actor, goal, steps, error path, result and where to see each in the demo |
| [API.md](./API.md) | Every API route, plus ready-made requests in [backend/examples/requests.http](./backend/examples/requests.http) and [backend/postman_collection.json](./backend/postman_collection.json) |
| [docs/AI_EVALUATION.md](./docs/AI_EVALUATION.md) | What the AI does, why we built it this way, the checks, and the test results |
| [docs/MONITORING_RUNBOOK.md](./docs/MONITORING_RUNBOOK.md) | The five metrics, their limits and reasons, and what to do when each alert fires |
| [docs/DEMO_AND_PRESENTATION_GUIDE.md](./docs/DEMO_AND_PRESENTATION_GUIDE.md) | Who says what in the 9-minute presentation, and the checklist before it |
| [AI_USE_DISCLOSURE.md](./AI_USE_DISCLOSURE.md) | The one-page list of AI tools we used |
| [CONTRIBUTORS.md](./CONTRIBUTORS.md) | What each team member did |
| [PROJECT_PROPOSAL_FILLED.md](./PROJECT_PROPOSAL_FILLED.md) | The original project proposal |

## Folder layout

```text
Macar/
├── .github/workflows/ci.yml   runs the tests on every push
├── .env.example               settings template, no real secrets
├── start_macar.bat            starts both parts on Windows
├── docs/                      use cases, AI evaluation, runbook, demo guide
├── backend/
│   ├── src/
│   │   ├── config/            reads .env
│   │   ├── db/                database tables, sample data, queries
│   │   ├── domain/            food cost, average cost, shift overlap rules
│   │   ├── middleware/        login check, roles, error replies
│   │   ├── routes/            one file per part of the API
│   │   ├── services/          AI, monitoring, Telegram, sessions
│   │   ├── utils/             password hashing, login limit, reply helpers
│   │   ├── validation/        checks for incoming data
│   │   ├── views/             the HTML greeting page
│   │   └── scripts/           the AI evaluation script
│   ├── tests/                 backend tests
│   └── examples/              sample API requests
└── frontend/
    ├── public/landing.html    the landing page
    └── src/
        ├── business/          calculations, with 14 unit tests
        ├── components/        the screens
        └── services/          talks to the API
```
