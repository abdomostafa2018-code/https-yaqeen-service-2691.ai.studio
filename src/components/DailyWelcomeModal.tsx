import { useMemo, useState } from 'react';
import { X, BookOpen, Download, Check, Loader2 } from 'lucide-react';
import { getDateKey } from '../utils/hijriCalendar';
import { getSaveCardTheme, YAQEEN_LOGO_URL } from '../utils/brandTheme';

interface DailyWelcomeEntry {
  verse: string;
  verseSource: string;
  dua: string;
  duaSource: string;
  tip: string;
}

const DAILY_WELCOME_ENTRIES: DailyWelcomeEntry[] = [
  {
    verse: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    verseSource: 'سورة الرعد · الآية ٢٨',
    dua: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْماً نَافِعاً، وَرِزْقاً طَيِّباً، وَعَمَلاً مُتَقَبَّلاً.',
    duaSource: 'رواه ابن ماجه وصححه الألباني',
    tip: 'ابدأ يومك بركعتين خفيفتين وذكر الله، ففي ذكره طمأنينة القلب وسعة الصدر.',
  },
  {
    verse: 'فَإِنَّ مَعَ الْعُسْرِ يُسْراً ۝ إِنَّ مَعَ الْعُسْرِ يُسْراً',
    verseSource: 'سورة الشرح · الآيتان ٥-٦',
    dua: 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلاً، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلاً.',
    duaSource: 'رواه ابن حبان وصححه الألباني',
    tip: 'كل ضيق يحمل في طياته يُسرين، فتوكّل على الله وأحسن الظن به.',
  },
  {
    verse: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    verseSource: 'سورة الطلاق · الآية ٣',
    dua: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ.',
    duaSource: 'رواه النسائي في الكبرى وحسنه الألباني',
    tip: 'فوّض أمرك إلى الله بصدق مع الأخذ بالأسباب، يكفِك ما أهمّك.',
  },
  {
    verse: 'وَقُل رَّبِّ زِدْنِي عِلْماً',
    verseSource: 'سورة طه · الآية ١١٤',
    dua: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ.',
    duaSource: 'سورة البقرة · الآية ٢٠١',
    tip: 'آية واحدة تتدبرها اليوم خيرٌ لك من مرورٍ سريع بلا حضور قلب.',
  },
  {
    verse: 'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
    verseSource: 'سورة البقرة · الآية ١٥٣',
    dua: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْجُبْنِ وَالْبُخْلِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ.',
    duaSource: 'رواه البخاري',
    tip: 'الاستغفار والصلاة على النبي ﷺ يفتحان أبواب الفرج والسكينة.',
  },
  {
    verse: 'وَبَشِّرِ الصَّابِرِينَ',
    verseSource: 'سورة البقرة · الآية ١٥٥',
    dua: 'رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي',
    duaSource: 'سورة طه · الآيتان ٢٥-٢٦',
    tip: 'اجعل لك اليوم صدقةً خفيّة ولو بكلمة طيبة أو ابتسامة صادقـة.',
  },
  {
    verse: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    verseSource: 'سورة البقرة · الآية ١٥٢',
    dua: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ.',
    duaSource: 'رواه أبو داود وصححه الألباني',
    tip: 'عدّد ثلاث نعم أنعم الله بها عليك اليوم واشكره عليها بقلبك ولسانك.',
  },
  {
    verse: 'إِنَّ رَحْمَتَ اللَّهِ قَرِيبٌ مِّنَ الْمُحْسِنِينَ',
    verseSource: 'سورة الأعراف · الآية ٥٦',
    dua: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي.',
    duaSource: 'رواه الترمذي وصححه',
    tip: 'الإحسان إلى الوالدين وأهل البيت من أعظم أسباب البركة في يومك.',
  },
  {
    verse: 'وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ',
    verseSource: 'سورة الضحى · الآية ٥',
    dua: 'اللَّهُمَّ ارْضَ عَنِّي وَأَرْضِنِي بِمَا قَسَمْتَ لِي، وَبَارِكْ لِي فِيهِ.',
    duaSource: 'دعاء مأثور جامع للرضا',
    tip: 'ما أخّره الله عنك فبحكمته، وسيأتيك عطاؤه حين يكون أنفع لقلبك.',
  },
  {
    verse: 'لَا يُكَلِّفُ اللَّهُ نَفْساً إِلَّا وُسْعَهَا',
    verseSource: 'سورة البقرة · الآية ٢٨٦',
    dua: 'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ.',
    duaSource: 'سورة آل عمران · الآية ٨',
    tip: 'ارفق بنفسك ولا تحمّلها فوق طاقتها؛ فالقليل الدائم أحبّ إلى الله.',
  },
];

