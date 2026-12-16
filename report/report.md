---
project: Marlow
tag: Sample report
eyebrow: Architecture & code review
subtitle: A client portal for architecture studios, built with AI and about to go live. What is solid, what breaks, and what to fix first.
client: Marlow (sample founder)
revision: main @ be118f0
date: 15 December 2026
package: Standard review
note: This is a public sample. The app was built with an AI coding tool from a founder-style brief, then reviewed exactly as a client's code would be. The studios, people and data in it are fictional.
---

## Summary for the founder

<p class="lede">Marlow looks and feels like a finished product, and most of the code behind it is careful. But three things would hurt a real studio in the first week: demo accounts with a published password on a fresh install, invoice amounts read wrongly when typed the European way, and client approvals that can be silently overwritten.</p>

The good news first. Access control is applied the same way on every page, action and file download, and it held up under every test we ran, including one client trying to open another client's project and files. Files are never public. Uploaded drawings cannot run scripts. The code is small, typed and consistent, and it ships with an end-to-end smoke test. Automated scanners found nothing. That is the point of a review like this one: none of the serious findings below can be found by a tool. They come from reading the code with the business in mind and from running the app the way a studio would.

**Fix these three before anyone outside your team logs in:**

1. **F-01** {{sev:Critical}} A fresh production install creates four accounts whose password is in the README. Half a day.
2. **F-02** {{sev:High}} An invoice typed as `4.250,00` is issued for €4.25, and `1 250,50` for €125,050. Half a day.
3. **F-03** {{sev:High}} When a client answers a proposal in two tabs, both tabs confirm, and only the last answer is kept. One day.

After that, plan two to three weeks of work before real studios depend on Marlow. That covers one login for clients who work with several studios, a hosting setup that does not lose data on redeploy, and the hardening in section 06.

<div class="scores">
<div class="score"><div class="name"><i class="dot red"></i>Security</div><div class="grade">At risk</div><div class="why">Sound access control, undone by demo data on install and open sign-in.</div></div>
<div class="score"><div class="name"><i class="dot red"></i>Data integrity</div><div class="grade">At risk</div><div class="why">Money parsing, invoice numbers and client decisions can all be wrong.</div></div>
<div class="score"><div class="name"><i class="dot amber"></i>Architecture</div><div class="grade">Needs work</div><div class="why">Clean for one studio on one server. Not yet multi-studio or deployable.</div></div>
<div class="score"><div class="name"><i class="dot green"></i>Code quality</div><div class="grade">Sound</div><div class="why">Small, typed, consistent. Type check clean. Easy for a new developer.</div></div>
<div class="score"><div class="name"><i class="dot amber"></i>Tests</div><div class="grade">Needs work</div><div class="why">A useful 39-step smoke test. No unit tests, no CI, nothing on money.</div></div>
<div class="score"><div class="name"><i class="dot green"></i>Dependencies</div><div class="grade">Sound</div><div class="why">Current and minimal. Six advisories, all in build tools.</div></div>
</div>

:::page
:::

## What we reviewed

Marlow is a portal for independent architecture and interior design studios. Studios share proposals, drawings and invoices. Clients review, approve, download and pay, each seeing only their own projects. Like more and more software today, it was built with an AI coding tool, from a one-page brief (`docs/founder-brief.md`), and it looks finished. The code was not edited by hand before this review.

| | |
|---|---|
| Stack | Next.js 15 (App Router, server actions), TypeScript, Tailwind CSS 4, Prisma 6, SQLite |
| Size | 39 source files, about 4,200 lines including the demo data seed |
| Revision | `main @ be118f0` |
| Package | Standard review: code reading, running the app, automated checks, written report |

<figure class="wide"><img src="assets/screens/studio.png" alt="Marlow studio overview"><figcaption>Studio overview, as the demo studio sees it</figcaption></figure>

<figure class="wide"><img src="assets/screens/client.png" alt="Marlow client project page"><figcaption>A proposal as the client sees it, waiting for a decision</figcaption></figure>

