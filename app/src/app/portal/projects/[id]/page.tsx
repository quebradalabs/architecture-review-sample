import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireClientUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { payInvoice } from "@/actions/portal";
import { EmptyState, Eyebrow, MetaStrip, Section } from "@/components/ui";
import { FileList, InvoiceTable, ProposalList } from "@/components/project-parts";
import { Cover } from "@/components/cover";

export const metadata: Metadata = { title: "Project" };

export default async function PortalProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireClientUser();
  const { id } = await params;
  const project = await db.project.findFirst({
    where: { id, clientId: user.clientId },
    include: {
      proposals: { orderBy: { sentAt: "desc" } },
      files: { orderBy: { uploadedAt: "desc" } },
      invoices: { orderBy: { issuedAt: "desc" } },
    },
  });
  if (!project) notFound();

  const pending = project.proposals.filter((p) => p.status === "PENDING");

  return (
    <>
      <header className="rise grid grid-cols-12 gap-x-6 gap-y-10 border-b border-rule pb-10 pt-14 md:pt-20">
        <div className="col-span-12 flex flex-col justify-end lg:col-span-6">
          <Eyebrow className="mb-5">
            <Link href="/portal" className="link hover:text-ink">
              Your projects
            </Link>{" "}
            / <span className="num">{project.reference}</span>
          </Eyebrow>
          <h1 className="text-[48px] leading-[1.02] md:text-[64px]">{project.name}</h1>
          {project.summary && (
            <p className="mt-6 max-w-[52ch] text-[16px] leading-relaxed text-ink-soft">{project.summary}</p>
          )}
        </div>
        <div className="col-span-12 lg:col-span-5 lg:col-start-8">
          <Cover style={project.coverStyle} className="aspect-[4/3] border border-rule" />
        </div>
        <div className="col-span-12">
          <MetaStrip
            items={[
              { label: "Location", value: project.location ?? "—" },
              { label: "Type", value: project.typology ?? "—" },
              { label: "Current phase", value: project.phase },
              { label: "Started", value: <span className="num">{formatDate(project.startedAt)}</span> },
            ]}
          />
        </div>
      </header>

      <Section
        title="Proposals"
        aside={pending.length ? <span className="text-accent-deep">{pending.length} awaiting your decision</span> : undefined}
      >
        <ProposalList
          proposals={project.proposals}
          hrefFor={(p) => `/portal/projects/${project.id}/proposals/${p.id}`}
          empty={
            <EmptyState
              title="Nothing to review just yet."
              hint="When your architects share a design proposal, it will appear here for you to approve or comment on."
            />
          }
        />
      </Section>

      <Section id="files" title="Drawings & documents" aside={`${project.files.length} files`}>
        <FileList
          files={project.files}
          empty={<EmptyState figure="square" title="No documents yet." hint="Surveys, drawings and reports will be gathered here as the project develops." />}
        />
      </Section>

      <Section id="invoices" title="Invoices">
        <InvoiceTable
          invoices={project.invoices}
          payAction={(invoiceId) => payInvoice.bind(null, invoiceId)}
          empty={<EmptyState figure="circle" title="No invoices." hint="Fee invoices for this project will appear here." />}
        />
      </Section>
    </>
  );
}
