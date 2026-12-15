import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Clock, Heart, PlayCircle, Plus, Search, Send, Trash2 } from 'lucide-react';
import type { Approval, Enrollment, JoinedSection, Student } from '../types';
import type { AppTabId } from './OverviewHub';
import campusBannerImg from '../assets/images/academy_campus_banner_1797185751579.jpg';
import codingLabImg from '../assets/images/programming_coding_lab_1797189375226.jpg';
import heroImg from '../assets/images/academy_login_hero_1797185750949.jpg';
import loginBgImg from '../assets/images/programming_login_bg_1797189375602.jpg';

const COURSE_THUMBS = [codingLabImg, heroImg, campusBannerImg, loginBgImg];
const YOUTUBE_PROGRAMMING_URL = 'https://www.youtube.com/?app=desktop&hl=ar';

interface CoursesTabProps {
  sections: JoinedSection[];
  students?: Student[];
  approvals?: Approval[];
  enrollments?: Enrollment[];
  savedCourses?: string[];
  onToggleSaveCourse?: (code: string) => Promise<void>;
  viewMode?: 'grid' | 'table' | 'chart';
  savedOnly?: boolean;
  onResetSavedOnly?: () => void;
  selectedStudentCode?: string;
  onChangeStudentCode?: (code: string) => void;
  isAdmin: boolean;
  onAddCourse: (payload: Record<string, unknown>) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onDeleteSection?: (sectionId: number) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onSubmitApproval?: (payload: {
    student_code: string;
    section_id: number;
    note?: string;
  }) => Promise<{ ok: boolean; error?: string; message?: string; approval_id?: number }>;
  onNavigate?: (tab: AppTabId) => void;
}

