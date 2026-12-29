"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import ExploreButton from "@/components/ui/ExploreButton";
import gsap from "gsap";
import Lenis from "lenis";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createPassage } from "./ExodusPassage";
import Jelly, { isJellyActive, onBackgroundTap } from "@/components/effects/Jelly";
import cover from "./ExodusCover.module.css";
import { heroData } from "@/data/info/hero";
import { TECHXETRA_COLORS } from "@/constants/colors";
import HeroTitle from "./HeroTitle";

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/** Phones, tablets and any touch-first device get the lightweight rendering path. */
const LITE_QUERY = "(max-width: 1023px), (pointer: coarse)";

const PHONE_QUERY = "(max-width: 1023px) and (pointer: coarse) and (hover: none)";

const FONT = {
  display: "font-roboto",
  body: "font-body",
  accent: "font-pixel",
} as const;

const COPY = {
  tagline: "Leave the known. Chase the North Star.",
  cover: heroData.conceptualTheme,
} as const;

const stories = [
  {
    page: 0,
    title: "Every world has its limits.",
    body: "Every great journey begins when the familiar is no longer enough.",
    position: "left",
  },
  {
    page: 0,
    title: "A new beginning was only the start.",
    body: "In 2024, TechXetra was reborn. Not an ending, but the beginning of becoming more.",
    position: "right",
  },
  {
    page: 1,
    title: "Leave what you know.",
    body: "Growth asks us to step beyond what we understand and move towards what we have yet to discover.",
    position: "top",
  },
  {
    page: 1,
    title: "The path is unwritten.",
    body: "Uncertainty is not the end. It is where new ideas, courage and possibility begin.",
    position: "left",
  },
  {
    page: 2,
    title: "Chase the North Star.",
    body: "Look beyond today's boundaries. Follow the ideas that lead us towards something greater.",
    position: "top",
  },
  {
    page: 2,
    title: "Become more than before.",
    body: "Technology moves us forward. Imagination takes us beyond. Together, we shape what comes next.",
    position: "right",
  },
  {
    page: 3,
    title: "EXODUS",
    body: "Leave the known. Chase the North Star.",
    position: "center",
  },
] as const;

type StoryPosition = (typeof stories)[number]["position"];

const positionClasses: Record<StoryPosition, string> = {
  left: "items-center justify-start text-left",
  top: "items-start justify-start md:pt-[15svh] text-left",
  right: "items-center justify-end text-right",
  center: "items-end justify-center text-center",
};

/** Accent colour per artwork page, used for the little rules above each title. */
const ACCENT = ["#f2d58a", "#7ee7ff", "#c4b5ff", "#f2d58a"] as const;

/* ------------------------------------------------------------------ */
/* Timeline (units are scrubbed across the full scroll distance)       */
/* ------------------------------------------------------------------ */
const INTRO_HOLD = 0.15;
const COVER_OUT = 0.5;
const STORY_START = INTRO_HOLD + COVER_OUT;
const CHAPTER = 0.82;
const TAIL_HOLD = 0.55;
const LAST = stories.length - 1;
const chapterAt = (i: number) => STORY_START + i * CHAPTER;
const END_TIME = chapterAt(LAST) + 0.5 + TAIL_HOLD;
const TOTAL = END_TIME + 0.01;

/** Chapter start times, so the scene and the copy always share one clock. */
const CH = stories.map((_, i) => chapterAt(i));

/* ------------------------------------------------------------------ */
/* Adaptive quality                                                    */
/*  Level 0 is the full design. Higher levels only lower the internal  */
/*  canvas resolution and thin out the background dots, and the        */
/*  governor only moves there when the device cannot hold frame rate.  */
/* ------------------------------------------------------------------ */
const Q_MAX = 3;
const Q_DPR = [1, 0.82, 0.66, 0.54];
const Q_STAR = [1, 0.8, 0.62, 0.46];

/** Starting level from what the browser tells us about the device. The governor refines it live. */
function initialQuality() {
  if (typeof navigator === "undefined") return 0;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const mem = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 8;
  let q = 0;
  if (mem <= 4 || cores <= 4) q = 1;
  if (mem <= 2 || cores <= 2) q = 2;
  if (nav.connection?.saveData) q = Math.max(q, 1);
  return q;
}

type SceneState = { t: number; burst: number };

const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const sm = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function sprite(size: number, stops: ReadonlyArray<readonly [number, string]>) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => grad.addColorStop(o, col));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

/** A four point sparkle with a soft halo. Optional short diagonal rays make it read as a proper star. */
function spark(size: number, rgb: string, glow: number, diag: number, pinch: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const m = size / 2;
  const halo = g.createRadialGradient(m, m, 0, m, m, m);
  halo.addColorStop(0, `rgba(${rgb},${glow})`);
  halo.addColorStop(0.2, `rgba(${rgb},${glow * 0.35})`);
  halo.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = halo;
  g.fillRect(0, 0, size, size);
  const blade = (len: number, rot: number) => {
    g.save();
    g.translate(m, m);
    g.rotate(rot);
    const fill = g.createRadialGradient(0, 0, 0, 0, 0, len);
    fill.addColorStop(0, "rgba(255,255,255,1)");
    fill.addColorStop(0.3, `rgba(${rgb},0.9)`);
    fill.addColorStop(1, `rgba(${rgb},0)`);
    const q = len * pinch;
    g.beginPath();
    g.moveTo(0, -len);
    g.quadraticCurveTo(q, -q, len, 0);
    g.quadraticCurveTo(q, q, 0, len);
    g.quadraticCurveTo(-q, q, -len, 0);
    g.quadraticCurveTo(-q, -q, 0, -len);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    g.restore();
  };
  blade(m * 0.98, 0);
  if (diag > 0) blade(m * diag, Math.PI / 4);
  return c;
}

/**
 * A realistic star for the Scorpius constellation only: a tiny white-hot core, a tight coloured
 * glow that falls off smoothly, and (for bright stars) very faint hair-thin diffraction spikes.
 * `spikes` is how visible the spikes are, 0 for none.
 */
function realStar(size: number, rgb: string, glow: number, spikes: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const m = size / 2;
  const halo = g.createRadialGradient(m, m, 0, m, m, m);
  halo.addColorStop(0, "rgba(255,255,255,1)");
  halo.addColorStop(0.05, "rgba(255,255,255,0.97)");
  halo.addColorStop(0.12, `rgba(${rgb},${Math.min(1, glow * 2.4).toFixed(3)})`);
  halo.addColorStop(0.26, `rgba(${rgb},${(glow * 0.42).toFixed(3)})`);
  halo.addColorStop(0.55, `rgba(${rgb},${(glow * 0.09).toFixed(3)})`);
  halo.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = halo;
  g.fillRect(0, 0, size, size);
  if (spikes > 0) {
    const th = Math.max(0.8, size * 0.005);
    const spike = (len: number, rot: number, a: number) => {
      g.save();
      g.translate(m, m);
      g.rotate(rot);
      const gr = g.createLinearGradient(-len, 0, len, 0);
      gr.addColorStop(0, `rgba(${rgb},0)`);
      gr.addColorStop(0.5, `rgba(255,255,255,${a.toFixed(3)})`);
      gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr;
      g.fillRect(-len, -th / 2, len * 2, th);
      g.restore();
    };
    spike(m * 0.96, 0, 0.5 * spikes);
    spike(m * 0.96, Math.PI / 2, 0.5 * spikes);
    spike(m * 0.45, Math.PI / 4, 0.18 * spikes);
    spike(m * 0.45, -Math.PI / 4, 0.18 * spikes);
  }
  return c;
}

/** A hairline that fades out at both ends, used for the lens lines through the North Star. */
function hairSprite() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 2;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, "rgba(160,215,255,0)");
  grad.addColorStop(0.5, "rgba(240,250,255,1)");
  grad.addColorStop(1, "rgba(160,215,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 2);
  return c;
}

