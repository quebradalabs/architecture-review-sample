import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { AuthFrame } from "@/components/auth-frame";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user));

  return (
    <AuthFrame
      statement={
        <>
          Every decision,
          <br />
          <em className="text-accent-deep">beautifully</em> kept.
        </>
      }
      caption="Proposals, drawings and invoices shared between a studio and the people it builds for — in one quiet place."
    >
      <div className="eyebrow mb-4">Sign in</div>
      <h1 className="text-[40px] leading-[1.05]">Welcome back.</h1>
      <p className="mt-3 text-[14px] text-ink-mute">For studio members and their clients.</p>
      <LoginForm />
      <p className="mt-12 border-t border-rule pt-5 text-[13px] leading-relaxed text-ink-mute">
        Received an invitation from your architect? Open the link in your email to set up your account.
      </p>
    </AuthFrame>
  );
}
