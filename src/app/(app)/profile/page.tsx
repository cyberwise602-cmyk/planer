"use client";

import { diaryImage } from "@/components/ui/DiaryArt";
import { Rosette } from "@/components/ui/Folio";
import { InstallAppButton } from "@/components/layout/InstallPrompt";
import React, { useRef, useState } from "react";
import {
  Bell,
  Calendar,
  Camera,
  Download,
  Globe,
  LogOut,
  MapPin,
  Palette,
  Shield,
  Crown, Pencil,
  Trash2,
  User,
  Wallet,
  X,
} from "lucide-react";
import { LocalDataConfirmation } from "@/components/layout/LocalDataConfirmation";
import { useApp } from "@/context/AppContext";
import { BottomSheet, Button, Field, Input, ListGroup, ListRow, Select } from "@/components/ui/Primitives";
import { CURRENCIES, WORD_OF_YEAR_SUGGESTIONS } from "@/lib/constants";
import { THEMES } from "@/lib/themes";
import { CITIES } from "@/lib/domain/prayer";
import type { CurrencyCode, Locale, ThemeId } from "@/types/models";

type EditSheet = null | "clear" | "identity" | "region" | "planner";

const AVATAR_PRESETS = [
  "bow",
  "tulips",
  "happy",
  "calm",
  "tea",
  "moon",
  "grateful",
  "berries",
  "lantern",
  "books",
  "camera",
  "cover",
] as const;

