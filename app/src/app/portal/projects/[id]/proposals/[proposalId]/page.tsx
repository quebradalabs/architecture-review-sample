import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireClientUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { respondToProposal } from "@/actions/portal";
import { MetaStrip, Notice, PageHeader, ProposalStatus } from "@/components/ui";
import { ProposalBody, ProposalResponse } from "@/components/project-parts";
import { SubmitButton } from "@/components/client-ui";

export const metadata: Metadata = { title: "Proposal" };

export default async function PortalProposalPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; proposalId: string }>;
  searchParams: Promise<{ responded?: string; error?: string }>;
}) {
  const user = await requireClientUser();
  const { id, proposalId } = await params;
  const { responded, error } = await searchParams;
  const proposal = await db.proposal.findFirst({
    where: { id: proposalId, projectId: id, project: { clientId: user.clientId } },
    include: { project: true, files: { orderBy: { name: "asc" } } },
  });
  if (!proposal) notFound();
  const { project } = proposal;
  const isPending = proposal.status === "PENDING";

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href={`/portal/projects/${project.id}`} className="link hover:text-ink">
              {project.name}
            </Link>{" "}
            / Proposal
          </>
        }
        title={proposal.title}
        actions={
          isPending ? (
            <a href="#respond" className="btn btn-primary">
              Give your decision
            </a>
          ) : undefined
        }
        meta={
          <MetaStrip
            items={[
              { label: "Status", value: <ProposalStatus status={proposal.status} /> },
              { label: "From", value: user.studio.name },
              { label: "Sent", value: <span className="num">{formatDate(proposal.sentAt)}</span> },
              { label: "Phase", value: project.phase },
            ]}
          />
        }
      />

      {responded && (
        <Notice>
          Thank you — your response has been sent to {user.studio.name}.
          {proposal.status === "APPROVED"
            ? " They’ll take the next step from here."
            : " They’ll be in touch with a revised proposal."}
        </Notice>
      )}

      {!isPending && (
        <div className="rise-2 pt-12">
          <ProposalResponse proposal={proposal} />
        </div>
      )}

      <ProposalBody proposal={proposal} files={proposal.files} />

      {isPending && (
        <section id="respond" className="rise-3 mt-20 scroll-mt-24 border-t border-ink pt-10">
          <div className="grid grid-cols-12 gap-x-6 gap-y-8">
            <div className="col-span-12 lg:col-span-4">
              <div className="eyebrow mb-3">Your decision</div>
              <h2 className="text-[32px] leading-[1.1]">How would you like to proceed?</h2>
              <p className="mt-4 text-[14px] leading-relaxed text-ink-mute">
                Approving lets the studio move to the next step. If something isn’t right, ask for changes and tell
                them what you’d like to see — they’ll come back with a revision.
              </p>
            </div>
            <form action={respondToProposal.bind(null, proposal.id)} className="col-span-12 lg:col-span-7 lg:col-start-6">
              <label className="block">
                <span className="eyebrow mb-2 block">Comment</span>
                <textarea
                  name="note"
                  className="field min-h-[9rem]"
                  placeholder="Optional when approving. When asking for changes, describe what you’d like to see."
                />
              </label>
              {error === "note" && (
                <p role="alert" className="mt-3 border-l-2 border-accent pl-3 text-[13px] text-accent-deep">
                  Please add a comment so the studio knows what to change.
                </p>
              )}
              <div className="mt-6 flex flex-wrap gap-3">
                <SubmitButton name="decision" value="APPROVED" className="btn btn-primary">
                  Approve proposal
                </SubmitButton>
                <SubmitButton name="decision" value="CHANGES_REQUESTED" className="btn btn-secondary">
                  Request changes
                </SubmitButton>
              </div>
            </form>
          </div>
        </section>
      )}
    </>
  );
}
