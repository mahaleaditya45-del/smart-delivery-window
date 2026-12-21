# Smart Delivery Window

> **Innovation Challenge Prototype** — A full-stack quick-commerce web application demonstrating how voluntary flexible delivery windows allow platforms to match compatible customer orders, share delivery routes, reduce unnecessary rider trips, and lower delivery costs.
>
> *Disclaimer: This is an independent hackathon prototype and is **not** an official Swiggy system. All fees, tariffs, rider assignments, and tracking events are illustrative simulations.*

---

## Key Features

- **Modern Quick-Commerce Storefront**: Responsive React + Vite + Tailwind CSS UI featuring **29 realistic Indian grocery products** across **9 categories**, live search, category filtering, sorting, and inline quantity selectors.
- **Two-Customer Simulation Switcher**: Switch instantly between **Customer A** (initial cart: **₹45**) and **Customer B** (initial cart: **₹54**) with independent carts, orders, bills, and tracking timelines.
- **Strict Customer Privacy**: Matched customers share **only** the delivery route. Product lists, phone numbers, street addresses, and bills are never exposed to the other customer.
- **6-Condition Order Matching Engine** (`server/services/matchingEngine.js`):
  1. Same delivery zone
  2. Same fulfilment store
  3. Compatible delivery windows
  4. Combined product value ≥ ₹99
  5. Rider capacity available
  6. Feasible shared route & window constraints
- **Duplicate-Match Safety**: Atomic lock guard in both MongoDB (`findOneAndUpdate` + unique compound index on `Match`) and the in-memory store prevents an order from ever being matched twice.
- **Integer-Paise Dynamic Pricing Engine** (`server/services/pricingEngine.js`):
  - Normal individual delivery fee: **₹30** (`3000` paise)
  - Handling fee: **₹9** per customer (`900` paise)
  - Small-cart fee: **₹30** (`3000` paise) when individual subtotal `< ₹99`
  - **Threshold 1 (₹99 – ₹148.99 combined)**: Shared delivery fee **₹15** (**₹7.50** each), small-cart fee waived, handling fee ₹9 each
  - **Threshold 2 (₹149+ combined)**: **FREE delivery (₹0)** for both, small-cart fee waived, handling fee ₹9 each
  - **Below ₹99**: Matching ineligible; normal individual fees apply
- **Transparent No-Match Fallback**: Customers explicitly choose **Automatic Fallback** or **Manual Confirmation** (proceed with normal charges or cancel & remove from pool) upfront at checkout.
- **Interactive Matching Simulator & Demo Analytics Dashboard**: Judge-facing console with KPI cards, Recharts cost-impact & tier-breakdown charts, and **7 live preset scenarios** evaluated directly by the real backend matching & pricing engines.
- **7-Step Simulated Order Tracking**: Order Placed → Searching → Compatible Order Found → Orders Matched → Rider Assigned → Out for Delivery → Delivered.
- **Dual Persistence Mode**: Connects to **MongoDB Atlas** via Mongoose whenever `MONGODB_URI` is configured, and gracefully falls back to a seeded in-memory demo store for instant offline/local demos.
- **Vercel-Ready Serverless Architecture**: Single-repo setup using `vercel.json` and `api/index.js` serverless entry point (no continuously running Express process needed on Vercel).

---

## Verified Mathematical Examples

| Scenario | Customer A | Customer B | Combined | Tier | Normal Combined | Matched Combined | Total Savings |
| --- | :---: | :---: | :---: | --- | :---: | :---: | :---: |
| **Example 1** | ₹45 | ₹54 | **₹99** | Shared ₹15 (₹7.50 each) | ₹237 (₹114 + ₹123) | **₹132** (₹61.50 + ₹70.50) | **₹105** |
| **Example 2** | ₹100 | ₹60 | **₹160** | Free Delivery (₹0) | ₹268 (₹139 + ₹129) | **₹178** (₹109 + ₹69) | **₹90** |
| **Example 3** | ₹40 | ₹50 | **₹90** | Ineligible (< ₹99) | ₹228 (₹109 + ₹119) | ₹228 (No match) | **₹0** |