async function compressAvatarFile(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("يرجى اختيار ملف صورة صالح.");
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error("حجم الصورة كبير جدًا (الحد الأقصى 8MB).");
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("تعذر قراءة الصورة."));
      el.src = objectUrl;
    });
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("تعذر معالجة الصورة.");
    const minSide = Math.min(img.width, img.height);
    const sx = (img.width - minSide) / 2;
    const sy = (img.height - minSide) / 2;
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
    const webp = canvas.toDataURL("image/webp", 0.82);
    return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function ProfilePage() {
  const {
    profile,
    preferences,
    data,
    updateProfile,
    updatePreferences,
    signOutLocal,
    notify,
  } = useApp();

  const [sheet, setSheet] = useState<EditSheet>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setAvatarBusy(true);
    try {
      const dataUrl = await compressAvatarFile(file);
      await updateProfile({ avatarUrl: dataUrl });
      notify("تم تحديث صورة البروفايل.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر رفع الصورة.", "error");
    } finally {
      setAvatarBusy(false);
    }
  }

  const completedTasks = data.tasks.filter((t) => t.status === "completed" && !t.deletedAt).length;
  const activeGoals = data.goals.filter((g) => g.status === "active" || g.status === "completed").length;
  const memoriesCount = data.memories.length + data.achievements.length;

  const langLabel =
    profile.preferredLanguage === "ar" ? "العربية" : profile.preferredLanguage === "fr" ? "Français" : "English";

  return (
    <div className="personal space-y-5">
      <div className="portrait">
        <div className="scenery"><img src={diaryImage("morning")} alt="" className="size-full object-cover" /></div>
        <button aria-label="تعديل الملف الشخصي" onClick={()=>setSheet("identity")}>
          {!profile.avatarUrl && profile.fullName.trim() ?
            <span className="monogram">{profile.fullName.trim().charAt(0)}</span> :
            <img src={profile.avatarUrl || diaryImage("cover")} className={profile.avatarUrl ? "monogram" : "monogram default-photo"} alt=""/>}<Pencil size={23}/>
        </button>
        <h1>{profile.fullName || "مفكّرتي الشخصية"}</h1>
        <p>{profile.isGuest?"حساب محلي":profile.email} · {preferences.planSlug==="premium"?"عضوية مميّزة":"عضوية مجانية"}</p>
        <button className="word" onClick={()=>setSheet("identity")}>{profile.wordOfTheYear ? `كلمتي لعام ${profile.activeYear}  «${profile.wordOfTheYear}»` : "اختاري كلمة ترافقك هذا العام"}</button>
      </div>
      <div className="journey">
        <a href="/goals"><b>{activeGoals}</b>أهداف</a>
        <a href="/tasks"><b>{completedTasks}</b>مهام منجزة</a>
        <a href="/memories"><b>{memoriesCount}</b>ذكريات وإنجازات</a>
      </div>
      <section>
        <div className="spread"><h2>غلاف مفكّرتي</h2><a href="/settings/themes" className="index-link">كل المظاهر ←</a></div>
        <div className="swatches no-scrollbar">
          {Object.values(THEMES).map(theme=><button key={theme.id} aria-pressed={preferences.themeId===theme.id} aria-label={theme.nameAr}
            style={{background:theme.light.primary,color:theme.light.bg}} onClick={()=>{updatePreferences({themeId:theme.id});notify(`اخترت «${theme.nameAr}»`)}}>
            <Rosette className="size-6"/><span>{profile.activeYear}</span>
          </button>)}
        </div>
      </section>
      <ListGroup title="المعلومات الشخصية">
        <ListRow
          icon={<User className="h-4 w-4" />}
          title="الصورة والاسم وكلمة العام"
          value={profile.fullName || "إضافة"}
          onClick={() => setSheet("identity")}
          showChevron
        />
        <ListRow
          icon={<Crown className="h-4 w-4" />}
          title="العضوية والباقة"
          value={preferences.planSlug === "premium" ? "بريميوم" : "مجانية"}
          href="/settings/subscription"
          showChevron
        />
      </ListGroup>

      <ListGroup title="المظهر">
        <ListRow
          icon={<Palette className="h-4 w-4" />}
          title="الألوان والخطوط"
          value={preferences.themeId === "custom" ? "مخصص" : THEMES[preferences.themeId]?.nameAr}
          href="/settings/themes"
          showChevron
        />
      </ListGroup>
      <ListGroup title="اللغة والمنطقة">
        <ListRow
          icon={<Globe className="h-4 w-4" />}
          title="اللغة والعملة"
          value={`${langLabel} • ${profile.preferredCurrency}`}
          onClick={() => setSheet("region")}
          showChevron
        />
        <ListRow
          icon={<MapPin className="h-4 w-4" />}
          title="المدينة ومواقيت الصلاة"
          value={profile.city==="Algiers"?"الجزائر العاصمة":profile.city}
          onClick={() => setSheet("region")}
          showChevron
        />
      </ListGroup>

      <ListGroup title="تفضيلات التخطيط">
        <ListRow
          icon={<Calendar className="h-4 w-4" />}
          title="السنة وبداية الأسبوع والهجري"
          value={String(profile.activeYear)}
          onClick={() => setSheet("planner")}
          showChevron
        />
        <ListRow
          icon={<Wallet className="h-4 w-4" />}
          title="الأقسام المفعّلة والإعدادات"
          href="/settings"
          showChevron
        />
      </ListGroup>
      <ListGroup title="الإشعارات">
        <ListRow
          icon={<Bell className="h-4 w-4" />}
          title="التذكيرات وساعات الهدوء"
          value="إدارة"
          href="/reminders?tab=settings"
          showChevron
        />
      </ListGroup>

      <ListGroup title="الخصوصية والأمان">
        <ListRow
          icon={<Shield className="h-4 w-4" />}
          title="قفل المفكّرة والأذونات"
          value={preferences.privacyLockHash ? "مقفل" : "غير مقفل"}
          href="/settings/privacy"
          showChevron
        />
      </ListGroup>
      <ListGroup title="إدارة الحساب">
        <ListRow
          icon={<Download className="h-4 w-4" />}
          title="تصدير بياناتي والطباعة"
          href="/settings/export"
          showChevron
        />
        {profile.isGuest ? (
          <ListRow
            icon={<User className="h-4 w-4" />}
            title="الترقية إلى حساب سحابي"
            subtitle="يتطلب تفعيل المزامنة السحابية"
            href="/register"
            showChevron
          />
        ) : (
          <ListRow
            icon={<LogOut className="h-4 w-4" />}
            title="تسجيل الخروج"
            onClick={signOutLocal}
          />
        )}
        <ListRow
          icon={<Trash2 className="h-4 w-4" />}
          title="مسح البيانات المحلية"
          danger
          onClick={() => setSheet("clear")}
        />
      </ListGroup>

      <InstallAppButton/>
      {sheet === "clear" && <LocalDataConfirmation action="clear" onClose={() => setSheet(null)} />}
      {/* Edit Sheet 1: Identity, Avatar & Word of Year */}
      <BottomSheet open={sheet === "identity"} onClose={() => setSheet(null)} title="الصورة والاسم وكلمة العام">
        <div className="space-y-4">
          <div className="flex flex-col items-center gap-3 pb-2">
            <div className="relative">
              {!profile.avatarUrl && profile.fullName.trim() ? (
                <span className="monogram flex h-24 w-24 items-center justify-center rounded-full bg-surface-alt text-3xl font-bold text-primary border-2 border-surface shadow-sm">
                  {profile.fullName.trim().charAt(0)}
                </span>
              ) : (
                <img
                  src={profile.avatarUrl || diaryImage("cover")}
                  alt="صورة البروفايل"
                  className="h-24 w-24 rounded-full object-cover bg-surface-alt border-2 border-surface shadow-sm"
                />
              )}
              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => fileInputRef.current?.click()}
                aria-label="رفع صورة من الجهاز"
                className="absolute bottom-0 end-0 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-text shadow-md cursor-pointer disabled:opacity-60"
              >
                <Camera className="h-4 w-4" />
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="sr-only"
            />

            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={avatarBusy}
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera className="h-4 w-4" />
                {avatarBusy ? "جاري المعالجة..." : "اختيار صورة من الجهاز"}
              </Button>
              {profile.avatarUrl ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    await updateProfile({ avatarUrl: undefined });
                    notify("تمت إزالة صورة البروفايل.", "info");
                  }}
                >
                  <X className="h-4 w-4" />
                  إزالة
                </Button>
              ) : null}
            </div>

            <div className="w-full space-y-2 pt-1">
              <p className="text-xs font-semibold text-muted text-center">أو اختاري صورة من المجموعة</p>
              <div className="grid grid-cols-6 gap-2">
                {AVATAR_PRESETS.map((name) => {
                  const src = diaryImage(name);
                  const selected = profile.avatarUrl === src;
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={async () => {
                        await updateProfile({ avatarUrl: src });
                        notify("تم تحديث صورة البروفايل.");
                      }}
                      aria-label={`اختيار ${name}`}
                      aria-pressed={selected}
                      className={`aspect-square overflow-hidden rounded-full bg-surface-alt p-0.5 transition cursor-pointer ${
                        selected ? "ring-2 ring-primary ring-offset-2 ring-offset-surface" : "border border-line hover:border-primary/50"
                      }`}
                    >
                      <img src={src} alt="" className="h-full w-full rounded-full object-cover" loading="lazy" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <Field label="الاسم الذي تفضل أن نناديك به">
            <Input
              value={profile.fullName}
              onChange={(e) => updateProfile({ fullName: e.target.value })}
              placeholder="مثال: سارة / أمين"
            />
          </Field>
          <Field label="كلمة العام">
            <Input
              value={profile.wordOfTheYear}
              onChange={(e) => updateProfile({ wordOfTheYear: e.target.value })}
              placeholder="سكينة، توازن، إنجاز..."
            />
          </Field>
          <div className="flex flex-wrap gap-1.5">
            {WORD_OF_YEAR_SUGGESTIONS.map((w) => (
              <button
                key={w.key}
                type="button"
                onClick={() => updateProfile({ wordOfTheYear: w.ar })}
                className={`rounded-full px-3 py-1.5 text-xs cursor-pointer ${
                  profile.wordOfTheYear === w.ar ? "bg-primary text-primary-text" : "bg-surface-alt text-ink"
                }`}
              >
                {w.ar}
              </button>
            ))}
          </div>
          <Button className="w-full" onClick={() => { setSheet(null); notify("تم التحديث."); }}>حفظ</Button>
        </div>
      </BottomSheet>

      {/* Edit Sheet 2: Language, Currency & City */}
      <BottomSheet open={sheet === "region"} onClose={() => setSheet(null)} title="اللغة والمنطقة">
        <div className="space-y-4">
          <Field label="اللغة">
            <Select value={profile.preferredLanguage} onChange={(e) => updateProfile({ preferredLanguage: e.target.value as Locale })}>
              <option value="ar">العربية (RTL)</option>
              <option value="en">English (LTR)</option>
              <option value="fr">Français (LTR)</option>
            </Select>
          </Field>
          <Field label="العملة الافتراضية">
            <Select value={profile.preferredCurrency} onChange={(e) => updateProfile({ preferredCurrency: e.target.value as CurrencyCode })}>
              {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.labelAr}</option>)}
            </Select>
          </Field>
          <Field label="المدينة (لمواقيت الصلاة)">
            <Select
              value={profile.city==="Algiers"?"الجزائر العاصمة":profile.city}
              onChange={(e) => {
                const c = CITIES.find((x) => x.nameAr === e.target.value || x.nameEn === e.target.value);
                if (c) updateProfile({ city: c.nameAr, country: c.country, latitude: c.lat, longitude: c.lon, timezone: c.timezone });
              }}
            >
              {CITIES.map((c) => <option key={c.nameEn} value={c.nameAr}>{c.nameAr} ({c.country})</option>)}
            </Select>
          </Field>
          <Button className="w-full" onClick={() => { setSheet(null); notify("تم حفظ تفضيلات المنطقة."); }}>حفظ</Button>
        </div>
      </BottomSheet>

      {/* Edit Sheet 3: Planner Preferences */}
      <BottomSheet open={sheet === "planner"} onClose={() => setSheet(null)} title="تفضيلات المخطط">
        <div className="space-y-4">
          <Field label="السنة النشطة">
            <Select value={String(profile.activeYear)} onChange={(e) => updateProfile({ activeYear: Number(e.target.value) })}>
              {[2026, 2027, 2028, 2029, 2030, 2031].map((y) => <option key={y} value={y}>{y}</option>)}
            </Select>
          </Field>
          <Field label="بداية الأسبوع">
            <Select value={String(profile.firstDayOfWeek)} onChange={(e) => updateProfile({ firstDayOfWeek: Number(e.target.value) })}>
              <option value="6">السبت</option>
              <option value="0">الأحد</option>
              <option value="1">الإثنين</option>
            </Select>
          </Field>
          <Field label="تعديل التاريخ الهجري (أيام)">
            <Select value={String(profile.hijriOffsetDays)} onChange={(e) => updateProfile({ hijriOffsetDays: Number(e.target.value) })}>
              {[-2, -1, 0, 1, 2].map((d) => <option key={d} value={d}>{d > 0 ? `+${d}` : d}</option>)}
            </Select>
          </Field>
          <label className="flex items-center justify-between text-sm py-1">
            <span>إظهار التاريخ الهجري</span>
            <input type="checkbox" checked={profile.showHijri} onChange={(e) => updateProfile({ showHijri: e.target.checked })} />
          </label>
          <Button className="w-full" onClick={() => { setSheet(null); notify("تم الحفظ."); }}>حفظ</Button>
        </div>
      </BottomSheet>
    </div>
  );
}
