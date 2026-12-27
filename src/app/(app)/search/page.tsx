"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Badge, Card, EmptyState, Input, PageHeader } from "@/components/ui/Primitives";
import { runGlobalSearch } from "@/lib/domain/search";

export default function SearchPage() {
  const { preferences, data, updatePreferences } = useApp();
  const [query, setQuery] = useState("");

  const results = useMemo(
    () => runGlobalSearch(query, data, preferences.searchIncludeSensitive),
    [query, data, preferences.searchIncludeSensitive]
  );

  return (
    <div className="space-y-4">
      <PageHeader title="البحث الشامل" subtitle="يدعم تطبيع الحروف العربية (الألف، الهمزات، التاء المربوطة، التشكيل)." />

      <div className="relative">
        <Search className="h-4 w-4 text-muted absolute top-3.5 start-3.5 pointer-events-none" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث في المهام، الأهداف، المشاريع، الملاحظات، الكتب، الذكريات..."
          className="ps-10"
          autoFocus
        />
      </div>

      <Card className="flex flex-wrap gap-4 text-xs">
        <span className="font-semibold text-muted">تضمين الأقسام الحساسة في البحث:</span>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={preferences.searchIncludeSensitive.journal}
            onChange={(e) => updatePreferences({ searchIncludeSensitive: { ...preferences.searchIncludeSensitive, journal: e.target.checked } })}
          />
          اليوميات
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={preferences.searchIncludeSensitive.finance}
            onChange={(e) => updatePreferences({ searchIncludeSensitive: { ...preferences.searchIncludeSensitive, finance: e.target.checked } })}
          />
          المعاملات المالية
        </label>
      </Card>

      {!query.trim() ? (
        <EmptyState title="ابدأ بالكتابة للبحث" description="تبقى اليوميات والبيانات المالية خارج البحث افتراضيًا حتى تفعلها أعلاه." />
      ) : results.length === 0 ? (
        <EmptyState title="لا توجد نتائج مطابقة" description={`لم نعثر على ما يطابق «${query}».`} />
      ) : (
        <div className="space-y-2">
          {results.map((r) => (
            <Link key={`${r.category}-${r.id}`} href={r.href} className="block planner-card p-3.5 hover:border-primary transition-colors">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm text-ink">{r.title}</span>
                <Badge>{r.category}</Badge>
              </div>
              {r.subtitle ? <p className="text-xs text-muted mt-0.5">{r.subtitle}</p> : null}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
