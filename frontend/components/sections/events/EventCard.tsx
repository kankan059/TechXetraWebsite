"use client";

import { registrationNotice } from "@/lib/event-availability";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { EventItem } from "@/types/api";
import type { EventTheme } from "@/data/info/event";

type EventMetadata = {
  image?: string;
  image_url?: string;
  poster?: string;
  summary?: string;
};

type EventCardProps = {
  event: EventItem;
  index?: number;
  onSelect: (event: EventItem, trigger: HTMLButtonElement) => void;
  theme?: EventTheme;
};

function getMetadata(event: EventItem): EventMetadata {
  try {
    return event.metadata ? JSON.parse(event.metadata) : {};
  } catch {
    return {};
  }
}

function getCategoryTone(category: string) {
  const normalized = (category || "")
    .toUpperCase()
    .replaceAll("-", "_")
    .replaceAll(" ", "_");

  if (
    normalized.includes("ESPORT") ||
    normalized.includes("E_SPORT")
  ) {
    return {
      accent: "#8FE388",
      poster: "#1D3027",
      border: "hover:border-[#8FE388]/40",
    };
  }

  if (normalized === "TECHNICAL") {
    return {
      accent: "#55DFFF",
      poster: "#102B38",
      border: "hover:border-[#55DFFF]/40",
    };
  }

  if (normalized === "INTERACTIVE") {
    return {
      accent: "#FBBF24",
      poster: "#282315",
      border: "hover:border-amber-400/40",
    };
  }

  if (normalized === "RECREATIONAL") {
    return {
      accent: "#2DD4BF",
      poster: "#132824",
      border: "hover:border-teal-400/40",
    };
  }

  if (normalized === "SHOWCASE") {
    return {
      accent: "#C084FC",
      poster: "#24182E",
      border: "hover:border-purple-400/40",
    };
  }

  if (normalized === "CULTURAL") {
    return {
      accent: "#FB7185",
      poster: "#301B22",
      border: "hover:border-rose-400/40",
    };
  }

  return {
    accent: "#FF806E",
    poster: "#382321",
    border: "hover:border-[#FF806E]/40",
  };
}

function getParticipation(event: EventItem) {
  const isTeam = event.is_team_event ?? event.isTeamEvent ?? event.isTeam;
  if (!isTeam) return "Individual";

  const min = event.min_team_size ?? event.minTeamSize;
  const max = event.max_team_size ?? event.maxTeamSize;

  if (min != null && max != null && min === max) {
    return `Team · ${min} members`;
  }

  if (min != null && max != null) {
    return `Team · ${min}–${max} members`;
  }

  if (max != null) return `Team · Up to ${max} members`;
  if (min != null) return `Team · Min. ${min} members`;

  return "Team event";
}

function getEntryFee(event: EventItem) {
  const priceModel = event.price_model ?? event.priceModel ?? "FREE";
  const price = event.price_paise ?? event.pricePaise ?? 0;

  if (priceModel === "FREE" || price === 0) {
    return { amount: "FREE", unit: "" };
  }

  if (typeof price !== "number" || !Number.isFinite(price)) {
    return { amount: "To be announced", unit: "" };
  }

  const amount = `₹${(price / 100).toLocaleString("en-IN")}`;

  if (priceModel === "PER_TEAM") {
    return { amount, unit: "/ team" };
  }

  return { amount, unit: "/ person" };
}

/* ------------------------------------------------------------------ */
/* Constellation figure: drawn once per card, lives on the frame       */
/* ------------------------------------------------------------------ */

function figureFor(seedText: string) {
  let seed = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    seed ^= seedText.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }

  const rnd = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const round = (n: number) => Number(n.toFixed(1));

  // Two loose chains: one along the lower area, one climbing the right edge.
  const lower = Array.from({ length: 8 }, () => ({
    x: round(6 + rnd() * 88),
    y: round(96 + rnd() * 38),
    r: Number((0.5 + rnd() * 0.8).toFixed(2)),
  })).sort((a, b) => a.x - b.x);

  const edge = Array.from({ length: 5 }, (_, i) => ({
    x: round(90 + rnd() * 8),
    y: round(12 + i * 20 + rnd() * 8),
    r: Number((0.5 + rnd() * 0.7).toFixed(2)),
  }));

  const toPath = (pts: { x: number; y: number }[]) =>
    pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ");

  return {
    points: [...lower, ...edge],
    paths: [
      toPath(lower),
      toPath(edge),
      `M${lower[1].x} ${lower[1].y} L${lower[5].x} ${lower[5].y}`,
    ],
  };
}

