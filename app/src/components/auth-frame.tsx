import { Wordmark } from "./brand";

/** Shared split layout for sign-in and invitation pages. */
export function AuthFrame({
  statement,
  caption,
  children,
}: {
  statement: React.ReactNode;
  caption: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="grid min-h-dvh grid-cols-1 lg:grid-cols-12">
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-rule bg-paper-deep px-14 py-12 lg:col-span-7 lg:flex">
        <Wordmark size="lg" />

        <svg
          viewBox="0 0 600 420"
          className="rise pointer-events-none absolute right-[-40px] top-1/2 w-[78%] -translate-y-[58%] text-ink-faint"
          fill="none"
          aria-hidden
        >
          <line x1="0" y1="360" x2="600" y2="360" stroke="currentColor" />
          <line x1="0" y1="380" x2="600" y2="380" stroke="currentColor" strokeDasharray="1 6" />
          <path d="M170 360 V180 a90 90 0 0 1 180 0 V360" stroke="var(--color-ink)" strokeWidth="1" />
          <path d="M200 360 V190 a60 60 0 0 1 120 0 V360 Z" fill="var(--color-accent)" opacity="0.88" />
          <path d="M380 360 V250 a45 45 0 0 1 90 0 V360" stroke="var(--color-ink)" strokeWidth="1" />
          <rect x="490" y="290" width="70" height="70" stroke="var(--color-ink)" strokeWidth="1" />
          <circle cx="470" cy="110" r="28" stroke="currentColor" />
        </svg>

        <div className="rise-2 relative max-w-[30ch]">
          <p className="font-serif text-[52px] leading-[1.04] tracking-[-0.02em]">{statement}</p>
          <p className="mt-6 max-w-[42ch] text-[15px] leading-relaxed text-ink-soft">{caption}</p>
        </div>
      </aside>

      <section className="flex flex-col px-6 py-10 sm:px-12 lg:col-span-5 lg:px-16 lg:py-12">
        <div className="lg:hidden">
          <Wordmark />
        </div>
        <div className="rise-3 mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-16">{children}</div>
        <footer className="flex justify-between text-[12px] text-ink-mute">
          <span>Client portals for architecture &amp; interiors</span>
          <span className="num">© {new Date().getFullYear()}</span>
        </footer>
      </section>
    </main>
  );
}
