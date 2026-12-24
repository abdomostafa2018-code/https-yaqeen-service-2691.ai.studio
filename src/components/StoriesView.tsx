import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Search,
  CheckCircle2,
  Circle,
  Palette,
  ChevronLeft,
  ChevronRight,
  Award,
  Heart,
  Download,
  Check,
  Share2,
  Minus,
  Plus,
} from 'lucide-react';
import {
  RELIGIOUS_STORIES,
  STORY_CATEGORIES,
  type StoryCategory,
  type ReligiousStory,
} from '../data/storiesData';
import { IslamicQuizPanel } from './IslamicQuizPanel';
import { toArabicIndic } from '../data/quranData';
import { saveCardAsImage } from '../utils/saveCardImage';

interface StoriesViewProps {
  onOpenCardMaker: (text: string, source: string) => void;
}

type FilterOption = 'الكل' | 'المفضلة' | StoryCategory;

export function StoriesView({ onOpenCardMaker }: StoriesViewProps) {
  const [sectionTab, setSectionTab] = useState<'stories' | 'quiz'>('stories');
  const [category, setCategory] = useState<FilterOption>('الكل');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(RELIGIOUS_STORIES[0].id);
  const [fontSize, setFontSize] = useState<number>(17);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const articleRef = useRef<HTMLElement | null>(null);

  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('yaqeen_read_stories') || '[]');
    } catch {
      return [];
    }
  });

  const [favIds, setFavIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('yaqeen_fav_stories') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('yaqeen_read_stories', JSON.stringify(readIds));
    } catch {
      // ignore
    }
  }, [readIds]);

  useEffect(() => {
    try {
      localStorage.setItem('yaqeen_fav_stories', JSON.stringify(favIds));
    } catch {
      // ignore
    }
  }, [favIds]);

  const filtered = RELIGIOUS_STORIES.filter((s) => {
    if (category === 'المفضلة' && !favIds.includes(s.id)) return false;
    if (category !== 'الكل' && category !== 'المفضلة' && s.category !== category) return false;
    if (search.trim()) {
      const q = search.trim();
      return (
        s.title.includes(q) ||
        s.subtitle.includes(q) ||
        s.category.includes(q) ||
        s.paragraphs.some((p) => p.includes(q))
      );
    }
    return true;
  });

  const activeIdx = filtered.findIndex((s) => s.id === selectedId);
  const activeStory: ReligiousStory =
    (activeIdx >= 0 ? filtered[activeIdx] : filtered[0]) ?? RELIGIOUS_STORIES[0];
  const resolvedIdx = filtered.findIndex((s) => s.id === activeStory.id);
  const prevStory = resolvedIdx > 0 ? filtered[resolvedIdx - 1] : null;
  const nextStory = resolvedIdx >= 0 && resolvedIdx < filtered.length - 1 ? filtered[resolvedIdx + 1] : null;

  const isRead = readIds.includes(activeStory.id);
  const isFav = favIds.includes(activeStory.id);
  const progressPct = Math.round((readIds.length / RELIGIOUS_STORIES.length) * 100);

  const selectStory = (id: string) => {
    setSelectedId(id);
    window.setTimeout(() => {
      articleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  const toggleRead = (id: string) => {
    setReadIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleFav = (id: string) => {
    setFavIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const formatStoryForShare = (story: ReligiousStory): string => {
    return `${story.title}\n${story.source}\n\n${story.paragraphs.join('\n\n')}\n\n«${story.highlightQuote}»\n\nالدروس المستفادة:\n${story.lessons.map((l) => `• ${l}`).join('\n')}\n\n— من يقين / Yaqeen`;
  };

  const handleSaveStoryImage = async () => {
    const ok = await saveCardAsImage({
      text: activeStory.highlightQuote,
      source: `${activeStory.title} · ${activeStory.source}`,
      title: activeStory.category,
      subtitle: activeStory.lessons[0],
      filename: `yaqeen-story-${activeStory.id}.png`,
    });
    if (ok) {
      setCopiedId(activeStory.id);
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const handleShareStory = async () => {
    const text = formatStoryForShare(activeStory);
    if (navigator.share) {
      try {
        await navigator.share({ title: activeStory.title, text });
        return;
      } catch {
        // fallback to saving card image
      }
    }
    await handleSaveStoryImage();
  };

  const allFilters: FilterOption[] = ['الكل', 'المفضلة', ...STORY_CATEGORIES.filter((c) => c !== 'الكل')];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#181A18]/10 dark:border-white/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
            {sectionTab === 'quiz' ? 'اختبر معرفتك الإسلامية' : 'القصص الدينية الكاملة'}
          </h1>
          <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            {sectionTab === 'quiz'
              ? 'أسئلة موثقة في القرآن والسيرة والفقه والصحابة مع شرح علمي مبسط بعد كل سؤال.'
              : `${toArabicIndic(RELIGIOUS_STORIES.length)} قصة موثقة في الأنبياء والقرآن والسيرة والصحابة والصحابيات وعِبر نبوية، تعمل كلها بدون إنترنت.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#181A18]/12 dark:border-white/12 p-1 bg-white dark:bg-[#121A17]">
            <button
              type="button"
              onClick={() => setSectionTab('stories')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                sectionTab === 'stories'
                  ? 'bg-[#14533C] text-white'
                  : 'text-[#5E625D] dark:text-[#A5AEA8] hover:text-[#181A18] dark:hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>
                القصص ({toArabicIndic(readIds.length)}/{toArabicIndic(RELIGIOUS_STORIES.length)})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSectionTab('quiz')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                sectionTab === 'quiz'
                  ? 'bg-[#14533C] text-white'
                  : 'text-[#5E625D] dark:text-[#A5AEA8] hover:text-[#181A18] dark:hover:text-white'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>اختبر معرفتك</span>
            </button>
          </div>
        </div>
      </div>

      {sectionTab === 'quiz' ? (
        <IslamicQuizPanel />
      ) : (
        <>
          {/* Reading Progress Bar */}
          <div className="rounded-xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 px-4 py-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#181A18] dark:text-[#F2EFE9]">
                تقدمك في قراءة القصص
              </span>
              <span className="text-[#14533C] dark:text-[#66C7A3] font-semibold tabular-nums">
                {toArabicIndic(readIds.length)} من {toArabicIndic(RELIGIOUS_STORIES.length)} ({toArabicIndic(progressPct)}٪)
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#EFECE5] dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#14533C] dark:bg-[#5DC69F] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Filters & Search */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {allFilters.map((cat) => {
                const count =
                  cat === 'الكل'
                    ? RELIGIOUS_STORIES.length
                    : cat === 'المفضلة'
                    ? favIds.length
                    : RELIGIOUS_STORIES.filter((s) => s.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium px-3 py-2 rounded-lg border transition-colors whitespace-nowrap ${
                      category === cat
                        ? 'bg-[#14533C] text-white border-[#14533C]'
                        : 'bg-white dark:bg-[#121A17] border-[#181A18]/12 dark:border-white/12 text-[#4F534E] dark:text-[#B9BFBA]'
                    }`}
                  >
                    {cat === 'المفضلة' && <Heart className="w-3.5 h-3.5" />}
                    <span>{cat}</span>
                    <span className="opacity-70 text-[11px] tabular-nums">({toArabicIndic(count)})</span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-[#8E928C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث في القصص..."
                className="w-full pr-9 pl-3 py-2 rounded-lg bg-white dark:bg-[#121A17] border border-[#181A18]/12 dark:border-white/12 text-sm"
              />
            </div>
          </div>

          {/* Main Split Reader */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Stories Index */}
            <aside className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-4 space-y-1.5 max-h-[720px] overflow-y-auto">
              {filtered.length === 0 ? (
                <p className="text-xs text-[#6B6E68] text-center py-8">
                  {category === 'المفضلة'
                    ? 'لم تضف أي قصة إلى المفضلة بعد. اضغط علامة القلب بجانب أي قصة لحفظها.'
                    : 'لا توجد قصص مطابقة.'}
                </p>
              ) : (
                filtered.map((story) => {
                  const active = story.id === activeStory.id;
                  const read = readIds.includes(story.id);
                  const fav = favIds.includes(story.id);
                  return (
                    <button
                      key={story.id}
                      type="button"
                      onClick={() => selectStory(story.id)}
                      className={`w-full text-right p-3.5 rounded-xl border transition-colors flex items-start justify-between gap-3 ${
                        active
                          ? 'bg-[#14533C] text-white border-[#14533C] dark:bg-[#1E5C46]'
                          : 'border-transparent hover:bg-[#F4F1EA] dark:hover:bg-white/5 text-[#181A18] dark:text-[#EFECE6]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div
                          className={`text-[11px] mb-1 ${
                            active ? 'text-white/80' : 'text-[#9A7B3E] dark:text-[#E2C27A]'
                          }`}
                        >
                          {story.category} · {story.readTime}
                        </div>
                        <h3 className="text-sm font-semibold leading-snug">{story.title}</h3>
                      </div>
                      <div className="shrink-0 mt-1 flex items-center gap-1.5">
                        {fav && (
                          <Heart
                            className={`w-3.5 h-3.5 fill-current ${
                              active ? 'text-[#E2C27A]' : 'text-rose-500'
                            }`}
                          />
                        )}
                        {read ? (
                          <CheckCircle2
                            className={`w-4 h-4 ${
                              active ? 'text-white' : 'text-[#14533C] dark:text-[#66C7A3]'
                            }`}
                          />
                        ) : (
                          <ChevronLeft className="w-4 h-4 opacity-50" />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </aside>

            {/* Full Story Reading Canvas */}
            <article
              ref={articleRef}
              className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-9 space-y-6 scroll-mt-24"
            >
              <div className="pb-5 border-b border-[#181A18]/10 dark:border-white/10 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                  <span className="font-medium text-[#9A7B3E] dark:text-[#E2C27A]">
                    {activeStory.category} · {activeStory.source}
                  </span>
                  <span>وقت القراءة: {activeStory.readTime}</span>
                </div>

                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#181A18] dark:text-[#F2EFE9]">
                  {activeStory.title}
                </h2>
                <p className="text-sm text-[#5E625D] dark:text-[#A5AEA8] leading-relaxed">
                  {activeStory.subtitle}
                </p>

                {/* Reader Toolbar */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => toggleFav(activeStory.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      isFav
                        ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300'
                        : 'border-[#181A18]/12 dark:border-white/12 text-[#575A55] dark:text-[#B4B9B3] hover:bg-[#F4F1EA] dark:hover:bg-white/5'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                    <span>{isFav ? 'في المفضلة' : 'حفظ بالمفضلة'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleSaveStoryImage()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#181A18]/12 dark:border-white/12 text-xs font-medium text-[#575A55] dark:text-[#B4B9B3] hover:bg-[#F4F1EA] dark:hover:bg-white/5"
                  >
                    {copiedId === activeStory.id ? (
                      <Check className="w-3.5 h-3.5 text-[#14533C]" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedId === activeStory.id ? 'حُفظت الصورة' : 'حفظ كصورة'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleShareStory()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#181A18]/12 dark:border-white/12 text-xs font-medium text-[#575A55] dark:text-[#B4B9B3] hover:bg-[#F4F1EA] dark:hover:bg-white/5"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>مشاركة</span>
                  </button>

                  <div className="inline-flex items-center gap-1 mr-auto rounded-lg border border-[#181A18]/12 dark:border-white/12 px-2 py-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setFontSize((s) => Math.max(14, s - 2))}
                      aria-label="تصغير خط القصة"
                      className="p-0.5 hover:text-[#14533C]"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-1 font-medium tabular-nums">خط</span>
                    <button
                      type="button"
                      onClick={() => setFontSize((s) => Math.min(26, s + 2))}
                      aria-label="تكبير خط القصة"
                      className="p-0.5 hover:text-[#14533C]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Story Prose */}
              <div
                className="space-y-4 max-w-3xl leading-[2.05] text-[#2B2F2B] dark:text-[#E2E0DA]"
                style={{ fontSize: `${fontSize}px` }}
              >
                {activeStory.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>

              {/* Highlight Quote */}
              <blockquote className="rounded-xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-5 sm:p-6 text-center">
                <p className="font-editorial text-xl sm:text-2xl leading-relaxed text-[#14533C] dark:text-[#84D4B5]">
                  « {activeStory.highlightQuote} »
                </p>
                <button
                  type="button"
                  onClick={() => onOpenCardMaker(activeStory.highlightQuote, activeStory.title)}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#8C6C2F] dark:text-[#E2C27A] hover:underline"
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>تصميم بطاقة أو فيديو بهذه العبرة</span>
                </button>
              </blockquote>

              {/* Key Lessons */}
              <div className="pt-5 border-t border-[#181A18]/8 dark:border-white/8">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9] mb-3">
                  <BookOpen className="w-4 h-4 text-[#14533C] dark:text-[#66C7A3]" />
                  <span>الدروس والعِبر المستفادة</span>
                </div>
                <ul className="space-y-2 text-sm text-[#4F534E] dark:text-[#B9BFBA]">
                  {activeStory.lessons.map((lesson, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#14533C] dark:bg-[#66C7A3] shrink-0" />
                      <span>{lesson}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Bottom Navigation & Mark as Read */}
              <div className="pt-4 border-t border-[#181A18]/8 dark:border-white/8 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!prevStory}
                    onClick={() => prevStory && selectStory(prevStory.id)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#181A18]/12 dark:border-white/12 text-xs font-medium disabled:opacity-35 hover:bg-[#F4F1EA] dark:hover:bg-white/5"
                  >
                    <ChevronRight className="w-4 h-4" />
                    <span>السابقة</span>
                  </button>
                  <button
                    type="button"
                    disabled={!nextStory}
                    onClick={() => nextStory && selectStory(nextStory.id)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#181A18]/12 dark:border-white/12 text-xs font-medium disabled:opacity-35 hover:bg-[#F4F1EA] dark:hover:bg-white/5"
                  >
                    <span>التالية</span>
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => toggleRead(activeStory.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isRead
                      ? 'bg-[#14533C] text-white'
                      : 'border border-[#14533C]/40 text-[#14533C] dark:text-[#66C7A3] hover:bg-[#14533C]/10'
                  }`}
                >
                  {isRead ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                  <span>{isRead ? 'تمت قراءة القصة' : 'تحديد كمقروءة'}</span>
                </button>
              </div>
            </article>
          </div>
        </>
      )}
    </div>
  );
}
