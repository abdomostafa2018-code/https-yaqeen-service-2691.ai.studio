import { useState, useEffect } from 'react';
import { BookOpen, Search, CheckCircle2, Circle, Palette, ChevronLeft, Award } from 'lucide-react';
import { RELIGIOUS_STORIES, STORY_CATEGORIES, type StoryCategory, type ReligiousStory } from '../data/storiesData';
import { IslamicQuizPanel } from './IslamicQuizPanel';

interface StoriesViewProps {
  onOpenCardMaker: (text: string, source: string) => void;
}

export function StoriesView({ onOpenCardMaker }: StoriesViewProps) {
  const [sectionTab, setSectionTab] = useState<'stories' | 'quiz'>('stories');
  const [category, setCategory] = useState<'الكل' | StoryCategory>('الكل');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(RELIGIOUS_STORIES[0].id);
  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('yaqeen_read_stories') || '[]');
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

  const filtered = RELIGIOUS_STORIES.filter((s) => {
    if (category !== 'الكل' && s.category !== category) return false;
    if (search.trim()) {
      const q = search.trim();
      return s.title.includes(q) || s.subtitle.includes(q) || s.paragraphs.some((p) => p.includes(q));
    }
    return true;
  });

  const activeStory: ReligiousStory =
    filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? RELIGIOUS_STORIES[0];

  const isRead = readIds.includes(activeStory.id);

  const toggleRead = (id: string) => {
    setReadIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#181A18]/10 dark:border-white/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
            {sectionTab === 'quiz' ? 'اختبر معرفتك الإسلامية' : 'القصص الدينية الكاملة'}
          </h1>
          <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            {sectionTab === 'quiz'
              ? 'أسئلة موثقة في القرآن والسيرة والفقه والصحابة مع شرح علمي مبسط بعد كل سؤال.'
              : 'قصص الأنبياء، قصص القرآن، مواقف السيرة والصحابة، وعِبر نبوية صحيحة مع الدروس المستفادة.'}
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
              <span>القصص ({readIds.length}/{RELIGIOUS_STORIES.length})</span>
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

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STORY_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`text-xs sm:text-sm font-medium px-3.5 py-2 rounded-lg border transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-[#14533C] text-white border-[#14533C]'
                  : 'bg-white dark:bg-[#121A17] border-[#181A18]/12 dark:border-white/12 text-[#4F534E] dark:text-[#B9BFBA]'
              }`}
            >
              {cat}
            </button>
          ))}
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
        <aside className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-4 space-y-1.5 max-h-[680px] overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="text-xs text-[#6B6E68] text-center py-6">لا توجد قصص مطابقة.</p>
          ) : (
            filtered.map((story) => {
              const active = story.id === activeStory.id;
              const read = readIds.includes(story.id);
              return (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => setSelectedId(story.id)}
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
                  <div className="shrink-0 mt-1">
                    {read ? (
                      <CheckCircle2 className={`w-4 h-4 ${active ? 'text-white' : 'text-[#14533C] dark:text-[#66C7A3]'}`} />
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
        <article className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-9 space-y-6">
          <div className="pb-5 border-b border-[#181A18]/10 dark:border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
              <span className="font-medium text-[#9A7B3E] dark:text-[#E2C27A]">
                {activeStory.category} · {activeStory.source}
              </span>
              <span>وقت القراءة: {activeStory.readTime}</span>
            </div>
            <h2 className="mt-2 font-editorial text-2xl sm:text-3xl font-bold text-[#181A18] dark:text-[#F2EFE9]">
              {activeStory.title}
            </h2>
            <p className="mt-2 text-sm text-[#5E625D] dark:text-[#A5AEA8] leading-relaxed">
              {activeStory.subtitle}
            </p>
          </div>

          {/* Story Prose */}
          <div className="space-y-4 max-w-3xl text-base sm:text-[17px] leading-[2] text-[#2B2F2B] dark:text-[#E2E0DA]">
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

          {/* Mark as Read Button */}
          <div className="pt-4 border-t border-[#181A18]/8 dark:border-white/8 flex items-center justify-end">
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
