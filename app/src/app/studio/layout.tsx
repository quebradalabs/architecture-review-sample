import { requireStudioUser } from "@/lib/auth";
import { Shell } from "@/components/shell";
import { Wordmark } from "@/components/brand";

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStudioUser();
  return (
    <Shell
      brand={
        <div className="flex items-baseline gap-4">
          <Wordmark href="/studio" />
          <span className="hidden border-l border-rule pl-4 text-[12.5px] text-ink-mute lg:inline">
            {user.studio.name}
          </span>
        </div>
      }
      links={[
        { href: "/studio", label: "Overview", exact: true },
        { href: "/studio/projects", label: "Projects" },
        { href: "/studio/clients", label: "Clients" },
        { href: "/studio/invoices", label: "Invoices" },
      ]}
      userName={user.name}
      userNote={user.title ?? undefined}
    >
      {children}
    </Shell>
  );
}
