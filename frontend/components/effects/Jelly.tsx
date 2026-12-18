"use client";

import { useEffect, type HTMLAttributes } from "react";
import styles from "./Jelly.module.css";

let activeWord: HTMLElement | null = null;
const backgroundTaps = new WeakMap<HTMLElement, (event: PointerEvent) => void>();

export function isJellyActive(container: HTMLElement) {
  return activeWord !== null && container.contains(activeWord);
}

// The story camera also responds to taps, but only outside the words.
export function onBackgroundTap(area: HTMLElement, handler: (event: PointerEvent) => void) {
  area.setAttribute("data-tap-area", "");
  backgroundTaps.set(area, handler);
  return () => {
    area.removeAttribute("data-tap-area");
    backgroundTaps.delete(area);
  };
}

function listenForGestures() {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const wordAt = (event: PointerEvent) => {
    if (!(event.target instanceof Element)) return null;
    const hit = event.target.closest<HTMLElement>("[data-jelly-word], [data-jelly-trigger]");
    return hit?.hasAttribute("data-jelly-trigger")
      ? hit.querySelector<HTMLElement>("[data-jelly-word]")
      : hit;
  };
  let press: PointerEvent | null = null;
  let hovered: HTMLElement | null = null;
  let lastScroll = -Infinity;
  const clearJelly = () => {
    activeWord?.removeAttribute("data-jelly");
    activeWord = null;
  };
  const bounce = (word: HTMLElement) => {
    if (reduced.matches) return;
    if (activeWord === word) {
      // Replay on click even when the cursor already started a hover.
      for (const animation of word.getAnimations()) animation.currentTime = 0;
      return;
    }
    clearJelly();
    word.setAttribute("data-jelly", "");
    activeWord = word;
  };
  const finishJelly = (event: AnimationEvent) => {
    if (event.target === activeWord) clearJelly();
  };
  const cancelPress = () => { press = null; };
  const onScroll = () => {
    lastScroll = performance.now();
    cancelPress();
    clearJelly();
    hovered = null;
  };
  const onDown = (event: PointerEvent) => {
    press = event.isPrimary && event.button === 0 ? event : null;
  };
  const movedAway = (event: PointerEvent, start: PointerEvent) =>
    event.pointerId !== start.pointerId ||
    Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 8;
  const onMove = (event: PointerEvent) => {
    if (press && movedAway(event, press)) cancelPress();
    if (event.pointerType !== "mouse" || event.buttons || performance.now() - lastScroll < 90) return;
    const word = wordAt(event);
    if (word && word !== hovered) bounce(word);
    hovered = word;
  };
  const onUp = (event: PointerEvent) => {
    const start = press;
    cancelPress();
    if (!start || movedAway(event, start) || event.timeStamp - start.timeStamp > 500) return;
    const word = wordAt(event);
    if (word !== wordAt(start)) return;
    if (word) bounce(word);
    else if (event.target instanceof Element) {
      const area = event.target.closest<HTMLElement>("[data-tap-area]");
      if (area) backgroundTaps.get(area)?.(event);
    }
  };
  const gestures = new AbortController();
  const options = { passive: true, signal: gestures.signal };
  document.addEventListener("pointerdown", onDown, options);
  document.addEventListener("pointermove", onMove, options);
  document.addEventListener("pointerup", onUp, options);
  document.addEventListener("pointercancel", cancelPress, options);
  document.addEventListener("pointerleave", cancelPress, options);
  document.addEventListener("animationend", finishJelly, options);
  document.addEventListener("animationcancel", finishJelly, options);
  window.addEventListener("wheel", onScroll, options);
  window.addEventListener("scroll", onScroll, options);

  return () => {
    gestures.abort();
    clearJelly();
  };
}

// Share a single set of passive listeners across all mounted words.
let instances = 0;
let stopListening: (() => void) | undefined;

type JellyProps = HTMLAttributes<HTMLElement> & {
  as?: "span" | "div";
  disabled?: boolean;
  compact?: boolean;
};

export default function Jelly({ as: Tag = "span", disabled, compact, className = "", ...props }: JellyProps) {
  useEffect(() => {
    if (disabled) return;
    if (++instances === 1) stopListening = listenForGestures();
    return () => {
      if (--instances === 0) {
        stopListening?.();
        stopListening = undefined;
      }
    };
  }, [disabled]);

  if (disabled) return <Tag className={className} {...props} />;
  return <Tag data-jelly-word={compact ? "compact" : ""} className={styles.word + " " + className} {...props} />;
}
