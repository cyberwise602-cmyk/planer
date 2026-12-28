import { describe, expect, it } from "vitest";
import { controlLists, drawing, matchesEntry, pagesNewestFirst } from "@/app/(app)/journal/journal";
import { normalizeArabic } from "@/lib/domain/dates";
import type { JournalEntry } from "@/types/models";

const entry: JournalEntry = {
  id: "page-1",
  userId: "user",
  entryDate: "2027-04-02",
  createdAt: "2027-04-02T08:00:00Z",
  updatedAt: "2027-04-03T08:00:00Z",
  templateType: "morning",
  title: "أوّل يوم",
  content: "صباحٌ جميل",
  tags: ["ربيع"],
  isPrivate: true,
};

describe("journal pages", () => {
  it("sorts by the diary date and creation time without renumbering an edited page", () => {
    const later = { ...entry, id: "later", createdAt: "2027-04-02T15:00:00Z" };
    const backdated = { ...entry, id: "backdated", entryDate: "2027-04-01", createdAt: "2027-04-05T08:00:00Z" };
    const saved = [entry, later, backdated];
    expect(pagesNewestFirst(saved)).toEqual([later, entry, backdated]);
    expect(saved[0]).toBe(entry);
  });

  it("uses the template for legacy pages and keeps a chosen illustration", () => {
    expect(drawing(entry)).toBe("classic/cup");
    expect(drawing({ ...entry, sticker: "classic/lavender" })).toBe("classic/lavender");
    expect(drawing({ ...entry, sticker: "missing" })).toBe("classic/cup");
  });

  it("finds titles, text, tags and dates using the normalized search term", () => {
    for (const term of ["اول", "صباح", "ربيع", "2027-04"]) {
      expect(matchesEntry(entry, normalizeArabic(term))).toBe(true);
    }
    expect(matchesEntry(entry, "غروب")).toBe(false);
  });

  it("keeps both lists searchable and readable even without a text entry", () => {
    const page: JournalEntry = {
      ...entry, templateType: "circle_of_control", content: "",
      structuredData: { canControl: ["خطّتي"], cannotControl: ["الطقس"] },
    };
    expect(controlLists(page).map(list => list.values)).toEqual([["خطّتي"], ["الطقس"]]);
    expect(matchesEntry(page, "خطتي")).toBe(true);
    expect(matchesEntry(page, "الطقس")).toBe(true);
  });
});
