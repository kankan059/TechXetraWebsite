export type ScheduleInput = {
  eventId?: string | null;
  dayNumber: number;
  title: string;
  category: string;
  description: string;
  venue: string;
  startTime: string;
  endTime: string;
  confirmed: boolean;
};

export type ScheduleEntry = ScheduleInput & { id: string };
export type Programme = {
  days: { dayNumber: number; date: string }[];
  entries: ScheduleEntry[];
};

const themes = ["The Beginning", "Create & Compete", "The Grand Finale"];
const labels = ["Day One", "Day Two", "Day Three"];

export function scheduleDate(date: string) {
  return new Date(date + "T00:00:00Z").toLocaleDateString("en-GB", {
    timeZone: "UTC", day: "2-digit", month: "short", year: "numeric",
  }).toUpperCase();
}

// PostgreSQL times are festival-local (IST), regardless of the viewer's timezone.
export function scheduleTime(clock: string) {
  const [hours, minutes] = clock.split(":");
  const hour = Number(hours);
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? "AM" : "PM"}`;
}

export function scheduleDays({ days, entries }: Programme) {
  return days.map(({ dayNumber, date }) => ({
    id: `day-${dayNumber}`,
    date: scheduleDate(date),
    label: labels[dayNumber - 1] ?? `Day ${dayNumber}`,
    theme: themes[dayNumber - 1] ?? "Festival events",
    events: entries.filter(entry => entry.dayNumber === dayNumber).map(entry => ({
      ...entry,
      time: scheduleTime(entry.startTime),
      endTime: scheduleTime(entry.endTime),
    })),
  }));
}