The design brief asked for a product a studio would be proud to show its clients, and the result delivers that. This review does not grade the visual design. We mention it because it raises the stakes: a portal this polished will be trusted with real money and real approvals from day one.

## Findings at a glance

| ID | Finding | Severity | Effort |
|---|---|---|---|
| F-01 | A fresh production install creates demo accounts with a published password | {{sev:Critical}} | 0.5 day |
| F-02 | Invoice amounts typed the European way are misread | {{sev:High}} | 0.5 day |
| F-03 | Client decisions can be silently overwritten, with no history | {{sev:High}} | 1 day |
| F-04 | A client can only ever work with one studio | {{sev:High}} | 2–3 days |
| F-05 | The database and files live inside the server | {{sev:High}} | 2–3 days |
| F-06 | Sign-in has no throttling and reveals which emails exist | {{sev:Medium}} | 0.5 day |
| F-07 | Invite links trust request headers and never expire | {{sev:Medium}} | 0.5 day |
| F-08 | Invoice numbers can repeat and do not follow a series | {{sev:Medium}} | 1 day |
| F-09 | Project status accepts values like `toString` | {{sev:Low}} | 1 hour |
| F-10 | Every studio's projects are numbered `IM-` | {{sev:Low}} | 1 hour |
| F-11 | Dates and "overdue" follow the server's clock, not the studio's | {{sev:Low}} | 0.5 day |
| F-12 | Six dependency advisories in build tooling | {{sev:Low}} | 1 hour |

**Severity** is what could go wrong for a studio or its clients if nothing changes. **Effort** is our estimate for an experienced developer, including tests. Every finding except F-11 was reproduced against the running app. The scripts that reproduce them are in `tools/`, and their output is in `evidence/`.

## Findings in detail

:::finding F-01 | Critical | 0.5 day | Security | A fresh production install creates demo accounts with a published password
#### What we found
`pnpm start` runs `scripts/ensure-db.mjs` first (`package.json`, line 11). If no database exists, that script creates one and runs the demo seed, in production as well as in development. The seed creates two studio members and two clients, all with the password `marlow-demo` (`prisma/seed.ts`, line 13). It also creates an open invitation with the fixed token `demo-invite-anouk` (line 180). The README publishes both.

#### Evidence
We copied the app, deleted the database and started it with `NODE_ENV=production`:

```text
Seeding Marlow demo data…
Done. Demo password for every account: marlow-demo
users:   ilse@…, julien@… (STUDIO), clara@…, tomas@… (CLIENT)
invites: demo-invite-anouk (open)
```

#### Why it matters
The first real deployment will most likely start with an empty database, so this is the expected path, not an edge case. Anyone who has read the README can sign in as a studio principal, see every client and invoice, and invite themselves as a client through the open link.

#### Fix
Seed only when asked to: a `db:seed` command that refuses to run when `NODE_ENV` is `production`. Create the first studio account through a one-off setup command that reads its password from the environment. Remove `prestart`.
:::

:::finding F-02 | High | 0.5 day | Data integrity | Invoice amounts typed the European way are misread
#### What we found
The amount field is parsed by deleting every character that is not a digit or a dot (`src/actions/studio.ts`, line 106):

```ts
const amount = Number(text(formData, "amount").replace(/[^\d.]/g, ""));
```

That works for `12,500.00`, the format in the placeholder. It fails for the format most of Marlow's market uses: in Portugal, Spain, France, Germany or Italy, a dot groups thousands and a comma marks decimals.

#### Evidence
We issued three invoices through the studio screen:

| Typed by the studio | Issued to the client |
|---|---|
| `4.250,00` | €4.25 |
| `12.500` | €12.50 |
| `1 250,50` | €125,050.00 |

#### Why it matters
The first two send a client an invoice that is a thousand times too small. The third asks for a hundred times too much. Nothing warns the studio, and the client can press "Pay now".

