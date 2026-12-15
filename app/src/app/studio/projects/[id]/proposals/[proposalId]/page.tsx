import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireStudioUser } from "@/lib/auth";
import { formatDate, relativeDay } from "@/lib/format";
import { MetaStrip, Notice, PageHeader, ProposalStatus } from "@/components/ui";
import { ProposalBody, ProposalResponse } from "@/components/project-parts";

export const metadata: Metadata = { title: "Proposal" };

export default async function StudioProposalPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; proposalId: string }>;
  searchParams: Promise<{ sent?: string }>;
}) {
  const user = await requireStudioUser();
  const { id, proposalId } = await params;
  const { sent } = await searchParams;
  const proposal = await db.proposal.findFirst({
    where: { id: proposalId, projectId: id, project: { studioId: user.studioId } },
    include: { project: { include: { client: true } }, files: { orderBy: { name: "asc" } } },
  });
  if (!proposal) notFound();
  const { project } = proposal;

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href={`/studio/projects/${project.id}`} className="link hover:text-ink">
              {project.name}
            </Link>{" "}
            / Proposal
          </>
        }
        title={proposal.title}
        meta={
          <MetaStrip
            items={[
              { label: "Status", value: <ProposalStatus status={proposal.status} /> },
              { label: "Sent to", value: project.client.name },
              { label: "Sent", value: <span className="num">{formatDate(proposal.sentAt)}</span> },
              {
                label: "Attachments",
                value: <span className="num">{proposal.files.length || "None"}</span>,
              },
            ]}
          />
        }
      />
      {sent && (
        <Notice>
          Proposal sent. {project.client.name} will find it at the top of their project, awaiting a decision.
        </Notice>
      )}

      <div className="rise-2 pt-12">
        {proposal.status === "PENDING" ? (
          <div className="border-l-2 border-accent py-1 pl-6">
            <div className="eyebrow mb-2">Awaiting decision</div>
            <p className="text-[14.5px] text-ink-soft">
              Sent {relativeDay(proposal.sentAt)}. You’ll see {project.client.name.split(" ")[0]}’s answer here, and on
              your overview.
            </p>
          </div>
        ) : (
          <ProposalResponse proposal={proposal} />
        )}
      </div>

      <ProposalBody proposal={proposal} files={proposal.files} />
    </>
  );
}