*Threshold eligibility is always calculated using product subtotals only, never final bills.*

---

## Project Structure

```text
smart-delivery-window/
├── api/
│   └── index.js                  # Vercel serverless function entry point
├── server/
│   ├── app.js                    # Express app (CORS, routes, error handling)
│   ├── local.js                  # Local standalone server (port 5000)
│   ├── config/
│   │   ├── constants.js          # Zones, stores, windows, paise pricing rules
│   │   └── db.js                 # Cached Mongoose Atlas connection
│   ├── models/                   # User, Product, Cart, Order, Match schemas
│   ├── services/
│   │   ├── pricingEngine.js      # Integer-paise dynamic pricing engine
│   │   ├── matchingEngine.js     # 6-condition matching engine
│   │   └── dataStore.js          # MongoDB + in-memory fallback repository
│   ├── controllers/              # Product, Customer, Cart, Order, Matching, Pricing, Dashboard
│   ├── routes/index.js           # All REST API routes under /api/*
│   ├── middleware/errorHandler.js
│   ├── data/seedData.js          # 29 Indian grocery items, Customers A & B, 7 simulator scenarios
│   ├── scripts/seed.js           # MongoDB Atlas seeding script
│   └── tests/engine.test.js      # Automated unit & lock verification tests
├── src/
│   ├── components/               # Layout, ProductCard, EligibilityBanner, MatchCheckVisualizer, PriceBreakdownCard
│   ├── context/AppContext.jsx    # Customer switcher, cart sync, toasts
│   ├── pages/                    # Home, Shop, Cart, Checkout, SmartWindow, Orders, Dashboard, Profile
│   ├── services/api.js           # REST API client
│   └── utils/format.js           # INR paise formatting & helpers
├── vercel.json                   # Vercel SPA + /api serverless rewrite rules
├── .env.example                  # Safe environment variable template
└── package.json
```

---

## Local Development Setup

### Prerequisites
- **Node.js 18+** and **npm**
- *(Optional)* A **MongoDB Atlas** free cluster URI (if omitted locally, the app automatically runs with the pre-seeded in-memory demo store!)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
```bash
cp .env.example .env
```
Edit `.env` and add your `MONGODB_URI` if using MongoDB Atlas. Never commit `.env` to Git.

### 3. (Optional) Seed MongoDB Atlas
```bash
npm run seed
```

### 4. Run Tests
Verify all 3 mathematical examples, all 7 simulator scenarios, threshold boundaries, seed carts (₹45 / ₹54), and duplicate-match locking:
```bash
npm test
```

### 5. Start Frontend + Backend Together
```bash
npm run dev
```
- Frontend (Vite): `http://localhost:5173`
- Backend API (Express): `http://localhost:5000/api/health`

*(Vite automatically proxies `/api/*` requests to `http://localhost:5000`.)*

---

## REST API Reference

