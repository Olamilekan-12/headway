import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import * as Icons from "@/components/icons";
import { ModeSwitch } from "@/components/mode-switch";
import { Reveal } from "@/components/motion/reveal";
import { LineBullet } from "@/components/ui/bullet";
import { Chip } from "@/components/ui/chip";
import { PriorityGlyph, StopGlyph } from "@/components/ui/glyphs";
import { Panel } from "@/components/ui/panel";
import { RouteTrack } from "@/components/ui/route-track";
import { LINES, LINE_NAME } from "@/lib/lines";
import { SAMPLE_TASKS } from "@/lib/sample";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL } from "@/lib/status";
import { ActionsLab, ControlsLab, FieldsLab, MotionLab } from "./lab";

export const metadata: Metadata = { title: "Design system" };

const surfaces = [
  ["canvas", "bg-canvas"],
  ["surface", "bg-surface"],
  ["sunk", "bg-sunk"],
  ["ink", "bg-ink"],
  ["signal", "bg-signal"],
  ["alarm", "bg-alarm"],
  ["go", "bg-go"],
  ["hold", "bg-hold"],
] as const;

function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: React.ReactNode }) {
  return (
    <Reveal as="section" y={28} className="py-14 sm:py-16">
      <div aria-labelledby={id} role="region">
        <h2 id={id} className="text-[clamp(1.7rem,3.4vw,2.4rem)]">
          {title}
        </h2>
        {note && <p className="mt-3 max-w-2xl text-[1.02rem] leading-relaxed text-ink-2">{note}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </Reveal>
  );
}

export default function DesignPage() {
  const icons = Object.entries(Icons).filter(([name]) => name.endsWith("Icon") && name !== "SpinnerIcon");
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-8">
      <header className="flex items-center justify-between py-5">
        <Link href="/" aria-label="Headway home">
          <Logo />
        </Link>
        <ModeSwitch />
      </header>

      <div className="pb-6 pt-12 sm:pt-16">
        <h1 className="text-[clamp(2.6rem,6vw,4.6rem)]">Design system</h1>
        <p className="mt-5 max-w-2xl text-[1.12rem] leading-relaxed text-ink-2">Headway borrows from a transit map: one vivid colour per project, status you can read by shape, and surfaces that sit above the page like platform signs. Everything below is the live component, in its real states. Switch to night service to see both.</p>
      </div>

      <Section id="lines" title="Lines" note="A project is one of eight lines. Each colour is tuned for contrast on both services, and says which text colour sits on it.">
        <ul className="grid grid-cols-2 gap-5 sm:grid-cols-4">
          {LINES.map((l) => (
            <li key={l} className="flex items-center gap-3">
              <LineBullet line={l} letter={LINE_NAME[l]} size="lg" />
              <div>
                <p className="text-[14px] font-semibold">{LINE_NAME[l]}</p>
                <Chip line={l} className="mt-1">
                  Label
                </Chip>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="surfaces" title="Surfaces and signals" note="Canvas is the page, surfaces sit above it, sunk is for wells. Signal is the one action colour; alarm, go and hold are reserved for meaning.">
        <ul className="grid grid-cols-4 gap-3 sm:grid-cols-8">
          {surfaces.map(([name, cls]) => (
            <li key={name}>
              <div className={`h-16 rounded-xl shadow-lift ring-1 ring-hair ${cls}`} />
              <p className="mt-2 font-mono text-[11px] text-ink-2">{name}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="depth" title="Depth" note="Two levels, built from an inner highlight, a tight contact shadow and a long soft one. In night service the shadows deepen and the highlight softens.">
        <div className="grid gap-6 rounded-[28px] bg-sunk p-6 sm:grid-cols-2 sm:p-10">
          <Panel className="p-6">
            <p className="font-display text-[1.2rem] font-bold">Lift</p>
            <p className="mt-1 text-[14px] text-ink-2">Cards, buttons and anything you can pick up.</p>
          </Panel>
          <Panel tall className="p-6">
            <p className="font-display text-[1.2rem] font-bold">Lift, tall</p>
            <p className="mt-1 text-[14px] text-ink-2">The one panel a page is built around.</p>
          </Panel>
        </div>
      </Section>

      <Section id="type" title="Type" note="Bricolage Grotesque for headings, with its optical size set large so display type stays tight and confident. Figtree for everything you read, Spline Sans Mono for task keys and counts, so SPR-12 always reads as an identifier.">
        <div className="grid gap-5">
          <p className="font-display text-[clamp(2.8rem,7vw,5rem)] font-bold leading-[0.95] tracking-[-0.035em] [font-variation-settings:'opsz'_96]">Spring release</p>
          <p className="font-display text-[1.7rem] font-bold tracking-[-0.025em]">Cut over search to the new index</p>
          <p className="max-w-xl text-base">Body text is 16px at a 1.55 line height, in ink on canvas or surface. It keeps a contrast ratio above 7:1 in both services.</p>
          <p className="text-[13px] text-ink-2">Secondary text is smaller and uses ink 2, which still clears 4.5:1.</p>
          <p className="font-mono text-[13px]">SPR-12 · 14 Mar · 3 of 9 done</p>
        </div>
      </Section>

      <Section id="actions" title="Actions" note="Buttons lift toward you on hover and press in on click. Busy keeps the width and the focus, so nothing jumps and nobody loses their place.">
        <ActionsLab />
      </Section>

      <Section id="fields" title="Fields" note="A label above, a softly inset box below. Focus gives the whole field a signal border and a wide halo, once. Errors turn both red and are announced.">
        <FieldsLab />
      </Section>

      <Section id="controls" title="Controls">
        <ControlsLab />
      </Section>

      <Section id="glyphs" title="Status and priority" note="Shape carries the meaning, colour only helps. Each is announced by name to a screen reader.">
        <div className="grid gap-8 sm:grid-cols-2">
          <ul className="grid gap-3.5">
            {STATUSES.map((s) => (
              <li key={s} className="flex items-center gap-3.5 text-[15px]">
                <StopGlyph status={s} className="size-6" />
                {STATUS_LABEL[s]}
              </li>
            ))}
          </ul>
          <ul className="grid gap-3.5">
            {PRIORITIES.map((p) => (
              <li key={p} className="flex items-center gap-3.5 text-[15px]">
                <PriorityGlyph priority={p} className="size-6" />
                {PRIORITY_LABEL[p]}
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section id="chips" title="Chips and panels">
        <div className="flex flex-wrap items-center gap-2.5">
          <Chip>Plain</Chip>
          <Chip tone="signal">In review</Chip>
          <Chip tone="go">Shipped</Chip>
          <Chip tone="hold">Waiting</Chip>
          <Chip tone="alarm">Late</Chip>
          <Chip line={1}>Billing</Chip>
          <Chip line={3}>Mobile</Chip>
          <Chip line={7}>Docs</Chip>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <Panel line={5} as="article" className="p-6 pt-8">
            <p className="font-display text-[1.15rem] font-bold">A panel on a line</p>
            <p className="mt-1 text-[14px] text-ink-2">The project&rsquo;s colour runs along the top, the way a route runs along a platform sign. It is how a surface says which project it belongs to.</p>
          </Panel>
          <Panel line={1} as="article" className="p-6 pt-8">
            <p className="font-display text-[1.15rem] font-bold">Another line</p>
            <p className="mt-1 text-[14px] text-ink-2">Every project panel in the product carries its own colour, so you always know where you are.</p>
          </Panel>
        </div>
      </Section>

      <Section id="route" title="Route" note="A project as a journey. Track already travelled fills in the line's colour, the stretch to where the work is now runs, and the rest is faint. The words under each stop say the same thing.">
        <Panel line={5} tall className="p-6 pt-9">
          <RouteTrack stops={SAMPLE_TASKS.slice(0, 6).map((t) => ({ key: t.key, title: t.title, status: t.status }))} line={5} />
        </Panel>
      </Section>

      <Section id="motion" title="Motion" note="Movement explains change: a card glides to its column, a number counts to its value, the day and night switch spreads from your press. It all stops for anyone who has asked their system for reduced motion.">
        <MotionLab />
      </Section>

      <Section id="icons" title="Icons" note="Drawn for Headway on a 20 unit grid, with the angled corners of wayfinding pictograms.">
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6 lg:grid-cols-8">
          {icons.map(([name, Icon]) => (
            <li key={name} className="flex flex-col items-center gap-2.5 rounded-2xl bg-surface py-5 shadow-lift ring-1 ring-hair transition-transform duration-300 hover:-translate-y-1">
              <Icon className="size-6" />
              <span className="text-[11px] text-ink-3">{name.replace("Icon", "")}</span>
            </li>
          ))}
        </ul>
      </Section>

      <footer className="border-t border-hair py-7 text-[13px] text-ink-3">
        <Link href="/" className="font-semibold underline decoration-hair decoration-2 underline-offset-4 hover:text-ink hover:decoration-signal">
          Back to Headway
        </Link>
      </footer>
    </div>
  );
}
