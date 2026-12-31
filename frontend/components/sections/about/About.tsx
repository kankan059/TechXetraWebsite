"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import LogoStatic from "@/components/animations/LogoStatic";
import about from "@/data/info/about";
import Jelly from "@/components/effects/Jelly";
import styles from "./About.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// The contour follows the skyline of ascent.webp so the moon sets behind the print.
const ridge = [
  [0, 271], [43, 261], [87, 251], [140, 275], [196, 288], [280, 260],
  [347, 276], [405, 241], [449, 255], [480, 209], [491, 210], [527, 181],
  [551, 199], [564, 197], [589, 221], [620, 205], [657, 170], [674, 175],
  [697, 155], [710, 126], [722, 123], [754, 91], [765, 104], [774, 103],
  [792, 136], [809, 145], [826, 139], [848, 169], [864, 160], [889, 182],
  [912, 175], [929, 155], [948, 160], [981, 129], [994, 131], [1001, 95],
  [1018, 77], [1036, 94], [1044, 90], [1065, 50], [1078, 43], [1100, 19],
].map(([x, y]) => (x / 11) + "% " + (y / 6.14) + "%").join(", ");

function NorthStar() {
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true" fill="currentColor">
      <ellipse rx="1" ry="44" />
      <ellipse rx=".85" ry="31" transform="rotate(60)" />
      <ellipse rx=".85" ry="31" transform="rotate(-60)" />
      <circle r="4" fill="white" />
    </svg>
  );
}

export default function About() {
  const section = useRef<HTMLElement>(null);

  useGSAP(() => {
    const motion = gsap.matchMedia();
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      const root = section.current;
      if (!root) return;

      gsap.timeline({
        scrollTrigger: { trigger: root, start: "top bottom", end: "top 18%", scrub: true },
        defaults: { ease: "power2.out" },
      })
        .from(root.querySelectorAll("." + styles.story + " > *"), {
          opacity: 0, y: 44, stagger: 0.09, duration: 0.73,
        });

      // The landscape sits below the copy on phones, so follow its own entry.
      const landscape = root.querySelector("." + styles.landscape);
      if (landscape) {
        gsap.from(landscape, {
          opacity: 0, y: 64, ease: "power1.out",
          scrollTrigger: {
            trigger: landscape,
            start: "top bottom",
            end: () => window.matchMedia("(max-width: 740px)").matches ? "top 65%" : "top 20%",
            scrub: true,
          },
        });
      }
    });
    return () => motion.revert();
  }, { scope: section });

  const [active, setActive] = useState(about.stories[0].id);
  const next = () => {
    const index = about.stories.findIndex(story => story.id === active);
    setActive(about.stories[(index + 1) % about.stories.length].id);
  };

  return (
    <section ref={section} id="about" aria-labelledby="about-name" data-sky={active} className={styles.about}>
      <div className={styles.stage}>
        <div className={styles.story}>
          <h2 className={styles.name} id="about-name">
            {/* <span className={styles.logo}><LogoStatic /></span> */}
            {about.title.split(" ").map(word => <Jelly key={word}>{word}</Jelly>)}
          </h2>
          <p className={styles.intro}>{about.intro}</p>
          <div role="group" aria-label="Explore TechXetra" className={styles.route}>
            {about.stories.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={id === active}
                aria-controls="about-story" onClick={() => setActive(id)}>
                <span />
                {label}
              </button>
            ))}
          </div>
          <div id="about-story" className={styles.copy} aria-live="polite" aria-atomic="true">
            {about.stories.map(({ id, text }) => (
              <p key={id} aria-hidden={id !== active}>{text}</p>
            ))}
          </div>
        </div>

        <div className={styles.landscape}>
          <svg className={styles.chart} viewBox="0 0 1100 814" aria-hidden="true">
            {[[402,255], [492,165], [551,185], [586,92], [896,137], [965,177], [1014,116], [1087,132]].map(([x,y]) => (
              <circle key={x} cx={x} cy={y} r={x === 586 || x === 965 ? 4 : 2.4} />
            ))}
          </svg>
          <button type="button" className={styles.polaris} aria-label="Show the next festival story"
            aria-controls="about-story" onClick={next}>
            <NorthStar />
          </button>
          <div className={styles.print} aria-hidden="true"
            style={{ clipPath: "polygon(" + ridge + ", 100% 100%, 0 100%)" }}>
            <Image src="/assets/exodus/ascent.webp" alt="" fill sizes="(max-width: 740px) 130vw, 85vw" />
          </div>
        </div>
      </div>
    </section>
  );
}
