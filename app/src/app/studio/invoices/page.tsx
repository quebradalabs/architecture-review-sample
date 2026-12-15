import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireStudioUser } from "@/lib/auth";
import { EmptyState, Money, PageHeader, Section, Stat } from "@/components/ui";
import { InvoiceTable } from "@/components/project-parts";

export const metadata: Metadata = { title: "Invoices" };

export default async function StudioInvoicesPage() {
  const user = await requireStudioUser();
  const invoices = await db.invoice.findMany({
    where: { project: { studioId: user.studioId } },
    include: { project: { include: { client: true } } },
    orderBy: [{ status: "desc" }, { issuedAt: "desc" }],
  });
  const now = new Date();
  const unpaid = invoices.filter((i) => i.status === "UNPAID");
  const paid = invoices.filter((i) => i.status === "PAID");
  const sum = (xs: typeof invoices) => xs.reduce((s, i) => s + i.amountCents, 0);
  const yearStart = new Date(now.getFullYear(), 0, 1);

  return (
    <>
      <PageHeader eyebrow="Invoices" title="Fees, issued and settled." />

      <div className="rise-2 grid grid-cols-1 border-b border-rule sm:grid-cols-3 [&>*:nth-child(n+2)]:sm:border-l [&>*:nth-child(n+2)]:sm:pl-6">
        <Stat label="Outstanding" value={<Money cents={sum(unpaid)} className="text-[36px]" />} note={`${unpaid.length} invoices`} />
        <Stat
          label="Overdue"
          value={<Money cents={sum(unpaid.filter((i) => i.dueAt < now))} className="text-[36px]" />}
          note={`${unpaid.filter((i) => i.dueAt < now).length} past their due date`}
        />
        <Stat
          label={`Received in ${now.getFullYear()}`}
          value={<Money cents={sum(paid.filter((i) => i.paidAt && i.paidAt >= yearStart))} className="text-[36px]" />}
          note={`${paid.length} settled in total`}
        />
      </div>

      <Section title="Outstanding">
        <InvoiceTable
          invoices={unpaid}
          showClient
          showProject
          empty={<EmptyState figure="square" title="Nothing outstanding." hint="Every invoice has been settled." />}
        />
      </Section>
      <Section title="Settled">
        <InvoiceTable
          invoices={paid}
          showClient
          showProject
          empty={<EmptyState figure="circle" title="No payments yet." hint="Settled invoices are kept here for your records." />}
        />
      </Section>
    </>
  );
}
