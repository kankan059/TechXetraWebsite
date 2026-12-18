"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Clock3, CreditCard, IndianRupee, RefreshCw, Search, UsersRound, type LucideIcon } from "lucide-react";
import { adminApi } from "@/services/admin-api";

import type {
  SalesReport,
  PendingVerificationReport,
  EventRegistrationsReport,
  AttendanceReport,
} from "@/types/api";

type DashboardData = {
  sales: SalesReport;
  pending: PendingVerificationReport;
  registrations: EventRegistrationsReport;
  attendance: AttendanceReport;
};

function formatCurrency(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-IN").format(value);
}

function formatDate(value: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function StatCard({
  label, value, description, href, icon: Icon, tone,
}: {
  label: string;
  value: string;
  description: string;
  href: string;
  icon: LucideIcon;
  tone: "sky" | "mint" | "peach" | "lilac";
}) {
  return (
    <Link href={href} className="tx-stat tx-glass" data-tone={tone}>
      <div className="flex items-center gap-3">
        <span className="tx-gem"><Icon size={21} strokeWidth={2.2} /></span>
        <span className="text-sm font-medium text-slate-200">{label}</span>
        <ArrowUpRight className="ml-auto shrink-0" size={17} />
      </div>
      <p className="mt-4 break-words text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
      <p className="mt-1.5 text-xs text-slate-300">{description}</p>
    </Link>
  );
}

function SectionCard({
  id,
  title,
  description,
  children,
}: {
  id?: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 tx-glass min-w-0 p-5 sm:p-6">
      <div className="mb-5">
        <h2 className="text-base font-semibold text-white">{title}</h2>
        <p className="mt-1 text-sm text-slate-400">{description}</p>
      </div>

      {children}
    </section>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-slate-400">
      {message}
    </p>
  );
}

export default function AdminDashboardPage() {
  const [query, setQuery] = useState("");
  const [updated, setUpdated] = useState("");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [sales, pending, registrations, attendance] = await Promise.all([
        adminApi.reports.sales(),
        adminApi.reports.pendingVerification(),
        adminApi.reports.registrations(),
        adminApi.reports.attendance(),
      ]);
      setUpdated(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
      setData({
        sales,
        pending,
        registrations: registrations as EventRegistrationsReport,
        attendance,
      });
    } catch (err) {
      console.error("Failed to load admin dashboard:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load dashboard data.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadDashboard();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadDashboard]);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-white">
            Overview
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Loading your dashboard data...
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-36 animate-pulse rounded-2xl border border-[#BED6FF]/[0.12] bg-gradient-to-b from-[#0e1630]/85 to-[#060a16]/90"
            />
          ))}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-red-400/20 bg-gradient-to-b from-[#0e1630]/85 to-[#060a16]/90 p-6">
        <h1 className="text-xl font-semibold text-white">
          Dashboard unavailable
        </h1>

        <p className="mt-3 text-sm text-slate-400">
          {error || "Dashboard data could not be loaded."}
        </p>

        <p className="mt-2 text-sm text-slate-400">
          Check your backend server and make sure you are signed in with a
          Super Admin account.
        </p>

        <button
          type="button"
          onClick={() => void loadDashboard()}
          className="mt-5 rounded-xl bg-[#55DFFF] px-4 py-2.5 text-sm font-semibold text-[#080B10] transition hover:bg-[#9BEAFF]"
        >
          Try again
        </button>
      </div>
    );
  }

  const { sales, pending, registrations, attendance } = data;
  const regList = Array.isArray(registrations) ? registrations : [];

  const eventsWithRegistrations = regList.filter(event =>
    event.title.toLowerCase().includes(query.trim().toLowerCase()),
  ).sort(
    (a, b) =>
      Number(b.confirmed_seats_count || 0) -
      Number(a.confirmed_seats_count || 0),
  );

  const days = attendance.gate_admissions_by_day;
  const peak = Math.max(1, ...days.map(day => Number(day.admissions_count)));

  return (
    <div className="tx-overview space-y-5" aria-busy={loading}>
      <div className="flex flex-wrap items-center justify-between gap-4 pb-1">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Festival overview</h1>
          <p className="mt-2 flex items-center gap-2 text-xs text-slate-300" role="status">
            <span className="tx-dot" />
            {loading ? "Refreshing reports…" : "Last updated " + updated}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link className="tx-action" href="/admin/tickets">Tickets &amp; QR <ArrowUpRight size={16} /></Link>
          <button type="button" onClick={loadDashboard} disabled={loading} className="tx-action tx-primary">
            <RefreshCw size={16} className={loading ? "motion-safe:animate-spin" : ""} /> Refresh
          </button>
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-amber-200">Refresh failed. Showing the previous reports. {error}</p>}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Paid Purchases"
          icon={CreditCard} tone="sky" href="/admin/payments"
          value={formatNumber(Number(sales.paid_count || 0))}
          description="Completed purchases"
        />

        <StatCard
          label="Revenue"
          icon={IndianRupee} tone="mint" href="#sales"
          value={formatCurrency(Number(sales.paid_total_amount_paise || 0))}
          description="From paid purchases"
        />

        <StatCard
          label="Pending Verification"
          icon={Clock3} tone="peach" href="#queue"
          value={formatNumber(Number(pending.pending_count || 0))}
          description={`${formatNumber(Number(pending.overdue_count || 0))} older than 24 hours`}
        />

        <StatCard
          label="Gate Attendees"
          icon={UsersRound} tone="lilac" href="/admin/attendance"
          value={formatNumber(
            Number(attendance.unique_gate_attendees_count || 0),
          )}
          description="Unique visitors"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <SectionCard
          title="Event Registrations"
          description="Confirmed and reserved seats by event."
        >
          <label className="tx-search mb-5 flex items-center gap-2 rounded-2xl px-4 text-slate-400">
            <Search size={17} />
            <input type="search" aria-label="Find an event" placeholder="Find an event" className="min-w-0 flex-1 bg-transparent py-3 text-sm text-white outline-none" value={query} onChange={e => setQuery(e.target.value)} />
          </label>
          {eventsWithRegistrations.length === 0 ? (
            <EmptyState message={query ? "No matching events." : "No event registration data available."} />
          ) : (
            <div className="tx-scroll max-h-80 space-y-5 overflow-y-auto pr-3">
              {eventsWithRegistrations.map((event) => {
                const confirmed = Number(event.confirmed_seats_count || 0);
                const reserved = Number(event.reserved_seats_count || 0);
                const capacity = Number(event.capacity || 0);
                const used = confirmed + reserved;
                const percentage =
                  capacity > 0
                    ? Math.min((used / capacity) * 100, 100)
                    : 0;

                return (
                  <div key={event.event_id} className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-medium text-white">
                          {event.title}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Day {event.day_of_event} ·{" "}
                          {formatNumber(
                            Number(event.confirmed_registrations_count || 0),
                          )}{" "}
                          confirmed registrations
                        </p>
                      </div>

                      <p className="shrink-0 text-sm text-slate-300">
                        {formatNumber(used)} /{" "}
                        {capacity > 0 ? formatNumber(capacity) : "—"}
                      </p>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="tx-fill h-full rounded-full"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <div className="flex justify-between gap-3 text-xs text-slate-400">
                      <span>{formatNumber(reserved)} reserved seats</span>
                      <span>{capacity ? Math.round(percentage) + "% of capacity" : "Capacity not set"}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Attendance by Day"
          description="Gate admissions recorded during each fest day."
        >
          {days.length === 0 ? (
            <EmptyState message="No gate attendance data available." />
          ) : (
            <div className="tx-chart tx-scroll">
              {days.map(day => {
                const count = Number(day.admissions_count);
                return (
                  <div key={day.day_number} className="tx-day">
                    <div className="tx-column">
                      <strong>{formatNumber(count)}</strong>
                      <div style={{ height: (count / peak) * 85 + "%" }} />
                    </div>
                    <p className="mt-3 text-sm font-medium">Day {day.day_number}</p>
                    <p className="mt-1 text-xs text-slate-400">{formatDate(day.date)}</p>
                  </div>
                );
              })}
            </div>
          )}
          <Link href="/admin/attendance" className="tx-more">View attendance <ArrowUpRight size={16} /></Link>
        </SectionCard>
      </div>

      <SectionCard
        id="queue" title="Payment Verification Queue"
        description="Oldest requests first."
      >
        {pending.items.length === 0 ? (
          <EmptyState message="There are no pending payment verifications." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.07] text-xs text-slate-400">
                  <th className="px-3 py-3 font-medium">Buyer</th>
                  <th className="px-3 py-3 font-medium">Transaction ID</th>
                  <th className="px-3 py-3 font-medium">Amount</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Verification age</th>
                </tr>
              </thead>

              <tbody>
                {pending.items.slice(0, 8).map((payment) => (
                  <tr
                    key={payment.payment_id}
                    className="border-b border-white/[0.05] last:border-0"
                  >
                    <td className="px-3 py-4">
                      <p className="font-medium text-white">
                        {payment.buyer_name || "Unknown buyer"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {payment.buyer_email}
                      </p>
                    </td>

                    <td className="px-3 py-4 text-slate-400">
                      {payment.transaction_id || "Not provided"}
                    </td>

                    <td className="px-3 py-4 text-slate-300">
                      {formatCurrency(
                        Number(payment.expected_amount_paise || 0),
                      )}
                    </td>

                    <td className="px-3 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs ${payment.is_overdue
                          ? "bg-red-400/10 text-red-300"
                          : "bg-amber-400/10 text-amber-300"
                          }`}
                      >
                        {payment.status}
                      </span>
                    </td>

                    <td className="px-3 py-4 text-slate-400">
                      {Math.max(
                        0,
                        Math.floor(Number(payment.age_ms || 0) / 3_600_000),
                      )}
                      h
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Link href="/admin/payments" className="tx-more">Review payments <ArrowUpRight size={16} /></Link>
      </SectionCard>

      <SectionCard
        id="sales" title="Sales Breakdown"
        description="Recorded purchase totals grouped by status."
      >
        {sales.totals_by_status.length === 0 ? (
          <EmptyState message="No purchase data available." />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {sales.totals_by_status.map((item) => (
              <div
                key={item.status}
                className="rounded-xl border border-[#BED6FF]/[0.12] p-4"
              >
                <p className="text-xs text-slate-400">{item.status}</p>

                <p className="mt-2 text-xl font-semibold text-white">
                  {formatNumber(Number(item.count || 0))}
                </p>

                <p className="mt-1 text-sm text-slate-400">
                  {formatCurrency(Number(item.total_amount_paise || 0))}
                </p>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Event Admissions"
        description="Admitted entries recorded for individual events."
      >
        {attendance.event_admissions.length === 0 ? (
          <EmptyState message="No event admission data available." />
        ) : (
          <div className="space-y-3">
            {attendance.event_admissions.map((event) => (
              <div
                key={event.event_id}
                className="flex items-center justify-between gap-4 rounded-xl border border-[#BED6FF]/[0.12] p-4"
              >
                <div className="min-w-0">
                  <p className="break-words text-sm font-medium text-white">
                    {event.event_title}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Day {event.day_of_event}
                  </p>
                </div>

                <p className="shrink-0 text-sm font-semibold text-[#55DFFF]">
                  {formatNumber(Number(event.admissions_count || 0))}
                </p>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
