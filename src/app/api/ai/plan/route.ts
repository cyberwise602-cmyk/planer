import { requireAccessSession } from "@/lib/server/access-session";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { aiProposalSchema, getAIProviderStatus } from "@/lib/domain/ai";

export const maxDuration = 30;

const requestSchema = z.object({
  prompt: z.string().min(3).max(4000),
  locale: z.enum(["ar", "en", "fr"]).default("ar"),
  consents: z.object({
    core: z.boolean(),
    journal: z.boolean().default(false),
    health: z.boolean().default(false),
    finance: z.boolean().default(false),
    spiritual: z.boolean().default(false),
    cycle: z.boolean().default(false),
  }),
  context: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: NextRequest) {
  const { response: denied } = await requireAccessSession();
  if (denied) return denied;
  const status = getAIProviderStatus();
  if (!status.configured) {
    return NextResponse.json(
      {
        error: "provider_unconfigured",
        message:
          "لم يتم إعداد مزود الذكاء الاصطناعي على الخادم بعد. أضف AI_PROVIDER و AI_API_KEY في ملف البيئة لتفعيل الاقتراحات الحقيقية.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 });
  }

  if (!parsed.data.consents.core) {
    return NextResponse.json(
      { error: "consent_required", message: "يرجى منح إذن استخدام سياق التخطيط الأساسي أولاً." },
      { status: 403 }
    );
  }

  // Strip sensitive context unless explicit separate consent is true
  const sanitizedContext: Record<string, unknown> = {};
  if (parsed.data.context) {
    const raw = parsed.data.context;
    for (const key of ["goals", "tasks", "habits", "projects", "calendarEvents", "activeYear"]) {
      if (key in raw) sanitizedContext[key] = raw[key];
    }
    if (parsed.data.consents.journal && "journalEntries" in raw) sanitizedContext.journalEntries = raw.journalEntries;
    if (parsed.data.consents.health && "health" in raw) sanitizedContext.health = raw.health;
    if (parsed.data.consents.finance && "finance" in raw) sanitizedContext.finance = raw.finance;
    if (parsed.data.consents.spiritual && "spiritual" in raw) sanitizedContext.spiritual = raw.spiritual;
    if (parsed.data.consents.cycle && "cycle" in raw) sanitizedContext.cycle = raw.cycle;
  }

  const systemPrompt = `You are a calm, practical planning assistant for MY 2027.
Respond strictly in valid JSON matching: { "summary": string, "actions": Array<create_task | create_goal | create_habit | create_event | reschedule_task> }.
Do not diagnose medical or psychological conditions. Do not fabricate religious texts. Respond in language: ${parsed.data.locale}.`;

  try {
    const provider = status.provider!;
    const apiKey = process.env.AI_API_KEY!;
    const model = status.model!;
    let rawText = "";

    if (provider === "openai" || provider === "openai-compatible") {
      const baseUrl = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: JSON.stringify({ prompt: parsed.data.prompt, context: sanitizedContext }) },
          ],
        }),
      });
      if (!res.ok) {
        return NextResponse.json({ error: "provider_error", status: res.status }, { status: 502 });
      }
      const json = await res.json();
      rawText = json?.choices?.[0]?.message?.content || "";
    } else if (provider === "anthropic") {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: 1500,
          system: systemPrompt,
          messages: [{ role: "user", content: JSON.stringify({ prompt: parsed.data.prompt, context: sanitizedContext }) }],
        }),
      });
      if (!res.ok) return NextResponse.json({ error: "provider_error", status: res.status }, { status: 502 });
      const json = await res.json();
      rawText = json?.content?.[0]?.text || "";
    } else if (provider === "gemini") {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ parts: [{ text: JSON.stringify({ prompt: parsed.data.prompt, context: sanitizedContext }) }] }],
            generationConfig: { responseMimeType: "application/json" },
          }),
        }
      );
      if (!res.ok) return NextResponse.json({ error: "provider_error", status: res.status }, { status: 502 });
      const json = await res.json();
      rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    } else {
      return NextResponse.json({ error: "unsupported_provider" }, { status: 501 });
    }

    const parsedOutput = aiProposalSchema.safeParse(JSON.parse(rawText));
    if (!parsedOutput.success) {
      return NextResponse.json({ error: "invalid_ai_output", details: parsedOutput.error.flatten() }, { status: 502 });
    }

    return NextResponse.json({
      provider,
      model,
      proposal: parsedOutput.data,
    });
  } catch {
    return NextResponse.json({ error: "ai_request_failed" }, { status: 502 });
  }
}
