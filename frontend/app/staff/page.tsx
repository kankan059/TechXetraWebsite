"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  QrCode,
  Trophy,
  ShieldCheck,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  Sparkle,
  Star,
  X,
  CalendarDays,
} from "lucide-react";
import type { UserProfile, EventItem } from "@/types/api";
import { participantApi } from "@/services/participant-api";
import "./staff-hub.css";
import { ApiError } from "@/lib/api-client";

export default function StaffPortalHubPage() {
  const router = useRouter();

  const tournaments = useRef<HTMLDialogElement>(null);
  const [scoresUnavailable, setScoresUnavailable] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [esportsEvents, setEsportsEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadStaffData() {
      try {
        setLoading(true);
        setError(null);

        // 1. Check user profile & role
        let meData: UserProfile | null = null;
        try {
          meData = await participantApi.auth.me();
        } catch (err) {
          if (err instanceof ApiError && err.status === 401) {
            router.push("/login?redirect=/staff");
            return;
          }
          throw err;
        }

        const role = meData.role;
        if (!["VOLUNTEER", "EVENT_LEAD", "LEAD", "SUPER_ADMIN"].includes(role)) {
          router.push("/dashboard");
          return;
        }

        setUser(meData);

        // 2. Fetch esports tournament events that staff can score
        try {
          const evtData = await participantApi.events.list({ category: "E_SPORTS", limit: 20 });
          setEsportsEvents(evtData?.events || []);
        } catch {
          setScoresUnavailable(true);
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Error loading staff portal");
      } finally {
        setLoading(false);
      }
    }

    void loadStaffData();
  }, [router]);

  if (loading) {
    return (
      <main className="staff-home">
        <div className="mx-auto max-w-6xl space-y-6 motion-safe:animate-pulse" role="status">
          <span className="sr-only">Loading staff console…</span>
          <div className="h-48 rounded-3xl bg-white/5" />
          <div className="grid gap-5 md:grid-cols-3">
            {[1, 2, 3].map(n => <div className="h-64 rounded-3xl bg-white/5" key={n} />)}
          </div>
        </div>
      </main>
    );
  }

  if (error || !user) {
    return (
      <main className="staff-home">
        <section className="staff-panel mx-auto max-w-md p-8 text-center" role="alert">
          <AlertCircle className="mx-auto text-rose-300" size={40} />
          <h1 className="mt-4 text-xl font-semibold">Staff console unavailable</h1>
          <p className="my-5 text-sm text-slate-300">{error || "Sign in with a staff account to continue."}</p>
          <Link href="/dashboard" className="staff-cta">Return to dashboard <ArrowRight size={17} /></Link>
        </section>
      </main>
    );
  }

  const lead = user.role === "LEAD" || user.role === "EVENT_LEAD";
  const role = lead ? "Event lead" : user.role === "SUPER_ADMIN" ? "Super admin" : "Volunteer";
  const tools = [
    {
      title: "Festival events", icon: CalendarDays, tone: "violet", href: "/staff/events",
      description: lead
        ? "Create and edit festival events, manage registrations and review attendance."
        : "View event details, registration lists and check-in numbers.",
      action: lead ? "Manage events" : "View events",
    },
    {
      title: "Ticket scanner", icon: QrCode, tone: "mint", href: "/staff/scan",
      description: "Scan QR passes at your assigned gate or event. Check student IDs when prompted.",
      action: "Open scanner",
    },
    {
      title: "Esports scoring", icon: Trophy, tone: "gold",
      description: scoresUnavailable ? "Tournaments couldn’t load. Refresh to try again."
        : esportsEvents.length ? "Record round scores, kills and placements for each tournament."
        : "No tournaments are listed yet. Browse the festival directory for events.",
      href: esportsEvents.length === 1 ? `/staff/events/${esportsEvents[0].id}/scores`
        : esportsEvents.length || scoresUnavailable ? null : "/events?view=directory",
      action: scoresUnavailable ? "Refresh" : esportsEvents.length > 1 ? "Choose tournament"
        : esportsEvents.length ? "Score " + esportsEvents[0].title : "Browse events",
    },
  ];

  return (
    <main className="staff-home">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="staff-panel staff-welcome">
          <div className="relative z-10 min-w-0">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-cyan-200">
              <ShieldCheck size={17} /> {role}
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Staff console</h1>
            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <strong className="font-semibold">{user.name}</strong>
              <span className="text-slate-300">{user.email}</span>
            </div>
            {user.role === "SUPER_ADMIN" && (
              <Link href="/admin" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-cyan-200 hover:underline">
                Super Admin dashboard <ArrowRight size={16} />
              </Link>
            )}
          </div>
          <div className="staff-art" aria-hidden="true">
            <Sparkle size={26} fill="currentColor" />
            <div className="staff-badge">
              <Star size={32} fill="currentColor" />
              <b>STAFF</b>
              <span />
            </div>
            <Sparkle size={17} fill="currentColor" />
          </div>
        </header>
        <div className="grid gap-5 md:grid-cols-3">
          {tools.map(({ title, tone, icon: Icon, description, href, action }) => {
            const content = (
              <>
                <span className="staff-icon"><Icon size={30} strokeWidth={2.1} /></span>
                <span className="staff-title">{title}</span>
                <span className="staff-copy">{description}</span>
                <span className="staff-cta">
                  <span className="truncate">{action}</span>
                  {action === "Refresh" ? <RefreshCw size={17} /> : <ArrowRight size={18} />}
                </span>
              </>
            );
            return href ? (
              <Link key={tone} href={href} className="staff-panel staff-tool" data-tone={tone}>{content}</Link>
            ) : (
              <button key={tone} type="button" className="staff-panel staff-tool" data-tone={tone}
                aria-haspopup={scoresUnavailable ? undefined : "dialog"}
                onClick={() => scoresUnavailable ? window.location.reload() : tournaments.current?.showModal()}>
                {content}
              </button>
            );
          })}
        </div>
        <dialog ref={tournaments} className="staff-panel staff-picker" aria-labelledby="choose-score" data-lenis-prevent>
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 id="choose-score" className="text-xl font-semibold">Choose tournament</h2>
            <button type="button" aria-label="Close" className="grid size-11 place-items-center rounded-full bg-white/10"
              onClick={() => tournaments.current?.close()}><X size={20} /></button>
          </div>
          {esportsEvents.map(event => (
            <Link key={event.id} href={`/staff/events/${event.id}/scores`} className="staff-cta mt-3">
              {event.title} <ArrowRight size={18} />
            </Link>
          ))}
        </dialog>
      </div>
    </main>
  );
}
