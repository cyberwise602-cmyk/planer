import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { calculatePrayerTimes } from "@/lib/domain/prayer";
import { toISODate } from "@/lib/domain/dates";

const querySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  tz: z.string().min(1).default("Africa/Algiers"),
  method: z
    .enum([
      "MuslimWorldLeague",
      "Egyptian",
      "UmmAlQura",
      "Karachi",
      "NorthAmerica",
      "Dubai",
      "Qatar",
      "Kuwait",
      "Morocco",
      "Tunisia",
    ])
    .default("MuslimWorldLeague"),
  madhab: z.enum(["Shafi", "Hanafi"]).default("Shafi"),
});

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = querySchema.safeParse({
    date: sp.get("date") ?? undefined,
    lat: sp.get("lat"),
    lon: sp.get("lon"),
    tz: sp.get("tz") ?? "Africa/Algiers",
    method: sp.get("method") ?? "MuslimWorldLeague",
    madhab: sp.get("madhab") ?? "Shafi",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid coordinates or parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const times = calculatePrayerTimes(
      parsed.data.date ?? toISODate(),
      parsed.data.lat,
      parsed.data.lon,
      parsed.data.tz,
      {
        method: parsed.data.method,
        madhab: parsed.data.madhab,
        adjustments: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
      }
    );
    return NextResponse.json(times);
  } catch {
    return NextResponse.json({ error: "Failed to calculate prayer times" }, { status: 500 });
  }
}
