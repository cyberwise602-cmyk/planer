import type {
  Achievement,
  Book,
  CalendarEvent,
  Challenge,
  Goal,
  Habit,
  HabitEntry,
  JournalEntry,
  MoodEntry,
  Note,
  Project,
  SavingsGoal,
  Task,
  Transaction,
  VisionBoard,
} from "@/types/models";
import { addDays, toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";
import { DEFAULT_2027_CHALLENGES } from "@/lib/constants";

/**
 * EXPLICIT OPT-IN DEMO DATA ONLY.
 * Never loaded automatically for new users.
 */
export function generateDemoDataset(userId: string) {
  const now = new Date().toISOString();
  const today = toISODate();
  const g1Id = uid();
  const g2Id = uid();
  const p1Id = uid();
  const h1Id = uid();
  const h2Id = uid();

  const goals: Goal[] = [
    {
      id: g1Id,
      userId,
      year: 2027,
      quarter: 1,
      category: "finance",
      title: "ادخار 120,000 دج لصندوق الطوارئ",
      description: "بناء احتياطي مالي يمنحني طمأنينة طوال العام.",
      motivation: "الاستقرار المالي يقلل التوتر اليومي.",
      whyItMatters: "أمان لي ولعائلتي.",
      firstStep: "تخصيص 10,000 دج مع بداية كل شهر.",
      startDate: today,
      deadline: "2027-12-31",
      priority: "high",
      status: "active",
      measurementType: "currency",
      currentValue: 25000,
      targetValue: 120000,
      currency: "DZD",
      autoProgress: false,
      expectedObstacles: "المصاريف المفاجئة",
      requiredResources: "متابعة الميزانية الشهرية",
      successCriteria: "وصول الرصيد إلى 120,000 دج",
      personalReward: "رحلة قصيرة هادئة",
      coverColor: "#9A7B3E",
      reflectionNotes: "",
      milestones: [
        { id: uid(), title: "أول 30,000 دج", dueDate: "2027-03-31", completed: false },
        { id: uid(), title: "نصف المبلغ 60,000 دج", dueDate: "2027-06-30", completed: false },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: g2Id,
      userId,
      year: 2027,
      quarter: 1,
      category: "education",
      title: "قراءة 24 كتابًا خلال 2027",
      description: "كتابان كل شهر في التطوير، التاريخ، والأدب.",
      motivation: "توسيع الأفق والهدوء بعيدًا عن الشاشات.",
      whyItMatters: "تغذية الفكر.",
      firstStep: "قراءة 15 صفحة يوميًا قبل النوم.",
      startDate: today,
      deadline: "2027-12-31",
      priority: "medium",
      status: "active",
      measurementType: "number",
      currentValue: 2,
      targetValue: 24,
      unit: "كتاب",
      autoProgress: false,
      expectedObstacles: "ضيق الوقت",
      requiredResources: "قائمة قراءة جاهزة",
      successCriteria: "إنهاء 24 كتابًا مع تدوين أهم الأفكار",
      personalReward: "شراء مكتبة خشبية صغيرة",
      coverColor: "#6F8B74",
      reflectionNotes: "",
      milestones: [],
      createdAt: now,
      updatedAt: now,
    },
  ];

  const projects: Project[] = [
    {
      id: p1Id,
      userId,
      goalId: g2Id,
      name: "تجهيز مساحة القراءة والتخطيط",
      description: "ركن هادئ في المنزل للكتابة والمراجعة الأسبوعية.",
      color: "#6F8B74",
      status: "active",
      priority: "medium",
      startDate: today,
      deadline: addDays(today, 21),
      budget: 15000,
      currency: "DZD",
      notes: "",
      milestones: [
        { id: uid(), title: "اختيار الإضاءة المناسبة", done: true },
        { id: uid(), title: "تنظيم الكتب والدفاتر", done: false },
      ],
      createdAt: now,
      updatedAt: now,
    },
  ];

  const tasks: Task[] = [
    {
      id: uid(),
      userId,
      goalId: g1Id,
      title: "مراجعة ميزانية الشهر الحالي",
      description: "تحديث الفئات الأساسية وتحديد مبلغ الادخار.",
      dueDate: today,
      dueTime: "10:00",
      priority: "high",
      eisenhowerQuadrant: "do_first",
      status: "todo",
      isTopThree: true,
      estimatedMinutes: 25,
      category: "finance",
      tags: ["مالية"],
      subtasks: [
        { id: uid(), title: "مراجعة الفواتير الثابتة", completed: true },
        { id: uid(), title: "تأكيد تحويل الادخار", completed: false },
      ],
      notes: "",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: uid(),
      userId,
      goalId: g2Id,
      projectId: p1Id,
      title: "قراءة 20 صفحة من الكتاب الحالي",
      description: "مع تدوين فكرة واحدة في الملاحظات.",
      dueDate: today,
      priority: "medium",
      eisenhowerQuadrant: "schedule",
      status: "todo",
      isTopThree: true,
      estimatedMinutes: 30,
      category: "education",
      tags: ["قراءة"],
      subtasks: [],
      notes: "",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: uid(),
      userId,
      title: "المشي لمدة 25 دقيقة في الهواء الطلق",
      description: "",
      dueDate: today,
      priority: "medium",
      status: "completed",
      isTopThree: true,
      estimatedMinutes: 25,
      category: "health",
      tags: ["صحة"],
      subtasks: [],
      notes: "",
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const habits: Habit[] = [
    {
      id: h1Id,
      userId,
      goalId: g2Id,
      title: "قراءة 15 دقيقة",
      description: "قبل النوم أو بعد الفجر",
      category: "education",
      habitKind: "positive",
      frequency: "daily",
      targetDays: [0, 1, 2, 3, 4, 5, 6],
      targetCount: 15,
      unit: "دقيقة",
      difficulty: "easy",
      restDays: [],
      color: "#6F8B74",
      icon: "book",
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: h2Id,
      userId,
      title: "شرب الماء بانتظام",
      description: "كوب عند كل استراحة",
      category: "health",
      habitKind: "quantitative",
      frequency: "daily",
      targetDays: [0, 1, 2, 3, 4, 5, 6],
      targetCount: 8,
      unit: "أكواب",
      difficulty: "easy",
      restDays: [],
      color: "#3E708A",
      icon: "droplets",
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const habitEntries: HabitEntry[] = [0, -1, -2, -3, -5].map((offset) => ({
    id: uid(),
    userId,
    habitId: h1Id,
    entryDate: addDays(today, offset),
    status: "completed",
    value: 15,
    createdAt: now,
    updatedAt: now,
  }));

  const calendarEvents: CalendarEvent[] = [
    {
      id: uid(),
      userId,
      title: "مراجعة أسبوعية هادئة",
      description: "تقييم الإنجازات والتخطيط للأسبوع القادم.",
      category: "review",
      color: "#6F8B74",
      startAt: `${addDays(today, 2)}T18:00:00`,
      endAt: `${addDays(today, 2)}T19:00:00`,
      allDay: false,
      timezone: "Africa/Algiers",
      isBirthday: false,
      notes: "",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const transactions: Transaction[] = [
    {
      id: uid(),
      userId,
      kind: "income",
      amount: 85000,
      currency: "DZD",
      category: "راتب",
      description: "دخل شهري (تجريبي)",
      txDate: today,
      paymentMethod: "transfer",
      isRecurring: true,
      notes: "",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: uid(),
      userId,
      kind: "expense",
      amount: 14500,
      currency: "DZD",
      category: "مقاضي المنزل",
      description: "مشتريات الأسبوع (تجريبي)",
      txDate: today,
      paymentMethod: "cash",
      isRecurring: false,
      notes: "",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const savingsGoals: SavingsGoal[] = [
    {
      id: uid(),
      userId,
      name: "صندوق الطوارئ",
      targetAmount: 120000,
      savedAmount: 25000,
      currency: "DZD",
      deadline: "2027-12-31",
      challengeType: "emergency_fund",
      color: "#6F8B74",
      notes: "بيانات تجريبية",
      contributions: [{ id: uid(), amount: 25000, date: today, note: "بداية الصندوق" }],
      createdAt: now,
      updatedAt: now,
    },
  ];

  const moodEntries: MoodEntry[] = [
    { id: uid(), userId, entryDate: today, moodKey: "calm", moodLabel: "هادئ", color: "#6F8B74", intensity: 4, note: "بداية لطيفة لرحلة التخطيط", createdAt: now, updatedAt: now },
    { id: uid(), userId, entryDate: addDays(today, -1), moodKey: "grateful", moodLabel: "ممتن", color: "#D6B98C", intensity: 5, createdAt: now, updatedAt: now },
    { id: uid(), userId, entryDate: addDays(today, -2), moodKey: "happy", moodLabel: "سعيد", color: "#E6B450", intensity: 4, createdAt: now, updatedAt: now },
  ];

  const books: Book[] = [
    {
      id: uid(),
      userId,
      title: "العادات الذرية (نموذج تجريبي)",
      author: "جيمس كلير",
      category: "تطوير ذاتي",
      coverColor: "#6F8B74",
      totalPages: 320,
      pagesRead: 110,
      status: "reading",
      startDate: today,
      notes: "",
      quotes: [],
      createdAt: now,
      updatedAt: now,
    },
  ];

  const notes: Note[] = [
    {
      id: uid(),
      userId,
      title: "أفكار لمشاريع 2027",
      content: "- تطوير مهارة التصميم\n- إنشاء عادة كتابة أسبوعية\n- تنظيم الملفات الرقمية",
      folder: "ideas",
      templateType: "ideas",
      tags: ["2027", "أفكار"],
      links: [],
      isFavorite: true,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const journalEntries: JournalEntry[] = [
    {
      id: uid(),
      userId,
      entryDate: today,
      templateType: "morning",
      title: "نية الصباح",
      content: "اليوم أختار الهدوء والتركيز على خطوة واحدة مهمة.",
      isPrivate: true,
      tags: ["تجريبي"],
      createdAt: now,
      updatedAt: now,
    },
  ];

  const achievements: Achievement[] = [
    {
      id: uid(),
      userId,
      title: "بدأت رحلتي في التخطيط المنظم لعام 2027",
      achievedOn: today,
      category: "personal",
      reflection: "خطوة بسيطة لكنها تعني الكثير.",
      noteColor: "#F5E7C8",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const visionBoards: VisionBoard[] = [
    {
      id: uid(),
      userId,
      title: "لوحة رؤيتي 2027",
      year: 2027,
      layoutMode: "grid",
      background: "#F8F7F2",
      items: [
        { id: uid(), itemType: "quote", category: "personal_growth", content: "خطط لحياتك، وليس فقط ليومك.", color: "#E8EFE6", x: 20, y: 20, width: 220, height: 130, zIndex: 1, rotation: -1 },
        { id: uid(), itemType: "goal", category: "finance", content: "الاستقرار والادخار بهدوء", color: "#F6EBDC", x: 260, y: 20, width: 220, height: 130, zIndex: 2, rotation: 1 },
        { id: uid(), itemType: "text", category: "health", content: "نوم هانئ وحركة يومية لطيفة", color: "#EAEFF4", x: 20, y: 170, width: 220, height: 130, zIndex: 3, rotation: 0 },
      ],
      createdAt: now,
      updatedAt: now,
    },
  ];

  const challenges: Challenge[] = DEFAULT_2027_CHALLENGES.slice(0, 3).map((c) => ({
    id: uid(),
    userId,
    year: 2027,
    month: c.month,
    title: c.titleAr,
    description: c.titleEn,
    durationDays: 30,
    dailyAction: c.action,
    startDate: `2027-${String(c.month).padStart(2, "0")}-01`,
    reflection: "",
    isCustom: false,
    entries: {},
    createdAt: now,
    updatedAt: now,
  }));

  return {
    goals,
    projects,
    tasks,
    habits,
    habitEntries,
    calendarEvents,
    transactions,
    savingsGoals,
    moodEntries,
    books,
    notes,
    journalEntries,
    achievements,
    visionBoards,
    challenges,
  };
}
