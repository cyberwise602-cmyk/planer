import { requireAccessSession } from "@/lib/server/access-session";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { addDays } from "@/lib/domain/dates";

const id = process.env.GOOGLE_CLIENT_ID;
const secret = process.env.GOOGLE_CLIENT_SECRET;
const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
const path = "/api/google-calendar";
const redirect = origin + path;
const cookies = { path, httpOnly: true, secure: origin?.startsWith("https:"), sameSite: "lax" as const };
const events = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
const failed = () => NextResponse.json({ error: "calendar_unavailable" }, { status: 502 });
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  if (!id || !secret || !origin) return NextResponse.json({ configured: false });
  const { response: denied } = await requireAccessSession();
  if (denied) return denied;
  if (params.has("connect")) {
    const state = crypto.randomUUID();
    const query = new URLSearchParams({
      client_id: id,
      redirect_uri: redirect,
      response_type: "code",
      state,
      scope: "https://www.googleapis.com/auth/calendar.events.owned",
      prompt: "select_account",
    });
    const res = NextResponse.redirect("https://accounts.google.com/o/oauth2/v2/auth?" + query);
    res.cookies.set("gcal_state", state, { ...cookies, maxAge: 600 });
    return res;
  }
  if (params.has("code") || params.has("error")) {
    const res = NextResponse.redirect(origin + "/settings/export");
    const state = req.cookies.get("gcal_state")?.value;
    res.cookies.set("gcal_state", "", { ...cookies, maxAge: 0 });
    if (!state || params.get("state") !== state || !params.get("code")) return res;
    const exchange = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      cache: "no-store",
      body: new URLSearchParams({
        client_id: id,
        client_secret: secret,
        code: params.get("code")!,
        redirect_uri: redirect,
        grant_type: "authorization_code",
      }),
    });
    if (exchange.ok) {
      const auth = await exchange.json();
      if (auth.access_token)
        res.cookies.set("gcal_access", auth.access_token, {
          ...cookies,
          sameSite: "strict",
          maxAge: Math.min(3500, auth.expires_in),
        });
    }
    return res;
  }
  return NextResponse.json(
    { configured: true, connected: req.cookies.has("gcal_access") },
    { headers: { "Cache-Control": "no-store" } },
  );
}

const requestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("disconnect") }),
  z.object({
    action: z.literal("pull"),
    year: z.number().int().min(2026).max(2031),
    timezone: z.string().max(80),
  }),
  z.object({
    action: z.literal("publish"),
    event: z.object({
      id: z.string().max(200),
      title: z.string().min(1).max(500),
      startAt: z.string().max(40),
      endAt: z.string().max(40),
      allDay: z.boolean(),
      timezone: z.string().max(80),
      rrule: z
        .string()
        .regex(/^FREQ=(DAILY|WEEKLY|MONTHLY|YEARLY)$/)
        .optional(),
    }),
  }),
]);
export async function POST(req: NextRequest) {
  const access = req.cookies.get("gcal_access")?.value;
  if (!origin || req.headers.get("origin") !== origin || !access)
    return new NextResponse(null, { status: 403 });
  const body = requestSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return new NextResponse(null, { status: 400 });
  const op = body.data;
  const headers = { Authorization: "Bearer " + access, "Content-Type": "application/json" };
  if (op.action === "disconnect") {
    const res = NextResponse.json({ ok: true });
    res.cookies.set("gcal_access", "", { ...cookies, maxAge: 0 });
    return res;
  }
  const { response: denied } = await requireAccessSession();
  if (denied) return denied;
  try {
    if (op.action === "pull") {
      const q = new URLSearchParams({
        timeMin: op.year - 1 + "-12-31T00:00:00Z",
        timeMax: op.year + 1 + "-01-02T00:00:00Z",
        singleEvents: "true",
        maxResults: "500",
        timeZone: op.timezone,
        fields: "nextPageToken,items(id,summary,start,end,extendedProperties/private)",
      });
      const items = [];
      for (;;) {
        const result = await fetch(events + "?" + q, { headers, cache: "no-store" });
        if (!result.ok) return failed();
        const page = await result.json();
        for (const item of page.items ?? []) {
          if (item.extendedProperties?.private?.myPlanner || !item.start || !item.end) continue;
          const start = item.start.dateTime?.slice(0, 19) ?? item.start.date + "T00:00:00";
          if (!start.startsWith(String(op.year))) continue;
          items.push({
            id: "gcal-" + item.id,
            title: item.summary || "Google Calendar",
            startAt: start,
            endAt: item.end.dateTime?.slice(0, 19) ?? addDays(item.end.date, -1) + "T23:59:59",
            allDay: !!item.start.date,
          });
        }
        if (!page.nextPageToken) break;
        q.set("pageToken", page.nextPageToken);
      }
      return NextResponse.json(items);
    }
    const e = op.event;
    const values = {
      summary: e.title,
      extendedProperties: { private: { myPlanner: e.id } },
      start: e.allDay
        ? { date: e.startAt.slice(0, 10) }
        : { dateTime: e.startAt.slice(0, 19), timeZone: e.timezone },
      end: e.allDay
        ? { date: addDays(e.endAt.slice(0, 10), 1) }
        : { dateTime: e.endAt.slice(0, 19), timeZone: e.timezone },
      recurrence: e.rrule ? ["RRULE:" + e.rrule] : [],
    };
    const match = await fetch(
      events + "?" + new URLSearchParams({ privateExtendedProperty: "myPlanner=" + e.id, fields: "items(id)" }),
      { headers, cache: "no-store" },
    );
    if (!match.ok) return failed();
    const existing = (await match.json()).items?.[0]?.id;
    const write = await fetch(events + (existing ? "/" + encodeURIComponent(existing) : ""), {
      headers,
      method: existing ? "PATCH" : "POST",
      body: JSON.stringify(values),
    });
    return write.ok ? NextResponse.json({ ok: true }) : failed();
  } catch {
    return failed();
  }
}
