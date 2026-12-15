"use client";

import { useActionState } from "react";
import { login } from "@/actions/auth";
import { SubmitButton } from "@/components/client-ui";

export function LoginForm() {
  const [state, action] = useActionState(login, undefined);
  return (
    <form action={action} className="mt-10 space-y-7">
      <label className="block">
        <span className="eyebrow mb-1.5 block">Email</span>
        <input name="email" type="email" autoComplete="email" required className="field" placeholder="you@studio.com" />
      </label>
      <label className="block">
        <span className="eyebrow mb-1.5 block">Password</span>
        <input name="password" type="password" autoComplete="current-password" required className="field" />
      </label>
      {state?.error && (
        <p role="alert" className="border-l-2 border-accent pl-3 text-[13px] text-accent-deep">
          {state.error}
        </p>
      )}
      <SubmitButton className="btn btn-primary w-full" pendingLabel="Signing in…">
        Continue
      </SubmitButton>
    </form>
  );
}
