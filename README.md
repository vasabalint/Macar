# Macar: Full-Stack Restaurant Operations & Analytics Platform

[![Node.js](https://img.shields.io/badge/Node.js-24+-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?logo=sqlite&logoColor=white)](https://nodejs.org/api/sqlite.html)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Gemini](https://img.shields.io/badge/Gemini-server%20integration-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![Telegram](https://img.shields.io/badge/Telegram-Bot%20Alerts-2CA5E0?logo=telegram&logoColor=white)](https://core.telegram.org/bots/api)

**Course:** CSCI 3509: Intro to Software Engineering (Fall 2026)  
**Institution:** ADA University, School of Information Technologies and Engineering (SITE)  
**Instructor:** Kamila Ismayilova  
**Team 11:**
- **Balint Vasa** (`27721`)
- **Basam Abdulhakeem Ismaeel** (`18973`)
- **Bilal Hasanov** (`17533`)

---

## Executive Summary

**Macar** is an integrated full-stack restaurant operations and analytics platform built with **React + TypeScript + Vite**, an **Express + TypeScript** REST API, and an embedded **SQLite** relational database (`node:sqlite`). It connects front-of-house POS sales directly to back-of-house inventory depletion, recipe food-cost calculation, supplier deliveries, shift conflict detection, operating P&L analytics, server-side AI insights, and live Telegram monitoring alerts.

---

## Setup From Scratch

### Prerequisites
- **Node.js 24+** (uses built-in `node:sqlite`; no separate database install needed)
- **npm** and **Git**

### 1. Clone & Configure Environment
```bash
git clone https://github.com/vasabalint/Macar.git
cd Macar
cp .env.example .env
```
In PowerShell, use `Copy-Item .env.example .env`. Keep `.env` private. Add `GEMINI_API_KEY`, `TELEGRAM_BOT_TOKEN`, and `TELEGRAM_CHAT_ID` for live provider calls and Telegram delivery. Without them, the application uses heuristic summaries and simulated alerts. Those modes do not prove live integration or notification receipt. The Gemini model defaults to `gemini-flash-lite-latest` and can be overridden with `GEMINI_MODEL`.

Final-project development belongs on `main`. Assignment 2 is preserved at [`assignment2-rest-api-for-kamila`](https://github.com/vasabalint/Macar/tree/assignment2-rest-api-for-kamila).

### 2. Install Dependencies
```bash
npm run install:all
```
*(On Windows PowerShell if `npm.ps1` execution policy is restricted, use `npm.cmd` instead of `npm`, or double-click `start_macar.bat`.)*

### 3. Run Both Backend & Frontend
- **Windows 1-Click Launch:** Double-click [`start_macar.bat`](./start_macar.bat) (launches Backend on `:3000` and Frontend on `:5173`).
- **Manual (Two Terminals):**
  ```bash
  # Terminal 1: Express + SQLite Backend (http://localhost:3000)
  npm run dev:backend

  # Terminal 2: React + Vite Frontend (http://localhost:5173)
  npm run dev:frontend
  ```

### Key URLs & Demo Accounts
- **Web Application:** `http://localhost:5173`
- **Public API Greeting & Examples:** `http://localhost:3000/api/v1/greeting`
- **API Health & SQLite Readiness:** `http://localhost:3000/api/v1/health`

Demo accounts seeded automatically in SQLite (`backend/data/macar.sqlite`):
- **Admin (`admin`):** `balint@macar.az` / `macar-admin`
- **Manager (`manager`):** `basam@macar.az` / `macar-manager`
- **Manager (`manager`):** `bilal@macar.az` / `macar-manager`
- **Staff (`staff`):** `leyla@macar.az` / `macar-staff`

The application opens a sign-in screen. Enter an account's email and password. Choosing another user in the header opens a credential form; it does not grant access without a password. Use Sign out to end the browser session. Passwords are stored as salted scrypt hashes. Every sign-in creates a new random session token that expires after 8 hours, and Sign out ends it on the server. The seeded demo passwords above are for the course demonstration only. A database created before this change is upgraded automatically the first time the server starts, and everyone has to sign in again.

---

## Automated Tests & AI Benchmark

```bash
# Run 60 backend tests and 14 frontend domain tests
npm test

# Run the 12-scenario AI output validation & fallback evaluation suite
npm run eval:ai

# Compile production TypeScript builds for both backend and frontend
npm run build
```

---

## System Architecture

```text
React + TypeScript + Vite (:5173)
        │  /api/v1/* (Bearer Token Auth)
        ▼
Express + TypeScript Backend (:3000)
  ├── Middleware: Telemetry (Latency/5xx), JSON Parser (100KB), Bearer Auth & RBAC (401/403)
  ├── Domain Layer: Food Costing (>35% Flag), Weighted Average Cost, Shift Overlap, P&L
  ├── AI Service: Server-only GEMINI_API_KEY + Rule Validator + Heuristic Fallback
  ├── Monitoring Service: System + Business + AI Thresholds ──► Telegram Bot API
  └── Relational SQLite (node:sqlite): 11 tables with PK, FK, UNIQUE, CHECK & ACID Transactions
```

---

## Rubric & Project Documentation Index

- **Formal Use Cases (Criterion 1):** [`docs/USE_CASES.md`](./docs/USE_CASES.md) (`UC-01` to `UC-05` with actors, steps, error paths, results, and demo locations)
- **REST API Reference (Criterion 2):** [`API.md`](./API.md), [`backend/examples/requests.http`](./backend/examples/requests.http), [`backend/postman_collection.json`](./backend/postman_collection.json)
- **AI Feature Evaluation (Criterion 3):** [`docs/AI_EVALUATION.md`](./docs/AI_EVALUATION.md) (`12/12` test-set pass rate, rule checks, off-frontend key policy)
- **Monitoring & Incident Runbook (Criterion 4):** [`docs/MONITORING_RUNBOOK.md`](./docs/MONITORING_RUNBOOK.md) (System, Business, and AI metrics, threshold justifications, response playbooks)
- **10-Min Presentation & Demo Script (Criterion 5):** [`docs/DEMO_AND_PRESENTATION_GUIDE.md`](./docs/DEMO_AND_PRESENTATION_GUIDE.md)
- **AI-Use Disclosure (Criterion 6):** [`AI_USE_DISCLOSURE.md`](./AI_USE_DISCLOSURE.md)
- **Team Contributions:** [`CONTRIBUTORS.md`](./CONTRIBUTORS.md)

---

## Repository Structure

```text
TEAM PROJECT/
├── .github/workflows/ci.yml        # Automated CI: Backend tests, AI eval, Frontend build & domain tests
├── .env.example                    # Server environment template (no real secrets committed)
├── AI_USE_DISCLOSURE.md            # 1-page AI-use disclosure
├── API.md                          # REST API v1 contract documentation
├── CONTRIBUTORS.md                 # Team 11 members, Student IDs & contributions
├── PROJECT_PROPOSAL_FILLED.md      # Course project proposal (FR-01 to FR-14)
├── start_macar.bat                 # Windows 1-click full-stack launcher
├── docs/
│   ├── USE_CASES.md                # 5 structured use cases (UC-01 to UC-05)
│   ├── AI_EVALUATION.md            # AI rationale, validation rules & benchmark results
│   ├── MONITORING_RUNBOOK.md       # System/Business/AI metrics & response steps
│   └── DEMO_AND_PRESENTATION_GUIDE.md
├── backend/
│   ├── src/
│   │   ├── config/env.ts           # .env loader
│   │   ├── db/                     # SQLite schema (PK/FK/CHECK), seed & queries
│   │   ├── domain/                 # Shared food cost, WAC & scheduling domain logic
│   │   ├── middleware/             # Bearer auth, RBAC, 405 Allow & error envelopes
│   │   ├── routes/                 # Greeting, Auth, Menu CRUD, Inventory, Sales, Shifts, Expenses, AI, Monitoring
│   │   ├── services/               # Server AI service, Monitoring engine & Telegram dispatcher
│   │   ├── validation/             # Strict payload & query validators
│   │   ├── views/                  # Responsive HTML greeting page + endpoint examples
│   │   └── scripts/evaluateAi.ts   # 12-scenario AI benchmark script
│   ├── tests/                      # API, SQLite, RBAC, AI and monitoring regression tests
│   └── examples/requests.http
└── frontend/
    └── src/
        ├── business/               # Pure domain logic + 14 passing unit tests
        ├── components/             # React UI views (Dashboard, POS, Inventory, Menu, Shifts, P&L, AI, Monitoring, Use Cases)
        └── services/               # Authenticated REST API store & service clients
```

