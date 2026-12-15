import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireStudioUser } from "@/lib/auth";
import { formatMoney, relativeDay } from "@/lib/format";
import { EmptyState, Money, PageHeader, Section, Stat } from "@/components/ui";
import { InvoiceTable, ProjectCard } from "@/components/project-parts";

export const metadata: Metadata = { title: "Overview" };

function greeting(d = new Date()) {
  const h = d.getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default async function StudioDashboard() {
  const user = await requireStudioUser();
  const studioId = user.studioId;

  const [activeProjects, clientCount, pendingInvites, pending, unpaid, responses] = await Promise.all([
    db.project.findMany({
      where: { studioId, status: "ACTIVE" },
      include: { client: true, _count: { select: { proposals: { where: { status: "PENDING" } } } } },
      orderBy: { createdAt: "desc" },
    }),
    db.client.count({ where: { studioId } }),
    db.invite.count({ where: { client: { studioId }, acceptedAt: null } }),
    db.proposal.findMany({
      where: { status: "PENDING", project: { studioId } },
      include: { project: { include: { client: true } } },
      orderBy: { sentAt: "asc" },
    }),
    db.invoice.findMany({
      where: { status: "UNPAID", project: { studioId } },
      include: { project: { include: { client: true } } },
      orderBy: { dueAt: "asc" },
    }),
    db.proposal.findMany({
      where: { respondedAt: { not: null }, project: { studioId } },
      include: { project: { include: { client: true } } },
      orderBy: { respondedAt: "desc" },
      take: 4,
    }),
  ]);

  const outstanding = unpaid.reduce((s, i) => s + i.amountCents, 0);
  const overdue = unpaid.filter((i) => i.dueAt < new Date());
  const firstName = user.name.split(" ")[0];
  const today = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  const lede =
    pending.length === 0 && unpaid.length === 0
      ? "Nothing is waiting on your clients. A quiet day in the studio."
      : `${pending.length === 0 ? "No proposals are" : pending.length === 1 ? "One proposal is" : `${pending.length} proposals are`} awaiting a client decision, and ${formatMoney(outstanding)} is outstanding across ${unpaid.length} ${unpaid.length === 1 ? "invoice" : "invoices"}.`;

  return (
    <>
      <PageHeader eyebrow={today} title={`${greeting()}, ${firstName}.`} lede={lede} />

      <div className="rise-2 grid grid-cols-2 border-b border-rule md:grid-cols-4 [&>*]:border-rule [&>*:nth-child(n+2)]:md:border-l [&>*:nth-child(n+2)]:md:pl-6 [&>*:nth-child(even)]:border-l [&>*:nth-child(even)]:pl-6">
        <Stat label="Active projects" value={activeProjects.length} note="across the studio" href="/studio/projects" />
        <Stat
          label="Clients"
          value={clientCount}
          note={pendingInvites ? `${pendingInvites} invitation${pendingInvites > 1 ? "s" : ""} pending` : "all signed in"}
          href="/studio/clients"
        />
        <Stat
          label="Awaiting approval"
          value={pending.length}
          note={pending[0] ? `oldest sent ${relativeDay(pending[0].sentAt)}` : "nothing outstanding"}
        />
        <Stat
          label="Unpaid"
          value={<Money cents={outstanding} className="text-[34px]" />}
          note={overdue.length ? `${overdue.length} overdue` : `${unpaid.length} invoices`}
          href="/studio/invoices"
        />
      </div>

      <div className="grid grid-cols-12 gap-x-10">
        <Section
          className="col-span-12 lg:col-span-7"
          title="Awaiting client decision"
          aside={pending.length ? `${pending.length} open` : undefined}
        >
          {pending.length === 0 ? (
            <EmptyState
              title="Every proposal has an answer."
              hint="When you send a proposal, it waits here until your client approves it or asks for changes."
            />
          ) : (
            <ul className="-mt-6">
              {pending.map((p) => (
                <li key={p.id} className="border-b border-rule">
                  <Link
                    href={`/studio/projects/${p.projectId}/proposals/${p.id}`}
                    className="row-hover group flex items-baseline justify-between gap-6 px-1 py-4"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-serif text-[19px] transition-colors group-hover:text-accent-deep">
                        {p.title}
                      </span>
                      <span className="mt-0.5 block text-[13px] text-ink-mute">
                        {p.project.name} · {p.project.client.name}
                      </span>
                    </span>
                    <span className="num shrink-0 text-[12.5px] text-ink-mute">Sent {relativeDay(p.sentAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section className="col-span-12 lg:col-span-5" title="Latest from clients">
          {responses.length === 0 ? (
            <EmptyState figure="circle" title="No replies yet." hint="Client approvals and comments will appear here." />
          ) : (
            <ul className="-mt-6">
              {responses.map((r) => (
                <li key={r.id} className="border-b border-rule">
                  <Link
                    href={`/studio/projects/${r.projectId}/proposals/${r.id}`}
                    className="row-hover block px-1 py-4"
                  >
                    <div className="flex items-baseline justify-between gap-4 text-[12.5px] text-ink-mute">
                      <span>
                        <span className={r.status === "APPROVED" ? "text-ink" : "text-accent-deep"}>
                          {r.status === "APPROVED" ? "Approved" : "Changes requested"}
                        </span>{" "}
                        · {r.project.client.name}
                      </span>
                      <span className="num shrink-0">{r.respondedAt && relativeDay(r.respondedAt)}</span>
                    </div>
                    <div className="mt-1 text-[14.5px]">{r.title}</div>
                    {r.responseNote && (
                      <p className="mt-1.5 line-clamp-2 font-serif text-[15.5px] italic leading-snug text-ink-soft">
                        “{r.responseNote}”
                      </p>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section title="Unpaid invoices" aside={<Link href="/studio/invoices" className="link hover:text-ink">All invoices</Link>}>
        <InvoiceTable
          invoices={unpaid}
          showClient
          showProject
          empty={<EmptyState figure="square" title="Everything is settled." hint="Issued invoices that are still unpaid will be listed here." />}
        />
      </Section>

      <Section
        title="Active projects"
        aside={
          <Link href="/studio/projects/new" className="link hover:text-ink">
            New project
          </Link>
        }
      >
        {activeProjects.length === 0 ? (
          <EmptyState
            title="Your first project starts here."
            hint="Create a project for a client to begin sharing proposals, drawings and invoices."
            action={<Link href="/studio/projects/new" className="btn btn-primary">New project</Link>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {activeProjects.map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                href={`/studio/projects/${p.id}`}
                subtitle={`${p.client.name} · ${p.location ?? p.typology ?? ""}`}
                pending={p._count.proposals}
              />
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
