import type { CalculationMethodId, CityInfo, DailyPrayerTimes, PrayerKey } from '../types';

export interface CalculationMethodParams {
  id: CalculationMethodId;
  name: string;
  fajrAngle: number;
  ishaAngle?: number;
  ishaIntervalMinutes?: number;
}

export const CALCULATION_METHODS: CalculationMethodParams[] = [
  { id: 'egypt', name: 'الهيئة المصرية العامة للمساحة', fajrAngle: 19.5, ishaAngle: 17.5 },
  { id: 'umm_al_qura', name: 'أم القرى (مكة المكرمة)', fajrAngle: 18.5, ishaIntervalMinutes: 90 },
  { id: 'mwl', name: 'رابطة العالم الإسلامي', fajrAngle: 18, ishaAngle: 17 },
  { id: 'dubai', name: 'دبي والإمارات', fajrAngle: 18.2, ishaAngle: 18.2 },
  { id: 'kuwait', name: 'الكويت', fajrAngle: 18, ishaAngle: 17.5 },
  { id: 'karachi', name: 'جامعة العلوم الإسلامية بكراتشي', fajrAngle: 18, ishaAngle: 18 },
  { id: 'morocco', name: 'المغرب', fajrAngle: 19, ishaAngle: 17 },
  { id: 'isna', name: 'أمريكا الشمالية (ISNA)', fajrAngle: 15, ishaAngle: 15 },
];

