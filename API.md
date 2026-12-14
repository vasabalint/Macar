# Macar REST API v1 Documentation

**Base URL:** `http://localhost:3000/api/v1`  
**Format:** `application/json; charset=utf-8` (except `GET /api/v1/greeting` which returns `text/html; charset=utf-8`)  
**Persistence:** Embedded SQLite (`node:sqlite`) with `PRIMARY KEY`, `FOREIGN KEY`, `UNIQUE`, and `CHECK` constraints.

---

## 1. Authentication & Role-Based Access Control (RBAC)

All operational endpoints require a Bearer token via `Authorization: Bearer <token>`.
Login requires email and password. A user ID alone cannot create a session.

### Obtaining a Token (`POST /api/v1/auth/login`)
```http
POST /api/v1/auth/login
Content-Type: application/json

{ "email": "balint@macar.az", "password": "macar-admin" }
```
Seeded demo accounts (passwords are stored as salted hashes; each sign-in returns a new random token that expires after 8 hours):

| User | Email | Demo Password | Role |
| :--- | :--- | :--- | :--- |
| Bálint Vasa | `balint@macar.az` | `macar-admin` | `admin` |
| Basam Ismaeel | `basam@macar.az` | `macar-manager` | `manager` |
| Bilal Hasanov | `bilal@macar.az` | `macar-manager` | `manager` |
| Leyla Aliyeva | `leyla@macar.az` | `macar-staff` | `staff` |
| Elvin Mammadov | `elvin@macar.az` | `macar-staff` | `staff` |

Send the returned `token` as `Authorization: Bearer <token>`. `POST /api/v1/auth/logout` ends that session immediately.

- `staff` users can read menu/inventory/shifts, record POS sales, and record deliveries, but receive **`403 FORBIDDEN`** when mutating menu items, ingredients, suppliers, shifts, expenses, AI, or monitoring routes.
- Missing, malformed, invalid, or expired tokens return **`401 UNAUTHORIZED`**.

---

## 2. Standard Response Envelopes

### Success
```json
{
  "success": true,
  "message": "Human-readable confirmation message.",
  "data": { ... },
  "meta": { "total": 4, "page": 1, "perPage": 10, "totalPages": 1 }
}
```

### Error
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request contains invalid or missing fields.",
    "details": [{ "field": "sellingPrice", "message": "..." }]
  }
}
```

Standard codes: `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `405 METHOD_NOT_ALLOWED` (includes `Allow`), `409 CONFLICT` / `INSUFFICIENT_STOCK` / `SHIFT_CONFLICT`, `413` (`>100kb`), `415` (unsupported encoding), `500 INTERNAL_ERROR`.

Deleting a dish referenced by historical sales returns `409 CONFLICT`. Set `isAvailable: false` through PUT instead. Sales of unavailable dishes return `409 CONFLICT` without changing stock or sales. Shift and expense dates must be real calendar dates. Shift `allowOverlap` must be a JSON boolean.

AI summary periods are `all recorded sales` (default), `today`, `past 7 days`, `this month`, and `current quarter`. Date windows use UTC and exclude future transactions. Inventory and recipe warnings describe current stock and costs. Dashboard/P&L totals cover all recorded data. AI recommendations are estimates for manager review.

---

## 3. Endpoints Overview

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/greeting` | Public | Responsive HTML API overview, expandable examples, and Team 11 credits (`HEAD`, `OPTIONS` supported) |
| `GET` | `/api/v1/health` | Public | Live SQLite connectivity & uptime check |
| `POST` | `/api/v1/auth/login` | Public | Authenticate with `{ email, password }`; returns a session token valid for 8 hours |
| `POST` | `/api/v1/auth/logout` | Authenticated | End the current session |
| `GET` | `/api/v1/auth/me` | Authenticated | Current user profile |
| `GET` | `/api/v1/bootstrap` | Authenticated | Full synchronized platform snapshot |
| `GET` | `/api/v1/menu-items` | Authenticated | Paginated list (`page`, `perPage` 1–50, `category`) with calculated food cost & margins |
| `GET` | `/api/v1/menu-items/:id` | Authenticated | Single menu item & recipe breakdown |
| `POST` | `/api/v1/menu-items` | Admin / Manager | Create dish with strict validation & normalized duplicate check (`409`) |
| `PUT` | `/api/v1/menu-items/:id` | Admin / Manager | Update dish & optional recipe ingredients |
| `DELETE` | `/api/v1/menu-items/:id` | Admin / Manager | Delete dish from SQLite |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/v1/ingredients` | Read: All / Write: Mgr+ | Ingredient inventory CRUD |
| `GET` / `POST` | `/api/v1/suppliers` | Read: All / Write: Mgr+ | Supplier directory |
| `GET` / `POST` | `/api/v1/deliveries` | Authenticated | Record supplier delivery + atomic Weighted Average Cost update |
| `GET` / `POST` | `/api/v1/sales` | Authenticated | Record POS sale + atomic SQLite recipe depletion (`409 INSUFFICIENT_STOCK` rollback) |
| `GET` / `POST` / `DELETE` | `/api/v1/shifts` | Read: All / Write: Mgr+ | Shift scheduling with overlap check (`409 SHIFT_CONFLICT`) |
| `GET` / `POST` | `/api/v1/expenses` | Admin / Manager | Operating overhead tracking |
| `GET` | `/api/v1/ai/status` | Admin / Manager | Server AI engine status & 12-case benchmark summary |
| `POST` | `/api/v1/ai/summary` | Admin / Manager | Rule-validated AI operational digest (server-only Gemini key + heuristic fallback) |
| `POST` | `/api/v1/ai/recommendations` | Admin / Manager | Rule-validated cost-reduction & shortage recommendations |
| `GET` | `/api/v1/monitoring/status` | Admin / Manager | Live System, Business & AI metrics + SQLite alert log |
| `POST` | `/api/v1/monitoring/simulate` | Admin / Manager | Trigger System/Business/AI threshold breaches (`api_latency`, `server_errors`, `db_connectivity`, `critical_stockout`, `ai_failures`, `recover`) |
| `POST` | `/api/v1/monitoring/test-alert` | Admin / Manager | Send a live test alert through the Telegram bot |
| `POST` | `/api/v1/system/reset` | Admin / Manager | Reset SQLite database to Baku Bistro seed state |

See [`backend/examples/requests.http`](./backend/examples/requests.http) and [`backend/postman_collection.json`](./backend/postman_collection.json) for runnable requests.
