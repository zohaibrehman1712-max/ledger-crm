# Ledger CRM — Multi-Tenant AI Sales Management Platform

A full-stack CRM for sales teams, built so **multiple separate businesses can
safely share one deployment** — each company's data is fully isolated from
every other company's.

- Admins create a business workspace and get a unique invite code
- Employees join that specific business using the code
- Every client, meeting, sale, invoice, quote, and document is scoped to a
  company — no user can ever see or edit another company's data, even if
  they're using the same running app

This is a **responsive web app** — works well on phones, tablets, and
desktop browsers. A dedicated native mobile app can be built later as a
separate project reusing the same backend API.

---

## Stack

- **Frontend:** React 18 + TypeScript + Tailwind CSS + Vite + Recharts
- **Backend:** Node.js + Express
- **Database:** PostgreSQL
- **Auth:** JWT (JSON Web Tokens), bcrypt password hashing
- **AI:** Groq API (OpenAI-compatible chat completions) — each user supplies
  their own personal API key in Settings

---

## How accounts work

There are exactly two roles: **Admin** and **Employee**.

- **Sign up as a business** → you become that business's Administrator, and
  a unique business code (e.g. `F5CA-342E`) is generated. Share this code
  with your team.
- **Sign up to join a business** → enter the code your admin gave you, and
  you're added as an Employee of that specific company. You'll only ever see
  that company's clients, meetings, sales, and pipeline.
- Admins can regenerate the business code anytime from **Company** settings
  if it's ever shared too widely.

Everything below marked **(Admin only)** is invisible to Employee accounts
— it doesn't appear in navigation, and the backend rejects the request even
if someone tries to call the API directly.

---

## Features

**Everyone (Admin + Employee):**
Excel import with duplicate detection, client CRUD with search/filter/sort,
AI client analysis, AI meeting script generator, meeting scheduling,
drag-and-drop sales pipeline, sale confirm/decline workflows, monthly
deposit tracking (MRR/ARR), live analytics dashboard, CSV report export.

**Admin only:**
- **Company settings** — business name, TRN (Tax Registration Number),
  address, and the team invite code
- **Invoices** — create itemized invoices for any client, with tax
  calculated automatically, a running invoice number (`INV-0001`,
  `INV-0002`, ...), status tracking (Draft/Sent/Paid/Overdue/Cancelled),
  and a clean printable page (Print → Save as PDF) that includes your TRN
- **Quotes** — same idea for pre-sale quotes, with one-click "Convert to
  invoice"
- **Documents** — track the company's Trade License plus each employee's
  Visa, Labour Card, or other compliance documents, each with an expiry
  date. Anything expiring within **3 months** shows an amber warning on
  the Documents page and a banner on the Dashboard; anything already past
  its date shows in red

---

## 1. Prerequisites

- Node.js 18+ and npm
- A running PostgreSQL server (local install, Docker, or a hosted service
  like Supabase, Neon, or Railway)
- A free Groq API key from https://console.groq.com/keys (only needed for
  the AI features — everything else works without it)

---

## 2. Set up the database

```bash
createdb crm_db
psql crm_db -f backend/src/db/schema.sql
```

Or, once your `.env` is configured (see below):

```bash
cd backend
npm run db:init
```

Safe to run more than once — it only creates tables that don't exist yet.

---

## 3. Configure and run the backend

```bash
cd backend
cp .env.example .env
```

Edit `.env`:

```
PORT=4000
CLIENT_URL=http://localhost:5173
DATABASE_URL=postgres://USER:PASSWORD@localhost:5432/crm_db
JWT_SECRET=replace_with_a_long_random_string
JWT_EXPIRES_IN=7d
```

Install dependencies and start the API:

```bash
npm install
npm run db:init
npm run dev       # starts on http://localhost:4000
```

Check it's alive: `curl http://localhost:4000/api/health` → `{"status":"ok"}`

---

## 4. Configure and run the frontend

```bash
cd frontend
npm install
npm run dev       # starts on http://localhost:5173
```

If your backend runs somewhere other than `http://localhost:4000/api`,
create `frontend/.env` with:

```
VITE_API_URL=https://your-backend-host/api
```

