# AL codelearn

A learning platform (LMS) for programming courses. Learners contact **WhatsApp** to arrange course payment, unlock a course with a one-time access code, watch **YouTube** lessons with rich text notes, track their **progress**, and earn a **certificate** when they finish. Admins build courses from the browser.

```
codelearn/
├── backend/          Express + TypeScript REST API (auth, courses, access codes, progress, certificates)
├── frontend/         Next.js 16 app (the website)
└── docker-compose.yml  local MongoDB
```

---

## How the pieces fit together

```
Browser ──► Next.js (frontend, :3000) ──/api/*──► Express API (backend, :4000) ──► MongoDB
```

* The browser **only ever talks to the frontend**. Next.js forwards every `/api/*` request to the backend (see `rewrites` in `frontend/next.config.ts`).
  That makes the login cookie a normal "first-party" cookie, which is more secure and works in every browser.
* **Authentication** uses [better-auth](https://www.better-auth.com). It runs inside the backend (`backend/src/lib/auth.ts`) under `/api/auth/*`, and the frontend uses its React client (`frontend/lib/auth-client.ts`).
  It supports email + password, Google, and GitHub sign-in, email verification, and password reset.

### The data model

```
Course ──< Module ──< Lesson          (admins create these)
  │
  └──< Enrollment >── User           (created after a redeemed access code, or instantly for free courses)
          │
User ──< LessonProgress              (one per completed lesson → progress %)
User ──< Certificate                 (issued automatically at 100%)
User ──< AccessCode                  (single-use, course-specific code)
```

Each course belongs to a **programming language** (e.g. "JavaScript"). Admins can type any language, so any kind of course can be created.

---

## Getting started (local development)

**You need:** Node.js 20.18+ and Docker (for MongoDB). You can also use a MongoDB Atlas URL instead of Docker.

```bash
# 1. Start MongoDB
docker compose up -d

# 2. Install dependencies for both apps
npm run install:all

# 3. Create your env files, then fill them in
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

In `backend/.env`, set at least:

* `BETTER_AUTH_SECRET`: generate one with `openssl rand -base64 32`

```bash
# 4. Run both apps (two terminals)
npm run dev:backend     # http://localhost:4000
npm run dev:frontend    # http://localhost:3000
```

### Create your admin account and starter courses

1. Open http://localhost:3000/register and sign up. In development, the verification email is **printed in the backend terminal**.
2. Make yourself an admin:
   ```bash
   npm --prefix backend run make-admin -- you@example.com
   ```
3. Sign out and in again. You'll see **Admin** in the sidebar.
4. Optional: load one starter course per language (from the original app):
   ```bash
   npm --prefix backend run seed
   ```

---

## Features

| Area | Where |
| --- | --- |
| Sign up / sign in / Google / GitHub / forgot password | `frontend/app/login`, `register`, `forgot-password`, `reset-password` |
| Dashboard: streak, XP, weekly activity, daily goal, leaderboard, your courses | `frontend/app/dashboard-home.tsx`, API `GET /api/me/dashboard` |
| Course catalog filtered by language and search | `frontend/app/courses` |
| Course page + curriculum + buy / enroll | `frontend/app/courses/[slug]` |
| Lesson player (YouTube video, rich text notes, mark complete, next/previous) | `frontend/app/courses/[slug]/lessons/[lessonId]` |
| WhatsApp contact → one-time access-code redemption | `frontend/app/courses/[slug]`, `backend/src/modules/access-codes` |
| Certificates (static printable template, public verification link) | `frontend/app/certificates` |
| Code Studio practice playground | `frontend/app/learn` |
| Admin: courses, modules, lessons (rich text editor), learners, access codes | `frontend/app/admin`, `backend/src/modules/admin` |

---

## WhatsApp access codes

1. The signed-in learner selects **Get code** on the paid course page; WhatsApp opens to **2347046378687** with the course and account email in the message.
2. The learner reviews and sends the message, then follows the payment instructions in WhatsApp.
3. After confirming payment, an admin issues a single-use code for that learner and course from **Admin → Access codes** and sends it to them.
4. The learner redeems the code on the course page. Codes are tied to the learner's account, stored as hashes, and grant access to one course only. The course's YouTube playlist is then embedded on the page.

WhatsApp does not send messages automatically; the button opens a prefilled message for the learner to send, and an admin verifies payment and sends the access code manually. Add a YouTube playlist URL in the course editor; the private playlist embed is only returned to enrolled learners and admins.

Course prices are stored in **kobo** (₦1 = 100 kobo). Admins type prices in naira, and the API converts them.

---

## Security: what's in place and why

| Protection | Where |
| --- | --- |
| Passwords hashed (scrypt), sessions in httpOnly cookies, OAuth with state + PKCE | better-auth (`backend/src/lib/auth.ts`) |
| Users can't make themselves admin (`role` has `input: false`) | `backend/src/lib/auth.ts` |
| Every input validated with zod; unknown fields rejected | `backend/src/middleware/validate.ts`, `*.schemas.ts` |
| NoSQL injection blocked (`sanitizeFilter`) | `backend/src/config/db.ts`, `lib/query.ts` |
| CSRF: changes only accepted from our own origin | `backend/src/middleware/origin-check.ts` |
| Rate limiting on login and access-code redemption | `backend/src/middleware/rate-limit.ts`, better-auth `rateLimit` |
| Stored XSS: rich text sanitized with an allow-list | `backend/src/lib/sanitize.ts` |
| Only real YouTube video IDs can be embedded | `backend/src/lib/youtube.ts` |
| Paid lessons only served to enrolled users / admins | `backend/src/modules/courses/course.service.ts` |
| One-time course access codes are account-bound, hashed, and rate-limited | `backend/src/modules/access-codes` |
| Security headers (helmet on the API, headers on the site) | `backend/src/app.ts`, `frontend/next.config.ts` |
| Errors never leak stack traces; secrets redacted from logs | `middleware/error-handler.ts`, `lib/logger.ts` |
| Open-redirect safe `?next=` after login | `frontend/lib/safe-redirect.ts` |
| Env vars validated on startup | `backend/src/config/env.ts` |

---

## Useful commands

```bash
npm test                                   # backend tests (in-memory MongoDB)
npm run lint                               # frontend lint + backend type-check
npm run build                              # production builds of both apps
npm --prefix backend run make-admin -- a@b.com [--revoke]
npm --prefix backend run seed
```

---

## Deploying

**Backend** (Render, Railway, a VPS...): build `npm run build`, start `npm start`, and set every variable from `backend/.env.example`:

* `NODE_ENV=production`
* `BETTER_AUTH_URL` and `FRONTEND_URL` = your **frontend** URL (e.g. `https://codelearn.vercel.app`)
* `TRUST_PROXY_HOPS=1` behind a platform proxy
* SMTP settings, so verification and reset emails are actually sent (email verification is required in production)

**Frontend** (Vercel): set `BACKEND_URL` to the backend URL **before building**.

**OAuth callback URLs** (use the frontend domain, because auth is proxied through it):

* Google: `https://<frontend>/api/auth/callback/google`
* GitHub: `https://<frontend>/api/auth/callback/github`

### Migrating from the old version

The old app stored passwords **in plain text** in the `codeusers` collection. They are not migrated: existing users should sign up again (or use Google/GitHub with the same email). Drop the old `codeusers` collection once you're done. WhatsApp contact and manual access-code redemption are supported on the current course pages.