/**
 * The signal network. Each node is x, y (unit space, y down), z (depth used for the
 * scattered look of the unwritten sky) and a size multiplier.
 * The first nine nodes are the route, walked in order. The last of them is the North Star.
 * The remaining nodes are loose stars that join the orbit when we become more than before.
 */
const NET = new Float32Array([
  -0.82, 0.66, 0, 1.1,
  -0.54, 0.46, 0, 1,
  -0.19, 0.39, 0, 1.15,
  0.12, 0.26, 0, 1,
  0.17, 0, 0, 1.25,
  0.06, -0.25, 0, 1,
  0.10, -0.49, 0, 1.1,
  0.33, -0.65, 0, 1,
  0.62, -0.74, 0, 1.5,
  -0.34, -0.24, 0.6, 0.9,
  -0.78, -0.22, -0.7, 0.9,
  0.7, 0.52, 0.7, 0.9,
  0.92, -0.06, -0.6, 1,
  0.04, -0.58, 0.8, 0.9,
  -0.3, -0.76, -0.5, 0.9,
  0.94, -0.52, 0.6, 0.9,
  -0.04, 0.82, -0.7, 0.9,
]);
const NET_N = NET.length / 4;
const ROUTE_N = 9;
const ROUTE_E = ROUTE_N - 1;
const NORTH = ROUTE_N - 1;
/** Orbit radii, as fractions of the widest orbit, used when the route dissolves into orbiting stars. */
const ORB = [0.4, 0.7, 1];
const DASH_NONE: number[] = [];
const DASH_PATH = [2, 7];

/**
 * Scorpius, traced from the reference. SCO = x,y pairs in unit space (y down), SCO_ED joins them.
 * The stars gather out of the scatter, the constellation writes itself as a dotted line, then it
 * unfolds into the North Star route. SCO_SZ is the relative size of each star (the bright ones are larger).
 */
const SCO = [
  0.794, -0.773, 0.936, -0.596, 0.965, -0.312, 1.0, -0.05, 0.567, -0.348, 0.39, -0.305, 0.284, -0.17,
  0.05, 0.099, -0.099, 0.681, -0.39, 0.773, -0.745, 0.766, -1.0, 0.504, -0.837, 0.397, -0.681, 0.191,
];
const SCO_ED = [0, 1, 1, 2, 2, 3, 1, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13];
const SCO_N = SCO.length / 2;
const SCO_E = SCO_ED.length / 2;
const SCO_SZ = [1, 1.1, 0.7, 1, 0.7, 1.3, 0.7, 1.3, 1.4, 0.8, 1.4, 0.8, 0.7, 1.4];
// Follow the tail through Antares to the head, in travel order.
const ROUTE_FROM_SCO = [11, 10, 9, 8, 7, 6, 5, 4, 1];
const SCO_DOTS = [5, 3];

