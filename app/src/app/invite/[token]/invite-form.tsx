"use client";

import { useActionState } from "react";
import { acceptInvite } from "@/actions/auth";
import { SubmitButton } from "@/components/client-ui";

export function InviteForm({ token }: { token: string }) {
  const [state, action] = useActionState(acceptInvite, undefined);
  return (
    <form action={action} className="mt-8 space-y-7">
      <input type="hidden" name="token" value={token} />
      <label className="block">
        <span className="eyebrow mb-1.5 block">Choose a password</span>
        <input name="password" type="password" autoComplete="new-password" minLength={8} required className="field" />
        <span className="mt-1.5 block text-[12px] text-ink-mute">At least 8 characters.</span>
      </label>
      <label className="block">
        <span className="eyebrow mb-1.5 block">Confirm password</span>
        <input name="confirm" type="password" autoComplete="new-password" required className="field" />
      </label>
      {state?.error && (
        <p role="alert" className="border-l-2 border-accent pl-3 text-[13px] text-accent-deep">
          {state.error}
        </p>
      )}
      <SubmitButton className="btn btn-primary w-full" pendingLabel="Opening your portal…">
        Open my portal
      </SubmitButton>
    </form>
  );
}
