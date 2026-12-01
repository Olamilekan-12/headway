import Link from "next/link";
import { actionClass } from "@/components/ui/action";

export default function WorkspaceNotFound() {
  return (
    <div className="mx-auto max-w-md py-24 text-center">
      <h1 className="text-[2.4rem]">That is not here</h1>
      <p className="mb-8 mt-4 text-[1.05rem] leading-relaxed text-ink-2">It may not exist, or it may belong to a workspace you are not part of. The two look the same from here.</p>
      <Link href="/app" className={actionClass("solid", "lg")}>
        Go to your workspaces
      </Link>
    </div>
  );
}
