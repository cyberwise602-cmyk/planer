"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BatteryFull, CheckCircle2, Download, Images, KeyRound, Menu, Plus, Share, Signal, Wifi, X } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { diaryImage } from "@/components/ui/DiaryArt";
import { HomeScreenshot, JournalSample, ScreenTour, ScreenshotViewer } from "./LandingTour";
import styles from "./landing.module.css";

const steps = [
  ["planner","ثبّتي المفكّرة","اختاري جهازكِ في دليل التثبيت، ثم أضيفي المفكّرة إلى الشاشة الرئيسية."],
  ["letter","أدخلي كود الدخول","افتحي أيقونة My 2027 واتّصلي بالإنترنت لتفعيل الكود الذي حصلتِ عليه من الإدارة."],
  ["happy","تعرّفي على لوزة","اختاري اسمكِ أو لقبًا تحبّينه ولون مفكّرتكِ. تستقبلكِ لوزة باسمكِ وتفتح لكِ صفحة اليوم."],
];

const questions = [
  ["كيف أحصل على كود الدخول؟", "تواصلي مع إدارة المفكّرة للحصول على كودكِ الخاص. يمكنكِ تصفّح اللقطات وتجربة تزيين الصفحة هنا قبل التفعيل."],
  ["لماذا أحتاج إلى تثبيت المفكّرة؟", "هذا الموقع يعرّفكِ بالمفكّرة. لكتابة يوميّاتكِ وتنظيم مهامكِ، أضيفي المفكّرة إلى جهازكِ ثم افتحيها من أيقونتها وأدخلي الكود."],
  ["هل أستطيع التخطيط للأسبوع والشهر أيضًا؟", "نعم. افتحي الشهر من المخطّط السنوي واختاري يومًا لترتيب مواعيده. وفي المخطّط الأسبوعي يمكنكِ نقل المهمّة بين الأيام بالسحب."],
  ["هل تعمل من دون إنترنت؟", "تحتاجين إلى اتصال بالإنترنت للتحقّق من صلاحية كود الدخول أثناء الاستخدام. تبقى بياناتكِ المحفوظة على الجهاز عند انقطاع الاتصال."],
  ["كيف أنقل مذكّراتي إلى هاتف جديد؟", "من الإعدادات افتحي «النسخ الاحتياطي والتصدير»، واختاري البيانات التي تريدين حفظها وصدّري نسخة JSON. احتفظي بالملف في مكان آمن واستعيديه على الجهاز الجديد بعد التفعيل."],
];

