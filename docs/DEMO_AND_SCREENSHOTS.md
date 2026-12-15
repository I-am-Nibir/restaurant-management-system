# Demo & Screenshots Guide

Screenshots in `../screenshots/` were captured from the actually running
application (local backend + frontend with seeded demo data, driven through a
real customer order and admin status/billing updates). No demo video is
included yet — record one using the script in section 3. To re-capture
screenshots yourself, follow the steps below.

## 1. Run the app

```bash
# Terminal 1 — backend
cd backend
source .venv/bin/activate          # Windows: .venv\Scripts\activate
python manage.py migrate
python manage.py seed_demo
python manage.py runserver         # http://127.0.0.1:8000/api/

# Terminal 2 — frontend
cd frontend
npm install
npm run dev                        # http://127.0.0.1:5173/
```

Demo logins (local only): `admin` / `Admin@12345`, `customer` / `Customer@12345`,
`staff` / `Staff@12345`.

## 2. Screenshots to capture

Create a `screenshots/` folder in the project root and save these PNG files.
Use a clean browser window at a normal desktop width; one mobile-width shot is a bonus.

| File | Page | How to get there |
|---|---|---|
| `01-home.png` | Home | Open `/` |
| `02-menu.png` | Food menu with search/filter | Open `/menu`, type a search term |
| `03-food-details.png` | Food details | Click Details on any item |
| `04-cart.png` | Cart with totals | Login as customer, add 2 items, open `/cart` |
| `05-checkout.png` | Checkout | From cart, Proceed to Checkout, pick a table |
| `06-my-orders.png` | My orders / order history | Place the order, open `/orders` |
| `07-order-details.png` | Order tracking + bill | Open the placed order |
| `08-admin-dashboard.png` | Admin dashboard stats | Logout, login as admin, open `/admin` |
| `09-admin-foods.png` | Food management | `/admin/foods` |
| `10-admin-categories-tables.png` | Categories or tables | `/admin/categories` or `/admin/tables` |
| `11-admin-orders.png` | Order management + status update | `/admin/orders`, change a status |
| `12-admin-billing.png` | Billing/payment management | `/admin/bills`, mark a bill Paid |
| `13-login-register.png` | Login or register page | Logout, open `/login` |
| `14-mobile-menu.png` (optional) | Responsive menu | Narrow the browser / device toolbar, open `/menu` |

Then link them in the root `README.md` Screenshots section.

## 3. Short demo script (2–4 minutes)

Record your screen (e.g. OBS, Windows Game Bar, macOS screen recording) and narrate:

1. **Intro (15s)** — "This is a Restaurant Management System built with Django
   REST Framework and React. It has admin, staff and customer roles."
2. **Customer flow (60–90s)** — Register/login as customer → browse menu →
   search/filter by category → open food details → add items to cart → show the
   backend-calculated total → checkout with a table → place order → show order
   tracking status and bill.
3. **Admin flow (60–90s)** — Logout, login as admin → dashboard statistics →
   add/edit a category and a food item → toggle availability → manage tables →
   open orders and move the customer's order Pending → Confirmed → Preparing →
   Ready → Completed → open billing, choose payment method, mark Paid → show
   dashboard sales updated.
4. **Code/architecture (30s)** — Briefly show `backend/restaurant/models.py`,
   the API endpoints, and `frontend/src/pages/` structure. Mention role-based
   permissions and backend price calculation.
5. **Close (10s)** — Summarize features and tech stack.

Keep the video file/link with your submission as required (upload to your
preferred host and share the link, or attach the file if the form allows).
