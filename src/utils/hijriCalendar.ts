import type { HijriDate, IslamicOccasion } from '../types';

export const HIJRI_MONTHS = [
  'محرّم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة',
];

export const GREGORIAN_MONTHS_AR = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export const WEEKDAYS_AR = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

/**
 * Pure offline conversion using native Intl Islamic Umm al-Qura calendar,
 * with deterministic mathematical Kuwaiti/tabular fallback.
 */
export function gregorianToHijri(date: Date, dayAdjustment = 0): HijriDate {
  const adjusted = new Date(date.getFullYear(), date.getMonth(), date.getDate() + dayAdjustment);
  const weekdayName = WEEKDAYS_AR[adjusted.getDay()];

  try {
    const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = formatter.formatToParts(adjusted);
    const day = Number(parts.find((p) => p.type === 'day')?.value ?? 1);
    const month = Number(parts.find((p) => p.type === 'month')?.value ?? 1);
    const year = Number(parts.find((p) => p.type === 'year')?.value ?? 1448);

    if (day >= 1 && day <= 30 && month >= 1 && month <= 12 && year > 1300) {
      return {
        day,
        month,
        year,
        monthName: HIJRI_MONTHS[month - 1],
        weekdayName,
      };
    }
  } catch {
    // Fallback below
  }

  // Fallback Kuwaiti tabular algorithm
  const day = adjusted.getDate();
  const month = adjusted.getMonth();
  const year = adjusted.getFullYear();
  let m = month + 1;
  let y = year;
  if (m < 3) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  const jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524;
  const l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  const l2 = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l2) / 5316) * Math.floor((50 * l2) / 17719) +
    Math.floor(l2 / 5670) * Math.floor((43 * l2) / 15238);
  const l3 =
    l2 -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const hMonth = Math.floor((24 * l3) / 709);
  const hDay = l3 - Math.floor((709 * hMonth) / 24);
  const hYear = 30 * n + j - 30;

  return {
    day: hDay,
    month: hMonth,
    year: hYear,
    monthName: HIJRI_MONTHS[(hMonth - 1 + 12) % 12],
    weekdayName,
  };
}

