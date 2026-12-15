# Restaurant Management System

A full-stack web application for managing restaurant operations: food categories,
menu items, tables, customer carts and orders, billing/payment tracking, and an
admin dashboard with sales summaries.

Built with **Django + Django REST Framework** (backend REST API) and
**React + React Router** (frontend), using SQLite for local development and
PostgreSQL in production via `DATABASE_URL`.

## Live deployment

- **Frontend (Vercel):** https://restaurant-management-system-rho-two.vercel.app
- **Backend API (Render):** https://restaurant-management-api-yebg.onrender.com/api/foods/
- **GitHub:** https://github.com/I-am-Nibir/restaurant-management-system

> Note: the free Render backend uses SQLite and re-runs migrations + `seed_demo`
> on every start, so demo data is recreated after a restart/redeploy and the
> first request after idle may take a while to wake up. Set `DATABASE_URL` to a
> PostgreSQL connection string for persistent production data. Demo logins are
> listed under "Demo accounts" below.

## Features

- **Authentication & roles** — register, login, logout (token auth, hashed passwords);
  roles: `admin`, `customer`, and optional `staff`. Customers cannot access admin
  pages or admin API endpoints; routes and endpoints are protected by role.
- **Category management** — admin CRUD for food categories.
- **Food/menu management** — admin CRUD, availability toggle, image upload or image
  URL; customers only see available items; menu search and category filter.
- **Table management** — admin CRUD; status Available / Reserved / Occupied.
  Placing an order with a table marks it Occupied; completing/cancelling frees it.
- **Cart** — add/update/remove/clear items; subtotal and total are always
  calculated on the **backend** from current prices (frontend prices are ignored).
- **Orders** — place an order from the cart; unit prices are stored at order time;
  statuses: Pending → Confirmed → Preparing → Ready → Completed, or Cancelled.
  Customers see only their own orders, track status, and can cancel a pending order.
  Admin/staff update order status.
- **Billing & payment** — a bill is generated for every order with item breakdown,
  subtotal/total, payment method (Cash / Card / Mobile Banking) and payment status
  (Pending / Paid). Simulated payment only; no real gateway.
- **Admin dashboard & reports** — total foods, categories, customers, orders,
  today's orders, total sales (completed orders only; cancelled orders never count
  as sales), orders by status, recent orders, customer list, collected payments.
- **Responsive UI** with loading and error states.

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python, Django 5, Django REST Framework, token authentication, django-cors-headers |
| Frontend | React 18, Vite, React Router DOM, Context API, Fetch API, plain CSS |
| Database | SQLite (development) / PostgreSQL (production via `DATABASE_URL`) |

## Project Structure

```
module-31-restaurant-management/
├── backend/
│   ├── config/            # Django settings, root URLs, WSGI/ASGI
│   ├── restaurant/        # Models, serializers, views, permissions, tests,
│   │   ├── migrations/    #   admin, seed_demo management command
│   │   └── management/commands/seed_demo.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/    # Navbar, ProtectedRoute, loading/error states
│   │   ├── context/       # AuthContext, CartContext
│   │   └── pages/         # Home, Menu, FoodDetails, Cart, Checkout, Orders,
│   │                      # OrderDetails, Auth, Profile, Admin
│   ├── package.json
│   └── .env.example
├── docs/
│   └── DEMO_AND_SCREENSHOTS.md
└── README.md
```

## Setup Instructions

### Prerequisites
- Python 3.10+ and Node.js 18+ (with npm)

