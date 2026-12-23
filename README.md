# BillingHub — Enterprise B2B Billing & Invoice Management Platform (Frontend)

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Ant Design](https://img.shields.io/badge/Ant%20Design-6-0170FE?logo=antdesign&logoColor=white)](https://ant.design/)
[![Docker](https://img.shields.io/badge/Docker-Nginx-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)

The enterprise web dashboard for **BillingHub**, built with **React 19**, **TypeScript**, **Vite 8**, and **Ant Design 6**. It provides an end-to-end management interface for B2B CRM, multi-item subscription workflows, VAT invoicing, PDF/Excel exports, automated dunning monitoring, and role-based access control (RBAC).

- **Live Demo:** https://billinghub.duckdns.org
- **Backend Repository:** https://github.com/huydu17/billing-hub

### Demo Account

| Role | Email | Password |
|---|---|---|
| Demo User (Manager) | `demo@billinghub.vn` | `Demo123@` |

> **Note:** Please avoid modifying core system configurations in the shared demo environment.

---

## Key Features

- **Executive Dashboard:** Real-time KPI cards, monthly revenue analytics, overdue receivable tracking, and subscription status distribution.
- **B2B CRM:** Enterprise customer management, tax info, status workflows, and chronological activity logs.
- **Service Catalog:** Manage recurring/one-time services, default VAT rates, and historical price changes.
- **Multi-Step Subscription Wizard:** Create multi-item B2B subscriptions with billing cycles, automatic price calculation, and status lifecycle controls.
- **Invoicing, Payments & Exports:**
  - Per-item VAT invoice creation, issuance, and partial/full payment reconciliation.
  - 1-to-1 invoice PDF preview/export (`html2pdf.js` & backend OpenPDF sync) and Excel report export (`xlsx`).
  - Manual/scheduled dunning batch trigger with execution result modal.
- **Security & RBAC UI:**
  - JWT authentication with Axios interceptors and automatic silent token refresh.
  - 2FA verification flow, password reset, and avatar/company logo upload (AWS S3).
  - Declarative `PermissionGuard` components and `hasRole` / `hasPermission` helpers matching backend `@PreAuthorize` rules.
  - System audit log viewer and company settings management.

---

## Frontend Architecture & Tech Stack

| Layer | Technology |
|---|---|
| **Framework & Language** | React 19, TypeScript, Vite 8 |
| **UI System** | Ant Design 6, `@ant-design/icons` |
| **Routing & State** | React Router 7, React Context API (`AuthContext`) |
| **Networking** | Axios (centralized interceptors, token refresh queue, error normalization) |
| **Document Export** | `html2pdf.js` (PDF), `xlsx` (Excel spreadsheets) |
| **Serving & Deployment** | Multi-stage Docker build (Node → Nginx Alpine SPA + `/api/` reverse proxy), GitHub Actions CI/CD to AWS EC2 |

---

## Project Structure

```text
billing-hub-fe/
├── .github/workflows/          # CI/CD pipeline (Typecheck/Build -> Docker Hub -> EC2 Deploy)
├── Dockerfile                  # Multi-stage build (Vite build -> Nginx Alpine)
├── nginx.conf                  # SPA fallback & /api/ reverse proxy to backend container
├── package.json
└── src/
    ├── components/             # Reusable UI components & RBAC PermissionGuard
    ├── constants/              # App constants, status badges & route paths
    ├── context/                # AuthContext (JWT state, roles & permissions)
    ├── layouts/                # Responsive DashboardLayout & AuthLayout
    ├── pages/
    │   ├── auth/               # Login, 2FA verify, forgot/reset password
    │   ├── dashboard/          # Analytics & KPI overview
    │   ├── crm/                # Customers & activity timelines
    │   ├── catalog/            # Services & pricing history
    │   ├── billing/            # Subscriptions, invoices, payments & dunning
    │   └── system/             # Users, roles/permissions, audit logs & settings
    ├── services/               # Axios client & modular API services
    ├── types/                  # TypeScript interfaces synced with backend DTOs
    └── utils/                  # Formatters (VND currency, dates) & helpers
```

---

## Getting Started

### Prerequisites
- **Node.js 20+** & **npm**
- Running **BillingHub Backend** (default `http://localhost:8081`)

### 1. Install Dependencies & Configure Environment
```bash
npm install
cp .env.example .env
```

Set the API URL in `.env` (default points to the local backend):
```env
VITE_API_URL=http://localhost:8081
FE_PORT=3000
```

### 2. Run Development Server
```bash
npm run dev
```
The app will be available at `http://localhost:5173`.

### 3. Production Build & Lint
```bash
npm run lint
npm run build
```

### 4. Run with Docker
```bash
docker compose up -d --build
```
The Nginx container serves the production SPA on `http://localhost:3000`.

---

## Author

**Nguyen Huy Du** — Software Engineer (Java / Full-stack)
- GitHub: https://github.com/huydu17
- Email: nguyenhuydu17@gmail.com
