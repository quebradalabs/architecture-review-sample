import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireClientUser } from "@/lib/auth";
import { dueLabel, formatMoney, relativeDay } from "@/lib/format";
import { EmptyState, Money, Notice, PageHeader, Section } from "@/components/ui";
import { ProjectCard } from "@/components/project-parts";

export const metadata: Metadata = { title: "Your projects" };

const words = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
const count = (n: number) => words[n] ?? String(n);

export default async function PortalHome({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await requireClientUser();
  const { welcome } = await searchParams;

  const [projects, pending, unpaid] = await Promise.all([
    db.project.findMany({
      where: { clientId: user.clientId },
      include: { _count: { select: { proposals: { where: { status: "PENDING" } } } } },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    }),
    db.proposal.findMany({
      where: { status: "PENDING", project: { clientId: user.clientId } },
      include: { project: true, _count: { select: { files: true } } },
      orderBy: { sentAt: "desc" },
    }),
    db.invoice.findMany({
      where: { status: "UNPAID", project: { clientId: user.clientId } },
      include: { project: true },
      orderBy: { dueAt: "asc" },
    }),
  ]);

  const firstName = user.name.split(" ")[0];
  const outstanding = unpaid.reduce((s, i) => s + i.amountCents, 0);
  const lede = [
    `${user.studio.name} ${projects.length === 1 ? "is sharing one project" : `is sharing ${count(projects.length).toLowerCase()} projects`} with you.`,
    pending.length ? `${count(pending.length)} ${pending.length === 1 ? "proposal is" : "proposals are"} awaiting your decision.` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <PageHeader eyebrow="Your portal" title={`Hello, ${firstName}.`} lede={lede} />
      {welcome && (
        <Notice>
          Welcome. Your account is ready — this is where {user.studio.name} will share proposals, drawings and invoices
          with you.
        </Notice>
      )}

      {pending.length > 0 && (
        <Section title="Awaiting your decision" eyebrow="For your review">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {pending.map((p) => (
              <Link
                key={p.id}
                href={`/portal/projects/${p.projectId}/proposals/${p.id}`}
                className="group flex flex-col justify-between border border-rule border-l-2 border-l-accent bg-paper-raised p-7 transition-colors duration-300 hover:border-ink hover:border-l-accent"
              >
                <div>
                  <div className="eyebrow mb-3">{p.project.name}</div>
                  <h3 className="text-[26px] leading-[1.15] transition-colors group-hover:text-accent-deep">{p.title}</h3>
                  <p className="mt-3 line-clamp-2 text-[14px] leading-relaxed text-ink-mute">{p.description}</p>
                </div>
                <div className="mt-8 flex items-center justify-between border-t border-rule pt-4 text-[13px]">
                  <span className="num text-ink-mute">
                    Sent {relativeDay(p.sentAt)} · {p._count.files} {p._count.files === 1 ? "attachment" : "attachments"}
                  </span>
                  <span className="text-ink transition-transform duration-300 group-hover:translate-x-1">Review →</span>
                </div>
              </Link>
            ))}
          </div>
        </Section>
      )}

      <Section title="Your projects">
        {projects.length === 0 ? (
          <EmptyState
            title="Your project is being prepared."
            hint={`${user.studio.name} will share it here soon. You’ll be able to review proposals and find every document in one place.`}
          />
        ) : (
          <div className="grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} href={`/portal/projects/${p.id}`} pending={p._count.proposals} />
            ))}
          </div>
        )}
      </Section>

      {unpaid.length > 0 && (
        <Section
          title="Invoices to settle"
          aside={
            <Link href="/portal/invoices" className="link hover:text-ink">
              All invoices
            </Link>
          }
        >
          <ul className="-mt-6">
            {unpaid.map((inv) => (
              <li key={inv.id} className="border-b border-rule">
                <Link href="/portal/invoices" className="row-hover grid grid-cols-12 items-baseline gap-4 px-1 py-4">
                  <span className="num col-span-3 text-[13px] text-ink-mute md:col-span-2">{inv.number}</span>
                  <span className="col-span-9 md:col-span-5">
                    {inv.description}
                    <span className="block text-[12.5px] text-ink-mute">{inv.project.name}</span>
                  </span>
                  <span
                    className={`num col-span-6 text-[13px] md:col-span-3 ${inv.dueAt < new Date() ? "text-accent-deep" : "text-ink-mute"}`}
                  >
                    {dueLabel(inv.dueAt)}
                  </span>
                  <span className="col-span-6 text-right font-serif text-[18px] md:col-span-2">
                    <Money cents={inv.amountCents} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="num mt-4 text-right text-[13px] text-ink-mute">Total outstanding {formatMoney(outstanding)}</p>
        </Section>
      )}
    </>
  );
}
