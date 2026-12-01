import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { HeroMap } from "@/components/landing/hero-map";
import { ModeSwitch } from "@/components/mode-switch";

/** Sign in and sign up share one frame: a quiet map on the left, the form on the right. On a phone, just the form. */
export default function AccessLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <aside aria-hidden className="relative isolate hidden overflow-hidden bg-midnight text-white lg:block">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(oklch(1_0_0/0.075)_1px,transparent_1.2px)] [background-size:24px_24px]" />
        <HeroMap className="absolute inset-0" legend={false} interactive={false} />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-midnight from-10% via-midnight/40 via-45% to-transparent" />
        <div className="relative z-10 flex h-full flex-col justify-between p-12">
          <Logo />
          <p className="max-w-md font-display text-[clamp(2rem,3.4vw,3.2rem)] font-bold leading-[1.02] tracking-[-0.03em] [font-variation-settings:'opsz'_80]">Where is everything, and what is next?</p>
        </div>
      </aside>
      <main className="flex flex-col px-5 py-5 sm:px-10">
        <header className="flex items-center justify-between lg:justify-end">
          <Link href="/" aria-label="Headway home" className="lg:hidden">
            <Logo />
          </Link>
          <ModeSwitch />
        </header>
        <div className="m-auto w-full max-w-[26rem] py-10">{children}</div>
      </main>
    </div>
  );
}