export const DAILY_WELCOME_LS_KEY = 'yaqeen_daily_welcome_seen_date';

function daySeedIndex(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 1);
  const diffDays = Math.floor((date.getTime() - start.getTime()) / (24 * 3600 * 1000));
  return Math.abs(date.getFullYear() * 367 + diffDays) % DAILY_WELCOME_ENTRIES.length;
}

interface DailyWelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  now: Date;
  onOpenMushaf: () => void;
}

function wrapRtlLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function DailyWelcomeModal({ isOpen, onClose, now, onOpenMushaf }: DailyWelcomeModalProps) {
  const [savedImg, setSavedImg] = useState(false);
  const [savingImg, setSavingImg] = useState(false);

  const entry = useMemo(() => {
    return DAILY_WELCOME_ENTRIES[daySeedIndex(now)];
  }, [getDateKey(now)]);

  if (!isOpen) return null;

  const handleSaveImage = async () => {
    setSavingImg(true);
    try {
      const W = 1080;
      const H = 1350;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const theme = getSaveCardTheme();
      // Unified new-logo layered backdrop (adapts automatically to day/night mode)
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, theme.bgStart);
      grad.addColorStop(0.55, theme.bgMid);
      grad.addColorStop(1, theme.bgEnd);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Double frame borders
      ctx.strokeStyle = theme.borderOuter;
      ctx.lineWidth = 4;
      ctx.strokeRect(42, 42, W - 84, H - 84);
      ctx.strokeStyle = theme.borderInner;
      ctx.lineWidth = 2;
      ctx.strokeRect(58, 58, W - 116, H - 116);

      // Load Yaqeen logo
      const logoImg = await new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = YAQEEN_LOGO_URL;
      });

      if (logoImg) {
        const size = 130;
        const x = (W - size) / 2;
        const y = 96;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, y, size, size, 28);
        ctx.clip();
        ctx.fillStyle = theme.logoBg;
        ctx.fillRect(x, y, size, size);
        ctx.drawImage(logoImg, x, y, size, size);
        ctx.restore();
        ctx.strokeStyle = theme.logoRing;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(x, y, size, size, 28);
        ctx.stroke();
      }

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';

      // Brand header
      ctx.fillStyle = theme.titleColor;
      ctx.font = 'bold 42px "IBM Plex Sans Arabic", "Tajawal", sans-serif';
      ctx.fillText('آية ودعاء اليوم · يقين / Yaqeen', W / 2, 290);

      // Divider
      ctx.fillStyle = theme.dividerColor;
      ctx.fillRect(W / 2 - 90, 318, 180, 3);

      // Verse card box
      ctx.fillStyle = theme.panelBg;
      ctx.beginPath();
      ctx.roundRect(88, 360, W - 176, 360, 28);
      ctx.fill();
      ctx.strokeStyle = theme.panelBorder;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = theme.accentText;
      ctx.font = '600 26px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('آية اليوم', W / 2, 420);

      ctx.fillStyle = theme.textColor;
      ctx.font = '54px "Amiri Quran", "Amiri", serif';
      const verseLines = wrapRtlLines(ctx, `﴿ ${entry.verse} ﴾`, W - 240);
      let vy = verseLines.length <= 2 ? 520 : 490;
      for (const vl of verseLines.slice(0, 3)) {
        ctx.fillText(vl, W / 2, vy);
        vy += 76;
      }

      ctx.fillStyle = theme.textMuted;
      ctx.font = '500 24px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(entry.verseSource, W / 2, 682);

      // Dua card box
      ctx.fillStyle = theme.panelAltBg;
      ctx.beginPath();
      ctx.roundRect(88, 760, W - 176, 420, 28);
      ctx.fill();
      ctx.strokeStyle = theme.panelAltBorder;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = theme.titleColor;
      ctx.font = '600 26px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('دعاء اليوم', W / 2, 822);

      ctx.fillStyle = theme.textColor;
      ctx.font = '38px "IBM Plex Sans Arabic", "Amiri", sans-serif';
      const duaLines = wrapRtlLines(ctx, `« ${entry.dua} »`, W - 250);
      let dy = 900;
      for (const dl of duaLines.slice(0, 4)) {
        ctx.fillText(dl, W / 2, dy);
        dy += 62;
      }

      ctx.fillStyle = theme.accentText;
      ctx.font = '500 22px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(entry.duaSource, W / 2, 1138);

      // Footer
      ctx.fillStyle = theme.textMuted;
      ctx.font = '500 24px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('يقين / Yaqeen · رفيقك اليومي في الصلاة والعادات الصالحة', W / 2, 1255);

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `yaqeen-daily-${getDateKey(now)}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setSavedImg(true);
      setTimeout(() => setSavedImg(false), 2200);
    } finally {
      setSavingImg(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="آية ودعاء اليوم"
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-[#F8F6F1] dark:bg-[#101815] border border-[#C9B382]/45 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Elegant Emerald Header */}
        <div
          className="relative px-6 py-5 text-white flex items-center justify-between gap-3"
          style={{
            backgroundColor: '#14533C',
            backgroundImage: 'linear-gradient(135deg, #0E3B2B 0%, #14533C 60%, #1B694D 100%)',
          }}
        >
          <div className="flex items-center gap-2.5">
            <img
              src="/pwa-192x192.png?v=2"
              alt="شعار يقين / Yaqeen"
              className="w-10 h-10 rounded-xl object-cover ring-1 ring-[#E2C27A]/60 shadow-sm shrink-0"
            />
            <div>
              <h2 className="text-base sm:text-lg font-semibold leading-tight">آية ودعاء اليوم</h2>
              <p className="text-[11px] text-white/80">رسالة روحية جديدة تتجدد كل يوم في يقين / Yaqeen</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          <div className="rounded-2xl bg-white dark:bg-[#16211D] border border-[#C9B382]/35 p-5 text-center space-y-2">
            <p className="text-[11px] font-semibold text-[#9A7B3E] dark:text-[#E2C27A]">آية اليوم</p>
            <p className="font-quran text-2xl sm:text-[28px] leading-loose text-[#14533C] dark:text-[#84D4B5]">
              ﴿ {entry.verse} ﴾
            </p>
            <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">{entry.verseSource}</p>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#16211D] border border-[#181A18]/8 dark:border-white/8 p-5 space-y-2">
            <p className="text-[11px] font-semibold text-[#14533C] dark:text-[#66C7A3]">دعاء اليوم</p>
            <p className="text-sm sm:text-base leading-relaxed text-[#181A18] dark:text-[#F2EFE9]">
              «{entry.dua}»
            </p>
            <p className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0]">{entry.duaSource}</p>
          </div>

          <p className="text-xs text-[#5E625D] dark:text-[#A5AEA8] leading-relaxed text-center px-2">
            {entry.tip}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => void handleSaveImage()}
              disabled={savingImg}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#D4B46E] text-[#0D211B] text-xs font-bold hover:bg-[#e5c989] disabled:opacity-60"
            >
              {savingImg ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : savedImg ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{savedImg ? 'تم حفظ الصورة' : 'حفظ كصورة بشعار يقين'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenMushaf();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#14533C]/35 text-[#14533C] dark:text-[#66C7A3] text-xs font-medium hover:bg-[#14533C]/10"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>فتح المصحف</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-[#14533C] text-white text-xs font-semibold hover:bg-[#0f422f]"
              >
                آمين، ابدأ يومي
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
