import { useState } from 'react';
import {
  Droplets,
  HeartHandshake,
  Pill,
  Plus,
  Minus,
  Trash2,
  Check,
  Bell,
  BellOff,
  BookOpen,
  RotateCcw,
  CheckCircle2,
  Circle,
  Clock,
  Calculator,
  CalendarCheck2,
} from 'lucide-react';
import type {
  CustomHabit,
  DailyPrayerTimes,
  HabitsSubTab,
  MedicationItem,
  NotificationSettings,
  PrayerKey,
  PrayerLogStatus,
  SadaqahEntry,
} from '../types';
import { formatCountdown, formatTimeAr, PRAYER_LABELS } from '../utils/prayerTimes';
import { getDateKey } from '../utils/hijriCalendar';
import { ReflectionJournalPanel } from './ReflectionJournalPanel';
import { DataBackupCard, FidyahKaffarahSection } from './FidyahBackupCards';
import { QadaTrackerPanel } from './QadaTrackerPanel';
import { InheritanceCalculatorPanel } from './InheritanceCalculatorPanel';

type FardPrayerKey = Exclude<PrayerKey, 'sunrise'>;

const FARD_PRAYERS: FardPrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const PRAYER_STATUS_OPTIONS: { id: PrayerLogStatus; label: string; short: string; cls: string }[] = [
  { id: 'jamaah', label: 'جماعة', short: 'ج', cls: 'bg-[#14533C] text-white border-[#14533C]' },
  { id: 'on_time', label: 'في وقتها', short: 'و', cls: 'bg-[#1E5C46]/15 text-[#14533C] dark:text-[#66C7A3] border-[#14533C]/40' },
  { id: 'qada', label: 'قضاء', short: 'ق', cls: 'bg-amber-600/15 text-amber-800 dark:text-amber-300 border-amber-600/40' },
  { id: 'none', label: 'لم تُسجّل', short: '—', cls: 'bg-[#F8F6F1] dark:bg-[#0D1412] text-[#6B6E68] dark:text-[#9CA5A0] border-[#181A18]/12 dark:border-white/12' },
];

interface HabitsFridayViewProps {
  now: Date;
  activeTab: HabitsSubTab;
  onChangeTab: (tab: HabitsSubTab) => void;
  todayTimes: DailyPrayerTimes;
  onOpenKahf: () => void;

  // Sadaqah
  sadaqahEntries: SadaqahEntry[];
  onAddSadaqah: (entry: Omit<SadaqahEntry, 'id' | 'createdAt'>) => void;
  onDeleteSadaqah: (id: string) => void;

  // Water
  waterCups: number;
  waterGoal: number;
  onSetWaterCups: (cups: number) => void;
  onSetWaterGoal: (goal: number) => void;

  // Medications (strictly user-typed!)
  medications: MedicationItem[];
  onAddMedication: (med: Omit<MedicationItem, 'id' | 'takenByDate'>) => void;
  onDeleteMedication: (id: string) => void;
  onToggleMedicationEnabled: (id: string) => void;
  onToggleMedicationDose: (id: string, time: string) => void;

  // Custom Habits
  customHabits: CustomHabit[];
  onAddHabit: (habit: Omit<CustomHabit, 'id' | 'completedDates'>) => void;
  onToggleHabitDone: (id: string) => void;
  onToggleHabitReminder: (id: string) => void;
  onDeleteHabit: (id: string) => void;

  // Friday worship state
  fridayChecklist: Record<string, boolean>;
  onToggleFridayItem: (id: string) => void;
  salawatCount: number;
  onIncrementSalawat: () => void;
  onResetSalawat: () => void;

  // Daily 5-prayer log
  prayerLogByDate: Record<string, Partial<Record<FardPrayerKey, PrayerLogStatus>>>;
  onSetPrayerStatus: (dateKey: string, prayer: FardPrayerKey, status: PrayerLogStatus) => void;

  // Notification shortcuts
  notifSettings: NotificationSettings;
  onUpdateNotifSettings: (patch: Partial<NotificationSettings>) => void;
}

const FRIDAY_ITEMS = [
  { id: 'ghusl', title: 'الاغتسال والتطيب ولبس أحسن الثياب', desc: 'سنة مؤكدة ليوم الجمعة.' },
  { id: 'siwak', title: 'السواك والتبكير إلى المسجد', desc: 'الملائكة تكتب الأسبق فالأسبق.' },
  { id: 'kahf', title: 'قراءة سورة الكهف', desc: 'نور ما بين الجمعتين.' },
  { id: 'salawat', title: 'الإكثار من الصلاة على النبي ﷺ', desc: 'إن صلاتكم معروضة عليّ يوم الجمعة.' },
  { id: 'khutbah', title: 'الإنصات التام للخطبة وصلاة الجمعة', desc: 'من قال لصاحبه أنصت فقد لغا.' },
  { id: 'sadaqah', title: 'التصدق في يوم الجمعة', desc: 'الصدقة يوم الجمعة مضاعفة الأجر والبركة.' },
  { id: 'dua', title: 'تحرّي ساعة الاستجابة (آخر ساعة قبل المغرب)', desc: 'لا يوافقها عبد مسلم يسأل الله شيئاً إلا أعطاه إياه.' },
  { id: 'adhkar', title: 'أذكار الصباح والمساء وما بعد الصلاة', desc: 'حصن المسلم وسكينة القلب.' },
];

