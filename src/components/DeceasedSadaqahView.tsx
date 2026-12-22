import { useEffect, useRef, useState } from 'react';
import { Heart, Upload, Download, Share2, Copy, Check, Trash2 } from 'lucide-react';

interface DeceasedEntry {
  id: string;
  name: string;
  relation: string;
  duaText: string;
  quranNote: string;
  photoDataUrl?: string;
  createdAt: string;
}

const DECEASED_DUAS = [
  'اللهم اغفر له وارحمه، وعافه واعف عنه، وأكرم نزله، ووسّع مدخله، واغسله بالماء والثلج والبرد، ونقّه من الخطايا كما يُنقّى الثوب الأبيض من الدنس.',
  'اللهم اجعل قبره روضةً من رياض الجنة، وأنر له فيه، وآنس وحشته، واجمعنا به في الفردوس الأعلى من الجنة بغير حساب.',
  'اللهم اجعل هذا القرآن العظيم وهذا الدعاء صدقةً جاريةً تصل إلى روحه الطاهرة، وارفع بها درجته، واجزِه عنا خير الجزاء.',
  'اللهم ارحم أمواتنا وأموات المسلمين جميعاً، واغفر لهم وتجاوز عن سيئاتهم، وضاعف حسناتهم يا أرحم الراحمين.',
];

const LS_KEY = 'yaqeen_deceased_sadaqah_v1';

