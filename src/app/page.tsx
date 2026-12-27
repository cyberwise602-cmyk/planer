"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BatteryFull, CheckCircle2, ChevronLeft, Download, Heart, Menu, Plus, Share, Signal, Smartphone, Wifi, X } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { diaryImage } from "@/components/ui/DiaryArt";
import styles from "./landing.module.css";

const features = [
  ["planner", "تخطيط يومي", "رتّبي مواعيدكِ واختاري أهم ثلاث مهام لليوم.", "/planner/daily"],
  ["tulips", "متابعة العادات", "ابني عاداتكِ خطوة بخطوة وتابعي أيام الالتزام.", "/habits"],
  ["happy", "حديقة المزاج", "سجّلي شعوركِ كل يوم واكتشفي كيف يتغيّر مع الوقت.", "/mood-garden"],
  ["letter", "يومياتكِ", "اكتبي عن يومكِ واحتفظي بتفاصيله الصغيرة.", "/journal"],
];
const questions = [
  ["هل أحتاج إلى حساب أو كود دخول؟", "نعم، الدخول متاح فقط عبر التطبيق المثبّت على جهازكِ وبكود دخول خاص يُصدره الأدمن. كل كود يملك مساحة بيانات مستقلة ومعزولة تمامًا."],
  ["هل يمكن استخدام المفكرة من المتصفح مباشرة؟", "لا، يجب حفظ الموقع على الشاشة الرئيسية كتطبيق (PWA) دون الحاجة لتنزيل APK، ثم فتحه من أيقونته وإدخال كود التفعيل."],
  ["هل تعمل المفكرة من دون إنترنت؟", "بعد التثبيت وأول تفعيل بكود الدخول، يمكنكِ استخدام المفكرة دون إنترنت. تُحفظ بياناتكِ محليًا ومعزولة لحسابكِ على جهازكِ."],
  ["هل يمكنني تثبيتها على الآيفون؟", "نعم، افتحي الموقع في Safari، ثم اختاري «مشاركة» و«إضافة إلى الشاشة الرئيسية». ستحصلين على أيقونة تفتح التطبيق في نافذة مستقلة."],
];

function Preview() {
  return (
    <div className={styles.art} dir="ltr">
      <svg className={styles.doodles} viewBox="0 0 600 600" fill="none" aria-hidden="true">
        <defs>
          <path id="twinkle" d="M0 -22 Q2 -2 16 0 Q2 2 0 22 Q-2 2 -16 0 Q-2 -2 0 -22Z" fill="#ffd782" stroke="#e69953" strokeWidth="1.6"/>
        </defs>
        <g strokeLinecap="round">
          <path d="M-25 341C70 388 144 286 84 281C31 277 42 386 175 361M452 248C538 264 581 197 537 180C500 165 499 239 608 216" stroke="#e990a6" strokeWidth="2.4" strokeDasharray="7 8"/>
          <path d="M467 118C449 97 451 72 464 74C472 75 474 87 474 93C499 60 524 96 467 118Z" fill="#ffccda" stroke="#e17691" strokeWidth="3.5" strokeLinejoin="round"/>
          <path d="M130 456q-15 -32 -29 -22t29 22q8 -24 -1 -26t-7 9" stroke="#de7894" strokeWidth="3"/>
          <path d="M475 351l18 -9m-8 24l24 -3m-25 20l14 6" stroke="#e68aa1" strokeWidth="5"/>
          <use href="#twinkle" x="102" y="224"/>
          <use href="#twinkle" transform="translate(126 199) scale(.57)"/>
          <use href="#twinkle" x="518" y="299"/>
          <use href="#twinkle" transform="translate(542 277) scale(.53)"/>
          <use href="#twinkle" transform="translate(211 522) scale(.78)"/>
        </g>
      </svg>
      <div className={styles.phone}>
        <div className={styles.display}>
          <div className={styles.status} aria-hidden="true">
            9:41<span><Signal/><Wifi/><BatteryFull/></span>
          </div>
          <img width="391" height="845" src="/illustrations/diary/preview.png" fetchPriority="high" alt="معاينة صفحة اليوم في مفكرة My 2027" />
        </div>
      </div>
      <img className={styles.bow} src={diaryImage("bow")} alt="" />
      <img className={styles.cat} src={diaryImage("grateful")} alt="" />
      <img className={styles.tea} src={diaryImage("tea")} alt="" />
    </div>
  );
}

type Device = "android" | "ios" | "desktop";
type InstallEvent = Event & { prompt: () => Promise<void> };

