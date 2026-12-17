"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { heroData } from "@/data/info/hero";
import ExcitedButton from "@/components/ui/ExcitedButton";
import { createSky } from "./exodusSky";
import styles from "./ExodusHero.module.css";

gsap.registerPlugin(ScrollTrigger);

const chapters = [
  { label: "Origin", title: "TechXetra", body: "Leave the known. Chase the North Star." },
  {
    label: "Rebirth", title: "A world lights up.",
    body: "Tezpur University, 2024. TechXetra returns. A workshop light flickers on. Across campus, a stage lights up. From far above, we look like a little world of our own.",
  },
  {
    label: "Escape", title: "One light breaks orbit.",
    body: "You send a sketch from the margin of your notebook into the dark. A machine that turns sound into motion. For a moment, nothing comes back.",
  },
  {
    label: "Signal", title: "Then someone answers.",
    body: "A guitarist sends a riff. A friend wires up a motor. When the first chord hits, your sketch moves. A few scattered lights have become a constellation.",
  },
  {
    label: "Polaris", title: "One star holds still.",
    body: "The sky turns around the North Star. At TechXetra, we follow a question just as steady. What else could we build together?",
  },
  {
    label: "Exodus", title: heroData.conceptualTheme,
    body: "Leave the known. Chase the North Star.",
  },
];

const last = chapters.length - 1;

