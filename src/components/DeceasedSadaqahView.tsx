import { useEffect, useRef, useState } from 'react';
import {
  Heart,
  Upload,
  Download,
  Share2,
  Trash2,
  RotateCcw,
  Check,
  BookOpen,
  Sparkles,
  Hand,
  Copy,
  Link2,
} from 'lucide-react';
import { getSaveCardTheme, YAQEEN_LOGO_URL } from '../utils/brandTheme';
const yaqeenLogoUrl = YAQEEN_LOGO_URL;
import { toArabicIndic } from '../data/quranData';
import { saveCardAsImage } from '../utils/saveCardImage';

type DeceasedTab = 'all' | 'card' | 'tasbih' | 'adhkar' | 'quran' | 'duas';

interface SadaqahLinkPayload {
  n: string;
  r?: string;
  d?: string;
  q?: string;
  t?: number;
}

function encodeSadaqahPayload(payload: SadaqahLinkPayload): string {
  try {
    const json = JSON.stringify({
      n: payload.n.slice(0, 100),
      r: (payload.r || '').slice(0, 140),
      d: (payload.d || '').slice(0, 500),
      q: (payload.q || '').slice(0, 220),
      t: typeof payload.t === 'number' && payload.t > 0 ? Math.min(9999999, Math.floor(payload.t)) : 0,
    });
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 1) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

function decodeSadaqahPayload(token: string): SadaqahLinkPayload | null {
  try {
    const clean = token.trim().replace(/-/g, '+').replace(/_/g, '/');
    if (!clean || clean.length > 4000) return null;
    const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as Partial<SadaqahLinkPayload>;
    if (!parsed || typeof parsed !== 'object') return null;
    const n = typeof parsed.n === 'string' ? parsed.n.trim().slice(0, 100) : '';
    const r = typeof parsed.r === 'string' ? parsed.r.trim().slice(0, 140) : '';
    const d = typeof parsed.d === 'string' ? parsed.d.trim().slice(0, 500) : '';
    const q = typeof parsed.q === 'string' ? parsed.q.trim().slice(0, 220) : '';
    const t = typeof parsed.t === 'number' && Number.isFinite(parsed.t) && parsed.t >= 0 ? Math.floor(parsed.t) : 0;
    if (!n && !d && !q) return null;
    return { n, r, d, q, t };
  } catch {
    return null;
  }
}

const INLINE_SADAQAH_VERSES = [
  {
    id: 'fatiha',
    title: 'سورة الفاتحة',
    text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمَٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',
  },
  {
    id: 'ikhlas',
    title: 'سورة الإخلاص (٣ مرات تعدل ختمة)',
    text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',
  },
  {
    id: 'kursi',
    title: 'آية الكرسي',
    text: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
  },
];

interface DeceasedEntry {
  id: string;
  name: string;
  relation: string;
  duaText: string;
  quranNote: string;
  photoDataUrl?: string;
  createdAt: string;
}

interface DeceasedDuaItem {
  id: string;
  category: 'للمتوفي' | 'للمتوفية' | 'للطفل' | 'للوالدين' | 'عامة';
  title: string;
  text: string;
}

const ALL_DECEASED_DUAS: DeceasedDuaItem[] = [
  {
    id: 'm1',
    category: 'للمتوفي',
    title: 'دعاء النبي ﷺ للميت (الأصح)',
    text: 'اللهم اغفر له وارحمه، وعافه واعف عنه، وأكرم نزله، ووسّع مدخله، واغسله بالماء والثلج والبرد، ونقّه من الخطايا كما يُنقّى الثوب الأبيض من الدنس، وأبدله داراً خيراً من داره، وأهلاً خيراً من أهله، وأدخله الجنة، وأعذه من عذاب القبر وعذاب النار.',
  },
  {
    id: 'm2',
    category: 'للمتوفي',
    title: 'جعل القبر روضة من الجنة',
    text: 'اللهم اجعل قبره روضةً من رياض الجنة، ولا تجعله حفرةً من حفر النار، وافتح له باباً تهبّ منه نسائم الجنة لا يُسدّ أبداً، وآنس وحشته، وأنر ظلمته، واغفر ذنبه يا أرحم الراحمين.',
  },
  {
    id: 'm3',
    category: 'للمتوفي',
    title: 'دعاء الثبات عند السؤال',
    text: 'اللهم ثبّته بالقول الثابت، ولقّنه حجّته، ويمّن كتابه، ويسّر حسابه، وثقّل بالحسنات ميزانه، واجعله ممن يُبشَّر بروحٍ وريحانٍ وربٍّ غير غضبان.',
  },
  {
    id: 'm4',
    category: 'للمتوفي',
    title: 'إهداء الصدقة والقرآن',
    text: 'اللهم اجعل هذا القرآن العظيم وهذا الدعاء وهذا الذكر صدقةً جاريةً تصل إلى روحه الطاهرة، وارفع بها درجته، ونوّر بها قبره، واجمعنا به في الفردوس الأعلى من الجنة بغير حساب.',
  },
  {
    id: 'f1',
    category: 'للمتوفية',
    title: 'دعاء شامل للمتوفية',
    text: 'اللهم اغفر لها وارحمها، وعافها واعف عنها، وأكرم نزلها، ووسّع مدخلها، واغسلها بالماء والثلج والبرد، ونقّها من الخطايا كما يُنقّى الثوب الأبيض من الدنس، وأبدلها داراً خيراً من دارها، وأدخلها الجنة برحمتك.',
  },
  {
    id: 'f2',
    category: 'للمتوفية',
    title: 'رحمة ونور للمتوفية',
    text: 'اللهم اجعل قبرها روضةً من رياض الجنة، واملأه بالرضا والنور والفسحة والسرور، اللهم آنس وحدتها، وارحم غربتها، واجمعنا بها في جنات النعيم.',
  },
  {
    id: 'c1',
    category: 'للطفل',
    title: 'دعاء للطفل المتوفي (الفرط)',
    text: 'اللهم اجعله فرطاً وذخراً لوالديه، وشفيعاً مجاباً، اللهم ثقّل به موازينهما، وأعظم به أجورهما، وألحقه بصالح المؤمنين، واجعله في كفالة إبراهيم عليه السلام، وقهِ برحمتك عذاب الجحيم.',
  },
  {
    id: 'p1',
    category: 'للوالدين',
    title: 'دعاء للوالدين المتوفيين',
    text: 'ربّ ارحمهما كما ربياني صغيراً. اللهم اغفر لوالديَّ وارحمهما، واجزِهما عني خير ما جزيت والداً عن ولده، اللهم أكرم نزلهما، واجعلهما في عليين مع النبيين والصديقين والشهداء والصالحين.',
  },
  {
    id: 'p2',
    category: 'للوالدين',
    title: 'الصدقة الجارية عن الأب أو الأم',
    text: 'اللهم إنها صدقةٌ جارية عن والديَّ، فتقبّلها منهما وتجاوز عنهما، واجمعني بهما في مستقر رحمتك حيث لا فراق ولا حزن.',
  },
  {
    id: 'g1',
    category: 'عامة',
    title: 'دعاء لجميع أموات المسلمين',
    text: 'اللهم اغفر لحينا وميتنا، وشاهدنا وغائبنا، وصغيرنا وكبيرنا، وذكرنا وأنثانا. اللهم من أحييته منا فأحيه على الإسلام، ومن توفيته منا فتوفه على الإيمان.',
  },
  {
    id: 'g2',
    category: 'عامة',
    title: 'دعاء لمن ليس له من يدعو له',
    text: 'اللهم ارحم أمواتاً انقطعت بهم السبل وليس لهم من يدعو لهم، اللهم نوّر قبورهم، واغفر زلاتهم، وتجاوز عن سيئاتهم، واجعلهم في جناتك منعمين يا كريم.',
  },
];

const DECEASED_TASBIH_PHRASES = [
  { id: 'istighfar', label: 'أستغفر الله العظيم وأتوب إليه', target: 100 },
  { id: 'tahlil', label: 'لا إله إلا الله وحده لا شريك له', target: 100 },
  { id: 'tasbih', label: 'سبحان الله وبحمده، سبحان الله العظيم', target: 100 },
  { id: 'salawat', label: 'اللهم صلّ وسلّم على نبينا محمد', target: 100 },
  { id: 'rahman', label: 'اللهم اغفر لهم وارحمهم برحمتك', target: 33 },
];

const DECEASED_ADHKAR = [
  { id: 'd1', text: 'سبحان الله', count: 33 },
  { id: 'd2', text: 'الحمد لله', count: 33 },
  { id: 'd3', text: 'الله أكبر', count: 34 },
  { id: 'd4', text: 'لا حول ولا قوة إلا بالله', count: 33 },
  { id: 'd5', text: 'رب اغفر لي ولوالديّ وللمؤمنين والمؤمنات', count: 33 },
  { id: 'd6', text: 'اللهم أجرهم من النار وأدخلهم الجنة بغير حساب', count: 7 },
];

const SHORT_SURAHS_DEDICATION = [
  { id: 'fatiha', name: 'سورة الفاتحة', count: '١ مرة أو ٣ مرات' },
  { id: 'ikhlas', name: 'سورة الإخلاص', count: '٣ مرات (تعدل ختمة)' },
  { id: 'falaq', name: 'سورة الفلق', count: '١ مرة' },
  { id: 'nas', name: 'سورة الناس', count: '١ مرة' },
  { id: 'ayatul-kursi', name: 'آية الكرسي', count: '١ مرة' },
  { id: 'yasin', name: 'سورة يس', count: 'تيسير وإهداء الثواب' },
  { id: 'mulk', name: 'سورة الملك', count: 'المنجية من عذاب القبر' },
  { id: 'baqarah-end', name: 'خواتيم سورة البقرة', count: 'آخر آيتين من البقرة' },
];

const LS_KEY = 'yaqeen_deceased_sadaqah_v1';
const TASBIH_LS_KEY = 'yaqeen_deceased_tasbih_v1';
const ADHKAR_LS_KEY = 'yaqeen_deceased_adhkar_v1';
const QURAN_LS_KEY = 'yaqeen_deceased_quran_v1';

export function DeceasedSadaqahView() {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<DeceasedTab>('all');
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('');
  const [duaText, setDuaText] = useState(ALL_DECEASED_DUAS[0].text);
  const [quranNote, setQuranNote] = useState('قراءة سورة الفاتحة والإخلاص وإهداء أجر الدعاء والصدقة الجارية');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [sharedBannerName, setSharedBannerName] = useState<string | null>(null);
  const [sharedTasbihBaseline, setSharedTasbihBaseline] = useState(0);
  const [duaCat, setDuaCat] = useState<'الكل' | DeceasedDuaItem['category']>('الكل');

  // Auto-load shared Sadaqah Jariyah payload from URL (?sadaqah=...)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const token = params.get('sadaqah');
      if (!token) return;
      const decoded = decodeSadaqahPayload(token);
      if (!decoded) return;
      if (decoded.n) {
        setName(decoded.n);
        setSharedBannerName(decoded.n);
      }
      if (decoded.r) setRelation(decoded.r);
      if (decoded.d) setDuaText(decoded.d);
      if (decoded.q) setQuranNote(decoded.q);
      if (decoded.t && decoded.t > 0) setSharedTasbihBaseline(decoded.t);
      setTab('all');
    } catch {
      // ignore malformed URL
    }
  }, []);

  const [saved, setSaved] = useState<DeceasedEntry[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(LS_KEY) || '[]');
    } catch {
      return [];
    }
  });

  // Tasbih per deceased state
  const [activePhraseId, setActivePhraseId] = useState(DECEASED_TASBIH_PHRASES[0].id);
  const [tasbihCounts, setTasbihCounts] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem(TASBIH_LS_KEY) || '{}');
    } catch {
      return {};
    }
  });

  // Adhkar progress
  const [adhkarCounts, setAdhkarCounts] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem(ADHKAR_LS_KEY) || '{}');
    } catch {
      return {};
    }
  });

  // Quran dedication checklist (surahs + 30 Juz)
  const [doneSurahs, setDoneSurahs] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(QURAN_LS_KEY) || '{}');
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(saved.slice(0, 20)));
    } catch {
      // ignore storage quota
    }
  }, [saved]);

  useEffect(() => {
    try {
      localStorage.setItem(TASBIH_LS_KEY, JSON.stringify(tasbihCounts));
    } catch {
      // ignore
    }
  }, [tasbihCounts]);

  useEffect(() => {
    try {
      localStorage.setItem(ADHKAR_LS_KEY, JSON.stringify(adhkarCounts));
    } catch {
      // ignore
    }
  }, [adhkarCounts]);

  useEffect(() => {
    try {
      localStorage.setItem(QURAN_LS_KEY, JSON.stringify(doneSurahs));
    } catch {
      // ignore
    }
  }, [doneSurahs]);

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

  const handleSave = () => {
    if (!name.trim()) return;
    const entry: DeceasedEntry = {
      id: `dec-${Date.now()}`,
      name: name.trim(),
      relation: relation.trim(),
      duaText: duaText.trim() || ALL_DECEASED_DUAS[0].text,
      quranNote: quranNote.trim(),
      photoDataUrl,
      createdAt: new Date().toLocaleDateString('ar-EG'),
    };
    setSaved((prev) => [entry, ...prev]);
  };

  const buildShareUrl = (entry: {
    name: string;
    relation: string;
    duaText: string;
    quranNote: string;
    tasbihCount?: number;
  }) => {
    const token = encodeSadaqahPayload({
      n: entry.name.trim() || 'أموات المسلمين',
      r: entry.relation.trim(),
      d: entry.duaText.trim() || ALL_DECEASED_DUAS[0].text,
      q: entry.quranNote.trim(),
      t: entry.tasbihCount ?? (totalTasbih + sharedTasbihBaseline),
    });
    const base = `${window.location.origin}${window.location.pathname}`;
    return token ? `${base}?sadaqah=${token}` : base;
  };

  const handleCopyShareLink = async (entry: {
    name: string;
    relation: string;
    duaText: string;
    quranNote: string;
    tasbihCount?: number;
  }) => {
    const shareUrl = buildShareUrl(entry);
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2600);
    }
  };

  const wrapLines = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
    const words = text.split(/\s+/).filter(Boolean);
    const out: string[] = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth) {
        if (current) out.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) out.push(current);
    return out;
  };

  const handleDownloadCard = async (entry: {
    name: string;
    relation: string;
    duaText: string;
    quranNote: string;
    photoDataUrl?: string;
    tasbihCount?: number;
  }) => {
    const combinedTasbih = entry.tasbihCount ?? (totalTasbih + sharedTasbihBaseline);
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1520;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const theme = getSaveCardTheme();
    const grad = ctx.createLinearGradient(0, 0, 1080, 1520);
    grad.addColorStop(0, theme.bgStart);
    grad.addColorStop(0.5, theme.bgMid);
    grad.addColorStop(1, theme.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1520);

    ctx.strokeStyle = theme.borderOuter;
    ctx.lineWidth = 4;
    ctx.strokeRect(44, 44, 992, 1432);
    ctx.strokeStyle = theme.borderInner;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(60, 60, 960, 1400);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.accentText;
    ctx.font = '700 32px "IBM Plex Sans Arabic", "Cairo", sans-serif';
    ctx.fillText('صدقة جارية شاملة · دعاء • مسبحة • قرآن', 540, 126);

    let yCursor = 215;
    if (entry.photoDataUrl) {
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          ctx.save();
          ctx.beginPath();
          ctx.arc(540, 265, 92, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(img, 448, 173, 184, 184);
          ctx.restore();
          ctx.strokeStyle = theme.logoRing;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(540, 265, 95, 0, Math.PI * 2);
          ctx.stroke();
          resolve();
        };
        img.onerror = () => resolve();
        img.src = entry.photoDataUrl!;
      });
      yCursor = 425;
    }

    ctx.fillStyle = theme.titleColor;
    ctx.font = '700 52px "Amiri", serif';
    ctx.fillText(entry.name || 'إلى روح فقيدنا الغالي', 540, yCursor);

    if (entry.relation) {
      ctx.fillStyle = theme.textMuted;
      ctx.font = '400 26px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(entry.relation, 540, yCursor + 48);
    }

    // Section 1: Dua box
    const duaBoxY = yCursor + 88;
    ctx.fillStyle = theme.panelBg;
    ctx.strokeStyle = theme.panelBorder;
    ctx.lineWidth = 2;
    ctx.fillRect(92, duaBoxY, 896, 330);
    ctx.strokeRect(92, duaBoxY, 896, 330);

    ctx.fillStyle = theme.accentText;
    ctx.font = '700 24px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('١ · الدعاء للمتوفي', 540, duaBoxY + 46);

    ctx.fillStyle = theme.textColor;
    ctx.font = '400 30px "Amiri", serif';
    const duaLines = wrapLines(ctx, entry.duaText, 820);
    let ly = duaBoxY + 102;
    for (const ln of duaLines.slice(0, 5)) {
      ctx.fillText(ln, 540, ly);
      ly += 44;
    }

    // Section 2: Quran & Khatmah box
    const quranBoxY = duaBoxY + 358;
    ctx.fillStyle = theme.panelBg;
    ctx.strokeStyle = theme.panelBorder;
    ctx.fillRect(92, quranBoxY, 896, 215);
    ctx.strokeRect(92, quranBoxY, 896, 215);

    ctx.fillStyle = theme.accentText;
    ctx.font = '700 24px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('٢ · الآيات القرآنية وختمة القرآن', 540, quranBoxY + 44);

    ctx.fillStyle = theme.textColor;
    ctx.font = '600 28px "Amiri", serif';
    ctx.fillText('﴿ بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ • قُلْ هُوَ اللَّهُ أَحَدٌ • اللَّهُ الصَّمَدُ ﴾', 540, quranBoxY + 96);

    ctx.fillStyle = theme.textMuted;
    ctx.font = '500 23px "IBM Plex Sans Arabic", sans-serif';
    const qLines = wrapLines(ctx, entry.quranNote || 'قراءة سورة الفاتحة والإخلاص وإهداء أجرها للمتوفي', 820);
    ctx.fillText(qLines[0] || '', 540, quranBoxY + 148);
    if (qLines[1]) ctx.fillText(qLines[1], 540, quranBoxY + 182);

    // Section 3: Tasbih Jariyah box
    const tasbihBoxY = quranBoxY + 243;
    ctx.fillStyle = theme.panelAltBg;
    ctx.strokeStyle = theme.panelAltBorder;
    ctx.fillRect(92, tasbihBoxY, 896, 175);
    ctx.strokeRect(92, tasbihBoxY, 896, 175);

    ctx.fillStyle = theme.accentText;
    ctx.font = '700 24px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('٣ · المسبحة والأذكار الجارية', 540, tasbihBoxY + 44);

    ctx.fillStyle = theme.textColor;
    ctx.font = '700 32px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(
      combinedTasbih > 0
        ? `أُهديت حتى الآن: ${toArabicIndic(combinedTasbih)} تسبيحة وذكر`
        : 'أستغفر الله • سبحان الله • لا إله إلا الله • صلِّ على محمد ﷺ',
      540,
      tasbihBoxY + 102
    );
    ctx.fillStyle = theme.textMuted;
    ctx.font = '400 21px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('افتح رابط الصدقة الجارية للمشاركة في التسبيح والدعاء وقراءة السور', 540, tasbihBoxY + 144);

    // Yaqeen logo at bottom
    await new Promise<void>((resolve) => {
      const logo = new Image();
      logo.crossOrigin = 'anonymous';
      logo.onload = () => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(590, 1385, 32, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.fillStyle = theme.logoBg;
        ctx.fillRect(558, 1353, 64, 64);
        ctx.drawImage(logo, 558, 1353, 64, 64);
        ctx.restore();
        ctx.strokeStyle = theme.logoRing;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(590, 1385, 33, 0, Math.PI * 2);
        ctx.stroke();
        resolve();
      };
      logo.onerror = () => resolve();
      logo.src = yaqeenLogoUrl;
    });

    ctx.textAlign = 'right';
    ctx.fillStyle = theme.titleColor;
    ctx.font = '700 28px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('يقين / Yaqeen', 542, 1380);
    ctx.fillStyle = theme.textMuted;
    ctx.font = '400 20px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('لا تنسوهم من صالح دعائكم', 542, 1410);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `sadaqah-yaqeen-${Date.now()}.png`;
    a.click();
  };

  const handleShare = async (entry: {
    name: string;
    relation: string;
    duaText: string;
    quranNote: string;
    tasbihCount?: number;
  }) => {
    const shareUrl = buildShareUrl(entry);
    const text = `صدقة جارية شاملة على روح: ${entry.name}${entry.relation ? ` (${entry.relation})` : ''}\n\n${entry.duaText}\n\n${entry.quranNote}\n\nافتح الرابط للمشاركة في الدعاء والمسبحة الجارية والآيات القرآنية:\n${shareUrl}`;
    if (navigator.share) {
      await navigator.share({ title: `صدقة جارية: ${entry.name}`, text, url: shareUrl }).catch(() => undefined);
    } else {
      await handleCopyShareLink(entry);
    }
  };

  const handleTasbihTap = () => {
    setTasbihCounts((prev) => ({
      ...prev,
      [activePhraseId]: (prev[activePhraseId] || 0) + 1,
    }));
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(15);
    }
  };

  const totalTasbih = Object.values(tasbihCounts).reduce((a, b) => a + b, 0);
  const grandTotalTasbih = totalTasbih + sharedTasbihBaseline;
  const completedJuzCount = Array.from({ length: 30 }, (_, i) => i + 1).filter(
    (j) => doneSurahs[`juz-${j}`]
  ).length;
  const activePhrase = DECEASED_TASBIH_PHRASES.find((p) => p.id === activePhraseId) || DECEASED_TASBIH_PHRASES[0];
  const currentPhraseCount = tasbihCounts[activePhraseId] || 0;

  const previewData = {
    name: name.trim() || 'اسم المتوفي رحمه الله',
    relation: relation.trim(),
    duaText,
    quranNote,
    photoDataUrl,
    tasbihCount: grandTotalTasbih,
  };

  const filteredDuas =
    duaCat === 'الكل' ? ALL_DECEASED_DUAS : ALL_DECEASED_DUAS.filter((d) => d.category === duaCat);

  const tabs: { id: DeceasedTab; label: string; icon: typeof Heart }[] = [
    { id: 'all', label: 'الصدقة الكاملة (الكل معاً)', icon: Sparkles },
    { id: 'card', label: 'تصميم البطاقة والرابط', icon: Heart },
    { id: 'tasbih', label: 'مسبحة للمتوفي', icon: Hand },
    { id: 'adhkar', label: 'أذكار للمتوفي', icon: Sparkles },
    { id: 'quran', label: 'قرآن وختمة للمتوفي', icon: BookOpen },
    { id: 'duas', label: 'الأدعية الكاملة', icon: Heart },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-[#181A18]/10 dark:border-white/10">
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
          <Heart className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3]" />
          <span>الدعاء للمتوفي والصدقة الجارية</span>
        </h1>
        <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
          بطاقة صدقة جارية قابلة للتحميل بشعار يقين، مع مسبحة وأذكار وختمة قرآن وأدعية كاملة مهداة لأرواح أمواتنا.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#14533C] text-white border-[#14533C]'
                  : 'bg-white dark:bg-[#121A17] border-[#181A18]/10 dark:border-white/10 text-[#4F534E] dark:text-[#C5CBC6] hover:border-[#14533C]/40'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Shared Deceased Name Reminder Strip (on tasbih/adhkar/quran tabs) */}
      {tab !== 'card' && tab !== 'duas' && tab !== 'all' && (
        <div className="rounded-xl bg-[#FBF6EA] dark:bg-[#17150F] border border-[#C9B382]/40 p-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5 justify-between">
          <span className="text-xs font-medium text-[#6B5A32] dark:text-[#E2C27A]">
            إهداء العمل على روح:
          </span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="اكتب اسم المتوفي (اختياري) أو اتركه لجميع أموات المسلمين"
            className="flex-1 max-w-md px-3 py-1.5 rounded-lg bg-white dark:bg-[#0D1412] border border-[#C9B382]/45 text-xs sm:text-sm"
          />
        </div>
      )}

      {tab === 'all' && (
        <div className="space-y-6">
          {sharedBannerName && (
            <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#1A1710] border border-[#D4B46E]/50 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#5B471C] dark:text-[#E2C27A]">
                أنت تشارك الآن في صدقة جارية على روح: <span className="underline">{sharedBannerName}</span>
              </p>
              <span className="text-xs text-[#6B5A32] dark:text-[#D9C79E]">
                ادعُ وسبّح واقرأ السور بالأسفل — كل ما تقوم به يصل بإذن الله
              </span>
            </div>
          )}

          {/* 1. Unified Hero Tribute Card + Link & Image Actions */}
          <section className="rounded-3xl bg-gradient-to-bl from-[#0A231B] to-[#14533C] text-white p-6 sm:p-9 border border-[#E2C27A]/45 shadow-lg space-y-5 text-center">
            <p className="text-xs font-semibold text-[#E2C27A] tracking-wide inline-flex items-center gap-1.5 justify-center">
              <Link2 className="w-3.5 h-3.5" />
              <span>صفحة صدقة جارية شاملة · أدعية + مسبحة + آيات قرآنية</span>
            </p>
            {photoDataUrl && (
              <img
                src={photoDataUrl}
                alt={previewData.name}
                className="w-24 h-24 rounded-full object-cover mx-auto border-2 border-[#E2C27A]"
              />
            )}
            <h2 className="font-editorial text-3xl sm:text-4xl font-bold">{previewData.name}</h2>
            {previewData.relation && <p className="text-xs sm:text-sm text-white/80">{previewData.relation}</p>}
            <p className="font-editorial text-lg sm:text-xl leading-9 text-[#F7F1E1] max-w-3xl mx-auto pt-3 border-t border-white/15">
              « {previewData.duaText} »
            </p>
            <p className="text-xs text-[#E2C27A]">{previewData.quranNote}</p>

            {/* Quick Summary Pills */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-2xl mx-auto pt-2 text-xs">
              <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2.5">
                <p className="text-[#E2C27A] font-bold">١ · الأدعية</p>
                <p className="text-white/85 mt-0.5">{toArabicIndic(ALL_DECEASED_DUAS.length)} دعاء مأثور</p>
              </div>
              <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2.5">
                <p className="text-[#E2C27A] font-bold">٢ · المسبحة الجارية</p>
                <p className="text-white/85 mt-0.5 tabular-nums">{toArabicIndic(grandTotalTasbih)} تسبيحة مهداه</p>
              </div>
              <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2.5">
                <p className="text-[#E2C27A] font-bold">٣ · القرآن والختمة</p>
                <p className="text-white/85 mt-0.5 tabular-nums">{toArabicIndic(completedJuzCount)} / ٣٠ جزء</p>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleCopyShareLink(previewData)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#E2C27A] text-[#111A16] text-xs sm:text-sm font-bold hover:bg-[#f0d89d]"
              >
                {linkCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{linkCopied ? 'تم نسخ رابط الصدقة الجارية!' : 'نسخ رابط الصدقة الجارية'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleDownloadCard(previewData)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#14533C] text-xs sm:text-sm font-semibold"
              >
                <Download className="w-4 h-4" />
                <span>حفظ صورة شاملة للكل</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('card')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 text-white text-xs sm:text-sm font-medium hover:bg-white/25"
              >
                <span>تعديل الاسم والصورة والدعاء</span>
              </button>
            </div>
            <p className="text-[11px] text-white/70">
              عند نسخ الرابط وإرساله، يفتح مباشرة على هذه الصفحة الكاملة التي تضم الأدعية والمسبحة والآيات القرآنية معاً باسم المتوفي.
            </p>
          </section>

          {/* 2. Integrated Live Tasbih */}
          <section className="rounded-3xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2">
                <Hand className="w-5 h-5 text-[#14533C] dark:text-[#66C7A3]" />
                <span>المسبحة الجارية {name.trim() ? `على روح ${name.trim()}` : 'على أرواح أمواتنا'}</span>
              </h3>
              <span className="text-xs font-bold text-[#8A6B29] dark:text-[#E2C27A] tabular-nums">
                الإجمالي: {toArabicIndic(grandTotalTasbih)} تسبيحة
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {DECEASED_TASBIH_PHRASES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePhraseId(p.id)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                    activePhraseId === p.id
                      ? 'bg-[#14533C] text-white border-[#14533C]'
                      : 'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/10 dark:border-white/10 text-[#4F534E] dark:text-[#C5CBC6]'
                  }`}
                >
                  {p.label} ({toArabicIndic(tasbihCounts[p.id] || 0)})
                </button>
              ))}
            </div>
            <div className="flex flex-col items-center gap-3 py-2">
              <button
                type="button"
                onClick={handleTasbihTap}
                className="w-44 h-44 rounded-full bg-gradient-to-br from-[#0E3B2B] to-[#1A6B4D] text-white shadow-xl border-4 border-[#E2C27A]/60 flex flex-col items-center justify-center gap-1.5 active:scale-95 transition-transform select-none"
              >
                <span className="text-4xl font-bold tabular-nums">{toArabicIndic(currentPhraseCount)}</span>
                <span className="text-[11px] text-[#E2C27A] font-medium px-3 text-center line-clamp-2">{activePhrase.label}</span>
              </button>
            </div>
          </section>

          {/* 3. Integrated Inline Quran Verses */}
          <section className="rounded-3xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#14533C] dark:text-[#66C7A3]" />
                <span>الآيات القرآنية لإهداء ثوابها</span>
              </h3>
              <button
                type="button"
                onClick={() => setTab('quran')}
                className="text-xs font-semibold text-[#14533C] dark:text-[#66C7A3] hover:underline"
              >
                فتح ختمة الـ ٣٠ جزءاً كاملة
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3.5">
              {INLINE_SADAQAH_VERSES.map((v) => {
                const checked = !!doneSurahs[v.id];
                return (
                  <article
                    key={v.id}
                    className={`rounded-2xl border p-5 space-y-3 transition-colors ${
                      checked
                        ? 'bg-[#14533C]/10 dark:bg-[#5DC69F]/12 border-[#14533C]/45'
                        : 'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/10 dark:border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-[#14533C] dark:text-[#66C7A3]">{v.title}</h4>
                      <button
                        type="button"
                        onClick={() => setDoneSurahs((prev) => ({ ...prev, [v.id]: !prev[v.id] }))}
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                          checked
                            ? 'bg-[#14533C] text-white border-[#14533C]'
                            : 'border-[#14533C]/35 text-[#14533C] dark:text-[#66C7A3]'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5 text-[#E2C27A]" />}
                        <span>{checked ? 'تمت القراءة والإهداء' : 'علّم بعد القراءة'}</span>
                      </button>
                    </div>
                    <p className="font-quran text-xl leading-[2.2] text-[#181A18] dark:text-[#F2EFE9]">
                      {v.text}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 4. Integrated Duas */}
          <section className="rounded-3xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2">
                <Heart className="w-5 h-5 text-[#14533C] dark:text-[#66C7A3]" />
                <span>أدعية مختارة للمتوفي</span>
              </h3>
              <button
                type="button"
                onClick={() => setTab('duas')}
                className="text-xs font-semibold text-[#14533C] dark:text-[#66C7A3] hover:underline"
              >
                عرض كل الأدعية ({toArabicIndic(ALL_DECEASED_DUAS.length)})
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {ALL_DECEASED_DUAS.slice(0, 4).map((d) => (
                <article
                  key={d.id}
                  className="rounded-2xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/10 dark:border-white/10 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-[#181A18] dark:text-[#F2EFE9]">{d.title}</h4>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#D4B46E]/20 text-[#8A6B29] dark:text-[#E2C27A]">
                      {d.category}
                    </span>
                  </div>
                  <p className="font-editorial text-base leading-8 text-[#14533C] dark:text-[#9BE2C6]">{d.text}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'card' && (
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
                {ALL_DECEASED_DUAS.slice(0, 6).map((d, i) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDuaText(d.text)}
                    className={`text-xs px-2.5 py-1.5 rounded-lg border transition-colors ${
                      duaText === d.text
                        ? 'bg-[#14533C] text-white border-[#14533C]'
                        : 'border-[#181A18]/12 dark:border-white/12 text-[#575A55] dark:text-[#B4B9B3]'
                    }`}
                  >
                    {d.category} {i + 1}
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
                <span>حفظ البطاقة كصورة</span>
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
                  onClick={() => void handleCopyShareLink(previewData)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E2C27A] text-[#111A16] text-xs font-bold hover:bg-[#f0d89d]"
                >
                  {linkCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{linkCopied ? 'تم نسخ الرابط!' : 'نسخ رابط الصدقة الجارية'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleShare(previewData)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#14533C] text-xs font-semibold"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>مشاركة الرابط</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadCard(previewData)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 text-white text-xs font-medium"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>صورة شاملة بشعار يقين</span>
                </button>
              </div>
              <p className="text-[11px] text-white/75 pt-1">
                تضم الصورة والرابط كلاً من: الأدعية + المسبحة الجارية + الآيات القرآنية باسم المتوفي.
              </p>
            </div>

            {saved.length > 0 && (
              <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 space-y-3">
                <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  البطاقات المحفوظة ({toArabicIndic(saved.length)})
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
                          title="حفظ كصورة"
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
      )}

      {tab === 'tasbih' && (
        <section className="rounded-3xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                مسبحة الصدقة الجارية {name.trim() ? `على روح ${name.trim()}` : 'على أرواح أمواتنا'}
              </h2>
              <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-1">
                اضغط على الدائرة للتسبيح، وتُحفظ الأعداد تلقائياً على جهازك.
              </p>
            </div>
            <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-[#D4B46E]/20 text-[#8A6B29] dark:text-[#E2C27A] tabular-nums">
              الإجمالي: {toArabicIndic(totalTasbih)} تسبيحة
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {DECEASED_TASBIH_PHRASES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActivePhraseId(p.id)}
                className={`px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                  activePhraseId === p.id
                    ? 'bg-[#14533C] text-white border-[#14533C]'
                    : 'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/10 dark:border-white/10 text-[#4F534E] dark:text-[#C5CBC6]'
                }`}
              >
                {p.label} ({toArabicIndic(tasbihCounts[p.id] || 0)})
              </button>
            ))}
          </div>

          <div className="flex flex-col items-center gap-4 py-4">
            <button
              type="button"
              onClick={handleTasbihTap}
              className="w-52 h-52 sm:w-60 sm:h-60 rounded-full bg-gradient-to-br from-[#0E3B2B] to-[#1A6B4D] text-white shadow-2xl border-4 border-[#E2C27A]/60 flex flex-col items-center justify-center gap-2 active:scale-95 transition-transform select-none"
            >
              <span className="text-5xl sm:text-6xl font-bold tabular-nums">
                {toArabicIndic(currentPhraseCount)}
              </span>
              <span className="text-xs text-[#E2C27A] font-medium px-4 text-center line-clamp-2">
                {activePhrase.label}
              </span>
              <span className="text-[10px] text-white/65 mt-1">
                الهدف: {toArabicIndic(activePhrase.target)}
              </span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  setTasbihCounts((prev) => ({
                    ...prev,
                    [activePhraseId]: 0,
                  }))
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#181A18]/15 dark:border-white/15 text-xs font-medium hover:bg-[#F3F0EA] dark:hover:bg-white/10"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>تصفير الذكر الحالي</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void saveCardAsImage({
                    title: 'مسبحة صدقة جارية',
                    subtitle: name.trim() ? `على روح ${name.trim()}` : 'على أرواح أموات المسلمين',
                    text: `تم بفضل الله إهداء ${toArabicIndic(totalTasbih)} تسبيحة وذكر واستغفار\n\nاللهم تقبّلها واجعلها نوراً في قبورهم`,
                    filename: 'tasbih-sadaqah',
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D4B46E] text-[#111A16] text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>حفظ بطاقة الإهداء</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {tab === 'adhkar' && (
        <section className="rounded-3xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
              أذكار مهداة {name.trim() ? `على روح ${name.trim()}` : 'للمتوفي وأموات المسلمين'}
            </h2>
            <button
              type="button"
              onClick={() => setAdhkarCounts({})}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#181A18]/15 dark:border-white/15 text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة التعيين</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {DECEASED_ADHKAR.map((item) => {
              const cur = adhkarCounts[item.id] || 0;
              const done = cur >= item.count;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setAdhkarCounts((prev) => ({
                      ...prev,
                      [item.id]: Math.min(item.count, (prev[item.id] || 0) + 1),
                    }));
                    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(12);
                  }}
                  className={`text-right rounded-2xl border p-4 space-y-3 transition-all active:scale-[0.99] ${
                    done
                      ? 'bg-[#14533C]/10 dark:bg-[#5DC69F]/15 border-[#14533C]/50'
                      : 'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/10 dark:border-white/10 hover:border-[#14533C]/40'
                  }`}
                >
                  <p className="font-editorial text-xl leading-relaxed text-[#14533C] dark:text-[#9BE2C6]">
                    {item.text}
                  </p>
                  <div className="flex items-center justify-between text-xs">
                    <span className={done ? 'text-[#14533C] dark:text-[#66C7A3] font-bold inline-flex items-center gap-1' : 'text-[#6B6E68] dark:text-[#9CA5A0]'}>
                      {done && <Check className="w-3.5 h-3.5" />}
                      {done ? 'اكتمل بحمد الله' : 'اضغط للعدّ'}
                    </span>
                    <span className="font-bold tabular-nums text-[#9A7B3E] dark:text-[#E2C27A]">
                      {toArabicIndic(cur)} / {toArabicIndic(item.count)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {tab === 'quran' && (
        <section className="rounded-3xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
              سور قصيرة وإهداء ختمة قرآن {name.trim() ? `على روح ${name.trim()}` : 'للمتوفي'}
            </h2>
            <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
              علّم على السور أو الأجزاء التي قرأتها وأهديت ثوابها للمتوفي (تُحفظ تلقائياً).
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#14533C] dark:text-[#66C7A3]">سور قصيرة ومأثورة</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {SHORT_SURAHS_DEDICATION.map((s) => {
                const checked = !!doneSurahs[s.id];
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      setDoneSurahs((prev) => ({ ...prev, [s.id]: !prev[s.id] }))
                    }
                    className={`text-right rounded-xl border p-3.5 flex items-center justify-between gap-2 transition-colors ${
                      checked
                        ? 'bg-[#14533C] text-white border-[#14533C]'
                        : 'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/10 dark:border-white/10 hover:border-[#14533C]/40'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold">{s.name}</p>
                      <p className={`text-[11px] ${checked ? 'text-white/80' : 'text-[#6B6E68] dark:text-[#9CA5A0]'}`}>
                        {s.count}
                      </p>
                    </div>
                    {checked && <Check className="w-4 h-4 text-[#E2C27A] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-[#181A18]/8 dark:border-white/8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#14533C] dark:text-[#66C7A3]">
                متتبع ختمة الـ ٣٠ جزءاً ({toArabicIndic(completedJuzCount)} / ٣٠)
              </h3>
              <button
                type="button"
                onClick={() => setDoneSurahs({})}
                className="text-xs text-[#6B6E68] hover:text-rose-600"
              >
                تصفير الكل
              </button>
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-10 gap-2">
              {Array.from({ length: 30 }, (_, i) => i + 1).map((juz) => {
                const key = `juz-${juz}`;
                const checked = !!doneSurahs[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDoneSurahs((prev) => ({ ...prev, [key]: !prev[key] }))}
                    className={`py-2.5 rounded-xl border text-xs font-semibold tabular-nums transition-colors ${
                      checked
                        ? 'bg-[#14533C] text-white border-[#14533C]'
                        : 'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/10 dark:border-white/10 hover:border-[#14533C]/40'
                    }`}
                  >
                    ج {toArabicIndic(juz)}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {tab === 'duas' && (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(['الكل', 'للمتوفي', 'للمتوفية', 'للطفل', 'للوالدين', 'عامة'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setDuaCat(c)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                  duaCat === c
                    ? 'bg-[#14533C] text-white border-[#14533C]'
                    : 'bg-white dark:bg-[#121A17] border-[#181A18]/10 dark:border-white/10 text-[#575A55] dark:text-[#B4B9B3]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDuas.map((d) => (
              <article
                key={d.id}
                className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">{d.title}</h3>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#D4B46E]/20 text-[#8A6B29] dark:text-[#E2C27A]">
                      {d.category}
                    </span>
                  </div>
                  <p className="font-editorial text-lg leading-9 text-[#14533C] dark:text-[#9BE2C6]">
                    {d.text}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#181A18]/8 dark:border-white/8">
                  <button
                    type="button"
                    onClick={() => {
                      setDuaText(d.text);
                      setTab('card');
                    }}
                    className="text-xs font-medium text-[#14533C] dark:text-[#66C7A3] hover:underline"
                  >
                    استخدام في بطاقة المتوفي
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await saveCardAsImage({
                        title: `دعاء ${d.category}`,
                        subtitle: name.trim() ? `على روح ${name.trim()}` : d.title,
                        text: d.text,
                        source: 'لا تنسوهم من صالح دعائكم',
                        filename: `dua-deceased-${d.id}`,
                      });
                      if (ok) {
                        setSavedNoticeId(d.id);
                        setTimeout(() => setSavedNoticeId(null), 1600);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14533C] text-white text-xs font-medium"
                  >
                    {savedNoticeId === d.id ? <Check className="w-3.5 h-3.5 text-[#E2C27A]" /> : <Download className="w-3.5 h-3.5" />}
                    <span>{savedNoticeId === d.id ? 'تم الحفظ' : 'حفظ كصورة'}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
