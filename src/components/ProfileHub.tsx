import React from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Mail,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  User,
  Zap,
} from 'lucide-react';
import type {
  Approval,
  Enrollment,
  Student,
  StudentJourney,
  UserSession,
} from '../types';

interface ProfileHubProps {
  user: UserSession;
  isAdmin: boolean;
  student?: Student;
  journey?: StudentJourney;
  approvals: Approval[];
  enrollments: Enrollment[];
}

export const ProfileHub: React.FC<ProfileHubProps> = ({
  user,
  isAdmin,
  student,
  journey,
  approvals,
  enrollments,
}) => {
  const initials = isAdmin ? 'AD' : student?.display_label?.slice(0, 2) || 'ST';
  const profileItems = isAdmin
    ? [
        { label: 'الاسم المستخدم', value: user.username },
        { label: 'الدور', value: 'مسؤول الأكاديمية' },
        { label: 'البريد', value: user.email },
        { label: 'صلاحية الوصول', value: 'إدارة كاملة' },
      ]
    : [
        { label: 'كود المتدرب', value: student?.student_code || user.studentCode || '—' },
        { label: 'التخصص', value: student?.academic_track || 'غير محدد' },
        { label: 'الفئة', value: student?.student_category || 'متدرب' },
        { label: 'البريد', value: user.email },
      ];

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-[32px] border border-violet-300/25 bg-gradient-to-br from-[#463678] via-[#574878] to-[#176C78] p-6 text-white shadow-[0_30px_80px_-34px_rgba(76,29,149,0.72)] sm:p-8">
        <div aria-hidden="true" className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-fuchsia-300/20 blur-3xl" />
        <div aria-hidden="true" className="absolute -left-20 bottom-0 h-52 w-52 rounded-full bg-cyan-300/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-[26px] border border-white/25 bg-white/12 text-xl font-bold shadow-xl backdrop-blur-xl">
              {initials}
              <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#504171] bg-emerald-400 text-[#193B39]">
                <CheckCircle2 className="h-4 w-4" />
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2 text-[11px] font-semibold text-violet-100">
                <Sparkles className="h-3.5 w-3.5 text-cyan-200" />
                <span>{isAdmin ? 'هوية الإدارة' : 'بطاقة المتدرب الذكية'}</span>
              </div>
              <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
                {isAdmin ? 'مسؤول Acadex' : student?.display_label || user.username}
              </h1>
              <p className="mt-1 text-xs text-violet-100/80">
                {isAdmin ? 'تحكم آمن، رؤية كاملة، وقرار أسرع.' : `مستوى ${journey?.level ?? 1} • ${journey?.xp ?? 0} نقطة خبرة`}
              </p>
            </div>
          </div>
          <div className="rounded-[22px] border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-violet-100">
              {isAdmin ? <ShieldCheck className="h-4 w-4 text-cyan-200" /> : <Zap className="h-4 w-4 text-amber-200" />}
              <span>{isAdmin ? 'حالة الحساب' : 'طاقة التعلم'}</span>
            </div>
            <div className="mt-1 text-lg font-bold">{isAdmin ? 'موثّق وآمن' : `${Math.min(100, 45 + (journey?.level ?? 1) * 8)}%`}</div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="acadex-soft-panel rounded-[28px] border p-5 lg:col-span-7">
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-violet-600 dark:text-violet-200" />
            <h2 className="font-bold text-slate-900 dark:text-white">معلومات الحساب</h2>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {profileItems.map((item) => (
              <div key={item.label} className="rounded-2xl border border-violet-200/60 bg-white/55 p-4 dark:border-violet-300/15 dark:bg-white/5">
                <div className="text-[10px] font-semibold text-slate-500 dark:text-violet-100/65">{item.label}</div>
                <div className="mt-1 break-all text-sm font-bold text-slate-900 dark:text-white">{item.value}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="acadex-soft-panel rounded-[28px] border p-5 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-500" />
            <h2 className="font-bold text-slate-900 dark:text-white">{isAdmin ? 'ملخص الإدارة' : 'إنجازاتك'}</h2>
          </div>
          <div className="mt-4 space-y-3">
            {isAdmin ? (
              <>
                <div className="flex items-center justify-between rounded-2xl bg-violet-50/70 p-3 dark:bg-violet-400/10">
                  <span className="text-xs text-slate-600 dark:text-violet-100/70">الطلبات المعلقة</span>
                  <span className="font-bold text-violet-700 dark:text-violet-200">{approvals.filter((a) => a.status === 'PENDING').length}</span>
                </div>
                <div className="flex items-center justify-between rounded-2xl bg-cyan-50/70 p-3 dark:bg-cyan-400/10">
                  <span className="text-xs text-slate-600 dark:text-violet-100/70">التسجيلات المعتمدة</span>
                  <span className="font-bold text-cyan-700 dark:text-cyan-200">{enrollments.length}</span>
                </div>
              </>
            ) : (
              (journey?.achievements || []).slice(0, 3).map((achievement) => (
                <div key={achievement.id} className="flex items-center gap-3 rounded-2xl border border-violet-200/60 bg-violet-50/70 p-3 dark:border-violet-300/15 dark:bg-violet-400/10">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 text-white">
                    <Award className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">{achievement.title}</div>
                    <div className="text-[10px] text-slate-500 dark:text-violet-100/65">{achievement.description}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {!isAdmin && student && (
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'نسبة الالتزام', value: `${student.attendance_rate}%`, icon: <Clock3 className="h-4 w-4" /> },
            { label: 'الواجبات', value: `${student.completed_assignments}/${student.total_assignments}`, icon: <BookOpen className="h-4 w-4" /> },
            { label: 'المستوى التدريبي', value: student.track_or_major, icon: <Target className="h-4 w-4" /> },
            { label: 'حالة الدفع', value: student.payment_status, icon: <GraduationCap className="h-4 w-4" /> },
          ].map((item) => (
            <div key={item.label} className="acadex-soft-panel rounded-[22px] border p-4">
              <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-500 dark:text-violet-100/65">
                <span className="text-violet-600 dark:text-violet-200">{item.icon}</span>
                <span>{item.label}</span>
              </div>
              <div className="mt-2 text-sm font-bold text-slate-900 dark:text-white">{item.value}</div>
            </div>
          ))}
        </section>
      )}

      <div className="flex items-center gap-2 rounded-2xl border border-cyan-200/60 bg-cyan-50/70 px-4 py-3 text-xs text-cyan-800 dark:border-cyan-300/15 dark:bg-cyan-400/10 dark:text-cyan-100">
        <Mail className="h-4 w-4" />
        <span>بياناتك محمية حسب صلاحيات حسابك ولا تظهر لأي مستخدم آخر.</span>
      </div>
    </div>
  );
};
