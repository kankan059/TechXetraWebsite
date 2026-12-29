"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { scheduleDate, scheduleTime } from "@/data/schedule";
import type { Programme, ScheduleEntry, ScheduleInput } from "@/data/schedule";
import { scheduleApi } from "@/services/schedule-api";
import type { AdminEvent } from "@/types/api";

const input = "mt-1.5 block w-full min-w-0 rounded-lg border border-white/15 bg-[#101827] p-2.5 text-sm text-white outline-none [color-scheme:dark] focus:border-cyan-300";
const primary = "rounded-lg bg-[#55DFFF] px-4 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-50";
const secondary = "rounded-lg border border-white/15 px-3 py-2 text-sm text-slate-200 hover:border-cyan-300 disabled:opacity-50";

function blank(dayNumber: number): ScheduleInput {
  return { dayNumber, title: "", category: "", description: "", venue: "", startTime: "", endTime: "", confirmed: false };
}

export default function ScheduleManager({ events }: { events: AdminEvent[] }) {
  const [programme, setProgramme] = useState<Programme | null>(null);
  const [day, setDay] = useState(1);
  const [draft, setDraft] = useState(blank(1));
  const [editing, setEditing] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  async function refresh() {
    setError("");
    setBusy(true);
    try {
      const data = await scheduleApi.list();
      setProgramme(data);
      setDay(previous => data.days.some(d => d.dayNumber === previous) ? previous : data.days[0]?.dayNumber ?? 1);
    } catch {
      setError("Could not load the schedule. Please refresh.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    scheduleApi.list(controller.signal).then(data => {
      setProgramme(data);
      setDay(data.days[0]?.dayNumber ?? 1);
    }).catch(() => {
      if (!controller.signal.aborted) setError("Could not load the schedule. Please refresh.");
    });
    return () => controller.abort();
  }, []);

  function open(entry?: ScheduleEntry, copy = false) {
    setNotice("");
    setError("");
    setEditing(copy ? undefined : entry?.id);
    setDraft(entry ? {
      eventId: entry.eventId, dayNumber: entry.dayNumber, title: entry.title, category: entry.category,
      description: entry.description, venue: entry.venue,
      startTime: entry.startTime.slice(0, 5), endTime: entry.endTime.slice(0, 5),
      confirmed: !copy && entry.confirmed,
    } : blank(day));
    dialog.current?.showModal();
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (draft.startTime >= draft.endTime) {
      setError("End time must be later than start time on the same day.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { eventSync } = await scheduleApi.save(draft, editing);
      dialog.current?.close();
      setDay(draft.dayNumber);
      const messages: Record<string, string> = {
        synced: "Manage Events timing updated too.",
        unlinked: "No matching catalogue event. Only the schedule changed.",
        ambiguous: "Multiple events match. Select a linked event before editing the time.",
        secondary: "Extra slot saved. The main event time is unchanged.",
      };
      setNotice("Schedule saved. " + (messages[eventSync ?? ""] ?? "The change is public."));
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this slot.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(entry: ScheduleEntry) {
    if (!window.confirm(`Remove ${entry.title} at ${scheduleTime(entry.startTime)} on Day ${entry.dayNumber} from the public schedule? This keeps the event and registrations.`)) return;
    setNotice("");
    setBusy(true);
    try {
      await scheduleApi.remove(entry.id);
      setNotice("Slot removed from the schedule.");
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not remove this slot.");
    } finally {
      setBusy(false);
    }
  }

  const slots = programme?.entries.filter(entry => entry.dayNumber === day) ?? [];
  const categories = new Set([...(programme?.entries ?? []), ...events].map(e => e.category));

  return (
    <section className="space-y-5 text-white">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Festival schedule</h2>
          <p className="mt-1 text-sm text-slate-400">All times in IST. Schedule changes are public and do not change registrations.</p>
        </div>
        <div className="flex gap-2">
          <button className={secondary} disabled={busy} onClick={refresh}>Refresh</button>
          <button className={primary} disabled={busy || !programme?.days.length} onClick={() => open()}>+ Add slot</button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {programme?.days.map(d => (
          <button key={d.dayNumber} aria-pressed={day === d.dayNumber} onClick={() => setDay(d.dayNumber)}
            className={secondary + " aria-pressed:border-cyan-300 aria-pressed:bg-cyan-300/10 aria-pressed:text-cyan-200"}>
            Day {d.dayNumber} · {scheduleDate(d.date)}
          </button>
        ))}
      </div>
      {notice && <p role="status" className="text-sm text-emerald-300">{notice}</p>}
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      {!programme && !error && <p>Loading schedule…</p>}
      {programme && <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-slate-950/40">
        {!slots.length && <p className="p-6 text-slate-400">No slots for this day.</p>}
        {slots.map(entry => (
          <div key={entry.id} className="grid items-center gap-3 p-4 lg:grid-cols-[13rem_1fr_auto]">
            <div className="text-sm font-medium tabular-nums">
              {scheduleTime(entry.startTime)} – {scheduleTime(entry.endTime)}
              <p className={entry.confirmed ? "text-xs text-emerald-300" : "text-xs text-amber-200"}>
                {entry.confirmed ? "Confirmed" : "Approximate"}
              </p>
            </div>
            <div className="min-w-0 break-words">
              <h3 className="font-semibold">{entry.title}</h3>
              <p className="text-sm text-slate-400">{entry.category} · {entry.venue}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button disabled={busy} className={secondary} onClick={() => open(entry)}>Edit</button>
              <button disabled={busy} className={secondary} onClick={() => open(entry, true)}>Copy</button>
              <button disabled={busy} className="px-2 text-sm text-red-300" onClick={() => remove(entry)}>Remove</button>
            </div>
          </div>
        ))}
      </div>}
      <dialog ref={dialog} aria-labelledby="slot-heading" data-lenis-prevent
        onCancel={e => { if (busy) e.preventDefault(); }}
        onClose={() => { if (!busy) setError(""); }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[min(92vw,560px)] overflow-y-auto rounded-2xl border border-white/15 bg-[#080f20] p-5 text-white backdrop:bg-black/75 sm:p-7">
        <form onSubmit={save} className="space-y-4 text-sm">
          <h3 id="slot-heading" className="text-xl font-bold">{editing ? "Edit slot" : "Add schedule slot"}</h3>
          {events.length > 0 && <label className="block">Link event for time sync (optional)
            <select className={input} value={draft.eventId ?? ""} onChange={e => {
              const item = events.find(event => event.id === e.target.value);
              if (!item || editing) setDraft({ ...draft, eventId: item?.id ?? null });
              else setDraft({ ...draft, eventId: item.id, title: item.title.slice(0, 160), category: item.category,
                description: (item.shortDescription || item.description || "").slice(0, 1500),
                venue: (item.venue || "").slice(0, 180) });
            }}>
              <option value="">Auto-match by title</option>
              {events.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
          </label>}
          <label className="block">Event title
            <input className={input} required maxLength={160} value={draft.title} onChange={e => setDraft({...draft, title:e.target.value})} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>Festival date
              <select className={input} value={draft.dayNumber} onChange={e => setDraft({...draft, dayNumber:Number(e.target.value)})}>
                {programme?.days.map(d => <option key={d.dayNumber} value={d.dayNumber}>{scheduleDate(d.date)}</option>)}
              </select>
            </label>
            <label>Category
              <input list="schedule-categories" className={input} required maxLength={80} placeholder="Choose or type a category"
                value={draft.category} onChange={e => setDraft({...draft, category:e.target.value})} />
              <datalist id="schedule-categories">{Array.from(categories).map(c => <option key={c} value={c} />)}</datalist>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label>Start (IST)
              <input className={input} type="time" required value={draft.startTime} onChange={e => setDraft({...draft, startTime:e.target.value})} />
            </label>
            <label>End (IST)
              <input className={input} type="time" required value={draft.endTime} onChange={e => setDraft({...draft, endTime:e.target.value})} />
            </label>
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={draft.confirmed} onChange={e => setDraft({...draft, confirmed:e.target.checked})} />
            Timing confirmed
          </label>
          <label className="block">Venue
            <input className={input} maxLength={180} placeholder="TBA" value={draft.venue} onChange={e => setDraft({...draft, venue:e.target.value})} />
          </label>
          <label className="block">Description
            <textarea rows={3} maxLength={1500} className={input} value={draft.description} onChange={e => setDraft({...draft, description:e.target.value})} />
          </label>
          {error && <p role="alert" className="text-red-300">{error}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" disabled={busy} className={secondary} onClick={() => dialog.current?.close()}>Cancel</button>
            <button disabled={busy || !draft.title.trim() || !draft.category.trim()} className={primary}>{busy ? "Saving…" : "Save slot"}</button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
