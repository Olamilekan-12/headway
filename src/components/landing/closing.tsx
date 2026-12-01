import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";
import { Reveal } from "@/components/motion/reveal";
import { actionClass } from "@/components/ui/action";

const STATIONS = ["6%", "27%", "49%", "71%", "93%"];

/** The last stop: a closing band with the line running along its foot and a train crossing it, forever. */
export function Closing({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <section aria-labelledby="closing-title" className="relative isolate overflow-hidden rounded-[28px] bg-midnight px-6 pb-28 pt-20 text-white shadow-lift-lg ring-1 ring-white/10 sm:rounded-[36px] sm:px-12 lg:px-16 lg:pt-28">
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(oklch(1_0_0/0.07)_1px,transparent_1.2px)] [background-size:24px_24px]" />
      <Reveal>
        <h2 id="closing-title" className="max-w-[14ch] font-display text-[clamp(2.6rem,7vw,5.6rem)] font-bold leading-[0.96] tracking-[-0.035em] [font-variation-settings:'opsz'_96]">
          Next stop: your first line.
        </h2>
        <p className="mt-6 max-w-md text-[1.08rem] leading-relaxed text-white/70">Headway is being built in the open, one piece at a time. Make a workspace to try what exists so far, or look at the design system behind everything you have just seen.</p>
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <Link href={signedIn ? "/app" : "/sign-up"} className={`${actionClass("solid", "lg")} gap-3`}>
            {signedIn ? "Open your workspace" : "Create a workspace"}
            <ArrowRightIcon className="size-5 transition-transform duration-300 group-hover/action:translate-x-1" />
          </Link>
          <Link href="/design" className={actionClass("glass", "lg")}>
            Design system
          </Link>
          <a href="#hero-title" className="px-3 py-3 text-[15px] font-semibold text-white/70 underline decoration-white/30 decoration-2 underline-offset-4 transition-colors hover:text-white hover:decoration-white">
            Back to the map
          </a>
        </div>
      </Reveal>

      <div aria-hidden className="absolute inset-x-0 bottom-9">
        <div className="relative h-1.5 bg-line-5" style={{ boxShadow: "0 0 18px color-mix(in oklch, var(--line-5) 45%, transparent)" }}>
          {STATIONS.map((left) => (
            <span key={left} style={{ left }} className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-midnight" />
          ))}
          <span className="crossing absolute top-1/2 h-5 w-10 -translate-y-1/2 rounded-full border-4 border-line-5 bg-white" />
        </div>
      </div>
    </section>
  );
}
