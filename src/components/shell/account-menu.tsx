"use client";

import Link from "next/link";
import { signOut } from "@/app/(access)/actions";
import { Avatar } from "@/components/ui/avatar";
import { Popover } from "@/components/ui/popover";
import { UserIcon } from "@/components/icons";

/** Your name and email, a way to your team, and the way out. */
export function AccountMenu({ id, name, email, slug }: { id: string; name: string; email: string; slug: string }) {
  return (
    <Popover label={`Account: ${name}`} align="right" trigger={<Avatar id={id} name={name} size="md" className="transition-transform hover:scale-105" />} panelClassName="w-72">
      {(close) => (
        <div>
          <div className="flex items-center gap-3 px-3 pb-3 pt-2">
            <Avatar id={id} name={name} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold">{name}</p>
              <p className="truncate text-[13px] text-ink-3">{email}</p>
            </div>
          </div>
          <Link href={`/w/${slug}/team`} onClick={close} className="flex items-center gap-3 rounded-xl border-t border-hair px-3 py-2.5 text-[14px] font-semibold transition-colors hover:bg-sunk">
            <UserIcon className="size-5 text-ink-2" />
            Team and invites
          </Link>
          <form action={signOut}>
            <button type="submit" className="w-full rounded-xl px-3 py-2.5 text-left text-[14px] font-semibold text-alarm transition-colors hover:bg-alarm-wash">
              Sign out
            </button>
          </form>
        </div>
      )}
    </Popover>
  );
}
