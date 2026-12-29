"use client";

import { registrationNotice } from "@/lib/event-availability";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import ExploreButton from "@/components/ui/ExploreButton";
import SectionTitle from "@/components/ui/SectionTitle";
import { participantApi } from "@/services/participant-api";
import type { EventItem } from "@/types/api";
import styles from "./Workshops.module.css";

type WorkshopPhotos = Record<"front" | "back", { src?: string; alt: string }>;

export default function Workshops({ workshopPhotos }: { workshopPhotos: WorkshopPhotos }) {
  const [front, setFront] = useState<keyof typeof workshopPhotos | null>(null);
  const [sessions, setSessions] = useState<EventItem[] | null>(null);
  useEffect(() => {
    let live = true;
    participantApi.events.list({ category: "WORKSHOP", limit: 3 })
      .then(({ events }) => {
        if (live) setSessions(events.filter(event => event.category === "WORKSHOP").slice(0, 3));
      })
      .catch(() => { if (live) setSessions(null); });
    return () => { live = false; };
  }, []);

  return (
    <section className={styles.section} aria-label="Workshops">
      <div className={styles.inner}>
        <div className={styles.stack} data-swapped={front !== null}>
          {Object.entries(workshopPhotos).map(([position, { src, alt }]) => (
            <div key={position} className={styles.photo} data-front={position === (front ?? "front")} data-photo={position}>
              {src ? (
                <Image src={src} alt={alt} fill unoptimized className="object-cover" />
              ) : (
                <div className={styles.placeholder} aria-hidden="true" />
              )}
            </div>
          ))}
          <button
            type="button"
            className={styles.swap}
            aria-label="Bring the back workshop photo to the front"
            onClick={() => setFront(current => current === "back" ? "front" : "back")}
          />
        </div>
        <div className={styles.content}>
          <SectionTitle interactive title="Workshops" />
          <p>Pick up a new skill and put it to work alongside other students at TechXetra.</p>
          {sessions?.map(session => (
            <Link key={session.id} className={styles.row} href={`/events/${encodeURIComponent(session.slug || session.id)}`}>
              {session.title}{registrationNotice(session) && " · " + registrationNotice(session)} <ArrowUpRight size={18} />
            </Link>
          ))}
          {sessions?.length === 0 && <small>Workshop dates and details will appear here once announced.</small>}
          <ExploreButton className={styles.cta} href="/events?view=directory&category=WORKSHOP">
            Explore Workshops
          </ExploreButton>
        </div>
      </div>
    </section>
  );
}
