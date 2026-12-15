import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireStudioUser } from "@/lib/auth";
import { PHASES } from "@/lib/constants";
import { createProject } from "@/actions/studio";
import { EmptyState, Field, Notice, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/client-ui";

export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<{ error?: string; client?: string }> }) {
  const user = await requireStudioUser();
  const { error, client: preselect } = await searchParams;
  const clients = await db.client.findMany({ where: { studioId: user.studioId }, orderBy: { name: "asc" } });

  return (
    <>
      <PageHeader eyebrow="Projects / New" title="Begin a new project." lede="Give it a name and a client. Everything else can be refined later." />

      {error && <Notice>Please give the project a name and choose a client.</Notice>}

      {clients.length === 0 ? (
        <div className="pt-14">
          <EmptyState
            title="Invite a client first."
            hint="Projects belong to a client. Invite one, then return here."
            action={<Link href="/studio/clients" className="btn btn-primary">Invite a client</Link>}
          />
        </div>
      ) : (
        <form action={createProject} className="rise-2 grid grid-cols-12 gap-x-6 gap-y-10 pt-14">
          <div className="col-span-12 lg:col-span-3">
            <div className="eyebrow">01 — Identity</div>
          </div>
          <div className="col-span-12 grid grid-cols-6 gap-x-6 gap-y-8 lg:col-span-8">
            <Field label="Project name" className="col-span-6 md:col-span-4">
              <input name="name" required className="field font-serif !text-[22px]" placeholder="Casa Vidal" />
            </Field>
            <Field label="Reference" hint="Leave blank to number automatically." className="col-span-6 md:col-span-2">
              <input name="reference" className="field num" placeholder="IM-2470" />
            </Field>
            <Field label="Client" className="col-span-6 md:col-span-3">
              <select name="clientId" required defaultValue={preselect ?? ""} className="field">
                <option value="" disabled>
                  Choose a client
                </option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.company ? ` — ${c.company}` : ""}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Phase" className="col-span-6 md:col-span-3">
              <select name="phase" defaultValue={PHASES[0]} className="field">
                {PHASES.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </Field>
          </div>

          <div className="col-span-12 border-t border-rule lg:col-span-11" />

          <div className="col-span-12 lg:col-span-3">
            <div className="eyebrow">02 — Context</div>
          </div>
          <div className="col-span-12 grid grid-cols-6 gap-x-6 gap-y-8 lg:col-span-8">
            <Field label="Location" className="col-span-6 md:col-span-3">
              <input name="location" className="field" placeholder="Comporta, Portugal" />
            </Field>
            <Field label="Typology" className="col-span-6 md:col-span-3">
              <input name="typology" className="field" placeholder="New-build residence" />
            </Field>
            <Field label="Summary" hint="Shown to the client at the top of their project." className="col-span-6">
              <textarea name="summary" className="field" placeholder="A single-storey house arranged around a walled courtyard…" />
            </Field>
          </div>

          <div className="col-span-12 flex items-center gap-6 border-t border-ink pt-6 lg:col-span-8 lg:col-start-4">
            <SubmitButton pendingLabel="Creating…">Create project</SubmitButton>
            <Link href="/studio/projects" className="link text-[13px] text-ink-mute hover:text-ink">
              Cancel
            </Link>
          </div>
        </form>
      )}
    </>
  );
}
