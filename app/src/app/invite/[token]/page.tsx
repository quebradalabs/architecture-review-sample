import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { AuthFrame } from "@/components/auth-frame";
import { InviteForm } from "./invite-form";

export const metadata: Metadata = { title: "Your invitation" };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invite = await db.invite.findUnique({
    where: { token },
    include: { client: { include: { studio: true, user: true, projects: { select: { name: true } } } } },
  });
  const valid = invite && !invite.acceptedAt && !invite.client.user;

  if (!valid) {
    return (
      <AuthFrame statement="This invitation has been used." caption="Each invitation link works once.">
        <div className="eyebrow mb-4">Invitation</div>
        <h1 className="text-[36px] leading-[1.08]">This link is no longer active.</h1>
        <p className="mt-4 text-[14px] leading-relaxed text-ink-soft">
          It may already have been accepted, or the studio may have sent a newer one. If you have an account, sign in
          below; otherwise ask your studio for a fresh link.
        </p>
        <Link href="/login" className="btn btn-primary mt-10 w-full">
          Go to sign in
        </Link>
      </AuthFrame>
    );
  }

  const { client } = invite;
  const firstName = client.name.split(" ")[0];
  const projects = client.projects.map((p) => p.name);

  return (
    <AuthFrame
      statement={
        <>
          {client.studio.name}
          <span className="block text-ink-mute">would like to share your project with you.</span>
        </>
      }
      caption="You’ll review proposals, find every drawing and document, and settle invoices — all in one place, kept by your studio."
    >
      <div className="eyebrow mb-4">Invitation</div>
      <h1 className="text-[40px] leading-[1.05]">Welcome, {firstName}.</h1>
      <p className="mt-3 text-[14px] leading-relaxed text-ink-mute">
        Choose a password to open your portal
        {projects.length > 0 && (
          <>
            {" "}for <span className="text-ink">{projects.join(", ")}</span>
          </>
        )}
        .
      </p>
      <dl className="mt-8 border-y border-rule py-4 text-[14px]">
        <dt className="eyebrow mb-1">Your email</dt>
        <dd>{client.email}</dd>
      </dl>
      <InviteForm token={token} />
    </AuthFrame>
  );
}
