import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireStudioUser } from "@/lib/auth";
import { EmptyState, PageHeader, ProjectStatus, Section } from "@/components/ui";
import { ProjectCard } from "@/components/project-parts";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const user = await requireStudioUser();
  const projects = await db.project.findMany({
    where: { studioId: user.studioId },
    include: { client: true, _count: { select: { proposals: { where: { status: "PENDING" } } } } },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });
  const active = projects.filter((p) => p.status !== "COMPLETED");
  const archive = projects.filter((p) => p.status === "COMPLETED");

  return (
    <>
      <PageHeader
        eyebrow="Projects"
        title="The work in hand."
        lede={`${active.length} ongoing ${active.length === 1 ? "commission" : "commissions"}${archive.length ? `, ${archive.length} completed` : ""}.`}
        actions={
          <Link href="/studio/projects/new" className="btn btn-primary">
            New project
          </Link>
        }
      />

      <Section title="Ongoing">
        {active.length === 0 ? (
          <EmptyState
            title="No projects yet."
            hint="Each project gathers proposals, files and invoices for one client."
            action={<Link href="/studio/projects/new" className="btn btn-primary">Create a project</Link>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {active.map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                href={`/studio/projects/${p.id}`}
                subtitle={`${p.client.name} · ${p.location ?? ""}`}
                pending={p._count.proposals}
              />
            ))}
          </div>
        )}
      </Section>

      {archive.length > 0 && (
        <Section title="Completed">
          <ul className="-mt-6">
            {archive.map((p) => (
              <li key={p.id} className="border-b border-rule">
                <Link
                  href={`/studio/projects/${p.id}`}
                  className="row-hover group grid grid-cols-12 items-baseline gap-4 px-1 py-4"
                >
                  <span className="num col-span-2 text-[13px] text-ink-mute">{p.reference}</span>
                  <span className="col-span-6 font-serif text-[19px] group-hover:text-accent-deep">{p.name}</span>
                  <span className="col-span-2 text-[13px] text-ink-mute">{p.client.name}</span>
                  <span className="col-span-2 text-right">
                    <ProjectStatus status={p.status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
