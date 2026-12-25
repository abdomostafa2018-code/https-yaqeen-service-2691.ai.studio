import { Sparkles, X, BookOpen, Image, Radio, Headphones, Bell } from 'lucide-react';
import { APP_VERSION, LATEST_RELEASE_HIGHLIGHTS, type ChangelogItem } from '../data/changelog';

interface WhatsNewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAction: (action: NonNullable<ChangelogItem['action']>) => void;
}

function getActionIcon(action?: ChangelogItem['action']) {
  if (action === 'tawasheeh') return Headphones;
  if (action === 'settings') return Bell;
  if (action === 'mushaf' || action === 'sunnah') return BookOpen;
  if (action === 'cards') return Image;
  if (action === 'radio' || action === 'listen') return Radio;
  return Sparkles;
}

export function WhatsNewModal({ isOpen, onClose, onAction }: WhatsNewModalProps) {
  if (!isOpen) return null;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px] animate-fade-in"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="whats-new-title"
        className="relative w-full max-w-lg max-h-[88vh] flex flex-col rounded-3xl bg-[var(--yaqeen-card-bg)] text-[var(--yaqeen-card-text)] border border-[var(--yaqeen-card-border)] shadow-2xl overflow-hidden"
      >
        {/* Header unified with new logo pine green & champagne gold */}
        <div className="relative bg-gradient-to-l from-[#0D2A20] via-[#184534] to-[#1E5641] text-[#F5F1E6] px-6 py-5 shrink-0 border-b border-[#D1BC94]/35">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 left-4 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-[#F5F1E6] flex items-center justify-center transition-colors"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#D1BC94] text-[#0F241B] text-[11px] font-bold mb-2">
            <Sparkles className="w-3 h-3" />
            <span>أضفنا إيه جديد · إصدار {APP_VERSION}</span>
          </div>
          <h2 id="whats-new-title" className="text-xl sm:text-2xl font-bold">
            جديد تطبيق يقين / Yaqeen
          </h2>
          <p className="text-xs text-[#F5F1E6]/85 mt-1 leading-relaxed">
            تحديثات جديدة جاهزة لك الآن مع حفظ كل بياناتك ومصحفك والمحفوظات كما هي.
          </p>
        </div>

        {/* Highlights List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {LATEST_RELEASE_HIGHLIGHTS.map((item, idx) => {
            const Icon = getActionIcon(item.action);
            const isFeatured = idx === 0;
            return (
              <div
                key={item.id}
                className={`rounded-2xl p-4 flex items-start gap-3 border transition-colors ${
                  isFeatured
                    ? 'bg-[var(--yaqeen-card-surface)] border-[#9A7D43]/55 dark:border-[#D1BC94]/60 shadow-sm'
                    : 'bg-[var(--yaqeen-card-surface)] border-[var(--yaqeen-card-border)]'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-[#184534]/12 dark:bg-[#D1BC94]/18 text-[#184534] dark:text-[#D1BC94] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-semibold text-[var(--yaqeen-card-text)]">
                      {item.title}
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#D1BC94]/28 text-[#7C622E] dark:text-[#E8D8B5] border border-[#9A7D43]/35 dark:border-[#D1BC94]/40">
                      {item.badge}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--yaqeen-card-muted)] leading-relaxed">
                    {item.description}
                  </p>
                  {item.action && (
                    <button
                      type="button"
                      onClick={() => onAction(item.action!)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#184534] dark:text-[#D1BC94] hover:underline pt-1"
                    >
                      <span>{isFeatured ? 'تجربة القسم الآن' : 'افتح القسم الآن'}</span>
                      <span aria-hidden="true">←</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-[var(--yaqeen-card-border)] bg-[var(--yaqeen-card-bg)] shrink-0 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl border border-[var(--yaqeen-card-border)] text-xs font-semibold text-[var(--yaqeen-card-muted)] hover:text-[var(--yaqeen-card-text)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors inline-flex items-center gap-1.5"
          >
            <span>إغلاق / عدم الإظهار لهذه النسخة</span>
          </button>
          <button
            type="button"
            onClick={() => onAction('tawasheeh')}
            className="px-4 py-2.5 rounded-xl bg-[#184534] dark:bg-[#D1BC94] text-[#F5F1E6] dark:text-[#0F241B] text-xs sm:text-sm font-bold hover:opacity-92 transition-opacity inline-flex items-center gap-1.5"
          >
            <Headphones className="w-4 h-4" />
            <span>تجربة القسم الآن</span>
          </button>
        </div>
      </div>
    </div>
  );
}

