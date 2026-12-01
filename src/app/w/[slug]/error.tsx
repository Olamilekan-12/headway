"use client";

import { Action } from "@/components/ui/action";

export default function WorkspaceError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-md py-24">
      <h1 className="text-[2rem]">This page could not be opened</h1>
      <p className="mb-5 mt-3 text-[1.02rem] leading-relaxed text-ink-2">Something went wrong on our side. Nothing you did has been lost. Try again, and if it keeps happening, quote the reference below.</p>
      {error.digest && <p className="mb-5 font-mono text-[12px] text-ink-3">ref {error.digest}</p>}
      <Action look="solid" onClick={reset}>
        Try again
      </Action>
    </div>
  );
}
