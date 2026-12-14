# Use cases

Macar has five use cases. Each one works from the screen, through the backend, to the database, and each can be shown in the live demo. Screen names below are the labels in the left menu and on the buttons.

## UC-01: Record a sale and take the ingredients out of stock

- **Actor:** Floor staff (Leyla Aliyeva, Elvin Mammadov), or a manager.
- **Goal:** Record what a customer ordered and remove the ingredients from stock in the same step.
- **Before you start:** You are signed in. The dishes have recipes.

**Main steps**
1. Open **POS terminal** and add dishes to the order, for example 2 Royal Shah Pilaf with Chestnuts.
2. The screen shows the total (56.00 AZN), the ingredient cost and the margin.
3. Click **Confirm sale**.
4. The backend works out how much of each ingredient the order needs, checks there is enough, removes it from stock and saves the sale. It does all of this as one database transaction.
5. If any ingredient reaches zero, the monitoring system counts it as a stockout.

**If something goes wrong**
- Not enough stock (for example 999 pilaf): the backend refuses the order with a 409 error. Nothing is saved and no stock is removed. A message appears on the POS screen.
- Empty or invalid order: the backend answers with a 400 error.

**Result:** The sale is saved, the stock is lower by the right amounts, and the low-stock count next to **Inventory** is updated.

**Where to see it:** **POS terminal**, add dishes, **Confirm sale**, then open **Inventory** to see the new stock.

## UC-02: Add a dish and see its food cost

- **Actor:** A manager or admin.
- **Goal:** Create or change a dish with its recipe, and see its food cost compared with the 35% limit.
- **Before you start:** You are signed in as a manager or admin.

**Main steps**
1. Open **Menu and recipes** and click **Add dish**. To change a dish, click its edit button.
2. Enter the name, category, selling price in AZN, a description and the ingredient amounts.
3. The screen shows the food cost and margin as you type.
4. Save. The backend checks the data, makes sure the name is not already used, and saves the dish and its recipe.

**If something goes wrong**
- A staff user tries to add, change or delete a dish: the server refuses with a 403 error.
- The dish name already exists (capital letters and extra spaces are ignored): 409 error.
- The price is invalid or a field is unknown: 400 error that names the field.

**Result:** The dish is saved and can be sold at the POS terminal. If its food cost is over 35%, it shows an **Over 35%** badge.

**Where to see it:** **Menu and recipes**. Open a dish to see its recipe costs, or click **Add dish**.

## UC-03: Record a supplier delivery

- **Actor:** A manager, or the staff member who receives the delivery.
- **Goal:** Add delivered stock and update the ingredient's cost.
- **Before you start:** The supplier and the ingredient already exist.

**Main steps**
1. Open **Inventory** and click **Record Delivery**.
2. Choose the supplier and ingredient, then enter the quantity, the unit cost (optional) and the invoice number.
3. Click **Save delivery**.
4. The backend adds the quantity to stock and works out a new average cost: `(old quantity x old cost + new quantity x new cost) / (old quantity + new quantity)`. It saves the delivery with the invoice number.

**If something goes wrong**
- The quantity is zero or less: 400 error, and stock does not change.
- The supplier or ingredient does not exist: 404 error.

**Result:** Stock goes up, low-stock warnings clear once the stock is above the reorder level, and the cost of dishes that use the ingredient is recalculated.

**Where to see it:** **Inventory**, **Record Delivery**, then the **Deliveries** tab.

## UC-04: Assign a staff shift

- **Actor:** A manager or admin.
- **Goal:** Give someone a shift without double-booking them.
- **Before you start:** The employee exists and you are signed in as a manager or admin.

**Main steps**
1. Open **Staff shifts** and click **Assign shift**.
2. Pick the employee, role, date, start time and end time.
3. The app compares the new shift with that person's other shifts on the same day. Two shifts overlap when the new one starts before the old one ends and ends after the old one starts.
4. Save. The backend checks the hours and the overlap, then saves the shift.

**If something goes wrong**
- The shift overlaps another one: a warning appears on screen. The server refuses it with a 409 error unless the manager confirms the overlap. If they confirm, the shift is saved with an overlap warning.
- A staff user tries to add or delete a shift: 403 error.

**Result:** The shift shows on the daily schedule, with a warning if it overlaps.

**Where to see it:** **Staff shifts**, then **Assign shift**.

## UC-05: Get an AI summary and suggestions

- **Actor:** A manager or admin.
- **Goal:** Get a short plain-language summary of the restaurant and some ideas to cut costs.
- **Before you start:** You are signed in as a manager or admin. For live Gemini output, the server needs a `GEMINI_API_KEY` in `.env`.

**Main steps**
1. Open **AI copilot**, choose a period, and click **Generate digest** or **Get suggestions**.
2. The backend reads sales, recipe margins and low-stock items from the database and sends them to Gemini. The key stays on the server.
3. The backend checks the answer against rules for format, length, allowed values and AZN amounts.
4. The screen shows the result, where it came from, whether it passed the checks, and how long it took.

**If something goes wrong**
- There is no key, Gemini times out or returns an error, or the answer breaks a rule (for example it contains code blocks, broken JSON or no AZN figures): the backend records the failure for monitoring and returns a rule-based summary from the same database figures instead.

**Result:** The manager always gets a summary. The screen says whether it came from Gemini or from the built-in fallback. Suggestions are estimates and a manager should review them.

**Where to see it:** **AI copilot**, then **Generate digest** and **Get suggestions**. The source (Gemini Flash or the built-in fallback) is shown under each result.
