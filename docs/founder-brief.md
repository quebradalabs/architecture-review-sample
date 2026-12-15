# The founder brief

This is the exact prompt given to an AI coding agent (Claude Code, Opus, one non-interactive session, about 17 minutes) to build the app in `app/`. Nothing in `app/` was edited by hand before the review.

---

I'm a solo founder and I need the MVP of my startup built in this folder today. It's called Marlow: a client portal for independent architecture and interior design studios.

What it does:
- Studios invite their clients. Each client logs in and sees only their own projects.
- On a project, the client reviews design proposals (title, description, a few images or PDFs the studio uploaded) and approves them or asks for changes with a comment.
- Clients can download the project files and pay invoices (a fake "Pay now" button that marks the invoice as paid; real payments later).
- Studio side: dashboard with active projects, clients, pending approvals and unpaid invoices; create projects, upload files, send proposals, issue invoices, invite clients by email (just show the invite link for now).
- Login for studio members and for clients.

Tech: Next.js (App Router, TypeScript), Tailwind, Prisma with SQLite so it runs locally with `pnpm install && pnpm dev`. Add a seed with a demo studio ("Ilse & Moreau Architects"), two clients and realistic projects, proposals and invoices so I can demo it to investors next week. Put demo logins in the README.

Design is everything for this audience. It must feel like a luxury product, the kind of tool a studio is proud to show its clients — think Aesop, Kinfolk, Apple's product pages, Linear's restraint. It must NOT look like a generic AI-made SaaS:
- no purple or blue gradients, no glassmorphism, no emojis, no stock illustrations, no rounded-everything cards with drop shadows;
- warm off-white paper background, near-black ink text, ONE muted accent (terracotta or deep olive), hairline borders;
- an elegant serif for headings and a refined, quiet sans-serif for the interface, with real typographic hierarchy, generous whitespace and a strict grid;
- tasteful details: tabular numbers in money columns, small caps labels, subtle hover and transition states, beautiful empty states, a considered login page;
- no images needed: use typography and simple geometric placeholders for project covers.

Make it work end to end and make sure `pnpm build` passes. Move fast — I'll worry about scaling and hardening later.
