"use client";

import { useActionState } from "react";
import { joinWithCode } from "@/app/workspace-actions";
import { AlertIcon } from "@/components/icons";
import { Action } from "@/components/ui/action";

export function JoinCard({ code }: { code: string }) {
  const [state, action, pending] = useActionState(joinWithCode, null);
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="code" value={code} />
      {state?.error && (
        <p role="alert" className="flex items-start justify-center gap-2.5 rounded-xl bg-alarm-wash px-4 py-3 text-left text-[14px] font-semibold text-alarm">
          <AlertIcon className="mt-0.5 size-4 shrink-0" />
          {state.error}
        </p>
      )}
      <Action type="submit" look="solid" size="lg" busy={pending} className="w-full">
        {pending ? "Joining" : "Accept and join"}
      </Action>
    </form>
  );
}
