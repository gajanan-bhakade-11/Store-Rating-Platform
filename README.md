# Store Ratings Platform

A role-based store rating application built for the FullStack Intern Coding Challenge V1.1.

## Stack
- Frontend: React + Vite
- Backend: Node.js + Express
- Database: PostgreSQL
- Authentication: JWT + bcrypt
- Roles: SYSTEM_ADMIN, NORMAL_USER, STORE_OWNER

## Features mapped to the brief
- One login endpoint and one login page for all roles; role-based routing/navigation.
- Public normal-user signup.
- Admin dashboard counts: users, stores, submitted ratings.
- Admin can create stores, normal users, admins, and store-owner accounts.
- Admin store listing includes name, email, address, average rating.
- Admin user listing includes name, email, address, role; filters and sorting.
- Admin can view user details; store-owner detail includes store average rating.
- Normal users can browse/search stores, see overall and own rating, submit/update 1–5 ratings.
- Store owners see their store average and users who rated their store.
- Authenticated users can change password.
- Tables support ascending/descending sorting by clicking a column heading.
- Server-side validation and role authorization.

## Prerequisites
- Node.js 18+
- PostgreSQL 14+

## Setup
1. Create a PostgreSQL database:
   ```sql
   CREATE DATABASE store_ratings;
   ```
2. Backend:
   ```bash
   cd backend
   cp .env.example .env
   # Set DATABASE_URL and JWT_SECRET in .env
   npm install
   npm run db:setup
   npm run seed
   npm run dev
   ```
3. Frontend (new terminal):
   ```bash
   cd frontend
   npm install
   cp .env.example .env
   npm run dev
   ```
4. Open http://localhost:5173

## Render deployment

- Backend service (root directory `backend`): build with `npm ci` and start with `npm start`. Set `DATABASE_URL`, `JWT_SECRET`, and `CLIENT_ORIGIN` to your frontend origin (for example, `https://store-rating-platform-frontend-815w.onrender.com`). To bootstrap the first administrator, also set `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` in Render; the password must be 8–16 characters with an uppercase letter and special character. If the email already belongs to your account, the password must match that account and it will be promoted; otherwise a new administrator is created. Startup does not change an existing administrator's password. Remove the initial-admin variables after the first successful creation. Startup also creates missing tables and adds a demo store only when the database has no stores.
- Frontend static site (root directory `frontend`): build with `npm ci && npm run build`, publish `dist`, and set `VITE_API_URL` to the backend API URL ending in `/api` (for example, `https://store-rating-platform-backend-xov9.onrender.com/api`).

## Local development seed accounts

These are created by `npm run seed` for local development. Do not run that command in production; it uses published default passwords.

The seed script creates:
- Admin: `admin@example.com` / `Admin@123`
- Store owner: `owner@example.com` / `Owner@123`
- Normal user: `user@example.com` / `User@123`

Change these passwords after first login. Seed is safe to rerun (it upserts by email).

## API overview
- `POST /api/auth/signup` — public normal-user signup
- `POST /api/auth/login` — shared login for all roles
- `GET /api/auth/me` — current account
- `PATCH /api/auth/password` — change password
- Admin: `/api/admin/dashboard`, `/api/admin/stores`, `/api/admin/users`
- Normal user: `GET /api/stores`, `POST /api/stores/:storeId/ratings`
- Store owner: `GET /api/owner/dashboard`

All protected endpoints require `Authorization: Bearer <token>`.

## Notes
- Average ratings are calculated from submitted ratings, not stored as manually editable values.
- One rating per user/store is enforced by a database unique constraint; a later submission updates it.
- The PDF does not specify store-owner signup. Store-owner accounts are created by the administrator and linked to a store.
- Creating a store-owner account requires valid store details; the owner and store are created together.
- Name validation is 20–60 characters, address max 400 characters, password 8–16 characters with at least one uppercase and one special character, and email is validated.
- This is a complete starter implementation, but deployment-specific configuration, testing against your local PostgreSQL instance, and security review should be completed before production use.
