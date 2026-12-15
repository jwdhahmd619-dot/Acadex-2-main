import React from 'react';
import { Flame, Sparkles, Target, Trophy, Zap } from 'lucide-react';
import type { StudentJourney } from '../types';

interface StudentJourneyCardProps {
  journey: StudentJourney;
}

export const StudentJourneyCard: React.FC<StudentJourneyCardProps> = ({ journey }) => {
  const nextAchievement = journey.achievements[0];

  return (
    <section className="acadex-journey relative overflow-hidden rounded-[28px] border border-violet-300/30 bg-gradient-to-l from-[#3D3168] via-[#514273] to-[#166D78] p-5 text-white shadow-[0_24px_60px_-28px_rgba(76,29,149,0.62)] sm:p-6">
      <div aria-hidden="true" className="absolute -left-12 -top-14 h-44 w-44 rounded-full bg-cyan-300/20 blur-3xl" />
      <div aria-hidden="true" className="absolute right-10 bottom-0 h-32 w-32 rounded-full bg-fuchsia-300/15 blur-3xl" />

      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-violet-100">
            <Sparkles className="h-4 w-4 text-cyan-200" />
            <span>رحلتك التعليمية اليوم</span>
          </div>
          <h1 className="text-xl font-bold leading-snug sm:text-2xl">
            أهلاً {journey.displayName} 👋
          </h1>
          <p className="max-w-xl text-xs leading-relaxed text-violet-100/85 sm:text-sm">
            كل خطوة صغيرة تقرّبك من هدفك. خذ لحظة تفتخر بتقدمك، ثم أكمل من حيث توقفت.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-[22px] border border-white/20 bg-white/10 backdrop-blur-xl">
            <Trophy className="h-7 w-7 text-amber-200" />
            <span className="absolute -bottom-2 rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-bold text-[#302b50]">
              Lv.{journey.level}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-semibold text-violet-100">تقدم المستوى</span>
              <span className="font-mono font-bold text-cyan-100">
                {journey.xp}/{journey.nextLevelXp} XP
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/20">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-300 via-fuchsia-300 to-cyan-300 transition-[width] duration-700"
                style={{ width: `${journey.levelProgress}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-violet-100/75">
              {nextAchievement
                ? `إنجاز قريب: ${nextAchievement.title}`
                : 'ابدأ بحفظ دورة لتفتح إنجازك الأول.'}
            </p>
          </div>
        </div>
      </div>

      <div className="relative mt-5 grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-white/10 bg-white/10 p-3 backdrop-blur-md">
          <div className="flex items-center gap-1.5 text-[10px] text-violet-100/80">
            <Zap className="h-3.5 w-3.5 text-cyan-200" />
            <span>دورات نشطة</span>
          </div>
          <div className="mt-1 text-lg font-bold tabular-nums">{journey.activeCourses}</div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/10 p-3 backdrop-blur-md">
          <div className="flex items-center gap-1.5 text-[10px] text-violet-100/80">
            <Target className="h-3.5 w-3.5 text-fuchsia-200" />
            <span>طلبات معلقة</span>
          </div>
          <div className="mt-1 text-lg font-bold tabular-nums">{journey.pendingRequests}</div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/10 p-3 backdrop-blur-md">
          <div className="flex items-center gap-1.5 text-[10px] text-violet-100/80">
            <Flame className="h-3.5 w-3.5 text-amber-200" />
            <span>محفوظاتك</span>
          </div>
          <div className="mt-1 text-lg font-bold tabular-nums">{journey.savedCourses}</div>
        </div>
      </div>
    </section>
  );
};
