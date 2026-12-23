import { useState } from 'react';
import { Trophy, Flame, Check, Download, BookOpen, ShieldCheck, AlertTriangle } from 'lucide-react';
import { toArabicIndic } from '../data/quranData';
import { KhatmahPlannerPanel, loadKhatmahState, type KhatmahState } from './KhatmahPlannerPanel';
import { saveCardAsImage } from '../utils/saveCardImage';

const TOTAL_PAGES = 604;

interface BadgeItem {
  id: string;
  title: string;
  desc: string;
  unlocked: boolean;
}

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

interface KhatmahChallengePanelProps {
  onJumpToMushaf: () => void;
}

export function KhatmahChallengePanel({ onJumpToMushaf }: KhatmahChallengePanelProps) {
  const [snapshot, setSnapshot] = useState<KhatmahState>(() => loadKhatmahState());
  const [copied, setCopied] = useState(false);

  const todayKey = getTodayKey();
  const completedPages = Math.min(TOTAL_PAGES, Math.max(0, snapshot.currentPage - 1));
  const pct = Math.round((completedPages / TOTAL_PAGES) * 100);
  const doneToday = snapshot.lastCompletedDate === todayKey;

  const badges: BadgeItem[] = [
    {
      id: 'b-start',
      title: 'البداية المباركة',
      desc: 'قراءة أول ٥ صفحات من التحدي',
      unlocked: completedPages >= 5,
    },
    {
      id: 'b-3days',
      title: 'ثبات ٣ أيام',
      desc: 'المواظبة ٣ أيام متتالية',
      unlocked: snapshot.streakDays >= 3,
    },
    {
      id: 'b-week',
      title: 'همّة أسبوع',
      desc: 'الاستمرار ٧ أيام متتالية',
      unlocked: snapshot.streakDays >= 7,
    },
    {
      id: 'b-quarter',
      title: 'ربع القرآن',
      desc: 'إتمام ١٥١ صفحة',
      unlocked: completedPages >= 151,
    },
    {
      id: 'b-half',
      title: 'نصف القرآن',
      desc: 'إتمام ٣٠٢ صفحة',
      unlocked: completedPages >= 302,
    },
    {
      id: 'b-complete',
      title: 'إتمام الختمة',
      desc: 'إكمال ٦٠٤ صفحات بفضل الله',
      unlocked: completedPages >= TOTAL_PAGES,
    },
  ];

  const handleShare = () => {
    const fresh = loadKhatmahState();
    setSnapshot(fresh);
    const pages = Math.min(TOTAL_PAGES, Math.max(0, fresh.currentPage - 1));
    const sharePct = Math.round((pages / TOTAL_PAGES) * 100);
    const text = `تحدي الختمة في يقين\nأنجزت ${toArabicIndic(pages)} من ${toArabicIndic(TOTAL_PAGES)} صفحة (${toArabicIndic(sharePct)}٪)\nسلسلة الالتزام: ${toArabicIndic(fresh.streakDays)} يوم\n\nنسأل الله الثبات والقبول`;
    void saveCardAsImage({
      title: 'تحدي الختمة القرآنية',
      text,
      source: 'يقين · متابعة الختمة اليومية',
      filename: 'yaqeen-khatmah-progress',
    }).then((ok) => {
      if (ok) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#181A18]/10 dark:border-white/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-[#9A7B3E] dark:text-[#E2C27A]" />
            <span>تحدي الختمة القرآنية</span>
          </h1>
          <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            تابع إنجازك اليومي، افتح شارات المواظبة، وشارك تقدّمك مع عائلتك لتشجيع بعضكم على الخير.
          </p>
        </div>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f] self-start sm:self-auto shrink-0"
        >
          {copied ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
          <span>{copied ? 'تم حفظ الصورة!' : 'حفظ تقدمي كصورة'}</span>
        </button>
      </div>

      {/* Missed-wird gentle status alert inside challenge */}
      {!doneToday && completedPages < TOTAL_PAGES && (
        <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#19160E] border border-[#C9B382]/50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#9A7B3E] dark:text-[#E2C27A] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#181A18] dark:text-[#F5EFE0]">
                لم تُسجّل ورد اليوم بعد
              </p>
              <p className="text-xs text-[#6B5A32] dark:text-[#CFC6B2] mt-0.5">
                دقائق هادئة تكفي لإنجاز وردك والحفاظ على سلسلة الالتزام ({toArabicIndic(snapshot.streakDays)} يوم).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onJumpToMushaf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9A7B3E] text-white text-xs font-medium hover:bg-[#846832] self-start sm:self-center shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>ابدأ الورد الآن</span>
          </button>
        </div>
      )}

      {/* Milestones & Badges */}
      <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base sm:text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#9A7B3E] dark:text-[#E2C27A]" />
            <span>شارات تحدي الختمة ({toArabicIndic(badges.filter((b) => b.unlocked).length)} / {toArabicIndic(badges.length)})</span>
          </h2>
          <span className="text-xs font-medium text-[#14533C] dark:text-[#66C7A3] tabular-nums">
            إنجازك: {toArabicIndic(pct)}٪
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={`rounded-xl border p-4 flex items-start gap-3 transition-colors ${
                badge.unlocked
                  ? 'bg-[#14533C]/8 dark:bg-[#1E5C46]/30 border-[#14533C]/35'
                  : 'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/8 dark:border-white/8 opacity-70'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  badge.unlocked
                    ? 'bg-[#14533C] text-white'
                    : 'bg-[#E5E2D9] dark:bg-white/10 text-[#8E928C]'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  {badge.title}
                </h3>
                <p className="text-xs text-[#5E625D] dark:text-[#A5AEA8] mt-0.5">{badge.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Embedded Full Khatmah Planner */}
      <div
        onClick={() => {
          window.setTimeout(() => setSnapshot(loadKhatmahState()), 100);
        }}
      >
        <KhatmahPlannerPanel onJumpToPage={() => onJumpToMushaf()} />
      </div>
    </div>
  );
}
