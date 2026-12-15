import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Bot, BookOpen, Clock3, Search, Sparkles, Target, X } from 'lucide-react';
import type { Course } from '../types';
import type { AppTabId } from './OverviewHub';

interface GlobalCommandPaletteProps {
  open: boolean;
  courses: Course[];
  isAdmin: boolean;
  onClose: () => void;
  onNavigate: (tab: AppTabId) => void;
  onAskAssistant: (prompt: string) => void;
}

const NAV_ITEMS: Array<{ id: AppTabId; label: string; description: string }> = [
  { id: 'hub', label: 'الرئيسية', description: 'ملخص سريع ورحلتك التعليمية' },
  { id: 'chat', label: 'المساعد الذكي', description: 'اسأل، ناقش، أو تحدث صوتيًا' },
  { id: 'courses', label: 'الدورات', description: 'استكشف الشُعب والمسارات' },
  { id: 'study', label: 'الدراسة', description: 'مؤقت تركيز وملخصات' },
  { id: 'plan', label: 'دوراتي', description: 'طلباتك ودوراتك المحفوظة' },
  { id: 'profile', label: 'ملفي', description: 'معلومات حسابك وإنجازاتك' },
  { id: 'support', label: 'الدعم والاستفسارات', description: 'أرقام الدعم وطلب المساعدة' },
  { id: 'calendar', label: 'التقويم', description: 'المواعيد والتذكيرات الذكية' },
];

export const GlobalCommandPalette: React.FC<GlobalCommandPaletteProps> = ({
  open,
  courses,
  isAdmin,
  onClose,
  onNavigate,
  onAskAssistant,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const timer = window.setTimeout(() => inputRef.current?.focus(), 80);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  const filteredCourses = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return courses.slice(0, 4);
    return courses
      .filter((course) =>
        `${course.code} ${course.title} ${course.track_name}`.toLowerCase().includes(normalized),
      )
      .slice(0, 5);
  }, [courses, query]);

  const filteredNav = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const available = isAdmin
      ? NAV_ITEMS.filter((item) => item.id !== 'plan').concat([
          { id: 'students' as AppTabId, label: 'الطلاب', description: 'إدارة ملفات المتدربين' },
          { id: 'approvals' as AppTabId, label: 'الموافقات', description: 'اعتماد الطلبات والإيصالات' },
        ])
      : NAV_ITEMS;
    if (!normalized) return available.slice(0, 5);
    return available.filter((item) =>
      `${item.label} ${item.description}`.toLowerCase().includes(normalized),
    );
  }, [isAdmin, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center bg-[#181429]/55 px-4 pt-[12vh] backdrop-blur-md"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="البحث السريع والأوامر"
        className="w-full max-w-xl overflow-hidden rounded-[28px] border border-white/20 bg-[#F8F6FF]/92 shadow-[0_30px_90px_-30px_rgba(30,20,70,0.75)] backdrop-blur-2xl dark:bg-[#292742]/92"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-violet-200/50 px-4 py-3 dark:border-violet-300/15">
          <Search className="h-5 w-5 text-violet-600 dark:text-violet-200" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ابحث عن دورة، صفحة، أو اسأل Acadex..."
            className="min-h-[44px] flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-violet-200/50"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق البحث"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-100 text-violet-700 dark:bg-white/10 dark:text-violet-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[62vh] overflow-y-auto p-2">
          {filteredNav.length > 0 && (
            <section className="p-2">
              <div className="mb-2 flex items-center gap-2 px-2 text-[10px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-200">
                <Target className="h-3.5 w-3.5" />
                <span>انتقل بسرعة</span>
              </div>
              <div className="space-y-1">
                {filteredNav.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      onClose();
                    }}
                    className="group flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-right transition-colors hover:bg-violet-100/80 dark:hover:bg-white/10"
                  >
                    <span>
                      <span className="block text-sm font-bold text-slate-800 dark:text-white">{item.label}</span>
                      <span className="block text-[11px] text-slate-500 dark:text-violet-100/65">{item.description}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-violet-400 transition-transform group-hover:-translate-x-1" />
                  </button>
                ))}
              </div>
            </section>
          )}

          {filteredCourses.length > 0 && (
            <section className="border-t border-violet-200/50 p-2 dark:border-violet-300/15">
              <div className="mb-2 flex items-center gap-2 px-2 text-[10px] font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-200">
                <BookOpen className="h-3.5 w-3.5" />
                <span>دورات مقترحة</span>
              </div>
              {filteredCourses.map((course) => (
                <button
                  key={course.code}
                  type="button"
                  onClick={() => {
                    onNavigate('courses');
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-right hover:bg-cyan-100/70 dark:hover:bg-cyan-400/10"
                >
                  <span>
                    <span className="block text-sm font-bold text-slate-800 dark:text-white">{course.title}</span>
                    <span className="block text-[11px] text-slate-500 dark:text-violet-100/65">
                      {course.code} · {course.level} · {course.fee_jod} د.أ
                    </span>
                  </span>
                  <Clock3 className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
                </button>
              ))}
            </section>
          )}

          <section className="border-t border-violet-200/50 p-2 dark:border-violet-300/15">
            <button
              type="button"
              onClick={() => {
                onAskAssistant(query.trim() || 'ساعدني في اختيار أفضل دورة لي');
                onClose();
              }}
              className="flex w-full items-center gap-3 rounded-2xl bg-gradient-to-r from-violet-600 to-cyan-600 px-4 py-3 text-right text-white shadow-lg shadow-violet-600/20"
            >
              <Bot className="h-5 w-5" />
              <span>
                <span className="block text-sm font-bold">اسأل Acadex مباشرة</span>
                <span className="block text-[11px] text-violet-100">يفهم لغتك ويبحث في بيانات الأكاديمية</span>
              </span>
              <Sparkles className="mr-auto h-4 w-4 text-cyan-200" />
            </button>
          </section>
        </div>
      </div>
    </div>
  );
};
