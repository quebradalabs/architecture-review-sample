import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireStudioUser } from "@/lib/auth";
import { FILE_CATEGORIES, PHASES, PROJECT_STATUS } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { issueInvoice, updateProjectStage, uploadProjectFiles } from "@/actions/studio";
import { EmptyState, Field, MetaStrip, Money, Notice, PageHeader, Section } from "@/components/ui";
import { FileList, InvoiceTable, ProposalList } from "@/components/project-parts";
import { SubmitButton } from "@/components/client-ui";
import { Cover } from "@/components/cover";

export const metadata: Metadata = { title: "Project" };

export default async function StudioProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireStudioUser();
  const { id } = await params;
  const sp = await searchParams;
  const project = await db.project.findFirst({
    where: { id, studioId: user.studioId },
    include: {
      client: { include: { user: true } },
      proposals: { orderBy: { sentAt: "desc" } },
      files: { orderBy: { uploadedAt: "desc" } },
      invoices: { orderBy: { issuedAt: "desc" } },
    },
  });
  if (!project) notFound();

  const unpaid = project.invoices.filter((i) => i.status === "UNPAID").reduce((s, i) => s + i.amountCents, 0);
  const invoiced = project.invoices.reduce((s, i) => s + i.amountCents, 0);

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href="/studio/projects" className="link hover:text-ink">
              Projects
            </Link>{" "}
            / <span className="num">{project.reference}</span>
          </>
        }
        title={project.name}
        lede={project.summary}
        actions={
          <Link href={`/studio/projects/${project.id}/proposals/new`} className="btn btn-primary">
            Send a proposal
          </Link>
        }
        meta={
          <MetaStrip
            items={[
              { label: "Client", value: project.client.name + (project.client.user ? "" : " (invited)") },
              { label: "Location", value: project.location ?? "—" },
              { label: "Phase", value: project.phase },
              { label: "Started", value: <span className="num">{formatDate(project.startedAt)}</span> },
            ]}
          />
        }
      />

      {sp.uploaded && <Notice>{sp.uploaded === "1" ? "File uploaded" : `${sp.uploaded} files uploaded`} and shared with {project.client.name}.</Notice>}
      {sp.invoiced && <Notice>Invoice issued. {project.client.name} can now pay it from their portal.</Notice>}
      {sp.invoiceError && <Notice>Please add a description and an amount to issue the invoice.</Notice>}

      <Section title="Proposals" aside={`${project.proposals.length} sent`}>
        <ProposalList
          proposals={project.proposals}
          hrefFor={(p) => `/studio/projects/${project.id}/proposals/${p.id}`}
          empty={
            <EmptyState
              title="No proposals yet."
              hint="Share a design for review: a title, a few words of explanation, drawings and documents."
              action={
                <Link href={`/studio/projects/${project.id}/proposals/new`} className="btn btn-primary">
                  Send the first proposal
                </Link>
              }
            />
          }
        />
      </Section>

      <Section id="files" title="Files" aside={`${project.files.length} shared`}>
        <div className="grid grid-cols-12 gap-x-10 gap-y-10">
          <div className="col-span-12 lg:col-span-8">
            <FileList
              files={project.files}
              empty={<EmptyState figure="square" title="No files shared yet." hint="Surveys, briefs, drawings and reports you upload appear here for your client." />}
            />
          </div>
          <form
            action={uploadProjectFiles.bind(null, project.id)}
            className="col-span-12 space-y-6 border-t border-rule pt-5 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0"
          >
            <div className="eyebrow">Upload</div>
            <input type="file" name="files" multiple required className="field" />
            <Field label="Category">
              <select name="category" className="field" defaultValue="Document">
                {FILE_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <SubmitButton className="btn btn-secondary w-full" pendingLabel="Uploading…">
              Share with client
            </SubmitButton>
          </form>
        </div>
      </Section>

      <Section
        id="invoices"
        title="Invoices"
        aside={
          <span className="num">
            <Money cents={invoiced} /> invoiced · <Money cents={unpaid} /> outstanding
          </span>
        }
      >
        <InvoiceTable
          invoices={project.invoices}
          empty={<EmptyState figure="circle" title="No invoices issued." hint="Issue fees by stage; your client can settle them from the portal." />}
        />
        <form
          action={issueInvoice.bind(null, project.id)}
          className="mt-10 grid grid-cols-12 items-end gap-x-6 gap-y-6 border border-rule bg-paper-raised p-6"
        >
          <div className="eyebrow col-span-12">Issue an invoice</div>
          <Field label="Description" className="col-span-12 md:col-span-6">
            <input name="description" required className="field" placeholder="Stage 4 — Technical design" />
          </Field>
          <Field label="Amount (EUR)" className="col-span-6 md:col-span-2">
            <input name="amount" required inputMode="decimal" className="field num text-right" placeholder="12,500.00" />
          </Field>
          <Field label="Terms" className="col-span-6 md:col-span-2">
            <select name="terms" className="field" defaultValue="30">
              <option value="14">14 days</option>
              <option value="30">30 days</option>
              <option value="45">45 days</option>
            </select>
          </Field>
          <div className="col-span-12 md:col-span-2">
            <SubmitButton className="btn btn-primary w-full" pendingLabel="Issuing…">
              Issue
            </SubmitButton>
          </div>
        </form>
      </Section>

      <Section title="Project settings">
        <form action={updateProjectStage.bind(null, project.id)} className="grid grid-cols-12 items-end gap-x-6 gap-y-6">
          <div className="col-span-12 md:col-span-2">
            <Cover style={project.coverStyle} className="aspect-[4/3] border border-rule" />
          </div>
          <Field label="Phase" className="col-span-6 md:col-span-4">
            <select name="phase" defaultValue={project.phase} className="field">
              {PHASES.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </Field>
          <Field label="Status" className="col-span-6 md:col-span-3">
            <select name="status" defaultValue={project.status} className="field">
              {Object.entries(PROJECT_STATUS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <div className="col-span-12 md:col-span-3">
            <SubmitButton className="btn btn-secondary w-full" pendingLabel="Saving…">
              Save changes
            </SubmitButton>
          </div>
        </form>
      </Section>
    </>
  );
}
