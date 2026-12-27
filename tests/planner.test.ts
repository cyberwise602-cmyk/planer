import { describe, expect, it } from "vitest";
import { occurrences, overlapping, planningDate, taskFor } from "@/lib/domain/planner";
import { mergeRows } from "@/lib/domain/snapshot";
import { notebooks, notebookSummary } from "@/lib/domain/notebooks";
import type { CalendarEvent, LifeRecord } from "@/types/models";

const sample: CalendarEvent = {
  id: "a",
  userId: "u",
  createdAt: "",
  updatedAt: "",
  title: "Club",
  category: "personal",
  startAt: "2027-01-01T10:00:00",
  endAt: "2027-01-01T11:00:00",
  description: "",
  color: "#fff",
  notes: "",
  allDay: false,
  isBirthday: false,
  timezone: "Africa/Algiers",
};
describe("planner dates", () => {
  it("starts a future planner on January 1, respecting links to a different year", () => {
    expect(planningDate(2027, "2026-12-29")).toBe("2027-01-01");
    expect(planningDate(2027, "2026-12-29", "2026-12-31")).toBe("2026-12-31");
    expect(planningDate(2027, "2027-03-11", "2027-02-29")).toBe("2027-03-11");
  });
  it("shows weekly occurrences without mutating the series", () => {
    const event = { ...sample, rrule: "FREQ=WEEKLY;INTERVAL=2;COUNT=3" };
    const rows = occurrences([event], "2027-01-04", "2027-12-31");
    expect(rows.map((e) => e.startAt.slice(0, 10))).toEqual(["2027-01-15", "2027-01-29"]);
    expect(rows[1].id).toBe(event.id);
    expect(event.startAt).toBe(sample.startAt);
  });
  it("skips nonexistent month dates and honors UNTIL", () => {
    const event = {
      ...sample,
      startAt: "2027-01-31T10:00:00",
      endAt: "2027-01-31T11:00:00",
      rrule: "FREQ=MONTHLY;UNTIL=20270331",
    };
    expect(occurrences([event], "2027-01-01", "2027-12-31").map((e) => e.endAt.slice(0, 10))).toEqual([
      "2027-01-31",
      "2027-03-31",
    ]);
  });
  it("bounds invalid recurrence intervals and skips malformed dates", () => {
    const corrupt = { ...sample, startAt: "2027-02-29", rrule: "FREQ=DAILY" };
    const fraction = { ...sample, rrule: "FREQ=DAILY;INTERVAL=0.0000000001" };
    expect(occurrences([corrupt, fraction], "2027-01-01", "2027-12-31")).toEqual([fraction]);
  });
  it("handles a leap birthday", () => {
    const event = {
      ...sample,
      startAt: "2024-02-29T10:00:00",
      endAt: "2024-02-29T11:00:00",
      rrule: "FREQ=YEARLY",
    };
    expect(occurrences([event], "2027-01-01", "2028-12-31")[0].startAt).toBe("2028-02-29T10:00:00");
  });
  it("ignores self and adjacent meetings but detects a series collision", () => {
    const weekly = { ...sample, rrule: "FREQ=WEEKLY" };
    expect(overlapping([weekly], weekly)).toBeUndefined();
    const next = { ...sample, id: "b", startAt: "2027-01-08T11:00:00", endAt: "2027-01-08T12:00:00" };
    expect(overlapping([weekly], next)).toBeUndefined();
    expect(overlapping([weekly], { ...next, startAt: "2027-01-08T10:59:00" })?.id).toBe("a");
  });
});
describe("planner sync", () => {
  const a = taskFor("a", "A", "2027-01-01", "goal");
  const newer = { ...a, title: "B", updatedAt: "2030-01-01" };
  it("merges additions and resolves updates by edit time", () => {
    expect(mergeRows([a], [newer], [])).toEqual([newer]);
    expect(mergeRows([], [a], [])).toEqual([a]);
  });
  it("propagates deletions and retains a concurrent edit", () => {
    expect(mergeRows([], [a], [a])).toEqual([]);
    expect(mergeRows([a], [], [a])).toEqual([]);
    expect(mergeRows([newer], [], [a])).toEqual([newer]);
  });
});
it("keeps grade and savings calculations scoped to their notebook", () => {
  const base = {
    section: "school",
    title: "",
    date: "2027-01-01",
    done: false,
    userId: "u",
    createdAt: "",
    updatedAt: "",
  };
  const rows: LifeRecord[] = [
    { ...base, id: "1", values: { "العلامة من 20": "10", المعامل: "2", "المبلغ المدّخر": "400" } },
    { ...base, id: "2", values: { "العلامة من 20": "16", "الهدف بالدينار": "1000" } },
  ];
  expect(notebookSummary("school", rows)).toContain("12.00");
  expect(notebookSummary("savings", rows)).toContain("400 من 1000");
  expect(new Set(notebooks.map((n) => n.id)).size).toBe(15);
});
