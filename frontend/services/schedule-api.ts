import { apiRequest } from "@/lib/api-client";
import type { Programme, ScheduleEntry, ScheduleInput } from "@/data/schedule";

export const scheduleApi = {
  list: (signal?: AbortSignal) => apiRequest<Programme>("/schedule", { cache: "no-store", signal }),
  save: (body: ScheduleInput, id?: string) =>
    apiRequest<ScheduleEntry & { eventSync?: string }>(id ? `/admin/schedule/${id}` : "/admin/schedule", {
      method: id ? "PUT" : "POST", body,
    }),
  remove: (id: string) => apiRequest<{ id: string }>(`/admin/schedule/${id}`, { method: "DELETE" }),
};
