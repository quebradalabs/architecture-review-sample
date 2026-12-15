import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireStudioUser } from "@/lib/auth";
import { createProposal } from "@/actions/studio";
import { Field, Notice, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/client-ui";

export const metadata: Metadata = { title: "New proposal" };

export default async function NewProposalPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireStudioUser();
  const { id } = await params;
  const { error } = await searchParams;
  const project = await db.project.findFirst({ where: { id, studioId: user.studioId }, include: { client: true } });
  if (!project) notFound();

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href={`/studio/projects/${project.id}`} className="link hover:text-ink">
              {project.name}
            </Link>{" "}
            / New proposal
          </>
        }
        title="Present a proposal."
        lede={`${project.client.name} will be asked to approve it or request changes. Write as you would speak to them across the table.`}
      />
      {error && <Notice>A proposal needs a title and a description.</Notice>}

      <form action={createProposal.bind(null, project.id)} className="rise-2 grid grid-cols-12 gap-x-6 gap-y-10 pt-14">
        <div className="col-span-12 space-y-10 lg:col-span-8">
          <Field label="Title">
            <input
              name="title"
              required
              className="field font-serif !text-[30px] !leading-tight"
              placeholder="Kitchen and dining layout, option B"
            />
          </Field>
          <Field label="Description" hint="Separate paragraphs with a blank line. The first paragraph is set as the introduction.">
            <textarea
              name="description"
              required
              className="field min-h-[16rem] !text-[16px]"
              placeholder="Following our conversation on site, we have…"
            />
          </Field>
        </div>
        <aside className="col-span-12 space-y-6 lg:col-span-4">
          <div className="eyebrow">Drawings &amp; documents</div>
          <input type="file" name="files" multiple accept="image/*,application/pdf" className="field" />
          <p className="text-[12.5px] leading-relaxed text-ink-mute">
            Images are presented full width beneath your text, in the order you add them. PDFs are listed as documents
            to open or download.
          </p>
        </aside>
        <div className="col-span-12 flex items-center gap-6 border-t border-ink pt-6 lg:col-span-8">
          <SubmitButton pendingLabel="Sending…">Send to {project.client.name.split(" ")[0]}</SubmitButton>
          <Link href={`/studio/projects/${project.id}`} className="link text-[13px] text-ink-mute hover:text-ink">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