export function formatGregorianAr(date: Date): string {
  return `${WEEKDAYS_AR[date.getDay()]}، ${date.getDate()} ${GREGORIAN_MONTHS_AR[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatHijriAr(hijri: HijriDate): string {
  return `${hijri.day} ${hijri.monthName} ${hijri.year} هـ`;
}

export function getDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface OccasionRule {
  id: string;
  month: number;
  day: number;
  title: string;
  type: 'eid' | 'fasting' | 'virtue' | 'season';
  description: string;
  sunnahAction: string;
}

const OCCASION_RULES: OccasionRule[] = [
  {
    id: 'hijri-new-year',
    month: 1,
    day: 1,
    title: 'رأس السنة الهجرية',
    type: 'virtue',
    description: 'بداية العام الهجري الجديد في شهر الله المحرّم، الذي يستحب الإكثار من الصيام فيه.',
    sunnahAction: 'التوبة وتجديد النية وصيام ما تيسر من شهر المحرم.',
  },
  {
    id: 'tasua',
    month: 1,
    day: 9,
    title: 'يوم تاسوعاء',
    type: 'fasting',
    description: 'اليوم التاسع من محرم، يُسنّ صيامه مع عاشوراء مخالفةً لغير المسلمين.',
    sunnahAction: 'الصيام والدعاء والنية الخالصة.',
  },
  {
    id: 'ashura',
    month: 1,
    day: 10,
    title: 'يوم عاشوراء',
    type: 'fasting',
    description: 'اليوم العاشر من محرم، نجّى الله فيه موسى عليه السلام؛ صيامه يكفّر السنة الماضية.',
    sunnahAction: 'صيام اليوم العاشر مع التاسع أو الحادي عشر.',
  },
  {
    id: 'mawlid',
    month: 3,
    day: 12,
    title: 'ذكرى المولد النبوي الشريف',
    type: 'virtue',
    description: 'ذكرى ميلاد سيد المرسلين محمد ﷺ رحمةً للعالمين.',
    sunnahAction: 'الإكثار من الصلاة على النبي ﷺ ومدارسة سيرته العطرة.',
  },
  {
    id: 'isra-miraj',
    month: 7,
    day: 27,
    title: 'ذكرى الإسراء والمعراج',
    type: 'virtue',
    description: 'ليلة أُسري بالنبي ﷺ وعُرج به إلى السماوات العلا، وفيها فُرضت الصلوات الخمس.',
    sunnahAction: 'الحفاظ على الصلاة وتجديد الخشوع فيها.',
  },
  {
    id: 'nisf-shaban',
    month: 8,
    day: 15,
    title: 'ليلة النصف من شعبان',
    type: 'virtue',
    description: 'من الليالي المباركة التي يُرجى فيها المغفرة والرحمة للمؤمنين المتحابين.',
    sunnahAction: 'سلامة الصدر وترك الشحناء والذكر والدعاء، وهي من الأيام البيض.',
  },
  {
    id: 'ramadan-start',
    month: 9,
    day: 1,
    title: 'غرة شهر رمضان المبارك',
    type: 'season',
    description: 'بداية شهر الصيام والقيام والقرآن، شهر تُفتح فيه أبواب الجنة وتُصفّد الشياطين.',
    sunnahAction: 'صيام الفريضة، قيام الليل، وختم القرآن الكريم.',
  },
  {
    id: 'laylat-al-qadr',
    month: 9,
    day: 27,
    title: 'تحرّي ليلة القدر (العشر الأواخر)',
    type: 'season',
    description: 'ليلة خير من ألف شهر في الأوتار من العشر الأواخر من رمضان.',
    sunnahAction: 'الاعتكاف، القيام، والإكثار من: اللهم إنك عفو تحب العفو فاعف عني.',
  },
  {
    id: 'eid-fitr',
    month: 10,
    day: 1,
    title: 'عيد الفطر المبارك',
    type: 'eid',
    description: 'فرحة إتمام الصيام يوم الجائزة في أول أيام شوال، ويحرم صيامه.',
    sunnahAction: 'زكاة الفطر، صلاة العيد، التكبير، وصلة الأرحام.',
  },
  {
    id: 'shawwal-6',
    month: 10,
    day: 2,
    title: 'بدء صيام الست من شوال',
    type: 'fasting',
    description: 'من صام رمضان ثم أتبعه ستاً من شوال كان كصيام الدهر كله.',
    sunnahAction: 'صيام ستة أيام متتابعة أو متفرقة خلال شهر شوال.',
  },
  {
    id: 'dhul-hijjah-1',
    month: 12,
    day: 1,
    title: 'أول العشر من ذي الحجة',
    type: 'season',
    description: 'أفضل أيام الدنيا وأحبها إلى الله عز وجل في العمل الصالح.',
    sunnahAction: 'التكبير والتهليل والتحميد، الصيام، الصدقة، والذكر.',
  },
  {
    id: 'arafah',
    month: 12,
    day: 9,
    title: 'يوم عرفة',
    type: 'fasting',
    description: 'أعظم يوم عند الله؛ صيامه لغير الحاج يكفّر سنتين: سنة ماضية وسنة مستقبلة.',
    sunnahAction: 'الصيام، الإكثار من الدعاء والتهليل عشية عرفة.',
  },
  {
    id: 'eid-adha',
    month: 12,
    day: 10,
    title: 'عيد الأضحى المبارك',
    type: 'eid',
    description: 'يوم النحر الأعظم، تتبعها أيام التشريق الثلاثة أيام أكل وشرب وذكر.',
    sunnahAction: 'صلاة العيد، الأضحية لمن استطاع، التكبير المقيد والمطلق.',
  },
];

/**
 * Automatically finds the exact next Gregorian occurrence of every Islamic occasion
 * within the next 380 days using offline Hijri conversion — auto-updates forever!
 */
export function getUpcomingOccasions(fromDate: Date, dayAdjustment = 0): IslamicOccasion[] {
  const start = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  const foundMap = new Map<string, { date: Date; daysUntil: number; hijriYear: number }>();

  for (let offset = 0; offset <= 385; offset++) {
    const candidate = new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset);
    const h = gregorianToHijri(candidate, dayAdjustment);

    for (const rule of OCCASION_RULES) {
      if (!foundMap.has(rule.id) && h.month === rule.month && h.day === rule.day) {
        foundMap.set(rule.id, { date: candidate, daysUntil: offset, hijriYear: h.year });
      }
    }

    if (foundMap.size === OCCASION_RULES.length) break;
  }

  const results: IslamicOccasion[] = [];
  for (const rule of OCCASION_RULES) {
    const hit = foundMap.get(rule.id);
    if (hit) {
      results.push({
        id: rule.id,
        title: rule.title,
        type: rule.type,
        hijriLabel: `${rule.day} ${HIJRI_MONTHS[rule.month - 1]} ${hit.hijriYear} هـ`,
        gregorianDate: hit.date,
        daysUntil: hit.daysUntil,
        description: rule.description,
        sunnahAction: rule.sunnahAction,
      });
    }
  }

  return results.sort((a, b) => a.daysUntil - b.daysUntil);
}

/**
 * Returns upcoming voluntary fasting days (Monday, Thursday, and White Days 13-14-15)
 */
export function getNextFastingDays(fromDate: Date, dayAdjustment = 0): Array<{
  date: Date;
  hijri: HijriDate;
  daysUntil: number;
  label: string;
}> {
  const start = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  const list: Array<{ date: Date; hijri: HijriDate; daysUntil: number; label: string }> = [];

  for (let offset = 0; offset <= 35 && list.length < 8; offset++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset);
    const h = gregorianToHijri(d, dayAdjustment);
    // Avoid Eid days & Tashriq days (forbidden fasting)
    const isEid = (h.month === 10 && h.day === 1) || (h.month === 12 && h.day >= 10 && h.day <= 13);
    if (isEid) continue;

    const reasons: string[] = [];
    if (d.getDay() === 1) reasons.push('سنة الاثنين');
    if (d.getDay() === 4) reasons.push('سنة الخميس');
    if (h.day === 13 || h.day === 14 || h.day === 15) reasons.push('الأيام البيض');
    if (h.month === 12 && h.day === 9) reasons.push('يوم عرفة');
    if (h.month === 1 && h.day === 9) reasons.push('تاسوعاء');
    if (h.month === 1 && h.day === 10) reasons.push('عاشوراء');

    if (reasons.length > 0) {
      list.push({ date: d, hijri: h, daysUntil: offset, label: reasons.join(' · ') });
    }
  }

  return list;
}

export interface CalendarCell {
  date: Date;
  hijri: HijriDate;
  inCurrentMonth: boolean;
  isToday: boolean;
  isFriday: boolean;
  isMonThu: boolean;
  isWhiteDay: boolean;
  occasionTitle?: string;
}

export function buildMonthlyCalendar(
  year: number,
  monthIndex: number,
  today: Date,
  dayAdjustment = 0
): CalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1);
  // Start week on Saturday (index 6 -> 0 offset) for authentic Arab calendar grid
  const startWeekday = (firstDay.getDay() + 1) % 7;
  const gridStart = new Date(year, monthIndex, 1 - startWeekday);
  const todayKey = getDateKey(today);

  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    const h = gregorianToHijri(d, dayAdjustment);
    const occasion = OCCASION_RULES.find((r) => r.month === h.month && r.day === h.day);

    cells.push({
      date: d,
      hijri: h,
      inCurrentMonth: d.getMonth() === monthIndex,
      isToday: getDateKey(d) === todayKey,
      isFriday: d.getDay() === 5,
      isMonThu: d.getDay() === 1 || d.getDay() === 4,
      isWhiteDay: h.day === 13 || h.day === 14 || h.day === 15,
      occasionTitle: occasion?.title,
    });
  }

  return cells;
}

export function isFastingDayTomorrow(now: Date, dayAdjustment = 0): string | null {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const h = gregorianToHijri(tomorrow, dayAdjustment);
  const isEid = (h.month === 10 && h.day === 1) || (h.month === 12 && h.day >= 10 && h.day <= 13);
  if (isEid) return null;

  const reasons: string[] = [];
  if (tomorrow.getDay() === 1) reasons.push('صيام الاثنين');
  if (tomorrow.getDay() === 4) reasons.push('صيام الخميس');
  if (h.day === 13 || h.day === 14 || h.day === 15) reasons.push(`الأيام البيض (${h.day} ${h.monthName})`);
  if (h.month === 12 && h.day === 9) reasons.push('صيام يوم عرفة');
  if (h.month === 1 && h.day === 10) reasons.push('صيام عاشوراء');
  return reasons.length > 0 ? reasons.join(' و') : null;
}
