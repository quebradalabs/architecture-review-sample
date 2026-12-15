"use server";

import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireClientUser } from "@/lib/auth";

export async function respondToProposal(proposalId: string, formData: FormData) {
  const user = await requireClientUser();
  const proposal = await db.proposal.findFirst({
    where: { id: proposalId, project: { clientId: user.clientId } },
  });
  if (!proposal) notFound();

  const base = `/portal/projects/${proposal.projectId}/proposals/${proposal.id}`;
  if (proposal.status !== "PENDING") redirect(base);

  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (decision !== "APPROVED" && decision !== "CHANGES_REQUESTED") redirect(base);
  if (decision === "CHANGES_REQUESTED" && !note) redirect(`${base}?error=note#respond`);

  await db.proposal.update({
    where: { id: proposal.id },
    data: {
      status: decision,
      responseNote: note || null,
      respondedAt: new Date(),
      respondedBy: user.name,
    },
  });
  redirect(`${base}?responded=1`);
}

export async function payInvoice(invoiceId: string) {
  const user = await requireClientUser();
  const invoice = await db.invoice.findFirst({
    where: { id: invoiceId, project: { clientId: user.clientId } },
  });
  if (!invoice) notFound();
  // Placeholder for a real payment provider: mark as paid immediately.
  if (invoice.status !== "PAID") {
    await db.invoice.update({
      where: { id: invoice.id },
      data: { status: "PAID", paidAt: new Date() },
    });
  }
  redirect(`/portal/invoices?paid=${invoice.id}`);
}