export default function ExodusHero() {
  const root = useRef<HTMLElement>(null);
  const sky = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const section = root.current;
    const canvas = sky.current;
    if (!section || !canvas) return;
    const scene = canvas.parentElement!;
    const panels = section.querySelectorAll("article");
    const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const modest = (device.deviceMemory ?? 8) <= 4 || (device.hardwareConcurrency ?? 8) <= 4 || !!device.connection?.saveData;
    const media = gsap.matchMedia();
    media.add({
      desktop: "(min-width: 1024px) and (pointer: fine)",
      reduced: "(prefers-reduced-motion: reduce)",
      all: "all",
    }, ({ conditions }) => {
      const reduced = !!conditions?.reduced;
      const lite = modest || reduced || !conditions?.desktop;
      const field = canvas.getContext("2d", { alpha: false }) ? createSky(canvas, lite) : null;
      let visible = true;
      let selected = -1;
      let lastPosition = -1;
      let target = 0, position = 0, clock = 0, previous = 0;
      let x = 0, y = 0, aimX = 0, aimY = 0;
      let frame = 0, slow = 0, degraded = false;

      function request() {
        if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
      }
      function tick(now: number) {
        frame = 0;
        if (!visible || document.hidden) return;
        const dt = Math.min(80, now - previous);
        const moving = Math.abs(target - position) > .001;
        if (!moving && !reduced && !modest && dt < (lite || degraded ? 40 : 30)) {
          request();
          return;
        }
        previous = now;
        if (!reduced) clock += dt / 1000;
        position = reduced || !moving ? target : position + (target - position) * (1 - Math.exp(-dt / 72));
        const index = Math.round(position);
        if (index !== selected) {
          selected = index;
          setActive(index);
        }
        x += (aimX - x) * .12;
        y += (aimY - y) * .12;
        // Let the text move more slowly than the star field. Keep a still
        // reading interval around each stop, even during slow wheel input.
        if (lastPosition !== position) {
          const offset = position - index;
          const travel = Math.sign(offset) * Math.max(0, Math.abs(offset) - .23) / .27;
          panels[index].style.translate = "0 calc(-50% - " + (travel * 22) + "px)";
          lastPosition = position;
        }
        const start = performance.now();
        field?.draw(position, clock, x, y);
        if (!degraded) {
          slow = Math.max(0, slow + (performance.now() - start > 13 ? 2 : -1));
          if (slow > 16) {
            degraded = true;
            field?.lowerQuality();
            field?.draw(position, clock, x, y);
          }
        }
        if (!reduced && (moving || (field && !modest))) request();
      }

      function scrub(progress: number) {
        const value = Math.min(last, Math.max(0, progress * chapters.length - .5));
        target = reduced ? Math.round(value) : value;
        if (!visible) position = target;
        request();
      }
      const story = ScrollTrigger.create({
        trigger: section, start: "top top", end: () => "+=" + (section.offsetHeight - scene.offsetHeight),
        onUpdate: self => scrub(self.progress),
        onRefresh: self => scrub(self.progress),
      });
      scrub(story.progress);
      position = target;
      if (!reduced) {
        gsap.to(scene, {
          opacity: 0, ease: "power1.inOut",
          scrollTrigger: { trigger: section, start: "bottom bottom", end: "bottom 22%", scrub: true },
        });
      }
      const resize = new ResizeObserver(() => { field?.resize(); request(); });
      resize.observe(canvas);
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (!visible) position = target;
        else request();
      });
      observer.observe(scene);
      const drift = (event: PointerEvent) => {
        aimX = event.clientX / window.innerWidth - .5;
        aimY = event.clientY / window.innerHeight - .5;
      };
      if (!lite && field) scene.addEventListener("pointermove", drift);
      document.addEventListener("visibilitychange", request);
      return () => {
        resize.disconnect();
        observer.disconnect();
        scene.removeEventListener("pointermove", drift);
        document.removeEventListener("visibilitychange", request);
        cancelAnimationFrame(frame);
        panels.forEach(panel => { panel.style.translate = ""; });
      };
    });
    return () => media.revert();
  }, []);

  function jump(index: number) {
    const section = root.current;
    if (!section) return;
    const height = section.offsetHeight - section.firstElementChild!.clientHeight;
    const offset = index === 0 ? 0 : (index + .5) / chapters.length;
    window.scrollTo({
      top: window.scrollY + section.getBoundingClientRect().top + (index > last ? section.offsetHeight - 64 : height * offset),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return (
    <section ref={root} id="hero" aria-label="TechXetra Exodus" className={styles.journey}>
      <div className={styles.scene}>
        <canvas ref={sky} className={styles.cosmos} aria-hidden="true" />
        <div className={styles.byline}>
          <span>{heroData.uni}</span><span>{heroData.year}</span>
        </div>
        {chapters.map(({ label, title, body }, i) => (
          <article key={label} className={styles.chapter} data-side={i === 0 || i === last ? "center" : i % 2 ? "left" : "right"} aria-hidden={active !== i} inert={active !== i}>
            {i === 0 ? (
              <>
                <h1 className={styles.brand} aria-label="TechXetra">
                  <span>Tech</span>
                  <Image src="/assets/x.webp" alt="" width={1600} height={1358} priority sizes="23vw" />
                  <span>etra</span>
                </h1>
                <p className={styles.theme}>{heroData.conceptualTheme}</p>
                <p className={styles.tagline}>{body}</p>
                <ExcitedButton />
              </>
            ) : (
              <>
                {i !== last && <p className={styles.kicker}>{label}</p>}
                <h2 className={i === last ? styles.finale : styles.headline}>{title}</h2>
                <p className={styles.narration}>{body}</p>
              </>
            )}
          </article>
        ))}

        <nav className={styles.route} aria-label="Exodus chapters">
          {chapters.map(({ label }, i) => (
            <button type="button" key={label} onClick={() => jump(i)}
              aria-current={i === active ? "step" : undefined}>
              <span />{label}
            </button>
          ))}
        </nav>
        <button className={styles.scroll} type="button" onClick={() => jump(active + 1)}
          aria-label={active === last ? "Scroll to About" : "Next chapter"}>
          {active === last ? "About" : "Scroll"}
          <svg width="14" height="22" viewBox="0 0 14 22" fill="none" stroke="currentColor" aria-hidden="true">
            <path d="M7 1v19M1 14l6 6 6-6" />
          </svg>
        </button>
      </div>
      <div className={styles.blend} aria-hidden="true" />
    </section>
  );
}
