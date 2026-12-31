"use client";

import { registrationNotice } from "@/lib/event-availability";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { EventItem } from "@/types/api";
import type { EventTheme } from "@/data/info/event";

type EventDetailsModalProps = {
  event: EventItem;
  onClose: () => void;
  theme?: EventTheme;
};

type EventMetadata = {
  image?: string;
  image_url?: string;
  poster?: string;
  prize?: string;
  rules?: string[];
};

function getMetadata(event: EventItem): EventMetadata {
  try {
    const metadata = event.metadata ? JSON.parse(event.metadata) : {};
    return metadata && typeof metadata === "object" ? metadata : {};
  } catch {
    return {};
  }
}

function getCategoryColor(category: string) {
  if (category === "TECHNICAL") return "#55DFFF";
  if (category === "E_SPORTS" || category === "SPORTS") return "#8FE388";
  if (category === "INTERACTIVE") return "#FBBF24";
  if (category === "RECREATIONAL") return "#2DD4BF";
  if (category === "SHOWCASE") return "#C084FC";
  if (category === "CULTURAL") return "#FB7185";
  return "#FF806E";
}

function formatDate(timestamp: number | null | undefined, day: number) {
  if (!timestamp) return `Day 0${day || 1}`;

  return new Date(timestamp).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTime(timestamp: number | null | undefined) {
  if (!timestamp) return "Event Day Schedule";

  return new Date(timestamp).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatFee(event: EventItem) {
  const price = event.price_paise ?? event.pricePaise ?? 0;

  if (event.price_model === "FREE" || price === 0) return "FREE";

  return `₹${(price / 100).toLocaleString("en-IN")} / ${
    event.price_model === "PER_TEAM" ? "team" : "person"
  }`;
}

function formatTeamSize(event: EventItem) {
  const isTeam = event.is_team_event ?? event.isTeamEvent ?? event.isTeam;

  if (!isTeam) return "Individual";

  const min = event.min_team_size ?? event.minTeamSize;
  const max = event.max_team_size ?? event.maxTeamSize;

  if (min === max) return `${min} members`;

  return `${min}–${max} members`;
}

function formatPrize(event: EventItem, metadata: EventMetadata) {
  if (metadata.prize) return metadata.prize;

  const prize = event.prizes?.[0];

  if (
    prize &&
    typeof prize === "object" &&
    "total_prize_pool_inr" in prize &&
    typeof prize.total_prize_pool_inr === "number"
  ) {
    return `₹${prize.total_prize_pool_inr.toLocaleString("en-IN")}`;
  }

  return "Trophies & Medals";
}

/* Small inline icons so the facts scan quickly */
function Icon({ name }: { name: string }) {
  const common = {
    width: 16,
    height: 16,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (name) {
    case "Date":
      return (
        <svg {...common}>
          <rect x="3" y="4.5" width="18" height="16" rx="2" />
          <path d="M3 9.5h18M8 2.5v4M16 2.5v4" />
        </svg>
      );
    case "Time":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case "Venue":
      return (
        <svg {...common}>
          <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
          <circle cx="12" cy="9.5" r="2.5" />
        </svg>
      );
    case "Team size":
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3.2" />
          <path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" />
          <path d="M16 5.2a3.2 3.2 0 0 1 0 6M18 14.8c2 .6 3.3 2.3 3.5 5.2" />
        </svg>
      );
    case "Entry fee":
      return (
        <svg {...common}>
          <path d="M6 4h12M6 9h12M9 4c4.5 0 6 2 6 5s-2.5 5-6.5 5H6l7 6" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" />
          <path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
        </svg>
      );
  }
}

/* A star chart that is unique to each event, kept behind the content */
function chartFor(seedText: string) {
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

  const n = (v: number) => Number(v.toFixed(1));

  const chain = Array.from({ length: 9 }, (_, i) => ({
    x: n(3 + i * 11.5 + rnd() * 6),
    y: n(6 + rnd() * 34),
    r: Number((0.6 + rnd() * 0.9).toFixed(2)),
  }));

  const stray = Array.from({ length: 26 }, () => ({
    x: n(rnd() * 100),
    y: n(rnd() * 100),
    r: Number((0.25 + rnd() * 0.45).toFixed(2)),
  }));

  const line = chain.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ");
  const branch = `M${chain[2].x} ${chain[2].y} L${chain[4].x} ${chain[5].y + 18} L${chain[7].x} ${chain[7].y + 26}`;

  return { chain, stray, paths: [line, branch] };
}

export default function EventDetailsModal({
  event,
  onClose,
  theme,
}: EventDetailsModalProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const metadata = getMetadata(event);
  const category = event.category.replaceAll("_", " ");
  const accent = theme?.accent ?? getCategoryColor(event.category);

  const image =
    event.imageURL || metadata.image || metadata.image_url || metadata.poster;

  const rules = metadata.rules?.length
    ? metadata.rules
    : typeof event.rules === "string"
      ? event.rules
          .split("\n")
          .map((rule) => rule.trim())
          .filter(Boolean)
      : Array.isArray(event.rules)
        ? event.rules
        : [];

  const details: [string, string][] = [
    [
      "Date",
      formatDate(event.starts_at, event.festDay || event.day_of_event),
    ],
    ["Time", formatTime(event.starts_at)],
    ["Venue", event.venue || "To be announced"],
    ["Team size", formatTeamSize(event)],
    ["Entry fee", formatFee(event)],
    ["Prize", formatPrize(event, metadata)],
  ];

  const chart = useMemo(
    () => chartFor(`${event.id ?? ""}-${event.title}`),
    [event.id, event.title]
  );

  // Lock background scroll while the modal is open.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousOverscroll = document.body.style.overscrollBehavior;

    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.overscrollBehavior = previousOverscroll;
    };
  }, []);

  // Close on Escape.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (typeof document === "undefined") return null;

  const base = theme?.background;

  return createPortal(
    <>
      <style jsx global>{`
        .event-details-scroll {
          scrollbar-gutter: stable;
          scrollbar-width: thin;
          scrollbar-color: var(--modal-accent) rgba(255, 255, 255, 0.06);
        }

        .event-details-scroll::-webkit-scrollbar {
          width: 8px;
        }

        .event-details-scroll::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 999px;
        }

        .event-details-scroll::-webkit-scrollbar-thumb {
          background: var(--modal-accent);
          border: 2px solid var(--modal-background);
          border-radius: 999px;
        }

        .event-details-scroll::-webkit-scrollbar-thumb:hover {
          filter: brightness(1.15);
        }

        @keyframes ed-pop {
          from {
            opacity: 0;
            transform: translate3d(0, 18px, 0) scale(0.985);
          }
          to {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1);
          }
        }

        @keyframes ed-fade {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        .ed-overlay {
          animation: ed-fade 0.25s ease both;
        }

        .ed-panel {
          animation: ed-pop 0.4s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        @media (prefers-reduced-motion: reduce) {
          .ed-overlay,
          .ed-panel {
            animation: none;
          }
        }
      `}</style>

      <div
        role="presentation"
        className="ed-overlay fixed inset-0 z-[9999] flex touch-pan-y items-center justify-center overflow-hidden bg-[#02040c]/80 px-3 py-3 backdrop-blur-[10px] sm:px-5 sm:py-5 lg:px-8"
        onMouseDown={(click) => {
          if (click.target === click.currentTarget) onClose();
        }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-details-title"
          className="ed-panel relative flex h-full max-h-full min-h-0 w-full max-w-[1120px] min-h-[min(100%,820px)] flex-col overflow-hidden rounded-[20px] border border-white/10 text-[#EEF3FF] shadow-[0_40px_90px_-24px_rgba(0,0,0,0.9)]"
          style={
            {
              background:
                base ??
                "linear-gradient(165deg, #0d1638 0%, #070c20 52%, #03050e 100%)",
              color: theme?.foreground,
              "--modal-accent": accent,
              "--modal-background": base ?? "#070c20",
            } as CSSProperties
          }
        >
          {/* Star chart behind everything */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 h-full w-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            fill="none"
          >
            {chart.paths.map((d, i) => (
              <path
                key={i}
                d={d}
                stroke="#8FD8FF"
                strokeOpacity="0.22"
                strokeWidth="0.3"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {chart.chain.map((p, i) => (
              <circle key={`c${i}`} cx={p.x} cy={p.y} r={p.r * 0.5} fill="#EAF4FF" fillOpacity="0.6" />
            ))}
            {chart.stray.map((p, i) => (
              <circle key={`s${i}`} cx={p.x} cy={p.y} r={p.r * 0.4} fill="#EAF4FF" fillOpacity="0.35" />
            ))}
          </svg>

          {/* Soft colour wash from the accent, top corner */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0"
            style={{
              background: `radial-gradient(60% 40% at 85% 0%, ${accent}1f, transparent 70%)`,
            }}
          />

          {/* Accent line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[2px]"
            style={{
              background: `linear-gradient(90deg, transparent, ${accent}, #B3A4FF, transparent)`,
            }}
          />

          {/* Fixed header */}
          <header className="relative z-20 flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#060a1c]/80 px-4 py-2.5 backdrop-blur sm:px-7">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="inline-flex max-w-full items-center gap-2 py-1.5 pl-2.5 pr-4 text-[9px] font-bold uppercase tracking-[0.15em] text-[#04101a] [clip-path:polygon(0_0,calc(100%-9px)_0,100%_100%,0_100%)] [font-family:var(--font-pixel)]"
                style={{ backgroundColor: accent }}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-2.5 w-2.5 shrink-0" fill="currentColor">
                  <path d="M12 0l2.4 9.6L24 12l-9.6 2.4L12 24l-2.4-9.6L0 12l9.6-2.4z" />
                </svg>
                <span className="truncate">{category}</span>
              </span>
              <span className="hidden text-[9px] uppercase tracking-[0.2em] text-white/55 sm:block [font-family:var(--font-pixel)]">
                TechXetra 2027
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close event details"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/15 text-xl leading-none text-white/80 transition-colors hover:border-white/40 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#55DFFF]"
            >
              ×
            </button>
          </header>

          {/* Scrollable content */}
          <div
            data-lenis-prevent
            data-lenis-prevent-wheel
            className="event-details-scroll relative z-10 min-h-0 flex-1 touch-pan-y overflow-x-hidden overflow-y-scroll overscroll-y-contain pr-1 [scrollbar-width:thin]"
            style={{ WebkitOverflowScrolling: "touch", touchAction: "pan-y" }}
          >
            <div className="p-4 sm:p-7 lg:p-9">
              {/* Poster and overview */}
              <div className="grid min-w-0 grid-cols-1 items-start gap-6 min-[640px]:grid-cols-[210px_minmax(0,1fr)] min-[640px]:gap-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12">
                {/* Poster in an angled frame */}
                <div className="mx-auto w-full max-w-[230px] min-[640px]:mx-0 min-[640px]:max-w-none">
                  <div
                    className="p-px [clip-path:polygon(0_0,calc(100%-26px)_0,100%_26px,100%_100%,0_100%)]"
                    style={{
                      background: `linear-gradient(150deg, ${accent}, #6C7BFF 55%, #B3A4FF)`,
                    }}
                  >
                    <div className="bg-[#070c20] p-2 [clip-path:polygon(0_0,calc(100%-25px)_0,100%_25px,100%_100%,0_100%)]">
                      {image && !imageFailed ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={image}
                          alt={`${event.title} event artwork`}
                          loading="lazy"
                          onError={() => setImageFailed(true)}
                          className="block h-auto max-h-[48dvh] w-full object-contain min-[640px]:max-h-[64dvh]"
                        />
                      ) : (
                        <div
                          className="relative flex aspect-[3/4] items-center justify-center overflow-hidden p-5"
                          style={{
                            background: `linear-gradient(160deg, ${accent}2b, transparent 70%)`,
                          }}
                        >
                          <span
                            aria-hidden="true"
                            className="absolute bottom-0 right-2 text-[6rem] leading-none tracking-[-0.05em] opacity-[0.14] [font-family:var(--font-roboto)]"
                            style={{ color: accent }}
                          >
                            {event.title
                              .split(/\s+/)
                              .filter(Boolean)
                              .slice(0, 2)
                              .map((part) => part[0]?.toUpperCase())
                              .join("")}
                          </span>
                          <span className="relative text-center text-xl leading-tight [font-family:var(--font-roboto)]">
                            {event.title}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Title and description */}
                <div className="min-w-0">
                  <p
                    className="mb-3 flex items-center gap-3 text-[9px] uppercase tracking-[0.2em] [font-family:var(--font-pixel)]"
                    style={{ color: accent }}
                  >
                    <span
                      aria-hidden="true"
                      className="h-px w-8"
                      style={{ backgroundColor: accent }}
                    />
                    Event overview
                  </p>

                  <h2
                    id="event-details-title"
                    className="break-words text-[clamp(1.7rem,3.8vw,2.9rem)] leading-[1.06] tracking-[-0.03em] text-white [font-family:var(--font-roboto)]"
                  >
                    {event.title}
                  </h2>

                  <div
                    aria-hidden="true"
                    className="mt-4 h-[3px] w-16"
                    style={{
                      background: `linear-gradient(90deg, ${accent}, #B3A4FF)`,
                    }}
                  />

                  <p className="mt-5 max-w-[68ch] whitespace-pre-line break-words text-[13.5px] leading-[1.85] text-[#E4EBFF]/80 sm:text-[14.5px]">
                    {event.description ||
                      event.shortDescription ||
                      "More information about this event will be announced soon."}
                  </p>
                </div>
              </div>

              {/* Key facts */}
              <section aria-label="Key details" className="mt-9">
                <h3
                  className="mb-3 text-[9px] uppercase tracking-[0.2em] text-white/60 [font-family:var(--font-pixel)]"
                >
                  Key details
                </h3>

                <dl className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 sm:gap-3 min-[760px]:grid-cols-3">
                  {details.map(([label, value]) => (
                    <div
                      key={label}
                      className="group relative flex min-w-0 items-start gap-3 overflow-hidden rounded-xl border border-white/10 bg-[#0a1230]/70 p-3.5 transition-colors hover:border-white/25 sm:p-4"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 w-[3px] opacity-70 transition-opacity group-hover:opacity-100"
                        style={{ backgroundColor: accent }}
                      />
                      <span
                        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                        style={{ color: accent, backgroundColor: `${accent}1a` }}
                      >
                        <Icon name={label} />
                      </span>
                      <div className="min-w-0">
                        <dt className="text-[9px] uppercase tracking-[0.14em] text-white/60 [font-family:var(--font-pixel)]">
                          {label}
                        </dt>
                        <dd className="mt-1.5 break-words text-[13.5px] leading-snug text-white [overflow-wrap:anywhere] sm:text-[14.5px]">
                          {value}
                        </dd>
                      </div>
                    </div>
                  ))}
                </dl>
              </section>

              {/* Rules */}
              <section className="mt-9 overflow-hidden rounded-xl border border-white/10 bg-[#060a1c]/75 p-4 sm:p-6">
                <p
                  className="mb-2 text-[9px] uppercase tracking-[0.2em] [font-family:var(--font-pixel)]"
                  style={{ color: accent }}
                >
                  Important information
                </p>

                <h3 className="text-base text-white sm:text-lg [font-family:var(--font-roboto)]">
                  Before you register
                </h3>

                {rules.length > 0 ? (
                  <ul className="mt-4 space-y-3">
                    {rules.map((rule, index) => (
                      <li
                        key={index}
                        className="flex items-start gap-3 text-[13px] leading-[1.75] text-[#E4EBFF]/80 sm:text-[14px]"
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          className="mt-[0.5em] h-2.5 w-2.5 shrink-0"
                          fill={accent}
                        >
                          <path d="M12 0l2.4 9.6L24 12l-9.6 2.4L12 24l-2.4-9.6L0 12l9.6-2.4z" />
                        </svg>
                        <span className="min-w-0 break-words">{rule}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-[13px] leading-[1.8] text-[#E4EBFF]/70 sm:text-[14px]">
                    Participation rules and eligibility details will be announced
                    by the organizers at {event.venue || "the event desk"}.
                  </p>
                )}
              </section>
            </div>
          </div>

          {/* Fixed registration footer */}
          <footer className="relative z-20 shrink-0 border-t border-white/10 bg-[#060a1c]/90 px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:px-7 sm:py-4">
            <div className="flex flex-col-reverse items-stretch gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="hidden text-[12.5px] text-white/65 sm:block">
                <span className="text-white">{formatFee(event)}</span>
                <span className="mx-2 text-white/25">•</span>
                {formatTeamSize(event)}
              </p>

              <Link
                href={`/events/${event.slug || event.id}`}
                onClick={onClose}
                className="group flex min-h-12 items-center justify-center gap-3 px-7 py-3 text-sm text-[#04101a] transition-[filter] [font-family:var(--font-roboto)] [clip-path:polygon(0_0,calc(100%-14px)_0,100%_14px,100%_100%,14px_100%,0_calc(100%-14px))] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 sm:min-w-[270px]"
                style={{
                  background: `linear-gradient(90deg, ${accent}, #B3A4FF)`,
                  outlineColor: accent,
                }}
              >
                {registrationNotice(event) || "Register on TechXetra"}
              </Link>
            </div>
          </footer>
        </section>
      </div>
    </>,
    document.body
  );
}