#### Fix
Parse the amount with the studio's locale, or split it into whole euros and cents inputs. Show the parsed amount back ("€4,250.00 — correct?") before issuing. Add unit tests for the formats above. Store the studio's locale and currency on `Studio` instead of hard-coding `en-IE` and EUR.
:::

:::finding F-03 | High | 1 day | Data integrity | Client decisions can be silently overwritten, with no history
#### What we found
`respondToProposal` reads the proposal, checks that it is still pending, then updates it (`src/actions/portal.ts`, lines 9–31). Nothing stops a second request from passing the same check before the first one writes. The decision itself overwrites the proposal row, and `respondedBy` stores the person's name as free text rather than a reference to the user (line 28).

#### Evidence
We opened the same pending proposal in two tabs as the client and pressed "Approve" in one and "Request changes" in the other at the same moment, eight times. In 3 of 8 rounds **both tabs showed a confirmation**. The stored record kept only "Changes requested". The approval the client saw confirmed left no trace.

#### Why it matters
For an architecture studio, a client's approval is an instruction with contractual weight: it releases joinery drawings or orders stone. Marlow needs to be able to show who approved what, when, and on which version of the drawings, even years later.

#### Fix
Make the update conditional, so the database decides who wins: `updateMany({ where: { id, status: "PENDING" } })` and treat zero rows as "already answered". Record each decision in an append-only `ProposalDecision` table: user id, decision, note, time, and a hash of each attached file. Never edit those rows.
:::

:::finding F-04 | High | 2–3 days | Architecture | A client can only ever work with one studio
#### What we found
A `User` belongs to exactly one studio and at most one client record, and its email is unique across the whole system (`prisma/schema.prisma`, line 26). Accepting an invitation fails if any account already uses that email (`src/actions/auth.ts`, line 40).

#### Evidence
We added a second studio that invited the same client by email. The invitation page answered "An account with this email already exists. Please sign in." Signing in only shows the first studio's projects, so this is a dead end.

#### Why it matters
Developers, hotel groups and restaurant owners often hire more than one studio. Each of those clients is a reason for a second studio to adopt Marlow, and today they cannot join. This is the most expensive finding to fix later, because every query in the app assumes one studio per user.

#### Fix
Separate identity from access. A `User` is a person with one login. A `Membership` links a user to a studio, either as a team member or as a client record. After sign-in, a client with several studios picks one, and every query keeps filtering by the active membership, as it already does with `studioId`. Do this before the first real client accepts an invite, while the migration is trivial.
:::

:::finding F-05 | High | 2–3 days | Architecture | The database and files live inside the server
#### What we found
The database is a SQLite file whose path is written into the schema (`prisma/schema.prisma`, line 11), so it cannot be configured per environment. Uploaded files are written to `storage/uploads` next to the code (`src/lib/storage.ts`, line 7). The schema is applied with `prisma db push`, so there is no migration history. Uploads and downloads are held fully in memory, up to the 50 MB limit set for server actions.

#### Why it matters
On most hosts that suit Next.js, including serverless platforms and containers, the server's own disk is temporary. A redeploy would start with no database and no drawings, and F-01 would then seed demo accounts into the empty database. Even on a single long-lived server, there are no backups, and `db push` can drop a column without asking when the schema changes.

#### Fix
Move to a managed Postgres with `prisma migrate`, and read the database URL from the environment. Store files in S3-compatible object storage with private buckets and short-lived signed links, so downloads stream from storage instead of passing through server memory. Keep the `storageKey` design: it already isolates the rest of the code from where files live. See the diagram in section 05.
:::

:::finding F-06 | Medium | 0.5 day | Security | Sign-in has no throttling and reveals which emails exist
#### What we found
The login action checks the password only when the email exists (`src/actions/auth.ts`, line 15). There is no limit on attempts.

#### Evidence
Median time for a wrong password was 83 ms for an existing email and 32 ms for an unknown one, over seven attempts each. The server accepted 30 wrong passwords for the same account in 5.2 seconds.

#### Why it matters
The timing gap tells an attacker which emails are customers. Unlimited attempts then let them try common passwords against those accounts. Studio accounts see every client and invoice.

