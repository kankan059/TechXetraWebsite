"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  ChevronDown,
  Sparkle,
  Star,
  X,
  ArrowRight,
  ShieldAlert,
  History,
  RotateCw,
  Undo2,
  AlertCircle,
  Camera,
  QrCode,
  Clock3,
  ExternalLink,
  LoaderCircle,
  UserRound,
} from "lucide-react";
import AdmissionScanner, { type ScannerActions } from "@/components/admin/AdmissionScanner";
import { adminApi } from "@/services/admin-api";
import "./tickets.css";
import ScanHistory from "@/components/staff/ScanHistory";
import type { AdminTicket } from "@/types/api";

type TicketReviewData = AdminTicket & {
  itemType?: AdminTicket["ticket_type"];
  eventCheckedInAt?: number | null;
};

type TicketReview = {
  ticket: TicketReviewData;
};

function parseTicketInput(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return { ticketId: "", scannedToken: null };

  if (trimmed.startsWith("tx1")) {
    const parts = trimmed.split(".");
    if (
      parts.length !== 4 ||
      parts[0] !== "tx1" ||
      !parts[1] ||
      !parts[2] ||
      !parts[3]
    ) {
      throw new Error("This QR code is not a valid TechXetra ticket.");
    }
    return { ticketId: parts[1], scannedToken: trimmed };
  }

  return { ticketId: trimmed, scannedToken: null };
}

