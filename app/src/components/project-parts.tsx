import Link from "next/link";
import type { File as DbFile, Invoice, Project, Proposal } from "@prisma/client";
import { Cover } from "./cover";
import { EmptyState, FileGlyph, InvoiceStatus, Money, ProjectStatus, ProposalStatus } from "./ui";
import { SubmitButton } from "./client-ui";
import { dueLabel, fileExtension, formatBytes, formatDate, relativeDay } from "@/lib/format";

/* ─── Project card ─────────────────────────────────────────────────── */

export function ProjectCard({
  project,
  href,
  subtitle,
  pending,
}: {
  project: Project;
  href: string;
  subtitle?: string;
  pending?: number;
}) {
  return (
    <Link href={href} className="group block">
      <Cover style={project.coverStyle} label={project.reference} className="aspect-[4/3] border border-rule" />
      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-[22px] leading-snug transition-colors duration-200 group-hover:text-accent-deep">
            {project.name}
          </h3>
          <p className="mt-1 truncate text-[13px] text-ink-mute">
            {subtitle ?? [project.location, project.typology].filter(Boolean).join(" · ")}
          </p>
        </div>
        <span className="mt-2 shrink-0 text-[11px] text-ink-mute transition-transform duration-300 group-hover:translate-x-0.5">
          →
        </span>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-rule pt-3 text-[12.5px] text-ink-soft">
        <span>{project.phase}</span>
        {pending ? (
          <span className="flex items-center gap-2 text-accent-deep">
            <span className="size-[7px] rounded-full bg-accent" aria-hidden />
            {pending} awaiting decision
          </span>
        ) : (
          <ProjectStatus status={project.status} />
        )}
      </div>
    </Link>
  );
}

/* ─── Proposals ────────────────────────────────────────────────────── */