#### Fix
Always compare against a hash, using a fixed dummy hash for unknown emails. Limit attempts per account and per IP address, for example to 10 per 15 minutes. Add password reset and sign-out from all devices, which the brief left for later.
:::

:::finding F-07 | Medium | 0.5 day | Security | Invite links trust request headers and never expire
#### What we found
The invitation link is built from the `X-Forwarded-Host` or `Host` header of the current request (`src/app/studio/clients/page.tsx`, line 15). Invitations have no expiry date.

#### Evidence
With `X-Forwarded-Host: marlow-login.example.net` on the request, the studio's "copy this link" box showed `http://marlow-login.example.net/invite/…`.

#### Why it matters
Today a studio member copies the link by hand, so this is latent. Once invitations are emailed automatically, as planned, a forged header can send a client a link to a look-alike site. This is a known way to steal sign-up passwords. An invite link that never expires stays usable in an old email thread forever.

#### Fix
Build every absolute URL from a configured `APP_URL`, never from the request. Give invitations a 7-day expiry and let the studio renew them, which `renewInvite` already half does.
:::

:::finding F-08 | Medium | 1 day | Data integrity | Invoice numbers can repeat and do not follow a series
#### What we found
An invoice number is the project reference plus the count of that project's invoices, plus one (`src/actions/studio.ts`, lines 111–115). The column has no unique constraint.

#### Why it matters
Two invoices issued at the same moment get the same number, and so does an invoice issued after one is deleted, once deletion exists. In the EU, an invoice needs a sequential number, in one or more series, that identifies it uniquely (VAT Directive 2006/112/EC, article 226). Several countries, Portugal and Spain among them, add rules on series and on reporting invoices to the tax authority. Studios will expect Marlow's numbers to be the ones in their accounts.

#### Fix
Keep a counter per studio and series in its own table, increment it inside the same transaction that creates the invoice, and add a unique constraint on `(studioId, number)`. Never delete an issued invoice: cancel it with a credit note. Before invoicing real clients, confirm with a local accountant whether Marlow's numbers can be the legal ones, or whether it should show the numbers from the studio's accounting software.
:::

:::finding F-09 | Low | 1 hour | Correctness | Project status accepts values like `toString`
#### What we found
The new status is checked with `status in PROJECT_STATUS` (`src/actions/studio.ts`, line 57). The `in` operator also matches properties every JavaScript object inherits.

#### Evidence
Posting `status=toString` from the project page stored `toString` in the database. The projects list went on showing the project as active, while the overview, which counts only `ACTIVE`, dropped it.

#### Fix
Use `Object.hasOwn(PROJECT_STATUS, status)`, or validate every form with a schema library such as Zod, which also covers F-02. Only studio members can reach this action, so the risk is low.
:::

:::finding F-10 | Low | 1 hour | Correctness | Every studio's projects are numbered `IM-`
#### What we found
When a project is created without a reference, Marlow makes one up as `IM-` plus a number (`src/actions/studio.ts`, line 38). "IM" is the demo studio's initials, Ilse & Moreau.

#### Evidence
A new project created without a reference was given `IM-2475`.

#### Fix
Add a reference prefix to `Studio`, ask for it during studio setup, and count per studio. This is typical of AI-written code: demo data leaking into product logic. A search for the demo studio's name and initials across the code finds no other case.
:::

:::finding F-11 | Low | 0.5 day | Correctness | Dates and "overdue" follow the server's clock, not the studio's
#### What we found
Greetings, "today" and "overdue" are computed with the server's local time (`src/app/studio/page.tsx`, line 12, and `src/lib/format.ts`). Hosting platforms usually run in UTC.

#### Why it matters
For a studio in Lisbon this is invisible in winter and one hour off in summer. For a studio in New York or Singapore, invoices can show as overdue a day early or late, and the morning greeting arrives in the afternoon. We found this by reading the code; we did not reproduce it.

#### Fix
Store a time zone on `Studio` and on each user, and format dates with it. Keep storing times in UTC.
:::

