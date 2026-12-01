import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { actionClass } from "@/components/ui/action";

/** Anything that is not here: a page that does not exist, or a workspace that does not exist or is not yours. Those look the same from outside, by design. */
export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-5 py-5 sm:px-8">
      <header>
        <Link href="/" aria-label="Headway home">
          <Logo />
        </Link>
      </header>
      <main className="m-auto w-full max-w-md py-16 text-center">
        <h1 className="text-[2.6rem]">That is not here</h1>
        <p className="mb-8 mt-4 text-[1.05rem] leading-relaxed text-ink-2">The page may not exist, or it may belong to a workspace you are not part of. The two look the same from here.</p>
        <Link href="/app" className={actionClass("solid", "lg")}>
          Go to your workspaces
        </Link>
      </main>
    </div>
  );
}
