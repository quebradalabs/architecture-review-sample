import { logout } from "@/actions/auth";
import { Wordmark } from "./brand";
import { NavLinks } from "./nav-links";
import { initials } from "@/lib/format";

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1240px] px-6 md:px-10 ${className}`}>{children}</div>;
}

export function Shell({
  brand,
  links,
  userName,
  userNote,
  children,
}: {
  brand: React.ReactNode;
  links: { href: string; label: string; exact?: boolean }[];
  userName: string;
  userNote?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-rule bg-paper">
        <Container className="flex h-[68px] items-center justify-between gap-8">
          <div className="flex min-w-0 items-center gap-12">
            {brand}
            <div className="hidden md:block">
              <NavLinks links={links} />
            </div>
          </div>
          <div className="flex items-center gap-5">
            <div className="hidden text-right leading-tight sm:block">
              <div className="text-[13px] text-ink">{userName}</div>
              {userNote && <div className="text-[11.5px] text-ink-mute">{userNote}</div>}
            </div>
            <span
              aria-hidden
              className="hidden size-8 items-center justify-center border border-rule-strong font-serif text-[13px] sm:flex"
            >
              {initials(userName)}
            </span>
            <form action={logout}>
              <button className="link text-[12.5px] text-ink-mute hover:text-ink" type="submit">
                Sign out
              </button>
            </form>
          </div>
        </Container>
        <Container className="pb-3 md:hidden">
          <NavLinks links={links} />
        </Container>
      </header>
      <main className="flex-1 pb-28">
        <Container>{children}</Container>
      </main>
      <footer className="border-t border-rule">
        <Container className="flex h-16 items-center justify-between text-[12px] text-ink-mute">
          <Wordmark href="/" />
          <span>Client portals for architecture &amp; interiors</span>
        </Container>
      </footer>
    </div>
  );
}
