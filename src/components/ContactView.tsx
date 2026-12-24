import { useState, type FormEvent } from 'react';
import { Send, CheckCircle2, MessageSquareHeart, ShieldCheck, AlertCircle } from 'lucide-react';

const TOPICS = [
  { id: 'suggestion', label: 'اقتراح وتطوير' },
  { id: 'bug', label: 'ملاحظة فنية' },
  { id: 'content', label: 'تصحيح محتوى' },
  { id: 'dua', label: 'طلب دعاء أو شكر' },
  { id: 'other', label: 'موضوع آخر' },
];

export function ContactView() {
  const [name, setName] = useState('');
  const [topic, setTopic] = useState('suggestion');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanMessage = message.trim();
    if (cleanMessage.length < 5) {
      setStatus('error');
      setErrorMsg('يرجى كتابة رسالتك (5 أحرف على الأقل).');
      return;
    }

    setStatus('sending');
    setErrorMsg('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          topic,
          message: cleanMessage,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus('error');
        setErrorMsg(data.error || 'تعذّر إرسال الرسالة الآن. حاول مرة أخرى بعد قليل.');
        return;
      }
      setStatus('success');
      setName('');
      setMessage('');
      setTopic('suggestion');
    } catch {
      setStatus('error');
      setErrorMsg('تعذّر الاتصال بالخادم. تأكد من الاتصال بالإنترنت وحاول مجدداً.');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div className="text-center space-y-2 py-4">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#14533C]/10 dark:bg-[#A7D2C0]/10 text-[#14533C] dark:text-[#A7D2C0] mb-1">
          <MessageSquareHeart className="w-7 h-7" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#1B1D1B] dark:text-[#F4F1EA]">
          تواصل معنا
        </h2>
        <p className="text-sm text-[#616760] dark:text-[#A3ACA5] max-w-md mx-auto leading-relaxed">
          نسعد باقتراحاتكم وملاحظاتكم لتحسين يقين / Yaqeen. رسالتك تصل مباشرة وبسرية تامة لإدارة التطبيق.
        </p>
      </div>

      <div className="rounded-3xl bg-[#FFFFFF] dark:bg-[#131C19] border border-[#E5E0D5] dark:border-[#24322C] p-6 sm:p-8 shadow-sm">
        {status === 'success' ? (
          <div className="text-center py-8 space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-[#1B1D1B] dark:text-[#F4F1EA]">
              تم إرسال رسالتك بنجاح
            </h3>
            <p className="text-sm text-[#616760] dark:text-[#A3ACA5] max-w-sm mx-auto">
              جزاك الله خيراً على تواصلك معنا. سنقرأ رسالتك بعناية ونعمل على كل ما يفيد الزوار.
            </p>
            <button
              type="button"
              onClick={() => setStatus('idle')}
              className="mt-2 px-6 py-2.5 rounded-xl bg-[#14533C] text-white text-sm font-semibold hover:bg-[#0F3F2D] transition-colors cursor-pointer"
            >
              إرسال رسالة أخرى
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-[#1B1D1B] dark:text-[#F4F1EA] mb-2">
                الاسم (اختياري)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                placeholder="مثال: أبو عبدالله"
                className="w-full rounded-xl border border-[#E5E0D5] dark:border-[#24322C] bg-[#FAF8F4] dark:bg-[#0F1714] px-4 py-3 text-sm text-[#1B1D1B] dark:text-[#F4F1EA] placeholder:text-[#9CA39B] focus:outline-none focus:ring-2 focus:ring-[#14533C]/40"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1B1D1B] dark:text-[#F4F1EA] mb-2">
                نوع الرسالة
              </label>
              <div className="flex flex-wrap gap-2">
                {TOPICS.map((t) => {
                  const active = topic === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTopic(t.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer border ${
                        active
                          ? 'bg-[#14533C] text-white border-[#14533C] dark:bg-[#A7D2C0] dark:text-[#0B110F] dark:border-[#A7D2C0]'
                          : 'bg-[#FAF8F4] dark:bg-[#0F1714] text-[#4A5049] dark:text-[#B9C2BA] border-[#E5E0D5] dark:border-[#24322C] hover:border-[#14533C]/50'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-semibold text-[#1B1D1B] dark:text-[#F4F1EA]">
                  نص الرسالة *
                </label>
                <span className="text-[11px] text-[#80867F] tabular-nums">
                  {message.length} / 2000
                </span>
              </div>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                minLength={5}
                maxLength={2000}
                rows={5}
                placeholder="اكتب اقتراحك أو ملاحظتك أو طلبك هنا..."
                className="w-full rounded-xl border border-[#E5E0D5] dark:border-[#24322C] bg-[#FAF8F4] dark:bg-[#0F1714] px-4 py-3 text-sm text-[#1B1D1B] dark:text-[#F4F1EA] placeholder:text-[#9CA39B] focus:outline-none focus:ring-2 focus:ring-[#14533C]/40 resize-none leading-relaxed"
              />
            </div>

            {status === 'error' && errorMsg && (
              <div className="flex items-center gap-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 px-4 py-3 text-xs font-medium text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={status === 'sending'}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#14533C] hover:bg-[#0F3F2D] disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{status === 'sending' ? 'جارٍ الإرسال...' : 'إرسال الرسالة'}</span>
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#7A8079] dark:text-[#8E9890] pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#14533C] dark:text-[#A7D2C0]" />
              <span>الرسائل محفوظة بأمان لدى إدارة التطبيق دون إظهار أي بيانات شخصية.</span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
