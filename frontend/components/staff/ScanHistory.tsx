"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, History, RefreshCw, Search } from "lucide-react";
import { apiRequest } from "@/lib/api-client";

type Scan = {
  id: string;
  ticketId?: string;
  publicId: string;
  attendee: string;
  staff?: string;
  event: string | null;
  context: string;
  verdict: string;
  outcome: string;
  time: number;
};
type Results = { items: Scan[]; hasMore: boolean };

const stamp = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "medium",
});

function verdict(scan: Scan) {
  if (scan.verdict === "ADMITTED") return ["Admitted", "bg-emerald-400/15 text-emerald-200"];
  if (scan.verdict === "REVERSED") return ["Admission reversed", "bg-violet-400/15 text-violet-200"];
  if (scan.verdict === "UNDONE") return ["Undone", "bg-amber-400/15 text-amber-200"];
  if (scan.outcome === "ALREADY_USED") return ["Already used", "bg-amber-400/15 text-amber-200"];
  if (scan.verdict === "REVIEWED") return ["Reviewed", "bg-cyan-400/15 text-cyan-200"];
  return ["Denied", "bg-rose-400/15 text-rose-200"];
}

export default function ScanHistory({ version, admin = false, eventId }: {
  version: number;
  admin?: boolean;
  eventId?: string;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState<Results>();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setBusy(true);
      setFailed(false);
      const params = new URLSearchParams({ search, page: String(page) });
      if (eventId && !admin) params.set("eventId", eventId);
      const path = admin ? "/admin/tickets/scan-history" : "/staff/scan/history";
      try {
        const data = await apiRequest<Results>(`${path}?${params}`, {
          cache: "no-store", signal: controller.signal,
        });
        if (!controller.signal.aborted) setResult(data);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }, search ? 300 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, page, version, refresh, admin, eventId]);

  return (
    <section className={admin ? "tx-glass ticket-record p-5 sm:p-6" : "scan-panel scan-log"} aria-labelledby="scan-history">
      <div className="flex flex-wrap items-center gap-3">
        <span className="tx-gem"><History size={21} /></span>
        <div className="mr-auto">
          <h2 id="scan-history" className="text-lg font-semibold">{admin ? "Scan history" : "My scan history"}</h2>
          <p className="text-xs text-slate-300">{eventId ? "This event · " : ""}Newest first · Times in IST</p>
        </div>
        <label className="tx-search flex w-full items-center gap-2 rounded-2xl px-3 sm:w-72">
          <Search size={16} />
          <input type="search" maxLength={100} value={search} aria-label="Search scan history"
            placeholder={admin ? "Name, ticket code, event or staff" : "Name, ticket code or event"}
            className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none"
            onChange={e => { setSearch(e.target.value); setPage(1); setResult(undefined); }} />
        </label>
        <button type="button" className="tx-action" disabled={busy} onClick={() => setRefresh(n => n + 1)}>
          <RefreshCw size={16} className={busy ? "motion-safe:animate-spin" : ""} /> Refresh
        </button>
      </div>
      <div className="mt-5 divide-y divide-white/10 border-y border-white/10" aria-busy={busy}>
        {failed ? (
          <p role="alert" className="py-6 text-sm text-rose-200">Could not load scans. Try Refresh.</p>
        ) : result?.items.length ? result.items.map(scan => {
          const [label, color] = verdict(scan);
          return (
            <div key={scan.id} className={`grid grid-cols-2 items-center gap-3 py-4 text-sm xl:gap-5 ${admin ? "xl:grid-cols-[1.2fr_1fr_1fr_auto_auto]" : "md:grid-cols-[1.2fr_1fr_1fr_auto]"}`}>
              <div>
                <p className="font-semibold">{scan.attendee}</p>
                <p className="mt-1 font-mono text-xs text-cyan-200">{scan.publicId}</p>
              </div>
              <div>
                <p>{scan.context === "GATE" ? "Festival gate" : scan.event || "Event"}</p>
                {admin && <p className="mt-1 text-xs text-slate-300">By {scan.staff}</p>}
              </div>
              <time className="text-xs text-slate-300">{stamp.format(scan.time)}</time>
              <span className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${color}`}>{label}</span>
              {admin && scan.ticketId && <Link prefetch={false} className="tx-action col-span-2 xl:col-span-1"
                aria-label={`Manage ticket ${scan.publicId}`} href={`/admin/tickets/${scan.ticketId}`}>
                Manage <ArrowUpRight size={15} />
              </Link>}
            </div>
          );
        }) : (
          <p role="status" className="py-8 text-center text-sm text-slate-300">
            {!result ? "Loading scans…" : search ? "No matching scans." : "No scans recorded yet."}
          </p>
        )}
      </div>
      {(page > 1 || result?.hasMore) && (
        <div className="mt-4 flex items-center justify-between gap-2 text-sm">
          <button className="tx-action disabled:opacity-40" disabled={busy || page === 1}
            onClick={() => { setResult(undefined); setPage(page - 1); }}>Previous</button>
          Page {page}
          <button className="tx-action disabled:opacity-40" disabled={busy || !result?.hasMore}
            onClick={() => { setResult(undefined); setPage(page + 1); }}>Next</button>
        </div>
      )}
    </section>
  );
}