export function ProposalList({
  proposals,
  hrefFor,
  empty,
}: {
  proposals: (Proposal & { _count?: { files: number } })[];
  hrefFor: (p: Proposal) => string;
  empty: React.ReactNode;
}) {
  if (proposals.length === 0) return <>{empty}</>;
  return (
    <ol className="border-t border-rule">
      {proposals.map((p, i) => (
        <li key={p.id} className="border-b border-rule">
          <Link
            href={hrefFor(p)}
            className="row-hover group grid grid-cols-12 items-baseline gap-x-6 gap-y-1 px-1 py-5"
          >
            <span className="num col-span-1 hidden font-serif text-[15px] text-ink-faint md:block">
              {String(proposals.length - i).padStart(2, "0")}
            </span>
            <span className="col-span-12 md:col-span-6">
              <span className="block font-serif text-[20px] leading-snug transition-colors group-hover:text-accent-deep">
                {p.title}
              </span>
              <span className="mt-1 line-clamp-1 block text-[13.5px] text-ink-mute">{p.description}</span>
            </span>
            <span className="num col-span-6 text-[13px] text-ink-mute md:col-span-2">
              Sent {formatDate(p.sentAt)}
            </span>
            <span className="col-span-6 text-right md:col-span-3">
              <ProposalStatus status={p.status} />
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

/* ─── Files ────────────────────────────────────────────────────────── */

export function FileList({ files, empty }: { files: DbFile[]; empty: React.ReactNode }) {
  if (files.length === 0) return <>{empty}</>;
  return (
    <ul className="border-t border-rule">
      {files.map((f) => (
        <li key={f.id} className="row-hover group flex items-center gap-5 border-b border-rule px-1 py-3.5">
          <FileGlyph ext={fileExtension(f.name)} />
          <div className="min-w-0 flex-1">
            <a href={`/files/${f.id}`} target="_blank" rel="noreferrer" className="link block truncate text-[14.5px]">
              {f.name}
            </a>
            <div className="num mt-0.5 text-[12px] text-ink-mute">
              {f.category} · {formatBytes(f.size)} · {formatDate(f.uploadedAt)}
            </div>
          </div>
          <a
            href={`/files/${f.id}?download=1`}
            className="shrink-0 text-[12.5px] text-ink-mute opacity-70 transition-opacity hover:text-ink group-hover:opacity-100"
          >
            Download
          </a>
        </li>
      ))}
    </ul>
  );
}

/* ─── Invoices ─────────────────────────────────────────────────────── */

type InvoiceRow = Invoice & { project?: { name: string; client?: { name: string } } };

export function InvoiceTable({
  invoices,
  showProject,
  showClient,
  payAction,
  empty,
}: {
  invoices: InvoiceRow[];
  showProject?: boolean;
  showClient?: boolean;
  payAction?: (id: string) => (formData: FormData) => Promise<void>;
  empty: React.ReactNode;
}) {
  if (invoices.length === 0) return <>{empty}</>;
  const now = new Date();
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse text-left text-[14px]">
        <thead>
          <tr className="border-b border-rule">
            <th className="eyebrow py-3 pr-4 font-medium">Invoice</th>
            <th className="eyebrow py-3 pr-4 font-medium">Description</th>
            <th className="eyebrow py-3 pr-4 font-medium">Issued</th>
            <th className="eyebrow py-3 pr-4 font-medium">Status</th>
            <th className="eyebrow py-3 pr-4 text-right font-medium">Amount</th>
            {payAction && <th className="w-[1%] py-3" />}
          </tr>
        </thead>
        <tbody>
          {invoices.map((inv) => (
            <tr key={inv.id} className="row-hover border-b border-rule align-baseline">
              <td className="num whitespace-nowrap py-4 pr-4 text-ink-soft">{inv.number}</td>
              <td className="py-4 pr-4">
                <div>{inv.description}</div>
                {(showProject || showClient) && inv.project && (
                  <div className="mt-0.5 text-[12.5px] text-ink-mute">
                    {[showClient ? inv.project.client?.name : null, showProject ? inv.project.name : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                )}
              </td>
              <td className="num whitespace-nowrap py-4 pr-4 text-ink-soft">{formatDate(inv.issuedAt)}</td>
              <td className="whitespace-nowrap py-4 pr-4">
                <InvoiceStatus status={inv.status} dueAt={inv.dueAt} />
                <div className="num mt-0.5 pl-[15px] text-[12px] text-ink-mute">
                  {inv.status === "PAID" ? `Paid ${formatDate(inv.paidAt)}` : dueLabel(inv.dueAt, now)}
                </div>
              </td>
              <td className="whitespace-nowrap py-4 pr-4 text-right font-serif text-[17px]">
                <Money cents={inv.amountCents} currency={inv.currency} />
              </td>
              {payAction && (
                <td className="whitespace-nowrap py-3 pl-4 text-right">
                  {inv.status !== "PAID" ? (
                    <form action={payAction(inv.id)}>
                      <SubmitButton className="btn btn-accent h-9 px-4 text-[12.5px]" pendingLabel="Processing…">
                        Pay now
                      </SubmitButton>
                    </form>
                  ) : (
                    <span className="inline-block w-[86px] text-center text-[12px] text-ink-faint">Settled</span>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ─── Proposal detail ──────────────────────────────────────────────── */

export function ProposalBody({ proposal, files }: { proposal: Proposal; files: DbFile[] }) {
  const images = files.filter((f) => f.mimeType.startsWith("image/"));
  const docs = files.filter((f) => !f.mimeType.startsWith("image/"));
  return (
    <div className="grid grid-cols-12 gap-x-6 gap-y-12 pt-12">
      <div className="col-span-12 lg:col-span-7">
        <div className="space-y-5 text-[16.5px] leading-[1.75] text-ink-soft">
          {proposal.description.split(/\n{2,}/).map((para, i) => (
            <p key={i} className={i === 0 ? "font-serif text-[21px] leading-[1.55] text-ink" : ""}>
              {para}
            </p>
          ))}
        </div>
      </div>
      <aside className="col-span-12 lg:col-span-4 lg:col-start-9">
        <div className="eyebrow mb-3">Documents</div>
        <FileList
          files={docs}
          empty={<p className="border-t border-rule pt-4 text-[13.5px] text-ink-mute">No documents attached.</p>}
        />
      </aside>

      {images.length > 0 && (
        <div className="col-span-12 space-y-10">
          {images.map((img, i) => (
            <figure key={img.id} className="rise">
              <a
                href={`/files/${img.id}`}
                target="_blank"
                rel="noreferrer"
                className="group block border border-rule bg-paper-raised"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/files/${img.id}`}
                  alt={img.name}
                  className="block w-full transition-opacity duration-300 group-hover:opacity-95"
                />
              </a>
              <figcaption className="mt-3 flex items-baseline justify-between gap-6 text-[12.5px] text-ink-mute">
                <span>
                  <span className="num mr-3 text-ink-faint">Fig. {String(i + 1).padStart(2, "0")}</span>
                  {img.name.replace(/\.[^.]+$/, "")}
                </span>
                <a href={`/files/${img.id}?download=1`} className="link shrink-0 hover:text-ink">
                  Download
                </a>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProposalResponse({ proposal }: { proposal: Proposal }) {
  if (proposal.status === "PENDING") return null;
  const approved = proposal.status === "APPROVED";
  return (
    <div className={`border-l-2 py-1 pl-6 ${approved ? "border-ink" : "border-accent"}`}>
      <div className="eyebrow mb-3">
        {approved ? "Approved" : "Changes requested"} · {proposal.respondedBy} ·{" "}
        <span className="num">{formatDate(proposal.respondedAt)}</span>
      </div>
      {proposal.responseNote ? (
        <blockquote className="font-serif text-[22px] italic leading-[1.5] text-ink">
          “{proposal.responseNote}”
        </blockquote>
      ) : (
        <p className="text-[14px] text-ink-mute">Approved without comment.</p>
      )}
    </div>
  );
}

export function SentLine({ proposal }: { proposal: Proposal }) {
  return <span className="num">Sent {relativeDay(proposal.sentAt)}</span>;
}

export { EmptyState };
