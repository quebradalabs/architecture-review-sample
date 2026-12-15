"use server";

import { redirect, notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { newToken, requireStudioUser } from "@/lib/auth";
import { filesFromForm, saveUpload } from "@/lib/storage";
import { COVER_STYLES, FILE_CATEGORIES, PHASES, PROJECT_STATUS } from "@/lib/constants";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

/** Loads a project only if it belongs to the signed-in studio. */
async function ownedProject(projectId: string) {
  const user = await requireStudioUser();
  const project = await db.project.findFirst({ where: { id: projectId, studioId: user.studioId } });
  if (!project) notFound();
  return { user, project };
}

export async function createProject(formData: FormData) {
  const user = await requireStudioUser();
  const name = text(formData, "name");
  const clientId = text(formData, "clientId");
  const phase = text(formData, "phase");
  if (!name || !clientId) redirect("/studio/projects/new?error=missing");

  const client = await db.client.findFirst({ where: { id: clientId, studioId: user.studioId } });
  if (!client) redirect("/studio/projects/new?error=client");

  const count = await db.project.count({ where: { studioId: user.studioId } });
  const project = await db.project.create({
    data: {
      studioId: user.studioId,
      clientId: client.id,
      name,
      reference: text(formData, "reference") || `IM-${2470 + count}`,
      location: text(formData, "location") || null,
      typology: text(formData, "typology") || null,
      summary: text(formData, "summary") || null,
      phase: (PHASES as readonly string[]).includes(phase) ? phase : PHASES[0],
      coverStyle: Math.floor(Math.random() * COVER_STYLES),
    },
  });
  redirect(`/studio/projects/${project.id}`);
}

export async function updateProjectStage(projectId: string, formData: FormData) {
  const { project } = await ownedProject(projectId);
  const phase = text(formData, "phase");
  const status = text(formData, "status");
  await db.project.update({
    where: { id: project.id },
    data: {
      phase: (PHASES as readonly string[]).includes(phase) ? phase : project.phase,
      status: status in PROJECT_STATUS ? status : project.status,
    },
  });
  revalidatePath(`/studio/projects/${project.id}`);
}

export async function uploadProjectFiles(projectId: string, formData: FormData) {
  const { project } = await ownedProject(projectId);
  const category = text(formData, "category");
  const files = filesFromForm(formData, "files");
  for (const file of files) {
    const saved = await saveUpload(project.id, file);
    await db.file.create({
      data: {
        ...saved,
        projectId: project.id,
        category: (FILE_CATEGORIES as readonly string[]).includes(category) ? category : "Document",
      },
    });
  }
  redirect(`/studio/projects/${project.id}?uploaded=${files.length}#files`);
}

export async function createProposal(projectId: string, formData: FormData) {
  const { project } = await ownedProject(projectId);
  const title = text(formData, "title");
  const description = text(formData, "description");
  if (!title || !description) redirect(`/studio/projects/${project.id}/proposals/new?error=missing`);

  const proposal = await db.proposal.create({
    data: { projectId: project.id, title, description },
  });
  for (const file of filesFromForm(formData, "files")) {
    const saved = await saveUpload(project.id, file);
    await db.file.create({
      data: {
        ...saved,
        projectId: project.id,
        proposalId: proposal.id,
        category: saved.mimeType.startsWith("image/") ? "Drawing" : "Document",
      },
    });
  }
  redirect(`/studio/projects/${project.id}/proposals/${proposal.id}?sent=1`);
}

export async function issueInvoice(projectId: string, formData: FormData) {
  const { project } = await ownedProject(projectId);
  const description = text(formData, "description");
  const amount = Number(text(formData, "amount").replace(/[^\d.]/g, ""));
  const days = Number(text(formData, "terms")) || 30;
  if (!description || !Number.isFinite(amount) || amount <= 0) {
    redirect(`/studio/projects/${project.id}?invoiceError=1#invoices`);
  }
  const count = await db.invoice.count({ where: { projectId: project.id } });
  await db.invoice.create({
    data: {
      projectId: project.id,
      number: `${project.reference}-${String(count + 1).padStart(2, "0")}`,
      description,
      amountCents: Math.round(amount * 100),
      dueAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000),
    },
  });
  redirect(`/studio/projects/${project.id}?invoiced=1#invoices`);
}

export async function inviteClient(formData: FormData) {
  const user = await requireStudioUser();
  const name = text(formData, "name");
  const email = text(formData, "email").toLowerCase();
  const company = text(formData, "company");
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) redirect("/studio/clients?error=invalid");

  const existing = await db.client.findUnique({
    where: { studioId_email: { studioId: user.studioId, email } },
  });
  if (existing) redirect(`/studio/clients?error=exists`);

  const client = await db.client.create({
    data: { studioId: user.studioId, name, email, company: company || null },
  });
  await db.invite.create({ data: { clientId: client.id, token: newToken(18) } });
  redirect(`/studio/clients?invited=${client.id}`);
}

export async function renewInvite(clientId: string) {
  const user = await requireStudioUser();
  const client = await db.client.findFirst({
    where: { id: clientId, studioId: user.studioId },
    include: { user: true, invites: { where: { acceptedAt: null } } },
  });
  if (!client || client.user) notFound();
  // Reuse the pending link if there is one, so earlier copies keep working.
  if (client.invites.length === 0) {
    await db.invite.create({ data: { clientId: client.id, token: newToken(18) } });
  }
  redirect(`/studio/clients?invited=${client.id}`);
}
