"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, QrCode, Sparkle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { participantApi } from "@/services/participant-api";
import AdmissionScanner from "@/components/admin/AdmissionScanner";
import ScanHistory from "@/components/staff/ScanHistory";
import { ApiError } from "@/lib/api-client";
import "./scanner.css";

export default function StaffScannerPage() {
  const router = useRouter();
  const [access, setAccess] = useState<{ eventId?: string }>();
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const recorded = useCallback(() => setVersion(n => n + 1), []);

  useEffect(() => {
    let active = true;
    const eventId = new URLSearchParams(window.location.search).get("event_id") || undefined;
    participantApi.auth.me().then(user => {
      if (!active) return;
      if (!["VOLUNTEER", "EVENT_LEAD", "LEAD", "SUPER_ADMIN"].includes(user.role)) {
        router.replace("/dashboard");
        return;
      }
      setAccess({ eventId });
    }).catch(e => {
      if (!active) return;
      if (e instanceof ApiError && e.status === 401) {
        router.replace("/login?redirect=" + encodeURIComponent(location.pathname + location.search));
      } else setError("Could not verify scanner access. Refresh to retry.");
    });
    return () => { active = false; };
  }, [router]);

  return (
    <main className="staff-scan min-h-screen px-4 pb-20 pt-24 text-white sm:px-8 sm:pt-28">
      <div className="mx-auto max-w-4xl space-y-5">
        <Link href="/staff" className="inline-flex items-center gap-2 text-sm text-slate-200 hover:text-cyan-200">
          <ArrowLeft size={17} /> Staff console
        </Link>
        <section className="scan-panel scan-desk" aria-labelledby="scanner-title">
          <div className="scan-art" aria-hidden="true">
            <Sparkle size={22} fill="currentColor" />
            <span><QrCode size={90} strokeWidth={1.8} /></span>
            <Sparkle size={15} fill="currentColor" />
          </div>
          <div className="scan-controls">
            <h1 id="scanner-title" className="text-2xl font-semibold tracking-tight sm:text-4xl">Ticket scanner</h1>
            {access ? <>
              <p className="mt-2 text-sm leading-relaxed text-slate-200">
                {access.eventId ? "Scan a pass for this event." : "Scan a pass for your assigned gate or event."} Review the attendee before accepting entry.
              </p>
              <AdmissionScanner eventId={access.eventId} onRecorded={recorded} />
            </> : <p className="mt-3" role="status">{error || "Checking scanner access…"}</p>}
          </div>
        </section>
        {access && <ScanHistory eventId={access.eventId} version={version} />}
      </div>
    </main>
  );
}