/* ------------------------------------------------------------------ */
/* Styles                                                              */
/* ------------------------------------------------------------------ */

const CSS = `
.ec-root{position:relative;height:100%;min-width:0;perspective:1100px;-webkit-tap-highlight-color:transparent}

/* Scroll entrance, handled by the browser on the compositor. Skipped where unsupported. */
.ec-enter{height:100%}
@supports (animation-timeline:view()){
  @media (prefers-reduced-motion:no-preference){
    .ec-enter{animation:ec-in linear both;animation-timeline:view();animation-range:entry 0% entry 60%}
  }
}
@keyframes ec-in{from{transform:translate3d(0,28px,0) rotateX(7deg)}to{transform:translate3d(0,0,0) rotateX(0)}}

.ec-tilt{
  position:relative;height:100%;transform-style:preserve-3d;
  transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));
  transition:transform .5s cubic-bezier(.22,1,.36,1);
}
.ec-glow{
  position:absolute;inset:-4%;pointer-events:none;border-radius:2rem;opacity:.28;transition:opacity .5s ease;
  background:radial-gradient(60% 55% at 50% 55%,var(--ec-glow),transparent 72%);
}
.ec-root:hover .ec-glow,.ec-root:focus-within .ec-glow{opacity:.75}

/* Frame: angled outer shell, gradient edge, constellation inside */
.ec-frame,.ec-fill,.ec-sheen{
  clip-path:polygon(0 var(--c1),var(--c1) 0,calc(100% - var(--c2)) 0,100% var(--c2),100% calc(100% - var(--c1)),calc(100% - var(--c1)) 100%,var(--c2) 100%,0 calc(100% - var(--c2)));
}
.ec-frame{position:absolute;inset:0;--c1:26px;--c2:11px;background:var(--ec-edge)}
.ec-fill{position:absolute;inset:1px;--c1:25px;--c2:10px;background:var(--ec-bg);overflow:hidden}
.ec-fill svg{position:absolute;inset:0;width:100%;height:100%}
.ec-sheen{
  position:absolute;inset:0;--c1:26px;--c2:11px;pointer-events:none;transform:translateZ(36px);
  background:radial-gradient(240px circle at var(--mx,50%) var(--my,0%),rgba(255,255,255,.13),transparent 70%);
  opacity:var(--live,0);transition:opacity .35s ease;
}

.ec-content{
  position:relative;display:flex;flex-direction:column;gap:8px;height:100%;padding:11px;
  transform-style:preserve-3d;
}

/* Title plaque */
.ec-hex{--c:11px;clip-path:polygon(var(--c) 0,calc(100% - var(--c)) 0,100% 50%,calc(100% - var(--c)) 100%,var(--c) 100%,0 50%)}
.ec-plaque{flex:none;display:flex;padding:1px;background:var(--ec-edge);transform:translateZ(18px)}
.ec-plaque-fill{
  position:relative;flex:1;min-width:0;display:flex;align-items:center;justify-content:center;
  min-height:3.4rem;padding:.5rem 2.2rem;background:var(--ec-plaque);--c:10px;
}
.ec-ticks{position:absolute;top:50%;display:flex;gap:3px;transform:translateY(-50%)}
.ec-ticks.l{left:15px}.ec-ticks.r{right:15px;flex-direction:row-reverse}
.ec-ticks i{display:block;width:2px;height:13px;background:var(--ec-accent);opacity:.9}
.ec-ticks i:nth-child(2){height:9px;opacity:.6}
.ec-ticks i:nth-child(3){height:5px;opacity:.35}
.ec-title{
  margin:0;text-align:center;font-size:1.08rem;line-height:1.18;letter-spacing:-.01em;color:#fff;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;
  text-shadow:0 1px 12px rgba(2,4,14,.8);
}

/* Poster window */
.ec-art{flex:none;display:flex;padding:1px;background:var(--ec-edge);transform:translateZ(10px)}
.ec-cut{--c:22px;clip-path:polygon(0 var(--c),var(--c) 0,100% 0,100% calc(100% - var(--c)),calc(100% - var(--c)) 100%,0 100%)}
.ec-art-fill{position:relative;flex:1;min-width:0;aspect-ratio:16/10;overflow:hidden;background:var(--ec-poster);--c:21px}
.ec-art-fill img{transition:transform .8s cubic-bezier(.22,1,.36,1)}
.ec-root:hover .ec-art-fill img{transform:scale(1.04)}
.ec-fade{position:absolute;inset:auto 0 0 0;height:38%;pointer-events:none;background:linear-gradient(0deg,rgba(2,4,14,.55),transparent)}
.ec-brk{position:absolute;width:16px;height:16px;border:0 solid var(--ec-accent);opacity:.9;pointer-events:none}
.ec-brk.tr{top:7px;right:7px;border-top-width:2px;border-right-width:2px}
.ec-brk.bl{bottom:7px;left:7px;border-bottom-width:2px;border-left-width:2px}
.ec-poster-fallback{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:space-between;padding:1.1rem 1.25rem}
.ec-initials{
  position:absolute;right:1.1rem;bottom:.2rem;font-size:5.2rem;line-height:1;letter-spacing:-.04em;
  color:var(--ec-accent);opacity:.16;user-select:none;pointer-events:none;
}

/* Category bar */
.ec-type{flex:none;display:flex;padding:1px;background:var(--ec-edge);transform:translateZ(14px)}
.ec-cutsm{--c:8px;clip-path:polygon(0 0,calc(100% - var(--c)) 0,100% var(--c),100% 100%,var(--c) 100%,0 calc(100% - var(--c)))}
.ec-type-fill{flex:1;min-width:0;display:flex;align-items:center;gap:.7rem;padding:.38rem .8rem .38rem .38rem;background:var(--ec-plaque);--c:7px}
.ec-tag{
  flex:none;max-width:62%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
  padding:.34rem 1rem .34rem .65rem;background:var(--ec-accent);color:#04101a;
  clip-path:polygon(0 0,calc(100% - 7px) 0,100% 100%,0 100%);
  font-size:.58rem;letter-spacing:.14em;text-transform:uppercase;font-weight:700;
}
.ec-tag-label{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.58rem;letter-spacing:.18em;color:rgba(222,232,255,.62);text-transform:uppercase}
.ec-bars{flex:none;display:flex;align-items:flex-end;gap:3px}
.ec-bars i{display:block;width:3px;background:var(--ec-accent2)}
.ec-bars i:nth-child(1){height:6px;opacity:.5}
.ec-bars i:nth-child(2){height:10px;opacity:.75}
.ec-bars i:nth-child(3){height:14px}

/* Info panel */
.ec-info-wrap{flex:1 1 auto;display:flex;padding:1px;background:var(--ec-edge);transform:translateZ(8px)}
.ec-cutbox{--c:14px;clip-path:polygon(0 0,100% 0,100% calc(100% - var(--c)),calc(100% - var(--c)) 100%,var(--c) 100%,0 calc(100% - var(--c)))}
.ec-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:.85rem;padding:.9rem 1rem 1.05rem;background:var(--ec-box);--c:13px}
.ec-summary{
  margin:0;font-size:.8rem;line-height:1.7;color:rgba(232,238,255,.86);
  display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;
}
.ec-facts{margin-top:auto;display:grid;grid-template-columns:1fr 1fr;gap:.9rem;padding-top:.8rem;border-top:1px solid rgba(190,214,255,.14)}
.ec-facts dt{font-size:.54rem;letter-spacing:.16em;text-transform:uppercase;color:rgba(214,226,255,.58)}
.ec-facts dd{margin:.4rem 0 0;font-size:.78rem;line-height:1.45;color:#fff;overflow-wrap:anywhere}
.ec-fee{display:flex;flex-wrap:wrap;align-items:baseline;gap:.15rem .35rem;color:var(--ec-accent)}
.ec-fee small{font-size:.62rem;white-space:nowrap;color:rgba(222,232,255,.72)}

/* Action */
.ec-cta-wrap{flex:none;display:flex;padding:1px;background:var(--ec-edge);transform:translateZ(22px)}
.ec-cta{
  position:relative;flex:1;display:flex;align-items:center;justify-content:center;min-height:2.9rem;
  padding:.5rem 1rem;border:0;cursor:pointer;text-align:center;color:#fff;background:var(--ec-plaque);--c:9px;
  font-size:.76rem;letter-spacing:.04em;overflow:hidden;transition:color .3s ease;
}
.ec-cta::before{
  content:"";position:absolute;inset:0;transform:scaleX(0);transform-origin:left;
  background:linear-gradient(90deg,var(--ec-accent),var(--ec-accent2));transition:transform .5s cubic-bezier(.22,1,.36,1);
}
.ec-cta > *{position:relative}
.ec-cta svg{transition:transform .3s ease}
@media (hover:hover){
  .ec-cta:hover,.ec-root:hover .ec-cta{color:#04101a}
  .ec-cta:hover::before,.ec-root:hover .ec-cta::before{transform:scaleX(1)}
  .ec-cta:hover svg{transform:translateX(3px)}
}
.ec-cta:focus-visible,.ec-poster-btn:focus-visible{outline:2px solid var(--ec-accent);outline-offset:-3px}
.ec-poster-btn{position:absolute;inset:0;z-index:2;display:block;width:100%;height:100%;padding:0;border:0;background:transparent;cursor:pointer}

@media (prefers-reduced-motion:reduce){
  .ec-tilt,.ec-glow,.ec-sheen,.ec-cta,.ec-cta::before,.ec-art-fill img{transition:none!important}
}
`;

function ArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4 shrink-0">
      <path
        d="M5 12h14M13 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function EventCard({
  event,
  index = 0,
  onSelect,
  theme,
}: EventCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const rootRef = useRef<HTMLElement>(null);

  const metadata = getMetadata(event);
  const image = event.imageURL || metadata.image || metadata.image_url || metadata.poster;
  const tone = theme
    ? {
        accent: theme.accent,
        poster: theme.accentSoft,
        border: "hover:border-white/40",
      }
    : getCategoryTone(event.category);

  const categoryLabel = event.category
    .replaceAll("_", " ")
    .replaceAll("-", " ");

  const fee = getEntryFee(event);

  const figure = useMemo(
    () => figureFor(`${event.id ?? ""}-${event.title}`),
    [event.id, event.title]
  );

  const initials = event.title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  /* Light 3D tilt. Fine pointers only, one write per frame, nothing runs while idle. */
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;

    let raf = 0;
    let cx = 0;
    let cy = 0;
    let inside = false;

    const apply = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = inside ? ((cx - rect.left) / rect.width - 0.5) * 2 : 0;
      const ny = inside ? ((cy - rect.top) / rect.height - 0.5) * 2 : 0;
      const s = el.style;
      s.setProperty("--rx", `${(-ny * 7).toFixed(2)}deg`);
      s.setProperty("--ry", `${(nx * 8).toFixed(2)}deg`);
      s.setProperty("--mx", `${((nx + 1) * 50).toFixed(1)}%`);
      s.setProperty("--my", `${((ny + 1) * 50).toFixed(1)}%`);
      s.setProperty("--live", inside ? "1" : "0");
    };

    const queue = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      inside = true;
      cx = e.clientX;
      cy = e.clientY;
      queue();
    };

    const onLeave = () => {
      inside = false;
      queue();
    };

    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const base = theme?.background;
  const vars = {
    "--ec-accent": tone.accent,
    "--ec-accent2": "#B3A4FF",
    "--ec-glow": `${tone.accent}55`,
    "--ec-poster": tone.poster,
    "--ec-edge": `linear-gradient(135deg, ${tone.accent} 0%, #6C7BFF 55%, #B3A4FF 100%)`,
    "--ec-bg": base
      ? `linear-gradient(165deg, ${base} 0%, #070b1c 60%, #04060f 100%)`
      : "linear-gradient(165deg, #111b3e 0%, #080d22 55%, #050816 100%)",
    "--ec-plaque": "linear-gradient(180deg, #0c1332, #060a1b)",
    "--ec-box": "rgba(6, 10, 26, 0.72)",
  } as CSSProperties;

  return (
    <article
      data-event-card
      className="ec-root"
      ref={rootRef}
      style={vars}
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className="ec-enter">
        <div className="ec-tilt">
          <span aria-hidden="true" className="ec-glow" />

          {/* Frame, with its own constellation kept behind everything */}
          <div aria-hidden="true" className="ec-frame">
            <div className="ec-fill">
              <svg viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" fill="none">
                {figure.paths.map((d, i) => (
                  <path key={i} d={d} stroke="#8FD8FF" strokeOpacity="0.3" strokeWidth="0.28" />
                ))}
                {figure.points.map((p, i) => (
                  <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#EAF4FF" fillOpacity="0.8" />
                ))}
              </svg>
            </div>
          </div>

          <div className="ec-content">
            {/* Title plaque */}
            <header className="ec-plaque ec-hex">
              <div className="ec-plaque-fill ec-hex">
                <span aria-hidden="true" className="ec-ticks l"><i /><i /><i /></span>
                <span aria-hidden="true" className="ec-ticks r"><i /><i /><i /></span>
                <h2 className="ec-title [font-family:var(--font-roboto)]">{event.title}</h2>
              </div>
            </header>

            {/* Poster window */}
            <div className="ec-art ec-cut">
              <div className="ec-art-fill ec-cut">
                {image && !imageFailed ? (
                  <Image
                    src={image}
                    alt={`${event.title} event artwork`}
                    onError={() => setImageFailed(true)}
                    fill
                    unoptimized
                    priority={index < 3}
                    sizes="(min-width: 1100px) 400px, (min-width: 640px) 46vw, 92vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="ec-poster-fallback">
                    <span className="text-[8px] tracking-[0.18em] text-white/60 [font-family:var(--font-pixel)]">
                      TECHXETRA 2027
                    </span>
                    <span
                      className="text-[9px] uppercase tracking-[0.14em] [font-family:var(--font-pixel)]"
                      style={{ color: tone.accent }}
                    >
                      {categoryLabel}
                    </span>
                    <span aria-hidden="true" className="ec-initials [font-family:var(--font-gotham-bold)]">
                      {initials}
                    </span>
                  </div>
                )}

                <span aria-hidden="true" className="ec-fade" />
                {registrationNotice(event) && (
                  <span className="pointer-events-none absolute left-1/2 top-4 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/25 bg-slate-950/95 px-4 py-1.5 font-body text-sm font-semibold text-white">
                    {registrationNotice(event)}
                  </span>
                )}
                <span aria-hidden="true" className="ec-brk tr" />
                <span aria-hidden="true" className="ec-brk bl" />

                <button
                  type="button"
                  onClick={(click) => onSelect(event, click.currentTarget)}
                  aria-label={`View ${event.title} details`}
                  className="ec-poster-btn"
                />
              </div>
            </div>

            {/* Category bar */}
            <div className="ec-type ec-cutsm">
              <div className="ec-type-fill ec-cutsm">
                <span className="ec-tag [font-family:var(--font-pixel)]">{categoryLabel}</span>
                <span className="ec-tag-label [font-family:var(--font-pixel)]">TechXetra 2027</span>
                <span aria-hidden="true" className="ec-bars"><i /><i /><i /></span>
              </div>
            </div>

            {/* Info panel */}
            <div className="ec-info-wrap ec-cutbox">
              <div className="ec-info ec-cutbox">
                <p className="ec-summary">
                  {metadata.summary ||
                    event.description ||
                    event.shortDescription ||
                    "Event details will be announced soon."}
                </p>

                <dl className="ec-facts">
                  <div className="min-w-0">
                    <dt className="[font-family:var(--font-pixel)]">Participation</dt>
                    <dd>{getParticipation(event)}</dd>
                  </div>

                  <div className="min-w-0">
                    <dt className="[font-family:var(--font-pixel)]">Entry fee</dt>
                    <dd className="ec-fee [font-family:var(--font-gotham-bold)]">
                      <span>{fee.amount}</span>
                      {fee.unit && <small>{fee.unit}</small>}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Action */}
            <div className="ec-cta-wrap ec-cutsm flex justify-center items-center">
              <button
                type="button"
                onClick={(click) => onSelect(event, click.currentTarget)}
                className="ec-cta ec-cutsm flex items-center justify-center [font-family:var(--font-roboto)]"
              >
                <span>View event</span>
              </button>
            </div>
          </div>

          <span aria-hidden="true" className="ec-sheen" />
        </div>
      </div>
    </article>
  );
}