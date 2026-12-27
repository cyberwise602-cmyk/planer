import type {
  Achievement,
  Book,
  CalendarEvent,
  Course,
  Goal,
  JournalEntry,
  Memory,
  Note,
  Project,
  SearchPrivacySettings,
  Task,
  Transaction,
} from "@/types/models";
import { normalizeArabic } from "./dates";

export interface SearchResultItem {
  id: string;
  category:
    | "tasks"
    | "goals"
    | "projects"
    | "notes"
    | "books"
    | "events"
    | "transactions"
    | "memories"
    | "achievements"
    | "courses"
    | "journal";
  title: string;
  subtitle: string;
  href: string;
}

export function runGlobalSearch(
  query: string,
  data: {
    tasks: Task[];
    goals: Goal[];
    projects: Project[];
    notes: Note[];
    books: Book[];
    calendarEvents: CalendarEvent[];
    transactions: Transaction[];
    memories: Memory[];
    achievements: Achievement[];
    courses: Course[];
    journalEntries: JournalEntry[];
  },
  privacy: SearchPrivacySettings
): SearchResultItem[] {
  const q = normalizeArabic(query);
  if (!q) return [];
  const matches = (...fields: (string | undefined)[]) =>
    fields.some((f) => f && normalizeArabic(f).includes(q));

  const results: SearchResultItem[] = [];

  for (const t of data.tasks) {
    if (!t.deletedAt && matches(t.title, t.description, t.category, t.tags.join(" "))) {
      results.push({ id: t.id, category: "tasks", title: t.title, subtitle: t.dueDate || t.status, href: "/tasks" });
    }
  }
  for (const g of data.goals) {
    if (matches(g.title, g.description, g.category, g.whyItMatters)) {
      results.push({ id: g.id, category: "goals", title: g.title, subtitle: g.category, href: `/goals/${g.id}` });
    }
  }
  for (const p of data.projects) {
    if (matches(p.name, p.description, p.notes)) {
      results.push({ id: p.id, category: "projects", title: p.name, subtitle: p.status, href: `/projects/${p.id}` });
    }
  }
  for (const n of data.notes) {
    if (!n.isArchived && matches(n.title, n.content, n.tags.join(" "))) {
      results.push({ id: n.id, category: "notes", title: n.title, subtitle: n.folder, href: "/notes" });
    }
  }
  for (const b of data.books) {
    if (matches(b.title, b.author, b.notes)) {
      results.push({ id: b.id, category: "books", title: b.title, subtitle: b.author, href: "/library" });
    }
  }
  for (const e of data.calendarEvents) {
    if (matches(e.title, e.description, e.location)) {
      results.push({ id: e.id, category: "events", title: e.title, subtitle: e.startAt.slice(0, 10), href: "/calendar" });
    }
  }
  for (const m of data.memories) {
    if (matches(m.title, m.description, m.location, m.tags.join(" "))) {
      results.push({ id: m.id, category: "memories", title: m.title, subtitle: m.memoryDate, href: "/memories" });
    }
  }
  for (const a of data.achievements) {
    if (matches(a.title, a.reflection, a.category)) {
      results.push({ id: a.id, category: "achievements", title: a.title, subtitle: a.achievedOn, href: "/achievements" });
    }
  }
  for (const c of data.courses) {
    if (matches(c.name, c.provider, c.notes)) {
      results.push({ id: c.id, category: "courses", title: c.name, subtitle: c.provider, href: "/learning" });
    }
  }
  if (privacy.finance) {
    for (const tx of data.transactions) {
      if (matches(tx.description, tx.category, tx.notes)) {
        results.push({ id: tx.id, category: "transactions", title: tx.description || tx.category, subtitle: `${tx.amount} ${tx.currency}`, href: "/finance/transactions" });
      }
    }
  }
  if (privacy.journal) {
    for (const j of data.journalEntries) {
      if (matches(j.title, j.content, j.tags.join(" "))) {
        results.push({ id: j.id, category: "journal", title: j.title || j.entryDate, subtitle: j.entryDate, href: "/journal" });
      }
    }
  }

  return results.slice(0, 60);
}
