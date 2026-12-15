"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  pendingLabel,
  className = "btn btn-primary",
  name,
  value,
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} name={name} value={value}>
      {pending ? (pendingLabel ?? "One moment…") : children}
    </button>
  );
}

export function CopyField({ value, label = "Copy link" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-stretch border border-rule-strong">
      <input
        readOnly
        value={value}
        onFocus={(e) => e.currentTarget.select()}
        className="num min-w-0 flex-1 bg-paper-raised px-3 py-2 font-mono text-[12px] text-ink-soft outline-none"
      />
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        }}
        className="border-l border-rule-strong px-4 text-[12px] font-medium tracking-[0.04em] transition-colors hover:bg-ink hover:text-paper"
      >
        {copied ? "Copied" : label}
      </button>
    </div>
  );
}
