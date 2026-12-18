import type { EventItem } from "@/types/api";

// Keep the stored OPEN status when capacity alone is blocking registration.
export function displayStatus(event: EventItem) {
  if (event.status !== "OPEN") return event.status;
  const remaining = event.seatsRemaining ?? event.seats_remaining ?? event.availableCapacity;
  const taken = event.seatsTaken ?? event.seats_taken;
  return remaining === 0 || (event.capacity != null && taken >= event.capacity) ? "FULL" : "OPEN";
}

export function registrationNotice(event: EventItem): string | null {
  switch (displayStatus(event)) {
    case "CANCELLED": return "Cancelled";
    case "COMPLETED": return "Completed";
    case "FULL": return "Slots full";
    case "OPEN":
      return (event.registrationOpen ?? event.registration_open) === false ? "Registration closed" : null;
    default: return "Registration closed";
  }
}
