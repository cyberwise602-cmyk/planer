"use client";

import { diaryImage } from "@/components/ui/DiaryArt";
import { Rosette } from "@/components/ui/Folio";
import { InstallAppButton } from "@/components/layout/InstallPrompt";
import React, { useState } from "react";
import {
  Bell,
  Calendar,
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
} from "lucide-react";
import { LocalDataConfirmation } from "@/components/layout/LocalDataConfirmation";
import { useApp } from "@/context/AppContext";
import { BottomSheet, Button, Field, Input, ListGroup, ListRow, Select } from "@/components/ui/Primitives";
import { CURRENCIES, WORD_OF_YEAR_SUGGESTIONS } from "@/lib/constants";
import { THEMES } from "@/lib/themes";
import { CITIES } from "@/lib/domain/prayer";
import type { CurrencyCode, Locale, ThemeId } from "@/types/models";

type EditSheet = null | "clear" | "identity" | "region" | "planner";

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
          title="الاسم وكلمة العام"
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
      {/* Edit Sheet 1: Identity & Word of Year */}
      <BottomSheet open={sheet === "identity"} onClose={() => setSheet(null)} title="الاسم وكلمة العام">
        <div className="space-y-4">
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
