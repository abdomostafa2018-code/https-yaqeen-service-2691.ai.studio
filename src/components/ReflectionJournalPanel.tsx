import { useEffect, useState } from 'react';
import { Check, Plus, Trash2, Lock, Sparkles, BookHeart } from 'lucide-react';
import { toArabicIndic } from '../data/quranData';

interface PersonalDua {
  id: string;
  text: string;
  category: 'لنفسي' | 'لوالديّ وأهلي' | 'رزق وتوفيق' | 'شفاء وفرج' | 'آخرة وهداية';
  createdAt: string;
  answered: boolean;
  answeredDate?: string;
}

interface DailyReflection {
  date: string;
  gratitude: string;
  tadabbur: string;
  tomorrowIntention: string;
}

const DUAS_KEY = 'yaqeen_personal_duas';
const REFLECTIONS_KEY = 'yaqeen_daily_reflections';

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function ReflectionJournalPanel() {
  const today = getTodayStr();

  const [duas, setDuas] = useState<PersonalDua[]>(() => {
    try {
      const raw = localStorage.getItem(DUAS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [newDua, setNewDua] = useState('');
  const [newDuaCat, setNewDuaCat] = useState<PersonalDua['category']>('لنفسي');
  const [duaFilter, setDuaFilter] = useState<'active' | 'answered'>('active');

  const [reflections, setReflections] = useState<Record<string, DailyReflection>>(() => {
    try {
      const raw = localStorage.getItem(REFLECTIONS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const currentRef: DailyReflection = reflections[today] ?? {
    date: today,
    gratitude: '',
    tadabbur: '',
    tomorrowIntention: '',
  };

  useEffect(() => {
    try {
      localStorage.setItem(DUAS_KEY, JSON.stringify(duas));
    } catch {
      // ignore
    }
  }, [duas]);

  useEffect(() => {
    try {
      localStorage.setItem(REFLECTIONS_KEY, JSON.stringify(reflections));
    } catch {
      // ignore
    }
  }, [reflections]);

  const handleAddDua = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newDua.trim();
    if (!cleaned) return;
    setDuas((prev) => [
      {
        id: `${Date.now()}`,
        text: cleaned,
        category: newDuaCat,
        createdAt: today,
        answered: false,
      },
      ...prev,
    ]);
    setNewDua('');
    setDuaFilter('active');
  };

  const toggleAnswered = (id: string) => {
    setDuas((prev) =>
      prev.map((d) =>
        d.id === id
          ? { ...d, answered: !d.answered, answeredDate: !d.answered ? today : undefined }
          : d
      )
    );
  };

  const updateRef = (field: keyof Omit<DailyReflection, 'date'>, value: string) => {
    setReflections((prev) => ({
      ...prev,
      [today]: {
        ...currentRef,
        [field]: value,
      },
    }));
  };

  const visibleDuas = duas.filter((d) => (duaFilter === 'answered' ? d.answered : !d.answered));
  const answeredCount = duas.filter((d) => d.answered).length;
  const recentReflections = Object.values(reflections)
    .filter((r) => r.date !== today && (r.gratitude.trim() || r.tadabbur.trim() || r.tomorrowIntention.trim()))
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 4);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5E625D] dark:text-[#A5AEA8] rounded-xl bg-[#14533C]/6 dark:bg-[#16251F] border border-[#14533C]/15 px-4 py-2.5">
        <Lock className="w-3.5 h-3.5 text-[#14533C] dark:text-[#66C7A3] shrink-0" />
        <span>دفترك الخاص محفوظ محلياً على جهازك فقط ولا يغادره أبداً — بينك وبين ربك.</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Personal Private Dua List + Answered Archive */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#9A7B3E] dark:text-[#E2C27A]" />
                <span>قائمة أدعيتي الخاصة</span>
              </h2>
              <p className="mt-1 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                اكتب الأدعية التي تُلحّ بها على الله، ومتى فرّجها سجّلها في أرشيف «استُجيب بفضل الله».
              </p>
            </div>
            {answeredCount > 0 && (
              <span className="text-xs font-medium text-[#14533C] dark:text-[#66C7A3] bg-[#14533C]/10 px-2.5 py-1 rounded-lg tabular-nums shrink-0">
                {toArabicIndic(answeredCount)} استُجيب
              </span>
            )}
          </div>

          <form onSubmit={handleAddDua} className="space-y-2.5">
            <textarea
              rows={2}
              value={newDua}
              onChange={(e) => setNewDua(e.target.value)}
              placeholder="اكتب دعاءك هنا بصدق..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm leading-relaxed"
            />
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={newDuaCat}
                onChange={(e) => setNewDuaCat(e.target.value as PersonalDua['category'])}
                className="px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-xs"
              >
                <option value="لنفسي">لنفسي</option>
                <option value="لوالديّ وأهلي">لوالديّ وأهلي</option>
                <option value="رزق وتوفيق">رزق وتوفيق</option>
                <option value="شفاء وفرج">شفاء وفرج</option>
                <option value="آخرة وهداية">آخرة وهداية</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f] transition-colors mr-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة الدعاء</span>
              </button>
            </div>
          </form>

          <div className="flex items-center gap-2 border-b border-[#181A18]/8 dark:border-white/8 pb-2 text-xs">
            <button
              type="button"
              onClick={() => setDuaFilter('active')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                duaFilter === 'active'
                  ? 'bg-[#14533C] text-white'
                  : 'text-[#5E625D] dark:text-[#A5AEA8] hover:bg-[#F4F1EA] dark:hover:bg-white/5'
              }`}
            >
              قيد الإلحاح ({toArabicIndic(duas.filter((d) => !d.answered).length)})
            </button>
            <button
              type="button"
              onClick={() => setDuaFilter('answered')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                duaFilter === 'answered'
                  ? 'bg-[#9A7B3E] text-white'
                  : 'text-[#5E625D] dark:text-[#A5AEA8] hover:bg-[#F4F1EA] dark:hover:bg-white/5'
              }`}
            >
              استُجيب بفضل الله ({toArabicIndic(answeredCount)})
            </button>
          </div>

          {visibleDuas.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
              {duaFilter === 'answered'
                ? 'سيظهر هنا أرشيف الدعوات التي منّ الله عليك بإجابتها بإذن الله.'
                : 'لا توجد أدعية مضافة بعد — ابدأ بكتابة أول دعاء تلحّ به على الله.'}
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pl-1">
              {visibleDuas.map((d) => (
                <div
                  key={d.id}
                  className={`rounded-xl border p-3.5 space-y-2 ${
                    d.answered
                      ? 'bg-[#FBF6EA] dark:bg-[#191610] border-[#C9B382]/45'
                      : 'bg-[#F8F6F1]/70 dark:bg-[#0D1412] border-[#181A18]/8 dark:border-white/8'
                  }`}
                >
                  <p className="text-sm text-[#181A18] dark:text-[#F2EFE9] leading-relaxed">
                    {d.text}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B6E68] dark:text-[#9CA5A0]">
                    <span>
                      {d.category} · {d.answered ? `استُجيب ${d.answeredDate ?? ''}` : d.createdAt}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => toggleAnswered(d.id)}
                        className="inline-flex items-center gap-1 font-medium text-[#14533C] dark:text-[#66C7A3] hover:underline"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{d.answered ? 'إعادة للقائمة' : 'استُجيب الحمد لله'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDuas((prev) => prev.filter((x) => x.id !== d.id))}
                        className="text-red-600/75 hover:text-red-700"
                        aria-label="حذف الدعاء"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Daily Quiet Muhasabah & Gratitude Journal */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2">
              <BookHeart className="w-4 h-4 text-[#14533C] dark:text-[#66C7A3]" />
              <span>محاسبة وامتنان اليوم</span>
            </h2>
            <p className="mt-1 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
              تُحفظ تلقائياً كلما كتبت — تاريخ اليوم: {today}
            </p>
          </div>

          <label className="block text-xs font-medium text-[#4F534E] dark:text-[#B9BFBA]">
            ٣ نعم أشكر الله عليها اليوم
            <textarea
              rows={2}
              value={currentRef.gratitude}
              onChange={(e) => updateRef('gratitude', e.target.value)}
              placeholder="الحمد لله على نعمة الصحة والعائلة..."
              className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm font-normal leading-relaxed"
            />
          </label>

          <label className="block text-xs font-medium text-[#4F534E] dark:text-[#B9BFBA]">
            آية أو خاطرة تدبّر لمست قلبي اليوم
            <textarea
              rows={2}
              value={currentRef.tadabbur}
              onChange={(e) => updateRef('tadabbur', e.target.value)}
              placeholder="اكتب معنى آية أو حديث توقفت عنده اليوم..."
              className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm font-normal leading-relaxed"
            />
          </label>

          <label className="block text-xs font-medium text-[#4F534E] dark:text-[#B9BFBA]">
            نية صالحة أو عمل خفيّ أنوي به غداً
            <textarea
              rows={2}
              value={currentRef.tomorrowIntention}
              onChange={(e) => updateRef('tomorrowIntention', e.target.value)}
              placeholder="الابتسامة في وجه أهلي، صلاة الفجر جماعة، صدقة..."
              className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm font-normal leading-relaxed"
            />
          </label>

          {recentReflections.length > 0 && (
            <div className="pt-3 border-t border-[#181A18]/8 dark:border-white/8 space-y-2.5">
              <p className="text-xs font-semibold text-[#5E625D] dark:text-[#A5AEA8]">تأملات الأيام السابقة</p>
              {recentReflections.map((r) => (
                <div
                  key={r.date}
                  className="rounded-xl bg-[#F8F6F1]/70 dark:bg-[#0D1412] border border-[#181A18]/6 dark:border-white/6 p-3 text-xs space-y-1"
                >
                  <p className="font-semibold text-[#14533C] dark:text-[#66C7A3]">{r.date}</p>
                  {r.gratitude && <p className="text-[#3F433E] dark:text-[#D1D6D0]">نِعم: {r.gratitude}</p>}
                  {r.tadabbur && <p className="text-[#3F433E] dark:text-[#D1D6D0]">تدبّر: {r.tadabbur}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
