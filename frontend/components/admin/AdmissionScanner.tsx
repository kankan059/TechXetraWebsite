"use client";

import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from "react";
import Link from "next/link";
import { Camera, CheckCircle2, LoaderCircle } from "lucide-react";
import { ApiError } from "@/lib/api-client";
import { staffApi } from "@/services/staff-api";
import type { ScanLookupResult } from "@/types/api";
import TicketQrScanner from "./TicketQrScanner";

export type ScannerActions = { inspect: (token: string) => void; open: () => void };
type Review = { token: string; data: ScanLookupResult };
type Props = { eventId?: string; admin?: boolean; onStart?: () => void; onRecorded?: () => void };
const button = "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-4 text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-50";

const AdmissionScanner = forwardRef<ScannerActions, Props>(function AdmissionScanner(
  { eventId, admin, onStart, onRecorded }, ref,
) {
  const [gateOnly, setGateOnly] = useState(false);
  const [camera, setCamera] = useState(false);
  const [review, setReview] = useState<Review>();
  const [last, setLast] = useState<Review>();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [checked, setChecked] = useState(false);
  const [manual, setManual] = useState("");
  const [previous, setPrevious] = useState("");
  const lock = useRef(false);

  const open = useCallback(() => {
    if (lock.current) return;
    onStart?.();
    setReview(undefined);
    setError("");
    setManual("");
    setCamera(true);
  }, [onStart]);

  const inspect = useCallback(async (value: string) => {
    const token = value.trim();
    if (lock.current || !token) return;
    lock.current = true;
    onStart?.();
    setCamera(false);
    setManual("");
    setPrevious(token);
    setReview(undefined);
    setChecked(false);
    setError("");
    setBusy("Looking up ticket...");
    try {
      const data = await staffApi.scan.lookup({
        qrToken: token, context: eventId ? "EVENT" : gateOnly ? "GATE" : "AUTO", eventId,
      });
      setReview({ token, data });
      if (data.ticketId) onRecorded?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load ticket.");
    } finally {
      lock.current = false;
      setBusy("");
    }
  }, [eventId, gateOnly, onStart, onRecorded]);

  useImperativeHandle(ref, () => ({ inspect, open }), [inspect, open]);

  async function accept() {
    if (!review || lock.current) return;
    const { data, token } = review;
    if (!data.canAdmit || !data.context || !data.attendee || (data.requiresIdCheck && !checked)) return;
    lock.current = true;
    setBusy("Verifying...");
    setError("");
    try {
      const result = await staffApi.scan.admit({
        qrToken: token, context: data.context, eventId: data.eventId ?? undefined, studentIdChecked: checked,
      });
      if (!result.admitted) throw new Error("Check-in unconfirmed. Scan again to check.");
      onRecorded?.();
      setLast({ token, data: { ...data, canAdmit: false, outcome: "ALREADY_USED", checkedInAt: result.admittedAt } });
      setReview(undefined);
      setCamera(true);
    } catch (e) {
      if (e instanceof ApiError && e.code === "TICKET_ALREADY_USED") {
        lock.current = false;
        await inspect(token);
      } else {
        setError(e instanceof Error ? e.message : "Check-in unconfirmed. Scan again to check.");
      }
    } finally {
      lock.current = false;
      setBusy("");
    }
  }

  const data = review?.data;
  const person = data?.attendee;
  const used = data?.outcome === "ALREADY_USED";
  return (
    <div className="admission-controls mt-5 space-y-3 text-sm text-slate-200">
      {!eventId && !review && !busy && !camera && (
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" className="size-5" checked={gateOnly}
            onChange={e => { setGateOnly(e.target.checked); setLast(undefined); }} />
          Gate passes only
        </label>
      )}
      {camera && gateOnly && <p className="text-cyan-300">Gate passes only</p>}
      {last && !review && !busy && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-400/10 p-3 text-emerald-200">
          <span className="flex items-center gap-2"><CheckCircle2 size={18}/>Verified · {last.data.attendee?.name}</span>
          <button type="button" className="underline" onClick={() => void inspect(last.token)}>Review last</button>
        </div>
      )}
      {busy && <p role="status" className="flex items-center gap-2"><LoaderCircle className="animate-spin" size={18}/>{busy}</p>}
      {error && <p role="alert" className="rounded-xl bg-red-400/10 p-3 text-red-200">{error}</p>}
      {camera && <TicketQrScanner previousToken={previous} onDetected={inspect} onClose={() => setCamera(false)} />}
      {data && (
        <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-4" aria-live="polite">
          <h3 className={used ? "font-bold text-amber-300" : data.canAdmit ? "font-bold text-cyan-300" : "font-bold text-red-300"}>
            {used ? "Already verified" : data.canAdmit ? "Review before entry" : data.reason || "Cannot verify this pass"}
          </h3>
          {data.checkedInAt && <p>Verified on {new Date(data.checkedInAt).toLocaleString("en-IN")}</p>}
          {person && <div className="space-y-1 break-words">
            <p className="text-xl font-semibold text-white">{person.name}</p>
            <p>{data.eventTitle || (data.context === "GATE" ? "Festival gate" : "Event pass")} · {data.ticketTier}</p>
            <p className="font-mono text-xs text-slate-400">{data.ticketPublicId}</p>
            <p>{[person.institutionName, person.institutionId].filter(Boolean).join(" · ")}</p>
            <p>{person.email}</p><p>{person.phone}</p>
          </div>}
          {admin && data.ticketId && <Link className="inline-block text-cyan-300 underline" href={`/admin/tickets/${data.ticketId}`}>Manage ticket</Link>}
          {data.canAdmit && person && !used && <>
            {data.requiresIdCheck && <label className="flex min-h-11 items-center gap-3">
              <input type="checkbox" className="size-5" checked={checked} disabled={!!busy} onChange={e => setChecked(e.target.checked)} />
              I checked the physical student ID
            </label>}
            <button type="button" disabled={!!busy || !data.context || (data.requiresIdCheck && !checked)}
              className="min-h-12 w-full rounded-xl bg-[#55DFFF] font-bold text-black disabled:opacity-40"
              onClick={accept}>Accept &amp; verify</button>
          </>}
        </div>
      )}
      {!camera && !busy && <>
        <button type="button" className={button} onClick={open}><Camera size={18}/>{review || error || last ? "Scan another" : "Open camera scanner"}</button>
        {!admin && !review && <form className="flex gap-2" onSubmit={e => { e.preventDefault(); void inspect(manual); }}>
          <input className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/20 px-3" aria-label="Ticket QR token" placeholder="Paste QR token" value={manual} onChange={e => setManual(e.target.value)} />
          <button className="min-h-11 px-3 text-cyan-300" disabled={!manual.trim()}>Look up</button>
        </form>}
      </>}
    </div>
  );
});

export default AdmissionScanner;
