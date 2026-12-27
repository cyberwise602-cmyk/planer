import type { DocumentReminder } from "@/types/models";
import { diffDays, toISODate } from "./dates";

export interface DocumentExpiryStatus {
  daysLeft: number;
  status: "expired" | "urgent" | "soon" | "ok";
  labelAr: string;
}

export function getDocumentExpiryStatus(
  doc: Pick<DocumentReminder, "expiryDate" | "remindDaysBefore">,
  todayIso: string = toISODate()
): DocumentExpiryStatus {
  const daysLeft = diffDays(todayIso, doc.expiryDate);
  if (daysLeft < 0) {
    return { daysLeft, status: "expired", labelAr: `منتهي منذ ${Math.abs(daysLeft)} يوم` };
  }
  if (daysLeft === 0) {
    return { daysLeft: 0, status: "urgent", labelAr: "ينتهي اليوم" };
  }
  if (daysLeft <= 7) {
    return { daysLeft, status: "urgent", labelAr: `متبقٍ ${daysLeft} أيام` };
  }
  if (daysLeft <= Math.max(14, doc.remindDaysBefore || 30)) {
    return { daysLeft, status: "soon", labelAr: `متبقٍ ${daysLeft} يومًا` };
  }
  return { daysLeft, status: "ok", labelAr: `سارٍ (${daysLeft} يومًا)` };
}
