# Rock of Ages Christian School

A school management and landing page project for Rock of Ages Christian School. The repository includes a static front-end with role-based dashboards and an Express + Prisma backend scaffold for authentication, student management, and payment tracking.

## What is included

- `index.html` — homepage with school information, stats, events, news, gallery, and contact section.
- `auth.html` — login page for different roles.
- `admin_dashboard.html` — admin dashboard for student management.
- `teacher_dashboard.html` — teacher dashboard view.
- `bursar_portal.html` — bursar portal for payment and outstanding fee tracking.
- `assets/` — CSS and JavaScript assets:
  - `assets/styles.css` — shared styling.
  - `assets/db.js` — client-side IndexedDB helper for users, students, and payments.
  - `assets/app.js` — front-end logic for auth, dashboard rendering, and form handling.
- `server.js` — Node.js + Express backend with Prisma support.
- `prisma/schema.prisma` — Prisma schema for users, students, and payments.

## Features

- Role-based login for `admin`, `teacher`, and `bursar`.
- IndexedDB persistence for users, students, and payments in the browser.
- Dynamic student list rendering for admin and teacher dashboards.
- Payment listing and outstanding balances for bursar view.
- Landing page gallery with Unsplash image cards.
- Backend API scaffold with Prisma models and seeded defaults.

## Quick start

### 1. Install dependencies

This project is configured with Yarn 4, but you can also use npm if yarn is not available.

```bash
cd "c:\Users\HP\Documents\SMS-rock-of-ages"
# with yarn
yarn install

# or with npm
npm install
```

### 2. Generate Prisma client

```bash
yarn prisma:generate
# or
npm run prisma:generate
```

### 3. Run the backend server

```bash
yarn dev
# or
npm run dev
```

The server should start on `http://localhost:4000`.

### 4. Open the app

Open `index.html` in your browser for the landing page, or use the backend server and navigate to:

- `http://localhost:4000/auth.html`
- `http://localhost:4000/admin_dashboard.html`
- `http://localhost:4000/teacher_dashboard.html`
- `http://localhost:4000/bursar_portal.html`

## Default demo credentials

- Admin: `admin` / `admin`
- Teacher: `teacher` / `teacher`
- Bursar: `bursar` / `bursar`

## Backend API endpoints

The Express server exposes the following routes:

- `POST /api/auth/login` — login with `username` and `password`
- `GET /api/users/:username` — fetch user data
- `GET /api/students` — list students
- `GET /api/students/:id` — get a student by id
- `POST /api/students` — create a student
- `PUT /api/students/:id` — update a student
- `DELETE /api/students/:id` — delete a student
- `GET /api/payments` — list payments
- `POST /api/payments` — create a payment

## Notes

- The front-end is currently built as static HTML pages with vanilla JavaScript.
- Client-side persistence uses IndexedDB for the school data store.
- The backend scaffold includes Prisma seed logic for default users, students, and payments.

## Troubleshooting

- If `yarn` is not installed, use `npm install` and `npm run ...` commands.
- If Prisma reports a missing database, ensure your environment and `prisma/schema.prisma` are configured correctly, then run `yarn prisma migrate dev` or `npm run prisma:migrate`.

## Using Online Prisma / Remote Database

This project uses `DATABASE_URL` from `.env` to connect Prisma to your database.

1. Create or update `.env` with your remote connection string:

   - PostgreSQL / Neon / Supabase:
     ```bash
     DATABASE_URL="postgresql://username:password@host:5432/dbname?schema=public"
     ```
   - MySQL / PlanetScale:
     ```bash
     DATABASE_URL="mysql://username:password@host:3306/dbname"
     ```

2. Update `prisma/schema.prisma` if you switch from SQLite:
   - `provider = "sqlite"` → `provider = "postgresql"` or `provider = "mysql"`

3. Run Prisma CLI:

   ```bash
   yarn prisma generate
   yarn prisma db push
   # or, if you need migrations:
   yarn prisma migrate dev
   ```

4. Start the server as usual:

   ```bash
   yarn dev
   ```

If you want to keep local development and also use an online database, keep `.env` local and set the remote URL only on your deployment environment. `.env.example` now includes placeholders for both local and remote Prisma URLs.

## License

This repository is provided as-is for educational and demo purposes.
