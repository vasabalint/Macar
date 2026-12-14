# Macar API (version 1)

- **Base URL:** `http://localhost:3000/api/v1`
- **Format:** JSON, except `GET /api/v1/greeting`, which returns an HTML page.
- **Database:** SQLite (`node:sqlite`) with primary keys, foreign keys, unique and check constraints.

Ready-made requests are in [backend/examples/requests.http](./backend/examples/requests.http) and [backend/postman_collection.json](./backend/postman_collection.json).

## 1. Signing in and roles

Every route except the public ones needs a login token in the header:

```text
Authorization: Bearer <token>
```

To get a token, send an email and a password:

```http
POST /api/v1/auth/login
Content-Type: application/json

{ "email": "balint@macar.az", "password": "macar-admin" }
```

The reply contains the user, a `token` and an `expiresAt` time. Each sign-in gives a new random token that lasts 8 hours. `POST /api/v1/auth/logout` ends it straight away. Five wrong passwords for one account pause sign-in for 15 minutes (reply `429` with a `Retry-After` header).

Demo accounts. Passwords are stored as salted hashes, and these ones are for the course only.

| Name | Email | Password | Role |
| --- | --- | --- | --- |
| Balint Vasa | balint@macar.az | macar-admin | admin |
| Basam Ismaeel | basam@macar.az | macar-manager | manager |
| Bilal Hasanov | bilal@macar.az | macar-manager | manager |
| Leyla Aliyeva | leyla@macar.az | macar-staff | staff |
| Elvin Mammadov | elvin@macar.az | macar-staff | staff |

What each role can do:

- Staff can read menus, stock and shifts, record sales, and record deliveries. They get `403 FORBIDDEN` if they try to change menu items, ingredients, suppliers, shifts or expenses, or to use the AI or monitoring routes.
- Managers and admins can do everything.
- A missing, wrong or expired token gets `401 UNAUTHORIZED`.

## 2. Replies

A success reply:

```json
{
  "success": true,
  "message": "A short confirmation.",
  "data": { },
  "meta": { "total": 4, "page": 1, "perPage": 10, "totalPages": 1 }
}
```

`meta` only appears on lists.

An error reply:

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

Error codes you can get:

| Status | Code | Meaning |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Missing or invalid data |
| 401 | `UNAUTHORIZED` | Not signed in, or a wrong password |
| 403 | `FORBIDDEN` | Your role is not allowed to do this |
| 404 | `NOT_FOUND` | The item does not exist |
| 405 | `METHOD_NOT_ALLOWED` | Wrong method. The `Allow` header lists the right ones |
| 409 | `CONFLICT`, `INSUFFICIENT_STOCK`, `SHIFT_CONFLICT` | The request clashes with existing data |
| 413 | | Body larger than 100 KB |
| 415 | | Unsupported content type |
| 429 | `TOO_MANY_REQUESTS` | Too many wrong passwords |
| 500 | `INTERNAL_ERROR` | Something broke on the server |

A few rules worth knowing:

- A dish that has been sold cannot be deleted (409). Set `isAvailable` to `false` with a PUT instead. Selling an unavailable dish is refused with 409 and nothing changes.
- Shift and expense dates must be real dates. The shift field `allowOverlap` must be `true` or `false`.
- AI summary periods are `all recorded sales` (the default), `today`, `past 7 days`, `this month` and `current quarter`. Dates use UTC and leave out future sales. Stock and recipe warnings always describe the current state. The overview and P&L totals cover all recorded data.

## 3. Routes

| Method | Path | Who | What it does |
| --- | --- | --- | --- |
| GET | `/api/v1/greeting` | Anyone | HTML page with an overview of the API and examples |
| GET | `/api/v1/health` | Anyone | Checks that the database works and shows the uptime |
| POST | `/api/v1/auth/login` | Anyone | Sign in with `{ email, password }` |
| POST | `/api/v1/auth/logout` | Signed in | Ends the current session |
| GET | `/api/v1/auth/me` | Signed in | The current user |
| GET | `/api/v1/bootstrap` | Signed in | Everything the app needs on load |
| GET | `/api/v1/menu-items` | Signed in | List of dishes with food cost and margin. Options: `page`, `perPage` (1 to 50), `category` |
| GET | `/api/v1/menu-items/:id` | Signed in | One dish with its recipe |
| POST | `/api/v1/menu-items` | Manager, admin | Create a dish. Duplicate names get 409 |
| PUT | `/api/v1/menu-items/:id` | Manager, admin | Change a dish and, if sent, its recipe |
| DELETE | `/api/v1/menu-items/:id` | Manager, admin | Delete a dish that has never been sold |
| GET, POST, PUT, DELETE | `/api/v1/ingredients` | Everyone reads, managers change | Ingredient stock |
| GET, POST | `/api/v1/suppliers` | Everyone reads, managers change | Suppliers |
| GET, POST | `/api/v1/deliveries` | Signed in | Record a delivery and update the average cost |
| GET, POST | `/api/v1/sales` | Signed in | Record a sale and take the ingredients out of stock. Not enough stock gives 409 and nothing is saved |
| GET, POST, DELETE | `/api/v1/shifts` | Everyone reads, managers change | Shifts. An overlap gives 409 `SHIFT_CONFLICT` |
| GET, POST | `/api/v1/expenses` | Manager, admin | Expenses |
| GET | `/api/v1/ai/status` | Manager, admin | AI status and the test summary |
| POST | `/api/v1/ai/summary` | Manager, admin | Checked AI summary. Falls back if needed |
| POST | `/api/v1/ai/recommendations` | Manager, admin | Checked cost-saving suggestions |
| GET | `/api/v1/monitoring/status` | Manager, admin | Current metrics and the alert history |
| POST | `/api/v1/monitoring/simulate` | Manager, admin | Simulate a problem: `api_latency`, `server_errors`, `db_connectivity`, `critical_stockout`, `ai_failures` or `recover` |
| POST | `/api/v1/monitoring/test-alert` | Manager, admin | Send a real test alert to Telegram |
| POST | `/api/v1/system/reset` | Manager, admin | Put the database back to the sample data |
