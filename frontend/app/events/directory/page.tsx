import EventsDirectory from "@/components/sections/events/EventsDirectory";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Events Directory | TechXetra 2027",
  description: "Browse, filter and register for events at TechXetra 2027.",
};

export default function EventsDirectoryPage() {
  return (
    <main className="min-h-screen">
      <EventsDirectory />
    </main>
  );
}