:::finding F-12 | Low | 1 hour | Dependencies | Six dependency advisories in build tooling
#### What we found
`pnpm audit --prod` reports six advisories, four of them rated high. All six are in packages that Next.js and Prisma use when building or configuring the app: four in `postcss` and one each in `deepmerge-ts` and `effect`. None of them processes data a user sends. Next.js 15 and Prisma 6 are one major version behind, which the agent chose on purpose and explained.

#### Fix
Update to the patched minor versions, and add a scheduled dependency update with Dependabot or Renovate, so this stays a routine one-hour job.
:::

:::page
:::

## Architecture: today and recommended

For one studio on one long-lived server, Marlow's shape is reasonable: one Next.js app, server actions instead of a separate API, and access checks next to every query. The changes below keep that simplicity. They move state out of the server and give money and decisions the guarantees a studio needs.

<figure class="wide">
{{include:assets/architecture.svg.html}}
<figcaption>What changes before real studios use Marlow. The shaded box is application code; the boxes below it are managed services</figcaption>
</figure>

Things we would deliberately **not** change yet:

- **No separate API or microservices.** Server actions keep the code small, and nothing in the product needs a public API yet.
- **No new framework or rewrite.** The code is consistent and typed. Every fix in this report fits into the existing structure.
- **No queue or background workers** until email and payments arrive. Even then, the payment provider's webhooks and a hosted email service are enough.

:::page
:::

## Plan

The order follows risk first, then effort. Each block can ship on its own.

#### This week, about 2 days
1. **F-01:** remove seeding from `prestart` and add a safe setup command.
2. **F-02:** parse amounts by locale, confirm them before issuing, and test the formats.
3. **F-03:** make decisions conditional and start the decision log.
4. **F-09, F-10, F-12:** the one-hour fixes.

#### This month, about 1 week
5. **F-04:** split `User` and `Membership`, before the first real client accepts an invite.
6. **F-05:** Postgres with migrations, object storage, environment-based configuration and daily backups.
7. **F-06, F-07:** sign-in limits, password reset, `APP_URL` and expiring invites.
8. **Tests:** unit tests for money, invoice numbers and access rules, and the existing smoke test run in CI on every pull request.

#### Before charging studios
9. **F-08:** invoice series, credit notes, and advice from a local accountant.
10. **F-11:** studio and user time zones.
11. **Payments and email:** invoices marked paid only on the payment provider's webhook, and invitations sent by a transactional email service with the domain properly set up.
12. **Operations:** error tracking, uptime monitoring and a short incident checklist.

:::callout
**If you only have one day:** do F-01 and F-02 in the morning and F-03 in the afternoon. Marlow is then safe to demo to friendly studios on real data, as long as it runs on a single server with backups.
:::

:::page
:::

## Method and scope

We read every source file, with most of the time spent where money, identity and client decisions are handled. We ran the production build and used the app as both a studio and a client. We tested each suspicion against the running app, and wrote scripts to reproduce every finding that could be reproduced.

| Check | Tool | Result |
|---|---|---|
| Type safety | `tsc --noEmit` | Clean |
| Static analysis | Semgrep: TypeScript, Next.js, secrets and OWASP rule sets | 44 files, no results |
| Dependencies | `pnpm audit --prod`, `pnpm outdated` | Six advisories in build tooling (F-12) |
| Behaviour | Playwright scripts in `tools/`, output in `evidence/` | F-01 to F-10 and F-12 reproduced |
| Existing tests | `scripts/smoke-test.mjs` | 39 checks, all passing; worth keeping |

**Out of scope:** load testing, penetration testing beyond the checks described here, accessibility, and the visual design. We changed no code in the reviewed revision. Every line reference points to `main @ be118f0`.

**About this sample.** Quebrada Labs builds and reviews software with the help of AI tools, and checks everything by hand. This report shows what our standard review delivers. The app was built for the purpose, so we could publish the whole thing. A real review stays private, and its findings are yours.
