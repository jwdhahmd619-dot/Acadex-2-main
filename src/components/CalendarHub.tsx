import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { CalendarEvent } from '../types';

interface CalendarHubProps {
  events: CalendarEvent[];
  isAdmin: boolean;
  onCreate: (payload: {
    title: string;
    description: string;
    starts_at: string;
    reminder_minutes: number;
    color: CalendarEvent['color'];
  }) => Promise<{ ok: boolean; error?: string }>;
  onToggle: (id: number, completed: boolean) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

const COLORS: Array<{ value: CalendarEvent['color']; label: string; className: string }> = [
  { value: 'violet', label: 'بنفسجي', className: 'bg-violet-500' },
  { value: 'cyan', label: 'فيروزي', className: 'bg-cyan-500' },
  { value: 'rose', label: 'وردي', className: 'bg-rose-500' },
  { value: 'amber', label: 'ذهبي', className: 'bg-amber-500' },
];

function toLocalInputValue(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export const CalendarHub: React.FC<CalendarHubProps> = ({
  events,
  isAdmin,
  onCreate,
  onToggle,
  onDelete,
}) => {
  const [viewDate, setViewDate] = useState(() => new Date());
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startsAt, setStartsAt] = useState(() => toLocalInputValue(new Date(Date.now() + 60 * 60_000)));
  const [reminderMinutes, setReminderMinutes] = useState(10);
  const [color, setColor] = useState<CalendarEvent['color']>('violet');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default') {
      void Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    const notified = new Set<string>();
    const checkReminders = () => {
      const now = Date.now();
      for (const event of events) {
        if (event.completed) continue;
        const reminderAt = new Date(event.starts_at).getTime() - event.reminder_minutes * 60_000;
        const key = `${event.event_id}-${event.starts_at}`;
        if (reminderAt <= now && new Date(event.starts_at).getTime() > now && !notified.has(key)) {
          notified.add(key);
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(`تذكير: ${event.title}`, {
              body: `موعدك بعد ${event.reminder_minutes} دقيقة.`,
              icon: '/assets/aistudio/acadex-mark.svg',
            });
          }
        }
      }
    };
    checkReminders();
    const timer = window.setInterval(checkReminders, 30_000);
    return () => window.clearInterval(timer);
  }, [events]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const monthDays = new Date(year, month + 1, 0).getDate();
  const leadingDays = new Date(year, month, 1).getDay();
  const days = Array.from({ length: 42 }, (_, index) => index - leadingDays + 1);
  const monthLabel = viewDate.toLocaleDateString('ar-JO', { month: 'long', year: 'numeric' });

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of events) {
      const date = new Date(event.starts_at);
      const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      map.set(key, [...(map.get(key) || []), event]);
    }
    return map;
  }, [events]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    const result = await onCreate({
      title,
      description,
      starts_at: new Date(startsAt).toISOString(),
      reminder_minutes: reminderMinutes,
      color,
    });
    setSubmitting(false);
    setFeedback(result.ok ? 'تمت إضافة الحدث إلى تقويمك.' : result.error || 'تعذر إضافة الحدث.');
    if (result.ok) {
      setTitle('');
      setDescription('');
      setShowForm(false);
    }
  };

  const sortedEvents = [...events].sort(
    (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
  );

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-[30px] border border-violet-300/25 bg-gradient-to-br from-[#46346F] via-[#554773] to-[#176B78] p-6 text-white shadow-[0_28px_70px_-30px_rgba(76,29,149,0.68)] sm:p-8">
        <div aria-hidden="true" className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-fuchsia-300/20 blur-3xl" />
        <div aria-hidden="true" className="absolute -left-20 bottom-0 h-52 w-52 rounded-full bg-cyan-300/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-violet-100">
              <Sparkles className="h-4 w-4 text-cyan-200" />
              <span>{isAdmin ? 'تقويم الأكاديمية الذكي' : 'تقويمك الشخصي الذكي'}</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">رتّب وقتك، ودع التذكير يأتيك.</h1>
            <p className="mt-2 text-xs leading-relaxed text-violet-100/80 sm:text-sm">
              أحداثك، محاضراتك، ومواعيدك المهمة في تجربة آيفون هادئة وسريعة.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((open) => !open)}
            className="min-h-[44px] rounded-full bg-white/12 px-5 text-sm font-bold text-white shadow-lg backdrop-blur-xl transition-all hover:bg-white/20"
          >
            <span className="flex items-center justify-center gap-2">
              <Plus className="h-4 w-4" />
              إضافة حدث
            </span>
          </button>
        </div>
      </section>

      {showForm && (
        <form onSubmit={submit} className="acadex-soft-panel rounded-[28px] border p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="عنوان الحدث"
              className="acadex-soft-field min-h-[44px] rounded-2xl border px-4 text-sm outline-none focus:border-cyan-400"
            />
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(event) => setStartsAt(event.target.value)}
              className="acadex-soft-field min-h-[44px] rounded-2xl border px-4 text-sm outline-none focus:border-cyan-400"
            />
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="تفاصيل الحدث (اختياري)"
              rows={3}
              className="acadex-soft-field rounded-2xl border px-4 py-3 text-sm outline-none focus:border-cyan-400 sm:col-span-2"
            />
            <select
              value={reminderMinutes}
              onChange={(event) => setReminderMinutes(Number(event.target.value))}
              className="acadex-soft-field min-h-[44px] rounded-2xl border px-4 text-sm outline-none focus:border-cyan-400"
            >
              <option value={5}>تذكير قبل 5 دقائق</option>
              <option value={10}>تذكير قبل 10 دقائق</option>
              <option value={30}>تذكير قبل 30 دقيقة</option>
              <option value={60}>تذكير قبل ساعة</option>
              <option value={1440}>تذكير قبل يوم</option>
            </select>
            <div className="flex items-center gap-2">
              {COLORS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setColor(item.value)}
                  title={item.label}
                  aria-label={item.label}
                  className={`h-9 w-9 rounded-full ${item.className} ${color === item.value ? 'ring-2 ring-violet-400 ring-offset-2 dark:ring-offset-[#302B50]' : ''}`}
                />
              ))}
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting || !title.trim() || !startsAt}
            className="mt-4 min-h-[44px] w-full rounded-full bg-gradient-to-r from-violet-600 to-cyan-600 text-sm font-bold text-white shadow-lg shadow-violet-600/20 disabled:opacity-45"
          >
            {submitting ? 'جاري الحفظ...' : 'حفظ في التقويم'}
          </button>
          {feedback && <p className="mt-2 text-center text-xs text-violet-700 dark:text-violet-200">{feedback}</p>}
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="acadex-soft-panel rounded-[28px] border p-4 lg:col-span-8">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setViewDate(new Date(year, month - 1, 1))}
              aria-label="الشهر السابق"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-violet-700 dark:bg-violet-400/15 dark:text-violet-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{monthLabel}</h2>
            <button
              type="button"
              onClick={() => setViewDate(new Date(year, month + 1, 1))}
              aria-label="الشهر التالي"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-violet-700 dark:bg-violet-400/15 dark:text-violet-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-500 dark:text-violet-100/65">
            {['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-7 gap-1">
            {days.map((day, index) => {
              const inMonth = day >= 1 && day <= monthDays;
              const dayEvents = inMonth
                ? eventsByDay.get(`${year}-${month}-${day}`) || []
                : [];
              const isToday =
                inMonth &&
                day === new Date().getDate() &&
                month === new Date().getMonth() &&
                year === new Date().getFullYear();
              return (
                <div
                  key={index}
                  className={`min-h-[58px] rounded-xl border p-1 text-right transition-colors sm:min-h-[72px] ${
                    inMonth
                      ? 'border-violet-200/50 bg-white/45 dark:border-violet-300/12 dark:bg-white/5'
                      : 'border-transparent opacity-30'
                  } ${isToday ? 'ring-2 ring-cyan-400/70' : ''}`}
                >
                  <span className={`text-[10px] font-bold ${isToday ? 'text-cyan-700 dark:text-cyan-200' : 'text-slate-600 dark:text-violet-100/70'}`}>
                    {inMonth ? day : ''}
                  </span>
                  <div className="mt-1 space-y-0.5">
                    {dayEvents.slice(0, 2).map((item) => (
                      <div
                        key={item.event_id}
                        className={`truncate rounded-md px-1 py-0.5 text-[8px] font-semibold text-white ${
                          COLORS.find((entry) => entry.value === item.color)?.className || 'bg-violet-500'
                        } ${item.completed ? 'opacity-45 line-through' : ''}`}
                      >
                        {item.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="acadex-soft-panel rounded-[28px] border p-5 lg:col-span-4">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-violet-600 dark:text-violet-200" />
            <h2 className="font-bold text-slate-900 dark:text-white">القادمة قريبًا</h2>
          </div>
          <div className="mt-4 space-y-2">
            {sortedEvents.filter((event) => !event.completed && new Date(event.starts_at).getTime() >= Date.now()).slice(0, 6).map((event) => (
              <div key={event.event_id} className="rounded-2xl border border-violet-200/60 bg-white/55 p-3 dark:border-violet-300/15 dark:bg-white/5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-slate-900 dark:text-white">{event.title}</div>
                    <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-500 dark:text-violet-100/65">
                      <Clock3 className="h-3 w-3" />
                      <span>{new Date(event.starts_at).toLocaleString('ar-JO', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDelete(event.event_id)}
                    aria-label={`حذف ${event.title}`}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-400/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void onToggle(event.event_id, true)}
                  className="mt-2 flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"
                >
                  <Check className="h-3 w-3" />
                  تعليم كمكتمل
                </button>
              </div>
            ))}
            {sortedEvents.filter((event) => !event.completed).length === 0 && (
              <div className="rounded-2xl border border-dashed border-violet-200/60 p-6 text-center text-xs text-slate-500 dark:text-violet-100/65">
                لا توجد مواعيد قادمة. أضف أول حدث الآن.
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="flex items-center gap-2 rounded-2xl border border-cyan-200/60 bg-cyan-50/70 px-4 py-3 text-xs text-cyan-800 dark:border-cyan-300/15 dark:bg-cyan-400/10 dark:text-cyan-100">
        <CalendarDays className="h-4 w-4" />
        <span>التذكيرات تعمل داخل المتصفح، ويمكنك تفعيل الإشعارات عند طلبها.</span>
      </div>
    </div>
  );
};
