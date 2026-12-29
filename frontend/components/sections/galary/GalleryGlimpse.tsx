"use client";

import Image from "next/image";
import ExploreButton from "@/components/ui/ExploreButton";
import { useRef, useState } from "react";
import SectionTitle from "@/components/ui/SectionTitle";
import styles from "./GalleryGlimpse.module.css";

type Photo = { src: string; alt: string };

export default function GalleryGlimpse({ photos }: { photos: Photo[] }) {
  const [current, setCurrent] = useState(0);
  const start = useRef<number | null>(null);
  const swiped = useRef(false);
  const count = photos.length;
  if (!count) return null;
  const move = (step: number) => setCurrent(i => (i + step + count) % count);

  return (
    <section aria-label="Festival gallery" className={styles.gallery}>
      <SectionTitle interactive title="Gallery" align="center" />
      <div className={styles.fan}
        onPointerDown={e => {
          start.current = e.clientX;
          swiped.current = false;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerCancel={() => { start.current = null; }}
        onPointerUp={e => {
          if (start.current === null) return;
          const delta = e.clientX - start.current;
          start.current = null;
          if (Math.abs(delta) > 35) {
            swiped.current = true;
            move(delta < 0 ? 1 : -1);
          }
        }}
      >
        {photos.map(({ src, alt }, i) => {
          const half = Math.floor(count / 2);
          const offset = (i - current + count + half) % count - half;
          return (
            <button key={src} type="button" className={styles.photo}
              data-slot={Math.max(-3, Math.min(3, offset))}
              aria-label={offset === 0 ? alt : "Show " + alt}
              aria-hidden={Math.abs(offset) > 2}
              tabIndex={-1}
              onClick={event => {
                if (swiped.current) return;
                if (offset) return move(offset);
                if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
                event.currentTarget.firstElementChild?.animate([
                  { scale: "1" }, { scale: "1.08 .9" }, { scale: ".94 1.07" },
                  { scale: "1.035 .97" }, { scale: ".99 1.015" }, { scale: "1" },
                ], { duration: 560, easing: "ease-out" });
              }}>
              <span>
                <Image src={src} width={640} height={480} unoptimized alt={alt} draggable={false} />
              </span>
            </button>
          );
        })}
      </div>
      <div className={styles.controls}>
        <button type="button" onClick={() => move(-1)} aria-label="Previous photo">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7" /></svg>
        </button>
        <ExploreButton href="/gallery">Explore Gallery</ExploreButton>
        <button type="button" onClick={() => move(1)} aria-label="Next photo">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7" /></svg>
        </button>
        <span className="sr-only" aria-live="polite">{photos[current].alt}</span>
      </div>
    </section>
  );
}
