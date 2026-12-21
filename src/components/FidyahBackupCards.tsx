import { useRef, useState } from 'react';
import { Download, Upload, Check, AlertCircle } from 'lucide-react';
import { toArabicIndic } from '../data/quranData';

export function FidyahKaffarahSection({ currency }: { currency: string }) {
  const [missedFastDays, setMissedFastDays] = useState('1');
  const [mealCost, setMealCost] = useState('');
  const [oathCount, setOathCount] = useState('1');

  const meal = Math.max(0, Number(mealCost) || 0);
  const fidyahTotal = Math.max(0, Number(missedFastDays) || 0) * meal;
  const kaffarahTotal = Math.max(0, Number(oathCount) || 0) * 10 * meal;

  return (
    <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
          حاسبة فدية الصيام وكفارة اليمين
        </h2>
        <p className="mt-1 text-xs text-[#5E625D] dark:text-[#A5AEA8]">
          أدخل قيمة إطعام مسكين واحد في بلدك (وجبة متوسطة من أوسط ما تطعمون أهليكم) لتحصل على القيمة فوراً.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <label className="block text-[#4F534E] dark:text-[#B9BFBA]">
          تكلفة إطعام مسكين واحد ({currency})
          <input
            type="number"
            min={0}
            value={mealCost}
            onChange={(e) => setMealCost(e.target.value)}
            placeholder="مثال: 60"
            className="mt-1.5 w-full px-3 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums"
          />
        </label>
        <label className="block text-[#4F534E] dark:text-[#B9BFBA]">
          أيام الفدية (لمن عجز عن الصيام دائماً)
          <input
            type="number"
            min={0}
            value={missedFastDays}
            onChange={(e) => setMissedFastDays(e.target.value)}
            className="mt-1.5 w-full px-3 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums"
          />
        </label>
        <label className="block text-[#4F534E] dark:text-[#B9BFBA]">
          عدد الأيمان المُنحلّة (كفارة اليمين)
          <input
            type="number"
            min={0}
            value={oathCount}
            onChange={(e) => setOathCount(e.target.value)}
            className="mt-1.5 w-full px-3 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/40 p-4 space-y-1">
          <p className="text-xs font-medium text-[#9A7B3E] dark:text-[#E2C27A]">فدية الصيام (إطعام مسكين عن كل يوم)</p>
          <p className="text-2xl font-semibold text-[#181A18] dark:text-[#F5EFE0] tabular-nums">
            {fidyahTotal.toLocaleString('ar-EG', { maximumFractionDigits: 2 })} {currency}
          </p>
          <p className="text-[11px] text-[#6B6E68] dark:text-[#BDB49F]">
            تجب على الكبير أو المريض مرضاً لا يُرجى برؤه؛ أما المسافر والمريض مؤقتاً فعليهما القضاء فقط.
          </p>
        </div>

        <div className="rounded-xl bg-[#14533C]/6 dark:bg-[#162720] border border-[#14533C]/20 p-4 space-y-1">
          <p className="text-xs font-medium text-[#14533C] dark:text-[#66C7A3]">كفارة اليمين (إطعام ١٠ مساكين لكل يمين)</p>
          <p className="text-2xl font-semibold text-[#14533C] dark:text-[#66C7A3] tabular-nums">
            {kaffarahTotal.toLocaleString('ar-EG', { maximumFractionDigits: 2 })} {currency}
          </p>
          <p className="text-[11px] text-[#5E625D] dark:text-[#A5AEA8]">
            {toArabicIndic(Math.max(0, Number(oathCount) || 0) * 10)} مسكيناً — ومن لم يجد فصيام ثلاثة أيام.
          </p>
        </div>
      </div>
    </section>
  );
}

export function DataBackupCard() {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const handleExport = () => {
    try {
      const payload: Record<string, string> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('yaqeen_')) {
          const val = localStorage.getItem(key);
          if (val !== null) payload[key] = val;
        }
      }
      const blob = new Blob(
        [JSON.stringify({ app: 'yaqeen', exportedAt: new Date().toISOString(), data: payload }, null, 2)],
        { type: 'application/json' }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `yaqeen-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setStatus({ type: 'ok', msg: 'تم تحميل النسخة الاحتياطية بنجاح على جهازك.' });
    } catch {
      setStatus({ type: 'err', msg: 'تعذّر تصدير النسخة الاحتياطية.' });
    }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const data = parsed?.data;
        if (!data || typeof data !== 'object') throw new Error('bad');
        let restored = 0;
        Object.entries(data).forEach(([k, v]) => {
          if (k.startsWith('yaqeen_') && typeof v === 'string') {
            localStorage.setItem(k, v);
            restored++;
          }
        });
        if (restored === 0) throw new Error('empty');
        setStatus({
          type: 'ok',
          msg: `تمت استعادة ${toArabicIndic(restored)} عنصراً بنجاح — حدّث الصفحة لتظهر جميع البيانات.`,
        });
      } catch {
        setStatus({ type: 'err', msg: 'ملف النسخة الاحتياطية غير صالح.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
          نسخ احتياطي واستعادة بياناتك
        </h3>
        <p className="text-xs text-[#5E625D] dark:text-[#A5AEA8]">
          احفظ سجل صلواتك، خطة الختمة، أدعيتك، عاداتك، الصدقات، ومواعيد الأدوية في ملف واحد على جهازك.
        </p>
        {status && (
          <p
            className={`inline-flex items-center gap-1.5 text-xs font-medium pt-1 ${
              status.type === 'ok' ? 'text-[#14533C] dark:text-[#66C7A3]' : 'text-red-600 dark:text-red-400'
            }`}
          >
            {status.type === 'ok' ? <Check className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
            <span>{status.msg}</span>
          </p>
        )}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <input ref={fileRef} type="file" accept=".json,application/json" onChange={handleImport} className="hidden" />
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f] transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>حفظ نسخة</span>
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#181A18]/15 dark:border-white/15 text-xs font-medium hover:bg-[#F4F1EA] dark:hover:bg-white/5 transition-colors whitespace-nowrap"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>استعادة</span>
        </button>
      </div>
    </section>
  );
}
