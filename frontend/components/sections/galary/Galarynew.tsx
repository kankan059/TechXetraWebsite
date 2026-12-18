"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";



interface Media {
  id: string;
  activityId?: string; // Shared by photos belonging to the same activity
  src: string; // image url, also used as poster when a video is set
  video?: string; // optional video url
  width: number;
  height: number;
  title: string; // performer name or event name
  year?: number;
  thumbnailSrc?: string;
}

const PERFORMERS: Media[] = [
  { id: "p1", src: "https://image.cdn2.seaart.me/2025-09-08/d2vf3jte878c73ct1460-1/f7b3f249b5b6a046a1cd5bb1733609c6_high.webp", width: 900, height: 1200, title: "Aarav Sharma", year: 2025 },
  { id: "p2", src: "https://picsum.photos/seed/artist-2/900/1200", width: 900, height: 1200, title: "Meera Iyer", year: 2025 },
  { id: "p3", src: "https://picsum.photos/seed/artist-3/1600/1000", width: 1600, height: 1000, title: "Nova Collective", year: 2024 },
  { id: "p4", src: "https://picsum.photos/seed/artist-4/900/1200", width: 900, height: 1200, title: "Kabir Mehta", year: 2024 },
  { id: "p5", src: "https://picsum.photos/seed/artist-5/900/1200", width: 900, height: 1200, title: "Sana Qureshi", year: 2024 },
  {
    id: "p6",
    src: "https://picsum.photos/seed/artist-6/1600/900",
    video: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    width: 1600,
    height: 900,
    title: "Rhythm House",
    year: 2023,
  },
  { id: "p7", src: "https://picsum.photos/seed/artist-7/900/1200", width: 900, height: 1200, title: "Rohan Das", year: 2023 },
  { id: "p8", src: "https://picsum.photos/seed/artist-8/900/1200", width: 900, height: 1200, title: "Ishita Kapoor", year: 2023 },
  { id: "p9", src: "https://picsum.photos/seed/artist-9/900/1200", width: 900, height: 1200, title: "Dr. Neha Verma", year: 2022 },
  { id: "p10", src: "https://picsum.photos/seed/artist-10/1400/1050", width: 1400, height: 1050, title: "The Late Shift", year: 2022 },
  { id: "p11", src: "https://picsum.photos/seed/artist-11/900/1200", width: 900, height: 1200, title: "Vikram Nair", year: 2022 },
  { id: "p12", src: "https://picsum.photos/seed/artist-12/900/1200", width: 900, height: 1200, title: "Tara Bose", year: 2022 },
];

