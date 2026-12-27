import type { CalendarEvent } from "@/types/models";

function toIcsTimestamp(iso: string, allDay: boolean): string {
  const d = new Date(iso);
  if (allDay) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}${m}${day}`;
  }
  return d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

function escapeIcs(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function unescapeIcs(text: string): string {
  return text
    .replace(/\\n/gi, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\");
}

export function exportEventsToICS(events: CalendarEvent[]): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MY 2027//Personal Life OS//AR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];

  for (const ev of events) {
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${ev.externalUid || ev.id}@my2027.app`);
    lines.push(`DTSTAMP:${toIcsTimestamp(ev.updatedAt || new Date().toISOString(), false)}`);
    if (ev.allDay) {
      lines.push(`DTSTART;VALUE=DATE:${toIcsTimestamp(ev.startAt, true)}`);
      lines.push(`DTEND;VALUE=DATE:${toIcsTimestamp(ev.endAt, true)}`);
    } else {
      lines.push(`DTSTART:${toIcsTimestamp(ev.startAt, false)}`);
      lines.push(`DTEND:${toIcsTimestamp(ev.endAt, false)}`);
    }
    lines.push(`SUMMARY:${escapeIcs(ev.title)}`);
    if (ev.description) lines.push(`DESCRIPTION:${escapeIcs(ev.description)}`);
    if (ev.location) lines.push(`LOCATION:${escapeIcs(ev.location)}`);
    if (ev.rrule) lines.push(`RRULE:${ev.rrule}`);
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

function parseIcsDate(raw: string): { iso: string; allDay: boolean } {
  const clean = raw.trim();
  if (/^\d{8}$/.test(clean)) {
    const y = clean.slice(0, 4);
    const m = clean.slice(4, 6);
    const d = clean.slice(6, 8);
    return { iso: `${y}-${m}-${d}T00:00:00.000Z`, allDay: true };
  }
  const match = clean.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
  if (match) {
    const [, y, m, d, h, mi, s, z] = match;
    return { iso: `${y}-${m}-${d}T${h}:${mi}:${s}.000${z || "Z"}`, allDay: false };
  }
  const parsed = new Date(clean);
  return { iso: Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString(), allDay: false };
}

export function parseICS(icsText: string): Omit<CalendarEvent, "id" | "userId" | "createdAt" | "updatedAt">[] {
  const unfolded = icsText.replace(/\r?\n[ \t]/g, "");
  const blocks = unfolded.split("BEGIN:VEVENT").slice(1);
  const events: Omit<CalendarEvent, "id" | "userId" | "createdAt" | "updatedAt">[] = [];

  for (const rawBlock of blocks) {
    const body = rawBlock.split("END:VEVENT")[0] ?? "";
    const lines = body.split(/\r?\n/).filter(Boolean);
    const props = new Map<string, string>();
    for (const line of lines) {
      const idx = line.indexOf(":");
      if (idx === -1) continue;
      const key = line.slice(0, idx).split(";")[0].toUpperCase();
      props.set(key, line.slice(idx + 1));
    }
    const title = unescapeIcs(props.get("SUMMARY") ?? "Event");
    const startRaw = props.get("DTSTART");
    if (!startRaw) continue;
    const start = parseIcsDate(startRaw);
    const endRaw = props.get("DTEND");
    const end = endRaw ? parseIcsDate(endRaw) : start;

    events.push({
      title,
      description: unescapeIcs(props.get("DESCRIPTION") ?? ""),
      category: "imported",
      color: "#6F8B74",
      startAt: start.iso,
      endAt: end.iso,
      allDay: start.allDay,
      timezone: "UTC",
      location: props.get("LOCATION") ? unescapeIcs(props.get("LOCATION")!) : undefined,
      rrule: props.get("RRULE"),
      isBirthday: false,
      externalUid: props.get("UID"),
      notes: "",
    });
  }

  return events;
}
