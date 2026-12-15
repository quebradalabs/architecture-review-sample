import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireClientUser } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import { payInvoice } from "@/actions/portal";
import { EmptyState, Notice, PageHeader, Section } from "@/components/ui";
import { InvoiceTable } from "@/components/project-parts";

export const metadata: Metadata = { title: "Invoices" };

export default async function PortalInvoicesPage({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const user = await requireClientUser();
  const { paid } = await searchParams;
  const invoices = await db.invoice.findMany({
    where: { project: { clientId: user.clientId } },
    include: { project: true },
    orderBy: [{ status: "desc" }, { dueAt: "asc" }],
  });
  const unpaid = invoices.filter((i) => i.status === "UNPAID");
  const settled = invoices.filter((i) => i.status === "PAID");
  const outstanding = unpaid.reduce((s, i) => s + i.amountCents, 0);
  const justPaid = paid ? invoices.find((i) => i.id === paid) : undefined;

  return (
    <>
      <PageHeader
        eyebrow="Invoices"
        title={unpaid.length ? "Fees to settle." : "All settled."}
        lede={
          unpaid.length
            ? `${formatMoney(outstanding)} outstanding across ${unpaid.length} ${unpaid.length === 1 ? "invoice" : "invoices"}.`
            : `Thank you. There is nothing outstanding with ${user.studio.name}.`
        }
      />
      {justPaid && (
        <Notice>
          Payment received for invoice <span className="num">{justPaid.number}</span>. A receipt will be sent by{" "}
          {user.studio.name}.
        </Notice>
      )}

      <Section title="Outstanding">
        <InvoiceTable
          invoices={unpaid}
          showProject
          payAction={(id) => payInvoice.bind(null, id)}
          empty={<EmptyState figure="square" title="Nothing to pay." hint="New invoices from your studio will appear here." />}
        />
      </Section>
      <Section title="Settled">
        <InvoiceTable
          invoices={settled}
          showProject
          empty={<EmptyState figure="circle" title="No payments yet." hint="Paid invoices are kept here for your records." />}
        />
      </Section>
    </>
  );
}