| Group | Method | Endpoint | Description |
| --- | :---: | --- | --- |
| **Health** | `GET` | `/api/health` | Service health & active database mode |
| **Meta** | `GET` | `/api/meta` | Zones, stores, windows, pricing rules, disclaimer |
| **Demo** | `POST` | `/api/demo/reset` | Resets demo orders/matches & restores ₹45 / ₹54 carts |
| **Products** | `GET` | `/api/products` | List products (`?search=&category=&sort=`) |
| **Products** | `GET` | `/api/products/categories` | List all 9 categories with item counts |
| **Products** | `GET` | `/api/products/:id` | Single product details |
| **Customers** | `GET` | `/api/customers` | List Customer A & Customer B |
| **Customers** | `GET` | `/api/customers/:id` | Single customer profile |
| **Cart** | `GET` | `/api/cart/:customerId` | Cart items, normal bill & privacy-safe eligibility preview |
| **Cart** | `POST` | `/api/cart/:customerId/items` | Add item (`{ productId, quantity }`) |
| **Cart** | `PATCH` | `/api/cart/:customerId/items/:productId` | Update item quantity (`{ quantity }`) |
| **Cart** | `DELETE` | `/api/cart/:customerId/items/:productId` | Remove item from cart |
| **Cart** | `DELETE` | `/api/cart/:customerId` | Clear entire cart |
| **Orders** | `POST` | `/api/orders` | Place order & automatically trigger matching engine |
| **Orders** | `GET` | `/api/orders/customer/:customerId` | Customer's private order history |
| **Orders** | `GET` | `/api/orders/:id` | Single order details |
| **Orders** | `PATCH` | `/api/orders/:id/status` | Advance simulated tracking status |
| **Orders** | `POST` | `/api/orders/:id/fallback` | Apply manual fallback (`proceed_normal` / `cancel`) |
| **Matching** | `GET` | `/api/matching/pending` | Anonymized waiting order pool |
| **Matching** | `GET` | `/api/matching/scenarios` | Returns all 7 simulator scenarios |
| **Matching** | `POST` | `/api/matching/simulate` | Runs real 6-condition engine without DB mutation |
| **Matching** | `POST` | `/api/matching/run` | Runs matching against pending orders |
| **Matching** | `GET` | `/api/matching/:matchId` | Retrieve stored match record |
| **Pricing** | `POST` | `/api/pricing/calculate` | Dynamic two-threshold paise-exact pricing breakdown |
| **Dashboard** | `GET` | `/api/dashboard/analytics` | Live KPIs, chart datasets & recent stored matches |

---

## Deploying to Vercel + MongoDB Atlas

1. **Create a MongoDB Atlas Cluster**
   - Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
   - Add a database user and allow network access (`0.0.0.0/0` for Vercel serverless dynamic IPs).
   - Copy the connection string (`mongodb+srv://...`).

2. **Push Code to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial Smart Delivery Window full-stack prototype"
   git branch -M main
   git remote add origin <your-github-repo-url>
   git push -u origin main
   ```
   *(Confirm `.env` is ignored by `.gitignore`.)*

3. **Import into Vercel**
   - Go to [Vercel](https://vercel.com) → **Add New Project** → import your GitHub repository.
   - Framework Preset: **Vite** (detected automatically via `vercel.json`).
   - Build Command: `npm run build`
   - Output Directory: `dist`

4. **Add Environment Variables in Vercel**
   - `MONGODB_URI` = your MongoDB Atlas URI
   - `MONGODB_DB_NAME` = `smart_delivery_window`
   - `REQUIRE_MONGODB` = `true`
   - `CORS_ORIGINS` = `https://<your-vercel-domain>.vercel.app`
   - `VITE_API_BASE_URL` = `/api`

5. **Deploy & Verify**
   - Click **Deploy**.
   - Visit `https://<your-vercel-domain>.vercel.app/api/health` and confirm `"databaseMode": "mongodb"`.
   - The app automatically seeds the 29 products, Customer A & Customer B, initial carts (₹45 / ₹54), and 2 historical demo matches on first request!

---

## Quick Hackathon Judge Demo Walkthrough

1. Open **Home** — show the quick-commerce storefront and live ₹99 / ₹149 eligibility banner.
2. Confirm **Customer A** is active → open **My Cart** (₹45 pre-loaded) → **Proceed to Checkout** → choose **Smart Delivery Window (`4 PM – 6 PM`)** → place order.
3. Switch header account toggle to **Customer B** → open **My Cart** (₹54 pre-loaded) → see the live pool notice showing ₹99 threshold reached!
4. Checkout as **Customer B** with the same **Campus Zone 1**, **Store A**, and **`4 PM – 6 PM`** window → watch the live **6-condition match check** confirm **₹15 Shared Delivery (₹7.50 each)** and **₹105 combined savings**!
5. Open **My Orders** and toggle between Customer A and Customer B to prove strict privacy (separate order IDs, sealed items, private bills) and advance the **7-step simulated tracking**.
6. Open **Demo Dashboard** to show updated real-time KPIs & charts, then run all **7 preset simulator scenarios** live!
