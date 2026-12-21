import { useMemo, useState } from 'react';
import { Scale, AlertCircle } from 'lucide-react';
import { toArabicIndic } from '../data/quranData';

interface ShareRow {
  heir: string;
  count: number;
  basis: string;
  weight: number; // fraction of estate after normalization
  note?: string;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function formatFraction(val: number): string {
  const denomCandidates = [2, 3, 4, 6, 8, 12, 24, 36, 48, 72];
  for (const d of denomCandidates) {
    const n = val * d;
    if (Math.abs(n - Math.round(n)) < 0.002) {
      const rn = Math.round(n);
      const g = gcd(rn, d);
      return `${toArabicIndic(rn / g)} / ${toArabicIndic(d / g)}`;
    }
  }
  return `${(val * 100).toFixed(1)}٪`;
}

export function InheritanceCalculatorPanel({ currency }: { currency: string }) {
  const [estateInput, setEstateInput] = useState('120000');
  const [deceasedGender, setDeceasedGender] = useState<'male' | 'female'>('male');
  const [hasSpouse, setHasSpouse] = useState(true);
  const [wivesCount, setWivesCount] = useState(1);
  const [hasFather, setHasFather] = useState(true);
  const [hasMother, setHasMother] = useState(true);
  const [sons, setSons] = useState(1);
  const [daughters, setDaughters] = useState(2);
  const [fullBrothers, setFullBrothers] = useState(0);
  const [fullSisters, setFullSisters] = useState(0);

  const estate = Math.max(0, Number(estateInput) || 0);

  const result = useMemo(() => {
    const hasChildren = sons > 0 || daughters > 0;
    const totalSiblings = fullBrothers + fullSisters;
    const fixed: ShareRow[] = [];

    // 1. Spouse fixed share (Fard)
    if (hasSpouse) {
      if (deceasedGender === 'female') {
        const share = hasChildren ? 1 / 4 : 1 / 2;
        fixed.push({
          heir: 'الزوج',
          count: 1,
          basis: hasChildren ? 'الربع (لوجود فرع وارث)' : 'النصف (لعدم وجود فرع وارث)',
          weight: share,
        });
      } else {
        const share = hasChildren ? 1 / 8 : 1 / 4;
        fixed.push({
          heir: wivesCount > 1 ? `الزوجات (${toArabicIndic(wivesCount)})` : 'الزوجة',
          count: Math.max(1, wivesCount),
          basis: hasChildren ? 'الثمن (لوجود فرع وارث)' : 'الربع (لعدم وجود فرع وارث)',
          weight: share,
        });
      }
    }

    // 2. Mother fixed share
    if (hasMother) {
      const reducedBySiblings = totalSiblings >= 2;
      const motherGetsSixth = hasChildren || reducedBySiblings;
      // Umariyyah case: spouse + mother + father, no children, <2 siblings
      const isUmariyyah =
        !hasChildren && !reducedBySiblings && hasSpouse && hasFather;
      if (isUmariyyah) {
        const spouseShare = deceasedGender === 'female' ? 1 / 2 : 1 / 4;
        const rem = 1 - spouseShare;
        fixed.push({
          heir: 'الأم',
          count: 1,
          basis: 'ثلث الباقي بعد الزوج/الزوجة (المسألة العمرية)',
          weight: rem / 3,
        });
      } else {
        fixed.push({
          heir: 'الأم',
          count: 1,
          basis: motherGetsSixth
            ? 'السدس (لوجود فرع وارث أو عدد من الإخوة)'
            : 'الثلث (لعدم وجود فرع وارث أو جمع من الإخوة)',
          weight: motherGetsSixth ? 1 / 6 : 1 / 3,
        });
      }
    }

    // 3. Father fixed share (if children exist)
    if (hasFather && hasChildren) {
      fixed.push({
        heir: 'الأب',
        count: 1,
        basis: sons > 0 ? 'السدس فرضاً (لوجود الابن)' : 'السدس فرضاً + الباقي تعصيباً إن وُجد',
        weight: 1 / 6,
      });
    }

    // 4. Daughters fixed share (only if no sons)
    if (sons === 0 && daughters > 0) {
      fixed.push({
        heir:
          daughters === 1
            ? 'البنت'
            : daughters === 2
            ? 'البنتان'
            : `البنات (${toArabicIndic(daughters)})`,
        count: daughters,
        basis: daughters === 1 ? 'النصف فرضاً' : 'الثلثان فرضاً بالتساوي',
        weight: daughters === 1 ? 1 / 2 : 2 / 3,
      });
    }

    // 5. Full sisters fixed share (only when no father, no sons, no daughters, no full brothers)
    if (!hasFather && !hasChildren && fullBrothers === 0 && fullSisters > 0) {
      fixed.push({
        heir:
          fullSisters === 1
            ? 'الأخت الشقيقة'
            : `الأخوات الشقيقات (${toArabicIndic(fullSisters)})`,
        count: fullSisters,
        basis: fullSisters === 1 ? 'النصف فرضاً' : 'الثلثان فرضاً بالتساوي',
        weight: fullSisters === 1 ? 1 / 2 : 2 / 3,
      });
    }

    const fixedSum = fixed.reduce((s, r) => s + r.weight, 0);
    let remainder = 1 - fixedSum;
    const rows: ShareRow[] = fixed.map((r) => ({ ...r }));
    let caseType: 'عادلة' | 'عول' | 'رد' = 'عادلة';

    // Handle Remainder (Asabah)
    if (remainder > 0.0005) {
      if (sons > 0) {
        const parts = sons * 2 + daughters;
        rows.push({
          heir: sons === 1 ? 'الابن' : `الأبناء الذكور (${toArabicIndic(sons)})`,
          count: sons,
          basis: daughters > 0 ? 'تعصيباً بالغير (للذكر مثل حظ الأنثيين)' : 'الباقي تعصيباً بالتساوي',
          weight: (remainder * (sons * 2)) / parts,
        });
        if (daughters > 0) {
          rows.push({
            heir: daughters === 1 ? 'البنت' : `البنات (${toArabicIndic(daughters)})`,
            count: daughters,
            basis: 'تعصيباً بالغير مع الإخوة الذكور',
            weight: (remainder * daughters) / parts,
          });
        }
        remainder = 0;
      } else if (hasFather) {
        const existingFather = rows.find((r) => r.heir === 'الأب');
        if (existingFather) {
          existingFather.weight += remainder;
          existingFather.note = 'شمل السدس والباقي تعصيباً';
        } else {
          rows.push({
            heir: 'الأب',
            count: 1,
            basis: 'الباقي تعصيباً (لعدم وجود ابن)',
            weight: remainder,
          });
        }
        remainder = 0;
      } else if (fullBrothers > 0) {
        const parts = fullBrothers * 2 + fullSisters;
        rows.push({
          heir: fullBrothers === 1 ? 'الأخ الشقيق' : `الإخوة الأشقاء (${toArabicIndic(fullBrothers)})`,
          count: fullBrothers,
          basis: fullSisters > 0 ? 'تعصيباً (للذكر مثل حظ الأنثيين)' : 'الباقي تعصيباً بالتساوي',
          weight: (remainder * (fullBrothers * 2)) / parts,
        });
        if (fullSisters > 0) {
          rows.push({
            heir: fullSisters === 1 ? 'الأخت الشقيقة' : `الأخوات الشقيقات (${toArabicIndic(fullSisters)})`,
            count: fullSisters,
            basis: 'تعصيباً بالغير مع الأخ الشقيق',
            weight: (remainder * fullSisters) / parts,
          });
        }
        remainder = 0;
      } else {
        // Radd (return remainder to non-spouse fixed heirs)
        const nonSpouse = rows.filter((r) => r.heir !== 'الزوج' && !r.heir.startsWith('الزوجة') && !r.heir.startsWith('الزوجات'));
        const nsSum = nonSpouse.reduce((s, r) => s + r.weight, 0);
        if (nsSum > 0) {
          caseType = 'رد';
          nonSpouse.forEach((r) => {
            r.weight += (remainder * r.weight) / nsSum;
            r.note = 'شمل الردّ بالتناسب';
          });
          remainder = 0;
        }
      }
    } else if (fixedSum > 1.0005) {
      // Awl (proportional reduction)
      caseType = 'عول';
      rows.forEach((r) => {
        r.weight = r.weight / fixedSum;
        r.note = 'عول (خفض تناسبي لزيادة الفروض)';
      });
    }

    return { rows, caseType, leftover: remainder };
  }, [deceasedGender, hasSpouse, wivesCount, hasFather, hasMother, sons, daughters, fullBrothers, fullSisters]);

  return (
    <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#181A18]/8 dark:border-white/8">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#14533C]/10 text-[#14533C] dark:text-[#66C7A3] flex items-center justify-center shrink-0">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
              حاسبة المواريث الشرعية (المبسّطة)
            </h2>
            <p className="mt-0.5 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
              تقدير تقريبي للأنصبة الشرعية الأساسية (الفروض، التعصيب، العول، الرد، والمسألة العمرية).
            </p>
          </div>
        </div>
        <span className="text-xs font-medium px-3 py-1 rounded-full bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 text-[#8C6C2F] dark:text-[#E2C27A] self-start">
          نوع المسألة: {result.caseType}
        </span>
      </div>

      {/* Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <label className="text-xs text-[#5E625D] dark:text-[#A5AEA8] space-y-1.5">
          <span>صافي التركة بعد الديون والوصية ({currency})</span>
          <input
            type="number"
            min={0}
            value={estateInput}
            onChange={(e) => setEstateInput(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums"
          />
        </label>

        <div className="text-xs text-[#5E625D] dark:text-[#A5AEA8] space-y-1.5">
          <span>المتوفى</span>
          <div className="grid grid-cols-2 gap-2">
            {(['male', 'female'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setDeceasedGender(g)}
                className={`py-2.5 rounded-xl border text-xs font-medium transition-colors ${
                  deceasedGender === g
                    ? 'bg-[#14533C] text-white border-[#14533C]'
                    : 'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/12 dark:border-white/12'
                }`}
              >
                {g === 'male' ? 'رجل (ذَكر)' : 'امرأة (أنثى)'}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-[#5E625D] dark:text-[#A5AEA8] space-y-1.5">
          <span>الوالدان و{deceasedGender === 'male' ? 'الزوجة' : 'الزوج'}</span>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/10 dark:border-white/10 cursor-pointer">
              <input type="checkbox" checked={hasSpouse} onChange={(e) => setHasSpouse(e.target.checked)} className="accent-[#14533C]" />
              <span>{deceasedGender === 'male' ? 'زوجة' : 'زوج'}</span>
            </label>
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/10 dark:border-white/10 cursor-pointer">
              <input type="checkbox" checked={hasFather} onChange={(e) => setHasFather(e.target.checked)} className="accent-[#14533C]" />
              <span>الأب</span>
            </label>
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/10 dark:border-white/10 cursor-pointer">
              <input type="checkbox" checked={hasMother} onChange={(e) => setHasMother(e.target.checked)} className="accent-[#14533C]" />
              <span>الأم</span>
            </label>
          </div>
        </div>

        {hasSpouse && deceasedGender === 'male' && (
          <label className="text-xs text-[#5E625D] dark:text-[#A5AEA8] space-y-1.5">
            <span>عدد الزوجات (١ – ٤)</span>
            <input
              type="number"
              min={1}
              max={4}
              value={wivesCount}
              onChange={(e) => setWivesCount(Math.max(1, Math.min(4, Number(e.target.value) || 1)))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums"
            />
          </label>
        )}

        <label className="text-xs text-[#5E625D] dark:text-[#A5AEA8] space-y-1.5">
          <span>عدد الأبناء الذكور</span>
          <input
            type="number"
            min={0}
            value={sons}
            onChange={(e) => setSons(Math.max(0, Number(e.target.value) || 0))}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums"
          />
        </label>

        <label className="text-xs text-[#5E625D] dark:text-[#A5AEA8] space-y-1.5">
          <span>عدد البنات</span>
          <input
            type="number"
            min={0}
            value={daughters}
            onChange={(e) => setDaughters(Math.max(0, Number(e.target.value) || 0))}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums"
          />
        </label>

        <label className="text-xs text-[#5E625D] dark:text-[#A5AEA8] space-y-1.5">
          <span>عدد الإخوة الأشقاء (يُرَثون عند عدم الأب والابن)</span>
          <input
            type="number"
            min={0}
            value={fullBrothers}
            onChange={(e) => setFullBrothers(Math.max(0, Number(e.target.value) || 0))}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums"
          />
        </label>

        <label className="text-xs text-[#5E625D] dark:text-[#A5AEA8] space-y-1.5">
          <span>عدد الأخوات الشقيقات</span>
          <input
            type="number"
            min={0}
            value={fullSisters}
            onChange={(e) => setFullSisters(Math.max(0, Number(e.target.value) || 0))}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums"
          />
        </label>
      </div>

      {/* Results Table */}
      <div className="rounded-xl border border-[#181A18]/10 dark:border-white/10 overflow-x-auto">
        <table className="w-full text-right text-xs sm:text-sm">
          <thead className="bg-[#F8F6F1] dark:bg-[#0D1412] text-[#5E625D] dark:text-[#A5AEA8]">
            <tr>
              <th className="px-4 py-3 font-medium">الوارث</th>
              <th className="px-4 py-3 font-medium">النصيب / السبب</th>
              <th className="px-4 py-3 font-medium text-center">النسبة</th>
              <th className="px-4 py-3 font-medium text-left">المبلغ المستحق</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#181A18]/8 dark:divide-white/8">
            {result.rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-[#6B6E68]">
                  اختر وارثاً واحداً على الأقل لعرض توزيع التركة.
                </td>
              </tr>
            ) : (
              result.rows.map((row) => {
                const amount = estate * row.weight;
                const perPerson = row.count > 1 ? amount / row.count : null;
                return (
                  <tr key={row.heir} className="hover:bg-[#F8F6F1]/50 dark:hover:bg-white/3">
                    <td className="px-4 py-3 font-semibold text-[#181A18] dark:text-[#F2EFE9] whitespace-nowrap">
                      {row.heir}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5E625D] dark:text-[#A5AEA8]">
                      <span>{row.basis}</span>
                      {row.note && (
                        <span className="block text-[11px] text-[#9A7B3E] dark:text-[#E2C27A] mt-0.5">
                          ({row.note})
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums whitespace-nowrap">
                      <span className="font-semibold text-[#14533C] dark:text-[#66C7A3]">
                        {formatFraction(row.weight)}
                      </span>
                      <span className="block text-[11px] text-[#6B6E68]">
                        {(row.weight * 100).toFixed(1)}٪
                      </span>
                    </td>
                    <td className="px-4 py-3 text-left tabular-nums whitespace-nowrap">
                      <span className="font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                        {amount.toLocaleString('ar-EG', { maximumFractionDigits: 2 })} {currency}
                      </span>
                      {perPerson !== null && (
                        <span className="block text-[11px] text-[#6B6E68]">
                          لكل فرد: {perPerson.toLocaleString('ar-EG', { maximumFractionDigits: 2 })} {currency}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/40 p-3.5 flex items-start gap-2.5 text-xs text-[#5A5343] dark:text-[#CFC6B2] leading-relaxed">
        <AlertCircle className="w-4 h-4 text-[#9A7B3E] shrink-0 mt-0.5" />
        <p>
          <strong>تنبيه فقهي مهم:</strong> هذه الحاسبة مخصّصة للاستئناس السريع في المسائل الشائعة فقط (الزوجين والأبوين والأبناء والإخوة الأشقاء). عند وجود أجداد، أو إخوة لأم/لأب، أو أولاد ابن، أو وصية واجبة، يرجى مراجعة دار الإفتاء أو عالم مختص بالمواريث لتنفيذ القسمة الرسمية.
        </p>
      </div>
    </section>
  );
}