export const CITIES: CityInfo[] = [
  { id: 'cairo', name: 'القاهرة', country: 'مصر', lat: 30.0444, lng: 31.2357, timezoneOffset: 2, timezone: 'Africa/Cairo', method: 'egypt' },
  { id: 'alex', name: 'الإسكندرية', country: 'مصر', lat: 31.2001, lng: 29.9187, timezoneOffset: 2, timezone: 'Africa/Cairo', method: 'egypt' },
  { id: 'giza', name: 'الجيزة', country: 'مصر', lat: 30.0131, lng: 31.2089, timezoneOffset: 2, timezone: 'Africa/Cairo', method: 'egypt' },
  { id: 'mansoura', name: 'المنصورة', country: 'مصر', lat: 31.0409, lng: 31.3785, timezoneOffset: 2, timezone: 'Africa/Cairo', method: 'egypt' },
  { id: 'tanta', name: 'طنطا', country: 'مصر', lat: 30.7865, lng: 31.0004, timezoneOffset: 2, timezone: 'Africa/Cairo', method: 'egypt' },
  { id: 'aswan', name: 'أسوان', country: 'مصر', lat: 24.0889, lng: 32.8998, timezoneOffset: 2, timezone: 'Africa/Cairo', method: 'egypt' },
  { id: 'makkah', name: 'مكة المكرمة', country: 'السعودية', lat: 21.3891, lng: 39.8579, timezoneOffset: 3, timezone: 'Asia/Riyadh', method: 'umm_al_qura' },
  { id: 'madinah', name: 'المدينة المنورة', country: 'السعودية', lat: 24.5247, lng: 39.5692, timezoneOffset: 3, timezone: 'Asia/Riyadh', method: 'umm_al_qura' },
  { id: 'riyadh', name: 'الرياض', country: 'السعودية', lat: 24.7136, lng: 46.6753, timezoneOffset: 3, timezone: 'Asia/Riyadh', method: 'umm_al_qura' },
  { id: 'jeddah', name: 'جدة', country: 'السعودية', lat: 21.4858, lng: 39.1925, timezoneOffset: 3, timezone: 'Asia/Riyadh', method: 'umm_al_qura' },
  { id: 'dubai', name: 'دبي', country: 'الإمارات', lat: 25.2048, lng: 55.2708, timezoneOffset: 4, timezone: 'Asia/Dubai', method: 'dubai' },
  { id: 'abudhabi', name: 'أبوظبي', country: 'الإمارات', lat: 24.4539, lng: 54.3773, timezoneOffset: 4, timezone: 'Asia/Dubai', method: 'dubai' },
  { id: 'doha', name: 'الدوحة', country: 'قطر', lat: 25.2854, lng: 51.531, timezoneOffset: 3, timezone: 'Asia/Qatar', method: 'umm_al_qura' },
  { id: 'kuwait', name: 'مدينة الكويت', country: 'الكويت', lat: 29.3759, lng: 47.9774, timezoneOffset: 3, timezone: 'Asia/Kuwait', method: 'kuwait' },
  { id: 'manama', name: 'المنامة', country: 'البحرين', lat: 26.2285, lng: 50.586, timezoneOffset: 3, timezone: 'Asia/Bahrain', method: 'umm_al_qura' },
  { id: 'muscat', name: 'مسقط', country: 'عُمان', lat: 23.588, lng: 58.3829, timezoneOffset: 4, timezone: 'Asia/Muscat', method: 'mwl' },
  { id: 'amman', name: 'عمّان', country: 'الأردن', lat: 31.9454, lng: 35.9284, timezoneOffset: 3, timezone: 'Asia/Amman', method: 'mwl' },
  { id: 'jerusalem', name: 'القدس', country: 'فلسطين', lat: 31.7683, lng: 35.2137, timezoneOffset: 2, timezone: 'Asia/Jerusalem', method: 'egypt' },
  { id: 'beirut', name: 'بيروت', country: 'لبنان', lat: 33.8938, lng: 35.5018, timezoneOffset: 2, timezone: 'Asia/Beirut', method: 'egypt' },
  { id: 'damascus', name: 'دمشق', country: 'سوريا', lat: 33.5138, lng: 36.2765, timezoneOffset: 3, timezone: 'Asia/Damascus', method: 'mwl' },
  { id: 'baghdad', name: 'بغداد', country: 'العراق', lat: 33.3152, lng: 44.3661, timezoneOffset: 3, timezone: 'Asia/Baghdad', method: 'mwl' },
  { id: 'sanaa', name: 'صنعاء', country: 'اليمن', lat: 15.3694, lng: 44.191, timezoneOffset: 3, timezone: 'Asia/Aden', method: 'umm_al_qura' },
  { id: 'khartoum', name: 'الخرطوم', country: 'السودان', lat: 15.5007, lng: 32.5599, timezoneOffset: 2, timezone: 'Africa/Khartoum', method: 'egypt' },
  { id: 'tripoli', name: 'طرابلس', country: 'ليبيا', lat: 32.8872, lng: 13.1913, timezoneOffset: 2, timezone: 'Africa/Tripoli', method: 'egypt' },
  { id: 'tunis', name: 'تونس', country: 'تونس', lat: 36.8065, lng: 10.1815, timezoneOffset: 1, timezone: 'Africa/Tunis', method: 'mwl' },
  { id: 'algiers', name: 'الجزائر', country: 'الجزائر', lat: 36.7538, lng: 3.0588, timezoneOffset: 1, timezone: 'Africa/Algiers', method: 'mwl' },
  { id: 'rabat', name: 'الرباط', country: 'المغرب', lat: 34.0209, lng: -6.8416, timezoneOffset: 1, timezone: 'Africa/Casablanca', method: 'morocco' },
  { id: 'istanbul', name: 'إسطنبول', country: 'تركيا', lat: 41.0082, lng: 28.9784, timezoneOffset: 3, timezone: 'Europe/Istanbul', method: 'mwl' },
  { id: 'london', name: 'لندن', country: 'المملكة المتحدة', lat: 51.5072, lng: -0.1276, timezoneOffset: 0, timezone: 'Europe/London', method: 'mwl' },
];

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export function isValidIanaTimezone(tz: unknown): tz is string {
  if (typeof tz !== 'string') return false;
  const trimmed = tz.trim();
  if (!trimmed || trimmed.length > 64) return false;
  try {
    Intl.DateTimeFormat('en-US', { timeZone: trimmed });
    return true;
  } catch {
    return false;
  }
}

export function resolveCityTimezone(city: { id?: string; timezone?: string } | null | undefined): string | undefined {
  if (!city) return undefined;
  if (isValidIanaTimezone(city.timezone)) return city.timezone.trim();
  if (city.id) {
    const match = CITIES.find((c) => c.id === city.id);
    if (match?.timezone && isValidIanaTimezone(match.timezone)) {
      return match.timezone;
    }
  }
  return undefined;
}

export interface CityLocalParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  hour: number; // 0..23
  minute: number; // 0..59
  second: number; // 0..59
  dayOfWeek: number; // 0=Sun..6=Sat
  dateKey: string; // YYYY-MM-DD
  hhmm: string; // HH:MM
  offsetHours: number; // exact UTC offset in hours (DST-aware)
}

