import { displayStatus } from "@/lib/event-availability";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin, Pencil, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import type { AdminEvent } from "@/types/api";

type Props = {
  events: AdminEvent[];
  loading: boolean;
  onCreate: () => void;
  onRefresh: () => void;
  onEdit: (event: AdminEvent) => void;
  onDelete: (event: AdminEvent) => void;
};

export default function LeadEvents({ events, loading, onRefresh, onCreate, onEdit, onDelete }: Props) {
  const [query, setQuery] = useState("");
  const [day, setDay] = useState("");
  const [status, setStatus] = useState("");
  const days = [...new Set(events.map(event => event.festDay).filter(Boolean))].sort();
  const term = query.trim().toLowerCase();
  const visible = events.filter(event =>
    (!day || String(event.festDay) === day) && (!status || status === displayStatus(event)) &&
    [event.title, event.venue, event.slug, event.category].some(value => value?.toLowerCase().includes(term))
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[.18em] text-cyan-200">TechXetra · Event lead</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Festival events</h1>
        </div>
        <div className="flex gap-3">
          <button className="lead-button" disabled={loading} onClick={onRefresh}>
            <RefreshCw size={16} className={loading ? "motion-safe:animate-spin" : ""} /> Refresh
          </button>
          <button className="lead-button lead-primary" onClick={onCreate}><Plus size={18} /> Add event</button>
        </div>
      </header>

      <div className="lead-tools flex flex-wrap items-center gap-3">
        <label className="flex min-w-0 basis-full items-center gap-3 px-3 sm:flex-1">
          <Search size={18} className="text-cyan-200" />
          <input type="search" aria-label="Search events" value={query} placeholder="Search events, categories or venues"
            onChange={e => setQuery(e.target.value)} className="min-w-0 flex-1 bg-transparent py-3 text-sm" />
        </label>
        <select aria-label="Festival day" value={day} onChange={e => setDay(e.target.value)}>
          <option value="">All days</option>
          {days.map(d => <option key={d} value={d}>Day {d}</option>)}
        </select>
        <select aria-label="Event status" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {["Open", "Draft", "Full", "Closed", "Completed", "Cancelled"].map(s =>
            <option key={s} value={s.toUpperCase()}>{s === "Full" ? "Slots full" : s}</option>)}
        </select>
      </div>

      <p role="status" className="text-sm text-slate-300">
        {loading ? "Loading events…" : !events.length ? "No events yet. Add the first event above."
          : !visible.length ? "No events match these filters." : `Showing ${visible.length} of ${events.length} events`}
      </p>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {visible.map(event => (
          <article key={event.id} className="lead-card">
            <div className="flex items-center justify-between gap-3">
              <span className="lead-day"><CalendarDays size={18} /> Day {event.festDay}</span>
              <span className="lead-status" data-status={displayStatus(event)}>{displayStatus(event) === "FULL" ? "Slots full" : event.status}</span>
            </div>
            <p className="mt-6 text-xs font-medium tracking-wider text-slate-300">
              {event.category.replaceAll("_", " ")} · {event.isTeam ? "TEAM" : "SOLO"}
            </p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight">{event.title}</h2>
            <p className="mt-2 flex items-center gap-2 text-sm text-slate-300">
              <MapPin className="shrink-0" size={15} /> {event.venue || "Venue pending"}
            </p>
            <div className="mt-auto pt-6">
              <div className="flex justify-between gap-3 text-xs text-slate-300">
                <span>Capacity used</span>
                <span>{event.seats_taken} / {event.capacity ?? "Unlimited"}</span>
              </div>
              <div className="my-3 h-2 overflow-hidden rounded-full bg-black/25">
                <div className="lead-fill" style={{ width: event.capacity ? Math.min(100, event.seats_taken / event.capacity * 100) + "%" : "0%" }} />
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link className="lead-button lead-primary flex-1" href={`/staff/events/${event.id}`}>Open <ArrowUpRight size={16} /></Link>
                <button className="lead-button flex-1" onClick={() => onEdit(event)}><Pencil size={15} /> Edit</button>
                <button className="lead-button lead-delete" aria-label={`Delete ${event.title}`} title="Delete or cancel event"
                  onClick={() => onDelete(event)}><Trash2 size={17} /></button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
