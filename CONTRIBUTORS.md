# Project Contributors — Team 11

**Course:** CSCI 3509: Introduction to Software Engineering (Fall 2026)  
**Institution:** ADA University, School of Information Technologies and Engineering (SITE)  
**Instructor:** Kamila Ismayilova  
**Project:** Macar — Restaurant Operations & Analytics Platform

---

## Team Members & Responsibilities

### 1. Balint Vasa (Lead Business Domain Engineer & Product Owner)
- **Student ID:** `27721`
- **Git Author:** Balint Vasa (`vasa.balint@outlook.com`)
- **Key Responsibilities & Deliverables:**
  - Designed the Business Domain Engine (`foodCostEngine.ts`, `inventoryEngine.ts`, `financialEngine.ts`, `schedulingEngine.ts`) and recipe food-cost / Weighted Average Cost formulas.
  - Built the SQLite relational database schema (`node:sqlite`), atomic POS transaction handlers, and full-stack React ↔ API store synchronization.
  - Authored the AI feature evaluation benchmark (`evaluateAi.ts`) and business domain unit tests (`14` passing tests).

### 2. Basam Abdulhakeem Ismaeel (Full-Stack Engineer & Requirements Lead)
- **Student ID:** `18973`
- **Key Responsibilities & Deliverables:**
  - Defined the Functional Requirements Matrix (`FR-01`–`FR-14`) and structured Use Cases (`UC-01`–`UC-05`).
  - Migrated and adapted the Express + TypeScript backend, menu-item CRUD routes, pagination/filtering, and server-side RBAC ownership checks.
  - Designed resource payload schemas and Postman / `.http` integration test requests.

### 3. Bilal Hasanov (DevOps, Validation & Monitoring Engineer)
- **Student ID:** `17533`
- **Key Responsibilities & Deliverables:**
  - Implemented strict payload validation, normalized duplicate checks (`409 CONFLICT`), Bearer token parsing, and consistent JSON error envelopes.
  - Developed the responsive public HTML greeting dashboard (`/api/v1/greeting`) and automated API test suites (`37` passing tests).
  - Configured GitHub Actions CI pipeline, server-side System/Business/AI monitoring rules, and live Telegram incident alerting (`@MacarRestaurant_Bot`).