function socialPlayer(source: string) {
  if (!source.startsWith("https://") || !URL.canParse(source)) return;
  const url = new URL(source);
  const host = url.hostname.replace(/^(www|m)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  if (host === "youtube.com" || host === "youtu.be") {
    const id = host === "youtu.be" ? parts[0] : url.searchParams.get("v") ??
      (["shorts", "embed", "live"].includes(parts[0]) ? parts[1] : "");
    if (id && /^[\w-]{11}$/.test(id)) {
      return { name: "YouTube", embed: `https://www.youtube.com/embed/${id}`, image: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
    }
  }
  if (host === "instagram.com" && ["p", "reel", "reels", "tv"].includes(parts[0]) && /^[\w-]+$/.test(parts[1] ?? "")) {
    return { name: "Instagram", embed: `https://www.instagram.com/${parts[0] === "reels" ? "reel" : parts[0]}/${parts[1]}/embed/` };
  }
  if (host === "facebook.com" || host === "fb.watch") {
    return { name: "Facebook", embed: `https://www.facebook.com/plugins/video.php?show_text=false&href=${encodeURIComponent(url.href)}` };
  }
}

function videoSource(item: Media) {
  if (item.video || socialPlayer(item.src)) return item.video || item.src;
  return (/\.(mp4|webm|m4v|ogg|ogv)(?:[?#]|$)/i.test(item.src) ? item.src : undefined);
}

// For a video card, use the direct clip URL as src; for a custom poster, use src plus video.
const PHOTOS: Media[] = [
  { id: "e1", src: "https://i.postimg.cc/JzScn7QD/Screenshot-2027-12-14-001009.png",video: "https://www.facebook.com/share/v/1CgtKsy47E/https://www.facebook.com/share/v/1CgtKsy47E/", width: 560, height: 314, title: "Garba Night", year: 2027 },
  { id: "e2", src: "https://picsum.photos/seed/photo-2/900/1200", width: 900, height: 1200, title: "Robotics finals", year: 2025 },
  { id: "e3", src: "https://picsum.photos/seed/photo-3/1400/1050", width: 1400, height: 1050, title: "Prize distribution", year: 2024 },
  { id: "e4", src: "https://picsum.photos/seed/photo-4/900/1200", width: 900, height: 1200, title: "Workshop session", year: 2024 },
  { id: "e5", src: "https://picsum.photos/seed/photo-5/1600/900", width: 1600, height: 900, title: "Night sky session", year: 2024 },
  { id: "e6", src: "https://picsum.photos/seed/photo-6/900/1200", width: 900, height: 1200, title: "Backstage", year: 2023 },
  { id: "e7", src: "https://picsum.photos/seed/photo-7/1400/1050", width: 1400, height: 1050, title: "Panel discussion", year: 2023 },
  { id: "e8", src: "https://picsum.photos/seed/photo-8/900/1200", width: 900, height: 1200, title: "Volunteers at the gate", year: 2023 },
  { id: "e9", src: "https://picsum.photos/seed/photo-9/1600/1000", width: 1600, height: 1000, title: "The audience", year: 2022 },
  { id: "e10", src: "https://picsum.photos/seed/photo-10/900/1200", width: 900, height: 1200, title: "Organising team", year: 2022 },
  { id: "e11", src: "https://picsum.photos/seed/photo-11/1400/1050", width: 1400, height: 1050, title: "Telescope corner", year: 2022 },
  { id: "e12", src: "https://picsum.photos/seed/photo-12/900/1200", width: 900, height: 1200, title: "Closing evening", year: 2022 },
  {id: "e13",
    src: "https://picsum.photos/seed/artist-6/1600/900",
    video: "https://youtu.be/rNJIrHh1ABs?si=gLIY0VNVUlDfzj1M",
    width: 1600,
    height: 900,
    title: "Rhythm House",
    year: 2023,}
];

function latestAlbums(photos: Media[]) {
  const albums = new Map<string, Media[]>();
  for (const photo of [...photos].sort((a, b) => (b.year ?? 0) - (a.year ?? 0))) {
    const id = photo.activityId ?? photo.id;
    const album = albums.get(id);
    if (album) album.push(photo);
    else albums.set(id, [photo]);
  }
  return Array.from(albums.values());
}

const recentActivities = latestAlbums(PHOTOS);

/* How each print hangs: tilt, bend, stagger, tape angle, entry offset, parallax depth. */
const POSES = [
  { rz: "-3.5deg", by: "7deg", mt: "0px", tr: "-4deg", fx: "-110px", fr: "-12deg", p: "26px" },
  { rz: "2deg", by: "0deg", mt: "46px", tr: "3deg", fx: "0px", fr: "5deg", p: "54px" },
  { rz: "-1.8deg", by: "-7deg", mt: "14px", tr: "-2deg", fx: "110px", fr: "12deg", p: "18px" },
];
const recentCovers = recentActivities.map(([cover]) => cover);

const WORLDS = [
  {
    background: "#12062b",
    image: "radial-gradient(ellipse at 74% 46%, rgba(139,92,246,0.36) 0%, transparent 70%)",
  },
  {
    background: "#05081a",
    image:
      "radial-gradient(ellipse 60% 55% at 16% 40%, rgba(45,105,228,0.24), transparent 70%)," +
      "radial-gradient(ellipse 55% 50% at 86% 28%, rgba(112,83,216,0.22), transparent 70%)," +
      "radial-gradient(ellipse 60% 45% at 52% 98%, rgba(32,53,138,0.16), transparent 72%)",
  },
];

type SectionStyles = React.CSSProperties & {
  "--accent": string;
  "--soft": string;
  "--g1": string;
  "--g2": string;
};

const SECTION_VARS: SectionStyles[] = [
  {
    "--accent": "#B79CFF",
    "--soft": "rgba(139,92,246,0.38)",
    "--g1": "#EFE6FF",
    "--g2": "#A78BFA",
  },
  {
    "--accent": "#88DFFF",
    "--soft": "rgba(110,170,255,0.24)",
    "--g1": "#D2F6FF",
    "--g2": "#AC9CFF",
  },
];

/*  Constellation helpers                                                      */


function seeded(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeFigure(index: number) {
  const rnd = seeded((index + 1) * 7919);
  const count = 7;
  const pts = Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + rnd() * 0.6 + index * 0.7;
    const radius = 150 + rnd() * 48;
    return {
      x: Number((200 + Math.cos(angle) * radius).toFixed(1)),
      y: Number((200 + Math.sin(angle) * radius).toFixed(1)),
      r: Number((1.8 + rnd() * 2.2).toFixed(1)),
    };
  });
  const segments: string[] = [];
  for (let i = 0; i < count - 1; i += 1) {
    segments.push(`M${pts[i].x} ${pts[i].y} L${pts[i + 1].x} ${pts[i + 1].y}`);
  }
  segments.push(`M${pts[1].x} ${pts[1].y} L${pts[4].x} ${pts[4].y}`);
  return { pts, segments };
}

/* A star figure that draws itself once its parent gets the `in` class */
const Figure: React.FC<{ seed: number; color: string; className?: string }> = ({ seed, color, className = "" }) => {
  const fig = useMemo(() => makeFigure(seed), [seed]);
  return (
    <svg aria-hidden="true" viewBox="0 0 400 400" fill="none" className={`gn-fig ${className}`}>
      {fig.segments.map((d, i) => (
        <path
          key={`s${i}`}
          d={d}
          pathLength={1}
          stroke={color}
          strokeOpacity="0.55"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
          style={{ ["--i" as string]: i } as React.CSSProperties}
        />
      ))}
      {fig.pts.map((p, i) => (
        <circle
          key={`c${i}`}
          cx={p.x}
          cy={p.y}
          r={p.r}
          fill="#F4EFFF"
          style={{ ["--i" as string]: i } as React.CSSProperties}
        />
      ))}
    </svg>
  );
};


/*  Constellation field (canvas, depth parallax, pointer links)                */


type FieldNode = { x: number; y: number; py: number; vx: number; vy: number; z: number; r: number };

const ConstellationField: React.FC = () => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    let onScreen = true;
    let nodes: FieldNode[] = [];
    const pointer = { x: -9999, y: -9999 };

    const setup = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(rect.width, 1);
      h = Math.max(rect.height, 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cap = w < 700 ? 38 : 72;
      const count = Math.round(Math.min(cap, Math.max(24, (w * h) / 20000)));
      nodes = Array.from({ length: count }, () => {
        const y = Math.random() * h;
        return {
          x: Math.random() * w,
          y,
          py: y,
          vx: (Math.random() - 0.5) * 0.12,
          vy: (Math.random() - 0.5) * 0.12,
          z: 0.35 + Math.random() * 0.65,
          r: 0.6 + Math.random() * 1.4,
        };
      });
    };

    const draw = (dt: number, time: number) => {
      ctx.clearRect(0, 0, w, h);
      const scrollY = window.scrollY;
      const link = Math.min(Math.max(Math.min(w, h) * 0.2, 90), 165);
      const link2 = link * link;

      for (const n of nodes) {
        n.x += n.vx * dt * n.z;
        n.y += n.vy * dt * n.z;
        if (n.x < -10) n.x = w + 10;
        else if (n.x > w + 10) n.x = -10;
        if (n.y < 0) n.y += h;
        else if (n.y > h) n.y -= h;
        n.py = (((n.y - scrollY * 0.14 * n.z) % h) + h) % h;
      }

      ctx.lineWidth = 0.7;
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.py - b.py;
          const d2 = dx * dx + dy * dy;
          if (d2 >= link2) continue;
          const alpha = (1 - d2 / link2) * 0.34 * Math.min(a.z, b.z) * 1.4;
          ctx.strokeStyle = `rgba(190,170,255,${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.py);
          ctx.lineTo(b.x, b.py);
          ctx.stroke();
        }
      }

      if (pointer.x > -999) {
        const reach = link * 1.4;
        const reach2 = reach * reach;
        for (const n of nodes) {
          const dx = n.x - pointer.x;
          const dy = n.py - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 >= reach2) continue;
          const alpha = (1 - d2 / reach2) * 0.5;
          ctx.strokeStyle = `rgba(230,214,255,${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(n.x, n.py);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
      }

      for (const n of nodes) {
        const twinkle = 0.65 + 0.35 * Math.sin(time * 0.0011 + n.x);
        const alpha = (0.3 + 0.55 * n.z) * twinkle;
        ctx.fillStyle = `rgba(240,234,255,${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.py, n.r * n.z + 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (ts: number) => {
      const dt = Math.min((ts - last) / 16.67, 3);
      last = ts;
      draw(dt, ts);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (reduce || raf || !onScreen || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };
    const onLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    let resizeFrame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        setup();
        if (reduce) draw(0, 0);
      });
    });

    const host = canvas.closest("section");
    const io = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        if (onScreen) start();
        else stop();
      },
      { rootMargin: "80px 0px" }
    );
    if (host) io.observe(host);

    setup();
    if (reduce) draw(0, 0);
    else start();

    observer.observe(canvas);
    document.addEventListener("visibilitychange", onVisibility);
    if (finePointer && !reduce) {
      window.addEventListener("pointermove", onPointer, { passive: true });
      document.addEventListener("pointerleave", onLeave);
    }

    return () => {
      stop();
      io.disconnect();
      cancelAnimationFrame(resizeFrame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} className="gn-canvas" />;
};


/*  Styles                                                                     */


const CSS = `
.gn{--ink:#f5f0de;--mute:#a49fc0;--ease:cubic-bezier(.2,.7,.2,1);--soft-e:cubic-bezier(.16,1,.3,1);
  position:relative;isolation:isolate;min-height:100vh;min-height:100svh;overflow-x:clip;background:#000;color:var(--ink);
  font-family:"Inter","Segoe UI",system-ui,-apple-system,Roboto,sans-serif}
.gn *,.gn *::before,.gn *::after{box-sizing:border-box}
.gn button{font:inherit;color:inherit;-webkit-tap-highlight-color:transparent}

/* ---------- backdrop: black field, colour worlds, dark grade, constellation ---------- */
.gn-back{position:absolute;inset:0;z-index:0;pointer-events:none}
.gn-sticky{position:sticky;top:0;height:100vh;height:100svh;width:100%;overflow:hidden}
.gn-base{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 36%,#160a33 0%,#07041a 52%,#000 100%)}
.gn-world{position:absolute;inset:0;opacity:0;will-change:opacity}
.gn-grade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.58) 0%,rgba(0,0,0,.08) 36%,rgba(0,0,0,.14) 64%,rgba(0,0,0,.7) 100%)}
.gn-vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,transparent 52%,rgba(0,0,0,.6) 100%)}
.gn-canvas{position:absolute;inset:0;width:100%;height:100%}

.gn-body{position:relative;z-index:1}

/* ---------- hero ---------- */
.hero{position:relative;min-height:100vh;min-height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;
  overflow:hidden;padding:150px 20px 80px;text-align:center}
.hero-orbit{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none}
.gn-orbit{width:min(120vw,980px);height:min(120vw,980px);animation:gn-orbit 140s linear infinite}
.gn-orbit svg{display:block;width:100%;height:100%;opacity:.4}
.hero-in{position:relative;display:flex;flex-direction:column;align-items:center;will-change:transform,opacity}
.hero-in>*{animation:gn-rise 1.2s var(--soft-e) both}
.hero-in>*:nth-child(2){animation-delay:.12s}.hero-in>*:nth-child(3){animation-delay:.24s}.hero-in>*:nth-child(4){animation-delay:.36s}
.eyebrow{margin:0 0 28px;font-size:10px;letter-spacing:.42em;color:rgba(185,169,240,.78)}
.hero-t{position:relative}
.hero-t .glow,.hero-t h1{font-size:clamp(3.6rem,17vw,14rem);font-weight:400;line-height:.8;letter-spacing:-.085em;margin:0;
  background:linear-gradient(180deg,#fff 0%,#d8d2ea 45%,#5f587a 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
.hero-t .glow{position:absolute;inset:0;opacity:.3;filter:blur(18px);pointer-events:none;user-select:none}
.tag{margin:38px 0 0;max-width:560px;font-size:10px;line-height:2;letter-spacing:.14em;color:rgba(185,169,240,.78)}
.cue{margin-top:56px;display:flex;flex-direction:column;align-items:center;gap:12px}
.cue span:first-child{font-size:9px;letter-spacing:.26em;color:rgba(255,255,255,.4)}
.cue-line{position:relative;display:block;width:1px;height:48px;overflow:hidden;background:rgba(255,255,255,.15)}
.cue-line i{position:absolute;left:0;right:0;top:0;height:20px;display:block;background:linear-gradient(180deg,transparent,#cdbbff,transparent);animation:gn-cue 2.4s cubic-bezier(.6,0,.4,1) infinite}
@media (min-width:600px){.eyebrow{font-size:11px}.tag{font-size:12px;margin-top:44px}}
@media (min-width:900px){.eyebrow{font-size:12px}.tag{font-size:14px}}

/* ---------- recent activities: pinned prints, tilted and bent, fanned in on scroll ---------- */
.gn-activities{position:relative;width:min(92%,1180px);margin:auto;padding-block:clamp(64px,9vw,120px);scroll-margin-top:80px}
.gn-activities h2{display:flex;align-items:center;gap:.4em;margin:0 0 clamp(34px,5vw,64px);
  font-size:clamp(2.8rem,6vw,5.8rem);line-height:1.1;font-weight:400}
.gn-activities h2::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,#cfbfd18c,transparent)}
.gn-act-thread{position:absolute;left:0;right:0;top:34%;width:100%;height:120px;pointer-events:none;opacity:0;transition:opacity 1.2s ease .4s}
.in .gn-act-thread{opacity:.7}
.gn-activity-grid[data-expanded="false"] > :nth-child(n+7){display:none}
.gn-more{position:relative;display:block;margin:1rem auto 0;padding:.7rem 1.6rem;border:1px solid #cdbbff88;border-radius:999px;background:#221832;color:#fff;cursor:pointer}
.gn-more:focus-visible{outline:2px solid #cdbbff;outline-offset:4px}
@media (min-width:761px){.gn-more-mobile{display:none}}
@media (max-width:760px){.gn-activity-grid[data-expanded="false"] > :nth-child(n+3){display:none}}
.gn-activity-grid{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(18px,3.4vw,46px);align-items:start;padding-bottom:30px}
.gn-act-par{perspective:1200px}
.gn .gn-activity{position:relative;display:flex;flex-direction:column;width:100%;min-width:0;margin-top:var(--mt,0);padding:10px 10px 0;border:0;
  text-align:left;color:#241c29;cursor:zoom-in;border-radius:3px 3px 8px 3px;
  background:linear-gradient(160deg,#f1eadb,#ddd3ba);
  box-shadow:inset 0 1px 0 #fff9,0 26px 38px -18px rgba(0,0,0,.85),0 3px 6px rgba(0,0,0,.3);
  transform-origin:50% 0;transform:rotate(var(--rz,0deg)) rotateY(var(--by,0deg));
  transition:transform .5s var(--soft-e),box-shadow .5s ease}
.gn-activity::after{content:"";position:absolute;right:0;bottom:0;width:38px;height:38px;border-radius:0 0 8px 0;pointer-events:none;
  background:linear-gradient(135deg,transparent 50%,rgba(0,0,0,.22) 50%,#c9bd9f 54%,#e9e1cb 100%);box-shadow:-3px -3px 6px -3px rgba(0,0,0,.25)}
.gn-tape{position:absolute;z-index:2;top:-13px;left:50%;width:86px;height:25px;transform:translateX(-50%) rotate(var(--tr,-3deg));
  background:linear-gradient(180deg,rgba(190,172,255,.78),rgba(150,130,235,.6));
  clip-path:polygon(0 0,100% 0,97% 25%,100% 50%,97% 75%,100% 100%,0 100%,3% 75%,0 50%,3% 25%)}
.gn-activity-print{display:block;position:relative;overflow:hidden;width:100%;aspect-ratio:4/4.5;background:#392e3b}
.gn-activity-print::after{content:"";position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(96deg,rgba(255,255,255,.24) 0%,transparent 24%,transparent 58%,rgba(0,0,0,.36) 100%)}
.gn-activity img{display:block;width:100%;height:100%;object-fit:cover}
.gn-album-size{position:absolute;z-index:1;right:8px;bottom:8px;padding:.25em .65em;border-radius:999px;font-size:.74rem;background:#120a22ee;color:#f1e9ff}
.gn-activity-caption{display:flex;flex-direction:column;gap:5px;padding:clamp(12px,1.6vw,20px) 6px clamp(16px,2vw,26px)}
.gn-activity time{color:#6a4f86;font-size:.76rem;letter-spacing:.14em}
.gn-activity strong{font-size:clamp(1.05rem,1.9vw,1.55rem);font-weight:400;line-height:1.18}
.gn-activity:focus-visible{outline:2px solid #cdbbff;outline-offset:4px}
@media (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference){
  .gn-activity:hover{transform:translateY(-10px) rotate(0deg) rotateY(0deg);box-shadow:inset 0 1px 0 #fff9,0 38px 50px -20px rgba(120,90,220,.55),0 3px 6px rgba(0,0,0,.3)}
}
@media (max-width:760px){
  .gn-activity-grid{grid-template-columns:minmax(0,1fr);gap:40px;max-width:430px;margin-inline:auto}
  .gn .gn-activity{margin-top:0}
  .gn-act-slot:nth-child(even){--fx:80px;--fr:9deg}
  .gn-act-slot:nth-child(odd){--fx:-80px;--fr:-9deg}
  .gn-act-thread{display:none}
}

/* scroll motion: native scroll timelines, no JS per frame */
@keyframes gn-fan{from{opacity:0;transform:translate3d(var(--fx,0),110px,0) rotate(var(--fr,0deg)) scale(.8)}}
@keyframes gn-par{from{transform:translate3d(0,var(--p,24px),0)}to{transform:translate3d(0,calc(var(--p,24px) * -1),0)}}
@keyframes gn-title{from{clip-path:inset(0 100% 0 0);opacity:.2;transform:translate3d(-30px,0,0)}to{clip-path:inset(0 0 0 0);opacity:1;transform:none}}
@keyframes gn-lay{from{opacity:.25;transform:perspective(1400px) rotateX(9deg) translate3d(0,50px,0) scale(.95)}}
@media (prefers-reduced-motion:no-preference){
  .artist-layout.in .artist-copy{animation:gn-letter-in .6s var(--soft-e) backwards}
  .artist-layout.in .artist-stage{animation:gn-tape-in .76s var(--soft-e) .06s backwards}
}
@supports (animation-timeline:view()){
  @media (prefers-reduced-motion:no-preference){
    .artist-layout{animation:gn-lay linear both;animation-timeline:view();animation-range:entry 0% entry 90%}
    .gn-activities h2{animation:gn-title linear both;animation-timeline:view();animation-range:entry 5% entry 75%}
    .gn-act-slot{animation:gn-fan linear both;animation-timeline:view();animation-range:entry 0% entry 85%}
    .gn-act-slot:nth-child(2){animation-range:entry 10% entry 95%}
    .gn-act-slot:nth-child(3){animation-range:entry 20% entry 100%}
    .gn-act-par{animation:gn-par linear both;animation-timeline:view();animation-range:cover 0% cover 100%}
    .gn-activity-print img{animation:gn-film-pan linear both;animation-timeline:view();animation-range:entry 0% exit 100%}
  }
}
@supports not (animation-timeline:view()){
  @media (prefers-reduced-motion:no-preference){
    .gn-activities.in .gn-act-slot{animation:gn-fan .8s var(--soft-e) backwards;animation-delay:calc(var(--n,0) * .12s)}
    .gn-activities.in h2{animation:gn-title .7s var(--soft-e) backwards}
  }
}
@keyframes gn-film-pan{from{transform:scale(1.1) translateY(-3%)}to{transform:scale(1.1) translateY(3%)}}
@keyframes gn-letter-in { from { opacity: 0; transform: translateY(18px) } }
@keyframes gn-tape-in { from { opacity: 0; transform: translate3d(22px,12px,0) rotate(3deg) } }
@keyframes gn-rule-in { from { transform: scaleX(0) } }
@keyframes gn-print-in { from { opacity: 0; transform: translateY(20px) rotate(-1.5deg) } }

/* ---------- section scaffold ---------- */
.sec{position:relative;padding:clamp(70px,10vw,130px) 0 clamp(30px,5vw,70px)}
.hd{position:relative;text-align:center;padding:0 20px}
.hd small{display:inline-flex;align-items:center;gap:12px;font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:var(--accent);margin-bottom:18px}
.hd small::before,.hd small::after{content:"";width:34px;height:1px;background:linear-gradient(90deg,transparent,var(--accent))}
.hd small::after{transform:scaleX(-1)}
.hd h3{position:relative;margin:0 auto;max-width:760px;font-size:clamp(28px,4.6vw,52px);font-weight:500;letter-spacing:-.02em;line-height:1.12;
  text-shadow:0 0 60px var(--soft)}
.hd h3 em{font-family:"Playfair Display",Georgia,"Times New Roman",serif;font-style:italic;font-weight:400;
  background:linear-gradient(90deg,var(--g1),var(--g2));-webkit-background-clip:text;background-clip:text;color:transparent}
.hd-fig{position:absolute;left:50%;top:50%;width:min(560px,92vw);height:min(560px,92vw);transform:translate(-50%,-50%);opacity:.55;pointer-events:none}

/* Scroll reveal */
.rv{opacity:0;transform:translate3d(0,44px,0);transition:opacity .9s var(--ease),transform 1s var(--ease)}
.rv.in{opacity:1;transform:none}

/* Constellation figure: draws itself when the parent is revealed */
.gn-fig{overflow:visible}
.gn-fig path{stroke-dasharray:1;stroke-dashoffset:1}
.gn-fig circle{opacity:0;transform-box:fill-box;transform-origin:center;transform:scale(0)}
.in .gn-fig path{animation:gn-draw 2.4s ease forwards;animation-delay:calc(var(--i)*.15s + .2s)}
.in .gn-fig circle{animation:gn-pop .6s var(--soft-e) forwards;animation-delay:calc(var(--i)*.1s + .2s)}

/* ---------- past performers: editorial lineup, chamfered portrait, a star figure per artist ---------- */
#gallery-artists{--gallery-nav:80px;padding:0;scroll-margin-top:var(--gallery-nav)}
.artist-viewport{display:grid;align-items:center;min-height:calc(100svh - var(--gallery-nav));padding-block:clamp(12px,2vh,24px)}
@media(max-width:639px){#gallery-artists{--gallery-nav:68px}}
.artist-layout{width:min(92%,1180px);margin:auto;position:relative;isolation:isolate;container-type:inline-size;overflow:hidden;
  border:1px solid rgba(175,153,202,.3);border-radius:clamp(16px,2vw,28px) clamp(36px,5vw,68px) 18px 18px;
  background:radial-gradient(ellipse 55% 70% at 76% 34%,rgba(139,92,246,.24),transparent 70%),linear-gradient(160deg,rgba(26,15,44,.88),rgba(7,4,18,.95))}
.artist-sleeve{position:relative;z-index:1;display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);align-items:center;gap:clamp(12px,3cqw,40px);
  padding:clamp(12px,2.2svh,26px) clamp(22px,5cqw,64px) 10px}
.artist-copy{position:relative;z-index:1;min-width:0}
.artist-fig{position:absolute;z-index:-1;left:0;bottom:86%;width:min(40%,140px);pointer-events:none;opacity:.32}
.artist-fig svg{display:block;width:100%;height:auto}
.artist-copy h2{display:flex;align-items:center;gap:.8em;color:#d9c7ff;margin:0;font-size:.78rem;letter-spacing:.18em;text-transform:uppercase}
.artist-copy h2::before{content:"";width:2em;height:1px;background:linear-gradient(90deg,transparent,#cdbbff)}
.artist-name{margin:.3em 0 .22em;font-size:clamp(3rem,10cqw,7rem);line-height:.98;font-weight:400;letter-spacing:-.04em;overflow-wrap:anywhere;text-wrap:balance;
  background:linear-gradient(180deg,#fff 8%,#dcd0f7 58%,#8f7fc2 100%);-webkit-background-clip:text;background-clip:text;color:transparent;animation:gn-cap .45s ease both}
.artist-year{display:inline-block;margin:.65em 0 0;color:#dbcaef;font-size:.95rem;letter-spacing:.16em;font-variant-numeric:tabular-nums}
@media(prefers-reduced-motion:no-preference){
  .artist-year{animation:gn-year-in .4s var(--soft-e) both}
}
@keyframes gn-year-in{from{opacity:0;transform:translateY(.25em)}}

.artist-stage{position:relative;display:grid;place-items:center;padding:clamp(10px,2cqw,26px) clamp(10px,2cqw,26px) clamp(10px,2cqw,26px) clamp(26px,4cqw,44px);min-width:0}
.artist-float{position:relative;z-index:1;width:min(100%,370px,34svh);perspective:1100px}
.artist-glow{position:absolute;z-index:-1;inset:8% -8%;pointer-events:none;background:radial-gradient(closest-side,rgba(139,92,246,.42),transparent 75%)}
.artist-side{position:absolute;z-index:2;left:-26px;top:50%;transform:translateY(-50%) rotate(180deg);writing-mode:vertical-rl;white-space:nowrap;
  font-size:.66rem;letter-spacing:.34em;text-transform:uppercase;color:rgba(222,210,255,.7)}
.artist-side::after{content:"";display:inline-block;width:1px;height:46px;margin-block-end:14px;background:linear-gradient(180deg,transparent,#cdbbff)}
.gn .artist-frame{position:relative;display:block;width:100%;aspect-ratio:3/4;padding:2px;border:0;cursor:zoom-in;
  background:linear-gradient(150deg,#eee6ff,#8f7bf0 45%,#4f43b8);
  clip-path:polygon(44px 0,100% 0,100% calc(100% - 44px),calc(100% - 44px) 100%,0 100%,0 44px);
  transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .5s var(--soft-e)}
.artist-photo{position:absolute;inset:2px;overflow:hidden;background:#150c28;clip-path:polygon(43px 0,100% 0,100% calc(100% - 43px),calc(100% - 43px) 100%,0 100%,0 43px)}
.artist-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;animation:gn-reveal .8s var(--soft-e) both;transition:transform .9s var(--ease)}
.artist-shade{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,transparent 77%,rgba(12,6,26,.22))}
.artist-sheen{position:absolute;inset:0;pointer-events:none;opacity:var(--live,0);transition:opacity .35s ease;
  background:radial-gradient(260px circle at var(--mx,50%) var(--my,0%),rgba(255,255,255,.2),transparent 70%)}
.artist-brk{position:absolute;width:20px;height:20px;border:0 solid #efe7ff;opacity:.85;pointer-events:none}
.artist-brk.a{top:12px;right:12px;border-top-width:2px;border-right-width:2px}
.artist-brk.b{bottom:12px;left:12px;border-bottom-width:2px;border-left-width:2px}
.artist-play{position:absolute;left:50%;bottom:8%;transform:translateX(-50%);display:inline-flex;align-items:center;gap:.5em;padding:.55em 1.1em .55em .8em;border-radius:999px;
  background:rgba(14,8,30,.78);border:1px solid rgba(255,255,255,.25);font-size:.8rem;color:#fff}
.artist-play svg{width:13px;height:13px;fill:currentColor}
@media(hover:hover){.artist-frame:hover .artist-photo img{transform:scale(1.05)}}

/* lineup rail: tall portraits that light up when chosen, with a progress line */
.artist-rail{position:relative;z-index:1;display:flex;align-items:center;gap:clamp(6px,1.4cqw,14px);padding:clamp(6px,1.4cqw,14px) clamp(12px,3cqw,36px) 0}
.gn .artist-arrow{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;cursor:pointer;color:#efe7ff;
  background:rgba(139,92,246,.16);border:1px solid rgba(205,187,255,.3);transition:background .25s ease}
.gn .artist-arrow:hover{background:rgba(139,92,246,.42)}
.artist-arrow svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.artist-track{position:relative;flex:1;min-width:0;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;scroll-snap-type:x proximity;padding:10px 6px 8px}
.artist-track::-webkit-scrollbar{display:none}
.artist-chain{display:flex;align-items:flex-end;gap:10px;width:max-content;margin-inline:auto}
.gn .artist-node{position:relative;flex:none;width:clamp(44px,5cqw,56px);height:clamp(46px,8svh,68px);padding:0;border-radius:12px;overflow:hidden;cursor:pointer;scroll-snap-align:center;
  border:1px solid rgba(205,187,255,.28);background:#1b1030;transform:translateY(0);
  transition:transform .45s var(--soft-e),border-color .3s ease,box-shadow .3s ease}
.artist-node img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none;filter:grayscale(.8) brightness(.62);transition:filter .4s ease}
.artist-node i{position:absolute;left:0;right:0;bottom:0;padding:10px 0 4px;font-style:normal;font-size:.6rem;letter-spacing:.1em;text-align:center;color:#f1eaff;
  background:linear-gradient(180deg,transparent,rgba(8,4,18,.85))}
@media(hover:hover){.gn .artist-node:hover img{filter:none}}
.gn .artist-node[aria-current="true"]{transform:translateY(-5px);border-color:#efe7ff;box-shadow:0 14px 26px -10px rgba(167,139,250,.85)}
.artist-node[aria-current="true"] img{filter:none}
.artist-progress{position:relative;height:2px;margin:0 clamp(12px,3cqw,36px) clamp(14px,2.4cqw,24px);background:rgba(205,187,255,.16);border-radius:2px}
.artist-progress i{position:absolute;inset:0;transform-origin:left;transform:scaleX(var(--pg,0));transition:transform .55s var(--soft-e);
  background:linear-gradient(90deg,#8f7bf0,#efe7ff);border-radius:2px;box-shadow:0 0 10px rgba(205,187,255,.8)}
.artist-node:focus-visible,.artist-arrow:focus-visible,.artist-frame:focus-visible,.mq-t:focus-visible{outline:2px solid var(--accent,#cdbbff);outline-offset:3px}

@container (max-width:700px){
  .artist-sleeve{grid-template-columns:minmax(0,1fr);text-align:center;padding-bottom:0}
  .artist-copy h2{justify-content:center}
  .artist-fig{display:none}
  .artist-name{font-size:clamp(2.6rem,13cqw,4.2rem)}
  .artist-stage{padding-left:clamp(10px,2cqw,26px)}
  .artist-side{display:none}
  .artist-float{width:min(74%,240px,25svh)}
  .artist-arrow{width:38px;height:38px}
  .artist-node{width:48px;height:66px}
}
@keyframes gn-reveal{from{clip-path:inset(100% 0 0 0);transform:scale(1.14)}to{clip-path:inset(0);transform:scale(1)}}
@media (max-height:680px) and (max-width:599px) {
  .artist-sleeve{padding:12px 16px 0;gap:4px}
  .artist-name{font-size:clamp(2rem,9cqw,3rem);margin:.12em 0}
  .artist-stage{padding:6px}
  .artist-float{width:min(70%,21svh)}
  .gn .artist-node{height:46px}
}
@media (max-height:500px) and (min-width:600px) {
  .artist-sleeve{grid-template-columns:1fr 1fr;text-align:left;padding:10px 24px 0}
  .artist-copy h2{justify-content:start}
  .artist-name{font-size:clamp(2.1rem,5vw,3.4rem);margin:.12em 0}
  .artist-stage{padding:6px}
  .artist-float{width:min(90%,28svh)}
}
@supports (animation-timeline:view()){
  @media (prefers-reduced-motion:no-preference){
    .artist-float{animation:gn-par linear both;animation-timeline:view();animation-range:cover 0% cover 100%;--p:8px}
  }
}
@media(prefers-reduced-motion:reduce){.artist-name,.artist-photo img,.artist-float{animation:none!important}.artist-frame,.artist-progress i{transition:none}}

/* ---------- past photos: three rows, each dragged on its own ---------- */
.mq{position:relative;margin-top:clamp(40px,5vw,70px);--rh:clamp(150px,21vw,270px);--gap:12px;
  display:flex;flex-direction:column;gap:var(--gap);overflow:hidden;touch-action:pan-y;user-select:none;-webkit-user-select:none;
  -webkit-mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent);
  mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)}
.mq-row{cursor:grab}
.mq.grab .mq-row{cursor:grabbing}
.mq-track{display:flex;width:max-content;will-change:transform}
.mq-set{display:flex;gap:var(--gap);padding-right:var(--gap);flex:none}
.mq-t{position:relative;flex:none;height:var(--rh);padding:0;border:0;cursor:inherit;border-radius:18px;overflow:hidden;background:#0b0e1f;
  opacity:0;transform:translate3d(var(--sx),var(--sy),0) rotate(var(--sr)) scale(.55)}
.mq.in .mq-t{opacity:1;transform:none;transition:transform 1.6s var(--soft-e) var(--dl),opacity 1s ease var(--dl)}
.mq-t img{display:block;width:100%;height:100%;object-fit:cover;-webkit-user-drag:none;pointer-events:none;transition:transform .8s var(--ease)}
.mq-t::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);transition:box-shadow .3s}
.mq-cap{position:absolute;left:0;right:0;bottom:0;padding:30px 12px 10px;text-align:left;font-size:12px;line-height:1.35;
  background:linear-gradient(180deg,transparent,rgba(4,4,12,.88));opacity:0;transition:opacity .3s;pointer-events:none}
.mq-cap b{display:block;font-weight:600}
.mq-cap span{color:var(--rc);letter-spacing:.1em}
@media (hover:hover){
  .mq-t:hover img{transform:scale(1.05)}
  .mq-t:hover .mq-cap{opacity:1}
  .mq-t:hover::after{box-shadow:inset 0 0 0 2px var(--rc)}
}

/* ---------- viewer (rendered in a portal on document.body) ---------- */
.vw,.vw *,.vw *::before,.vw *::after{box-sizing:border-box}
.vw button{font:inherit;color:inherit;-webkit-tap-highlight-color:transparent}
.vw{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;
  background:rgba(4,2,12,.95);animation:gn-vwin .3s ease both;touch-action:pan-y;color:#f5f0de;
  font-family:"Inter","Segoe UI",system-ui,sans-serif}
.vw-stage{flex:1 1 auto;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;padding:64px 16px 8px}
.vw-stage img,.vw-stage video{max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;border-radius:8px;animation:gn-vwpop .45s cubic-bezier(.2,.7,.2,1) both}
.vw-info{flex:0 0 auto;padding:10px 20px 28px;text-align:center}
.vw-info b{display:block;font-size:17px;font-weight:600}
.vw-info span{display:block;margin-top:4px;color:#a49fc0;font-size:13px;letter-spacing:.14em}
.vw-b{position:absolute;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:#fff;
  background:rgba(20,12,44,.78);border:1px solid rgba(255,255,255,.18);transition:background .25s}
.vw-b:hover{background:rgba(139,92,246,.4)}
.vw-b:focus-visible{outline:2px solid #b79cff;outline-offset:2px}
.vw-b svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.vw-x{top:12px;right:12px}.vw-l{left:10px;top:50%;margin-top:-34px}.vw-r{right:10px;top:50%;margin-top:-34px}
@media (min-width:900px){.vw-stage{padding:56px 110px 8px}.vw-l{left:28px}.vw-r{right:28px}}

/* ---------- pause looping animation when off screen ---------- */
.gn[data-active="false"] .gn-orbit,
.gn[data-active="false"] .cue-line i{animation-play-state:paused}

@keyframes gn-orbit{to{transform:rotate(360deg)}}
@keyframes gn-cue{0%{transform:translateY(-110%)}100%{transform:translateY(210%)}}
@keyframes gn-rise{from{opacity:0;transform:translate3d(0,34px,0)}to{opacity:1;transform:none}}
@keyframes gn-glow{from{opacity:.55}to{opacity:1}}
@keyframes gn-draw{to{stroke-dashoffset:0}}
@keyframes gn-pop{to{opacity:1;transform:scale(1)}}
@keyframes gn-cap{from{opacity:0;transform:translate3d(0,10px,0)}to{opacity:1;transform:none}}
@keyframes gn-vwin{from{opacity:0}to{opacity:1}}
@keyframes gn-vwpop{from{opacity:0;transform:scale(.96) translate3d(0,14px,0)}to{opacity:1;transform:none}}

@media (prefers-reduced-motion:reduce){
  .gn-orbit,.cue-line i,.hero-in>*,.artist-name{animation:none!important}
  .gn-activity,.gn-activity img{transition:none;transform:none}
  .gn-act-slot,.gn-act-par,.gn-activities h2,.artist-layout{animation:none!important}
  .rv,.mq-t{opacity:1;transform:none;transition:none}
  .gn-fig path{stroke-dashoffset:0;animation:none!important}
  .gn-fig circle{opacity:1;transform:none;animation:none!important}
  .vw,.vw-stage img,.vw-stage video{transition:none;animation:none}
}
`;


/*  Helpers                                                                    */


const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);

type OpenFn = (list: Media[], index: number, el: HTMLElement) => void;

/* True once the element has entered the viewport (scroll trigger) */
function useInView(ref: React.RefObject<HTMLElement | null>, margin = "0px 0px -10% 0px") {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      const frame = requestAnimationFrame(() => setSeen(true));
      return () => cancelAnimationFrame(frame);
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: margin, threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return seen;
}

/* Stable pseudo random number, so the scatter looks the same on every render */
const rnd = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};


/*  Past performers                                                            */


const PF_CSS = `
.pf{width:min(90%,1240px);margin:auto;position:relative;isolation:isolate;--bounce:cubic-bezier(.2,1.55,.34,1)}
.pf-card{display:grid;grid-template-columns:54% 1fr;align-items:center;column-gap:5%;row-gap:clamp(32px,6vh,68px)}
.pf-scene{grid-area:1/1;width:min(100%,75svh);margin:auto;position:relative;perspective:1200px;isolation:isolate}
.pf-float{width:72%;position:relative;margin-left:2%;perspective:1100px}
.pf-halo{position:absolute;inset:-15% 33% -15% -15%;z-index:-1;pointer-events:none;background:radial-gradient(ellipse,#485ffe4d,transparent 67%)}
.pf-record{position:absolute;top:3%;left:43%;height:94%;aspect-ratio:1;border-radius:50%;
  background:radial-gradient(circle,#03020d 2%,#efeaff 2.4%,#977fff 3%,#63c7ff 13%,#9551e9 13.5%,#34256b 16%,transparent 16.5%),
    repeating-radial-gradient(circle,#0006 0 1px,#cfddff15 1px 2px,transparent 2px 4px),
    conic-gradient(from 18deg,#060916,#596189 10%,#131932 17%,#070711 28%,#39295b 38%,#101025 43%,#060916 50%,#596189 60%,#131932 67%,#070711 78%,#39295b 88%,#060916);
  box-shadow:inset 0 0 0 3px #111327,inset 0 0 0 5px #abcfff59,0 14px 45px #0008,0 0 24px #656dffa1;
  transition:translate .6s var(--bounce)}
.gn .pf-frame{position:relative;display:block;width:100%;aspect-ratio:1;cursor:zoom-in;padding:5px;border:0;border-radius:5%;
  background:linear-gradient(130deg,#d8faff,#8189c6 28%,#211d4c 68%,#e0c9ff);
  box-shadow:0 25px 45px #030313a8;transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) rotateZ(var(--rz,-6deg));transition:transform .32s ease-out}
.pf-pic{display:block;position:relative;width:100%;height:100%;overflow:hidden;border-radius:4%;background:#11132c}
.pf-pic img{width:100%;height:100%;object-fit:cover;display:block}
.pf-sheen{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at var(--mx,10%) var(--my,0%),#ffffff35,transparent 53%);box-shadow:inset 0 1px 4px #fff5}
.pf-stamp{position:absolute;inset:auto 0 0;display:flex;align-items:center;gap:10px;padding:18% 6% 5%;color:white;background:linear-gradient(transparent,#030514dc);font-size:clamp(12px,1.5vw,22px);letter-spacing:.04em}
.pf-stamp::before{content:"";width:8px;height:8px;background:#89edff;box-shadow:0 0 10px #53baff;border-radius:50%}
.pf-play{display:flex;align-items:center;gap:8px;position:absolute;bottom:6%;right:6%;background:#070d24cc;padding:8px 16px;border-radius:30px}
.pf-play svg{width:14px;fill:white}
.pf-copy{min-width:0;position:relative}
.pf-copy h2{color:#92dfff;font-size:clamp(11px,1vw,16px);letter-spacing:.18em;text-transform:uppercase}
.pf-name{font-family:var(--font-gotham-book),sans-serif;font-weight:700;font-size:clamp(46px,6vw,96px);letter-spacing:-.065em;line-height:1.02;margin:.32em 0;text-wrap:balance;overflow-wrap:anywhere;
  background:linear-gradient(150deg,#fff 18%,#dedefe 54%,#b6a6ff 83%);background-clip:text;color:transparent}
.pf-year{font-family:var(--font-gotham-book),sans-serif;display:flex;align-items:center;gap:14px;color:#c6cceb;letter-spacing:.15em}
.pf-year::before{content:"";width:42px;height:1px;background:#9dcaff}
.gn .pf-open{margin-top:clamp(22px,4vh,44px);padding:13px 22px;border-radius:40px;display:inline-flex;gap:16px;align-items:center;cursor:pointer;
  font:600 14px var(--font-gotham-book),sans-serif;color:#09132b;background:linear-gradient(155deg,#cfffff,#77dbff 48%,#bd9aff);box-shadow:inset 0 2px 3px white,inset 0 -4px 7px #47339d66}
.pf-open svg,.pf-arrow svg{width:18px;height:18px;stroke:currentColor;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round}
.pf-rail{grid-column:1/-1;display:flex;align-items:center;justify-content:center;gap:clamp(10px,2vw,30px);min-width:0}
.gn .pf-arrow{display:grid;place-items:center;flex:none;cursor:pointer;width:44px;height:44px;border-radius:50%;background:linear-gradient(#343763,#12152f);box-shadow:inset 0 2px 3px #fff3;border:1px solid #929bdd77}
.pf-track{position:relative;overflow-x:auto;scrollbar-width:none;padding:12px 6px}
.pf-chain{display:flex;gap:clamp(8px,1vw,14px);width:max-content}
.gn .pf-node{cursor:pointer;width:clamp(44px,4.3vw,65px);aspect-ratio:1;border-radius:50%;padding:3px;border:2px solid transparent}
.pf-node img{width:100%;height:100%;border-radius:50%;object-fit:cover;opacity:.6}
.pf-node[aria-current=true]{border-color:#8ceaff;box-shadow:0 0 12px #629cff66}
.pf-node:is(:hover,[aria-current=true]) img{opacity:1}
.pf button:focus-visible{outline:2px solid #acfbff;outline-offset:3px}
@media(prefers-reduced-motion:no-preference){
  .pf-record{animation:pf-spin 24s linear infinite}
  .pf:not(.in) .pf-record{animation-play-state:paused}
  @keyframes pf-spin{to{rotate:360deg}}
  .pf-pic img,.pf-name{animation:pf-show .46s var(--soft-e) both}
  @keyframes pf-show{from{opacity:0;transform:translateY(8px) scale(.97)}}
  .pf .pf-node,.pf .pf-open,.pf .pf-arrow{transition:transform .46s var(--bounce)}
  .pf :is(.pf-node,.pf-open,.pf-arrow):hover{transform:translateY(-4px) scale(1.07)}
  .pf button:active{scale:.95}
  .pf-scene:hover .pf-record{translate:6% 0}
}
@media(max-width:740px){
  .pf-card{grid-template-columns:100%;gap:24px}
  .pf-scene{width:min(89%,46svh,390px);margin:auto}
  .pf-copy{text-align:center}
  .pf-name{font-size:clamp(34px,9vw,57px)}
  .pf-year{justify-content:center;font-size:13px}
  .pf-year::before{display:none}
  .gn .pf-open{margin-top:16px;padding:11px 19px}
  .pf-halo{inset:-10%}
}
@media(max-height:510px) and (orientation:landscape){
  .pf-card{grid-template-columns:48% 1fr;gap:16px}
  .pf-scene{width:min(92%,64svh);margin:auto}
  .pf-name{font-size:clamp(28px,4vw,42px)}
  .gn .pf-open{margin-top:12px}
}
`;

const Performers: React.FC<{ onOpen: OpenFn }> = ({ onOpen }) => {
  const n = PERFORMERS.length;
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLButtonElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const chainRef = useRef<HTMLDivElement | null>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const seen = useInView(wrapRef);
  const [active, setActive] = useState(0);


  const pick = (i: number) => {
    if (i === active) return;

    setActive(i);
  };
  const go = (d: number) => pick((active + d + n) % n);

  const artist = PERFORMERS[active];
  const previous = PERFORMERS[(active - 1 + n) % n];
  const next = PERFORMERS[(active + 1) % n];

  /* Keep the chosen thumbnail centred in the rail, without moving the page */
  useEffect(() => {
    const track = trackRef.current;
    const node = chainRef.current?.children[active] as HTMLElement | undefined;
    if (!track || !node) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({
      left: node.offsetLeft - track.clientWidth / 2 + node.offsetWidth / 2,
      behavior: reduce ? "auto" : "smooth",
    });
  }, [active]);

  /* Warm the neighbouring photos so switching feels instant */
  useEffect(() => {
    [1, -1].forEach((d) => {
      new Image().src = PERFORMERS[(active + d + n) % n].src;
    });
  }, [active, n]);

  /* 3D tilt on mouse only: one write per frame, nothing runs while idle */
  useEffect(() => {
    const scene = sceneRef.current;
    const frame = frameRef.current;
    if (!scene || !frame) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;

    let raf = 0;
    let cx = 0;
    let cy = 0;
    let inside = false;

    const apply = () => {
      raf = 0;
      const r = frame.getBoundingClientRect();
      if (!r.width) return;
      const nx = inside ? ((cx - r.left) / r.width - 0.5) * 2 : 0;
      const ny = inside ? ((cy - r.top) / r.height - 0.5) * 2 : 0;
      const st = frame.style;
      st.setProperty("--rx", inside ? `${(-ny * 8).toFixed(2)}deg` : "");
      st.setProperty("--ry", inside ? `${(nx * 10).toFixed(2)}deg` : "");
      st.setProperty("--rz", inside ? "0deg" : "");
      st.setProperty("--mx", `${((nx + 1) * 50).toFixed(1)}%`);
      st.setProperty("--my", `${((ny + 1) * 50).toFixed(1)}%`);
      st.setProperty("--live", inside ? "1" : "0");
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
    scene.addEventListener("pointermove", onMove, { passive: true });
    scene.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      scene.removeEventListener("pointermove", onMove);
      scene.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      className={`pf ${seen ? "in" : ""}`}
      onKeyDown={(e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        go(e.key === "ArrowRight" ? 1 : -1);
      }}
    >
      <style>{PF_CSS}</style>

      <div className="pf-halo" aria-hidden="true" />

      <div
        className="pf-card"
        onTouchStart={(e) => {
          const t = e.touches[0];
          swipeStart.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchCancel={() => {
          swipeStart.current = null;
        }}
        onTouchEnd={(e) => {
          const s = swipeStart.current;
          swipeStart.current = null;
          if (!s) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - s.x;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(t.clientY - s.y)) go(dx < 0 ? 1 : -1);
        }}
      >
        <div className="pf-copy">
          <h2 className="font-pixel" id="artist-heading">Past performers</h2>
          <div aria-live="polite" aria-atomic="true">
            <p key={artist.id} className="pf-name">{artist.title}</p>
          </div>
          <p className="pf-year ">TechXetra {artist.year}</p>
          <button type="button" className="pf-open" onClick={e => onOpen(PERFORMERS, active, e.currentTarget)}>
            {artist.video ? "Watch video" : "View photo"} <Icon d="M5 19L19 5M6 5h13v13" />
          </button>
        </div>

        <div className="pf-scene" ref={sceneRef}>
          <div className="pf-float">
            <span className="pf-record" aria-hidden="true" />
            <button
              ref={frameRef}
              type="button"
              className="pf-frame"
              aria-label={`Open ${artist.title} ${artist.video ? "video" : "photo"}`}
              onClick={(e) => onOpen(PERFORMERS, active, e.currentTarget)}
            >
              <span className="pf-pic">
                <img key={artist.id} src={artist.src} alt="" decoding="async" draggable={false} />
                <span aria-hidden="true" className="pf-stamp font-pixel">TECHXETRA</span>
                <span className="pf-sheen" aria-hidden="true" />
              </span>
              {artist.video && (
                <span className="pf-play font-body" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" /></svg>
                  Play
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="pf-rail">
          <button type="button" className="pf-arrow" onClick={() => go(-1)} aria-label={`Previous artist, ${previous.title}`}>
            <Icon d="M15 5l-7 7 7 7" />
          </button>
          <div className="pf-track" ref={trackRef}>
            <div className="pf-chain" ref={chainRef}>
              {PERFORMERS.map((p, i) => (
                <button key={p.id} type="button" className="pf-node" aria-label={p.title} aria-current={i === active} title={p.title} onClick={() => pick(i)}>
                  <img src={p.src} alt="" loading="lazy" decoding="async" draggable={false} />
                </button>
              ))}
            </div>
          </div>
          <button type="button" className="pf-arrow" onClick={() => go(1)} aria-label={`Next artist, ${next.title}`}>
            <Icon d="M9 5l7 7-7 7" />
          </button>
        </div>
      </div>
    </div>
  );
};

/*  Past photos                                                                */
/*  Three rows that loop by themselves. Only the row you touch is dragged.     */
/*  The photos start scattered and settle into place when the section appears. */


const ROWS = [
  { dir: 1, speed: 44, color: "#88DFFF" },
  { dir: -1, speed: 36, color: "#AC9CFF" },
  { dir: 1, speed: 50, color: "#A1BBFF" },
];

const Marquee: React.FC<{ photos: Media[]; onOpen: OpenFn }> = ({ photos, onOpen }) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const tracks = useRef<(HTMLDivElement | null)[]>([]);
  const seen = useInView(wrapRef, "0px 0px -8% 0px");

  const rows = useMemo(() => {
    const orders: number[][] = ROWS.map(() => []);
    photos.forEach((_, index) => orders[index % orders.length].push(index));
    return orders;
  }, [photos]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const R = ROWS.length;

    const pos = ROWS.map((_, i) => i * 360);
    const widths: number[] = new Array(R).fill(0);
    const inertia: number[] = new Array(R).fill(0); // px per second after release
    const hoverF: number[] = new Array(R).fill(1);

    const applyRow = (i: number) => {
      const w = widths[i];
      const el = tracks.current[i];
      if (!w || !el) return;
      const m = ((pos[i] % w) + w) % w;
      el.style.transform = `translate3d(${-m}px,0,0)`;
    };
    const measure = () => {
      for (let i = 0; i < R; i++) {
        const el = tracks.current[i];
        if (el) widths[i] = el.offsetWidth / 2;
        applyRow(i);
      }
    };
    const ro = new ResizeObserver(measure);
    tracks.current.forEach((el) => el && ro.observe(el));
    measure();

    const rowOf = (t: EventTarget | null) => {
      const el = (t as HTMLElement | null)?.closest?.("[data-row]") as HTMLElement | null;
      return el ? Number(el.dataset.row) : -1;
    };

    let running = false;
    let raf = 0;
    let last = 0;
    let ramp = 0; // eases the auto loop in after the photos have settled
    let pressed = false;
    let dragging = false;
    let dragRow = -1;
    let hoverRow = -1;
    let suppress = false;
    let startX = 0;
    let lastX = 0;
    let lastT = 0;
    let vel = 0;
    let impulse = 0; // pushed by page scroll
    let lastY = window.scrollY;

    const tick = (t: number) => {
      raf = 0;
      if (!running) return;
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
      last = t;

      if (wrap.classList.contains("in")) ramp = Math.min(1, ramp + dt * 0.5);
      const rp = ramp * ramp;
      const take = impulse * Math.min(1, dt * 8);
      impulse -= take;

      for (let i = 0; i < R; i++) {
        hoverF[i] += ((hoverRow === i ? 0 : 1) - hoverF[i]) * Math.min(1, dt * 5);
        if (dragging && i === dragRow) continue;
        inertia[i] *= Math.exp(-dt * 3.2);
        if (Math.abs(inertia[i]) < 2) inertia[i] = 0;
        let d = inertia[i] * dt + ROWS[i].dir * take * 0.8;
        if (!reduce) d += ROWS[i].dir * ROWS[i].speed * dt * hoverF[i] * rp;
        pos[i] += d;
        applyRow(i);
      }
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { rootMargin: "10% 0px" });
    io.observe(wrap);

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const r = rowOf(e.target);
      if (r < 0) return;
      pressed = true;
      dragging = false;
      dragRow = r;
      startX = lastX = e.clientX;
      lastT = performance.now();
      vel = 0;
      inertia[r] = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!pressed) {
        if (e.pointerType === "mouse") hoverRow = rowOf(e.target);
        return;
      }
      if (!dragging && Math.abs(e.clientX - startX) > 7) {
        dragging = true;
        try {
          wrap.setPointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
        wrap.classList.add("grab");
      }
      if (dragging) {
        const dx = e.clientX - lastX;
        pos[dragRow] -= dx;
        applyRow(dragRow);
        const now = performance.now();
        const sec = Math.max(1, now - lastT) / 1000;
        vel = vel * 0.6 + (dx / sec) * 0.4;
        lastT = now;
      }
      lastX = e.clientX;
    };
    const onUp = (e: PointerEvent) => {
      if (dragging) {
        inertia[dragRow] = Math.max(-2800, Math.min(2800, -vel));
        suppress = true;
        window.setTimeout(() => (suppress = false), 60);
        wrap.classList.remove("grab");
        try {
          wrap.releasePointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
      }
      pressed = false;
      dragging = false;
      dragRow = -1;
      vel = 0;
    };
    const onClick = (e: MouseEvent) => {
      if (suppress) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === "mouse") hoverRow = -1;
    };
    const onScroll = () => {
      const y = window.scrollY;
      impulse += Math.max(-140, Math.min(140, y - lastY));
      lastY = y;
    };

    wrap.addEventListener("pointerdown", onDown);
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerup", onUp);
    wrap.addEventListener("pointercancel", onUp);
    wrap.addEventListener("pointerleave", onLeave);
    wrap.addEventListener("click", onClick, true);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      wrap.removeEventListener("pointerdown", onDown);
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerup", onUp);
      wrap.removeEventListener("pointercancel", onUp);
      wrap.removeEventListener("pointerleave", onLeave);
      wrap.removeEventListener("click", onClick, true);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const renderSet = (order: number[], r: number, hidden: boolean) => (
    <div className="mq-set" aria-hidden={hidden || undefined}>
      {order.map((idx, k) => {
        const p = photos[idx];
        const ratio = (p.width / p.height).toFixed(4);
        const seed = idx * 7 + r * 31;
        const style = {
          width: `calc(var(--rh) * ${ratio})`,
          ["--sx" as string]: `${Math.round((rnd(seed + 1) - 0.5) * 640)}px`,
          ["--sy" as string]: `${Math.round((rnd(seed + 2) - 0.5) * 420)}px`,
          ["--sr" as string]: `${Math.round((rnd(seed + 3) - 0.5) * 50)}deg`,
          ["--dl" as string]: `${((k * 3 + r * 5) % 14) * 55}ms`,
        } as React.CSSProperties;
        return (
          <button
            key={p.id}
            type="button"
            className="mq-t"
            style={style}
            tabIndex={hidden ? -1 : 0}
            aria-label={p.title}
            onClick={(e) => onOpen(photos, idx, e.currentTarget)}
          >
            <img src={p.thumbnailSrc ?? p.src} alt={hidden ? "" : p.title} loading="lazy" decoding="async" draggable={false} width={p.width} height={p.height} />
            <span className="mq-cap">
              <b>{p.title}</b>
              <span>{p.year}</span>
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div ref={wrapRef} className={`mq ${seen ? "in" : ""}`}>
      {rows.map((order, r) => (
        <div
          className="mq-row"
          key={r}
          data-row={r}
          style={{ ["--rc" as string]: ROWS[r].color } as React.CSSProperties}
        >
          <div
            className="mq-track"
            ref={(el) => {
              tracks.current[r] = el;
            }}
          >
            {renderSet(order, r, false)}
            {renderSet(order, r, true)}
          </div>
        </div>
      ))}
    </div>
  );
};


/*  Viewer                                                                     */


const Viewer: React.FC<{ items: Media[]; index: number; onClose: () => void; onStep: (d: 1 | -1) => void }> = ({
  items,
  index,
  onClose,
  onStep,
}) => {
  const item = items[index];
  const source = item.video || item.src;
  const social = socialPlayer(source);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const startX = useRef<number | null>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onStep(1);
      else if (e.key === "ArrowLeft") onStep(-1);
    };
    window.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", key);
    };
  }, [onClose, onStep]);

  useEffect(() => {
    [1, -1].forEach((d) => {
      const n = items[(index + d + items.length) % items.length];
      if (n && !videoSource(n)) new Image().src = n.src;
    });
  }, [index, items]);

  return (
    <div
      className="vw"
      role="dialog"
      aria-modal="true"
      aria-label={item.year ? `${item.title}, ${item.year}` : item.title}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onTouchStart={(e) => {
        startX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (startX.current === null) return;
        const dx = e.changedTouches[0].clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 60) onStep(dx < 0 ? 1 : -1);
      }}
    >
      <button ref={closeRef} type="button" className="vw-b vw-x" onClick={onClose} aria-label="Close">
        <Icon d="M6 6l12 12M18 6L6 18" />
      </button>
      <button type="button" className="vw-b vw-l" onClick={() => onStep(-1)} aria-label="Previous">
        <Icon d="M15 5l-7 7 7 7" />
      </button>
      <button type="button" className="vw-b vw-r" onClick={() => onStep(1)} aria-label="Next">
        <Icon d="M9 5l7 7-7 7" />
      </button>
      <div className="vw-stage" onClick={(e) => e.target === e.currentTarget && onClose()}>
        {social ? (
          <iframe key={social.embed} src={social.embed} title={item.title}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            style={{ width: social.name === "Instagram" ? "min(100%, 440px)" : "min(100%, 960px)", height: social.name === "Instagram" ? "100%" : "auto", aspectRatio: "16 / 9", maxHeight: "100%", border: 0 }} />
        ) : videoSource(item) ? (
          <video key={item.id} src={videoSource(item)} poster={item.src !== videoSource(item) ? item.src : undefined} controls autoPlay playsInline />
        ) : (
          <img key={item.id} src={item.src} alt={item.title} />
        )}
      </div>
      <div className="vw-info">
        <b>{item.title}</b>
        {social && <a href={source} target="_blank" rel="noopener noreferrer" className="underline">Watch on {social.name}</a>}
        <span>{item.year}</span>
      </div>
    </div>
  );
};


/*  Main component                                                             */


const Galarynew: React.FC<{ galleryPhotos: Media[] }> = ({ galleryPhotos }) => {
  const [activitiesExpanded, setActivitiesExpanded] = useState(false);
  const rootRef = useRef<HTMLElement | null>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const h2 = useRef<HTMLDivElement | null>(null);
  const seen2 = useInView(h2);
  const activitiesRef = useRef<HTMLElement | null>(null);
  const activitiesSeen = useInView(activitiesRef);
  const [view, setView] = useState<{ list: Media[]; index: number } | null>(null);

  /* Scroll driven colour blend between the section worlds, hero parallax,
     and pausing of looping animation when the section is off screen. */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sections = Array.from(root.querySelectorAll<HTMLElement>("[data-world-section]"));
    const worlds = Array.from(root.querySelectorAll<HTMLElement>("[data-world]"));
    const heroIn = root.querySelector<HTMLElement>("[data-hero-in]");

    let tops: number[] = [];
    let vh = window.innerHeight;
    const lastWorld: number[] = worlds.map(() => -1);
    const smooth = { y: window.scrollY };
    let raf = 0;
    let prev = 0;

    const measure = () => {
      vh = window.innerHeight;
      const y = window.scrollY;
      tops = sections.map((s) => s.getBoundingClientRect().top + y);
    };

    const render = () => {
      const y = smooth.y;
      for (let j = 0; j < tops.length; j += 1) {
        const start = tops[j] - vh * 0.95;
        const end = tops[j] - vh * 0.18;
        const p = Math.min(1, Math.max(0, (y - start) / Math.max(end - start, 1)));
        const blend = p * p * (3 - 2 * p);
        if (Math.abs(blend - lastWorld[j]) > 0.002) {
          lastWorld[j] = blend;
          worlds[j].style.opacity = blend.toFixed(3);
        }
      }
      if (heroIn && !reduced) {
        const p = Math.min(1, Math.max(0, y / vh));
        heroIn.style.transform = `translate3d(0,${(-p * 14).toFixed(2)}%,0)`;
        heroIn.style.opacity = (1 - p * 0.95).toFixed(3);
      }
    };

    const loop = (t: number) => {
      raf = 0;
      const dt = Math.min(64, t - prev || 16);
      prev = t;
      const target = window.scrollY;
      const diff = target - smooth.y;
      if (Math.abs(diff) < 0.05) {
        smooth.y = target;
        render();
        return;
      }
      const k = reduced ? 1 : 1 - Math.exp(-Math.max(dt, 8) / 110);
      smooth.y += diff * k;
      render();
      raf = requestAnimationFrame(loop);
    };

    const kick = () => {
      if (raf) return;
      prev = performance.now();
      raf = requestAnimationFrame(loop);
    };

    const onResize = () => {
      measure();
      render();
    };

    measure();
    smooth.y = window.scrollY;
    render();

    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", onResize);
    const sizeObserver = new ResizeObserver(onResize);
    sections.forEach((s) => sizeObserver.observe(s));
    void document.fonts.ready.then(onResize);

    root.dataset.active = "true";
    const io = new IntersectionObserver(
      ([e]) => {
        root.dataset.active = e.isIntersecting ? "true" : "false";
      },
      { rootMargin: "160px 0px" }
    );
    io.observe(root);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      sizeObserver.disconnect();
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const open: OpenFn = useCallback((list, index, el) => {
    lastFocus.current = el;
    setView({ list, index });
  }, []);
  const close = useCallback(() => {
    setView(null);
    lastFocus.current?.focus?.();
  }, []);
  const step = useCallback((d: 1 | -1) => {
    setView((v) => (v ? { ...v, index: (v.index + d + v.list.length) % v.list.length } : v));
  }, []);

  return (
    <section ref={rootRef} className="gn" aria-label="Gallery" data-active="true">
      <style>{CSS}</style>

      {/* Backdrop: black hero field, section colour worlds, dark grade, constellation */}
      <div className="gn-back" aria-hidden="true">
        <div className="gn-sticky">
          <div className="gn-base" />
          {WORLDS.map((w, i) => (
            <div
              key={i}
              data-world
              className="gn-world"
              style={{ backgroundColor: w.background, backgroundImage: w.image }}
            />
          ))}
          <div className="gn-grade" />
          <div className="gn-vig" />
          <ConstellationField />
        </div>
      </div>

      <div className="gn-body">
        {/* Hero */}
        <header className="hero" aria-labelledby="gn-title">
          <div className="hero-orbit" aria-hidden="true">
            <div className="gn-orbit">
              <svg viewBox="0 0 400 400" fill="none">
                <circle cx="200" cy="200" r="190" stroke="#A78BFA" strokeOpacity="0.28" strokeDasharray="1 7" />
                <circle cx="200" cy="200" r="142" stroke="#A78BFA" strokeOpacity="0.2" strokeDasharray="2 11" />
                <circle cx="390" cy="200" r="3" fill="#E4D9FF" />
                <circle cx="58" cy="262" r="2.2" fill="#E4D9FF" />
              </svg>
            </div>
          </div>

          <div className="hero-in" data-hero-in>
            <p className="eyebrow font-pixel">TECHXETRA 12th Edition</p>
            <div className="hero-t">
              <span className="glow font-roboto" aria-hidden="true">GALLERY</span>
              <h1 id="gn-title" className="font-roboto">GALLERY</h1>
            </div>
            <p className="tag font-pixel">THE ARTISTS WHO PERFORMED ON OUR STAGE AND THE MOMENTS WE CAPTURED.</p>
            <div className="cue">
              <span className="font-pixel">SCROLL TO EXPLORE</span>
              <span className="cue-line">
                <i />
              </span>
            </div>
          </div>
        </header>

        {/* Past performers */}
        <section id="gallery-artists" className="sec" aria-labelledby="artist-heading" data-world-section style={SECTION_VARS[0]}>
          <div className="artist-viewport">
            <Performers onOpen={open} />
          </div>
        </section>

        <section
          id="gallery-activities"
          ref={activitiesRef}
          className={`gn-activities ${activitiesSeen ? "in" : ""}`}
          aria-labelledby="gn-activities-title"
        >
          <h2 id="gn-activities-title" className="font-biscora">Recent activities</h2>

          {/* a dotted star line that links the three prints */}
          <svg aria-hidden="true" className="gn-act-thread" viewBox="0 0 100 40" preserveAspectRatio="none" fill="none">
            <path
              d="M17 6 C 30 22, 40 18, 50 14 S 72 2, 83 9"
              stroke="#cdbbff"
              strokeOpacity="0.7"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeDasharray="0.1 5"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          <div id="recent-activity-cards" className="gn-activity-grid" data-expanded={activitiesExpanded}>
            {recentActivities.map((photos, index) => {
              const cover = photos[0];
              const hasAlbum = photos.length > 1;
              const clip = videoSource(cover);
              const social = clip === cover.src ? socialPlayer(clip) : undefined;
              const hasVideo = photos.some(videoSource);
              const mediaLabel = hasAlbum
                ? `${photos.length} ${hasVideo ? "items including video" : "photos"}`
                : clip ? "Play video" : "";
              const pose = POSES[index % POSES.length];
              const vars = {
                ["--rz" as string]: pose.rz,
                ["--by" as string]: pose.by,
                ["--mt" as string]: pose.mt,
                ["--tr" as string]: pose.tr,
                ["--fx" as string]: pose.fx,
                ["--fr" as string]: pose.fr,
                ["--p" as string]: pose.p,
                ["--n" as string]: index % POSES.length,
              } as React.CSSProperties;
              return (
                <div key={cover.activityId ?? cover.id} className="gn-act-slot" style={vars}>
                  <div className="gn-act-par">
                    <button
                      type="button"
                      className="gn-activity"
                      aria-label={`Open ${cover.title}, ${cover.year}${mediaLabel ? `, ${mediaLabel}` : ""}`}
                      onClick={(event) => open(hasAlbum ? photos : recentCovers, hasAlbum ? 0 : index, event.currentTarget)}
                    >
                      <span className="gn-tape" aria-hidden="true" />
                      <span className="gn-activity-print">
                        {social ? (
                          social.image ? <img src={social.image} alt="" loading="lazy" /> :
                            <span className="grid h-full place-items-center font-roboto text-white">{social.name}</span>
                        ) : clip && clip === cover.src ? (
                          <video src={clip} muted playsInline preload="metadata" aria-hidden="true" className="h-full w-full object-cover" />
                        ) : (
                          <img src={cover.src} alt="" loading="lazy" decoding="async" />
                        )}
                        {mediaLabel && <span className="gn-album-size font-body">{mediaLabel}</span>}
                      </span>
                      <span className="gn-activity-caption">
                        <time className="font-pixel">{cover.year}</time>
                        <strong className="font-body">{cover.title}</strong>
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {recentActivities.length > 2 && (
            <button
              type="button"
              aria-controls="recent-activity-cards"
              aria-expanded={activitiesExpanded}
              className={`gn-more font-roboto${recentActivities.length <= 6 ? " gn-more-mobile" : ""}`}
              onClick={() => setActivitiesExpanded(expanded => !expanded)}
            >
              {activitiesExpanded ? "Show less" : "Show more"}
            </button>
          )}
        </section>

        {/* Past photos */}
        <div id="gallery-photos" className="sec" data-world-section style={SECTION_VARS[1]}>
          <div ref={h2} className={`hd rv ${seen2 ? "in" : ""}`}>
            <Figure seed={5} color="#88DFFF" className="hd-fig" />
            <small className="font-roboto">Past photos</small>
            <h3 className="font-pixel">
              Moments <em>we captured live</em>
            </h3>
          </div>
          <Marquee photos={galleryPhotos} onOpen={open} />
        </div>

        <div style={{ height: "clamp(60px,9vw,120px)" }} aria-hidden="true" />
      </div>

      {view &&
        createPortal(
          <Viewer items={view.list} index={view.index} onClose={close} onStep={step} />,
          document.body
        )}
    </section>
  );
};

export default Galarynew;
