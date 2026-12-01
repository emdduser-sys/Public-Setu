# PUBLIC SETU — Deployment, Administration & Security Guide

## 1. Architecture Overview
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Leaflet + OpenStreetMap, jsPDF + jspdf-autotable.
- **Backend**: Express (`server.ts`) with private API routes (`/api/team/*`), strict public submission routes (`/api/public/*`), and private disk storage (`storage/private_uploads/`).
- **Database**: PostgreSQL (Cloud SQL) managed via Drizzle ORM (`src/db/schema.ts`) with 19 relational tables and indexes.
- **Authentication**:
  - **Citizen Area**: Zero login required. Citizens submit complaints, waste registrations, feedback, contact messages, and partner enquiries directly.
  - **Team Area**: Firebase Authentication (Google Sign-In) + optional `scrypt` Team Password sessions verified server-side with RBAC (`super_admin`, `admin`, `complaint_manager`, `waste_manager`, `read_only_staff`).

## 2. Environment Variables
Configure secrets in your hosting environment (never commit `.env` files):
- `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` (injected automatically by Cloud SQL).
- `SESSION_SECRET`: Strong random string (32+ chars) used to sign private attachment download URLs and optional password session tokens.
- `INITIAL_ADMIN_PASSCODE` (recommended before public launch): Secret passcode required to claim the initial Super Administrator account.
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL` (optional): Enables live email notifications via Resend.
- `MSG91_AUTH_KEY`, `MSG91_SENDER_ID`, `MSG91_TEMPLATE_ID` (optional): Enables live SMS notifications via MSG91.

## 3. Initial Super Administrator Setup
1. Open `/team` in the browser.
2. When no `super_admin` exists in `team_profiles`, the **Initial Super Administrator Setup** screen is presented.
3. Claim the Super Administrator seat using Google Sign-In or Email + Password (and `INITIAL_ADMIN_PASSCODE` if configured).
4. Once claimed, the bootstrap endpoint locks permanently. Additional team members must be authorised by a Super Administrator or Administrator inside **Team & Password** (`16. Team & Password`).

## 4. Production Build & Start
```bash
npm run build
npm run start
```
Ensure `NODE_ENV=production` is set so Express serves the built `dist/` bundle alongside `/api/*` routes on port `3000` (or `process.env.PORT`).

## 5. Database Backups & Private Storage
- Enable automated daily Cloud SQL PostgreSQL backups and point-in-time recovery in Google Cloud Console.
- Mount persistent storage or object storage backups for `storage/private_uploads/` when deploying to stateless containers.
- Review `audit_logs` and `notifications` regularly inside **17. Activity Logs**.