export function HabitsFridayView({
  now,
  activeTab,
  onChangeTab,
  todayTimes,
  onOpenKahf,
  sadaqahEntries,
  onAddSadaqah,
  onDeleteSadaqah,
  waterCups,
  waterGoal,
  onSetWaterCups,
  onSetWaterGoal,
  medications,
  onAddMedication,
  onDeleteMedication,
  onToggleMedicationEnabled,
  onToggleMedicationDose,
  customHabits,
  onAddHabit,
  onToggleHabitDone,
  onToggleHabitReminder,
  onDeleteHabit,
  fridayChecklist,
  onToggleFridayItem,
  salawatCount,
  onIncrementSalawat,
  onResetSalawat,
  prayerLogByDate,
  onSetPrayerStatus,
  notifSettings,
  onUpdateNotifSettings,
}: HabitsFridayViewProps) {
  const todayKey = getDateKey(now);

  // Sadaqah form
  const [sadaqahType, setSadaqahType] = useState<SadaqahEntry['type']>('مال');
  const [sadaqahAmount, setSadaqahAmount] = useState('');
  const [sadaqahNote, setSadaqahNote] = useState('');

  // Medication form (starts empty — user enters their own medicines!)
  const [medName, setMedName] = useState('');
  const [medDosage, setMedDosage] = useState('');
  const [medNotes, setMedNotes] = useState('');
  const [medTimeInput, setMedTimeInput] = useState('08:00');
  const [medTimes, setMedTimes] = useState<string[]>(['08:00']);

  // Custom habit form
  const [habitTitle, setHabitTitle] = useState('');
  const [habitCat, setHabitCat] = useState<CustomHabit['category']>('عبادة');
  const [habitTime, setHabitTime] = useState('07:00');
  const [habitReminderOn, setHabitReminderOn] = useState(true);

  // Zakat Calculator state (strictly user-entered numbers)
  const [zakatCurrency, setZakatCurrency] = useState('ج.م');
  const [zakatStandard, setZakatStandard] = useState<'gold' | 'silver'>('gold');
  const [goldPricePerGram, setGoldPricePerGram] = useState('');
  const [silverPricePerGram, setSilverPricePerGram] = useState('');
  const [zakatCash, setZakatCash] = useState('');
  const [zakatGold24, setZakatGold24] = useState('');
  const [zakatGold21, setZakatGold21] = useState('');
  const [zakatGold18, setZakatGold18] = useState('');
  const [zakatSilver, setZakatSilver] = useState('');
  const [zakatInvestments, setZakatInvestments] = useState('');
  const [zakatOwedToMe, setZakatOwedToMe] = useState('');
  const [zakatDebts, setZakatDebts] = useState('');

  const toNum = (val: string) => {
    const n = Number(val);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };

  const goldP = toNum(goldPricePerGram);
  const silverP = toNum(silverPricePerGram);
  const pureGoldGrams =
    toNum(zakatGold24) +
    toNum(zakatGold21) * (21 / 24) +
    toNum(zakatGold18) * (18 / 24);
  const goldValue = pureGoldGrams * goldP;
  const silverValue = toNum(zakatSilver) * silverP;
  const totalAssets =
    toNum(zakatCash) +
    goldValue +
    silverValue +
    toNum(zakatInvestments) +
    toNum(zakatOwedToMe);
  const netZakatable = Math.max(0, totalAssets - toNum(zakatDebts));
  const nisabThreshold = zakatStandard === 'gold' ? 85 * goldP : 595 * silverP;
  const hasNisabPrice = nisabThreshold > 0;
  const isZakatDue = hasNisabPrice && netZakatable >= nisabThreshold;
  const zakatAmount = isZakatDue ? netZakatable * 0.025 : 0;

  // Daily prayer log calculations
  const todayPrayerLog = prayerLogByDate[todayKey] ?? {};
  const todayLoggedCount = FARD_PRAYERS.filter((pk) => {
    const st = todayPrayerLog[pk];
    return st && st !== 'none';
  }).length;
  const todayJamaahCount = FARD_PRAYERS.filter((pk) => todayPrayerLog[pk] === 'jamaah').length;

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - i));
    return {
      key: getDateKey(d),
      dayLabel: d.toLocaleDateString('ar-EG', { weekday: 'short' }),
      dateLabel: `${d.getDate()}/${d.getMonth() + 1}`,
      isToday: i === 6,
    };
  });

  const waterPct = Math.min(100, Math.round((waterCups / Math.max(1, waterGoal)) * 100));
  const todaySadaqah = sadaqahEntries.filter((e) => e.date === todayKey);

  // Friday golden hour countdown (last hour before Maghrib)
  const goldenHourStart = new Date(todayTimes.maghrib.getTime() - 60 * 60 * 1000);
  const isInsideGoldenHour =
    now.getDay() === 5 &&
    now.getTime() >= goldenHourStart.getTime() &&
    now.getTime() < todayTimes.maghrib.getTime();
  const timeToMaghrib = Math.max(0, todayTimes.maghrib.getTime() - now.getTime());

  const handleSubmitSadaqah = (e: React.FormEvent) => {
    e.preventDefault();
    onAddSadaqah({
      date: todayKey,
      type: sadaqahType,
      amount: sadaqahAmount.trim(),
      note: sadaqahNote.trim() || `صدقة (${sadaqahType})`,
    });
    setSadaqahAmount('');
    setSadaqahNote('');
  };

  const handleAddMedTime = () => {
    if (!medTimeInput || medTimes.includes(medTimeInput)) return;
    setMedTimes((prev) => [...prev, medTimeInput].sort());
  };

  const handleSubmitMed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName.trim()) return;
    const finalTimes = medTimes.length > 0 ? medTimes : [medTimeInput || '08:00'];
    onAddMedication({
      name: medName.trim(),
      dosage: medDosage.trim(),
      notes: medNotes.trim(),
      times: finalTimes,
      enabled: true,
    });
    setMedName('');
    setMedDosage('');
    setMedNotes('');
    setMedTimes(['08:00']);
  };

  const handleSubmitHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitTitle.trim()) return;
    onAddHabit({
      title: habitTitle.trim(),
      category: habitCat,
      reminderTime: habitTime,
      reminderEnabled: habitReminderOn,
    });
    setHabitTitle('');
  };

  const fridayDoneCount = FRIDAY_ITEMS.filter((i) => fridayChecklist[i.id]).length;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header & Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#181A18]/10 dark:border-white/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
            {activeTab === 'prayers'
              ? 'متابعة الصلوات الخمس اليومية'
              : activeTab === 'friday'
              ? 'عبادات يوم الجمعة'
              : activeTab === 'journal'
              ? 'دفتر الدعاء والمحاسبة اليومية'
              : activeTab === 'zakat'
              ? 'الزكاة والفدية والمواريث الشرعية'
              : 'عاداتي اليومية'}
          </h1>
          <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            {activeTab === 'prayers'
              ? 'سجّل صلواتك الخمس يومياً (جماعة، في وقتها، أو قضاء) وتابع التزامك خلال آخر ٧ أيام.'
              : activeTab === 'friday'
              ? 'قائمة تفاعلية لسنن وعبادات يوم الجمعة المبارك مع عداد الصلاة على النبي ﷺ.'
              : activeTab === 'journal'
              ? 'أدعيتك الخاصة مع أرشيف «استُجيب بفضل الله»، ومحاسبة وامتنان يومي محفوظ على جهازك فقط.'
              : activeTab === 'zakat'
              ? 'احسب نصاب الزكاة، فدية الصيام وكفارة اليمين، وتوزيع المواريث الشرعية المبسطة.'
              : 'متابعة الصدقة، شرب الماء، مواعيد أدويتك التي تكتبها بنفسك، وعاداتك اليومية.'}
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center p-1 rounded-xl bg-[#EDE9E0] dark:bg-white/10 self-start lg:self-auto gap-0.5">
          {([
            { id: 'prayers', label: 'صلواتي' },
            { id: 'habits', label: 'عاداتي' },
            { id: 'journal', label: 'دفتر الدعاء' },
            { id: 'friday', label: 'يوم الجمعة' },
            { id: 'zakat', label: 'الزكاة والمواريث' },
          ] as { id: HabitsSubTab; label: string }[]).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeTab(t.id)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeTab === t.id
                  ? 'bg-white dark:bg-[#192420] text-[#14533C] dark:text-[#66C7A3] shadow-sm'
                  : 'text-[#575A55] dark:text-[#B4B9B3]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'prayers' ? (
        <div className="space-y-6">
          {/* Today's Summary & Quick Log */}
          <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#181A18]/8 dark:border-white/8">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#14533C]/10 dark:bg-[#5DC69F]/15 text-[#14533C] dark:text-[#66C7A3] flex items-center justify-center">
                  <CalendarCheck2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                    سجل صلوات اليوم ({todayKey})
                  </h2>
                  <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] tabular-nums">
                    المسجّل: {todayLoggedCount} / 5 صلوات · جماعة: {todayJamaahCount}
                  </p>
                </div>
              </div>
              <div className="text-xs text-[#14533C] dark:text-[#66C7A3] font-semibold tabular-nums">
                {Math.round((todayLoggedCount / 5) * 100)}% من صلوات اليوم
              </div>
            </div>

            <div className="mt-4 h-2 rounded-full bg-[#EDE9E0] dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#14533C] dark:bg-[#66C7A3] transition-all duration-300"
                style={{ width: `${Math.round((todayLoggedCount / 5) * 100)}%` }}
              />
            </div>

            <div className="mt-6 space-y-3">
              {FARD_PRAYERS.map((pk) => {
                const status: PrayerLogStatus = todayPrayerLog[pk] ?? 'none';
                return (
                  <div
                    key={pk}
                    className="rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center justify-between sm:justify-start gap-4">
                      <span className="text-base font-semibold text-[#181A18] dark:text-[#F2EFE9] w-16">
                        {PRAYER_LABELS[pk]}
                      </span>
                      <span className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] tabular-nums">
                        الأذان: {formatTimeAr(todayTimes[pk])}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {PRAYER_STATUS_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onSetPrayerStatus(todayKey, pk, opt.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                            status === opt.id
                              ? opt.cls
                              : 'bg-white dark:bg-[#121A17] border-[#181A18]/12 dark:border-white/12 text-[#575A55] dark:text-[#B4B9B3] hover:border-[#14533C]/40'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Last 7 Days Matrix */}
          <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  التزامك خلال آخر ٧ أيام
                </h2>
                <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                  اضغط على أي خانة لتغيير حالتها مباشرةً (جماعة ← في وقتها ← قضاء ← غير مسجلة).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                <span><strong className="text-[#14533C] dark:text-[#66C7A3]">ج</strong> جماعة</span>
                <span><strong className="text-[#1E5C46] dark:text-[#66C7A3]">و</strong> في وقتها</span>
                <span><strong className="text-amber-700 dark:text-amber-300">ق</strong> قضاء</span>
              </div>
            </div>

            <table className="w-full text-sm border-collapse min-w-[560px]">
              <thead>
                <tr className="border-b border-[#181A18]/12 dark:border-white/12 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                  <th className="py-2.5 text-right font-medium">الصلاة</th>
                  {last7Days.map((day) => (
                    <th key={day.key} className="py-2.5 text-center font-medium">
                      <div className={day.isToday ? 'text-[#14533C] dark:text-[#66C7A3] font-semibold' : ''}>
                        {day.isToday ? 'اليوم' : day.dayLabel}
                      </div>
                      <div className="text-[11px] opacity-75 tabular-nums">{day.dateLabel}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FARD_PRAYERS.map((pk) => (
                  <tr
                    key={pk}
                    className="border-b last:border-b-0 border-[#181A18]/6 dark:border-white/6"
                  >
                    <td className="py-3 font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                      {PRAYER_LABELS[pk]}
                    </td>
                    {last7Days.map((day) => {
                      const current: PrayerLogStatus = prayerLogByDate[day.key]?.[pk] ?? 'none';
                      const opt =
                        PRAYER_STATUS_OPTIONS.find((o) => o.id === current) ??
                        PRAYER_STATUS_OPTIONS[3];
                      const nextMap: Record<PrayerLogStatus, PrayerLogStatus> = {
                        none: 'jamaah',
                        jamaah: 'on_time',
                        on_time: 'qada',
                        qada: 'none',
                      };
                      return (
                        <td key={day.key} className="py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => onSetPrayerStatus(day.key, pk, nextMap[current])}
                            className={`w-9 h-9 rounded-lg border text-xs font-semibold transition-colors ${opt.cls}`}
                            title={`${PRAYER_LABELS[pk]} (${day.dateLabel}): ${opt.label}`}
                          >
                            {opt.short}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <QadaTrackerPanel />
        </div>
      ) : activeTab === 'zakat' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Zakat Inputs */}
          <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#181A18]/8 dark:border-white/8">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#9A7B3E]/12 dark:bg-[#D4B46E]/15 text-[#9A7B3E] dark:text-[#E2C27A] flex items-center justify-center">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                    أدخل بيانات مالك لحساب الزكاة
                  </h2>
                  <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                    تُحسب محلياً على جهازك فقط ولا تُرسل أي بيانات مالية لأي خادم.
                  </p>
                </div>
              </div>

              <select
                value={zakatCurrency}
                onChange={(e) => setZakatCurrency(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-xs font-medium"
                aria-label="العملة"
              >
                <option value="ج.م">جنيه مصري (ج.م)</option>
                <option value="ر.س">ريال سعودي (ر.س)</option>
                <option value="د.إ">درهم إماراتي (د.إ)</option>
                <option value="د.ك">دينار كويتي (د.ك)</option>
                <option value="د.أ">دينار أردني (د.أ)</option>
                <option value="USD">دولار أمريكي (USD)</option>
              </select>
            </div>

            {/* Nisab Standard & Current Gram Prices */}
            <div className="rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  معيار النصاب
                </span>
                <div className="inline-flex p-0.5 rounded-lg bg-[#E9E4DA] dark:bg-white/10 text-xs">
                  <button
                    type="button"
                    onClick={() => setZakatStandard('gold')}
                    className={`px-3 py-1 rounded-md font-medium ${
                      zakatStandard === 'gold'
                        ? 'bg-white dark:bg-[#192420] text-[#14533C] dark:text-[#66C7A3]'
                        : 'text-[#575A55] dark:text-[#B4B9B3]'
                    }`}
                  >
                    الذهب (٨٥ جم عيار ٢٤)
                  </button>
                  <button
                    type="button"
                    onClick={() => setZakatStandard('silver')}
                    className={`px-3 py-1 rounded-md font-medium ${
                      zakatStandard === 'silver'
                        ? 'bg-white dark:bg-[#192420] text-[#14533C] dark:text-[#66C7A3]'
                        : 'text-[#575A55] dark:text-[#B4B9B3]'
                    }`}
                  >
                    الفضة (٥٩٥ جم)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="block text-[#575A55] dark:text-[#B4B9B3]">
                  سعر جرام الذهب عيار ٢٤ اليوم ({zakatCurrency})
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={goldPricePerGram}
                    onChange={(e) => setGoldPricePerGram(e.target.value)}
                    placeholder="أدخل السعر الحالي..."
                    className="mt-1 w-full px-3 py-2 rounded-lg bg-white dark:bg-[#151F1C] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums text-[#181A18] dark:text-[#F2EFE9]"
                  />
                </label>
                <label className="block text-[#575A55] dark:text-[#B4B9B3]">
                  سعر جرام الفضة اليوم ({zakatCurrency})
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={silverPricePerGram}
                    onChange={(e) => setSilverPricePerGram(e.target.value)}
                    placeholder="أدخل السعر الحالي..."
                    className="mt-1 w-full px-3 py-2 rounded-lg bg-white dark:bg-[#151F1C] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums text-[#181A18] dark:text-[#F2EFE9]"
                  />
                </label>
              </div>
            </div>

            {/* Assets */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label className="block text-[#575A55] dark:text-[#B4B9B3]">
                النقد والمدخرات البنكية ({zakatCurrency})
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={zakatCash}
                  onChange={(e) => setZakatCash(e.target.value)}
                  placeholder="0"
                  className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums text-[#181A18] dark:text-[#F2EFE9]"
                />
              </label>
              <label className="block text-[#575A55] dark:text-[#B4B9B3]">
                الأسهم وعروض التجارة ({zakatCurrency})
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={zakatInvestments}
                  onChange={(e) => setZakatInvestments(e.target.value)}
                  placeholder="0"
                  className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums text-[#181A18] dark:text-[#F2EFE9]"
                />
              </label>
              <label className="block text-[#575A55] dark:text-[#B4B9B3]">
                ذهب عيار ٢٤ (بالجرام)
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={zakatGold24}
                  onChange={(e) => setZakatGold24(e.target.value)}
                  placeholder="0"
                  className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums text-[#181A18] dark:text-[#F2EFE9]"
                />
              </label>
              <label className="block text-[#575A55] dark:text-[#B4B9B3]">
                ذهب عيار ٢١ (بالجرام)
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={zakatGold21}
                  onChange={(e) => setZakatGold21(e.target.value)}
                  placeholder="0"
                  className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums text-[#181A18] dark:text-[#F2EFE9]"
                />
              </label>
              <label className="block text-[#575A55] dark:text-[#B4B9B3]">
                ذهب عيار ١٨ (بالجرام)
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={zakatGold18}
                  onChange={(e) => setZakatGold18(e.target.value)}
                  placeholder="0"
                  className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums text-[#181A18] dark:text-[#F2EFE9]"
                />
              </label>
              <label className="block text-[#575A55] dark:text-[#B4B9B3]">
                الفضة (بالجرام)
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={zakatSilver}
                  onChange={(e) => setZakatSilver(e.target.value)}
                  placeholder="0"
                  className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums text-[#181A18] dark:text-[#F2EFE9]"
                />
              </label>
              <label className="block text-[#575A55] dark:text-[#B4B9B3]">
                ديون مرجوّة السداد لك عند الغير ({zakatCurrency})
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={zakatOwedToMe}
                  onChange={(e) => setZakatOwedToMe(e.target.value)}
                  placeholder="0"
                  className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums text-[#181A18] dark:text-[#F2EFE9]"
                />
              </label>
              <label className="block text-amber-800 dark:text-amber-300">
                يُخصم: الديون الحالّة عليك ({zakatCurrency})
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={zakatDebts}
                  onChange={(e) => setZakatDebts(e.target.value)}
                  placeholder="0"
                  className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-amber-700/25 dark:border-amber-400/25 text-sm tabular-nums text-[#181A18] dark:text-[#F2EFE9]"
                />
              </label>
            </div>
          </div>

          {/* Zakat Summary Rail */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-6 space-y-4">
              <div className="text-xs font-medium text-[#8C6C2F] dark:text-[#E2C27A]">
                نتيجة حساب الزكاة
              </div>

              <div className="space-y-2.5 text-sm border-b border-[#C9B382]/35 pb-4">
                <div className="flex items-center justify-between">
                  <span className="text-[#575A55] dark:text-[#CFC6B0]">إجمالي الأصول</span>
                  <span className="font-semibold tabular-nums">
                    {totalAssets.toLocaleString('ar-EG', { maximumFractionDigits: 2 })} {zakatCurrency}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#575A55] dark:text-[#CFC6B0]">صافي الوعاء الزكوي</span>
                  <span className="font-semibold tabular-nums">
                    {netZakatable.toLocaleString('ar-EG', { maximumFractionDigits: 2 })} {zakatCurrency}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#575A55] dark:text-[#CFC6B0]">قيمة النصاب</span>
                  <span className="font-semibold tabular-nums">
                    {hasNisabPrice
                      ? `${nisabThreshold.toLocaleString('ar-EG', { maximumFractionDigits: 2 })} ${zakatCurrency}`
                      : 'أدخل سعر الجرام'}
                  </span>
                </div>
              </div>

              <div>
                <div className="text-xs text-[#6B6E68] dark:text-[#BDB49F]">
                  {!hasNisabPrice
                    ? `أدخل سعر جرام ${zakatStandard === 'gold' ? 'الذهب' : 'الفضة'} أعلاه لتحديد بلوغ النصاب.`
                    : isZakatDue
                    ? 'بلغ مالك النصاب — مقدار الزكاة الواجبة (٢٫٥٪):'
                    : 'لم يبلغ صافي المال النصاب بعد — لا تجب الزكاة حالياً.'}
                </div>
                <div className="mt-2 text-3xl font-semibold text-[#14533C] dark:text-[#66C7A3] tabular-nums">
                  {zakatAmount.toLocaleString('ar-EG', { maximumFractionDigits: 2 })} {zakatCurrency}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 space-y-2 text-xs text-[#4F534E] dark:text-[#B9BFBA] leading-relaxed">
              <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                شروط وجوب الزكاة باختصار
              </h3>
              <p>• بلوغ النصاب (ما يعادل ٨٥ جرام ذهب عيار ٢٤ أو ٥٩٥ جرام فضة).</p>
              <p>• مرور حول هجري كامل (٣٥٤ يوماً) على المال وهو فوق النصاب.</p>
              <p>• أن يكون المال فائضاً عن الحاجات الأصلية (المسكن، المركب، النفقة المعتادة).</p>
              <p>• الحُلِيّ المستعمل للزينة فيه خلاف بين المذاهب؛ راجع أهل العلم في مسألتك الخاصة.</p>
            </div>
          </aside>

          <div className="lg:col-span-12 space-y-6">
            <FidyahKaffarahSection currency={zakatCurrency} />
            <InheritanceCalculatorPanel currency={zakatCurrency} />
          </div>
        </div>
      ) : activeTab === 'journal' ? (
        <ReflectionJournalPanel />
      ) : activeTab === 'habits' ? (
        <div className="space-y-6">
          <DataBackupCard />
          {/* Row 1: Sadaqah & Water */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Sadaqah Tracker */}
            <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-[#9A7B3E]/12 dark:bg-[#D4B46E]/15 text-[#9A7B3E] dark:text-[#E2C27A] flex items-center justify-center">
                      <HeartHandshake className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                        الصدقة اليومية
                      </h2>
                      <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                        «ما نقصت صدقةٌ من مال» · المسجل اليوم: {todaySadaqah.length}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateNotifSettings({ sadaqahEnabled: !notifSettings.sadaqahEnabled })
                    }
                    className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                      notifSettings.sadaqahEnabled
                        ? 'bg-[#14533C]/10 border-[#14533C]/30 text-[#14533C] dark:text-[#66C7A3]'
                        : 'border-[#181A18]/12 dark:border-white/12 text-[#6B6E68]'
                    }`}
                  >
                    {notifSettings.sadaqahEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                    <span>تذكير</span>
                  </button>
                </div>

                {/* Sadaqah reminder time */}
                <div className="mt-4 flex items-center justify-between gap-3 text-xs bg-[#F8F6F1] dark:bg-[#0D1412] rounded-xl px-4 py-2.5">
                  <span className="text-[#575A55] dark:text-[#B4B9B3]">وقت التذكير اليومي بالصدقة</span>
                  <input
                    type="time"
                    value={notifSettings.sadaqahTime}
                    onChange={(e) => onUpdateNotifSettings({ sadaqahTime: e.target.value })}
                    className="px-2 py-1 rounded-md bg-white dark:bg-[#151F1C] border border-[#181A18]/15 dark:border-white/15 tabular-nums"
                  />
                </div>

                {/* Add Sadaqah Form */}
                <form onSubmit={handleSubmitSadaqah} className="mt-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <select
                      value={sadaqahType}
                      onChange={(e) => setSadaqahType(e.target.value as SadaqahEntry['type'])}
                      className="px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm"
                    >
                      <option value="مال">صدقة مال</option>
                      <option value="إطعام">إطعام طعام</option>
                      <option value="سقيا">سقيا ماء</option>
                      <option value="كلمة طيبة">كلمة طيبة</option>
                      <option value="مساعدة">مساعدة إنسان</option>
                    </select>
                    <input
                      type="text"
                      value={sadaqahAmount}
                      onChange={(e) => setSadaqahAmount(e.target.value)}
                      placeholder="القيمة (اختياري)"
                      className="px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={sadaqahNote}
                      onChange={(e) => setSadaqahNote(e.target.value)}
                      placeholder="ملاحظة أو نية الصدقة..."
                      className="flex-1 px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#14533C] text-white text-sm font-medium hover:bg-[#0f422f] transition-colors whitespace-nowrap"
                    >
                      تسجيل
                    </button>
                  </div>
                </form>

                {/* Recent entries */}
                <div className="mt-4 space-y-2 max-h-40 overflow-y-auto">
                  {sadaqahEntries.length === 0 ? (
                    <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] py-2">
                      لم تُسجّل صدقة بعد. ابدأ بعمل يسير ولو بكلمة طيبة.
                    </p>
                  ) : (
                    sadaqahEntries.slice(0, 5).map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-2 text-xs py-2 border-b last:border-b-0 border-[#181A18]/6 dark:border-white/6"
                      >
                        <div>
                          <span className="font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                            {entry.note}
                          </span>
                          {entry.amount && (
                            <span className="text-[#9A7B3E] dark:text-[#E2C27A] mr-2">
                              ({entry.amount})
                            </span>
                          )}
                          <span className="block text-[#6B6E68] dark:text-[#9CA5A0] tabular-nums">
                            {entry.date}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteSadaqah(entry.id)}
                          className="p-1.5 text-[#8E928C] hover:text-red-600 transition-colors"
                          aria-label="حذف سجل الصدقة"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>

            {/* Water Intake Tracker */}
            <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-sky-600/10 dark:bg-sky-400/15 text-sky-700 dark:text-sky-300 flex items-center justify-center">
                      <Droplets className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                        متابعة شرب الماء
                      </h2>
                      <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                        الهدف اليومي: {waterGoal} أكواب ({(waterGoal * 0.25).toFixed(2)} لتر)
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateNotifSettings({ waterEnabled: !notifSettings.waterEnabled })
                    }
                    className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                      notifSettings.waterEnabled
                        ? 'bg-[#14533C]/10 border-[#14533C]/30 text-[#14533C] dark:text-[#66C7A3]'
                        : 'border-[#181A18]/12 dark:border-white/12 text-[#6B6E68]'
                    }`}
                  >
                    {notifSettings.waterEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                    <span>تذكير</span>
                  </button>
                </div>

                {/* Big Counter */}
                <div className="mt-6 flex items-center justify-between gap-4 bg-[#F4F8FA] dark:bg-[#0D171C] border border-sky-700/15 dark:border-sky-300/15 rounded-2xl p-5">
                  <div>
                    <p className="text-xs text-sky-800 dark:text-sky-300">شربت اليوم</p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-4xl font-semibold text-[#181A18] dark:text-[#F2EFE9] tabular-nums">
                        {waterCups}
                      </span>
                      <span className="text-sm text-[#5E625D] dark:text-[#A5AEA8] tabular-nums">
                        / {waterGoal} كوب ({(waterCups * 250)} مل)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSetWaterCups(Math.max(0, waterCups - 1))}
                      className="w-10 h-10 rounded-xl border border-[#181A18]/15 dark:border-white/15 bg-white dark:bg-[#121A17] flex items-center justify-center hover:bg-[#F1EEE7] transition-colors"
                      aria-label="إنقاص كوب"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetWaterCups(waterCups + 1)}
                      className="w-10 h-10 rounded-xl bg-sky-700 text-white flex items-center justify-center hover:bg-sky-800 transition-colors"
                      aria-label="إضافة كوب ماء"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-4 h-2.5 w-full rounded-full bg-[#EAECEF] dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-600 dark:bg-sky-400 transition-all duration-300"
                    style={{ width: `${waterPct}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                  <span className="tabular-nums">الإنجاز: {waterPct}%</span>
                  <span>{waterPct >= 100 ? 'أحسنت، أتممت هدفك اليوم!' : `متبقي ${Math.max(0, waterGoal - waterCups)} كوب`}</span>
                </div>

                {/* Goal & Reminder Interval */}
                <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
                  <label className="block text-[#575A55] dark:text-[#B4B9B3]">
                    الهدف (عدد الأكواب)
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={waterGoal}
                      onChange={(e) => onSetWaterGoal(Math.max(1, Number(e.target.value) || 8))}
                      className="mt-1 w-full px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 tabular-nums"
                    />
                  </label>
                  <label className="block text-[#575A55] dark:text-[#B4B9B3]">
                    تنبيه شرب الماء كل
                    <select
                      value={notifSettings.waterIntervalHours}
                      onChange={(e) =>
                        onUpdateNotifSettings({ waterIntervalHours: Number(e.target.value) })
                      }
                      className="mt-1 w-full px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12"
                    >
                      <option value={1}>ساعة واحدة</option>
                      <option value={2}>ساعتين</option>
                      <option value={3}>٣ ساعات</option>
                    </select>
                  </label>
                </div>
              </div>
            </section>
          </div>

          {/* Row 2: Medications (100% USER-ENTERED!) */}
          <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#181A18]/8 dark:border-white/8">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#14533C]/10 dark:bg-[#5DC69F]/15 text-[#14533C] dark:text-[#66C7A3] flex items-center justify-center">
                  <Pill className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                    مواعيد الأدوية (تضيفها بنفسك)
                  </h2>
                  <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                    اكتب اسم الدواء والجرعة ومواعيد تناوله وسيتم تذكيرك في الوقت المحدد.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateNotifSettings({ medicationsEnabled: !notifSettings.medicationsEnabled })
                }
                className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                  notifSettings.medicationsEnabled
                    ? 'bg-[#14533C]/10 border-[#14533C]/30 text-[#14533C] dark:text-[#66C7A3]'
                    : 'border-[#181A18]/12 dark:border-white/12 text-[#6B6E68]'
                }`}
              >
                {notifSettings.medicationsEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                <span>تفعيل إشعارات الأدوية</span>
              </button>
            </div>

            {/* Add Medication Form */}
            <form
              onSubmit={handleSubmitMed}
              className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end bg-[#F8F6F1] dark:bg-[#0D1412] rounded-xl p-4"
            >
              <label className="md:col-span-3 text-xs text-[#575A55] dark:text-[#B4B9B3]">
                اسم الدواء *
                <input
                  type="text"
                  required
                  value={medName}
                  onChange={(e) => setMedName(e.target.value)}
                  placeholder="اكتب اسم الدواء..."
                  className="mt-1 w-full px-3 py-2 rounded-lg bg-white dark:bg-[#151F1C] border border-[#181A18]/12 dark:border-white/12 text-sm text-[#181A18] dark:text-[#F2EFE9]"
                />
              </label>
              <label className="md:col-span-2 text-xs text-[#575A55] dark:text-[#B4B9B3]">
                الجرعة
                <input
                  type="text"
                  value={medDosage}
                  onChange={(e) => setMedDosage(e.target.value)}
                  placeholder="مثال: قرص واحد"
                  className="mt-1 w-full px-3 py-2 rounded-lg bg-white dark:bg-[#151F1C] border border-[#181A18]/12 dark:border-white/12 text-sm text-[#181A18] dark:text-[#F2EFE9]"
                />
              </label>
              <label className="md:col-span-2 text-xs text-[#575A55] dark:text-[#B4B9B3]">
                ملاحظات (قبل/بعد الأكل)
                <input
                  type="text"
                  value={medNotes}
                  onChange={(e) => setMedNotes(e.target.value)}
                  placeholder="اختياري..."
                  className="mt-1 w-full px-3 py-2 rounded-lg bg-white dark:bg-[#151F1C] border border-[#181A18]/12 dark:border-white/12 text-sm text-[#181A18] dark:text-[#F2EFE9]"
                />
              </label>
              <div className="md:col-span-3 text-xs text-[#575A55] dark:text-[#B4B9B3]">
                إضافة موعد للتناول
                <div className="mt-1 flex gap-1.5">
                  <input
                    type="time"
                    value={medTimeInput}
                    onChange={(e) => setMedTimeInput(e.target.value)}
                    className="flex-1 px-2.5 py-2 rounded-lg bg-white dark:bg-[#151F1C] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={handleAddMedTime}
                    className="px-3 py-2 rounded-lg border border-[#14533C]/40 text-[#14533C] dark:text-[#66C7A3] hover:bg-[#14533C]/10 whitespace-nowrap"
                  >
                    + وقت
                  </button>
                </div>
              </div>
              <button
                type="submit"
                className="md:col-span-2 px-4 py-2.5 rounded-lg bg-[#14533C] text-white text-sm font-medium hover:bg-[#0f422f] transition-colors whitespace-nowrap"
              >
                إضافة الدواء
              </button>

              {medTimes.length > 0 && (
                <div className="md:col-span-12 flex flex-wrap items-center gap-2 pt-1 text-xs">
                  <span className="text-[#6B6E68] dark:text-[#9CA5A0]">المواعيد المختارة:</span>
                  {medTimes.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setMedTimes((prev) => prev.filter((x) => x !== t))}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white dark:bg-[#151F1C] border border-[#181A18]/12 dark:border-white/12 tabular-nums hover:text-red-600"
                      title="إزالة الوقت"
                    >
                      <span>{t}</span>
                      <span>×</span>
                    </button>
                  ))}
                </div>
              )}
            </form>

            {/* Medications List */}
            <div className="mt-5">
              {medications.length === 0 ? (
                <div className="text-center py-8 px-4 rounded-xl border border-dashed border-[#181A18]/15 dark:border-white/15">
                  <p className="text-sm text-[#5E625D] dark:text-[#A5AEA8]">
                    لا توجد أدوية مضافة بعد. اكتب اسم دوائك ومواعيده في النموذج أعلاه ليبدأ التذكير به.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {medications.map((med) => {
                    const takenToday = med.takenByDate[todayKey] ?? [];
                    return (
                      <div
                        key={med.id}
                        className="rounded-xl border border-[#181A18]/10 dark:border-white/10 p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                              {med.name}
                            </h3>
                            <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">
                              {[med.dosage, med.notes].filter(Boolean).join(' · ') || 'جرعة مسجلة'}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onToggleMedicationEnabled(med.id)}
                              className={`p-1.5 rounded-lg transition-colors ${
                                med.enabled
                                  ? 'text-[#14533C] dark:text-[#66C7A3]'
                                  : 'text-[#8E928C]'
                              }`}
                              aria-label="تبديل تنبيه الدواء"
                            >
                              {med.enabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteMedication(med.id)}
                              className="p-1.5 rounded-lg text-[#8E928C] hover:text-red-600 transition-colors"
                              aria-label="حذف الدواء"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {med.times.map((t) => {
                            const taken = takenToday.includes(t);
                            return (
                              <button
                                key={t}
                                type="button"
                                onClick={() => onToggleMedicationDose(med.id, t)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors tabular-nums ${
                                  taken
                                    ? 'bg-[#14533C] text-white border-[#14533C]'
                                    : 'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/12 dark:border-white/12 hover:border-[#14533C]/40'
                                }`}
                              >
                                {taken ? <Check className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                                <span>{t}</span>
                                <span>{taken ? 'تم تناولها' : 'تسجيل'}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Row 3: Custom Habits */}
          <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6">
            <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
              عادات مخصصة (أضف أي عادة تريد المداومة عليها)
            </h2>
            <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-1">
              مثل: ورد القرآن اليومي، أذكار الصباح والمساء، صلة الرحم، القراءة، أو الرياضة.
            </p>

            <form
              onSubmit={handleSubmitHabit}
              className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center"
            >
              <input
                type="text"
                required
                value={habitTitle}
                onChange={(e) => setHabitTitle(e.target.value)}
                placeholder="اسم العادة الجديدة..."
                className="md:col-span-5 px-3.5 py-2.5 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm"
              />
              <select
                value={habitCat}
                onChange={(e) => setHabitCat(e.target.value as CustomHabit['category'])}
                className="md:col-span-2 px-3 py-2.5 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm"
              >
                <option value="عبادة">عبادة</option>
                <option value="صحة">صحة</option>
                <option value="علم">علم</option>
                <option value="أخرى">أخرى</option>
              </select>
              <input
                type="time"
                value={habitTime}
                onChange={(e) => setHabitTime(e.target.value)}
                className="md:col-span-2 px-3 py-2.5 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums"
              />
              <button
                type="button"
                onClick={() => setHabitReminderOn((v) => !v)}
                className={`md:col-span-1 px-3 py-2.5 rounded-lg border flex items-center justify-center transition-colors ${
                  habitReminderOn
                    ? 'bg-[#14533C]/10 border-[#14533C]/30 text-[#14533C] dark:text-[#66C7A3]'
                    : 'border-[#181A18]/12 dark:border-white/12 text-[#8E928C]'
                }`}
                title="تفعيل/إيقاف التذكير"
              >
                {habitReminderOn ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
              </button>
              <button
                type="submit"
                className="md:col-span-2 px-4 py-2.5 rounded-lg bg-[#14533C] text-white text-sm font-medium hover:bg-[#0f422f] transition-colors whitespace-nowrap"
              >
                إضافة العادة
              </button>
            </form>

            <div className="mt-5 space-y-2.5">
              {customHabits.map((h) => {
                const doneToday = h.completedDates.includes(todayKey);
                return (
                  <div
                    key={h.id}
                    className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border transition-colors ${
                      doneToday
                        ? 'bg-[#14533C]/8 border-[#14533C]/30 dark:bg-[#5DC69F]/10 dark:border-[#5DC69F]/30'
                        : 'border-[#181A18]/8 dark:border-white/8'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleHabitDone(h.id)}
                      className="flex items-center gap-3 text-right flex-1 min-w-0"
                    >
                      {doneToday ? (
                        <CheckCircle2 className="w-5 h-5 text-[#14533C] dark:text-[#66C7A3] shrink-0" />
                      ) : (
                        <Circle className="w-5 h-5 text-[#8E928C] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-medium truncate ${
                            doneToday ? 'line-through opacity-75' : 'text-[#181A18] dark:text-[#F2EFE9]'
                          }`}
                        >
                          {h.title}
                        </div>
                        <div className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                          {h.category}
                          {h.reminderTime ? ` · تذكير ${h.reminderTime}` : ''}
                          {` · أنجزت ${h.completedDates.length} مرة`}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleHabitReminder(h.id)}
                        className={`p-1.5 rounded-lg ${
                          h.reminderEnabled
                            ? 'text-[#14533C] dark:text-[#66C7A3]'
                            : 'text-[#8E928C]'
                        }`}
                        aria-label="تبديل إشعار العادة"
                      >
                        {h.reminderEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteHabit(h.id)}
                        className="p-1.5 rounded-lg text-[#8E928C] hover:text-red-600"
                        aria-label="حذف العادة"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        /* Friday Worship Page (يوم الجمعة) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Checklist */}
          <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#181A18]/8 dark:border-white/8">
              <div>
                <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  سنن وعبادات يوم الجمعة
                </h2>
                <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-1 tabular-nums">
                  أنجزت {fridayDoneCount} من {FRIDAY_ITEMS.length} من عبادات الجمعة
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenKahf}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f] transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>قراءة سورة الكهف</span>
              </button>
            </div>

            <div className="mt-4 h-1.5 rounded-full bg-[#EDE9E0] dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#14533C] dark:bg-[#66C7A3] transition-all duration-300"
                style={{ width: `${Math.round((fridayDoneCount / FRIDAY_ITEMS.length) * 100)}%` }}
              />
            </div>

            <div className="mt-5 space-y-2.5">
              {FRIDAY_ITEMS.map((item) => {
                const checked = Boolean(fridayChecklist[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onToggleFridayItem(item.id)}
                    className={`w-full text-right flex items-start gap-3.5 p-4 rounded-xl border transition-colors ${
                      checked
                        ? 'bg-[#14533C]/8 border-[#14533C]/35 dark:bg-[#5DC69F]/10 dark:border-[#5DC69F]/35'
                        : 'border-[#181A18]/8 dark:border-white/8 hover:bg-[#F8F6F1] dark:hover:bg-white/5'
                    }`}
                  >
                    {checked ? (
                      <CheckCircle2 className="w-5 h-5 text-[#14533C] dark:text-[#66C7A3] mt-0.5 shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#8E928C] mt-0.5 shrink-0" />
                    )}
                    <div>
                      <div
                        className={`text-sm font-semibold ${
                          checked ? 'line-through opacity-75' : 'text-[#181A18] dark:text-[#F2EFE9]'
                        }`}
                      >
                        {item.title}
                      </div>
                      <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">
                        {item.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Rail: Salawat Counter & Golden Hour before Maghrib */}
          <aside className="lg:col-span-4 space-y-5">
            {/* Live Salawat Counter */}
            <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-6 text-center">
              <p className="text-xs font-medium text-[#8C6C2F] dark:text-[#E2C27A]">
                عداد الصلاة على النبي ﷺ
              </p>
              <p className="mt-2 font-editorial text-xl text-[#1E1A12] dark:text-[#F2EAD8]">
                اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ
              </p>
              <div className="my-5 text-5xl font-semibold text-[#14533C] dark:text-[#66C7A3] tabular-nums">
                {salawatCount}
              </div>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onIncrementSalawat}
                  className="flex-1 py-3 px-4 rounded-xl bg-[#14533C] text-white font-medium text-sm hover:bg-[#0f422f] active:scale-[0.99] transition-all"
                >
                  + صلِّ على النبي
                </button>
                <button
                  type="button"
                  onClick={onResetSalawat}
                  className="w-11 h-11 rounded-xl border border-[#181A18]/15 dark:border-white/15 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5"
                  aria-label="تصفير العداد"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Golden Hour Card */}
            <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6">
              <p className="text-xs font-medium text-[#14533C] dark:text-[#66C7A3]">
                ساعة الاستجابة (آخر ساعة قبل المغرب)
              </p>
              <div className="mt-2 text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9] tabular-nums">
                {formatTimeAr(goldenHourStart)} — {formatTimeAr(todayTimes.maghrib)}
              </div>
              {isInsideGoldenHour ? (
                <div className="mt-3">
                  <p className="text-xs text-[#9A7B3E] dark:text-[#E2C27A]">
                    أنت الآن داخل ساعة الاستجابة — أكثر من الدعاء!
                  </p>
                  <div
                    dir="ltr"
                    className="mt-1 text-2xl font-semibold text-[#14533C] dark:text-[#66C7A3] tabular-nums text-right"
                  >
                    {formatCountdown(timeToMaghrib)}
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-xs text-[#6B6E68] dark:text-[#9CA5A0] leading-relaxed">
                  أرجى أوقات الإجابة يوم الجمعة آخر ساعة بعد العصر قبل غروب الشمس.
                </p>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