function createScene(
  canvas: HTMLCanvasElement,
  lite: boolean,
  full: boolean,
  st: SceneState,
  quality0: number
) {
  const ctx = canvas.getContext("2d")!;

  const L = 2600; // length of the repeating star tunnel
  const CAM_END = 4200; // how far the camera travels over the whole story
  const camAt = (u: number) => CAM_END * clamp((u - INTRO_HOLD) / (END_TIME - INTRO_HOLD));

  // Tunnel stars.
  const compact = lite || quality0 >= 2;
  const N = compact ? 320 : 860;
  const SX = new Float32Array(N);
  const SY = new Float32Array(N);
  const SZ = new Float32Array(N);
  const P = new Float32Array(N * 4);
  // Stars are sorted into brightness buckets once per frame, so each bucket is drawn as one path.
  const BI = new Uint16Array(N * 4);
  const BC = new Uint16Array(4);
  {
    const r = rng(11);
    for (let i = 0; i < N; i++) {
      const a = r() * TAU;
      const rad = 160 + Math.sqrt(r()) * 1650;
      SX[i] = Math.cos(a) * rad;
      SY[i] = Math.sin(a) * rad;
      SZ[i] = r() * L;
    }
  }
  const STAR_W = [0.7, 1.1, 1.6, 2.2];
  const STAR_C = ["rgba(150,170,240,0.5)", "rgba(205,217,255,0.7)", "rgba(255,255,255,0.9)", "rgba(255,238,200,1)"];

  const passage = createPassage(compact, rng(326));

  // Quality state.
  let quality = clamp(Math.round(quality0), 0, Q_MAX);
  let nAct = N;
  const applyQuality = () => {
    nAct = quality === 0 ? N : Math.max(120, Math.round(N * Q_STAR[quality]));
  };
  applyQuality();

  // Network working buffers (no allocations per frame).
  const CPX = new Float32Array(NET_N);
  const CPY = new Float32Array(NET_N);
  const LIT = new Float32Array(NET_N);
  const DEP = new Float32Array(NET_N);
  const TPX = new Float32Array(NET_N);
  const TPY = new Float32Array(NET_N);
  let RPX = 0;
  let RPY = 0;

  // A shallow foreground layer for the opening screen, using the same canvas and clock.
  const dustStar = realStar(48, "158,208,255", .38, .7);
  const dustRandom = rng(72);
  const dust = Array.from({ length: compact ? 12 : 30 }, () => ({
    x: dustRandom() - .5, y: dustRandom() - .5, z: dustRandom(),
  }));

  const nodeStar = spark(96, "200,228,255", 0.28, 0.4, 0.06);
  const northStar = spark(256, "225,242,255", 0.42, 0.45, 0.035);
  const glow = sprite(128, [
    [0, "rgba(240,250,255,1)"],
    [0.12, "rgba(170,225,255,0.7)"],
    [0.4, "rgba(90,170,255,0.14)"],
    [1, "rgba(90,170,255,0)"],
  ]);
  const hair = hairSprite();
  // Scorpius: plain white stars, small and big (the big ones get the long rays).
  const sparkSmall = realStar(64, "225,236,255", 0.2, 0);
  const sparkWarm = realStar(128, "255,206,160", 0.3, 0.5);
  const sparkBig = realStar(128, "225,236,255", 0.26, 0.5);
  const SCX = new Float32Array(SCO_N);
  const SCY = new Float32Array(SCO_N);
  const SPX = new Float32Array(SCO_N);
  const SPY = new Float32Array(SCO_N);
  {
    const r = rng(41);
    for (let i = 0; i < SCO_N; i++) {
      SCX[i] = (r() - 0.5) * 2.6;
      SCY[i] = (r() - 0.5) * 2;
    }
  }

  let w = 0;
  let h = 0;
  let dpr = 1;
  let s = 0;
  let f = 0;
  let portrait = false;

  let lastCam = 0;
  let sp = 0;
  let px = 0;
  let py = 0;
  let tx = 0;
  let ty = 0;
  let lastFrame = 0;
  let travel = 0;

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    w = Math.round(r.width);
    h = Math.round(r.height);
    if (!w || !h) return;
    let d = Math.min(window.devicePixelRatio || 1, compact ? 1.35 : 2);
    const maxPx = compact ? 1.2e6 : 3.2e6;
    d = Math.max(1, Math.min(d, Math.sqrt(maxPx / (w * h))));
    if (quality > 0) d = Math.max(0.6, d * Q_DPR[quality]);
    dpr = d;
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    // Re-assigning the size reallocates and clears the canvas, so only do it when it really changed.
    if (canvas.width !== pw) canvas.width = pw;
    if (canvas.height !== ph) canvas.height = ph;
    s = Math.min(w, h * 1.15);
    f = s * 0.9;
    portrait = h > w * 1.05;
  };

  const pointer = (nx: number, ny: number) => {
    tx = nx;
    ty = ny;
  };

  const setQuality = (q: number) => {
    const next = clamp(Math.round(q), 0, Q_MAX);
    if (next === quality) return;
    quality = next;
    applyQuality();
    resize();
  };

  const render = (now: number) => {
    if (!w || !h) return;
    const u = st.t;
    const camZ = camAt(u);
    const dCam = Math.abs(camZ - lastCam);
    // A big jump means the scroll teleported (fast scroll back to the top), so never turn it into streaks.
    sp = u <= INTRO_HOLD || dCam > 400 ? 0 : sp * 0.8 + Math.min(dCam, 80) * 0.2;
    lastCam = camZ;

    // A paused chapter must not leave a burst frozen behind the copy.
    const burst = st.burst * clamp(sp / 12);
    const launch = sm(u, CH[LAST], CH[LAST] + 0.55);
    const warp = full ? Math.min(sp * 3 + burst * 210 + launch * 380, 800) : 0;
    const fov = f * (1 + burst * 0.045 + launch * 0.05);
    // Steer the opening camera with frame-rate-independent damping.
    const coverAlpha = 1 - sm(u, INTRO_HOLD, STORY_START);
    const steering = full && !lite ? coverAlpha : 0;
    const elapsed = Math.min(.05, Math.max(0, now - lastFrame));
    lastFrame = now;
    const ease = steering ? mix(.06, 1 - Math.exp(-7 * elapsed), steering) : .06;
    const dx = (tx - px) * ease;
    const dy = (ty - py) * ease;
    px += dx;
    py += dy;
    // Soften the opening parallax without changing the camera in the story.
    const gain = 1 - steering * .81;
    travel = (travel + Math.hypot(dx, dy) * steering * gain * .14) % 1;
    const panX = px * steering * gain * 78;
    const panY = py * steering * gain * 54;
    // Short trails follow the camera only during movement.
    const trailX = (tx - px) * steering * gain * 8;
    const trailY = (ty - py) * steering * gain * 6;
    const vx = w / 2 - px * gain * 22;
    const vy = h / 2 - py * gain * 14;
    const roll = full ? Math.sin((u / TOTAL) * TAU) * 0.03 + burst * 0.012 : 0;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (roll) {
      ctx.translate(w / 2, h / 2);
      ctx.rotate(roll);
      ctx.translate(-w / 2, -h / 2);
    }
    ctx.lineCap = "round";

    /* ---- Tunnel stars, streaked by scroll speed ---- */
    BC[0] = BC[1] = BC[2] = BC[3] = 0;
    for (let i = 0; i < nAct * (1 - .48 * coverAlpha); i++) {
      let d = (((SZ[i] - camZ) % L) + L) % L;
      if (d < 60) d += L;
      const k = fov / d;
      const x1 = vx + (SX[i] - panX) * k;
      const y1 = vy + (SY[i] - panY) * k;
      if (x1 < -40 || x1 > w + 40 || y1 < -40 || y1 > h + 40) continue;
      const k2 = fov / (d + warp);
      const o = i * 4;
      P[o] = vx + (SX[i] - panX + trailX) * k2;
      P[o + 1] = vy + (SY[i] - panY + trailY) * k2;
      P[o + 2] = x1;
      P[o + 3] = y1;
      const b = d < 500 ? 3 : d < 1100 ? 2 : d < 1800 ? 1 : 0;
      BI[b * N + BC[b]++] = i;
    }
    for (let b = 0; b < 4; b++) {
      const cnt = BC[b];
      if (!cnt) continue;
      const base = b * N;
      ctx.beginPath();
      for (let j = 0; j < cnt; j++) {
        const o = BI[base + j] * 4;
        ctx.moveTo(P[o], P[o + 1]);
        ctx.lineTo(P[o + 2] + 0.2, P[o + 3] + 0.2);
      }
      ctx.globalAlpha = 1 - .52 * coverAlpha;
      ctx.lineWidth = STAR_W[b];
      ctx.strokeStyle = STAR_C[b];
      ctx.stroke();
    }

    if (coverAlpha > 0) {
      const drift = full ? now * .045 + travel : 0;
      const count = Math.floor(dust.length * nAct / N);
      for (let i = 0; i < count; i++) {
        const star = dust[i];
        const z = (star.z + drift) % 1;
        const depth = 1 / (1.18 - z * .75);
        const x = w * .5 + (star.x * w - px * gain * Math.min(w * .115, 185)) * depth;
        const y = h * .5 + (star.y * h - py * gain * Math.min(h * .115, 110)) * depth;
        if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue;
        const size = (i % 5 ? 8 : 18) * depth * (1 + steering * .3);
        ctx.globalAlpha = coverAlpha * Math.min(1, z * 6, (1 - z) * 6) * .64;
        ctx.drawImage(dustStar, x - size / 2, y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
    }

    /* ---- The route to the North Star, then the orbits it becomes ---- */
    // Shared positions keep the constellation and path aligned in either scroll direction.
    const unfold = sm(u, CH[3] - .13, CH[3] + .48);
    const cA = sm(unfold, .12, .92);
    const gather = sm(u, CH[2] - .14, CH[2] + .2);
    const SA = sm(u, CH[2] - .06, CH[2] + .22) * (1 - cA);
    const sc = portrait ? Math.min(w * .31, h * .112) : Math.min(w * .19, h * .21);
    if (SA > 0) {
      const ox = (portrait ? w * .51 : w * .72) - px * 10;
      const oy = (portrait ? h * .455 : h * .34) - py * 6;
      for (let i = 0; i < SCO_N; i++) {
        SPX[i] = ox + (SCO[2*i] + SCX[i] * (1 - gather) * .5) * sc;
        SPY[i] = oy + (SCO[2*i+1] + SCY[i] * (1 - gather) * .5) * sc;
      }
    }
    if (unfold > 0) {
      const U = Math.min(portrait ? w * 0.46 : s * 0.3, h * 0.3);

      // Where the network sits and how large it is, per chapter, so it never fights the copy.
      const m6 = portrait ? 0.6 : 0.55;
      const Um6 = U * m6;
      const x3 = portrait ? vx : vx + w * 0.2;
      const y3 = portrait ? h * .46 : vy - h * .16;
      const m3 = portrait ? Math.min(.72, h * .135 / U) : .91;
      const x4 = portrait ? vx : vx + w * .18;
      const y4 = portrait ? h * .465 : vy - h * .13;
      const m4 = portrait ? m3 : 0.78;
      const x5 = portrait ? vx : vx - w * 0.2;
      const y5 = portrait ? h * .61 : vy + h * .035;
      const m5 = m3;
      // On arrival the North Star hangs near the top, with the network below it.
      const x6 = vx - NET[NORTH * 4] * Um6;
      const y6 = h * 0.27 - NET[NORTH * 4 + 1] * Um6;

      const b34 = sm(u, CH[3] + 0.55, CH[4] + 0.1);
      const b45 = sm(u, CH[4] + 0.65, CH[5] + 0.1);
      const b56 = sm(u, CH[5] + 0.65, CH[6] + 0.1);
      const Cx = mix(mix(mix(x3, x4, b34), x5, b45), x6, b56) - px * 10;
      const Cy = mix(mix(mix(y3, y4, b34), y5, b45), y6, b56) - py * 6;
      const Um = U * mix(mix(mix(m3, m4, b34), m5, b45), m6, b56);

      // The sky starts scattered in depth, then settles into one flat, readable network.
      const settle = sm(u, CH[3] + 0.05, CH[5] + 0.2);
      const zamp = 1 - sm(u, CH[4] + 0.2, CH[5] + 0.3);
      const yaw = mix(.12, 0, settle) + (full ? Math.sin(now * 0.35) * 0.05 * sm(u, CH[5], CH[5] + 0.3) : 0);
      const cYaw = Math.cos(yaw);
      const sYaw = Math.sin(yaw);
      const D = 3.2;
      for (let i = 0; i < NET_N; i++) {
        const X = NET[i * 4];
        const Y = NET[i * 4 + 1];
        const Z = NET[i * 4 + 2] * zamp;
        const xr = X * cYaw + Z * sYaw;
        const zr = -X * sYaw + Z * cYaw;
        const k = D / (D - zr);
        CPX[i] = Cx + xr * k * Um;
        CPY[i] = Cy + Y * k * Um;
        if (SA > 0 && i < ROUTE_N) {
          const star = ROUTE_FROM_SCO[i];
          CPX[i] = SPX[star] = mix(SPX[star], CPX[i], unfold);
          CPY[i] = SPY[star] = mix(SPY[star], CPY[i], unfold);
        }
      }
      const nx = CPX[NORTH];
      const ny = CPY[NORTH];

      // Story clocks.
      const lp = ROUTE_E * sm(u, CH[4] - .06, CH[4] + .63); // how far the route has been traced
      const ign = sm(u, CH[4] + 0.5, CH[4] + 0.9); // the North Star ignites when the route arrives
      const hint = .75 + .25 * sm(u, CH[3] + .45, CH[4]); // a faint shimmer where the route will end
      const morph = sm(u, CH[5] + 0.05, CH[5] + 0.85); // the route dissolves into orbiting stars
      const more = sm(u, CH[5], CH[5] + 0.7); // every star swells
      const fin = launch; // the final bloom
      const lineFade = 1 - clamp(morph * 2.2);
      const spin = full ? now * 0.22 : u * 0.7;
      const tm = full ? now * 0.3 : u * 2;

      // Orbit geometry, fitted to the space around the North Star so it never leaves the screen.
      const Rmax = Math.max(U * 0.9, Math.min(U * 2.1, nx * 0.94, (w - nx) * 0.94));
      const Rr = Rmax * (1 - 0.45 * fin);
      const conv = fin * fin * 2.4;
      const ratio = 0.4;
      const tilt = -0.28;
      const cT = Math.cos(tilt);
      const sT = Math.sin(tilt);

      for (let k = 0; k < NET_N; k++) LIT[k] = k < ROUTE_N ? (k === 0 ? clamp(lp * 2) : clamp(lp - (k - 1))) : 0;
      for (let i = 0; i < NET_N; i++) {
        DEP[i] = 1;
        TPX[i] = CPX[i];
        TPY[i] = CPY[i];
        if (i === NORTH) continue;
        if (i > NORTH) LIT[i] = morph;
        if (morph <= 0) continue;
        const k = i < NORTH ? i : i - 1;
        const j = k % 3;
        const dir = j === 1 ? -1 : 1;
        const a = k * 2.39996 + (spin * (1.3 - j * 0.3) + conv) * dir;
        const rj = Rr * ORB[j];
        const ca = Math.cos(a) * rj;
        const sa = Math.sin(a) * rj * ratio;
        const cb = Math.cos(a - 0.22 * dir) * rj;
        const sb = Math.sin(a - 0.22 * dir) * rj * ratio;
        TPX[i] = mix(TPX[i], nx + cb * cT - sb * sT, morph);
        TPY[i] = mix(TPY[i], ny + cb * sT + sb * cT, morph);
        CPX[i] = mix(CPX[i], nx + ca * cT - sa * sT, morph);
        CPY[i] = mix(CPY[i], ny + ca * sT + sa * cT, morph);
        DEP[i] = 1 + Math.sin(a) * 0.3 * morph;
      }

      ctx.setLineDash(DASH_NONE);

      // Sample the same Catmull-Rom curve for the guide and the moving light.
      const point = (axis: Float32Array, e: number, t: number) => {
        const a = axis[Math.max(0, e - 1)], b = axis[e];
        const c = axis[e + 1], d = axis[Math.min(NORTH, e + 2)];
        return b + .5 * t * (c - a + t * (2*a - 5*b + 4*c - d + t * (3*(b-c) + d-a)));
      };
      const traceRoute = (progress: number) => {
        ctx.beginPath();
        ctx.moveTo(CPX[0], CPY[0]);
        for (let e = 0; e < progress; e++) {
          const end = Math.min(1, progress - e);
          for (let j = 1; j <= Math.ceil(end * 12); j++) {
            const t = Math.min(end, j / 12);
            ctx.lineTo(point(CPX, e, t), point(CPY, e, t));
          }
        }
      };

      if (cA > 0.01 && lineFade > 0.01) {
        ctx.setLineDash(DASH_PATH);
        traceRoute(ROUTE_E);
        ctx.globalAlpha = .82 * cA * lineFade * (1 - 0.7 * (lp / ROUTE_E));
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = "rgba(170,222,255,1)";
        ctx.stroke();
        ctx.setLineDash(DASH_NONE);
      }

      // Orbit paths: hairlines with a slow highlight riding each one.
      if (morph > 0.01) {
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = "rgba(170,222,255,1)";
        ctx.globalAlpha = 0.16 * morph * cA;
        ctx.beginPath();
        for (let j = 0; j < 3; j++) {
          ctx.moveTo(nx + Rr * ORB[j] * cT, ny + Rr * ORB[j] * sT);
          ctx.ellipse(nx, ny, Rr * ORB[j], Rr * ORB[j] * ratio, tilt, 0, TAU);
        }
        ctx.stroke();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = "rgba(210,238,255,1)";
        for (let j = 0; j < 3; j++) {
          const dir = j === 1 ? -1 : 1;
          const a0 = (spin * (1.3 - j * 0.3) + conv) * dir + j * 2.1;
          const a1 = a0 + (0.9 + j * 0.35) * dir;
          ctx.globalAlpha = 0.55 * morph * cA * (1 - 0.3 * fin);
          ctx.beginPath();
          ctx.ellipse(nx, ny, Rr * ORB[j], Rr * ORB[j] * ratio, tilt, Math.min(a0, a1), Math.max(a0, a1));
          ctx.stroke();
        }
      }

      // The route, traced node to node. It fades as the stars take their orbits.
      if (lp > 0.01 && lineFade > 0.01) {
        const la = cA * lineFade;
        traceRoute(lp);
        ctx.globalAlpha = la * 0.1;
        ctx.lineWidth = 3;
        ctx.strokeStyle = "rgba(120,200,255,1)";
        ctx.stroke();
        ctx.globalAlpha = la * 0.8;
        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(196,232,255,1)";
        ctx.stroke();
      }

      // Short trails behind orbiting stars.
      if (morph > 0.05) {
        ctx.beginPath();
        for (let i = 0; i < NET_N; i++) {
          if (i === NORTH) continue;
          ctx.moveTo(CPX[i], CPY[i]);
          ctx.lineTo(TPX[i], TPY[i]);
        }
        ctx.globalAlpha = 0.4 * morph * cA;
        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(170,222,255,1)";
        ctx.stroke();
      }

      // Every node is a small, crisp star.
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < NET_N; i++) {
        if (i === NORTH) continue;
        const lit = LIT[i];
        const tw = full ? 0.88 + 0.12 * Math.sin(now * 2 + i * 1.7) : 1;
        const alpha = clamp(cA * (i > NORTH ? unfold : 1) * (0.66 + 0.34 * lit) * tw * (1 + (DEP[i] - 1) * 1.2) * (1 - 0.1 * fin));
        if (alpha < 0.004) continue;
        const size = clamp(U * 0.1 * NET[i * 4 + 3] * (0.55 + 0.45 * lit) * (1 + 0.35 * more) * DEP[i], 8, 25);
        ctx.globalAlpha = alpha;
        ctx.drawImage(nodeStar, CPX[i] - size / 2, CPY[i] - size / 2, size, size);
      }

      // Small signals travel along the finished route before it dissolves.
      if (lineFade > 0.01) {
        const ps = clamp(U * 0.035, 5, 9);
        ctx.globalAlpha = 0.85 * cA * lineFade;
        for (let e = 0; e < ROUTE_E; e++) {
          if (clamp(lp - e) < 1) break;
          const t2 = (tm + e * 0.21) % 1;
          ctx.drawImage(glow, point(CPX, e, t2) - ps / 2, point(CPY, e, t2) - ps / 2, ps, ps);
        }
      }

      // The head of the route: a small comet with a short tail.
      if (lp > 0.01 && lp < ROUTE_E) {
        for (let k = 0; k < 7; k++) {
          const p = Math.max(0, lp - k * 0.07);
          const e = Math.min(ROUTE_E - 1, Math.floor(p));
          const fr = p - e;
          RPX = point(CPX, e, fr);
          RPY = point(CPY, e, fr);
          const cs = clamp(U * 0.1, 12, 24) * (1 - k * 0.12);
          ctx.globalAlpha = cA * (1 - k * 0.14);
          ctx.drawImage(glow, RPX - cs / 2, RPY - cs / 2, cs, cs);
        }
      }

      // Ripples leave the North Star the moment the route arrives.
      if (ign > 0.01) {
        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(190,228,255,1)";
        for (let r = 0; r < 2; r++) {
          const t3 = clamp((u - (CH[4] + 0.7) - r * 0.18) / 0.55);
          if (t3 <= 0 || t3 >= 1) continue;
          ctx.globalAlpha = (1 - t3) * 0.35 * cA;
          ctx.beginPath();
          ctx.arc(nx, ny, U * (0.12 + t3 * 1.5), 0, TAU);
          ctx.stroke();
        }
      }

      // The North Star: a faint pinpoint in the unwritten sky, then a sharp, refined star once the route arrives.
      const base = clamp(U * 0.38, 46, 100);
      const nsz = base * (0.2 * hint * (1 - ign) + ign) * (1 + 0.15 * more + 1.3 * fin) * (full ? 1 + Math.sin(now * 2.2) * 0.03 : 1);
      ctx.globalAlpha = cA * (0.8 * hint * (1 - ign) + ign);
      if (nsz > 4) ctx.drawImage(northStar, nx - nsz / 2, ny - nsz / 2, nsz, nsz);
      if (ign > 0.01) {
        const core = nsz * 0.22;
        ctx.globalAlpha = 0.9 * ign * cA;
        ctx.drawImage(glow, nx - core / 2, ny - core / 2, core, core);
      }

      // Lens lines through the North Star, long and thin.
      const fl = base * 1.1 * ign + s * 0.4 * fin;
      if (fl > 2) {
        ctx.globalAlpha = (0.5 * ign + 0.3 * fin) * cA;
        ctx.drawImage(hair, nx - fl, ny - 1, fl * 2, 2);
        ctx.save();
        ctx.translate(nx, ny);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(hair, -fl, -1, fl * 2, 2);
        ctx.restore();
      }

      if (fin > 0.01) {
        const big = Math.max(w, h) * 0.5 * fin;
        ctx.globalAlpha = 0.3 * fin;
        ctx.drawImage(glow, nx - big / 2, ny - big / 2, big, big);
      }
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    // Keep the route behind the ridge, then draw Scorpius above the planet glow.
    passage.paint(ctx, w, h, (u - STORY_START) / CHAPTER, full ? now : 0, px, py, quality, sparkBig);

    if (SA > .01) {
      const draw = sm(u, CH[2] + .06, CH[2] + .32);
      // One thin dotted path for the whole constellation.
      ctx.setLineDash(SCO_DOTS);
      ctx.beginPath();
      for (let e = 0; e < SCO_E; e++) {
        const p = clamp(draw * SCO_E - e);
        if (p <= 0) break;
        const a = SCO_ED[e * 2];
        const b = SCO_ED[e * 2 + 1];
        ctx.moveTo(SPX[a], SPY[a]);
        ctx.lineTo(mix(SPX[a], SPX[b], p), mix(SPY[a], SPY[b], p));
      }
      ctx.strokeStyle = "rgba(245,249,255,1)";
      ctx.globalAlpha = .82 * SA;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.setLineDash(DASH_NONE);

      ctx.globalCompositeOperation = "lighter";
      const ns = clamp(sc * .064, 8, 17);
      for (let i = 0; i < SCO_N; i++) {
        const big = SCO_SZ[i] >= 1;
        const z = ns * SCO_SZ[i] * (big ? 3.4 : 2.6);
        const tw = full ? 0.85 + 0.15 * Math.sin(now * 2 + i * 1.9) : 1;
        ctx.globalAlpha = SA * (0.5 + 0.5 * gather) * tw;
        ctx.drawImage(i === 7 ? sparkWarm : big ? sparkBig : sparkSmall, SPX[i] - z / 2, SPY[i] - z / 2, z, z);
      }
      ctx.globalCompositeOperation = "source-over";
    }
  };

  resize();
  return { render, resize, pointer, setQuality, lean: passage.lean };
}

export default function Hero() {
  const [assetsReady, setAssetsReady] = useState(false);
  const [loaderGone, setLoaderGone] = useState(false);
  // null = not detected yet (SSR / first paint). true = phone / tablet / touch. false = desktop.
  const [isLite, setIsLite] = useState<boolean | null>(null);

  const [phone, setPhone] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const loaderBarRef = useRef<HTMLDivElement>(null);

  const colorVariables = {
    "--tx-blue": TECHXETRA_COLORS.blue,
    "--tx-red": TECHXETRA_COLORS.red,
    "--tx-green": TECHXETRA_COLORS.green,
    "--tx-cream": TECHXETRA_COLORS.cream,
  } as CSSProperties;

  useIsoLayoutEffect(() => {
    const mq = window.matchMedia(LITE_QUERY);
    const mobile = window.matchMedia(PHONE_QUERY);
    const syncPhone = () => setPhone(mobile.matches);
    syncPhone();
    mobile.addEventListener("change", syncPhone);
    setIsLite(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setIsLite(e.matches);
    mq.addEventListener("change", onChange);
    return () => {
      mq.removeEventListener("change", onChange);
      mobile.removeEventListener("change", syncPhone);
    };
  }, []);

  useIsoLayoutEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    const resetToTop = () => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
      requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
      });
    };
    resetToTop();
    window.addEventListener("pageshow", resetToTop);
    return () => window.removeEventListener("pageshow", resetToTop);
  }, []);

  useEffect(() => {
    const bar = loaderBarRef.current;
    if (!bar) return;
    const tween = gsap.fromTo(
      bar,
      { xPercent: -110 },
      { xPercent: 210, duration: 1.1, ease: "power1.inOut", repeat: -1 }
    );
    return () => {
      tween.kill();
    };
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const prevBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    if (!assetsReady) {
      html.style.overflow = "hidden";
    } else {
      html.style.overflow = "";
      window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
      requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
      });
    }
    return () => {
      html.style.overflow = "";
      html.style.scrollBehavior = prevBehavior;
    };
  }, [assetsReady]);

  // The story is drawn, not loaded, so only fonts gate the start.
  useEffect(() => {
    let cancelled = false;
    const minLoaderTime = new Promise<void>((resolve) => {
      window.setTimeout(resolve, 700);
    });
    const fontsReady =
      "fonts" in document
        ? document.fonts.ready.then(() => undefined).catch(() => undefined)
        : Promise.resolve();
    Promise.all([fontsReady, minLoaderTime]).then(() => {
      if (!cancelled) setAssetsReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!assetsReady) return;
    const id = window.setTimeout(() => setLoaderGone(true), 600);
    return () => window.clearTimeout(id);
  }, [assetsReady]);

  useIsoLayoutEffect(() => {
    if (!assetsReady || isLite === null) return;

    const lite = isLite;
    const root = rootRef.current;
    if (!root) return;
    const canvas = root.querySelector<HTMLCanvasElement>(".exodus-canvas");
    if (!canvas) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const full = !reducedMotion;

    let lenis: Lenis | null = null;
    let lenisTicker: ((time: number) => void) | null = null;

    // The scene is redrawn by the GSAP ticker only while the section is on screen.
    const state: SceneState = { t: 0, burst: 0 };
    let q = initialQuality();
    if (phone && q > 0) q = Math.min(Q_MAX, q + 1);
    const scene = createScene(canvas, lite, full, state, q);
    let visible = true;
    let master: gsap.core.Timeline | null = null;
    let target = 0;
    let shown = -1;

    /* Frame-rate governor: if the device cannot hold ~45fps it quietly lowers the canvas resolution and
       thins the background dots; if it has headroom it climbs back. It never goes back to a level that
       already failed, so it cannot flicker between two levels. */
    let emaDt = 16.7;
    let slowFor = 0;
    let fastFor = 0;
    let warm = 0;
    // Respect the device budget even if the idle scene is easy to draw.
    let bestQ = q;
    let upAt = -99;
    const govern = (time: number, dt: number) => {
      if (!visible || dt <= 0 || dt > 120) return;
      if (++warm < (phone ? 16 : 45)) return;
      emaDt += (dt - emaDt) * 0.1;
      const sec = dt / 1000;
      if (emaDt > 24 && q < Q_MAX) {
        slowFor += sec;
        fastFor = 0;
        if (slowFor > (phone ? .35 : .7)) {
          q += 1;
          if (time - upAt < 8) bestQ = q;
          scene.setQuality(q);
          slowFor = 0;
          emaDt = 20;
        }
      } else if (emaDt < 18.5 && q > bestQ) {
        fastFor += sec;
        slowFor = 0;
        if (fastFor > 5) {
          q -= 1;
          upAt = time;
          scene.setQuality(q);
          fastFor = 0;
          emaDt = 17;
        }
      } else {
        slowFor = 0;
        fastFor = 0;
      }
    };

    let lastDraw = -Infinity;
    const tick = (time: number, dt: number) => {
      // Native touch momentum and Lenis already ease the scroll position.
      // Keep fast reversals and both sticky boundaries in sync with the page.
      const cur = target;
      const moved = cur !== shown;
      if (!visible && !moved) return;
      if (moved) {
        shown = cur;
        state.t = cur * TOTAL;
        if (master) master.progress(cur);
      }
      // Leave time for CSS hover animations on slow devices. Never skip scroll frames.
      const idleFps = phone && q >= 2 ? 16 : q >= 2 ? 24 : lite || q > 0 ? 30 : 60;
      const bouncing = (!phone || !moved) && isJellyActive(root);
      const budget = bouncing && lite ? 15 : idleFps;
      const idleSkip = !moved && ((bouncing && q >= 2) || time - lastDraw < 1 / budget - .001);
      // Without ambient motion (reduced motion) the picture only changes when the clock moves.
      // Always draw one last frame after the clock settles, even if the section just left the screen,
      // so the canvas can never keep a stale picture behind the cover.
      if (!idleSkip && ((full && visible) || moved)) {
        if (full) govern(time, dt);
        scene.render(time);
        lastDraw = time;
      }
    };
    gsap.ticker.add(tick);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[entries.length - 1].isIntersecting;
      },
      { rootMargin: lite ? "0px" : "120px 0px" }
    );
    io.observe(root);

    let raf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        scene.resize();
        scene.render(gsap.ticker.time);
      });
    });
    ro.observe(canvas);

    const sky = root.querySelector<HTMLElement>("." + cover.sky);
    const onPointer = (e: PointerEvent) => {
      const x = e.clientX / window.innerWidth - .5;
      const y = e.clientY / window.innerHeight - .5;
      scene.pointer(x * 2, y * 2);
      if (sky && window.scrollY < window.innerHeight) {
        sky.style.translate = x * -12 + "px " + y * -8 + "px";
      }
    };
    if (!lite && full) window.addEventListener("pointermove", onPointer, { passive: true });

    const stopBackgroundTap = full ? onBackgroundTap(root, event => {
      if (state.t >= STORY_START && state.t < CH[6]) {
        scene.lean(gsap.ticker.time, event.clientX / window.innerWidth * 2 - 1);
      }
    }) : undefined;

    const cue = root.querySelector<HTMLButtonElement>(".exodus-scroll-hint");
    const beginStory = () => {
      const distance = root.offsetHeight - canvas.clientHeight;
      const top = root.getBoundingClientRect().top + window.scrollY + distance * (STORY_START + .48) / TOTAL;
      if (lenis) lenis.scrollTo(top, { duration: 1.35 });
      else window.scrollTo({ top, behavior: full ? "smooth" : "instant" });
    };
    cue?.addEventListener("click", beginStory);

    const ctx = gsap.context(() => {
      // Start only when the pinned story releases and About enters the viewport.
      if (full) {
        gsap.to(".exodus-scene", {
          opacity: 0,
          ease: "power1.inOut",
          scrollTrigger: {
            trigger: root,
            start: "bottom bottom",
            end: "bottom 22%",
            scrub: true,
          },
        });
      }

      const copies = gsap.utils.toArray<HTMLElement>(".exodus-copy", root);
      const coverContent = root.querySelector<HTMLElement>(".exodus-cover-content");
      const hint = root.querySelector<HTMLElement>(".exodus-scroll-hint");
      const cueDot = root.querySelector<HTMLElement>(".exodus-cue-dot");
      const flash = root.querySelector<HTMLElement>(".exodus-flash");
      const nebA = root.querySelector<HTMLElement>(".exodus-neb-a");
      const nebB = root.querySelector<HTMLElement>(".exodus-neb-b");
      const prog = root.querySelector<HTMLElement>(".exodus-progress");
      const progFill = root.querySelector<HTMLElement>(".exodus-progress-fill");

      // Bound the distance queued ahead of the camera, not each wheel event.
      // With exponential easing, speed <= queued distance * 60 * lerp.
      let chapterPixels = 0;
      let heroBottom = 0;
      if (full) {
        const wheelLerp = .095;
        const touchLerp = .14;
        let controlledSwipe = false;
        let pageSwipe = false;
        let viewport = 0;
        let swipeOrigin = 0;
        let afterAbout = false;
        let lastMove = 0;
        let velocity = 0;
        lenis = new Lenis({
          lerp: wheelLerp,
          smoothWheel: true,
          virtualScroll(data) {
            const { event, deltaX, deltaY } = data;
            if (!lenis || !chapterPixels || event.ctrlKey || event.defaultPrevented) return true;
            const y = lenis.animatedScroll;
            const touch = "touches" in event;
            if (touch) {
              // Use a short glide below About, independent of the story speed limit.
              if (event.type === "touchstart") {
                swipeOrigin = y;
                afterAbout = phone && y >= heroBottom - 80;
                lastMove = event.timeStamp;
                velocity = 0;
                viewport = window.innerHeight;
                pageSwipe = lite && y >= heroBottom - canvas.clientHeight - 1;
                controlledSwipe = event.touches.length === 1 &&
                  (lite || y < heroBottom) &&
                  event.target instanceof Element &&
                  !event.target.closest("nav, dialog, [role=dialog], textarea, select, [data-lenis-prevent], [data-lenis-prevent-touch], [data-lenis-prevent-vertical]");
                return true;
              }
              if (!controlledSwipe) return true;
              if (event.type === "touchend") {
                controlledSwipe = false;
                if (afterAbout && velocity && event.timeStamp - lastMove < 80) {
                  const coast = clamp(velocity * 130, -viewport * .32, viewport * .32);
                  const reach = viewport * .94;
                  const end = clamp(lenis.targetScroll + coast, swipeOrigin - reach, swipeOrigin + reach);
                  lenis.scrollTo(end, { lerp: .12, programmatic: false });
                }
                return false;
              }
              if (event.touches.length !== 1 || !event.cancelable || Math.abs(deltaX) > Math.abs(deltaY)) return true;
            } else if (y >= heroBottom && y + deltaY >= heroBottom) {
              return true;
            }
            if (!deltaY) return true;

            const inPage = touch && pageSwipe;
            if (touch && afterAbout) {
              const elapsed = Math.max(8, event.timeStamp - lastMove);
              velocity = deltaY / elapsed;
              lastMove = event.timeStamp;
            }
            const lerp = inPage ? .22 : touch ? touchLerp : wheelLerp;
            // Allow faster touch movement without amplifying small drags.
            const chaptersPerSecond = touch && phone ? 3.6 : touch && lite ? 3 : 2.4;
            const lead = inPage ? viewport * (phone ? .47 : .36) : chaptersPerSecond * chapterPixels / (60 * lerp);
            // Discard pending momentum immediately when the user reverses.
            const pending = lenis.targetScroll - y;
            const base = pending * deltaY < 0 ? y : lenis.targetScroll;
            const step = phone && touch && !afterAbout ? deltaY * 1.16 : deltaY;
            const destination = clamp(base + step, y - lead, y + lead);
            if (touch) {
              event.preventDefault();
              // Limit long swipes as well as speed, without snapping to a scene.
              const reach = pageSwipe ? viewport * (phone ? .94 : .78) : chapterPixels - 1;
              const backLimit = pageSwipe
                ? Math.max(swipeOrigin - reach, heroBottom - canvas.clientHeight - chapterPixels + 1)
                : swipeOrigin - reach;
              const top = lite
                ? clamp(destination, backLimit, swipeOrigin + reach)
                : destination;
              lenis.scrollTo(top, { lerp, programmatic: false });
              return false;
            }
            data.deltaY = destination - lenis.targetScroll;
            if (!data.deltaY && event.cancelable) event.preventDefault();
            return true;
          },
        });
        lenis.on("scroll", ScrollTrigger.update);
        lenisTicker = (time: number) => lenis?.raf(time * 1000);
        gsap.ticker.add(lenisTicker);
        gsap.ticker.lagSmoothing(0);
      }

      const copyParts = copies.map((copy) => ({
        words: Array.from(copy.querySelectorAll<HTMLElement>(".tx-word")),
        body: copy.querySelector<HTMLElement>(".tx-body"),
        rule: copy.querySelector<HTMLElement>(".tx-rule"),
        glow: copy.querySelector<HTMLElement>(".tx-glow"),
      }));

      gsap.set(copies, { autoAlpha: 0 });
      if (flash) gsap.set(flash, { autoAlpha: 0 });
      if (nebB) gsap.set(nebB, { autoAlpha: 0 });
      if (prog) gsap.set(prog, { autoAlpha: 0 });
      copyParts.forEach(({ words, body, rule, glow }) => {
        if (glow) gsap.set(glow, { autoAlpha: 0 });
        if (body) gsap.set(body, { autoAlpha: 0 });
        if (rule) gsap.set(rule, { scaleX: 0, transformOrigin: "var(--rule-origin, left center)" });
        // force3D keeps these on their own GPU layer for the whole scrub, so the text is never
        // re-rasterised (shadows included) while it moves, and never flips between 2D and 3D mid scroll.
        gsap.set(words, { yPercent: full ? 115 : 0, force3D: true });
      });

      if (full && cueDot) {
        gsap.fromTo(cueDot, { y: -12 }, { y: 48, duration: 1.6, ease: "power1.inOut", repeat: -1 });
      }

      const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
      master = tl;

      const syncStory = (self: ScrollTrigger) => {
        chapterPixels = (self.end - self.start) * CHAPTER / TOTAL;
        heroBottom = self.end + canvas.clientHeight;
        target = self.progress;
      };
      const trig = ScrollTrigger.create({
        id: "TECHXETRA-EXODUS",
        trigger: root,
        start: "top top",
        end: () => "+=" + (root.offsetHeight - canvas.clientHeight),
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          target = self.progress;
        },
        onRefresh: syncStory,
      });
      syncStory(trig);

      /* ---- Cover: we fly through it and leave the known behind ---- */
      if (hint) tl.to(hint, { autoAlpha: 0, duration: 0.1 }, 0);
      if (coverContent) {
        tl.to(
          coverContent,
          { autoAlpha: 0, ...(full ? { scale: 1.14, force3D: true } : {}), duration: COVER_OUT, ease: "power1.in" },
          INTRO_HOLD
        );
      }

      if (prog && progFill) {
        tl.to(prog, { autoAlpha: 1, duration: 0.2 }, STORY_START);
        tl.fromTo(progFill, { scaleY: 0 }, { scaleY: 1, duration: TOTAL - STORY_START, ease: "none" }, STORY_START);
      }

      // Nebulae drift behind the scene; the warm one arrives with the North Star.
      if (nebA && !phone) tl.fromTo(nebA, { opacity: .68 }, { opacity: 1, duration: COVER_OUT }, INTRO_HOLD);
      if (nebA) tl.to(nebA, { xPercent: -10, yPercent: -7, scale: 1.25, force3D: !lite, duration: TOTAL }, 0);
      if (nebB) {
        tl.fromTo(nebB, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.4, ease: "power1.inOut" }, chapterAt(4));
        tl.fromTo(
          nebB,
          { xPercent: 8, yPercent: 6 },
          { xPercent: -6, yPercent: -4, force3D: !lite, duration: TOTAL - chapterAt(4) },
          chapterAt(4)
        );
      }

      /* ---- Chapters ---- */
      stories.forEach((story, i) => {
        const at = chapterAt(i);
        const prev = stories[i - 1];
        const parts = copyParts[i];

        if (prev) {
          tl.to(copies[i - 1], { autoAlpha: 0, duration: 0.12 }, at);
          // Ease through the chapter boundary with a short, subtle flash.
          if (prev.page !== story.page) {
            tl.to(state, { burst: 1, duration: 0.16, ease: "power2.out" }, at - 0.08);
            tl.to(state, { burst: 0, duration: 0.42, ease: "power2.inOut" }, at + 0.08);
            if (flash) {
              tl.to(flash, { autoAlpha: 0.08, duration: 0.14 }, at - 0.04);
              tl.to(flash, { autoAlpha: 0, duration: 0.34 }, at + 0.1);
            }
          }
        }

        const enterAt = at + 0.08;
        tl.fromTo(copies[i], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.04 }, enterAt);

        if (parts.words.length && full) {
          tl.fromTo(
            parts.words,
            { yPercent: 115 },
            {
              yPercent: 0,
              duration: 0.24,
              stagger: 0.023,
              ease: "power3.out",
              force3D: true,
            },
            enterAt
          );
        }

        if (parts.rule) {
          tl.fromTo(parts.rule, { scaleX: 0 }, { scaleX: 1, duration: 0.26, ease: "power2.out" }, enterAt + 0.08);
        }

        // The title ignites: a soft coloured glow rises behind the words once they land.
        if (parts.glow) {
          tl.fromTo(
            parts.glow,
            { autoAlpha: 0 },
            { autoAlpha: full ? 0.32 : 0.22, duration: 0.3, ease: "power2.out" },
            enterAt + 0.2
          );
        }

        if (parts.body) {
          tl.fromTo(
            parts.body,
            { autoAlpha: 0, ...(full ? { y: 14 } : {}) },
            { autoAlpha: 1, y: 0, duration: 0.24, ease: "power2.out", force3D: full },
            enterAt + 0.14
          );
        }
      });

      tl.to({}, { duration: 0.0001 }, TOTAL - 0.0001);

      requestAnimationFrame(() => ScrollTrigger.refresh());
    }, root);

    return () => {
      ctx.revert();
      cue?.removeEventListener("click", beginStory);
      master = null;
      io.disconnect();
      gsap.ticker.remove(tick);
      ro.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      stopBackgroundTap?.();
      if (lenisTicker) {
        gsap.ticker.remove(lenisTicker);
        gsap.ticker.lagSmoothing(500, 33);
      }
      if (lenis) {
        lenis.off("scroll", ScrollTrigger.update);
        lenis.destroy();
      }
    };
  }, [assetsReady, isLite, phone]);

  const lite = isLite === true;

  return (
    <>
      {!loaderGone && (
        <div
          aria-live="polite"
          aria-label={assetsReady ? "TechXetra ready" : "Loading TechXetra"}
          className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#050505] transition-opacity duration-500 ${
            assetsReady ? "pointer-events-none opacity-0" : "pointer-events-auto opacity-100"
          }`}
        >
          <div className="mb-8 h-px w-28 overflow-hidden bg-white/15">
            <div ref={loaderBarRef} className="h-full w-1/2 bg-[#e8d6a5]" />
          </div>
          <p className={`${FONT.display} text-xl tracking-[0.24em] text-[#f3ead4] sm:text-2xl`}>TECHXETRA</p>
          <p className={`${FONT.accent} mt-3 text-[9px] uppercase tracking-[0.22em] text-white/50`}>
            {assetsReady ? "The journey begins" : "Preparing the journey"}
          </p>
        </div>
      )}

      <section
        ref={rootRef}
        data-phone={phone || undefined}
        id="hero"
        style={colorVariables}
        className={`relative bg-[#030610] ${lite ? "h-[450svh]" : "h-[635svh]"} text-[#e6ecff]`}
      >
        <div className="exodus-scene sticky top-0 h-[100svh] overflow-hidden bg-[#030610]">
          {/* Deep-space colour: slow nebulae behind the scene (blue, violet, teal; amber arrives with the North Star). */}
          <div
            aria-hidden="true"
            className="exodus-neb-a pointer-events-none absolute -inset-[20%] z-[1]"
            style={{
              background:
                "radial-gradient(38% 34% at 28% 38%, rgba(40,80,210,0.30), transparent 70%), radial-gradient(34% 30% at 74% 66%, rgba(20,130,170,0.18), transparent 70%), radial-gradient(30% 26% at 82% 22%, rgba(130,70,220,0.22), transparent 70%), radial-gradient(26% 22% at 18% 84%, rgba(30,160,190,0.14), transparent 70%)",
              willChange: lite ? undefined : "transform",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-[45%] bg-[radial-gradient(ellipse_70%_90%_at_50%_100%,rgba(50,130,220,0.14),transparent_70%)]"
          />
          <div
            aria-hidden="true"
            className="exodus-neb-b pointer-events-none absolute -inset-[20%] z-[1]"
            style={{
              background:
                "radial-gradient(36% 30% at 24% 28%, rgba(60,170,230,0.20), transparent 70%), radial-gradient(30% 28% at 70% 70%, rgba(100,90,230,0.16), transparent 70%), radial-gradient(26% 22% at 84% 20%, rgba(255,190,110,0.12), transparent 70%)",
              willChange: lite ? undefined : "transform",
            }}
          />

          {/* The journey: the known world, the open sky, the route and the North Star. */}
          <canvas aria-hidden="true" className="exodus-canvas absolute inset-0 z-10 h-full w-full" />

          <div
            aria-hidden="true"
            className="exodus-flash pointer-events-none absolute inset-0 z-[14] bg-[radial-gradient(circle_at_50%_50%,rgba(207,217,255,0.5)_0%,transparent_62%)]"
            style={{ willChange: "opacity" }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[15] bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(2,3,10,0.7)_100%)]"
          />
          <div
            aria-hidden="true"
            className="exodus-progress pointer-events-none absolute right-3 top-1/2 z-[25] h-24 w-px -translate-y-1/2 bg-white/15 sm:right-6 sm:h-32"
          >
            <span className="exodus-progress-fill absolute inset-0 origin-top bg-[#9ad7ff]" />
          </div>

          <div className="exodus-cover absolute inset-0 z-20">
            <div className={`exodus-cover-content ${cover.cover}`}>
              <div aria-hidden="true" className={cover.horizon} />
              <div aria-hidden="true" className={cover.sky}>
                {[
                  [[4,58],[52,82],[97,49],[151,84],[188,144],[239,133],[256,96]],
                  [[16,70],[57,38],[118,51],[154,99],[214,84],[256,124],[196,148],[154,99]],
                ].map((points, index) => (
                  <svg key={index} viewBox="0 0 280 170">
                    <polyline points={points.join(" ")} pathLength="1" />
                    {points.map(([x,y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.6 : 3} />)}
                  </svg>
                ))}
              </div>
              <div className={cover.meta}>
                <span>{heroData.uni}</span>
                <span>{heroData.year}</span>
              </div>
              <div className={cover.center}>
                <div className={cover.title} role="heading" aria-level={1} aria-label="TechXetra">
                  <HeroTitle />
                </div>
                <p className={cover.edition}>{COPY.cover}</p>
                <p className={cover.tagline}>{COPY.tagline}</p>
                <div>
                  <ExploreButton href="/excited">Count Me In</ExploreButton>
                </div>
              </div>
              <button type="button" className={`exodus-scroll-hint ${cover.cue}`}>
                <span className="relative block h-10 w-px overflow-hidden bg-white/25">
                  <span className="exodus-cue-dot absolute left-0 top-0 block h-3 w-px bg-[#f2d58a]" />
                </span>
                Begin the story
              </button>
            </div>
          </div>

          {/* Story copy. */}
          <div className="pointer-events-none absolute inset-0 z-30">
            {stories.map((story) => {
              const isFinal = story.position === "center";
              const align =
                story.position === "right" ? "ml-auto" : story.position === "center" ? "mx-auto" : "";
              const ruleOrigin =
                story.position === "right" ? "right center" : story.position === "center" ? "center" : "left center";
              return (
                <article
                  key={story.title}
                  className={`exodus-copy absolute inset-0 flex px-6 pb-[16svh] sm:px-12 md:px-20 lg:px-28 ${positionClasses[story.position]}`}
                >
                  <div className={isFinal ? "relative isolate w-full max-w-3xl" : "relative isolate w-full md:max-w-[50vw] max-md:self-start max-md:mt-[max(80px,15svh)]"}>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-x-6 -inset-y-10 -z-10 sm:-inset-x-14 sm:-inset-y-14"
                      style={{
                        background: "radial-gradient(ellipse closest-side, #030610cd 0%, #03061091 55%, transparent 100%)",
                      }}
                    />
                    {!isFinal && (
                      <span
                        aria-hidden="true"
                        className={`tx-rule mb-5 block h-px w-14 bg-white/55 sm:mb-6 sm:w-20 ${align}`}
                        style={
                          {
                            "--rule-origin": ruleOrigin,
                            backgroundColor: ACCENT[story.page],
                            boxShadow: `0 0 10px ${ACCENT[story.page]}`,
                          } as CSSProperties
                        }
                      />
                    )}
                    <h2
                      className={`relative ${
                        isFinal
                          ? `${FONT.accent} text-[clamp(2.75rem,12vw,9rem)] leading-none tracking-[0.1em]`
                          : `${FONT.display} text-[clamp(1.8rem,5.35vw,5.2rem)] max-md:text-[clamp(1.55rem,8vw,2.8rem)] font-light leading-[1.04] tracking-[-0.03em]`
                      } text-white [text-shadow:0_2px_4px_#020512,0_4px_18px_#020512ba]`}
                    >
                      <span
                        aria-hidden="true"
                        className="tx-glow pointer-events-none absolute inset-0 -z-10 select-none blur-[14px] [text-shadow:none] sm:blur-[20px]"
                        style={{ color: ACCENT[story.page] }}
                      >
                        {story.title}
                      </span>
                      {story.title.split(" ").map((word, i, arr) => (
                        <Jelly
                          key={`${word}-${i}`}
                          className={`-mb-[0.14em] inline-block overflow-hidden pb-[0.14em] align-bottom ${
                            i < arr.length - 1 ? "mr-[0.24em]" : ""
                          }`}
                        >
                          <span className="tx-word inline-block">{word}</span>
                        </Jelly>
                      ))}
                    </h2>

                    <p
                      className={`tx-body ${FONT.body} mt-4 max-w-[44ch] text-pretty text-base leading-relaxed text-white [text-shadow:0_1px_4px_#020413,0_2px_12px_#020413] sm:mt-6 md:text-[clamp(1.075rem,1.45vw,1.375rem)] ${align}`}
                    >
                      {story.body}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-40 h-[24svh] bg-linear-to-b from-transparent to-[#030610]" />
      </section>
    </>
  );
}
