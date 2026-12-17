"use client";

import Image from "next/image";
import { useState } from "react";
import { mainlogo } from "@/constants/navigation";
import about from "@/data/info/about";
import styles from "./About.module.css";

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

function Satellite() {
  return (
    <svg viewBox="0 0 80 52" fill="none" stroke="#bcdcff" strokeWidth="1.5">
      <path d="M20 26h40M40 15V7" />
      <path d="M30 5a10 8 0 0 0 20 0Z" fill="#eef6ff" />
      <rect x="31" y="16" width="18" height="20" rx="4" fill="#ffce84" />
      <path d="M2 17h23v18H2zM55 17h23v18H55z" fill="#305ca3" />
      <path d="M10 17v18m7-18v18m46-18v18m7-18v18M2 26h23m30 0h23" strokeWidth=".8" />
      <path d="M36 36v6h8v-6" fill="#cbe2ff" />
    </svg>
  );
}

export default function About() {
  const [active, setActive] = useState(about.stories[0].id);
  const next = () => {
    const index = about.stories.findIndex(story => story.id === active);
    setActive(about.stories[(index + 1) % about.stories.length].id);
  };

  return (
    <section id="about" aria-labelledby="about-name" data-sky={active} className={styles.about}>
      <div className={styles.stage}>
        <div className={styles.story}>
          <h2 className={styles.name} id="about-name">
            <Image src={mainlogo.logo} alt="TechXetra" width={144} height={144} />
            {about.title}
          </h2>
          <p className={styles.intro}>{about.intro}</p>
          {/* <div role="group" aria-label="Explore TechXetra" className={styles.route}>
            {about.stories.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={id === active}
                aria-controls="about-story" onClick={() => setActive(id)}>
                <span />
                {label}
              </button>
            ))}
          </div> */}
          <div id="about-story" className={styles.copy} aria-live="polite" aria-atomic="true">
            {about.stories.map(({ id, text }) => (
              <p key={id} aria-hidden={id !== active}>{text}</p>
            ))}
          </div>
        </div>

        <div className={styles.landscape}>
          <div className={styles.orbit} aria-hidden="true"><i /><Satellite /></div>
          <button type="button" className={styles.moon} aria-label="Show the next festival story"
            aria-controls="about-story" onClick={next}>
            <span />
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
