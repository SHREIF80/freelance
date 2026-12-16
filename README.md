# Shreif Elsaid — Freelancing Course & 1-to-1 Training Platform

Arabic-first RTL personal website and individual booking platform for **Eng. Shreif Elsaid (شريف السعيد)** featuring three independent 1-to-1 services (`Freelancing Consultation`, `Freelancing Essentials`, `Freelancing Professional`), upgrade discount policy, Firestore persistence, protected instructor dashboard (`/admin`), and real server-side email notifications.

## Environment Variables

Configure these in your environment or AI Studio Secrets panel (never commit secrets):

- `NOTIFICATION_EMAIL`: Destination email address for application alerts (defaults to `shreif.said2016@gmail.com`).
- **Option A (Resend)**:
  - `RESEND_API_KEY`: Your Resend API key.
  - `SMTP_FROM`: Verified sender address (e.g. `Shreif Elsaid <notifications@yourdomain.com>`).
- **Option B (SMTP / Nodemailer)**:
  - `SMTP_HOST`, `SMTP_PORT` (`465`), `SMTP_SECURE` (`true`), `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`.

## Local Development & Production

```bash
npm install
npm run dev      # Starts Express + Vite middleware on port 3000
npm run build    # Builds frontend into dist/
npm run start    # Runs server.ts serving dist/ and /api/*
```

## Instructor Admin Dashboard

Visit `/admin` (or click **لوحة تحكم المدرب** in the footer) and sign in with the authorized Google account (`shreif.said2016@gmail.com`) to:
- View, search, and filter all applications by service, status, and experience level.
- Update application statuses, private notes, and verify/approve upgrade discounts (`-$10` / `-$20`).
- Edit course modules, pricing, payment account details (`InstaPay`, `Vodafone Cash`, `Bank Transfer`), and contact/social links live.
