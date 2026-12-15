import Link from "next/link";
import { Wordmark } from "@/components/brand";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col px-6 py-10 md:px-12">
      <Wordmark />
      <div className="rise mx-auto flex max-w-[560px] flex-1 flex-col items-start justify-center">
        <svg width="72" height="72" viewBox="0 0 56 56" fill="none" className="mb-10 text-ink-faint" aria-hidden>
          <path d="M14 50 V26 a14 14 0 0 1 28 0 V50" stroke="currentColor" />
          <line x1="4" y1="50" x2="52" y2="50" stroke="currentColor" />
          <circle cx="28" cy="26" r="2.5" fill="var(--color-accent)" />
        </svg>
        <div className="eyebrow mb-4">Not found</div>
        <h1 className="text-[48px] leading-[1.04]">This room doesn’t exist.</h1>
        <p className="mt-5 text-[15px] leading-relaxed text-ink-soft">
          The page may have moved, or it may belong to a project you don’t have access to.
        </p>
        <Link href="/" className="btn btn-primary mt-10">
          Return home
        </Link>
      </div>
    </main>
  );
}
