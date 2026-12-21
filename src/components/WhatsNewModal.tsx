import { Sparkles, X, Settings, BookOpen, Image, Radio } from 'lucide-react';
import { APP_VERSION, LATEST_RELEASE_HIGHLIGHTS, type ChangelogItem } from '../data/changelog';

interface WhatsNewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAction: (action: NonNullable<ChangelogItem['action']>) => void;
}

function getActionIcon(action?: ChangelogItem['action']) {
  if (action === 'settings') return Settings;
  if (action === 'mushaf') return BookOpen;
  if (action === 'cards') return Image;
  if (action === 'radio') return Radio;
  return Sparkles;
}

export function WhatsNewModal({ isOpen, onClose, onAction }: WhatsNewModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px] animate-fade-in">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="whats-new-title"
        className="relative w-full max-w-lg max-h-[88vh] flex flex-col rounded-3xl bg-[#F8F6F1] dark:bg-[#0F1714] border border-[#C9B382]/45 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="relative bg-gradient-to-l from-[#0E3B2B] via-[#14533C] to-[#1A684C] text-white px-6 py-5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 left-4 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E2C27A] text-[#1A160B] text-[11px] font-bold mb-2">
            <Sparkles className="w-3 h-3" />
            <span>تم تحديث يقين · إصدار {APP_VERSION}</span>
          </div>
          <h2 id="whats-new-title" className="text-xl sm:text-2xl font-bold">
            إيه الجديد في التحديث ده؟
          </h2>
          <p className="text-xs text-white/80 mt-1">
            التحديث نزل تلقائي على نفس الرابط مع حفظ كل بياناتك ومصحفك.
          </p>
        </div>

        {/* Highlights List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {LATEST_RELEASE_HIGHLIGHTS.map((item) => {
            const Icon = getActionIcon(item.action);
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-white dark:bg-[#141E1A] border border-[#181A18]/10 dark:border-white/10 p-4 flex items-start gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-[#14533C]/10 dark:bg-[#5DC69F]/15 text-[#14533C] dark:text-[#66C7A3] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                      {item.title}
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E2C27A]/25 text-[#8A6924] dark:text-[#E2C27A] border border-[#C9B382]/40">
                      {item.badge}
                    </span>
                  </div>
                  <p className="text-xs text-[#5E625D] dark:text-[#A5AEA8] leading-relaxed">
                    {item.description}
                  </p>
                  {item.action && (
                    <button
                      type="button"
                      onClick={() => onAction(item.action!)}
                      className="text-xs font-semibold text-[#14533C] dark:text-[#66C7A3] hover:underline pt-0.5"
                    >
                      جرّبها الآن ←
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-[#181A18]/10 dark:border-white/10 bg-[#FBF9F5] dark:bg-[#0C1311] shrink-0 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onAction('settings')}
            className="text-xs font-semibold text-[#14533C] dark:text-[#66C7A3] hover:underline"
          >
            فتح الإعدادات الجديدة
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#14533C] text-white text-sm font-medium hover:bg-[#0f422f] transition-colors"
          >
            رائع، متابعة
          </button>
        </div>
      </div>
    </div>
  );
}
