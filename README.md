This is a [Next.js](https://nextjs.org) application with an Express/MongoDB authentication API.

## Email verification

Password-based registration sends a one-hour, single-use verification link. Users must verify their email before signing in. Configure the API's SMTP settings in `.env` (and in the deployed API service):

```env
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=
FRONTEND_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Use the SMTP host, port, credentials, and sender address supplied by your email provider. Set `SMTP_SECURE=true` for implicit TLS (usually port 465); port 587 normally uses STARTTLS. Set `FRONTEND_URL` to the public frontend origin in production. Set `NEXT_PUBLIC_API_URL` to the public API origin before building/deploying the frontend. The SMTP credentials are server-only and must not use a `NEXT_PUBLIC_` prefix. If delivery fails, the account remains pending and the user can request another verification email from the sign-in page.

## Google and GitHub sign-in

Create OAuth applications with Google and GitHub, then add these values to the root `.env` file:

```env
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
API_BASE_URL=https://codelearn-z8ow.onrender.com
FRONTEND_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=https://codelearn-z8ow.onrender.com
```

Keep the existing `JWT_SECRET`, `MONGO_URL`, and `PORT` values. Register these callback URLs with each provider:

- Google: `https://codelearn-z8ow.onrender.com/auth/google/callback`
- GitHub: `https://codelearn-z8ow.onrender.com/auth/github/callback`

Restart both the Next.js app and API after updating `.env`. For deployment, use the public HTTPS origins in the environment values and register the matching HTTPS callback URLs.

## Video lesson access codes

Video lessons are unlocked per learning path by entering a code. Keep the codes in the server-only root `.env` file; do not prefix these variables with `NEXT_PUBLIC_` or commit `.env`.

Set one comma-separated list of exactly 50 unique codes for each learning path using the matching names in `.env.example`. The server validates codes without returning the lists to the browser. Restart Next.js after changing the values. A successful code unlocks that path's video lessons for the current page session.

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
