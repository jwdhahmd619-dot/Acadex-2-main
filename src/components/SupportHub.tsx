import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock3,
  Headphones,
  HelpCircle,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { SupportRequest } from '../types';

interface SupportHubProps {
  requests: SupportRequest[];
  isAdmin: boolean;
  onSubmit: (subject: string, message: string) => Promise<{ ok: boolean; error?: string }>;
}

const CONTACTS = [
  { title: 'الدعم الأكاديمي', number: '+962*********', note: 'دورات، شُعب، وتسجيل' },
  { title: 'الدعم الفني', number: '+962*********', note: 'الدخول، الحساب، والموقع' },
  { title: 'الاستفسارات العامة', number: '+962*********', note: 'مواعيد، رسوم، وشهادات' },
];

const FAQ = [
  ['كيف أرفع طلب تسجيل؟', 'اختر الدورة والشعبة من صفحة الدورات، ثم اضغط تقديم طلب تسجيل.'],
  ['متى يتم اعتماد الطلب؟', 'يراجعه مسؤول الأكاديمية، وتظهر النتيجة في صفحة دوراتي.'],
  ['هل يمكنني استخدام المساعد صوتيًا؟', 'نعم، اضغط أيقونة الميكروفون داخل صفحة المساعد وتحدث بأي لغة مدعومة.'],
];

