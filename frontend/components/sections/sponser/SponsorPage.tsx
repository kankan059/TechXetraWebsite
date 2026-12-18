import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { pastSponsors as configuredPastSponsors, sponsors, type Sponsor } from "@/data/sponser";
import SponsorHero, { SponsorBackdrop } from "./SponsorHero";
import SponsorPhoto from "./SponsorPhoto";
import styles from "./SponsorPage.module.css";

type Partner = Pick<Sponsor, "name"> & { image?: string };

const accents = [
  "from-cyan-200/55 text-cyan-200",
  "from-violet-300/55 text-violet-200",
  "from-amber-200/55 text-amber-200",
  "from-rose-300/55 text-rose-200",
];

function TierArt({ index }: { index: number }) {
  const id = "tier-" + index;
  const shape = index % 4;
  return (
    <svg viewBox="0 0 240 156" aria-hidden="true" className="h-full w-full motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-[cubic-bezier(.2,1.65,.35,1)] motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-110">
      <defs>
        <radialGradient id={id} cx=".3" cy=".2" r=".83">
          <stop stopColor="white" />
          <stop offset=".32" stopColor="currentColor" />
          <stop offset=".86" stopColor="currentColor" stopOpacity=".3" />
          <stop offset="1" stopColor="currentColor" />
        </radialGradient>
      </defs>
      <g fill="none" stroke="currentColor" strokeOpacity=".22">
        <ellipse cx="120" cy="78" rx="106" ry="53" transform="rotate(-16 120 78)" strokeDasharray="2 6" />
        <circle cx="120" cy="78" r="60" />
      </g>
      <g fill={`url(#${id})`} stroke="currentColor" strokeWidth="1.2">
        {shape === 0 && <>
          <circle cx="120" cy="78" r="42" />
          <path d="M77 69C-18 138 267 68 161 61C295 55 -39 163 77 69Z" transform="rotate(-7 120 78)" />
        </>}
        {shape === 1 && <>
          <path d="M72 65 94 38H146L168 65 120 122Z" />
          <path d="M72 65H168M94 38L120 122 146 38M102 65L120 38 138 65" fill="none" stroke="white" strokeOpacity=".72" />
        </>}
        {shape === 2 && <path d="M120 24 130 60 156 42 139 68 174 78 139 88 156 114 130 96 120 132 110 96 84 114 101 88 66 78 101 68 84 42 110 60Z" />}
        {shape === 3 && <>
          <path d="M120 50 89 97H151Z" fill="none" strokeWidth="5" />
          <circle cx="120" cy="50" r="21" /><circle cx="89" cy="97" r="21" /><circle cx="151" cy="97" r="21" />
        </>}
        <circle cx="55" cy="45" r="4" /><circle cx="185" cy="108" r="6" />
      </g>
    </svg>
  );
}

function PartnerGrid() {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {sponsors.map(({ name, image, tier, description, placeholder }, index) => (
        <li key={tier + name}
          className={`group min-w-0 rounded-[26px] bg-linear-to-br via-white/10 to-white/25 p-px shadow-xl motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-[cubic-bezier(.2,1.65,.35,1)] motion-safe:hover:-translate-y-2 motion-safe:active:scale-95 ${accents[index % accents.length]}`}>
          <div className="h-full rounded-[25px] bg-[#10152b] bg-linear-to-b from-white/10 to-transparent p-2.5 shadow-[inset_0_2px_2px_#ffffff22]">
            <div className="relative grid aspect-[5/3] place-items-center overflow-hidden rounded-[17px] bg-[#090d20] after:pointer-events-none after:absolute after:inset-0 after:bg-linear-to-br after:from-white/15 after:via-transparent after:to-transparent">
              {placeholder ? <TierArt index={index} /> : <SponsorPhoto name={name} src={image} featured />}
            </div>
            <div className="px-3 pb-4 pt-5">
              {!placeholder && <p className="text-[11px] font-bold uppercase tracking-[.13em]">{tier}</p>}
              <h3 className="text-xl font-bold leading-tight tracking-tight text-white">{placeholder ? tier : name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{description}</p>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function SponsorPage({ pastSponsors = configuredPastSponsors }: { pastSponsors?: Partner[] }) {
  return (
    <section id="sponsors" className="font-body relative isolate overflow-x-clip bg-black px-5 pb-20 text-[#f5f0de] sm:px-9" aria-labelledby="sponsors-title">
      <SponsorBackdrop />
      <SponsorHero />
      <div className="mx-auto max-w-6xl">
        <section aria-labelledby="partners-title">
          <div className="mb-6 flex items-center gap-6">
            <h2 id="partners-title" className="font-roboto text-[clamp(1.35rem,3vw,2.2rem)] text-white">{sponsors.every(s => s.placeholder) ? "Partnership options" : "Festival partners"}</h2>
            <span className="h-px flex-1 bg-linear-to-r from-indigo-300/50 to-transparent" />
          </div>
          <PartnerGrid />
        </section>
        {pastSponsors.length > 0 && (
          <section className={`font-roboto ${styles.archive}`}>
            <h2>Past sponsors</h2>
            <div className={styles.marquee} tabIndex={0} role="group" aria-label="Past sponsor credits">
              <div className={styles.track}>
                {[false, true].map(copy => (
                  <ul key={String(copy)} aria-hidden={copy || undefined}>
                    {pastSponsors.map((partner, index) => (
                      <li key={index}>
                        {partner.image && <SponsorPhoto name={partner.name} src={partner.image} />}
                        {partner.name}
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>
          </section>
        )}
        <div className="mt-16 flex flex-wrap items-center justify-between gap-6 rounded-3xl border border-indigo-200/20 bg-linear-to-br from-indigo-400/20 via-slate-900 to-cyan-400/10 p-7 shadow-[inset_0_1px_1px_#ffffff30] sm:p-10">
          <div>
            <h2 className="text-balance text-2xl font-semibold tracking-tight text-white md:text-3xl">Have a partnership in mind?</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">Tell the TechXetra team which part of the festival you’d like to support.</p>
          </div>
          <Link href="/contact" className="inline-flex items-center gap-4 rounded-full bg-white px-6 py-3 text-sm font-bold text-slate-950 shadow-[inset_0_-4px_6px_#818cf866] motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-[cubic-bezier(.2,1.8,.35,1)] hover:scale-105 active:scale-95">
            Contact the team <ArrowUpRight size={18} aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
