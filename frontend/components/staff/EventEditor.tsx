"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import {
  ArrowLeft, ArrowRight, CalendarDays, ClipboardList, Gamepad2, IndianRupee,
  Loader2, MapPin, Ticket, Users, X,
} from "lucide-react";
import styles from "./EventEditor.module.css";

const sections = [
  { id: "BASIC", label: "Details", icon: Ticket },
  { id: "SCHEDULE", label: "Schedule", icon: CalendarDays },
  { id: "PRICING", label: "Entry", icon: IndianRupee },
  { id: "ESPORTS", label: "Scoring", icon: Gamepad2 },
  { id: "FORM", label: "Questions", icon: ClipboardList },
] as const;

type Section = typeof sections[number]["id"];
type Preview = {
  title: string;
  poster: string;
  category: string;
  status: string;
  day: number;
  start: string;
  venue: string;
  fee: string;
  format: string;
  capacity: string;
};

function EventTicket({ event }: { event: Preview }) {
  const [failed, setFailed] = useState("");
  const poster = event.poster.trim();
  const showPoster = /^https?:\/\//i.test(poster) && poster !== failed;
  return (
    <aside className={styles.preview} data-lenis-prevent aria-label="Live event preview">
      <p className={styles.caption}>Live preview</p>
      <div className={styles.ticket}>
        <div className={styles.art}>
          {showPoster && (
            <Image unoptimized fill src={poster} alt="Event poster" className="object-cover"
              onError={() => setFailed(poster)} />
          )}
          <span>{event.category === "E_SPORTS" ? "E-sports" : event.category.toLowerCase()}</span>
        </div>
        <div className={styles.summary}>
          <strong>{event.title.trim() || "Your event"}</strong>
          <p><CalendarDays /> Day {event.day}{event.start && " · " + new Date(event.start).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</p>
          <p><MapPin /> {event.venue.trim() || "Venue to be decided"}</p>
          <p><Users /> {event.format} · {event.capacity}</p>
        </div>
        <div className={styles.stub}>
          <b>{event.fee}</b><span>{event.status.toLowerCase()}</span>
        </div>
      </div>
      {poster && failed === poster && <p className="mt-3 text-sm text-amber-200">Couldn’t load the poster. Check the image URL.</p>}
    </aside>
  );
}

type Props = {
  event: Preview;
  creating: boolean;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (e: FormEvent<HTMLFormElement>) => void;
  panels: Record<Section, ReactNode>;
};

export default function EventEditor({ event, creating, busy, error, onClose, onSave, panels }: Props) {
  const [active, setActive] = useState<Section>("BASIC");
  const [preview, setPreview] = useState(false);
  const [problem, setProblem] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const tabs = sections.filter(s => s.id !== "ESPORTS" || event.category === "E_SPORTS");
  const index = tabs.findIndex(s => s.id === active);
  const next = tabs[index + 1];

  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  function navigate(section: Section) {
    setPreview(false);
    setActive(section);
    setProblem("");
    if (scroll.current) scroll.current.scrollTop = 0;
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const field = (id: string) => form.querySelector<HTMLInputElement>("#ev-" + id)!;
    const start = field("starts");
    const end = field("ends");
    end.setCustomValidity(start.value && end.value && end.value <= start.value
      ? "Choose an end time after the start time." : "");
    for (const id of ["title", "slug"]) {
      const input = field(id);
      input.setCustomValidity(input.value.trim() ? "" : id === "title" ? "Enter an event title." : "Enter a page address.");
    }
    // Keep hidden sections mounted so their constraints are checked on every save.
    // Answers entered in the questionnaire preview are not part of the event.
    const invalid = form.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
      "[data-section]:not([data-section=FORM]) :is(input, select, textarea):invalid",
    );
    if (invalid) {
      const section = invalid.closest<HTMLElement>("[data-section]")?.dataset.section as Section;
      navigate(section);
      const label = invalid.labels?.[0]?.textContent?.replace("*", "").trim();
      setProblem(label ? label + " — " + invalid.validationMessage : invalid.validationMessage);
      requestAnimationFrame(() => invalid.focus());
      return;
    }
    setProblem("");
    onSave(e);
  }

  return (
    <dialog ref={dialog} className={styles.editor} aria-labelledby="event-editor-title"
      onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}>
      <form noValidate aria-busy={busy} onSubmit={submit} onInput={() => { if (problem) setProblem(""); }}>
        <header className={styles.header}>
          <div className={styles.badge}><Ticket size={25} /></div>
          <h2 id="event-editor-title">{creating ? "Create an event" : "Edit event"}</h2>
          <button type="button" className={styles.toggle} aria-expanded={preview} onClick={() => setPreview(!preview)}>{preview ? "Form" : "Preview"}</button>
          <button type="button" disabled={busy} aria-label="Close event editor" onClick={onClose}><X size={19} /></button>
        </header>
        <div className={styles.layout} data-preview={preview}>
          <div className={styles.workspace}>
            <div role="group" aria-label="Event sections" className={styles.tabs}>
              {tabs.map(({ id, label, icon: Icon }) => (
                <button type="button" key={id} disabled={busy} aria-pressed={active === id}
                  onClick={() => navigate(id)}>
                  <Icon size={17} />{label}
                </button>
              ))}
            </div>
            {(problem || error) && <div className={styles.alert} role="alert">{problem || error}</div>}
            <div ref={scroll} className={styles.fields} data-lenis-prevent inert={busy}>
              {tabs.map(({ id, label }) => (
                <div key={id} data-section={id} hidden={active !== id} role="group" aria-label={label}>
                  {panels[id]}
                </div>
              ))}
            </div>
          </div>
          <EventTicket event={event} />
        </div>
        <footer className={styles.actions}>
          <button type="button" disabled={busy} onClick={() => index ? navigate(tabs[index - 1].id) : onClose()}>
            {index ? <><ArrowLeft size={16} /> Back</> : "Cancel"}
          </button>
          {next && <button type="button" disabled={busy} onClick={() => navigate(next.id)}>
            Next <ArrowRight size={16} />
          </button>}
          <button type="submit" disabled={busy}>
            {busy && <Loader2 size={16} className="animate-spin" />}
            {busy ? "Saving…" : creating ? "Create event" : "Save changes"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
