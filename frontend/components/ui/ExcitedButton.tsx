"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const CYAN = "#55DFFF";
const ICE = "#8BEAFF";
const VIOLET = "#B3A4FF";
const WHITE = "#EAF4FF";
const INK = "#050a1c";
const TAU = Math.PI * 2;

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeIn = (t: number) => t * t * t;

type DrawFn = (k: number, t: number, g: CanvasRenderingContext2D) => void;
type Particle = { t: number; life: number; delay: number; draw: DrawFn };

/** A small diamond, centred on 0,0. */
function diamond(g: CanvasRenderingContext2D, r: number) {
  g.beginPath();
  g.moveTo(0, -r);
  g.lineTo(r * 0.62, 0);
  g.lineTo(0, r);
  g.lineTo(-r * 0.62, 0);
  g.closePath();
}

/** Twelve tick marks around the compass, the quarter marks longer. */
const TICKS = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * TAU - Math.PI / 2;
  const long = i % 3 === 0;
  const r1 = long ? 17 : 19;
  return {
    x1: 24 + Math.cos(a) * r1,
    y1: 24 + Math.sin(a) * r1,
    x2: 24 + Math.cos(a) * 21.5,
    y2: 24 + Math.sin(a) * 21.5,
    long,
  };
});

export default function ExcitedButton({ href = "/excited" }: { href?: string }) {
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLAnchorElement>(null);
  const needleRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const popRef = useRef<HTMLSpanElement>(null);

  const live = useRef<Particle[]>([]);
  const raf = useRef(0);
  const lastMs = useRef(0);
  const timers = useRef<number[]>([]);
  const launching = useRef(false);

  const [inv, setInv] = useState(false);
  const [calm, setCalm] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setCalm(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setCalm(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      cancelAnimationFrame(raf.current);
      pending.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  /* ---------------- tiny effects engine (canvas, only runs while something is alive) ---------------- */
  const loop = useCallback((ms: number) => {
    const c = canvasRef.current;
    const g = c?.getContext("2d");
    if (!c || !g) {
      raf.current = 0;
      return;
    }
    const dt = clamp((ms - lastMs.current) / 1000, 0, 0.034);
    lastMs.current = ms;
    const dpr = c.clientWidth ? c.width / c.clientWidth : 1;

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.setTransform(dpr, 0, 0, dpr, c.width / 2, c.height / 2); // 0,0 is the centre of the button

    const next: Particle[] = [];
    for (const p of live.current) {
      p.t += dt;
      const t = p.t - p.delay;
      if (t >= p.life) continue;
      next.push(p);
      if (t < 0) continue;
      g.save();
      g.lineJoin = "round";
      g.lineCap = "round";
      p.draw(t / p.life, t, g);
      g.restore();
    }
    live.current = next;

    if (next.length) {
      raf.current = requestAnimationFrame(loop);
    } else {
      raf.current = 0;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
    }
  }, []);

  const add = useCallback(
    (life: number, draw: DrawFn, delay = 0) => {
      live.current.push({ t: 0, life, delay, draw });
      if (!raf.current) {
        lastMs.current = performance.now();
        raf.current = requestAnimationFrame(loop);
      }
    },
    [loop]
  );

  /* ---------------- the launch ---------------- */
  const impact = useCallback(() => {
    const c = canvasRef.current;
    const b = btnRef.current;
    if (!c || !b) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = Math.round(c.clientWidth * dpr);
    const ch = Math.round(c.clientHeight * dpr);
    if (c.width !== cw) c.width = cw;
    if (c.height !== ch) c.height = ch;

    const bw = b.offsetWidth;
    const bh = b.offsetHeight;

    // 1. spiky burst behind the button: violet rim, cyan body, white core
    const spikes = 16;
    const jit = Array.from({ length: spikes * 2 }, (_, i) =>
      i % 2 ? rnd(0.38, 0.55) : rnd(0.8, 1.15)
    );
    const rot = rnd(0, TAU);
    const burst = (g: CanvasRenderingContext2D, R: number, turn = 0) => {
      g.beginPath();
      jit.forEach((m, i) => {
        const a = rot + turn + (i / jit.length) * TAU;
        const r = R * m;
        if (i) g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        else g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      });
      g.closePath();
    };
    add(0.56, (k, _t, g) => {
      const R = (100 + bw * 0.2) * easeOut(clamp(k / 0.3));
      g.globalAlpha = 1 - clamp((k - 0.45) / 0.55);
      burst(g, R * 1.15, 0.18);
      g.fillStyle = "rgba(179,164,255,0.9)";
      g.fill();
      burst(g, R * 0.88);
      g.fillStyle = CYAN;
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 2;
      g.stroke();
      burst(g, R * 0.5, 0.1);
      g.fillStyle = WHITE;
      g.fill();
    });

    // 2. shockwaves: tilted ellipses, like orbits
    [0, 0.09].forEach((d, n) =>
      add(
        0.62,
        (k, _t, g) => {
          const rx = 50 + (bw * 0.5 + 140) * easeOut(k);
          g.rotate(-0.28);
          g.beginPath();
          g.ellipse(0, 0, rx, rx * 0.38, 0, 0, TAU);
          g.strokeStyle = n ? WHITE : ICE;
          g.globalAlpha = (1 - k) * 0.85;
          g.lineWidth = 0.8 + 3 * (1 - k);
          g.stroke();
        },
        d
      )
    );

    // 3. shards thrown out from the edge: diamonds, dots and short dashes
    const palette = [CYAN, VIOLET, WHITE, ICE];
    for (let i = 0; i < 20; i++) {
      const a = rnd(0, TAU);
      const v = rnd(240, 500);
      const size = rnd(4, 10);
      const spin = rnd(-6, 6);
      const col = palette[i % palette.length];
      const kind = i % 3;
      const ox = Math.cos(a) * bw * 0.42;
      const oy = Math.sin(a) * bh * 0.42;
      add(rnd(0.7, 1.1), (k, t, g) => {
        const d = (v * (1 - Math.exp(-4 * t))) / 4;
        g.translate(ox + Math.cos(a) * d, oy + Math.sin(a) * d);
        g.rotate(spin * t);
        g.globalAlpha = 1 - clamp((k - 0.6) / 0.4);
        const s = size * (1 - easeIn(k));
        g.fillStyle = col;
        g.strokeStyle = col;
        if (kind === 0) {
          diamond(g, s);
          g.fill();
        } else if (kind === 1) {
          g.beginPath();
          g.arc(0, 0, s * 0.45, 0, TAU);
          g.fill();
        } else {
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(-s, 0);
          g.lineTo(s, 0);
          g.stroke();
        }
      });
    }

    // 4. speed lines shooting away from the button
    for (let i = 0; i < 22; i++) {
      const a = rnd(0, TAU);
      const len = rnd(40, 100);
      const w = rnd(1, 2.4);
      const edge = 1 / Math.sqrt((Math.cos(a) / (bw / 2)) ** 2 + (Math.sin(a) / (bh / 2)) ** 2);
      add(
        0.34,
        (k, _t, g) => {
          const head = easeOut(clamp(k / 0.6));
          const tail = clamp((k - 0.15) / 0.85) ** 2;
          const r0 = edge + 14 + len * tail * 1.6;
          const r1 = edge + 14 + len * head * 1.6;
          if (r1 - r0 < 0.5) return;
          g.strokeStyle = WHITE;
          g.lineWidth = w * (1 - k * 0.6);
          g.beginPath();
          g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
          g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
          g.stroke();
        },
        rnd(0, 0.06)
      );
    }

    // 5. a constellation blooms around it and joins up
    const count = 8;
    const pts = Array.from({ length: count }, (_, i) => {
      const a = (i / count) * TAU + rnd(-0.28, 0.28);
      return {
        x: Math.cos(a) * (bw * 0.5 + rnd(50, 130)),
        y: Math.sin(a) * (bh * 0.5 + rnd(40, 100)),
        s: rnd(1.6, 3),
      };
    });
    add(
      1.0,
      (k, _t, g) => {
        const grow = easeOut(clamp(k / 0.45));
        g.globalAlpha = Math.sin(clamp(k) * Math.PI) ** 0.6;
        g.strokeStyle = "rgba(143,216,255,0.8)";
        g.lineWidth = 1;
        g.beginPath();
        pts.forEach((p, i) => {
          if (i) g.lineTo(p.x * grow, p.y * grow);
          else g.moveTo(p.x * grow, p.y * grow);
        });
        g.stroke();
        pts.forEach((p, i) => {
          g.beginPath();
          g.arc(p.x * grow, p.y * grow, p.s * grow, 0, TAU);
          g.fillStyle = i % 2 ? VIOLET : WHITE;
          g.fill();
        });
      },
      0.12
    );

    // 6. exhaust rings drifting up and away, like launch smoke
    [
      { r: 30, x: 0, d: 0.2 },
      { r: 18, x: 38, d: 0.3 },
      { r: 10, x: 66, d: 0.4 },
    ].forEach(({ r, x, d }) =>
      add(
        1.1,
        (k, t, g) => {
          const s = easeOut(clamp(t / 0.25)) * (1 - easeIn(clamp((k - 0.6) / 0.4)));
          g.translate(x * easeOut(k), -bh * 0.5 - 12 - 80 * easeOut(k));
          g.rotate(-0.25);
          g.beginPath();
          g.ellipse(0, 0, r * s, r * s * 0.5, 0, 0, TAU);
          g.strokeStyle = INK;
          g.lineWidth = 5.5;
          g.stroke();
          g.strokeStyle = WHITE;
          g.lineWidth = 2.6;
          g.stroke();
        },
        d
      )
    );

    // 7. the button flips dark for a beat, then springs tall and tilts
    setInv(true);
    timers.current.push(window.setTimeout(() => setInv(false), 150));
    b.animate(
      [
        { transform: "scale(1.12,0.7) rotate(0deg)", offset: 0 },
        { transform: "scale(0.9,1.28) rotate(-3deg)", offset: 0.18 },
        { transform: "scale(1.06,0.94) rotate(1.5deg)", offset: 0.4 },
        { transform: "scale(0.98,1.03) rotate(-0.5deg)", offset: 0.65 },
        { transform: "none", offset: 1 },
      ],
      { duration: 640, easing: "cubic-bezier(.2,.8,.2,1)" }
    );

    // 8. the compass needle spins a full turn
    needleRef.current?.animate(
      [{ transform: "rotate(0deg)" }, { transform: "rotate(765deg)" }],
      { duration: 700, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" }
    );

    // 9. a little camera shake on the whole thing
    wrapRef.current?.animate(
      [
        { transform: "translate(0,0)" },
        { transform: "translate(-3px,2px)" },
        { transform: "translate(3px,-2px)" },
        { transform: "translate(-2px,-1px)" },
        { transform: "translate(0,0)" },
      ],
      { duration: 240, easing: "linear" }
    );

    // 10. the word that lands above it
    popRef.current?.animate(
      [
        { opacity: 0, transform: "translateY(14px) scale(0.3) rotate(-14deg)", offset: 0 },
        { opacity: 1, transform: "translateY(-6px) scale(1.25) rotate(-7deg)", offset: 0.28 },
        { opacity: 1, transform: "translateY(-2px) scale(1) rotate(-6deg)", offset: 0.7 },
        { opacity: 0, transform: "translateY(-18px) scale(0.9) rotate(-6deg)", offset: 1 },
      ],
      { duration: 900, easing: "ease-out" }
    );
  }, [add]);

  /* ---------------- interaction ---------------- */
  const press = () => {
    if (launching.current || calm) return;
    // Translations removed to keep flat button in place
  };
  const release = () => {
    // Translations removed to keep flat button in place
  };

  const onClick = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    // let the browser handle new-tab / modified clicks normally
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (launching.current) return;
    launching.current = true;

    if (calm) {
      router.push(href);
      return;
    }
    release();
    impact();
    timers.current.push(window.setTimeout(() => router.push(href), 900));
  };

  return (
    <div ref={wrapRef} className="relative mx-auto mt-7 w-fit max-w-full sm:mt-9">
      {/* effects layer, sits behind the button and is much bigger than it */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute -left-[260px] -top-[260px] z-0 h-[calc(100%+520px)] w-[calc(100%+520px)]"
      />

      {/* a few real stars joined up, off the corners of the button */}
      <svg
        aria-hidden="true"
        viewBox="0 0 60 40"
        className="pointer-events-none absolute -left-10 -top-6 z-0 hidden h-10 w-[60px] overflow-visible sm:block"
        fill="none"
      >
        <path d="M2 36 L16 22 L30 28 L52 6" stroke="#8FD8FF" strokeOpacity="0.45" strokeWidth="0.8" />
        <circle cx="2" cy="36" r="1.3" fill={WHITE} className="xb-tw" />
        <circle cx="16" cy="22" r="2" fill={WHITE} />
        <circle cx="30" cy="28" r="1.2" fill={VIOLET} className="xb-tw xb-d1" />
        <circle cx="52" cy="6" r="1.7" fill={CYAN} className="xb-tw xb-d2" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 60 40"
        className="pointer-events-none absolute -bottom-7 -right-10 z-0 hidden h-10 w-[60px] overflow-visible sm:block"
        fill="none"
      >
        <path d="M4 10 L20 20 L34 12 L56 32" stroke="#8FD8FF" strokeOpacity="0.45" strokeWidth="0.8" />
        <circle cx="4" cy="10" r="1.6" fill={CYAN} className="xb-tw xb-d1" />
        <circle cx="20" cy="20" r="1.2" fill={WHITE} className="xb-tw" />
        <circle cx="34" cy="12" r="2" fill={WHITE} />
        <circle cx="56" cy="32" r="1.4" fill={VIOLET} className="xb-tw xb-d2" />
      </svg>

      {/* the word that lands above the button */}
      <div className="pointer-events-none absolute inset-x-0 -top-14 z-20 flex justify-center">
        <span
          ref={popRef}
          aria-hidden="true"
          className="font-pixel text-2xl uppercase tracking-[0.12em] text-white opacity-0 [paint-order:stroke_fill] [-webkit-text-stroke:5px_#050a1c] [text-shadow:3px_3px_0_#55DFFF] sm:text-3xl"
        >
          wohooo!!
        </span>
      </div>

      {/* the button: a light face with navy type and an inner border shadow */}
      <Link
        ref={btnRef}
        href={href}
        onClick={onClick}
        onPointerDown={press}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        aria-label="I'm excited for TechXetra, count me in!"
        style={{ transition: "transform 120ms cubic-bezier(.2,.9,.3,1), box-shadow 120ms ease, background-color 120ms ease, color 120ms ease" }}
        className={`group relative z-10 flex max-w-full touch-manipulation select-none items-center gap-3 overflow-hidden rounded-[14px] border-2 py-1.5 pl-1.5 pr-3.5 will-change-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#55DFFF] sm:gap-3.5 sm:pr-4 ${
          inv
            ? "border-[#55DFFF] bg-[#050a1c] text-white shadow-none"
            : "border-[#050a1c] bg-[linear-gradient(180deg,#F6FAFF_0%,#DDEBFF_100%)] text-[#050a1c] shadow-[inset_0_1px_0_#fff]"
        }`}
      >
        {/* a soft sweep of light, idle only */}
        <span
          aria-hidden="true"
          className="xb-glint pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-white/70 to-transparent"
        />

        {/* the compass: tick marks and a needle that swings, then points ahead on hover */}
        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#050a1c] sm:h-11 sm:w-11">
          <svg aria-hidden="true" viewBox="0 0 48 48" className="absolute inset-0 h-full w-full">
            {TICKS.map((t, i) => (
              <line
                key={i}
                x1={t.x1.toFixed(4)}
                y1={t.y1.toFixed(4)}
                x2={t.x2.toFixed(4)}
                y2={t.y2.toFixed(4)}
                stroke={t.long ? CYAN : "#6f84ab"}
                strokeWidth={t.long ? 1.7 : 1}
                strokeLinecap="round"
              />
            ))}
          </svg>

          <span ref={needleRef} className="xb-needle absolute inset-0 flex items-center justify-center">
            <svg
              aria-hidden="true"
              viewBox="0 0 48 48"
              className="h-full w-full transition-transform duration-500 ease-out group-hover:rotate-45"
            >
              <path d="M24 9 L28.5 24 L19.5 24 Z" fill={CYAN} />
              <path d="M24 39 L28.5 24 L19.5 24 Z" fill="#c9d6ee" />
              <circle cx="24" cy="24" r="2.2" fill="#050a1c" stroke={CYAN} strokeWidth="1" />
            </svg>
          </span>
        </span>

        {/* the line, with a hand-drawn underline that draws itself on hover */}
        <span className="relative flex min-w-0 flex-col">
          <span
            className={`font-roboto text-[9px] font-semibold uppercase tracking-[0.18em] sm:text-[10px] ${
              inv ? "text-white/70" : "text-[#050a1c]/70"
            }`}
          >
            I'm excited for TechXetra
          </span>

          <span className="relative w-fit font-roboto text-base font-extrabold uppercase leading-tight tracking-[0.04em] sm:text-[1.3rem]">
            Count me in
            <svg
              aria-hidden="true"
              viewBox="0 0 120 8"
              preserveAspectRatio="none"
              className="absolute -bottom-1 left-0 h-1.5 w-full overflow-visible"
              fill="none"
            >
              <path
                d="M2 5 C 16 1, 28 7, 44 4 S 76 2, 92 5 S 110 3, 118 4"
                stroke={inv ? CYAN : "#0aa6c9"}
                strokeWidth="2.6"
                strokeLinecap="round"
                pathLength={1}
                className="xb-line"
              />
            </svg>
          </span>
        </span>

        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="relative h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1 sm:h-5 sm:w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 12h15M13 5l7 7-7 7" />
        </svg>
      </Link>

      <style>{`
        @keyframes xb-swing {
          0%, 100% { transform: rotate(-14deg); }
          50%      { transform: rotate(16deg); }
        }
        @keyframes xb-tw {
          0%, 100% { opacity: .3; }
          50%      { opacity: 1; }
        }
        @keyframes xb-glint {
          0%, 70% { transform: translateX(-160%) skewX(-18deg); }
          100%    { transform: translateX(520%) skewX(-18deg); }
        }
        .xb-needle { animation: xb-swing 3.2s ease-in-out infinite; }
        .group:hover .xb-needle { animation-play-state: paused; }
        .xb-glint { animation: xb-glint 6s ease-in-out infinite; }
        .xb-line { opacity: 0; stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset .45s ease-out, opacity .05s; }
        .group:hover .xb-line, .group:focus-visible .xb-line { opacity: 1; stroke-dashoffset: 0; }
        .xb-tw { animation: xb-tw 3.4s ease-in-out infinite; }
        .xb-d1 { animation-delay: .9s; }
        .xb-d2 { animation-delay: 1.8s; }
        @media (prefers-reduced-motion: reduce) {
          .xb-needle, .xb-tw, .xb-glint { animation: none; }
          .xb-line { transition: none; }
        }
      `}</style>
    </div>
  );
}