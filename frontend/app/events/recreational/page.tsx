import type { Metadata } from "next";
import TechnicalEvents from "@/components/sections/events/TechnicalEvent";

export const metadata: Metadata = {
  title: "Recreational Events | TechXetra 2027",
  description: "Explore recreational events and register for TechXetra 2027.",
};

export default function RecreationalEventsPage() {
  return <TechnicalEvents categoryId="recreational" />;
}