function Preview({ enlarge }: { enlarge: () => void }) {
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
      <button type="button" className={styles.phone} onClick={enlarge} aria-label="تكبير لقطة صفحة اليوم" aria-haspopup="dialog">
        <span className={styles.display}>
          <span className={styles.status} aria-hidden="true">
            9:41<span><Signal/><Wifi/><BatteryFull/></span>
          </span>
          <HomeScreenshot/>
        </span>
      </button>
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
  const [viewer, setViewer] = useState<number | null>(null);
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

  useEffect(() => {
    if (!menu) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key === "Escape") setMenu(false);
    }
    window.addEventListener("keydown", dismiss);
    return () => window.removeEventListener("keydown", dismiss);
  }, [menu]);

  function showGuide(platform: Device) {
    setMenu(false);
    setTab(platform);
    setGuideOpen(true);
  }

  async function requestInstall() {
    setMenu(false);
    if (!install || device === "ios" || installed) {
      showGuide(device);
      return;
    }
    setInstall(undefined);
    setGuideOpen(false);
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
            <a href="#features">داخل المفكّرة</a>
            <a href="#journal">جرّبي اليوميّات</a>
            <a href="#start">طريقة التثبيت</a>
            <a href="#faq">الأسئلة الشائعة</a>
          </nav>
          <button type="button" onClick={() => showGuide(device)} className={styles.open}><Download size={18} /> {installed ? "بعد التثبيت" : "تثبيت التطبيق"}</button>
          <button className={styles.menu} aria-label={menu ? "إغلاق القائمة" : "فتح القائمة"} aria-expanded={menu} aria-controls="links" onClick={() => setMenu(!menu)}>
            {menu ? <X/> : <Menu/>}
          </button>
        </div>
      </header>
      <main>
        <section className={styles.hero} aria-labelledby="title">
          <div className={styles.copy}>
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
            <p>مفكّرتكِ العربية لعام 2027. ابدئي صباحكِ بثلاث أولويات، وتابعي عاداتكِ ومواعيدكِ، واختتمي يومكِ بصورة أو سطر في دفتر يوميّاتكِ.</p>
            <div className={styles.actions}>
              {installed ? (
                <p className={styles.success} role="status"><CheckCircle2 size={20}/> افتحي المفكّرة من أيقونتها</p>
              ) : (
                <button className={styles.primary} onClick={requestInstall}>
                  <svg className={styles.glints} viewBox="0 0 36 32" aria-hidden="true">
                    <path d="M23 1Q24 12 34 13Q24 14 23 25Q22 14 12 13Q22 12 23 1Z"/>
                    <path d="M8 16Q9 23 15 24Q9 25 8 31Q7 25 1 24Q7 23 8 16Z"/>
                  </svg>
                  <Download/> تثبيت التطبيق
                </button>
              )}
              <a className={styles.secondary} href="#features"><Images/> جولة بالصور</a>
            </div>
            <div className={styles.note}>
              <span><KeyRound size={16}/> تحتاجين إلى كود دخول عند التفعيل.</span>
              <a href="#start">كيف أبدأ؟</a>
            </div>
          </div>
          <Preview enlarge={()=>setViewer(0)}/>
        </section>
        <ScreenTour onOpen={setViewer}/>
        <JournalSample/>
        <section className={styles.start} id="start" aria-labelledby="start-title">
          <h2 id="start-title">من التثبيت إلى أوّل صفحة</h2>
          <ol>
            {steps.map(([art, title, text],i)=>(
              <li key={art}>
                <span><img src={diaryImage(art)} loading="lazy" alt="" width="76" height="76"/><b aria-hidden="true">{i+1}</b></span>
                <div><h3>{title}</h3><p>{text}</p></div>
              </li>
            ))}
          </ol>
          <button className={styles.primary} onClick={()=>showGuide(device)}><Download size={20}/>دليل التثبيت على جهازي</button>
          <p className={styles.devices}>أندرويد · آيفون · كمبيوتر</p>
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
      <footer className={styles.footer}>
        <a className={styles.brand} href="#home" dir="ltr" aria-label="العودة إلى أعلى الصفحة"><span><i>My</i> 2027</span><img src={diaryImage("bow")} alt="" width="40" height="38"/></a>
        <a href="#features">جولة بالصور</a>
        <button onClick={()=>showGuide(device)}>طريقة التثبيت</button>
      </footer>
      {viewer!==null && <ScreenshotViewer initial={viewer} close={()=>setViewer(null)}/>}
      <BottomSheet open={guideOpen} onClose={() => setGuideOpen(false)} title="تثبيت المفكرة" sticker="bow" className={styles.guide}>
        <div className={styles.platforms}>
          {(["android", "ios", "desktop"] as const).map((id, i) => (
            <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{["أندرويد", "آيفون", "كمبيوتر"][i]}</button>
          ))}
        </div>
        {installed && tab === device ? (
          <p className={styles.success} role="status"><CheckCircle2 size={20}/> تمّ التثبيت. افتحي My 2027 من أيقونتها على جهازكِ.</p>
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
        <p className={styles.activation}><KeyRound size={17}/> بعد التثبيت، افتحي المفكّرة من أيقونتها وأدخلي كودكِ وأنتِ متّصلة بالإنترنت.</p>
        {install && !installed && tab === device && tab !== "ios" && (
          <button className={styles.primary} onClick={requestInstall}><Download/> تثبيت التطبيق</button>
        )}
      </BottomSheet>
    </div>
  );
}