export const SupportHub: React.FC<SupportHubProps> = ({ requests, isAdmin, onSubmit }) => {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submitRequest = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    const result = await onSubmit(subject, message);
    setSubmitting(false);
    setFeedback({
      ok: result.ok,
      text: result.ok ? 'تم إرسال استفسارك بنجاح. سنعود إليك قريبًا.' : result.error || 'تعذر إرسال الاستفسار.',
    });
    if (result.ok) {
      setSubject('');
      setMessage('');
    }
  };

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-[30px] border border-violet-300/25 bg-gradient-to-br from-[#45346F] via-[#51406F] to-[#176B78] p-6 text-white shadow-[0_28px_70px_-30px_rgba(76,29,149,0.68)] sm:p-8">
        <div aria-hidden="true" className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-fuchsia-300/20 blur-3xl" />
        <div aria-hidden="true" className="absolute -left-20 bottom-0 h-52 w-52 rounded-full bg-cyan-300/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-violet-100">
              <Sparkles className="h-4 w-4 text-cyan-200" />
              <span>مركز الدعم الذكي</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">نحن هنا لمساعدتك، بسرعة ووضوح.</h1>
            <p className="mt-2 text-xs leading-relaxed text-violet-100/80 sm:text-sm">
              اختر القناة المناسبة، أو أرسل استفسارك وسيصل إلى الفريق المختص مباشرة.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-emerald-300/25 bg-emerald-400/10 px-3 py-2 text-xs font-semibold text-emerald-100">
            <span className="acadex-live-dot h-2 w-2 rounded-full bg-emerald-300" />
            <span>الفريق متاح الآن</span>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {CONTACTS.map((contact, index) => (
          <div
            key={contact.title}
            className="group rounded-[24px] border border-violet-200/60 bg-gradient-to-br from-violet-50/90 to-cyan-50/70 p-4 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg dark:border-violet-300/15 dark:from-violet-400/10 dark:to-cyan-400/10"
          >
            <div className="flex items-start justify-between gap-3">
              <div className={`flex h-11 w-11 items-center justify-center rounded-2xl text-white ${index === 1 ? 'bg-cyan-600' : 'bg-violet-600'}`}>
                {index === 1 ? <Headphones className="h-5 w-5" /> : <Phone className="h-5 w-5" />}
              </div>
              <span className="rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-200">متاح</span>
            </div>
            <h2 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">{contact.title}</h2>
            <div className="mt-1 font-mono text-lg font-bold text-violet-700 dark:text-violet-200" dir="ltr">{contact.number}</div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-violet-100/65">{contact.note}</p>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="acadex-soft-panel rounded-[28px] border p-5 lg:col-span-7">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-violet-600 dark:text-violet-200" />
            <h2 className="font-bold text-slate-900 dark:text-white">
              {isAdmin ? 'طلبات الدعم الواردة' : 'أرسل استفسارًا'}
            </h2>
          </div>

          {!isAdmin ? (
            <form onSubmit={submitRequest} className="mt-4 space-y-3">
              <input
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="موضوع الاستفسار"
                className="acadex-soft-field min-h-[44px] w-full rounded-2xl border px-4 text-sm outline-none focus:border-cyan-400"
              />
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={4}
                placeholder="اكتب تفاصيل ما تحتاجه..."
                className="acadex-soft-field w-full rounded-2xl border px-4 py-3 text-sm outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                disabled={submitting || !subject.trim() || message.trim().length < 8}
                className="min-h-[44px] w-full rounded-full bg-gradient-to-r from-violet-600 to-cyan-600 text-sm font-bold text-white shadow-lg shadow-violet-600/20 disabled:opacity-45"
              >
                <span className="flex items-center justify-center gap-2">
                  <Send className="h-4 w-4" />
                  {submitting ? 'جاري الإرسال...' : 'إرسال للاستفسار'}
                </span>
              </button>
              {feedback && (
                <div className={`rounded-2xl border px-3 py-2 text-xs ${feedback.ok ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-200' : 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-400/30 dark:bg-rose-400/10 dark:text-rose-200'}`}>
                  {feedback.text}
                </div>
              )}
            </form>
          ) : (
            <div className="mt-4 space-y-2">
              {requests.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-violet-200/60 p-6 text-center text-xs text-slate-500 dark:text-violet-100/65">
                  لا توجد طلبات دعم جديدة.
                </p>
              ) : (
                requests.slice(0, 8).map((request) => (
                  <div key={request.request_id} className="rounded-2xl border border-violet-200/60 bg-white/50 p-3 dark:border-violet-300/15 dark:bg-white/5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{request.subject}</span>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-400/15 dark:text-amber-200">جديد</span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-violet-100/70">{request.message}</p>
                    <div className="mt-2 text-[10px] text-slate-400 dark:text-violet-100/50">{request.username} · {request.created_at}</div>
                  </div>
                ))
              )}
            </div>
          )}
        </section>

        <section className="acadex-soft-panel rounded-[28px] border p-5 lg:col-span-5">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-cyan-600 dark:text-cyan-300" />
            <h2 className="font-bold text-slate-900 dark:text-white">أسئلة شائعة</h2>
          </div>
          <div className="mt-4 space-y-2">
            {FAQ.map(([question, answer]) => (
              <details key={question} className="group rounded-2xl border border-violet-200/60 bg-white/55 p-3 dark:border-violet-300/15 dark:bg-white/5">
                <summary className="cursor-pointer list-none text-xs font-bold text-slate-900 dark:text-white">
                  <span className="flex items-center justify-between gap-2">
                    {question}
                    <span className="text-violet-500 group-open:rotate-45">+</span>
                  </span>
                </summary>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-600 dark:text-violet-100/70">{answer}</p>
              </details>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-2xl bg-emerald-50/80 p-3 text-[11px] text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-200">
            <ShieldCheck className="h-4 w-4" />
            <span>بيانات الاستفسار محمية ومربوطه بحسابك فقط.</span>
          </div>
        </section>
      </div>

      {requests.length > 0 && !isAdmin && (
        <section className="acadex-soft-panel rounded-[28px] border p-5">
          <div className="flex items-center gap-2">
            <Clock3 className="h-5 w-5 text-violet-600 dark:text-violet-200" />
            <h2 className="font-bold text-slate-900 dark:text-white">استفساراتك السابقة</h2>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {requests.slice(0, 4).map((request) => (
              <div key={request.request_id} className="rounded-2xl border border-violet-200/60 bg-white/55 p-3 dark:border-violet-300/15 dark:bg-white/5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">{request.subject}</span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                </div>
                <div className="mt-1 text-[10px] text-slate-500 dark:text-violet-100/65">#{request.request_id} · {request.created_at}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