export const CoursesTab: React.FC<CoursesTabProps> = ({
  sections,
  students = [],
  approvals = [],
  enrollments = [],
  savedCourses = [],
  onToggleSaveCourse,
  viewMode = 'grid',
  savedOnly = false,
  onResetSavedOnly,
  selectedStudentCode = 'STU-101',
  onChangeStudentCode,
  isAdmin,
  onAddCourse,
  onDeleteSection,
  onSubmitApproval,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [trackFilter, setTrackFilter] = useState('الكل');
  const [modeFilter, setModeFilter] = useState('الكل');
  const [showAddForm, setShowAddForm] = useState(false);
  const [bannerFailed, setBannerFailed] = useState(false);

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [trackName, setTrackName] = useState('قواعد البيانات والبيانات');
  const [weeks, setWeeks] = useState(6);
  const [level, setLevel] = useState('مبتدئ');
  const [fee, setFee] = useState(75);
  const [instructor, setInstructor] = useState('مجهول');
  const [mode, setMode] = useState('حضوري');
  const [sectionName, setSectionName] = useState('شعبة مسائية A');
  const [daysTime, setDaysTime] = useState('أحد وثلاثاء | 18:00 - 20:00');
  const [room, setRoom] = useState('مختبر التدريب 1');
  const [totalSeats, setTotalSeats] = useState(30);
  const [formFeedback, setFormFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [requestingSectionId, setRequestingSectionId] = useState<number | null>(null);
  const [requestBanner, setRequestBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const studentCodes = useMemo(
    () => Array.from(new Set(['STU-101', 'STU-102', 'STU-103', 'STU-104', ...students.map((s) => s.student_code)])),
    [students],
  );

  const handleRequestSeat = async (sectionId: number) => {
    if (!onSubmitApproval) return;
    setRequestBanner(null);
    setRequestingSectionId(sectionId);
    const res = await onSubmitApproval({
      student_code: selectedStudentCode,
      section_id: sectionId,
    });
    setRequestingSectionId(null);
    if (res.ok) {
      setRequestBanner({
        type: 'ok',
        text: res.message || `تم رفع طلب التسجيل للشعبة #${sectionId} إلى الإدارة.`,
      });
    } else {
      setRequestBanner({
        type: 'err',
        text: res.error || 'تعذر إرسال طلب التسجيل.',
      });
    }
  };

  const trackOptions = useMemo(() => {
    const unique = Array.from(new Set(sections.map((s) => s.track_name).filter(Boolean))).sort();
    return ['الكل', ...unique];
  }, [sections]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sections.filter((row) => {
      if (savedOnly && !savedCourses.includes(row.course_code)) return false;
      if (trackFilter !== 'الكل' && row.track_name !== trackFilter) return false;
      if (modeFilter !== 'الكل' && !row.training_mode.includes(modeFilter)) return false;
      if (q) {
        const hay = `${row.course_code} ${row.course_title} ${row.section_name} ${row.instructor} ${row.track_name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sections, savedOnly, savedCourses, trackFilter, modeFilter, searchQuery]);

  const maxSeats = useMemo(
    () => Math.max(1, ...filtered.map((s) => Math.max(s.total_seats, s.available_seats))),
    [filtered],
  );

  const totalAvailable = useMemo(
    () => filtered.reduce((acc, s) => acc + s.available_seats, 0),
    [filtered],
  );

  const totalAllSeats = useMemo(
    () => filtered.reduce((acc, s) => acc + s.total_seats, 0),
    [filtered],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormFeedback(null);
    if (!code.trim() || !title.trim()) {
      setFormFeedback({ type: 'err', text: 'أدخل رمز الدورة واسمها.' });
      return;
    }
    setSubmitting(true);
    const safeWeeks = Number.isFinite(weeks) && weeks >= 1 ? Math.round(weeks) : 6;
    const safeFee = Number.isFinite(fee) && fee >= 0 ? fee : 0;
    const safeSeats = Number.isFinite(totalSeats) && totalSeats >= 1 ? Math.round(totalSeats) : 30;
    const res = await onAddCourse({
      code: code.trim(),
      title: title.trim(),
      track_name: trackName,
      duration_weeks: safeWeeks,
      level,
      fee_jod: safeFee,
      instructor,
      training_mode: mode,
      section_name: sectionName,
      days_time: daysTime,
      room,
      total_seats: safeSeats,
    });
    setSubmitting(false);
    if (res.ok) {
      setFormFeedback({ type: 'ok', text: res.message || 'تمت إضافة الدورة والشعبة بنجاح.' });
      setCode('');
      setTitle('');
    } else {
      setFormFeedback({ type: 'err', text: res.error || 'تعذرت إضافة الدورة.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner with Deep Cobalt Scrim */}
      <div className="relative rounded-3xl overflow-hidden border border-blue-400/30 h-44 sm:h-48 shadow-[0_20px_50px_-14px_rgba(3,16,56,0.75)]">
        {!bannerFailed ? (
          <img
            src={campusBannerImg}
            alt="مختبرات التدريب في الأكاديمية"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#041742] via-[#092F82] to-[#1354D1] flex items-center justify-center">
            <BookOpen className="w-14 h-14 text-blue-200/35" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#031233]/95 via-[#07266B]/70 to-[#1354D1]/25" />
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#60A5FA] tabular-nums">
              دليل الدورات المعتمد · {filtered.length} شُعب معروضة · {totalAvailable} مقعد متاح
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-white [text-wrap:balance]">
              الدورات والشُعب التدريبية المتاحة
            </h2>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="min-h-[42px] px-5 py-2 rounded-full bg-[#EEF5FF] text-[#062266] hover:bg-[#DCEBFF] text-xs font-bold transition-all duration-150 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span>{showAddForm ? 'إخفاء نموذج الإضافة' : 'إضافة دورة وشعبة'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Admin Add Form (Collapsible Sapphire Glass Card) */}
      {isAdmin && showAddForm && (
        <div className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 sm:p-6 space-y-4 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            إضافة دورة وشعبة تدريبية جديدة
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">رمز الدورة (مثال: DB-401)</label>
                <input type="text" value={code} onChange={(e) => setCode(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm font-mono focus:outline-none focus:border-[#2B82FF]" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">اسم الدورة</label>
                <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">المسار التدريبي</label>
                <select value={trackName} onChange={(e) => setTrackName(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]">
                  <option value="قواعد البيانات والبيانات">قواعد البيانات والبيانات</option>
                  <option value="هندسة البرمجيات والويب">هندسة البرمجيات والويب</option>
                  <option value="الذكاء الاصطناعي والبيانات">الذكاء الاصطناعي والبيانات</option>
                  <option value="الشبكات والأمن السيبراني">الشبكات والأمن السيبراني</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">مدة الدورة (أسابيع)</label>
                <input type="number" min={1} max={24} value={weeks} onChange={(e) => setWeeks(Number(e.target.value))} className="w-full min-h-[40px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm tabular-nums focus:outline-none focus:border-[#2B82FF]" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">المستوى</label>
                <select value={level} onChange={(e) => setLevel(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]">
                  <option value="مبتدئ">مبتدئ</option>
                  <option value="متوسط">متوسط</option>
                  <option value="متقدم">متقدم</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">رسوم الدورة (د.أ)</label>
                <input type="number" min={0} step={5} value={fee} onChange={(e) => setFee(Number(e.target.value))} className="w-full min-h-[40px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm tabular-nums focus:outline-none focus:border-[#2B82FF]" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">اسم المدرب</label>
                <input type="text" value={instructor} onChange={(e) => setInstructor(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">نمط التدريب</label>
                <select value={mode} onChange={(e) => setMode(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]">
                  <option value="حضوري">حضوري</option>
                  <option value="أونلاين">أونلاين</option>
                  <option value="مدمج">مدمج</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">اسم الشعبة</label>
                <input type="text" value={sectionName} onChange={(e) => setSectionName(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">الأيام والوقت</label>
                <input type="text" value={daysTime} onChange={(e) => setDaysTime(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">القاعة / المنصة</label>
                <input type="text" value={room} onChange={(e) => setRoom(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">إجمالي المقاعد</label>
                <input type="number" min={5} step={5} value={totalSeats} onChange={(e) => setTotalSeats(Number(e.target.value))} className="w-full min-h-[40px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm tabular-nums focus:outline-none focus:border-[#2B82FF]" />
              </div>
            </div>

            {formFeedback && (
              <div
                className={`rounded-2xl px-4 py-2.5 text-sm border ${
                  formFeedback.type === 'ok'
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-red-50 dark:bg-red-950/50 border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-300'
                }`}
              >
                {formFeedback.text}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] px-6 py-2 rounded-full bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] hover:brightness-110 text-white text-sm font-bold transition-all duration-150 cursor-pointer shadow-sm"
            >
              حفظ وإضافة الدورة
            </button>
          </form>
        </div>
      )}

      {/* Search & Filters */}
      <div className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-4 shadow-sm">
        <div className={`grid grid-cols-1 ${!isAdmin ? 'sm:grid-cols-4' : 'sm:grid-cols-3'} gap-3`}>
          {!isAdmin && (
            <div className="space-y-1">
              <label htmlFor="courses-student-code" className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">
                التقديم بكود المتدرب
              </label>
              <select
                id="courses-student-code"
                value={selectedStudentCode}
                onChange={(e) => onChangeStudentCode?.(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm font-mono font-semibold text-[#1565FF] dark:text-[#60A5FA] focus:outline-none focus:border-[#2B82FF]"
              >
                {studentCodes.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="space-y-1">
            <label htmlFor="course-search" className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">
              بحث في الدورات
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 dark:text-blue-200/70 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="course-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="اسم الدورة، الرمز، أو المدرب"
                className="w-full min-h-[42px] pr-10 pl-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="track-filter" className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">
              المسار التدريبي
            </label>
            <select
              id="track-filter"
              value={trackFilter}
              onChange={(e) => setTrackFilter(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]"
            >
              {trackOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="mode-filter" className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">
              نمط التدريب
            </label>
            <select
              id="mode-filter"
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]"
            >
              {['الكل', 'حضوري', 'أونلاين', 'مدمج'].map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {requestBanner && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs sm:text-sm border flex flex-wrap items-center justify-between gap-3 ${
            requestBanner.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-200'
              : 'bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-200'
          }`}
        >
          <span>{requestBanner.text}</span>
          {requestBanner.type === 'ok' && onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('plan')}
              className="px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
            >
              متابعة طلباتي
            </button>
          )}
        </div>
      )}

      {/* Empty State */}
      {filtered.length === 0 && (
        <div className="rounded-3xl border border-dashed border-blue-300/80 dark:border-blue-300/25 bg-[#E5F0FF]/90 dark:bg-[#0A2363]/75 backdrop-blur-md p-8 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700 dark:text-blue-100">
            لا توجد دورات مطابقة لخيارات البحث الحالية.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setTrackFilter('الكل');
              setModeFilter('الكل');
              onResetSavedOnly?.();
            }}
            className="text-xs font-semibold text-[#1565FF] dark:text-[#60A5FA] hover:underline cursor-pointer"
          >
            إعادة تعيين التصفية
          </button>
        </div>
      )}

      {/* Grid View (FitRise Explore Photographic Top Scrim + Sapphire Glass) */}
      {filtered.length > 0 && viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((s, idx) => {
            const pct = Math.min(100, Math.round((s.available_seats / Math.max(1, s.total_seats)) * 100));
            const thumb = COURSE_THUMBS[idx % COURSE_THUMBS.length];
            return (
              <article
                key={s.section_id}
                className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl overflow-hidden flex flex-col justify-between shadow-sm hover:border-[#2B82FF] dark:hover:border-blue-300/45 transition-all duration-150"
              >
                <div className="relative h-28 bg-[#041438]">
                  <img
                    src={thumb}
                    alt={s.course_title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#031233]/95 via-[#07266B]/45 to-transparent" />
                  <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] font-bold text-[#60A5FA]">
                        {s.course_code}
                      </span>
                      <h3 className="text-sm font-bold text-white leading-snug line-clamp-1">
                        {s.course_title}
                      </h3>
                    </div>
                    <span className="text-[11px] text-blue-100/90 whitespace-nowrap shrink-0 tabular-nums">
                      {s.level} · {s.duration_weeks} أسابيع
                    </span>
                  </div>
                </div>

                <div className="p-4 sm:p-5 space-y-3 text-xs flex-1 flex flex-col justify-between">
                  <div className="space-y-1 text-slate-700 dark:text-blue-100/90">
                    <div className="font-bold text-slate-900 dark:text-white">{s.section_name}</div>
                    <div className="text-slate-500 dark:text-blue-200/75">
                      {s.track_name} · {s.training_mode}
                    </div>
                    <div className="text-slate-500 dark:text-blue-200/75">
                      {s.days_time} · {s.room}
                    </div>
                    <div className="text-slate-500 dark:text-blue-200/75">
                      المدرب: {s.instructor} · {s.certificate_type}
                    </div>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-blue-200/70 dark:border-blue-400/15">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-blue-200/75">المقاعد المتاحة</span>
                        <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                          {s.available_seats} / {s.total_seats}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#CFE2FF] dark:bg-[#04112E] overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#2B82FF] to-[#60A5FA] rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 gap-2">
                      <span className="text-xs text-slate-500 dark:text-blue-200/70 tabular-nums">
                        شعبة #{s.section_id}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {s.track_name.includes('البرمجيات') && (
                          <a
                            href={YOUTUBE_PROGRAMMING_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 hover:bg-rose-600 hover:text-white text-[11px] font-semibold transition-colors"
                          >
                            <PlayCircle className="w-3.5 h-3.5" />
                            <span>فيديوهات البرمجة</span>
                          </a>
                        )}
                        <span className="text-base font-bold text-[#1565FF] dark:text-[#60A5FA] tabular-nums">
                          {s.fee_jod} د.أ
                        </span>
                        {onToggleSaveCourse && (
                          <button
                            type="button"
                            onClick={() => onToggleSaveCourse(s.course_code)}
                            title={savedCourses.includes(s.course_code) ? 'حذف من المحفوظات' : 'حفظ الدورة'}
                            aria-label={savedCourses.includes(s.course_code) ? 'حذف من المحفوظات' : 'حفظ الدورة'}
                            className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                              savedCourses.includes(s.course_code)
                                ? 'text-rose-500 bg-rose-50 dark:bg-rose-500/20'
                                : 'text-slate-400 dark:text-blue-200/60 hover:text-rose-500'
                            }`}
                          >
                            <Heart className={`w-4 h-4 ${savedCourses.includes(s.course_code) ? 'fill-current' : ''}`} />
                          </button>
                        )}
                        {isAdmin && onDeleteSection && (
                          <button
                            type="button"
                            onClick={() => onDeleteSection(s.section_id)}
                            title="حذف الدورة والشعبة"
                            aria-label={`حذف الشعبة #${s.section_id}`}
                            className="p-1.5 rounded-full text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/20 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {!isAdmin && onSubmitApproval && (() => {
                      const hasPending = approvals.some(
                        (a) =>
                          a.student_code === selectedStudentCode &&
                          a.section_id === s.section_id &&
                          a.status === 'PENDING',
                      );
                      const isEnrolled = enrollments.some(
                        (e) =>
                          e.student_code === selectedStudentCode &&
                          e.section_id === s.section_id,
                      );
                      if (isEnrolled) {
                        return (
                          <div className="w-full min-h-[38px] px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-300/70 dark:border-emerald-400/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>معتمد ومسجل</span>
                          </div>
                        );
                      }
                      if (hasPending) {
                        return (
                          <div className="w-full min-h-[38px] px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-300/70 dark:border-amber-400/30 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            <span>تم الإرسال — بانتظار الإدارة</span>
                          </div>
                        );
                      }
                      return (
                        <button
                          type="button"
                          disabled={s.available_seats <= 0 || requestingSectionId === s.section_id}
                          onClick={() => handleRequestSeat(s.section_id)}
                          className="w-full min-h-[38px] px-4 py-1.5 rounded-full bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] hover:brightness-110 disabled:opacity-45 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>
                            {s.available_seats <= 0
                              ? 'لا توجد مقاعد'
                              : requestingSectionId === s.section_id
                              ? 'جاري إرسال الطلب...'
                              : 'تقديم طلب تسجيل'}
                          </span>
                        </button>
                      );
                    })()}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full Precision Table View */}
      {filtered.length > 0 && viewMode === 'table' && (
        <div className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs whitespace-nowrap">
              <thead className="bg-[#DCEBFF] dark:bg-[#05143B]/90 text-slate-700 dark:text-blue-200 border-b border-blue-300/70 dark:border-blue-400/20">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">رقم الشعبة</th>
                  <th className="px-4 py-3.5 font-semibold">رمز الدورة</th>
                  <th className="px-4 py-3.5 font-semibold">اسم الدورة</th>
                  <th className="px-4 py-3.5 font-semibold">المسار التدريبي</th>
                  <th className="px-4 py-3.5 font-semibold">المدة (أسابيع)</th>
                  <th className="px-4 py-3.5 font-semibold">المستوى</th>
                  <th className="px-4 py-3.5 font-semibold">الرسوم (د.أ)</th>
                  <th className="px-4 py-3.5 font-semibold">الشهادة</th>
                  <th className="px-4 py-3.5 font-semibold">اسم الشعبة</th>
                  <th className="px-4 py-3.5 font-semibold">المدرب</th>
                  <th className="px-4 py-3.5 font-semibold">نمط التدريب</th>
                  <th className="px-4 py-3.5 font-semibold">الأيام والوقت</th>
                  <th className="px-4 py-3.5 font-semibold">القاعة / المنصة</th>
                  <th className="px-4 py-3.5 font-semibold">المتاح</th>
                  <th className="px-4 py-3.5 font-semibold">الإجمالي</th>
                  <th className="px-4 py-3.5 font-semibold">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-200/70 dark:divide-blue-400/15 tabular-nums">
                {filtered.map((s) => {
                  const hasPending = approvals.some(
                    (a) =>
                      a.student_code === selectedStudentCode &&
                      a.section_id === s.section_id &&
                      a.status === 'PENDING',
                  );
                  const isEnrolled = enrollments.some(
                    (e) =>
                      e.student_code === selectedStudentCode &&
                      e.section_id === s.section_id,
                  );
                  const isSaved = savedCourses.includes(s.course_code);
                  return (
                  <tr key={s.section_id} className="hover:bg-[#DCEBFF]/60 dark:hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3 text-slate-500 dark:text-blue-200/70">#{s.section_id}</td>
                    <td className="px-4 py-3 font-mono font-bold text-[#1565FF] dark:text-[#60A5FA]">{s.course_code}</td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{s.course_title}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-blue-100/80">{s.track_name}</td>
                    <td className="px-4 py-3">{s.duration_weeks}</td>
                    <td className="px-4 py-3">{s.level}</td>
                    <td className="px-4 py-3 font-semibold">{s.fee_jod}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-blue-100/80">{s.certificate_type}</td>
                    <td className="px-4 py-3">{s.section_name}</td>
                    <td className="px-4 py-3">{s.instructor}</td>
                    <td className="px-4 py-3">{s.training_mode}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-blue-100/80">{s.days_time}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-blue-100/80">{s.room}</td>
                    <td className="px-4 py-3 font-bold text-[#1565FF] dark:text-[#60A5FA]">{s.available_seats}</td>
                    <td className="px-4 py-3">{s.total_seats}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {!isAdmin && onSubmitApproval && (
                          isEnrolled ? (
                            <span className="text-emerald-600 dark:text-emerald-300 font-bold">معتمد</span>
                          ) : hasPending ? (
                            <span className="text-amber-600 dark:text-amber-300 font-bold">بانتظار الإدارة</span>
                          ) : (
                            <button
                              type="button"
                              disabled={s.available_seats <= 0 || requestingSectionId === s.section_id}
                              onClick={() => handleRequestSeat(s.section_id)}
                              className="px-3 py-1.5 rounded-full bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] disabled:opacity-45 text-white font-semibold cursor-pointer"
                            >
                              {requestingSectionId === s.section_id ? 'جاري الإرسال...' : 'تقديم طلب'}
                            </button>
                          )
                        )}
                        {onToggleSaveCourse && (
                          <button
                            type="button"
                            onClick={() => onToggleSaveCourse(s.course_code)}
                            title={isSaved ? 'حذف من المحفوظات' : 'حفظ الدورة'}
                            className={`p-1.5 rounded-full cursor-pointer ${
                              isSaved
                                ? 'text-rose-500 bg-rose-50 dark:bg-rose-500/20'
                                : 'text-slate-400 hover:text-rose-500'
                            }`}
                          >
                            <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                          </button>
                        )}
                        {isAdmin && onDeleteSection && (
                          <button
                            type="button"
                            onClick={() => onDeleteSection(s.section_id)}
                            title="حذف الشعبة"
                            className="p-1.5 rounded-full text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/20 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Capacity Chart View */}
      {filtered.length > 0 && viewMode === 'chart' && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 sm:p-6 space-y-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-blue-200/75">
                  المقاعد المتاحة مقابل إجمالي السعة
                </div>
                <div className="flex items-baseline gap-2 mt-0.5 tabular-nums">
                  <span className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                    {totalAvailable}
                  </span>
                  <span className="text-xs font-semibold text-[#1565FF] dark:text-[#60A5FA]">
                    مقعد متاح من أصل {totalAllSeats}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-blue-100/80">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-gradient-to-tr from-[#0E53D6] to-[#60A5FA] inline-block" />
                  المقاعد المتاحة
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#CFE2FF] dark:bg-[#04112E] inline-block border border-blue-300 dark:border-blue-400/25" />
                  السعة الكلية
                </span>
              </div>
            </div>

            <div className="overflow-x-auto pb-2">
              <div className="flex items-end gap-3 sm:gap-4 min-w-max h-48 pt-4 px-1">
                {filtered.map((item) => {
                  const availPct = Math.round((item.available_seats / maxSeats) * 100);
                  const totalPct = Math.round((item.total_seats / maxSeats) * 100);
                  const isHighAvailability = item.available_seats >= item.total_seats * 0.5;
                  return (
                    <div
                      key={item.section_id}
                      className="flex flex-col items-center gap-2 w-14 sm:w-16 shrink-0 h-full justify-end"
                      title={`${item.course_code} - ${item.section_name}: ${item.available_seats}/${item.total_seats}`}
                    >
                      <span className="text-[11px] font-bold text-slate-700 dark:text-white tabular-nums">
                        {item.available_seats}
                      </span>
                      <div className="w-10 sm:w-12 h-28 rounded-2xl bg-[#DCEBFF] dark:bg-[#04112E] border border-blue-300/60 dark:border-blue-400/15 relative flex items-end p-1 overflow-hidden">
                        <div
                          className="absolute inset-x-1 bottom-1 rounded-xl bg-[#B8D4FF] dark:bg-blue-900/40"
                          style={{ height: `${Math.max(10, totalPct)}%` }}
                        />
                        <div
                          className={`relative z-10 w-full rounded-xl transition-all duration-500 ${
                            isHighAvailability
                              ? 'bg-gradient-to-t from-[#0E53D6] via-[#2B82FF] to-[#60A5FA] shadow-sm shadow-blue-500/40'
                              : 'bg-gradient-to-t from-[#0A3594] to-[#2B82FF]'
                          }`}
                          style={{ height: `${Math.max(8, availPct)}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono font-semibold text-slate-500 dark:text-blue-200/75 truncate max-w-full">
                        {item.course_code}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 space-y-3 shadow-sm tabular-nums">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              تفاصيل سعة الشُعب التدريبية
            </h3>
            <div className="space-y-3">
              {filtered.map((item) => {
                const availPct = Math.round((item.available_seats / maxSeats) * 100);
                return (
                  <div key={item.section_id} className="grid grid-cols-1 md:grid-cols-12 items-center gap-2 text-xs">
                    <div className="md:col-span-4 truncate text-slate-700 dark:text-blue-100 font-medium" title={item.section_name}>
                      <span className="font-mono font-bold text-[#1565FF] dark:text-[#60A5FA]">{item.course_code}</span> · {item.section_name}
                    </div>
                    <div className="md:col-span-8 flex items-center gap-3">
                      <div className="flex-1 h-2.5 bg-[#CFE2FF] dark:bg-[#04112E] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#0E53D6] via-[#2B82FF] to-[#60A5FA] rounded-full"
                          style={{ width: `${availPct}%` }}
                        />
                      </div>
                      <span className="w-16 text-left font-bold text-slate-700 dark:text-white">
                        {item.available_seats} / {item.total_seats}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