export function DeceasedSadaqahView() {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('');
  const [duaText, setDuaText] = useState(DECEASED_DUAS[0]);
  const [quranNote, setQuranNote] = useState('قراءة سورة الفاتحة والإخلاص وإهداء أجر الدعاء والصدقة الجارية');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [saved, setSaved] = useState<DeceasedEntry[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(LS_KEY) || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(saved.slice(0, 20)));
    } catch {
      // ignore storage quota
    }
  }, [saved]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('يرجى اختيار ملف صورة صالح فقط (JPG أو PNG).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setPhotoError('حجم الصورة كبير — يرجى اختيار صورة أصغر من ٢ ميجابايت.');
      return;
    }
    setPhotoError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const buildShareText = (entry: { name: string; relation: string; duaText: string; quranNote: string }) =>
    `صدقة جارية ودعاء للمرحوم/ة بإذن الله: ${entry.name}${entry.relation ? ` (${entry.relation})` : ''}\n\n${entry.duaText}\n\n${entry.quranNote}\n\nشاركوا الدعاء لعلها تكون ساعة إجابة — موقع يقين`;

  const handleSave = () => {
    if (!name.trim()) return;
    const entry: DeceasedEntry = {
      id: `dec-${Date.now()}`,
      name: name.trim(),
      relation: relation.trim(),
      duaText: duaText.trim() || DECEASED_DUAS[0],
      quranNote: quranNote.trim(),
      photoDataUrl,
      createdAt: new Date().toLocaleDateString('ar-EG'),
    };
    setSaved((prev) => [entry, ...prev]);
  };

  const handleDownloadCard = async (entry: {
    name: string;
    relation: string;
    duaText: string;
    quranNote: string;
    photoDataUrl?: string;
  }) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
    grad.addColorStop(0, '#091F18');
    grad.addColorStop(1, '#14533C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1080);

    ctx.strokeStyle = 'rgba(226, 194, 122, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, 984, 984);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#E2C27A';
    ctx.font = '600 32px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('صدقة جارية ودعاء للمتوفي', 540, 140);

    let yCursor = 230;
    if (entry.photoDataUrl) {
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          ctx.save();
          ctx.beginPath();
          ctx.arc(540, 290, 105, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(img, 435, 185, 210, 210);
          ctx.restore();
          ctx.strokeStyle = '#E2C27A';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(540, 290, 108, 0, Math.PI * 2);
          ctx.stroke();
          resolve();
        };
        img.onerror = () => resolve();
        img.src = entry.photoDataUrl!;
      });
      yCursor = 465;
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 54px "Amiri", serif';
    ctx.fillText(entry.name || 'إلى روح فقيدنا الغالي', 540, yCursor);

    if (entry.relation) {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.font = '400 28px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(entry.relation, 540, yCursor + 52);
    }

    // Wrap dua text
    ctx.fillStyle = '#F7F1E1';
    ctx.font = '400 36px "Amiri", serif';
    const words = entry.duaText.split(' ');
    const lines: string[] = [];
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 860) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    let ly = yCursor + 145;
    for (const ln of lines.slice(0, 6)) {
      ctx.fillText(ln, 540, ly);
      ly += 58;
    }

    ctx.fillStyle = '#E2C27A';
    ctx.font = '500 26px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(entry.quranNote, 540, 910);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '400 22px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('يقين — لا تنسوهم من صالح دعائكم', 540, 975);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `sadaqah-${Date.now()}.png`;
    a.click();
  };

  const handleShare = async (entry: { name: string; relation: string; duaText: string; quranNote: string }) => {
    const text = buildShareText(entry);
    if (navigator.share) {
      await navigator.share({ title: `صدقة جارية: ${entry.name}`, text }).catch(() => undefined);
    } else {
      navigator.clipboard?.writeText(text).catch(() => undefined);
      setCopiedId('live');
      setTimeout(() => setCopiedId(null), 1600);
    }
  };

  const previewData = {
    name: name.trim() || 'اسم المتوفي رحمه الله',
    relation: relation.trim(),
    duaText,
    quranNote,
    photoDataUrl,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-[#181A18]/10 dark:border-white/10">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-[#D4B46E] text-[#111A16] mb-2">
          NEW جديد
        </span>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
          <Heart className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3]" />
          <span>الدعاء للمتوفي والصدقة الجارية</span>
        </h1>
        <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
          صمّم بطاقة دعاء وصدقة جارية مع أدعية أو ورد قرآن وصورة اختيارية للمتوفي جاهزة للتحميل والمشاركة.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 space-y-4">
          <label className="block text-xs font-medium text-[#575A55] dark:text-[#B4B9B3]">
            اسم المتوفي رحمه الله
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: الحاج / الأستاذ فلان بن فلان"
              className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm"
            />
          </label>

          <label className="block text-xs font-medium text-[#575A55] dark:text-[#B4B9B3]">
            صلة القرابة أو عبارة ترحّم (اختياري)
            <input
              type="text"
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
              placeholder="مثال: أبي الغالي رحمه الله وأسكنه فسيح جناته"
              className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm"
            />
          </label>

          <div className="space-y-2">
            <span className="text-xs font-medium text-[#575A55] dark:text-[#B4B9B3]">اختر دعاءً جاهزاً أو عدّله:</span>
            <div className="flex flex-wrap gap-1.5">
              {DECEASED_DUAS.map((d, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setDuaText(d)}
                  className={`text-xs px-2.5 py-1.5 rounded-lg border transition-colors ${
                    duaText === d
                      ? 'bg-[#14533C] text-white border-[#14533C]'
                      : 'border-[#181A18]/12 dark:border-white/12 text-[#575A55] dark:text-[#B4B9B3]'
                  }`}
                >
                  دعاء {i + 1}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={duaText}
              onChange={(e) => setDuaText(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm leading-relaxed"
            />
          </div>

          <label className="block text-xs font-medium text-[#575A55] dark:text-[#B4B9B3]">
            إهداء القرآن أو نية الصدقة الجارية
            <input
              type="text"
              value={quranNote}
              onChange={(e) => setQuranNote(e.target.value)}
              className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm"
            />
          </label>

          <div className="space-y-2">
            <input ref={fileRef} type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            <div className="flex items-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#14533C]/40 text-[#14533C] dark:text-[#66C7A3] text-xs font-medium hover:bg-[#14533C]/10"
              >
                <Upload className="w-4 h-4" />
                <span>{photoDataUrl ? 'تغيير صورة المتوفي' : 'إضافة صورة للمتوفي (اختياري)'}</span>
              </button>
              {photoDataUrl && (
                <button
                  type="button"
                  onClick={() => setPhotoDataUrl(undefined)}
                  className="text-xs text-rose-600 dark:text-rose-400 hover:underline"
                >
                  إزالة الصورة
                </button>
              )}
            </div>
            {photoError && <p className="text-xs text-rose-600 dark:text-rose-400">{photoError}</p>}
            <p className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0]">
              تُحفظ الصورة محلياً على جهازك فقط لإنشاء البطاقة ولا تُرفع إلى أي خادم خارجي.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              disabled={!name.trim()}
              onClick={handleSave}
              className="px-5 py-2.5 rounded-xl bg-[#14533C] text-white text-xs sm:text-sm font-medium hover:bg-[#0f422f] disabled:opacity-45"
            >
              حفظ في قائمتي
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadCard(previewData)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#D4B46E] text-[#111A16] text-xs sm:text-sm font-semibold"
            >
              <Download className="w-4 h-4" />
              <span>تحميل البطاقة (صورة)</span>
            </button>
          </div>
        </section>

        {/* Live Tribute Preview */}
        <section className="lg:col-span-6 space-y-4">
          <div className="rounded-3xl bg-gradient-to-bl from-[#0A231B] to-[#14533C] text-white p-7 sm:p-9 border border-[#E2C27A]/45 text-center space-y-4 shadow-lg">
            <p className="text-xs font-semibold text-[#E2C27A] tracking-wide">
              صدقة جارية ودعاء للمتوفي
            </p>
            {photoDataUrl && (
              <img
                src={photoDataUrl}
                alt={previewData.name}
                className="w-24 h-24 rounded-full object-cover mx-auto border-2 border-[#E2C27A]"
              />
            )}
            <h2 className="font-editorial text-3xl font-bold">{previewData.name}</h2>
            {previewData.relation && (
              <p className="text-xs text-white/80">{previewData.relation}</p>
            )}
            <div className="pt-3 border-t border-white/15">
              <p className="font-editorial text-lg sm:text-xl leading-9 text-[#F7F1E1]">
                « {previewData.duaText} »
              </p>
            </div>
            <p className="text-xs text-[#E2C27A]">{previewData.quranNote}</p>

            <div className="pt-3 flex items-center justify-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => void handleShare(previewData)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#14533C] text-xs font-semibold"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>مشاركة الدعاء</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(buildShareText(previewData)).catch(() => undefined);
                  setCopiedId('live');
                  setTimeout(() => setCopiedId(null), 1600);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 text-white text-xs font-medium"
              >
                {copiedId === 'live' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === 'live' ? 'تم النسخ' : 'نسخ النص للمشاركة'}</span>
              </button>
            </div>
          </div>

          {saved.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                البطاقات المحفوظة ({saved.length})
              </h3>
              <div className="space-y-2.5">
                {saved.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {item.photoDataUrl && (
                        <img src={item.photoDataUrl} alt={item.name} className="w-10 h-10 rounded-full object-cover shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate text-[#181A18] dark:text-[#F2EFE9]">{item.name}</p>
                        <p className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0]">{item.createdAt}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleDownloadCard(item)}
                        className="p-2 rounded-lg hover:bg-[#14533C]/10 text-[#14533C] dark:text-[#66C7A3]"
                        title="تحميل"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleShare(item)}
                        className="p-2 rounded-lg hover:bg-[#14533C]/10 text-[#9A7B3E] dark:text-[#E2C27A]"
                        title="مشاركة"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSaved((prev) => prev.filter((x) => x.id !== item.id))}
                        className="p-2 rounded-lg hover:bg-rose-500/10 text-rose-600 dark:text-rose-400"
                        title="حذف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
