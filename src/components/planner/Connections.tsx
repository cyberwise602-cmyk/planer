"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/context/AppContext";
import { BottomSheet, Button, Select } from "@/components/ui/Primitives";
import type { CalendarEvent } from "@/types/models";

const path = "/api/google-calendar";
export function Connections() {
  const { syncNow, profile, supabaseAvailable, data, replaceCollection, notify } = useApp();
  const [service, set] = useState({ configured: false, connected: false });
  const [confirm, ask] = useState(false);
  const [selected, pick] = useState("");
  const [busy, loading] = useState(false);
  useEffect(() => {
    if (!window.My2027Android)
      fetch(path)
        .then((r) => r.json())
        .then(set)
        .catch(() => {});
  }, []);
  const events = data.calendarEvents.filter(
    (e) => !e.id.startsWith("gcal-") && e.startAt.startsWith(String(profile.activeYear)),
  );
  async function google(action: "publish" | "pull" | "disconnect") {
    const event = events.find((e) => e.id === selected);
    loading(true);
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          year: profile.activeYear,
          timezone: profile.timezone,
          event:
            event && action === "publish"
              ? {
                  id: event.id,
                  title: event.title,
                  startAt: event.startAt,
                  endAt: event.endAt,
                  allDay: event.allDay,
                  timezone: event.timezone,
                  rrule: event.rrule || undefined,
                }
              : undefined,
        }),
      });
      if (!res.ok) throw Error();
      if (action === "disconnect") {
        set({ ...service, connected: false });
        return;
      }
      if (action === "pull") {
        const now = new Date().toISOString();
        const incoming: CalendarEvent[] = (await res.json()).map((e: CalendarEvent) => ({
          ...e,
          description: "",
          notes: "",
          userId: profile.id,
          category: "google",
          timezone: profile.timezone,
          isBirthday: false,
          color: "#8077AB",
          createdAt: now,
          updatedAt: now,
        }));
        const map = new Map(data.calendarEvents.map((e) => [e.id, e]));
        for (const row of incoming) map.set(row.id, { ...map.get(row.id), ...row });
        await replaceCollection("calendarEvents", [...map.values()]);
        notify("تم تحديث المواعيد · " + incoming.length);
      } else notify("حُفظ الموعد في Google Calendar");
    } catch {
      notify("تعذّر الاتصال. أعيدي ربط التقويم وتحقّقي من الإذن.", "warning");
    } finally {
      loading(false);
    }
  }
  if (window.My2027Android) return null;
  return (
    <section className="folio-card space-y-3">
      <h2 className="font-bold">بين أجهزتي</h2>
      {!supabaseAvailable ? (
        <p>المزامنة تحتاج إعداد Supabase على الخادم.</p>
      ) : profile.isGuest ? (
        <Link className="index-link" href="/login">
          سجّلي الدخول للمزامنة
        </Link>
      ) : (
        <Button onClick={() => ask(true)}>مزامنة السجلات</Button>
      )}
      <BottomSheet
        open={confirm}
        title="مزامنة المفكّرة؟"
        onClose={() => {
          if (!busy) ask(false);
        }}
        sticker="books"
      >
        <p className="text-sm">
          سيتم دمج كل سجلات هذا الجهاز بما فيها الصور والصحّة واليوميات مع حساب {profile.email}. عند اختلاف
          نسختين من السجل نفسه نحتفظ بالأحدث. احفظي نسخة احتياطية قبل المتابعة.
        </p>
        <Button
          className="mt-3 w-full"
          disabled={busy}
          onClick={async () => {
            loading(true);
            try {
              await syncNow();
            } finally {
              loading(false);
              ask(false);
            }
          }}
        >
          مزامنة الآن
        </Button>
      </BottomSheet>
      <h3 className="font-bold">Google Calendar</h3>
      {!service.configured ? (
        <p>الربط يحتاج إعداد Google على الخادم. يمكنكِ استخدام ملف ICS أدناه.</p>
      ) : !service.connected ? (
        <a className="index-link" href={path + "?connect"}>
          ربط حساب Google
        </a>
      ) : (
        <>
          <p>
            تُحدّث المواعيد المستوردة عند كل استيراد. يُرسل العنوان والتوقيت والتكرار فقط عند نشر موعد. لا تُحذف
            المواعيد تلقائيًا.
          </p>
          <Button disabled={busy} onClick={() => google("pull")}>
            استيراد وتحديث مواعيد {profile.activeYear}
          </Button>
          <Select aria-label="النشر في Google Calendar" value={selected} onChange={(e) => pick(e.target.value)}>
            <option value="">اختاري موعدًا لنشره</option>
            {events.map((e) => (
              <option value={e.id} key={e.id}>
                {e.startAt.slice(0, 10)} · {e.title}
              </option>
            ))}
          </Select>
          <div className="spread">
            <Button disabled={busy || !selected} onClick={() => google("publish")}>
              نشر أو تحديث الموعد
            </Button>
            <button disabled={busy} onClick={() => google("disconnect")}>
              قطع الاتصال
            </button>
          </div>
        </>
      )}
    </section>
  );
}