export default function AdminTicketsSearchPage() {
  const router = useRouter();
  const [ticketIdInput, setTicketIdInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const scanner = useRef<ScannerActions>(null);
  const [historyVersion, setHistoryVersion] = useState(0);
  const refreshHistory = useCallback(() => setHistoryVersion(n => n + 1), []);
  const [loadingTicket, setLoadingTicket] = useState(false);
  const [ticketReview, setTicketReview] = useState<TicketReview | null>(null);

  const loadTicket = useCallback(
    async (value: string) => {
      setTicketReview(null);
      setError(null);
      try {
        const { ticketId, scannedToken } = parseTicketInput(value);
        if (scannedToken) {
          scanner.current?.inspect(scannedToken);
          setTicketIdInput("");
          return;
        }
        if (!ticketId) {
          setError("Enter a ticket ID or scan a ticket QR code.");
          return;
        }
        setLoadingTicket(true);
        const ticket = (await adminApi.tickets.get(ticketId)) as TicketReviewData;
        setTicketReview({ ticket });
      } catch (inspectionError: unknown) {
        setError(
          inspectionError instanceof Error
            ? inspectionError.message
            : "Could not read that ticket.",
        );
      } finally {
        setLoadingTicket(false);
      }
    },
    [],
  );

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void loadTicket(ticketIdInput);
  };

  const clearSearch = useCallback(() => {
    setTicketReview(null);
    setError(null);
    setTicketIdInput("");
  }, []);

  const reviewedTicket = ticketReview?.ticket;
  const ticketType =
    reviewedTicket?.ticket_type ??
    reviewedTicket?.ticketType ??
    reviewedTicket?.itemType ??
    "Ticket";
  const attendeeName = reviewedTicket?.beneficiary?.name || "Attendee";
  const attendeeEmail = reviewedTicket?.beneficiary?.email;
  const eventTitle = reviewedTicket?.event?.title;
  const checkedInAt =
    reviewedTicket?.event_checked_in_at ??
    reviewedTicket?.eventCheckedInAt ??
    null;

  return (
    <div className="tx-tickets space-y-6">
      <div className="ticket-banner">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Tickets &amp; check-in</h1>
          <p className="mt-2 text-sm text-slate-300">Find a pass or scan a QR code to review entry.</p>
        </div>
        <div className="ticket-art" aria-hidden="true">
          <Sparkle size={22} fill="currentColor" />
          <span><Star size={31} fill="currentColor" /></span>
          <Sparkle size={14} fill="currentColor" />
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="tx-glass ticket-panel p-5 sm:p-7">
          <div className="flex items-center gap-4">
            <div className="tx-gem"><Search size={24} /></div>
            <div>
              <h2 className="text-lg font-semibold text-white">Ticket lookup</h2>
              <p className="mt-1 text-sm text-slate-300">
                Enter an ID or paste a full QR token.
              </p>
            </div>
          </div>

          <form onSubmit={handleSearch} className="mt-6 space-y-4">
            <label htmlFor="ticket-lookup" className="sr-only">
              Ticket ID or QR token
            </label>
            <div className="relative">
              <input
                id="ticket-lookup"
                type="text"
                value={ticketIdInput}
                onChange={(e) => {
                  setTicketIdInput(e.target.value);
                  setError(null);
                }}
                placeholder="Ticket ID or QR token" spellCheck={false}
                autoComplete="off"
                disabled={loadingTicket}
                className="ticket-input"
              />
              {ticketIdInput && !loadingTicket && (
                <button type="button" aria-label="Clear ticket lookup"
                  className="absolute right-1 top-1 grid size-11 place-items-center rounded-full text-slate-300 hover:bg-white/10"
                  onClick={() => {
                    clearSearch();
                    document.getElementById("ticket-lookup")?.focus();
                  }}>
                  <X size={18} />
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={loadingTicket || !ticketIdInput.trim()}
              className="tx-action tx-primary min-h-12 w-full disabled:cursor-not-allowed"
            >
              {loadingTicket ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  Checking ticket...
                </>
              ) : (
                <>
                  Load ticket
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="ticket-note">
            An ID opens the record. Only a QR token can verify the pass.
          </p>
          {error && (
            <div role="alert" className="mt-4 flex gap-2 rounded-2xl border border-red-300/20 bg-red-400/10 p-4 text-sm text-red-200">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </section>

        <section className="tx-glass ticket-panel ticket-camera p-5 sm:p-7">
          <div className="flex items-center gap-4">
            <div className="tx-gem"><QrCode size={24} /></div>
            <div>
              <h2 className="text-lg font-semibold text-white">Scan ticket QR</h2>
              <p className="mt-1 text-sm text-slate-300">Review the attendee before accepting entry.</p>
            </div>
          </div>

          <AdmissionScanner ref={scanner} admin onStart={clearSearch} onRecorded={refreshHistory} />

          <p className="ticket-note">
            Camera access is requested only when you start scanning.
          </p>
        </section>
      </div>

      {ticketReview && reviewedTicket && (
        <section
          aria-live="polite"
          className="tx-glass ticket-record overflow-hidden"
        >
          <div className="border-b border-white/10 p-5">
            <h2 className="text-lg font-semibold text-white">Ticket record loaded</h2>
            <p className="mt-1 text-sm text-slate-300">ID lookup only. Scan the QR to review entry.</p>
          </div>

          <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
              <p className="text-xs text-slate-400">Attendee</p>
              <p className="mt-1 flex items-center gap-2 font-semibold text-white">
                <UserRound className="h-4 w-4 text-[#55DFFF]" />
                {attendeeName}
              </p>
              {attendeeEmail && (
                <p className="mt-1 break-all text-xs text-slate-400">
                  {attendeeEmail}
                </p>
              )}
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
              <p className="text-xs text-slate-400">Pass</p>
              <p className="mt-1 font-semibold text-white">
                {ticketType.replace(/_/g, " ")}
                {reviewedTicket.tier ? ` · ${reviewedTicket.tier} tier` : ""}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Status: {reviewedTicket.status}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
              <p className="text-xs text-slate-400">Event</p>
              <p className="mt-1 font-semibold text-white">
                {eventTitle || "Festival Gate Pass"}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
              <p className="text-xs text-slate-400">Check-in</p>
              <p className="mt-1 flex items-center gap-2 font-semibold text-white">
                <Clock3 className="h-4 w-4 text-[#55DFFF]" />
                {checkedInAt || reviewedTicket.status === "USED" ? "Already verified" : "Not checked in"}
              </p>
              {checkedInAt && (
                <p className="mt-1 text-xs text-slate-400">
                  {new Date(checkedInAt).toLocaleString()}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-white/10 p-5 sm:flex-row sm:justify-end sm:p-6">
            <button
              type="button"
              onClick={() => scanner.current?.open()}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-[#55DFFF]/40 hover:text-[#55DFFF]"
            >
              <Camera className="h-4 w-4" />
              Check next attendee
            </button>
            <button
              type="button"
              onClick={() =>
                router.push(
                  `/admin/tickets/${encodeURIComponent(reviewedTicket.id)}`,
                )
              }
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#55DFFF] px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-[#55DFFF]/90"
            >
              Manage ticket
              <ExternalLink className="h-4 w-4" />
            </button>
          </div>
          <p className="px-5 pb-5 text-xs leading-relaxed text-slate-300 sm:px-6 sm:pb-6">
            Looking up an ID does not check anyone in. Open Manage ticket for scan history and pass controls.
          </p>
        </section>
      )}

      <section aria-labelledby="ticket-guide">
        <h2 id="ticket-guide" className="mb-4 text-lg font-semibold">Ticket management guide</h2>
        <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { icon: History, label: "Scan history", tone: "mint", text: "Open Manage ticket to see when a pass was scanned, who scanned it and why entry was denied." },
            { icon: Undo2, label: "Undo check-in", tone: "apricot", text: "Use this after an accidental check-in to restore a single-use event admission." },
            { icon: RotateCw, label: "Rotate QR token", tone: "blue", text: "If a QR code leaks, rotate the token to invalidate old copies while keeping the pass active." },
            { icon: ShieldAlert, label: "Revoke & reissue", tone: "rose", text: "Use the ticket controls to revoke a pass or reissue it to another student ID." },
          ].map(({ icon: Icon, label, tone, text }) => (
            <details key={tone} className="tx-glass ticket-tip" data-tone={tone}>
              <summary>
                <span className="tx-gem"><Icon size={20} /></span>
                {label}
                <ChevronDown size={16} className="ml-auto shrink-0" />
              </summary>
              <p className="px-5 pb-5 text-sm leading-relaxed text-slate-200">{text}</p>
            </details>
          ))}
        </div>
      </section>
      <ScanHistory admin version={historyVersion} />
    </div>
  );
}
