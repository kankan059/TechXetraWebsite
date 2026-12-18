"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import Link from "next/link";
import dynamic from "next/dynamic";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

type FieldNode = { x: number; y: number; py: number; vx: number; vy: number; z: number; r: number };

function StarField() {
  const ref = useRef<HTMLCanvasElement>(null);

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
    const streak = { on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, next: 4000 };

    const setup = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(rect.width, 1);
      h = Math.max(rect.height, 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cap = w < 700 ? 40 : 80;
      const count = Math.round(Math.min(cap, Math.max(26, (w * h) / 18000)));
      nodes = Array.from({ length: count }, () => {
        const y = Math.random() * h;
        return {
          x: Math.random() * w,
          y,
          py: y,
          vx: (Math.random() - 0.5) * 0.1,
          vy: (Math.random() - 0.5) * 0.1,
          z: 0.3 + Math.random() * 0.7,
          r: 0.5 + Math.random() * 1.3,
        };
      });
    };

    const draw = (dt: number, time: number) => {
      ctx.clearRect(0, 0, w, h);
      const scrollY = window.scrollY;
      const link = Math.min(Math.max(Math.min(w, h) * 0.2, 90), 160);
      const link2 = link * link;

      for (const n of nodes) {
        n.x += n.vx * dt * n.z;
        n.y += n.vy * dt * n.z;
        if (n.x < -10) n.x = w + 10;
        else if (n.x > w + 10) n.x = -10;
        if (n.y < 0) n.y += h;
        else if (n.y > h) n.y -= h;
        n.py = (((n.y - scrollY * 0.12 * n.z) % h) + h) % h;
      }

      ctx.lineWidth = 0.6;
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.py - b.py;
          const d2 = dx * dx + dy * dy;
          if (d2 >= link2) continue;
          const alpha = (1 - d2 / link2) * 0.3 * Math.min(a.z, b.z) * 1.4;
          ctx.strokeStyle = `rgba(185,162,255,${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.py);
          ctx.lineTo(b.x, b.py);
          ctx.stroke();
        }
      }

      if (pointer.x > -999) {
        const reach = link * 1.5;
        const reach2 = reach * reach;
        for (const n of nodes) {
          const dx = n.x - pointer.x;
          const dy = n.py - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 >= reach2) continue;
          const alpha = (1 - d2 / reach2) * 0.55;
          ctx.strokeStyle = `rgba(230,214,255,${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(n.x, n.py);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
      }

      for (const n of nodes) {
        const twinkle = 0.65 + 0.35 * Math.sin(time * 0.0011 + n.x);
        const alpha = (0.25 + 0.6 * n.z) * twinkle;
        ctx.fillStyle = `rgba(240,232,255,${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.py, n.r * n.z + 0.2, 0, Math.PI * 2);
        ctx.fill();
      }

      /* an occasional shooting star */
      streak.next -= dt * 16.67;
      if (!streak.on && streak.next <= 0) {
        streak.on = true;
        streak.life = 1;
        streak.x = Math.random() * w * 0.8;
        streak.y = Math.random() * h * 0.35;
        streak.vx = 7 + Math.random() * 4;
        streak.vy = 3 + Math.random() * 2;
        streak.next = 5000 + Math.random() * 6000;
      }
      if (streak.on) {
        streak.x += streak.vx * dt;
        streak.y += streak.vy * dt;
        streak.life -= 0.016 * dt;
        if (streak.life <= 0) streak.on = false;
        else {
          const tail = 90;
          const len = Math.hypot(streak.vx, streak.vy);
          const g = ctx.createLinearGradient(
            streak.x,
            streak.y,
            streak.x - (streak.vx / len) * tail,
            streak.y - (streak.vy / len) * tail
          );
          g.addColorStop(0, `rgba(255,250,255,${(0.85 * streak.life).toFixed(3)})`);
          g.addColorStop(1, "rgba(255,250,255,0)");
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(streak.x, streak.y);
          ctx.lineTo(streak.x - (streak.vx / len) * tail, streak.y - (streak.vy / len) * tail);
          ctx.stroke();
        }
      }
    };

    const loop = (ts: number) => {
      if (ts - last < 30) {
        raf = requestAnimationFrame(loop);
        return;
      }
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

  return <canvas ref={ref} className="absolute inset-0 h-full w-full" />;
}

export function SponsorBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <div className="sticky top-0 h-svh overflow-hidden bg-[radial-gradient(ellipse_at_75%_28%,#241c52,transparent_55%),radial-gradient(ellipse_at_8%_58%,#082339,transparent_55%),linear-gradient(#050617,#08081b,#02030a)]">
        <StarField />
      </div>
    </div>
  );
}

function StaticLogo() {
  return <Image src="/favicon.svg" alt="" fill className="object-contain p-4" />;
}

const LogoTech = dynamic(async () => {
  if (!window.WebGL2RenderingContext) return StaticLogo;
  return (await import("../../animations/LogoTech")).default;
}, { ssr: false, loading: StaticLogo });

function SponsorLogo() {
  const progress = useRef({ value: 1 });
  const opacity = useRef({ value: 1 });
  const burst = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => () => {
    burst.current?.kill();
  }, []);

  function scatter() {
    if (burst.current?.isActive() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    burst.current = gsap.timeline()
      .to(progress.current, { value: 0.18, duration: 0.42, ease: "power2.out" })
      .to(progress.current, { value: 1, duration: 0.9, ease: "power2.inOut" });
  }

  return (
    <div aria-hidden="true" onPointerEnter={scatter} className="group relative grid h-[clamp(260px,22vw,300px)] w-full place-items-center max-md:absolute max-md:right-0 max-md:top-24 max-md:w-[260px] max-md:origin-top-right max-md:scale-[.45] max-[370px]:scale-[.29] max-md:z-10">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_closest-side,#6269e755,transparent)]" />
      <div className="relative h-full w-full brightness-[1.8] drop-shadow-[0_0_7px_#65e8ff77] motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-[cubic-bezier(.2,1.75,.35,1)] motion-safe:group-hover:scale-110">
        <LogoTech progressRef={progress} opacityRef={opacity} />
      </div>
    </div>
  );
}

export default function SponsorHero() {
  return (
    <header className="relative mx-auto grid max-w-6xl items-center pb-12 pt-32 md:grid-cols-[1.2fr_1fr] md:gap-6 md:pb-14 md:pt-28">
      <SponsorLogo />
      <div className="relative md:col-start-1 md:row-start-1">
        <p className="font-pixel text-[10px] tracking-[.18em] text-cyan-200 sm:text-xs">TECHXETRA · 12TH EDITION</p>
        <h1 id="sponsors-title" className="font-roboto mt-5 text-[clamp(2.75rem,10.5vw,6.7rem)] leading-none tracking-[-.035em] text-white md:text-[min(7.9vw,6.7rem)]">
          Sponsors
        </h1>
        <p className="mt-4 max-w-md text-pretty text-sm leading-relaxed text-slate-300 sm:text-base">
          Bring your brand to Tezpur University through student competitions, hands-on workshops and live performances.
        </p>
        <Link href="/contact" className="mt-6 inline-flex items-center gap-4 rounded-full bg-linear-to-br from-cyan-100 via-sky-300 to-violet-300 px-6 py-3 text-sm font-bold text-slate-950 shadow-[inset_0_2px_3px_white,inset_0_-4px_7px_#5648b955,0_8px_28px_#40acff24] motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-[cubic-bezier(.2,1.8,.35,1)] hover:-translate-y-1 active:scale-95">
          Become a partner <ArrowUpRight size={18} aria-hidden />
        </Link>
      </div>
    </header>
  );
}