Open http://localhost:5173 in your browser.

---

## 5. First-time use

1. On the Register page, choose **"I'm setting up a business"**. Fill in
   your name, email, password, and business name (TRN is optional and can
   be added later). You become that business's Administrator.
2. After signing in, go to **Company** in the sidebar (admin-only) and copy
   your team's invite code.
3. Share that code with your team — they register with **"I'm joining a
   business"** and paste it in.
4. Add your Groq API key in **Settings** to enable AI client analysis and
   meeting scripts.
5. Import clients from the **Clients** page, or add them manually.
6. As Admin, try creating an **Invoice** or **Quote** for a client, and add
   a few **Documents** (e.g. your Trade License) to see the expiry
   tracking in action.

---

## Project structure

```
crm-app/
  backend/
    src/
      index.js              Express app entry point
      config/db.js           PostgreSQL connection pool
      middleware/             JWT auth (+ role-based authorize()), Excel upload
      routes/
        auth.routes.js          register-business, register-employee, login
        client.routes.js        clients CRUD + Excel import (company-scoped)
        meeting.routes.js       meetings (company-scoped via client ownership)
        sales.routes.js         sale confirm/decline, pipeline, deposits
        ai.routes.js             AI analysis + meeting script generation
        report.routes.js        dashboard analytics + CSV export
        user.routes.js           profile, Groq key, admin-only team list
        company.routes.js       (admin) business name/TRN/address, join code
        document.routes.js      (admin) trade license / visa / labour card + expiry
        invoice.routes.js       (admin) invoices with computed totals
        quote.routes.js         (admin) quotes + convert-to-invoice
      utils/
        billing.js               server-side line-item total calculation
        excelParser.js           Excel column matching + duplicate detection
        groqClient.js             Groq API wrapper
      db/schema.sql              full Postgres schema (multi-tenant)
  frontend/
    src/
      pages/                    Login, Register, Dashboard, Clients, ClientProfile,
                                Pipeline, Meetings, Reports, Settings,
                                CompanySettings, Documents, Invoices, InvoiceNew,
                                InvoiceDetail, Quotes, QuoteNew, QuoteDetail
      components/               Sidebar, Layout, AdminRoute, ProtectedRoute,
                                LineItemsEditor, modals
      context/AuthContext.tsx   login / registerBusiness / registerEmployee
      api/client.ts              Axios instance with JWT attached automatically
      types/index.ts              Shared TypeScript types
```

---

## How tenant isolation actually works

Every table that stores business data (`clients`, `documents`, `invoices`,
`quotes`, `companies` itself) carries a `company_id` column. Every backend
query filters by `req.user.company_id`, which comes from the signed JWT —
not from anything the client can pass in. Tables like `meetings` and
`sales` that reference a client are checked by joining to `clients` and
confirming the client belongs to the requesting user's company before any
read or write is allowed.

Admin-only routes (`company`, `document`, `invoice`, `quote`) are protected
by an `authorize('admin')` middleware on the backend — so even if an
Employee account tried to call those endpoints directly (bypassing the UI),
the server rejects the request with a 403.

This was verified end-to-end during development: two separately-registered
businesses were confirmed to have zero visibility into each other's
clients, and an Employee account was confirmed unable to access admin-only
endpoints.

---

## Deploying

- **Backend:** any Node host (Render, Railway, Fly.io, an EC2/VPS with PM2 +
  Nginx). Point `DATABASE_URL` at your production Postgres instance and set
  a strong `JWT_SECRET`.
- **Frontend:** any static host (Vercel, Netlify, Cloudflare Pages) — run
  `npm run build` and deploy the `dist/` folder, with `VITE_API_URL` set to
  your backend's public URL.
- The frontend is a responsive web app, so it already works on mobile
  browsers and can be "Added to Home Screen" on iOS/Android.

---

## Reasonable next steps (not built yet)

Email/WhatsApp/SMS notifications, e-signature, accounting software
integration (QuickBooks/Xero), an AI chatbot assistant, predictive
forecasting, multi-language UI, a public developer API, audit log UI, PDF
export beyond the printable invoice/quote pages, file uploads for document
scans, and a native mobile app.
