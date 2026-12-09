This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Reservation management

Customer reservations and the administrator dashboard use the same SQLite database configured in `prisma/schema.prisma` (`prisma/dev.db`). To apply the current schema, preserve/backfill existing reservations, and provision the administrator account from environment variables, run:

```bash
npm run db:setup
```

This setup does not clear reservation, customer, service, or payment records. Configure `ADMIN_SESSION_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `.env.local` before provisioning the admin account. Keep `.env.local` private and use unique production credentials.

Run the site with `npm run dev`. Customers submit and check reservations at `/book`; administrators sign in at `/admin/login` and manage reservations at `/admin/dashboard`. Reservation status updates are shared through SQLite and refreshed automatically on both sides. A date/time slot accepts one active reservation; rejected, cancelled, and completed reservations release the slot.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