export function getCityLocalParts(
  utcDate: Date,
  ianaTimezone: string | undefined,
  fallbackOffsetHours: number
): CityLocalParts {
  const safeFallback = Number.isFinite(fallbackOffsetHours) ? fallbackOffsetHours : 0;
  if (ianaTimezone && isValidIanaTimezone(ianaTimezone)) {
    try {
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: ianaTimezone,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        weekday: 'short',
      });
      const parts = formatter.formatToParts(utcDate);
      const map: Record<string, string> = {};
      for (const p of parts) {
        if (p.type !== 'literal') map[p.type] = p.value;
      }
      const year = Number(map.year);
      const month = Number(map.month);
      const day = Number(map.day);
      let hour = Number(map.hour);
      if (hour === 24) hour = 0;
      const minute = Number(map.minute);
      const second = Number(map.second);
      const dayOfWeek = WEEKDAY_MAP[map.weekday] ?? new Date(Date.UTC(year, month - 1, day)).getUTCDay();
      const asUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);
      const refUtcMs = Math.floor(utcDate.getTime() / 1000) * 1000;
      const offsetHours = Math.round((asUtcMs - refUtcMs) / 60000) / 60;
      const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const hhmm = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
      if (
        Number.isFinite(year) &&
        Number.isFinite(month) &&
        Number.isFinite(day) &&
        Number.isFinite(hour) &&
        Number.isFinite(minute) &&
        Number.isFinite(offsetHours)
      ) {
        return { year, month, day, hour, minute, second, dayOfWeek, dateKey, hhmm, offsetHours };
      }
    } catch {
      // fall through to fixed offset fallback
    }
  }

  const shifted = new Date(utcDate.getTime() + safeFallback * 3600_000);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  const hour = shifted.getUTCHours();
  const minute = shifted.getUTCMinutes();
  const second = shifted.getUTCSeconds();
  const dayOfWeek = shifted.getUTCDay();
  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    dayOfWeek,
    dateKey: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    hhmm: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
    offsetHours: safeFallback,
  };
}

export function getCityTimezoneOffsetHours(
  date: Date,
  ianaTimezone: string | undefined,
  fallbackOffsetHours: number
): number {
  return getCityLocalParts(date, ianaTimezone, fallbackOffsetHours).offsetHours;
}

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  fajr: 'الفجر',
  sunrise: 'الشروق',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

function normalizeDeg(angle: number): number {
  let a = angle % 360;
  if (a < 0) a += 360;
  return a;
}

function julianDay(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

function sunPosition(jd: number): { decl: number; eqTime: number } {
  const D = jd - 2451545.0;
  const g = normalizeDeg(357.529 + 0.98560028 * D);
  const q = normalizeDeg(280.459 + 0.98564736 * D);
  const L = normalizeDeg(q + 1.915 * Math.sin(g * DEG) + 0.020 * Math.sin(2 * g * DEG));
  const e = 23.439 - 0.00000036 * D;
  const ra = normalizeDeg(Math.atan2(Math.cos(e * DEG) * Math.sin(L * DEG), Math.cos(L * DEG)) * RAD) / 15;
  const decl = Math.asin(Math.sin(e * DEG) * Math.sin(L * DEG)) * RAD;
  let eqTime = q / 15 - ra;
  if (eqTime > 12) eqTime -= 24;
  if (eqTime < -12) eqTime += 24;
  return { decl, eqTime };
}

function hourAngle(lat: number, decl: number, angleDeg: number): number {
  const num = -Math.sin(angleDeg * DEG) - Math.sin(lat * DEG) * Math.sin(decl * DEG);
  const den = Math.cos(lat * DEG) * Math.cos(decl * DEG);
  const cosH = Math.max(-1, Math.min(1, num / den));
  return (Math.acos(cosH) * RAD) / 15;
}

function asrHourAngle(lat: number, decl: number, factor = 1): number {
  const diff = Math.abs(lat - decl);
  const angle = -Math.atan(1 / (factor + Math.tan(diff * DEG))) * RAD;
  return hourAngle(lat, decl, angle);
}

function hoursToDate(baseDate: Date, hours: number): Date {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), 0, 0, 0, 0);
  const totalMinutes = Math.round(hours * 60);
  d.setMinutes(totalMinutes);
  return d;
}

/**
 * Pure offline astronomical prayer time calculator (zero network needed).
 */
