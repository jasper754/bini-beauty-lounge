# BINI's Beauty Lounge

A Next.js reservation and customer management system for BINI's Beauty Lounge. It includes customer booking, account login, an appointment dashboard, and an administrator dashboard backed by SQLite and Prisma.

## Features

- Customer registration and login
- Customer appointment booking and appointment status lookup
- Administrator login and dashboard
- Appointment, customer, service, staff, and payment management
- SQLite database persistence
- Optional Google OAuth sign-in

## Requirements

- Windows 10 or Windows 11
- Node.js 20 or newer (Node.js 22 is recommended)
- npm 10 or newer
- Microsoft Visual C++ Build Tools may be required if Prisma needs to compile a native dependency

Check the installed versions:

```powershell
node --version
npm --version
```

## First-time setup

### 1. Open the project

```powershell
cd D:\path\to\bini-beauty-lounge
```

### 2. Install dependencies

```powershell
npm install
```

For a clean install that uses only the committed dependency versions:

```powershell
npm ci
```

### 3. Create the local environment file

Create `.env.local` in the project root if it does not exist, or copy the example:

```powershell
Copy-Item .env.example .env.local
```

Edit `.env.local` and set real values:

```dotenv
# Required for signed-in customer and administrator sessions
ADMIN_SESSION_SECRET=replace-with-a-long-random-secret

# Administrator account created by npm run db:setup
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace-with-a-strong-password

# Local application URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
APP_URL=http://localhost:3000

# Optional Google OAuth settings
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Optional email settings
RESEND_API_KEY=
EMAIL_FROM=
```

Generate a strong session secret with PowerShell:

```powershell
[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
```

Do not commit `.env.local` or any real passwords, API keys, or OAuth secrets.

### 4. Initialize the database

Stop the development server before database setup. Then run:

```powershell
npm run db:setup
```

This command:

- Applies the Prisma schema to `prisma/dev.db`
- Backfills reservation codes and reservation slots
- Creates or updates the administrator account from `.env.local`
- Seeds the initial services and staff data when needed

The setup preserves existing reservations and customer records.

## Run the system

Start the development server:

```powershell
npm run dev
```

Open:

- Home: http://localhost:3000
- Booking: http://localhost:3000/book
- Customer login: http://localhost:3000/login
- Administrator login: http://localhost:3000/admin/login
- Administrator dashboard: http://localhost:3000/admin/dashboard

Customers who select **Book Your Appointment** before logging in are redirected to `/login?next=/book`. After a successful customer login, the system returns them directly to the appointment booking page.

Press `Ctrl+C` in the terminal to stop the server.

## Administrator account

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env.local`, then run `npm run db:setup`. Use those values at `/admin/login`.

To change the administrator password later:

1. Update `ADMIN_PASSWORD` in `.env.local`.
2. Stop the Next.js server.
3. Run `npm run db:setup`.

## Google sign-in

Google sign-in is optional. To enable it:

1. Create a Google OAuth 2.0 client of type **Web application**.
2. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env.local`.
3. Set `NEXT_PUBLIC_APP_URL=http://localhost:3000` for local development.
4. Register this exact authorized redirect URI:

```text
http://localhost:3000/api/auth/google/callback
```

For a deployed system, use the deployed HTTPS origin instead, for example:

```text
https://your-domain.example/api/auth/google/callback
```

## Database commands

```powershell
# Apply schema and regenerate Prisma Client
npm run db:push

# Backfill reservation codes and slots
npm run db:backfill-reservations

# Create or update the administrator account
npm run db:seed

# Run all database setup steps
npm run db:setup
```

Stop `npm run dev` before running `db:push`, `db:setup`, or `db:seed`.

The SQLite database is stored at:

```text
prisma/dev.db
```

## Build and verify

Run the linter:

```powershell
npm run lint
```

Create a production build:

```powershell
npm run build
```

Start the production build:

```powershell
npm run start
```

The production server should be run from the same project directory and requires `.env.local` or equivalent deployment environment variables.

## Common Windows issues

### Port 3000 is already in use

Stop the existing process, or start Next.js on another port:

```powershell
npm run dev -- --port 3001
```

If a Next.js server is already running, use `http://localhost:3001` and update `NEXT_PUBLIC_APP_URL` and `APP_URL` accordingly.

### Prisma is busy or cannot replace files

Stop every running Next.js process first, then rerun:

```powershell
npm run db:setup
```

### Authentication setup error

Confirm that all of these exist in `.env.local`:

```dotenv
ADMIN_SESSION_SECRET=...
ADMIN_EMAIL=...
ADMIN_PASSWORD=...
NEXT_PUBLIC_APP_URL=http://localhost:3000
APP_URL=http://localhost:3000
```

Restart `npm run dev` after changing `.env.local`.

### Google sign-in reports missing setup

Confirm `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `NEXT_PUBLIC_APP_URL` or `APP_URL`. The authorized redirect URI must match exactly.