### 1. Backend (Django API)

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo        # demo users + menu + tables (local only)
python manage.py runserver        # API at http://127.0.0.1:8000/api/
```

Optional: copy `backend/.env.example` values into your environment
(`DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS`,
`CORS_ALLOWED_ORIGINS`, `DATABASE_URL`).

Run the backend tests:

```bash
python manage.py test restaurant
```

### 2. Frontend (React)

```bash
cd frontend
npm install
# optional: create .env with VITE_API_URL=http://127.0.0.1:8000/api
npm run dev                       # app at http://127.0.0.1:5173/
```

Production build: `npm run build` (output in `frontend/dist/`).

### Demo accounts (LOCAL development only — never deploy with these)

Created by `python manage.py seed_demo`:

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `Admin@12345` |
| Staff | `staff` | `Staff@12345` |
| Customer | `customer` | `Customer@12345` |

Alternatively create your own admin with `python manage.py createsuperuser`
(superusers automatically get the admin role), and register customers from the UI.

## API Endpoints

Base URL: `http://127.0.0.1:8000/api/` — send `Authorization: Token <token>` for protected endpoints.

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/register/` | Register customer | Public |
| POST | `/login/` | Login (username or email) | Public |
| POST | `/logout/` | Logout (deletes token) | Authenticated |
| GET/PATCH | `/profile/` | View/update own profile | Authenticated |
| GET | `/categories/` | List categories | Public |
| POST/PUT/DELETE | `/categories/`, `/categories/<id>/` | Manage categories | Admin |
| GET | `/foods/?search=&category=` | List/search/filter foods | Public (available only) |
| GET | `/foods/<id>/` | Food details | Public |
| POST/PUT/PATCH/DELETE | `/foods/`, `/foods/<id>/` | Manage foods / availability | Admin |
| GET | `/tables/` | List tables | Public |
| POST/PUT/DELETE | `/tables/`, `/tables/<id>/` | Manage tables | Admin |
| GET/POST/DELETE | `/cart/` | View cart / add item / clear cart | Authenticated |
| PATCH/DELETE | `/cart/items/<id>/` | Update quantity / remove item | Owner |
| POST | `/orders/` | Place order from cart (`table`, `notes` optional) | Authenticated |
| GET | `/orders/`, `/orders/<id>/` | Own orders (admin/staff: all) | Authenticated |
| PATCH | `/orders/<id>/status/` | Update order status | Admin/Staff |
| POST | `/orders/<id>/cancel/` | Cancel own pending order | Owner |
| GET | `/bills/`, `/bills/<id>/` | View bills | Owner / Admin / Staff |
| POST | `/bills/generate/` | Generate bill for an order | Admin |
| PATCH | `/bills/<id>/` | Set payment method/status | Admin |
| GET | `/dashboard/` | Dashboard statistics | Admin |
| GET | `/customers/` | Customer list with order counts | Admin |

## Business Rules Implemented

1. Only authenticated users can place orders.
2. Only admins manage categories, foods, and tables.
3. Unavailable foods cannot be viewed by customers or added to a cart/ordered.
4. Customers can only view/cancel their own orders; admins see all orders.
5. Order and cart totals are calculated on the backend; food name and unit price
   are stored on each order item at purchase time.
6. Quantities must be greater than zero; empty carts cannot be ordered.
7. Customers cannot change order status.
8. Cancelled orders are excluded from sales totals.

## Deployment Instructions

This project is not deployed yet; the steps below describe a standard deployment
(e.g. backend on Render/Railway, frontend on Vercel/Netlify). Any equivalent
hosts work the same way.

### Backend (Render / Railway style)
1. Create a PostgreSQL database on the host and copy its connection URL.
2. Create a web service from this repository, root directory `backend/`.
3. Build command: `pip install -r requirements.txt && python manage.py migrate`
   (also install `psycopg[binary]` and `gunicorn` — see commented lines in
   `requirements.txt`).
4. Start command: `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT`
5. Environment variables:
   - `DJANGO_SECRET_KEY` — a long random secret (never commit it)
   - `DJANGO_DEBUG=False`
   - `DJANGO_ALLOWED_HOSTS=<your-backend-domain>`
   - `DATABASE_URL=<postgres connection URL>`
   - `CORS_ALLOWED_ORIGINS=https://<your-frontend-domain>`
6. Run `python manage.py collectstatic` and serve static files (e.g. WhiteNoise)
   and configure media storage for uploaded food images if you use uploads
   (the `image_url` field avoids this need).
7. Create a real admin with `createsuperuser`. **Do not run `seed_demo` with
   demo passwords in production.**

### Frontend (Vercel / Netlify style)
1. Import the repository, root directory `frontend/`.
2. Build command: `npm run build`; output directory: `dist`.
3. Environment variable: `VITE_API_URL=https://<your-backend-domain>/api`
4. Add an SPA fallback/rewrite so all routes serve `index.html`
   (Netlify: `/* /index.html 200`; Vercel: framework preset "Vite" handles it).

## Screenshots

Screenshots captured from the running application are in the
[`screenshots/`](screenshots/) folder (home, menu search, food details, login,
cart, checkout, order tracking/bill, my orders, admin dashboard, food/category
management, order management, billing, and a mobile-width menu). See
[`docs/DEMO_AND_SCREENSHOTS.md`](docs/DEMO_AND_SCREENSHOTS.md) for how they were
captured and how to re-capture them.

![Home page](screenshots/01-home.png)
![Menu page](screenshots/02-menu.png)
![Admin dashboard](screenshots/08-admin-dashboard.png)

## Project Demonstration

A short demo script/storyboard (what to click, in what order, and what to say)
is provided in [`docs/DEMO_AND_SCREENSHOTS.md`](docs/DEMO_AND_SCREENSHOTS.md).
Record it with any screen recorder while running the app locally or after deployment.

## Security Notes

- Passwords are hashed by Django; API access uses token authentication.
- Secrets come from environment variables; `.env` files, `db.sqlite3`,
  `node_modules/`, virtualenvs and build output are git-ignored.
- Never commit real passwords, secret keys, or database credentials.