export default function LandingPage() {
  const router = useRouter();
  const [guideOpen, setGuideOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [device, setDevice] = useState<Device>("desktop");
  const [tab, setTab] = useState<Device>("android");
  const [install, setInstall] = useState<InstallEvent>();
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone) {
      router.replace("/dashboard");
      return;
    }
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setDevice(ios ? "ios" : /Android/.test(navigator.userAgent) ? "android" : "desktop");
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstall(event as InstallEvent);
    };
    const onInstalled = () => {
      setInstall(undefined);
      setInstalled(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [router]);

  function showGuide(platform: Device) {
    setMenu(false);
    setTab(platform);
    setGuideOpen(true);
  }

  async function requestInstall() {
    if (!install || device === "ios") {
      showGuide(device);
      return;
    }
    setInstall(undefined);
    try {
      await install.prompt();
    } catch {
      showGuide(device);
    }
  }

  return (
    <div className={styles.landing} lang="ar" dir="rtl" id="home">
      <header className={styles.header}>
        <div className={styles.bar}>
          <a className={styles.brand} href="#home" dir="ltr">
            <span><i>My</i> 2027</span>
            <img src={diaryImage("bow")} alt="" width="55" height="50" />
          </a>
          <nav id="links" className={styles.links} data-open={menu} aria-label="أقسام الصفحة" onClick={() => setMenu(false)}>
            <a href="#home">الرئيسية</a>
            <a href="#features">المميزات</a>
            <button onClick={() => showGuide(device)}>طريقة التثبيت</button>
            <a href="#faq">الأسئلة الشائعة</a>
          </nav>
          <button type="button" onClick={() => showGuide(device)} className={styles.open}><Download size={18} /> تثبيت التطبيق</button>
          <button className={styles.menu} aria-label={menu ? "إغلاق القائمة" : "فتح القائمة"} aria-expanded={menu} aria-controls="links" onClick={() => setMenu(!menu)}>
            {menu ? <X/> : <Menu/>}
          </button>
        </div>
      </header>
      <main>
        <section className={styles.hero} aria-labelledby="title">
          <div className={styles.copy}>
            <span className={styles.kicker}><Heart size={16} fill="currentColor"/> مفكّرتكِ الشخصية لعام 2027</span>
            <h1 id="title">
              يومكِ أرتب،<br/>
              <span>وحياتكِ ألطف
                <svg className={styles.heart} viewBox="0 0 80 78" fill="none" aria-hidden="true">
                  <path d="M58 67C35 56 -3 39 7 19C14 4 36 18 44 34C40 5 62 -3 70 12C77 26 68 50 58 67Z" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <svg className={styles.underline} viewBox="0 0 220 23" fill="none" aria-hidden="true">
                  <path d="M4 16Q94 -6 216 11M45 20Q112 10 183 15" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/>
                </svg>
              </span>
            </h1>
            <p>احفظي المفكّرة على شاشتكِ الرئيسية كتطبيق (دون ملف APK)، ثم أدخلي كود الدخول الخاص بكِ لتبدئي رحلتكِ.</p>
            <div className={styles.actions}>
              {installed ? (
                <Link href="/dashboard" className={styles.primary}><CheckCircle2 size={20}/> فتح التطبيق</Link>
              ) : (
                <button className={styles.primary} onClick={requestInstall}>
                  <svg className={styles.glints} viewBox="0 0 36 32" aria-hidden="true">
                    <path d="M23 1Q24 12 34 13Q24 14 23 25Q22 14 12 13Q22 12 23 1Z"/>
                    <path d="M8 16Q9 23 15 24Q9 25 8 31Q7 25 1 24Q7 23 8 16Z"/>
                  </svg>
                  <Download/> تثبيت التطبيق
                </button>
              )}
              <button type="button" onClick={() => showGuide(device)} className={styles.secondary}>طريقة التثبيت <ChevronLeft size={16}/></button>
            </div>
            <div className={styles.note}>
              <span><Smartphone size={16}/> أندرويد وآيفون والكمبيوتر</span>
              <button aria-haspopup="dialog" onClick={() => showGuide(device)}>
                خطوات التثبيت <ChevronLeft size={15}/>
              </button>
            </div>
          </div>
          <Preview/>
        </section>
        <section className={styles.features} id="features">
          <h2><img src={diaryImage("bow")} alt=""/>كلّ يومكِ في مكان واحد</h2>
          <div className={styles.grid}>
            {features.map(([art, title, text, href]) => (
              <Link key={href} href={href}>
                <img src={diaryImage(art)} alt="" width="94" height="90"/>
                <h3>{title}</h3>
                <p>{text}</p>
              </Link>
            ))}
          </div>
        </section>
        <section className={styles.faq} id="faq">
          <h2>الأسئلة الشائعة</h2>
          {questions.map(([title, answer]) => (
            <details key={title}>
              <summary>{title}<Plus size={20}/></summary>
              <p>{answer}</p>
            </details>
          ))}
        </section>
      </main>
      <BottomSheet open={guideOpen} onClose={() => setGuideOpen(false)} title="تثبيت المفكرة" sticker="bow" className={styles.guide}>
        <div className={styles.platforms}>
          {(["android", "ios", "desktop"] as const).map((id, i) => (
            <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{["أندرويد", "آيفون", "كمبيوتر"][i]}</button>
          ))}
        </div>
        {installed && tab === device ? (
          <p className={styles.success} role="status"><CheckCircle2 size={20}/> تمّ تثبيت المفكرة على جهازكِ.</p>
        ) : tab === "android" ? (
          <ol>
            <li>افتحي الموقع في Chrome على هاتف أندرويد.</li>
            <li>اضغطي قائمة المتصفح ⋮ واختاري «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li>
            <li>أكّدي التثبيت، ثم افتحي المفكرة من الشاشة الرئيسية.</li>
          </ol>
        ) : tab === "ios" ? <ol>
          <li>افتحي هذه الصفحة في Safari.</li>
          <li>اضغطي على «مشاركة» <Share size={17}/> واختاري «إضافة إلى الشاشة الرئيسية».</li>
          <li>فعّلي «فتح كتطبيق ويب» إذا ظهر، ثم اختاري «إضافة».</li>
        </ol> : (
          <p>افتحي الموقع في Chrome أو Edge على الكمبيوتر. من قائمة المتصفح أو شريط العنوان، اختاري «تثبيت التطبيق» إذا كان متاحًا.</p>
        )}
        {install && !installed && tab === device && tab !== "ios" && (
          <button className={styles.primary} onClick={requestInstall}><Download/> تثبيت التطبيق</button>
        )}
      </BottomSheet>
    </div>
  );
}
