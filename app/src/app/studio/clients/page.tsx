import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { requireStudioUser } from "@/lib/auth";
import { formatDate, initials } from "@/lib/format";
import { inviteClient, renewInvite } from "@/actions/studio";
import { EmptyState, Field, Notice, PageHeader, Section, StatusMark } from "@/components/ui";
import { CopyField, SubmitButton } from "@/components/client-ui";

export const metadata: Metadata = { title: "Clients" };

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ invited?: string; error?: string }> }) {
  const user = await requireStudioUser();
  const { invited, error } = await searchParams;
  const base = await origin();

  const clients = await db.client.findMany({
    where: { studioId: user.studioId },
    include: {
      user: { select: { id: true } },
      invites: { where: { acceptedAt: null }, orderBy: { createdAt: "desc" }, take: 1 },
      projects: { select: { id: true, name: true, status: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  const justInvited = invited ? clients.find((c) => c.id === invited) : undefined;

  return (
    <>
      <PageHeader
        eyebrow="Clients"
        title="The people you build for."
        lede="Each client sees only their own projects: proposals to review, files to download and invoices to settle."
      />

      {justInvited?.invites[0] && (
        <div className="rise mt-8 border border-ink p-6 md:p-8">
          <div className="eyebrow mb-3 !text-accent-deep">Invitation ready</div>
          <p className="max-w-[60ch] font-serif text-[22px] leading-snug">
            Send this private link to {justInvited.name}. It opens a page where they choose a password and arrive in
            their portal.
          </p>
          <div className="mt-6 max-w-[720px]">
            <CopyField value={`${base}/invite/${justInvited.invites[0].token}`} />
          </div>
          <p className="mt-3 text-[12.5px] text-ink-mute">
            Email delivery comes later — for now, paste the link into your own message.
          </p>
        </div>
      )}
      {error === "exists" && <Notice>A client with that email already exists in your studio.</Notice>}
      {error === "invalid" && <Notice>Please enter a name and a valid email address.</Notice>}

      <div className="grid grid-cols-12 gap-x-10">
        <Section className="col-span-12 lg:col-span-8" title="Clients" aside={`${clients.length} in total`}>
          {clients.length === 0 ? (
            <EmptyState title="No clients yet." hint="Invite your first client to begin sharing work with them." />
          ) : (
            <ul className="-mt-6">
              {clients.map((c) => {
                const pending = !c.user;
                const live = c.projects.filter((p) => p.status !== "COMPLETED");
                return (
                  <li key={c.id} className="grid grid-cols-12 items-start gap-x-5 gap-y-3 border-b border-rule py-5">
                    <span className="col-span-2 flex size-11 items-center justify-center border border-rule-strong font-serif text-[16px] md:col-span-1">
                      {initials(c.name)}
                    </span>
                    <div className="col-span-10 md:col-span-6">
                      <div className="font-serif text-[20px] leading-tight">{c.name}</div>
                      <div className="mt-1 text-[13px] text-ink-mute">
                        {[c.company, c.email].filter(Boolean).join(" · ")}
                      </div>
                      {live.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-x-4 text-[13px]">
                          {live.map((p) => (
                            <Link key={p.id} href={`/studio/projects/${p.id}`} className="link-underlined text-ink-soft hover:text-ink">
                              {p.name}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="col-span-12 flex flex-col gap-2 md:col-span-5 md:items-end">
                      {pending ? (
                        <StatusMark tone="accent">Invited {formatDate(c.invites[0]?.createdAt ?? c.createdAt)}</StatusMark>
                      ) : (
                        <StatusMark tone="ink">Portal active</StatusMark>
                      )}
                      <div className="flex gap-4 text-[12.5px]">
                        {pending && (
                          <form action={renewInvite.bind(null, c.id)}>
                            <button type="submit" className="link text-ink-mute hover:text-ink">
                              {c.invites[0] ? "Show invite link" : "New invite link"}
                            </button>
                          </form>
                        )}
                        <Link href={`/studio/projects/new?client=${c.id}`} className="link text-ink-mute hover:text-ink">
                          New project
                        </Link>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section className="col-span-12 lg:col-span-4" title="Invite a client">
          <form action={inviteClient} className="space-y-7">
            <Field label="Full name">
              <input name="name" required className="field" placeholder="Anouk de Wit" />
            </Field>
            <Field label="Email">
              <input name="email" type="email" required className="field" placeholder="anouk@example.com" />
            </Field>
            <Field label="Household or company" hint="Optional">
              <input name="company" className="field" placeholder="De Wit Family" />
            </Field>
            <SubmitButton className="btn btn-primary w-full" pendingLabel="Preparing invitation…">
              Create invitation
            </SubmitButton>
          </form>
        </Section>
      </div>
    </>
  );
}
