"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Heart, Sparkles, Stars } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { diaryImage, Sticker } from "@/components/ui/DiaryArt";
import { THEMES } from "@/lib/themes";
import styles from "./FirstVisit.module.css";

const choices = [
  { id: "soft-pink", art: "classic/bloom", scene: "desk", label: "وردي ناعم" },
  { id: "lavender", art: "classic/lavender", scene: "wishes", label: "بنفسجي الخزامى" },
  { id: "botanical", art: "classic/leaf", scene: "garden", label: "أخضر الزيتون" },
  { id: "ocean-blue", art: "bottle", scene: "terrace", label: "أزرق السماء" },
] as const;
type Color = (typeof choices)[number];
type Step = "name" | "color" | "saving" | "hello" | "entered";

export function FirstVisit({ children }: { children: React.ReactNode }) {
  const { profile, preferences, activeAccessUser, hydrated } = useApp();
  if (!hydrated || !activeAccessUser) {
    return (
      <main className={styles.wait} role="status" aria-label="نجهّز مفكّرتكِ">
        <Sticker name="bow" />
      </main>
    );
  }
  return (
    <Welcome
      key={activeAccessUser.userId}
      initialName={profile.fullName === activeAccessUser.label ? "" : profile.fullName}
      initialColor={choices.find((c) => c.id === preferences.themeId) ?? choices[0]}
      pending={!!profile.firstVisitPending && !profile.onboardingCompleted}
    >
      {children}
    </Welcome>
  );
}

function Welcome({
  children,
  initialName,
  initialColor,
  pending,
}: {
  children: React.ReactNode;
  initialName: string;
  initialColor: Color;
  pending: boolean;
}) {
  const { profile, finishWelcome } = useApp();
  const [step, setStep] = useState<Step>(pending ? "name" : "entered");
  const [name, setName] = useState(initialName);
  const [choice, setChoice] = useState<Color>(initialColor);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const nickname = name.trim();
  const saving = step === "saving";
  const choosing = step === "color" || saving;
  const hello = step === "hello";

  useEffect(() => {
    if (step === "entered" || step === "saving") return;
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
    if (step !== "hello") return;
    const timer = window.setTimeout(() => setStep("entered"), 3400);
    return () => window.clearTimeout(timer);
  }, [step]);

  if (step === "entered") return <>{children}</>;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (saving || !nickname) return;
    setError("");
    if (step === "name") {
      setStep("color");
      return;
    }
    setStep("saving");
    try {
      await finishWelcome(nickname, choice.id);
      setStep("hello");
    } catch {
      setError("تعذّر حفظ اختياراتكِ. تحقّقي من مساحة الجهاز وحاولي مجددًا.");
      setStep("color");
    }
  }

  const palette = THEMES[choice.id].light;
  return (
    <main
      className={styles.stage}
      dir="rtl"
      lang="ar"
      style={
        {
          "--tint": palette.primary,
          "--paper": palette.surfaceAlt,
          "--ink": palette.text,
          "--page": palette.bg,
        } as React.CSSProperties
      }
    >
      <article className={styles.card}>
        <div className={styles.scene}>
          <img className={styles.landscape} alt="" src={diaryImage(choice.scene)} key={choice.id} />
          <span className={styles.year} dir="ltr">
            <i>My</i> {profile.activeYear}
          </span>
          <div className={styles.mascot} key={hello ? "hello" : choosing ? "color" : "name"} aria-hidden>
            <Stars size={24} />
            <Sticker name={hello ? "grateful" : choosing ? "excited" : "happy"} />
            <Heart size={20} />
          </div>
        </div>
        <div className={styles.page} key={hello ? "hello" : choosing ? "color" : "name"}>
          <h1 tabIndex={-1} ref={heading}>
            {hello ? (
              <>
                نوّرتِ مفكّرتكِ يا <bdi>{nickname}</bdi>!
              </>
            ) : choosing ? (
              "أيّ لون يشبهكِ؟"
            ) : (
              "يا هلا بكِ!"
            )}
          </h1>
          {hello ? (
            <div>
              <p>جهّزت لكِ أوّل صفحة. نبدأ سوا؟</p>
              <div className={styles.keepsake} aria-hidden>
                <Sparkles />
                <Sticker name="classic/book" />
                <Sparkles />
              </div>
              <button className={styles.primary} onClick={() => setStep("entered")}>
                افتحي مفكّرتي <ArrowLeft size={19} />
              </button>
            </div>
          ) : (
            <form onSubmit={submit}>
              {choosing ? (
                <>
                  <p>اختاري لون مفكّرتكِ، ويمكنكِ تغييره متى شئتِ.</p>
                  <fieldset className={styles.palette} disabled={saving}>
                    <legend className="sr-only">لون المفكّرة</legend>
                    {choices.map((color) => (
                      <label
                        key={color.id}
                        style={
                          {
                            "--chip": THEMES[color.id].light.surfaceAlt,
                            "--mark": THEMES[color.id].light.primary,
                          } as React.CSSProperties
                        }
                      >
                        <input
                          type="radio"
                          name="theme"
                          value={color.id}
                          checked={choice.id === color.id}
                          onChange={() => setChoice(color)}
                        />
                        <Sticker name={color.art} />
                        {color.label}
                        {choice.id === color.id && <Check size={17} strokeWidth={3} aria-hidden />}
                      </label>
                    ))}
                  </fieldset>
                  {error && <p role="alert">{error}</p>}
                </>
              ) : (
                <>
                  <p>أنا لوزة، رفيقتكِ في مفكّرة {profile.activeYear} ♡</p>
                  <label className={styles.name}>
                    كيف تحبّين أن أناديكِ؟
                    <input
                      required
                      autoComplete="nickname"
                      enterKeyHint="next"
                      dir="auto"
                      maxLength={32}
                      placeholder="اسمكِ أو اسم مستعار"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </label>
                </>
              )}
              <button className={styles.primary} type="submit" disabled={saving || !nickname}>
                {saving ? "أجهّز مفكّرتكِ…" : choosing ? "هذا لوني" : "اختيار لون مفكّرتي"}
                {choosing ? <Heart size={18} /> : <ArrowLeft size={19} />}
              </button>
              {choosing && (
                <button
                  type="button"
                  disabled={saving}
                  className={styles.back}
                  onClick={() => {
                    setError("");
                    setStep("name");
                  }}
                >
                  <ArrowRight size={16} /> تعديل الاسم
                </button>
              )}
            </form>
          )}
        </div>
      </article>
    </main>
  );
}
