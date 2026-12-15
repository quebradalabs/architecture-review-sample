import Link from "next/link";

export function Wordmark({ href = "/", size = "md" }: { href?: string; size?: "md" | "lg" }) {
  return (
    <Link href={href} className="group inline-flex items-baseline gap-2.5" aria-label="Marlow">
      <span
        aria-hidden
        className="inline-block size-[9px] translate-y-[-1px] bg-accent transition-transform duration-500 ease-[var(--ease-quiet)] group-hover:rotate-45"
      />
      <span className={`font-serif tracking-[-0.01em] ${size === "lg" ? "text-[30px]" : "text-[22px]"}`}>Marlow</span>
    </Link>
  );
}
