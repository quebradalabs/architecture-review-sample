# Marlow

A quiet, considered client portal for independent architecture and interior design studios.
Studios share proposals, drawings and invoices; clients review, approve, download and pay — each seeing only their own projects.

## Run it

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000. On first run, a local SQLite database (`prisma/dev.db`) is created and seeded with demo data automatically.

## Demo logins

Every account uses the password **`marlow-demo`**.

| Who | Email | What to show |
| --- | --- | --- |
| Ilse Verbeke — Founding Principal, Ilse & Moreau Architects | `ilse@ilsemoreau.studio` | Studio overview, projects, clients, invoices |
| Julien Moreau — Principal, Interiors | `julien@ilsemoreau.studio` | Same studio, second member |
| Clara Vidal — client (Casa Vidal, Príncipe Real apartment) | `clara@vidal-family.pt` | Kitchen proposal awaiting decision, an overdue invoice |
| Tomás Herrera — client (Sal Restaurant, Hotel Lumen) | `tomas@salhospitality.com` | Bar counter detail awaiting decision, a completed project |

**Pending invitation:** Anouk de Wit has been invited but hasn't set up her account yet. Open
http://localhost:3000/invite/demo-invite-anouk to walk through the client onboarding.

### Suggested demo path (5 minutes)

1. Sign in as **Ilse**. The overview shows what's awaiting client decisions, the latest client replies, unpaid invoices and active projects.
2. Open **Casa Vidal** → *Send a proposal*, attach a drawing (any image or PDF) and send it to Clara.
3. Sign out and sign in as **Clara**. The new proposal appears under *Awaiting your decision*. Open it, read it and approve it with a comment.
4. Go to **Invoices** and press *Pay now* on the overdue invoice.
5. Sign back in as **Ilse**: the approval appears under *Latest from clients* and the outstanding total has dropped.
6. **Clients** → *Create invitation* shows a private invite link to copy into an email.

To restore the original demo data at any time:

```bash
pnpm db:reset
```

## Scripts

| Command | |
| --- | --- |
| `pnpm dev` | Development server (creates and seeds the DB on first run) |
| `pnpm build` / `pnpm start` | Production build and server |
| `pnpm db:reset` | Re-create the demo data (also wipes uploaded files) |
| `pnpm test:e2e` | End-to-end smoke test against a running server (40 checks: auth, uploads, proposals, payments, invites, access control). Mutates data, so run `pnpm db:reset` afterwards. |
| `pnpm typecheck` | TypeScript check |

## How it's built

- **Next.js 15** (App Router, Server Components, Server Actions), TypeScript, **Tailwind CSS v4**.
- **Prisma + SQLite**: schema in `prisma/schema.prisma`; demo data in `prisma/seed.ts`. The seed generates its drawings (SVG) and documents (PDF) in code, so the repo ships no binaries.
- **Auth:** email and password (bcrypt), with database-backed sessions in an httpOnly cookie (`src/lib/auth.ts`). Two roles: `STUDIO` and `CLIENT`.
- **Access control:** every query and action is scoped to the signed-in studio (`studioId`) or client (`clientId`). Files are served only through `/files/[id]`, which runs the same check. Uploaded files live in `storage/uploads/` (gitignored), not in `public/`.
- **Payments:** *Pay now* marks the invoice as paid immediately (`src/actions/portal.ts → payInvoice`). This is where Stripe will plug in.
- **Invites:** creating a client produces a single-use link (`/invite/[token]`) to send yourself; email delivery is not wired up yet.

### Design system

Tokens are in `src/app/globals.css`: warm paper (`#F4F0E8`), near-black ink, a single terracotta accent (`#9A4A2F`), and hairline rules instead of shadows.
Headings use **Newsreader** (serif, optical sizes); the interface uses **Instrument Sans**.
Labels are tracked small caps (`.eyebrow`), money uses tabular figures (`.num`), and every list has a designed empty state.
Project covers are deterministic geometric compositions (`src/components/cover.tsx`), so no imagery is needed.

```
src/
  actions/      server actions (auth, studio, portal) — all authorization lives here
  app/
    login/  invite/[token]/        public pages
    studio/                        studio workspace (overview, projects, clients, invoices)
    portal/                        client portal (projects, proposals, invoices)
    files/[id]/route.ts            authenticated file delivery
  components/   UI primitives, shell, covers, shared project parts
  lib/          db, auth/session, storage, formatting, constants
prisma/         schema, seed, generated demo assets
scripts/        first-run DB setup, smoke test
```

## Known gaps before production

This is an MVP, kept deliberately simple:

- No email sending (invites are copy-and-paste links), no password reset, and no rate limiting on sign-in.
- Files are stored on local disk; move them to S3/R2 before deploying to serverless or multi-instance hosting.
- SQLite is for local use; switch the Prisma datasource to Postgres for production.
- One studio per installation in practice; the data model is already multi-studio (`studioId` on everything).
- No editing or deleting of proposals, files or invoices yet, and no notifications.
