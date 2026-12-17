"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { heroData } from "@/data/info/hero";
import ExcitedButton from "@/components/ui/ExcitedButton";
import styles from "./ExodusHero.module.css";

gsap.registerPlugin(ScrollTrigger);

const chapters = [
  {
    label: "Departure", art: "departure", light: "#ffc992", sky: "#385fd0",
    title: "TechXetra", body: "Leave the known. Chase the North Star.",
  },
  {
    label: "Rebirth", art: "world", light: "#ffb682", sky: "#894966",
    title: "The lights came back on.",
    body: "In 2024, TechXetra returned to Tezpur University. Students filled the workshops and the stage again. Back under the same sky, we asked each other, “Where do we go from here?”",
  },
  {
    label: "Ascent", art: "ascent", light: "#9feeff", sky: "#206a99",
    title: "A trail of small lights.",
    body: "A robot takes its first turn. A singer finds the opening note. On campus, these moments happen rooms apart. Trace a line between them and you get TechXetra.",
  },
  {
    label: "North Star", art: "arrival", light: "#ffe09f", sky: "#564ab0",
    title: heroData.conceptualTheme,
    body: "This is where you join the journey. Bring the idea you’ve been waiting to try.",
  },
];

const last = chapters.length - 1;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => n * n * (3 - 2 * n);

// Paint the sky once per size change. Scrolling never redraws the star field.
function paintSky(canvas: HTMLCanvasElement, lite: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  const ratio = Math.min(devicePixelRatio, lite ? 1 : 1.5, Math.sqrt((lite ? 900000 : 3000000) / (w * h)));
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  ctx.scale(ratio, ratio);
  let seed = 2026;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const count = Math.min(lite ? 1000 : 4200, Math.round(w * h / 310));
  for (let i = 0; i < count; i++) {
    const x = random();
    const dust = i % 2 === 0;
    const y = dust ? .7 - x * .6 + (random() + random() + random() - 1.5) * .22 : random();
    const size = dust ? .7 : .55 + Math.pow(random(), 8) * 1.7;
    ctx.fillStyle = i % 7 ? "#cae3ff" : "#ffe3b5";
    ctx.globalAlpha = (dust ? .38 : .83) * random() + .1;
    ctx.fillRect(x * w, y * h, size, size);
  }
}

const scorpion = [[5,80],[43,54],[86,73],[71,111],[123,144],[187,133],[208,84],[232,39],[286,28],[310,57],[288,81]];
const dipper = [[6,25],[87,46],[133,100],[191,115],[267,94],[298,142],[216,169],[191,115]];

function Constellation({ points }: { points: number[][] }) {
  return (
    <svg viewBox="-10 0 340 200" aria-hidden="true" className={styles.constellation}>
      <polyline points={points.join(" ")} fill="none" stroke="#a5d7ff" strokeWidth=".85" />
      <polyline points={points.join(" ")} fill="none" stroke="#ffe3aa" strokeWidth="1.45"
        pathLength="1" strokeDasharray="1" strokeDashoffset="1" />
      {points.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={i % 3 ? 4 : 8} fill="#8dcfff" opacity=".16" />
          <circle cx={x} cy={y} r={i % 3 ? 1.65 : 3} fill="#fff" />
        </g>
      ))}
    </svg>
  );
}

export default function ExodusHero() {
  const root = useRef<HTMLElement>(null);
  const sky = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(0);
  const [loaded, setLoaded] = useState(0);

  useEffect(() => {
    const section = root.current;
    const canvas = sky.current;
    if (!section || !canvas) return;
    const scene = section.querySelector<HTMLElement>("." + styles.scene);
    if (!scene) return;
    const plates = Array.from(section.querySelectorAll<HTMLElement>("." + styles.plate));
    const paths = Array.from(section.querySelectorAll<SVGPolylineElement>("polyline:last-of-type"));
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
      scene.dataset.lite = String(lite);
      const resize = new ResizeObserver(() => paintSky(canvas, lite));
      resize.observe(canvas);
      let selected = -1;
      let requested = -1;

      function render(progress: number) {
        // Hold each chapter still for reading, then dissolve into the next.
        const position = progress * chapters.length - .5;
        const index = Math.max(0, Math.min(last, Math.round(position)));
        paths.forEach((path, i) => {
          const traced = reduced ? Number(index > i) : clamp(progress * 2 - i);
          path.style.strokeDashoffset = String(1 - traced);
        });
        if (index !== selected) {
          selected = index;
          setActive(index);
        }
        const preload = Math.min(last, index + 1);
        if (requested < preload) {
          requested = preload;
          setLoaded(prev => Math.max(prev, preload));
        }
        plates.forEach((plate, i) => {
          const distance = position - i;
          const gap = i === 0 ? Math.max(0, distance) : i === last ? Math.max(0, -distance) : Math.abs(distance);
          // Crossfade the artwork over a wider range than the text.
          const alpha = reduced ? Number(index === i) : 1 - smooth(clamp((gap - .2) / .6));
          plate.style.opacity = String(alpha);
          plate.style.visibility = alpha === 0 ? "hidden" : "visible";
          if (!lite && alpha > 0) {
            plate.style.transform = "scale(" + (1 + clamp(distance + .8) * .055) + ")";
          }
        });
      }

      const story = ScrollTrigger.create({
        trigger: section, start: "top top", end: () => "+=" + (section.offsetHeight - scene.offsetHeight),
        onUpdate: self => render(self.progress),
        onRefresh: self => render(self.progress),
      });
      render(story.progress);
      if (!reduced) {
        gsap.to(scene, {
          opacity: 0, ease: "power1.inOut",
          scrollTrigger: { trigger: section, start: "bottom bottom", end: "bottom 22%", scrub: true },
        });
      }

      let frame = 0;
      const light = scene.querySelector<HTMLElement>("." + styles.light)!;
      const drift = (event: PointerEvent) => {
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          light.style.transform = "translate(" + event.clientX + "px," + event.clientY + "px)";
          const x = (event.clientX / window.innerWidth - .5) * 24;
          const y = (event.clientY / window.innerHeight - .5) * 16;
          canvas.style.transform = "translate(" + x + "px," + y + "px)";
        });
      };
      if (!lite) scene.addEventListener("pointermove", drift);
      return () => {
        resize.disconnect();
        scene.removeEventListener("pointermove", drift);
        cancelAnimationFrame(frame);
        canvas.style.transform = "";
        plates.forEach(plate => { plate.style.transform = ""; });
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
        {chapters.map(({ art, sky, light }, i) => (
          <div key={art} aria-hidden="true" className={styles.plate}
            style={{ "--sky": sky, "--light": light } as CSSProperties}>
            {i <= loaded && (
              <div className={styles.etching}>
                <Image src={"/assets/exodus/" + art + ".webp"} alt="" fill
                  priority={i === 0} loading={i === 0 ? undefined : "eager"}
                  sizes="(max-width: 680px) 150vw, 100vw" draggable={false} />
              </div>
            )}
          </div>
        ))}
        <div className={styles.light} aria-hidden="true" />
        <canvas ref={sky} className={styles.dust} aria-hidden="true" />
        <div className={styles.sky} aria-hidden="true">
          <Constellation points={scorpion} />
          <Constellation points={dipper} />
          <span className={styles.star} />
        </div>

        <div className={styles.byline}>
          <span>{heroData.uni}</span><span>{heroData.year}</span>
        </div>
        {chapters.map(({ label, title, body }, i) => (
          <article key={label} className={styles.chapter} aria-hidden={active !== i} inert={active !== i}>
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
