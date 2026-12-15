import Link from "next/link";
import { formatMoney } from "@/lib/format";

export function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`eyebrow ${className}`}>{children}</div>;
}

export function PageHeader({
  eyebrow,
  title,
  lede,
  actions,
  meta,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  lede?: React.ReactNode;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}) {
  return (
    <header className="rise border-b border-rule pb-10 pt-14 md:pt-20">
      <div className="grid grid-cols-12 items-end gap-x-6 gap-y-6">
        <div className="col-span-12 lg:col-span-8">
          {eyebrow && <Eyebrow className="mb-5">{eyebrow}</Eyebrow>}
          <h1 className="text-[44px] leading-[1.02] md:text-[60px]">{title}</h1>
          {lede && <p className="mt-5 max-w-[56ch] text-[16px] leading-relaxed text-ink-soft">{lede}</p>}
        </div>
        {actions && (
          <div className="col-span-12 flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">{actions}</div>
        )}
      </div>
      {meta && <div className="mt-10">{meta}</div>}
    </header>
  );
}

/** Definition-list style metadata strip, separated by hairlines. */
export function MetaStrip({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-2 border-t border-rule md:grid-cols-4">
      {items.map((it, i) => (
        <div
          key={it.label}
          className={`border-b border-rule py-4 pr-4 md:border-b-0 ${i % 4 !== 0 ? "md:border-l md:pl-5" : ""} ${i % 2 === 1 ? "border-l pl-5 md:pl-5" : ""}`}
        >
          <dt className="eyebrow mb-1.5">{it.label}</dt>
          <dd className="text-[14px] text-ink">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Section({
  title,
  eyebrow,
  aside,
  children,
  className = "",
  id,
}: {
  title: React.ReactNode;
  eyebrow?: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`rise-2 pt-14 ${className}`}>
      <div className="mb-6 flex items-end justify-between gap-6 border-b border-ink pb-3">
        <div>
          {eyebrow && <Eyebrow className="mb-2">{eyebrow}</Eyebrow>}
          <h2 className="text-[26px] leading-tight">{title}</h2>
        </div>
        {aside && <div className="shrink-0 text-[13px] text-ink-mute">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

type Tone = "accent" | "ink" | "hollow" | "faint";

export function StatusMark({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  const dot = {
    accent: "bg-accent",
    ink: "bg-ink",
    hollow: "border border-ink bg-transparent",
    faint: "bg-ink-faint",
  }[tone];
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-[12.5px] text-ink-soft">
      <span className={`inline-block size-[7px] rounded-full ${dot}`} aria-hidden />
      {children}
    </span>
  );
}

export function ProposalStatus({ status }: { status: string }) {
  if (status === "APPROVED") return <StatusMark tone="ink">Approved</StatusMark>;
  if (status === "CHANGES_REQUESTED") return <StatusMark tone="hollow">Changes requested</StatusMark>;
  return <StatusMark tone="accent">Awaiting decision</StatusMark>;
}

export function InvoiceStatus({ status, dueAt }: { status: string; dueAt: Date }) {
  if (status === "PAID") return <StatusMark tone="ink">Paid</StatusMark>;
  if (dueAt < new Date()) return <StatusMark tone="accent">Overdue</StatusMark>;
  return <StatusMark tone="hollow">Outstanding</StatusMark>;
}

export function ProjectStatus({ status }: { status: string }) {
  if (status === "COMPLETED") return <StatusMark tone="faint">Completed</StatusMark>;
  if (status === "ON_HOLD") return <StatusMark tone="hollow">On hold</StatusMark>;
  return <StatusMark tone="ink">Active</StatusMark>;
}

export function Money({ cents, currency = "EUR", className = "" }: { cents: number; currency?: string; className?: string }) {
  return <span className={`num ${className}`}>{formatMoney(cents, currency)}</span>;
}

/** A considered empty state: a small line drawing, a serif sentence, a quiet hint. */
export function EmptyState({
  title,
  hint,
  action,
  figure = "arch",
}: {
  title: string;
  hint?: React.ReactNode;
  action?: React.ReactNode;
  figure?: "arch" | "square" | "circle";
}) {
  return (
    <div className="flex flex-col items-center border border-dashed border-rule px-6 py-16 text-center">
      <svg width="56" height="56" viewBox="0 0 56 56" fill="none" className="mb-6 text-ink-faint" aria-hidden>
        {figure === "arch" && (
          <>
            <path d="M14 50 V26 a14 14 0 0 1 28 0 V50" stroke="currentColor" />
            <line x1="4" y1="50" x2="52" y2="50" stroke="currentColor" />
            <circle cx="28" cy="26" r="2.5" fill="var(--color-accent)" />
          </>
        )}
        {figure === "square" && (
          <>
            <rect x="10" y="10" width="36" height="36" stroke="currentColor" />
            <rect x="21" y="21" width="14" height="14" stroke="var(--color-accent)" />
          </>
        )}
        {figure === "circle" && (
          <>
            <circle cx="28" cy="28" r="18" stroke="currentColor" />
            <line x1="4" y1="46" x2="52" y2="46" stroke="currentColor" />
            <circle cx="28" cy="28" r="3" fill="var(--color-accent)" />
          </>
        )}
      </svg>
      <p className="font-serif text-[22px] leading-snug text-ink">{title}</p>
      {hint && <p className="mt-2 max-w-[44ch] text-[14px] text-ink-mute">{hint}</p>}
      {action && <div className="mt-7">{action}</div>}
    </div>
  );
}

export function Stat({
  label,
  value,
  note,
  href,
}: {
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
  href?: string;
}) {
  const body = (
    <>
      <Eyebrow className="mb-4">{label}</Eyebrow>
      <div className="num font-serif text-[44px] leading-none tracking-tight">{value}</div>
      {note && <div className="mt-3 text-[13px] text-ink-mute">{note}</div>}
    </>
  );
  const cls = "block h-full border-rule py-7 pr-6 transition-colors duration-200";
  return href ? (
    <Link href={href} className={`${cls} group hover:text-accent-deep`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="eyebrow mb-1.5 block">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[12px] text-ink-mute">{hint}</span>}
    </label>
  );
}

export function FileGlyph({ ext }: { ext: string }) {
  return (
    <span className="num inline-flex h-11 w-9 shrink-0 items-end justify-start border border-rule-strong bg-paper-raised p-1 text-[8.5px] font-medium tracking-[0.08em] text-ink-soft">
      {ext.slice(0, 4) || "FILE"}
    </span>
  );
}

export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="rise mt-8 border-l-2 border-accent bg-accent-wash/40 px-5 py-4 text-[14px] text-ink">
      {children}
    </div>
  );
}
