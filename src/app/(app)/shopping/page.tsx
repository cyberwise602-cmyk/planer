"use client";

import React, { useMemo, useState } from "react";
import { Check, Download, Plus, ShoppingBasket, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button, EmptyState, Input, PageHeader, Select } from "@/components/ui/Primitives";
import { StoryIllustration } from "@/components/ui/StoryIllustration";
import { uid } from "@/lib/utils";
import type { ShoppingSection } from "@/types/models";

const SECTIONS: { key: ShoppingSection; label: string }[] = [
  { key: "produce", label: "خضر وفواكه" },
  { key: "pantry", label: "مواد غذائية ومونة" },
  { key: "dairy_meat", label: "ألبان ولحوم" },
  { key: "household", label: "مستلزمات منزلية" },
  { key: "ramadan", label: "مشتريات رمضان" },
  { key: "other", label: "أخرى" },
];

export default function ShoppingListPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const [itemTitle, setItemTitle] = useState("");
  const [quantity, setQuantity] = useState("");
  const [section, setSection] = useState<ShoppingSection>("produce");

  const items = data.shoppingItems;
  const checkedCount = items.filter((i) => i.checked).length;

  const grouped = useMemo(() => {
    return SECTIONS.map((sec) => ({
      ...sec,
      list: items
        .filter((i) => i.section === sec.key)
        .sort((a, b) => Number(a.checked) - Number(b.checked) || b.createdAt.localeCompare(a.createdAt)),
    })).filter((g) => g.list.length > 0);
  }, [items]);

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    if (!itemTitle.trim()) return;
    const now = new Date().toISOString();
    await upsertItem("shoppingItems", {
      id: uid(),
      userId: profile.id,
      title: itemTitle.trim(),
      quantity: quantity.trim() || undefined,
      section,
      checked: false,
      createdAt: now,
      updatedAt: now,
    });
    setItemTitle("");
    setQuantity("");
  }

  async function toggleItem(id: string) {
    const it = items.find((x) => x.id === id);
    if (!it) return;
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(12);
    }
    await upsertItem("shoppingItems", {
      ...it,
      checked: !it.checked,
      updatedAt: new Date().toISOString(),
    });
  }

  async function clearChecked() {
    const toRemove = items.filter((i) => i.checked);
    for (const it of toRemove) {
      await removeItem("shoppingItems", it.id);
    }
    if (toRemove.length > 0) notify("تم مسح المشتريات المنجزة.");
  }

  async function importFromRamadan() {
    const existingNames = new Set(items.map((i) => i.title.trim().toLowerCase()));
    const ramadanGroceries = data.ramadanPlans.flatMap((p) => p.groceryList).filter((g) => !g.done);
    let added = 0;
    const now = new Date().toISOString();
    for (const g of ramadanGroceries) {
      const clean = g.item.trim();
      if (!clean || existingNames.has(clean.toLowerCase())) continue;
      existingNames.add(clean.toLowerCase());
      await upsertItem("shoppingItems", {
        id: uid(),
        userId: profile.id,
        title: clean,
        section: "ramadan",
        checked: false,
        createdAt: now,
        updatedAt: now,
      });
      added++;
    }
    notify(added > 0 ? `تم استيراد ${added} غرضًا من قائمة رمضان.` : "لا توجد أغراض جديدة للاستيراد من رمضان.", added > 0 ? "success" : "info");
  }

  async function importFromMeals() {
    const existingNames = new Set(items.map((i) => i.title.trim().toLowerCase()));
    const mealIngredients = data.mealPlans.flatMap((m) => m.ingredients || []);
    let added = 0;
    const now = new Date().toISOString();
    for (const raw of mealIngredients) {
      const clean = raw.trim();
      if (!clean || existingNames.has(clean.toLowerCase())) continue;
      existingNames.add(clean.toLowerCase());
      await upsertItem("shoppingItems", {
        id: uid(),
        userId: profile.id,
        title: clean,
        section: "pantry",
        checked: false,
        createdAt: now,
        updatedAt: now,
      });
      added++;
    }
    notify(added > 0 ? `تم استيراد ${added} مكوّنًا من مخطط الوجبات.` : "لا توجد مكونات جديدة في مخطط الوجبات.", added > 0 ? "success" : "info");
  }

  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title="قائمة التسوق"
        subtitle="أضيفي غرضًا أو استوردي قائمة جاهزة."
        action={
          checkedCount > 0 ? (
            <button
              type="button"
              onClick={clearChecked}
              className="rounded-full bg-surface-alt px-3 py-1.5 text-xs font-medium text-muted hover:text-ink cursor-pointer"
            >
              مسح المنجز ({checkedCount})
            </button>
          ) : null
        }
      />

      {/* Quick Add Form */}
      <form onSubmit={addItem} className="rounded-2xl bg-surface p-3.5 space-y-2.5">
        <div className="flex gap-2">
          <Input
            value={itemTitle}
            onChange={(e) => setItemTitle(e.target.value)}
            placeholder="ماذا تحتاجين؟"
            className="flex-1"
          />
          <Input
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="الكمية"
            className="w-20"
          />
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={section}
            onChange={(e) => setSection(e.target.value as ShoppingSection)}
            className="flex-1 min-h-[40px] text-xs"
          >
            {SECTIONS.map((s) => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </Select>
          <Button type="submit" size="sm">
            <Plus className="h-4 w-4" />
            <span>إضافة</span>
          </Button>
        </div>
      </form>

      {/* One-tap smart imports */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={importFromMeals}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-xs font-medium text-ink cursor-pointer"
        >
          <Download className="h-3.5 w-3.5 text-primary" />
          <span>استيراد من الوجبات</span>
        </button>
        <button
          type="button"
          onClick={importFromRamadan}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-xs font-medium text-ink cursor-pointer"
        >
          <Download className="h-3.5 w-3.5 text-primary" />
          <span>استيراد من رمضان</span>
        </button>
      </div>

      {/* Grouped Shopping Items */}
      {grouped.length === 0 ? (
        <div className="flex flex-col items-center text-center py-4 space-y-2.5">
          <StoryIllustration name="shopping-basket" alt="سلة التسوق" size="lg" className="h-36 w-36 rounded-3xl" priority />
          <h2 className="font-editorial text-xl font-bold text-ink">سلتك فارغة حاليًا</h2>
          <p className="text-xs text-muted max-w-[260px] leading-relaxed">
            ستظهر مشترياتك هنا مرتّبة حسب القسم.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map((group) => (
            <section key={group.key} className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-primary" />
                <h2 className="text-xs font-bold text-ink">{group.label}</h2>
                <span className="text-[11px] text-muted tabular-nums">({group.list.length})</span>
              </div>
              <div className="divide-y divide-ink/8 rounded-2xl bg-surface border border-ink/7 px-3.5">
                {group.list.map((it) => (
                  <div key={it.id} className="flex items-center gap-3 py-3">
                    <button
                      type="button"
                      onClick={() => toggleItem(it.id)}
                      aria-pressed={it.checked}
                      aria-label={it.title}
                      className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-[1.5px] cursor-pointer transition-all ${
                        it.checked ? "border-primary bg-primary text-primary-text" : "border-ink/28"
                      }`}
                    >
                      {it.checked ? <Check className="h-3 w-3" strokeWidth={2.5} /> : null}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleItem(it.id)}
                      className="flex-1 text-start min-w-0 cursor-pointer"
                    >
                      <span className={`text-sm ${it.checked ? "line-through text-muted/70" : "text-ink"}`}>
                        {it.title}
                      </span>
                      {it.quantity ? (
                        <span className="ms-2 rounded-full bg-surface-alt px-2 py-0.5 text-[11px] text-muted">
                          {it.quantity}
                        </span>
                      ) : null}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem("shoppingItems", it.id)}
                      aria-label={`حذف ${it.title}`}
                      className="p-1 text-muted/40 hover:text-danger cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
