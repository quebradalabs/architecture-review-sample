import Link from "next/link";
import { requireClientUser } from "@/lib/auth";
import { Shell } from "@/components/shell";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireClientUser();
  return (
    <Shell
      brand={
        <Link href="/portal" className="group flex flex-col leading-none">
          <span className="font-serif text-[20px] tracking-[-0.01em] transition-colors group-hover:text-accent-deep">
            {user.studio.name}
          </span>
          <span className="eyebrow mt-1.5 !text-[9.5px]">Client portal</span>
        </Link>
      }
      links={[
        { href: "/portal", label: "Projects", exact: true },
        { href: "/portal/invoices", label: "Invoices" },
      ]}
      userName={user.name}
      userNote={user.client?.company ?? undefined}
    >
      {children}
    </Shell>
  );
}
