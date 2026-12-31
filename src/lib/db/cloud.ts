"use client";

export interface CloudUser { id: string; name: string; email: string }

export async function cloudRequest(path: string, data?: object) {
  const response = await fetch("/api/auth/" + path, {
    cache: "no-store", method: data ? "POST" : "GET",
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  if (response.status === 401 || response.status === 403) throw new Error("تحققي من بيانات الدخول وصلاحية الكود.");
  if (response.status === 503) throw new Error("خدمة الحسابات أو البريد غير متاحة حاليًا.");
  if (!response.ok) throw new Error("تعذّر إتمام الطلب. تحققي من البيانات وحاولي مجددًا.");
  return await response.json() as { user?: CloudUser; url?: string; token?: string } | null;
}