export function calculatePrayerTimes(
  date: Date,
  lat: number,
  lng: number,
  methodId: CalculationMethodId,
  timezoneOffsetHours: number,
  hanafiAsr = false
): DailyPrayerTimes {
  const method = CALCULATION_METHODS.find((m) => m.id === methodId) || CALCULATION_METHODS[0];
  const jd = julianDay(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const { decl, eqTime } = sunPosition(jd + 0.5 - lng / 360);

  const solarNoon = 12 + timezoneOffsetHours - lng / 15 - eqTime;

  const fajrTime = solarNoon - hourAngle(lat, decl, method.fajrAngle);
  const sunriseTime = solarNoon - hourAngle(lat, decl, 0.833);
  const dhuhrTime = solarNoon + 1 / 60; // slight precaution minute
  const asrTime = solarNoon + asrHourAngle(lat, decl, hanafiAsr ? 2 : 1);
  const maghribTime = solarNoon + hourAngle(lat, decl, 0.833);

  let ishaTime: number;
  if (method.ishaIntervalMinutes) {
    ishaTime = maghribTime + method.ishaIntervalMinutes / 60;
  } else {
    ishaTime = solarNoon + hourAngle(lat, decl, method.ishaAngle ?? 17.5);
  }

  const fajr = hoursToDate(date, fajrTime);
  const sunrise = hoursToDate(date, sunriseTime);
  const dhuhr = hoursToDate(date, dhuhrTime);
  const asr = hoursToDate(date, asrTime);
  const maghrib = hoursToDate(date, maghribTime);
  const isha = hoursToDate(date, ishaTime);

  // Next fajr approximation for night length
  const nextFajrMs = fajr.getTime() + 24 * 3600 * 1000;
  const nightDurationMs = nextFajrMs - maghrib.getTime();
  const midnight = new Date(maghrib.getTime() + nightDurationMs / 2);
  const lastThird = new Date(nextFajrMs - nightDurationMs / 3);

  return { fajr, sunrise, dhuhr, asr, maghrib, isha, midnight, lastThird };
}

export interface NextPrayerResult {
  key: Exclude<PrayerKey, 'sunrise'>;
  name: string;
  time: Date;
  previousTime: Date;
  remainingMs: number;
  progress: number; // 0..1
  isTomorrow: boolean;
}

export function getNextPrayer(
  now: Date,
  todayTimes: DailyPrayerTimes,
  tomorrowTimes: DailyPrayerTimes
): NextPrayerResult {
  const sequence: { key: Exclude<PrayerKey, 'sunrise'>; time: Date }[] = [
    { key: 'fajr', time: todayTimes.fajr },
    { key: 'dhuhr', time: todayTimes.dhuhr },
    { key: 'asr', time: todayTimes.asr },
    { key: 'maghrib', time: todayTimes.maghrib },
    { key: 'isha', time: todayTimes.isha },
  ];

  for (let i = 0; i < sequence.length; i++) {
    const item = sequence[i];
    if (now.getTime() < item.time.getTime()) {
      const prevTime =
        i === 0
          ? new Date(todayTimes.isha.getTime() - 24 * 3600 * 1000)
          : sequence[i - 1].time;
      const total = Math.max(1, item.time.getTime() - prevTime.getTime());
      const elapsed = Math.max(0, now.getTime() - prevTime.getTime());
      return {
        key: item.key,
        name: PRAYER_LABELS[item.key],
        time: item.time,
        previousTime: prevTime,
        remainingMs: item.time.getTime() - now.getTime(),
        progress: Math.min(1, elapsed / total),
        isTomorrow: false,
      };
    }
  }

  const nextFajr = tomorrowTimes.fajr;
  const total = Math.max(1, nextFajr.getTime() - todayTimes.isha.getTime());
  const elapsed = Math.max(0, now.getTime() - todayTimes.isha.getTime());
  return {
    key: 'fajr',
    name: PRAYER_LABELS.fajr,
    time: nextFajr,
    previousTime: todayTimes.isha,
    remainingMs: Math.max(0, nextFajr.getTime() - now.getTime()),
    progress: Math.min(1, elapsed / total),
    isTomorrow: true,
  };
}

export function formatTimeAr(date: Date, use24h = false): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: !use24h,
    }).format(date);
  } catch {
    const h = date.getHours();
    const m = String(date.getMinutes()).padStart(2, '0');
    if (use24h) return `${String(h).padStart(2, '0')}:${m}`;
    const suffix = h >= 12 ? 'م' : 'ص';
    const h12 = h % 12 || 12;
    return `${h12}:${m} ${suffix}`;
  }
}

export function formatCountdown(ms: number): string {
  const safeMs = Math.max(0, ms);
  const totalSeconds = Math.floor(safeMs / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
