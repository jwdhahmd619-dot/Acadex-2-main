import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  ChevronLeft,
  Flame,
  Gift,
  Play,
  Sparkles,
  Star,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import type { StudentJourney } from '../types';
import type { AppTabId } from './OverviewHub';

interface StudentEnergyTabProps {
  journey: StudentJourney;
  onNavigate: (tab: AppTabId) => void;
}

const DAILY_CHALLENGES = [
  'اقرأ مفهومًا واحدًا من دورة البرمجة وشرحه بكلماتك.',
  'راجع قائمة الدورات واحفظ الدورة الأقرب لهدفك.',
  'اسأل المساعد الذكي عن مهارة تريد تطويرها هذا الأسبوع.',
];

export const StudentEnergyTab: React.FC<StudentEnergyTabProps> = ({ journey, onNavigate }) => {
  const [challengeDone, setChallengeDone] = useState(false);
  const [surpriseIndex, setSurpriseIndex] = useState(0);
  const challengeIndex = new Date().getDate() % DAILY_CHALLENGES.length;
  const surpriseMessages = [
    'أنت أقرب من الأمس! خطوة صغيرة اليوم تصنع فرقًا كبيرًا.',
    'تعلمك ليس سباقًا مع غيرك؛ أنت تتنافس مع نسختك السابقة.',
    'ركّز لمدة 25 دقيقة، ثم خذ استراحة تستحقها.',
  ];

  const energy = useMemo(
    () => Math.min(100, 42 + journey.level * 8 + journey.savedCourses * 3),
    [journey.level, journey.savedCourses],
  );

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-[30px] border border-violet-300/25 bg-gradient-to-br from-[#3D3168] via-[#504171] to-[#176E78] p-5 text-white shadow-[0_28px_70px_-30px_rgba(76,29,149,0.68)] sm:p-7">
        <div aria-hidden="true" className="absolute -right-16 -top-20 h-52 w-52 rounded-full bg-fuchsia-300/20 blur-3xl" />
        <div aria-hidden="true" className="absolute -left-16 bottom-0 h-44 w-44 rounded-full bg-cyan-300/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-violet-100 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-cyan-200" />
              <span>مساحتك الخاصة</span>
            </div>
            <h1 className="text-2xl font-bold leading-tight sm:text-3xl">جاهز لطاقة تعلم جديدة؟ ✨</h1>
            <p className="text-xs leading-relaxed text-violet-100/85 sm:text-sm">
              مهمتك اليومية، تحدياتك، وتقدمك في مكان واحد صُمّم ليجعلك تستمتع بالرحلة.
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-[22px] border border-white/15 bg-white/10 p-3 backdrop-blur-xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-300 text-[#352B58] shadow-lg shadow-amber-900/20">
              <Zap className="h-6 w-6 fill-current" />
            </div>
            <div>
              <div className="text-[10px] text-violet-100/75">طاقة اليوم</div>
              <div className="text-xl font-bold tabular-nums">{energy}%</div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="acadex-soft-panel rounded-[26px] border p-5 lg:col-span-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-violet-700 dark:text-violet-200">
                <Target className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
                <span>مهمة اليوم</span>
              </div>
              <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">خذ خطوة واحدة نحو هدفك</h2>
            </div>
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-700 dark:bg-amber-400/15 dark:text-amber-200">
              +25 XP
            </span>
          </div>
          <p className="mt-4 rounded-2xl border border-violet-200/60 bg-white/50 p-4 text-sm leading-relaxed text-slate-700 dark:border-violet-300/15 dark:bg-white/5 dark:text-violet-100">
            {DAILY_CHALLENGES[challengeIndex]}
          </p>
          <button
            type="button"
            onClick={() => setChallengeDone((done) => !done)}
            className={`mt-4 min-h-[44px] w-full rounded-full text-sm font-bold transition-all ${
              challengeDone
                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                : 'bg-gradient-to-r from-violet-600 to-cyan-600 text-white shadow-lg shadow-violet-600/20 hover:brightness-110'
            }`}
          >
            <span className="flex items-center justify-center gap-2">
              {challengeDone ? <Check className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {challengeDone ? 'رائع! أكملت المهمة' : 'ابدأ المهمة'}
            </span>
          </button>
        </section>

        <section className="acadex-soft-panel rounded-[26px] border p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-fuchsia-600 dark:text-fuchsia-300" />
              <h2 className="font-bold text-slate-900 dark:text-white">إنجازاتك</h2>
            </div>
            <span className="text-xs font-bold text-violet-600 dark:text-violet-200">
              {journey.achievements.length}/{3}
            </span>
          </div>
          <div className="mt-4 space-y-2.5">
            {[0, 1, 2].map((index) => {
              const achievement = journey.achievements[index];
              return (
                <div
                  key={index}
                  className={`flex items-center gap-3 rounded-2xl border p-3 ${
                    achievement
                      ? 'border-violet-200/60 bg-violet-50/70 dark:border-violet-300/15 dark:bg-violet-400/10'
                      : 'border-slate-200/60 bg-slate-50/50 opacity-55 dark:border-white/10 dark:bg-white/5'
                  }`}
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 text-white">
                    {achievement ? <Trophy className="h-4 w-4" /> : <Star className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-slate-800 dark:text-white">
                      {achievement?.title || 'إنجاز مقفل'}
                    </div>
                    <div className="truncate text-[10px] text-slate-500 dark:text-violet-100/65">
                      {achievement?.description || 'أكمل خطوة جديدة لفتحه'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate('study')}
          className="group flex items-center justify-between rounded-[24px] border border-violet-200/60 bg-gradient-to-br from-violet-50/90 to-cyan-50/70 p-4 text-right shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg dark:border-violet-300/15 dark:from-violet-400/10 dark:to-cyan-400/10"
        >
          <span className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500 text-white">
              <BookOpen className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-sm font-bold text-slate-900 dark:text-white">جلسة تركيز</span>
              <span className="block text-[11px] text-slate-500 dark:text-violet-100/70">ابدأ 25 دقيقة الآن</span>
            </span>
          </span>
          <ChevronLeft className="h-4 w-4 text-violet-500 transition-transform group-hover:-translate-x-1" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('chat')}
          className="group flex items-center justify-between rounded-[24px] border border-cyan-200/60 bg-gradient-to-br from-cyan-50/90 to-violet-50/70 p-4 text-right shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg dark:border-cyan-300/15 dark:from-cyan-400/10 dark:to-violet-400/10"
        >
          <span className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-600 text-white">
              <Sparkles className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-sm font-bold text-slate-900 dark:text-white">اسأل المساعد</span>
              <span className="block text-[11px] text-slate-500 dark:text-violet-100/70">صوتًا أو كتابةً</span>
            </span>
          </span>
          <ChevronLeft className="h-4 w-4 text-cyan-600 transition-transform group-hover:-translate-x-1" />
        </button>

        <button
          type="button"
          onClick={() => setSurpriseIndex((index) => (index + 1) % surpriseMessages.length)}
          className="group rounded-[24px] border border-fuchsia-200/60 bg-gradient-to-br from-fuchsia-50/90 to-amber-50/70 p-4 text-right shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg dark:border-fuchsia-300/15 dark:from-fuchsia-400/10 dark:to-amber-400/10 sm:col-span-2 lg:col-span-1"
        >
          <span className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-fuchsia-500 text-white">
              <Gift className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-sm font-bold text-slate-900 dark:text-white">رسالة مفاجأة</span>
              <span className="block text-[11px] leading-relaxed text-slate-600 dark:text-violet-100/70">
                {surpriseMessages[surpriseIndex]}
              </span>
            </span>
          </span>
        </button>
      </section>
    </div>
  );
};
