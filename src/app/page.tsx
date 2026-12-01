import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Closing } from "@/components/landing/closing";
import { Details } from "@/components/landing/details";
import { HeroMap } from "@/components/landing/hero-map";
import { Journey } from "@/components/landing/journey";
import { Keys } from "@/components/landing/keys";
import { Sampler } from "@/components/landing/sampler";
import { Together } from "@/components/landing/together";
import { Voyage } from "@/components/landing/voyage";
import { ArrowRightIcon } from "@/components/icons";
import { ModeSwitch } from "@/components/mode-switch";
import { currentPerson } from "@/lib/db/server";
import { Lines, Reveal } from "@/components/motion/reveal";
import { actionClass } from "@/components/ui/action";
import { LineBullet } from "@/components/ui/bullet";
import { StopGlyph } from "@/components/ui/glyphs";
import { BoardIcon, ListIcon, TrackIcon } from "@/components/icons";
import { LINES, LINE_NAME } from "@/lib/lines";
import { JOURNEY, STATUS_LABEL } from "@/lib/status";

const stages = [
  {
    title: "A line for each project",
    body: "Every project gets a colour and a short code. Its tasks are numbered with that code, SPR-1, SPR-2, and the colour follows them into every list, board and notification.",
    visual: (
      <ul
        aria-label="The eight line colours"
        className="flex flex-wrap gap-2.5"
      >
        {LINES.map((l) => (
          <li
            key={l}
            title={LINE_NAME[l]}
            className="transition-transform duration-300 hover:-translate-y-1"
          >
            <LineBullet line={l} letter={LINE_NAME[l]} size="md" />
          </li>
        ))}
      </ul>
    ),
  },
  {
    title: "Status you can read in the dark",
    body: "A task moves from backlog to done and its glyph changes shape as it goes: dashed, hollow, half, ringed, filled. Nothing depends on telling two colours apart.",
    visual: (
      <ol
        aria-label="A task's journey"
        className="flex flex-wrap items-center gap-x-2 gap-y-3"
      >
        {JOURNEY.map((s, i) => (
          <li key={s} className="flex items-center gap-2">
            {i > 0 && (
              <span aria-hidden className="h-0.5 w-5 rounded-full bg-edge" />
            )}
            <span className="inline-flex items-center gap-2 rounded-xl bg-surface px-3 py-1.5 text-[13px] font-semibold shadow-lift ring-1 ring-hair">
              <StopGlyph status={s} />
              {STATUS_LABEL[s]}
            </span>
          </li>
        ))}
      </ol>
    ),
  },
  {
    title: "Three readings of the same work",
    body: "Board, list and route show the same tasks. Switch between them and your place and your filters stay put.",
    visual: (
      <ul aria-label="The three views" className="flex flex-wrap gap-3">
        {[
          [BoardIcon, "Board", "for moving work"],
          [ListIcon, "List", "for scanning it"],
          [TrackIcon, "Route", "for seeing the way through"],
        ].map(([Icon, name, note]) => {
          const I = Icon as typeof BoardIcon;
          return (
            <li
              key={name as string}
              className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-3 shadow-lift ring-1 ring-hair transition-transform duration-300 hover:-translate-y-1"
            >
              <span className="grid size-9 place-items-center rounded-xl bg-signal-wash text-signal">
                <I />
              </span>
              <span className="leading-tight">
                <span className="block text-[14px] font-bold">
                  {name as string}
                </span>
                <span className="block text-[12px] text-ink-3">
                  {note as string}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    ),
  },
];

export default async function Home() {
  // Whoever is looking decides where the buttons lead: into their work, or in through the door.
  const person = await currentPerson();
  return (
    <div className="mx-auto flex min-h-dvh max-w-[88rem] flex-col px-3 sm:px-6">
      <header className="flex items-center justify-between px-2 py-5">
        <Logo />
        <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-3">
          {[
            ["#demo", "Demo"],
            ["#route", "Route"],
            ["#together", "Together"],
            ["#keys", "Keyboard"],
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-ink-2 transition-colors hover:text-ink lg:inline"
            >
              {label}
            </a>
          ))}
          <Link
            href="/design"
            className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-ink-2 transition-colors hover:text-ink md:inline"
          >
            Design system
          </Link>
          <Link
            href={person ? "/app" : "/sign-in"}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-ink transition-colors hover:text-signal"
          >
            {person ? "Open workspace" : "Sign in"}
          </Link>
          <ModeSwitch />
        </nav>
      </header>

      <main className="flex-1">
        <section
          aria-labelledby="hero-title"
          className="relative isolate overflow-hidden rounded-[28px] bg-midnight text-white shadow-lift-lg ring-1 ring-white/10 sm:rounded-[36px]"
        >
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-[radial-gradient(oklch(1_0_0/0.075)_1px,transparent_1.2px)] [background-size:24px_24px]"
          />
          <HeroMap className="absolute inset-0 -z-0" />
          <div className="pointer-events-none relative z-10 flex min-h-[40rem] flex-col justify-center gap-9 px-6 py-14 sm:px-12 lg:min-h-[44rem] lg:px-16">
            <h1
              id="hero-title"
              className="max-w-[11ch] font-display text-[clamp(2.9rem,7.4vw,6.2rem)] font-bold leading-[0.96] tracking-[-0.035em] [font-variation-settings:'opsz'_96]"
            >
              <Lines
                lines={[
                  "Every project",
                  "is a line.",
                  "Every task",
                  "is a stop.",
                ]}
                delay={0.2}
              />
            </h1>
            <Reveal delay={0.75} y={16}>
              <p className="max-w-md text-[1.1rem] leading-relaxed text-white/72">
                Headway lays project work out the way a route map lays out a
                journey, so you can see where things are, what is next, and what
                is running late.
              </p>
            </Reveal>
            <Reveal
              delay={0.9}
              y={16}
              className="pointer-events-auto flex flex-wrap items-center gap-3"
            >
              <Link
                href={person ? "/app" : "/sign-up"}
                className={`${actionClass("solid", "lg")} gap-3`}
              >
                {person ? "Open your workspace" : "Create a workspace"}
                <ArrowRightIcon className="size-5 transition-transform duration-300 group-hover/action:translate-x-1" />
              </Link>
              <a href="#demo" className={actionClass("glass", "lg")}>
                See it move
              </a>
            </Reveal>
          </div>
        </section>

        <section
          id="demo"
          aria-labelledby="demo-title"
          className="scroll-mt-8 py-24 sm:py-32"
        >
          <Reveal className="mb-10 grid gap-4 px-2 lg:grid-cols-[1fr_minmax(0,28rem)] lg:items-end">
            <h2 id="demo-title" className="text-[clamp(2rem,4.6vw,3.4rem)]">
              Move a task.
              <br />
              Watch the whole project follow.
            </h2>
            <p className="text-[1.05rem] leading-relaxed text-ink-2">
              This is a real board with real state. Press any task&rsquo;s
              status: it glides to its next column, the progress counts up, and
              the route redraws.
            </p>
          </Reveal>
          <Reveal y={36}>
            <Sampler />
          </Reveal>
        </section>

        <section
          aria-labelledby="how-title"
          className="grid gap-12 pb-28 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-20"
        >
          <div className="px-2 lg:sticky lg:top-24 lg:self-start">
            <h2 id="how-title" className="text-[clamp(2rem,4.2vw,3.1rem)]">
              How the work runs
            </h2>
            <p className="mt-4 max-w-xs text-[1.02rem] leading-relaxed text-ink-2">
              Three ideas hold the whole product together.
            </p>
          </div>
          <Journey stages={stages} />
        </section>

        <Voyage />
        <Together />
        <Keys />
        <Details />
        <Closing signedIn={Boolean(person)} />
      </main>

      <footer className="mt-20 grid gap-10 border-t border-hair px-2 py-12 text-[14px] text-ink-2 sm:grid-cols-[minmax(0,1.4fr)_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs leading-relaxed text-ink-3">
            Project work, laid out like a route. A portfolio project, built in
            the open.
          </p>
        </div>
        <nav aria-label="Explore">
          <p className="font-bold text-ink">Explore</p>
          <ul className="mt-3 grid gap-2">
            {[
              ["#demo", "The live board"],
              ["#route", "From kickoff to launch"],
              ["#together", "Working together"],
              ["#keys", "The keyboard"],
            ].map(([href, label]) => (
              <li key={href}>
                <a href={href} className="transition-colors hover:text-ink">
                  {label}
                </a>
              </li>
            ))}
            <li>
              <Link href={person ? "/app" : "/sign-in"} className="transition-colors hover:text-ink">
                {person ? "Open workspace" : "Sign in"}
              </Link>
            </li>
            <li>
              <Link href="/design" className="transition-colors hover:text-ink">
                Design system
              </Link>
            </li>
          </ul>
        </nav>
        <div>
          <p className="font-bold text-ink">Colophon</p>
          <ul className="mt-3 grid gap-2 text-ink-3">
            <li>Built with Next.js and Supabase</li>
            <li>Set in Bricolage Grotesque, Figtree and Spline Sans Mono</li>
            <li>Every icon and the logo drawn for Headway</li>
          </ul>
        </div>
      </footer>
    </div>
  );
}
