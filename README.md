<div align="center">

# ClaimPoint — Smart Lost & Found Management System

**Role-based lost & found platform with local AI-powered claim verification.**

Staff post found items with hidden verification details, users submit claims, and the backend scores every claim automatically using local embeddings — no external AI API costs.

[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?style=flat-square&logo=node.js&logoColor=white)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Drizzle_ORM-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://orm.drizzle.team/)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](./LICENSE)

[**Watch Demo on YouTube**](https://youtu.be/vMFaQN0N8js) · [**Project Overview & Workflow**](./README_PROJECT_OVERVIEW.md)

</div>

---

## Table of Contents

- [What Problem It Solves](#what-problem-it-solves)
- [Main Workflow](#main-workflow)
- [Key Features & Roles](#key-features--roles)
- [Demo & Screenshots](#demo--screenshots)
- [Architecture & Tech Stack](#architecture--tech-stack)
- [Repository Structure](#repository-structure)
- [API Reference](#api-reference)
- [Local AI Matching & Background Jobs](#local-ai-matching--background-jobs)
- [Getting Started](#getting-started)
- [Available Scripts & Verification](#available-scripts--verification)
- [Deployment](#deployment)
- [Security Notes](#security-notes)
- [License](#license)

---

## What Problem It Solves

Campus and organizational lost-and-found desks struggle with fraudulent claims and slow manual verification. ClaimPoint streamlines the process using three core pillars:

1. **Hidden Verification Details**: Staff store private item attributes (`hidden_details`) that are never exposed on public listings.
2. **Local AI Claim Scoring**: Claims are compared against hidden details using a local embedding model (with a lightweight fallback for low-memory hosts) to produce a `match_percentage`.
3. **Role-Based Human Review**: Staff audit scored claims before approving, rejecting, or marking items as collected, triggering automated email updates.

---

## Main Workflow

```text
User / Staff
 ↓
Register & Verify Email via OTP
 ↓
Staff Posts Found Item (Public + Hidden Details)
 ↓
User Browses Items & Submits Claim
 ↓
Local AI Matcher Computes Match Score
 ↓
Staff Reviews & Approves / Rejects / Marks Collected
 ↓
Automated Email Notification Sent to User
```

---

## Key Features & Roles

### Roles
- **`USER`**: Registers with email OTP verification, submits lost reports, browses public found items, and files or manages claims.
- **`STAFF`**: Posts and manages found items (with hidden verification details), views lost reports, and approves, rejects, or marks claims collected.
- **`ADMIN`**: Provisions and updates staff accounts and activates or deactivates user accounts.

### Core Features
- Email OTP verification and automated claim status emails via Nodemailer
- Cloudinary image uploads for found items and lost reports
- Local AI claim verification with deterministic low-memory fallback
- Hourly cleanup cron job for expired pending registrations

---

## Demo & Screenshots

Quick preview:

![ClaimPoint Demo](demo/ClaimPoint-demo.gif)

Full demo video:

[![ClaimPoint Demo Video](https://img.youtube.com/vi/vMFaQN0N8js/0.jpg)](https://youtu.be/vMFaQN0N8js)

_(Click the image above to watch the demo on YouTube. For a deeper walkthrough of roles and workflows, see [README_PROJECT_OVERVIEW.md](./README_PROJECT_OVERVIEW.md).)_

---

## Architecture & Tech Stack

- **Client**: React 19 SPA built with Vite, Tailwind CSS, and Framer Motion, communicating with the API using credentialed cookie requests.
- **Server**: Node.js (ESM) + Express 5 REST API with Drizzle ORM connected to PostgreSQL.
- **Local AI Layer**: `@huggingface/transformers` running `Xenova/all-MiniLM-L6-v2` locally, with a deterministic lexical + character-bigram fallback matcher for 512 MB free tiers.

### Frontend (`client/`)

| Technology    | Version | Purpose                           |
| ------------- | ------- | --------------------------------- |
| React         | 19      | UI rendering                      |
| Vite          | —       | Build tool & dev server           |
| Tailwind CSS  | —       | Utility-first styling             |
| Framer Motion | —       | UI transitions and animations     |

### Backend, Database & Services (`server/`)

| Technology                  | Version | Purpose                                        |
| --------------------------- | ------- | ---------------------------------------------- |
| Node.js (ESM) + Express     | 5       | REST API server                                |
| PostgreSQL + Drizzle ORM    | —       | Relational database & type-safe query builder  |
| JWT (HTTP-only Cookie)      | —       | Session authentication (`token` cookie)        |
| `@huggingface/transformers` | —       | Local embedding generation & cosine similarity |
| Nodemailer                  | —       | OTP verification & claim status emails         |
| Cloudinary                  | —       | Image hosting & uploads                        |

---

## Repository Structure

```text
claimpoint-smart-lost-found/
├── client/
│   ├── vercel.json                       # SPA rewrite config for Vercel
│   ├── vite.config.js
│   ├── package.json
│   └── src/
│       ├── App.jsx
│       ├── components/                   # Modals, Navbar, Footer, ItemCard
│       ├── context/auth.context.jsx      # Auth state provider
│       ├── lib/api.js                    # Credentialed API client
│       ├── pages/                        # Public, User, Staff & Admin views
│       └── services/api.js
├── server/
│   ├── docker-compose.yml                # Local PostgreSQL service
│   ├── drizzle.config.js                 # Drizzle schema & migration config
│   ├── index.js                          # Express app, CORS, trust proxy, health check
│   ├── config/cloudinary.js
│   ├── scripts/seed-admin.js             # Initial admin user seeder
│   ├── services/
│   │   ├── email.js                      # Nodemailer transport
│   │   └── localMatcher.js               # Embedding + lightweight fallback matcher
│   └── src/
│       ├── controllers/                  # Admin, Auth, Item, Staff, User
│       ├── middlewares/                  # Auth, optionalAuth, roleAuth
│       ├── models/                       # Drizzle table definitions
│       ├── routes/                       # Route modules
│       └── utils/                        # Hourly cleanup cron & email templates
├── demo/ClaimPoint-demo.gif
├── docs/
├── CONTRIBUTING.md
├── LICENSE
├── README_PROJECT_OVERVIEW.md
└── package.json
```

---

## API Reference

Base URL: `http://localhost:5000/api`

### Health Check
- `GET /api/health` — Returns `{ status: "ok" }` for uptime monitoring

### Auth — `/api/auth`
- `POST /api/auth/register` — Register account and send OTP email
- `POST /api/auth/login` — Sign in (sets HTTP-only `token` cookie)
- `POST /api/auth/logout` — Clear auth cookie _(auth)_
- `GET /api/auth/verify-email?code=XXXXXX&email=user@example.com` — Verify OTP
- `GET /api/auth/resend-verification-code?email=user@example.com` — Resend OTP
- `GET /api/auth/profile` · `PATCH /api/auth/profile` _(auth)_
- `PUT /api/auth/change-password` _(auth)_

### Public / Optional Auth — `/api/items`
- `GET /api/items/found-items` — Safe public columns for visitors; full rows for staff/admin
- `GET /api/items/found-items/:id`

### User (`USER`) — `/api/user`
- `POST /api/user/lost-reports` · `GET /api/user/lost-reports` · `GET /api/user/lost-reports/:id`
- `PATCH /api/user/lost-reports/:id` · `DELETE /api/user/lost-reports/:id`
- `POST /api/user/claims/:id` — Submit claim for found item `:id` (runs local AI matcher)
- `GET /api/user/claims` · `GET /api/user/claims/:id` · `DELETE /api/user/claims/:id`

### Staff (`STAFF`) — `/api/staff`
- `POST /api/staff/found-items` · `PATCH /api/staff/found-items/:itemId` · `DELETE /api/staff/found-items/:itemId`
- `GET /api/staff/claims` · `GET /api/staff/claims/:claimId` · `PATCH /api/staff/claims/:claimId`
- `GET /api/staff/lost-reports` · `GET /api/staff/lost-reports/:reportId`

### Admin (`ADMIN`) — `/api/admin`
- `POST /api/admin/staffs` · `PATCH /api/admin/staffs/:staffId`
- `GET /api/admin/staffs` · `GET /api/admin/staffs/:staffId`
- `GET /api/admin/users` · `PATCH /api/admin/users/:userId/deactivate` · `PATCH /api/admin/users/:userId/activate`

---

## Local AI Matching & Background Jobs

- When a user calls `POST /api/user/claims/:id`, `server/services/localMatcher.js` loads the item's `hidden_details` from PostgreSQL and compares it against the claim description.
- By default, it runs `feature-extraction` with `Xenova/all-MiniLM-L6-v2` locally and computes cosine similarity to store `match_percentage`.
- **Low-memory fallback:** Set `USE_LIGHTWEIGHT_MATCHER=true` (or if the model cannot load under memory limits) to use the built-in deterministic lexical + character-bigram cosine similarity scorer.
- **Background cleanup:** An hourly cron job deletes expired unverified registrations from `usersPendingTable` (older than 24 hours).

---

## Getting Started

### Prerequisites
- **Node.js** 18+
- **Docker + Docker Compose** (recommended) or **PostgreSQL 14+**

### 1. Clone and Install

```bash
git clone https://github.com/YeaishTurj/claimpoint-smart-lost-found.git
cd claimpoint-smart-lost-found
npm run setup
```

### 2. Configure Environment Variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

- **Server (`server/.env`)**: `NODE_ENV`, `PORT` (`5000`), `CORS_ORIGIN`, `USE_LIGHTWEIGHT_MATCHER`, `DATABASE_URL`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_PORT`, `JWT_SECRET`, `EMAIL_*`, `CLOUDINARY_*`, `ADMIN_*`, `STAFF_DEFAULT_PASSWORD`.
- **Client (`client/.env`)**: `VITE_API_BASE_URL` (`http://localhost:5000`), `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`.

### 3. Database Setup & Seed

```bash
cd server
docker compose up -d
npm run db:push
npm run seed
```

### 4. Run Locally

From the repo root:

```bash
npm run dev
```

- **Frontend:** [http://localhost:5173](http://localhost:5173)
- **Backend:** [http://localhost:5000](http://localhost:5000)

### One Command (Docker)

After creating `server/.env` and `client/.env`:

```bash
npm run bootstrap:docker
```

This installs dependencies, starts PostgreSQL via Docker Compose, pushes the schema, seeds the admin user, and launches both dev servers.

### Default Admin + Staff Password
- Admin is seeded from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env`.
- Newly created staff accounts use `STAFF_DEFAULT_PASSWORD` from `server/.env`.

---

## Available Scripts & Verification

| Command                                | Description                                         |
| -------------------------------------- | --------------------------------------------------- |
| `npm run setup`                        | Install root, server, and client dependencies       |
| `npm run dev`                          | Start server and client concurrently                |
| `npm run build`                        | Build frontend bundle (`client/dist`)               |
| `cd server && npm start`               | Start production server (`node index.js`)           |
| `cd server && npm run db:push`         | Push Drizzle schema to PostgreSQL                   |
| `cd server && npm run db:studio`       | Open Drizzle Studio                                 |
| `cd server && npm run seed`            | Seed initial admin account                          |
| `cd client && npm run lint`            | Run ESLint across frontend source files             |
| `cd client && npm run build`           | Verify production Vite build                        |

---

## Deployment

ClaimPoint deploys cleanly on **Vercel** (frontend) + **Render / Railway** (backend) + **PostgreSQL** (Neon / Supabase / Render):

### Backend (`server/`)
- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `npm start` (`node index.js`)
- **Health Check Path:** `/api/health`
- **Required Env Vars:** `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN=https://<your-frontend>.vercel.app`, `USE_LIGHTWEIGHT_MATCHER=true` (recommended on 512 MB free tier), `EMAIL_*`, `CLOUDINARY_*`, `ADMIN_*`, `STAFF_DEFAULT_PASSWORD`.
- After the first deploy, run `npm run db:push` and `npm run seed` against your production `DATABASE_URL`.

### Frontend (`client/`)
- Both root and `client/vercel.json` include SPA rewrites targeting `client/dist`.
- Set `VITE_API_BASE_URL=https://<your-backend>.onrender.com` (no trailing slash), plus `VITE_CLOUDINARY_CLOUD_NAME` and `VITE_CLOUDINARY_UPLOAD_PRESET`.

---

## Security Notes

- **Secret Protection**: Never commit `server/.env`, `client/.env`, SMTP passwords, JWT secrets, or Cloudinary keys.
- **Cross-Domain Cookie Safety**: JWTs live in HTTP-only cookies (`sameSite: "none"` and `secure: true` in production; `sameSite: "lax"` in dev) with `app.set("trust proxy", 1)` for reverse proxies.
- **Dynamic CORS Allowlist**: Origins are strictly checked against the comma-separated `CORS_ORIGIN` variable.
- **Role & Data Isolation**: `hidden_details` are excluded from public item responses and all admin/staff endpoints enforce middleware role checks server-side.

---

## License

This project is licensed under the [MIT License](./LICENSE).

---

<div align="center">

Built with React · Express · PostgreSQL · Drizzle ORM

</div>
