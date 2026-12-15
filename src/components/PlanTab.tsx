import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ClipboardList,
  Clock,
  FileDown,
  GraduationCap,
  Heart,
  PlusCircle,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { Approval, Course, Enrollment, JoinedSection, Student } from '../types';

interface PlanTabProps {
  courses?: Course[];
  savedCourses?: string[];
  onToggleSaveCourse?: (code: string) => Promise<void>;
  students: Student[];
  sections?: JoinedSection[];
  approvals: Approval[];
  enrollments: Enrollment[];
  selectedStudentCode?: string;
  onChangeStudentCode?: (code: string) => void;
  onSubmitApproval?: (payload: {
    student_code: string;
    section_id: number;
    note?: string;
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onDeleteApproval?: (id: number) => Promise<{ ok: boolean; error?: string }>;
  onDeleteEnrollment?: (id: number) => Promise<{ ok: boolean; error?: string }>;
}

type PlanSectionKey = 'saved' | 'enrolled' | 'requests' | 'new_request';

function renderStatusLabel(status: Approval['status']) {
  if (status === 'APPROVED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-300 font-semibold">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>معتمد</span>
      </span>
    );
  }
  if (status === 'REJECTED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-300 font-semibold">
        <XCircle className="w-3.5 h-3.5" />
        <span>مرفوض</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-300 font-semibold">
      <Clock className="w-3.5 h-3.5" />
      <span>قيد المراجعة</span>
    </span>
  );
}

export const PlanTab: React.FC<PlanTabProps> = ({
  courses = [],
  savedCourses = [],
  onToggleSaveCourse,
  students,
  sections = [],
  approvals,
  enrollments,
  selectedStudentCode,
  onSubmitApproval,
  onDeleteApproval,
  onDeleteEnrollment,
}) => {
  const selectedCode = selectedStudentCode || students[0]?.student_code || 'STU-101';

  const [activeSection, setActiveSection] = useState<PlanSectionKey>('saved');
  const [targetSectionId, setTargetSectionId] = useState<number>(() => sections[0]?.section_id ?? 0);
  const [requestNote, setRequestNote] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);
  const [reqFeedback, setReqFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const effectiveSectionId = sections.some((s) => s.section_id === targetSectionId)
    ? targetSectionId
    : (sections[0]?.section_id ?? 0);

  const stuApprovals = approvals.filter((a) => a.student_code === selectedCode);
  const stuEnrollments = enrollments.filter((e) => e.student_code === selectedCode);

  const submitRequest = async (sectionId: number, noteText: string = '') => {
    if (!onSubmitApproval) return;
    if (!Number.isFinite(sectionId) || sectionId <= 0) {
      setReqFeedback({
        type: 'err',
        text: 'لا توجد شُعب تدريبية متاحة للتقديم حالياً.',
      });
      return;
    }
    setReqFeedback(null);
    setSubmittingReq(true);
    const res = await onSubmitApproval({
      student_code: selectedCode,
      section_id: sectionId,
      note: noteText,
    });
    setSubmittingReq(false);
    if (res.ok) {
      setRequestNote('');
      setReqFeedback({
        type: 'ok',
        text: res.message || 'تم إرسال طلب التسجيل إلى الإدارة بنجاح.',
      });
    } else {
      setReqFeedback({
        type: 'err',
        text: res.error || 'تعذر إرسال الطلب.',
      });
    }
  };

  const handleSubmitNewRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitRequest(effectiveSectionId, requestNote);
  };

  const focusRows: Array<{
    key: PlanSectionKey;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'saved',
      title: 'الدورات المحفوظة',
      subtitle: `${savedCourses.length} دورة محفوظة حتى حذفها`,
      icon: <Heart className="w-5 h-5" />,
    },
    {
      key: 'enrolled',
      title: 'الدورات المسجلة والمعتمدة',
      subtitle: `${stuEnrollments.length} دورة معتمدة بإيصال PDF`,
      icon: <GraduationCap className="w-5 h-5" />,
    },
    {
      key: 'requests',
      title: 'طلبات التسجيل المرفوعة',
      subtitle: `${stuApprovals.length} طلب مرسل للإدارة`,
      icon: <ClipboardList className="w-5 h-5" />,
    },
    {
      key: 'new_request',
      title: 'تقديم طلب تسجيل جديد',
      subtitle: 'اختر الشعبة وأرسل طلبك للإدارة مباشرة',
      icon: <PlusCircle className="w-5 h-5" />,
    },
  ];

  const handleContinueAction = () => {
    if (activeSection !== 'new_request') {
      setActiveSection('new_request');
      return;
    }
    void submitRequest(effectiveSectionId, requestNote);
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="acadex-soft-panel rounded-[32px] border p-5 sm:p-8 space-y-6">
        {/* Centered Header matching attached focus screen */}
        <header className="text-center pt-1">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight [text-wrap:balance]">
            دوراتي ومساري التدريبي
          </h2>
        </header>

        {/* 4 Signature Pill-Capsule Rows */}
        <div className="space-y-3">
          {focusRows.map((row) => {
            const isActive = activeSection === row.key;
            return (
              <div key={row.key} className="space-y-3">
                <button
                  type="button"
                  onClick={() => setActiveSection(row.key)}
                  className={`w-full min-h-[68px] px-3 sm:px-4 py-2.5 rounded-full border flex items-center justify-between gap-3.5 text-right transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-[#EEF5FF] dark:bg-[#133375]/95 border-[#2B82FF] dark:border-blue-300/50 shadow-md shadow-blue-900/15 dark:shadow-blue-950/50'
                      : 'bg-[#EEF5FF]/75 hover:bg-[#EEF5FF] dark:bg-[#0E2452]/80 dark:hover:bg-[#132E68]/90 border-blue-300/70 dark:border-blue-300/15'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        isActive
                          ? 'bg-[#2B82FF] text-white dark:bg-[#DCE7F5] dark:text-[#07266B]'
                          : 'bg-[#D6E5FA] text-[#0E43B5] dark:bg-[#CFDCEB] dark:text-[#0A2D6E]'
                      }`}
                    >
                      {row.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                        {row.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-blue-200/75 truncate tabular-nums">
                        {row.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className="pl-2 text-slate-500 dark:text-blue-200/80 shrink-0">
                    {isActive ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronLeft className="w-4 h-4" />
                    )}
                  </div>
                </button>

                {/* Active Panel Content directly on the main background */}
                {isActive && (
                  <div className="px-2 sm:px-3 py-1 space-y-2.5">
                    {row.key === 'saved' && (
                      <>
                        {savedCourses.length === 0 ? (
                          <p className="text-xs sm:text-sm text-slate-600 dark:text-blue-200/80 text-center py-2">
                            لا توجد دورات محفوظة حالياً. اضغط على أيقونة القلب على أي دورة لحفظها هنا حتى تحذفها.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {savedCourses.map((code) => {
                              const course = courses.find((c) => c.code === code);
                              const matchingSection =
                                sections.find((s) => s.course_code === code && s.available_seats > 0) ||
                                sections.find((s) => s.course_code === code);
                              if (!course) return null;
                              return (
                                <div
                                  key={code}
                                  className="py-1.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                                >
                                  <div className="min-w-0">
                                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                      {course.title}
                                    </div>
                                    <div className="text-xs text-slate-600 dark:text-blue-200/75 truncate tabular-nums">
                                      {course.code} · {course.level} · {course.fee_jod} د.أ
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    {onSubmitApproval && matchingSection && (
                                      <button
                                        type="button"
                                        disabled={submittingReq}
                                        onClick={() => submitRequest(matchingSection.section_id)}
                                        className="min-h-[34px] px-3.5 py-1 rounded-full bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] hover:brightness-110 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                                      >
                                        <Send className="w-3 h-3" />
                                        <span>تسجيل</span>
                                      </button>
                                    )}
                                    {onToggleSaveCourse && (
                                      <button
                                        type="button"
                                        onClick={() => onToggleSaveCourse(course.code)}
                                        aria-label={`حذف ${course.code} من المحفوظات`}
                                        title="حذف"
                                        className="w-8 h-8 rounded-full text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 flex items-center justify-center cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}

                    {row.key === 'enrolled' && (
                      <>
                        {stuEnrollments.length === 0 ? (
                          <p className="text-xs sm:text-sm text-slate-600 dark:text-blue-200/80 text-center py-2">
                            لا توجد دورات معتمدة نهائياً لهذا المتدرب حتى الآن.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {stuEnrollments.map((enr) => {
                              const sec = sections.find((s) => s.section_id === enr.section_id);
                              return (
                                <div
                                  key={enr.enrollment_id}
                                  className="py-1.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                                >
                                  <div className="min-w-0">
                                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                      {sec ? `${sec.course_code} · ${sec.course_title}` : `شعبة #${enr.section_id}`}
                                    </div>
                                    <div className="text-xs text-slate-600 dark:text-blue-200/75 truncate tabular-nums">
                                      تسجيل #{enr.enrollment_id} · {enr.fee_jod} د.أ · {enr.created_at}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <a
                                      href={enr.receipt_path}
                                      download
                                      className="min-h-[34px] px-3.5 py-1 rounded-full bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] hover:brightness-110 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                                    >
                                      <FileDown className="w-3.5 h-3.5" />
                                      <span>الإيصال PDF</span>
                                    </a>
                                    {onDeleteEnrollment && (
                                      <button
                                        type="button"
                                        onClick={() => onDeleteEnrollment(enr.enrollment_id)}
                                        aria-label={`حذف التسجيل #${enr.enrollment_id}`}
                                        title="حذف"
                                        className="w-8 h-8 rounded-full text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 flex items-center justify-center cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}

                    {row.key === 'requests' && (
                      <>
                        {stuApprovals.length === 0 ? (
                          <p className="text-xs sm:text-sm text-slate-600 dark:text-blue-200/80 text-center py-2">
                            لا توجد طلبات تسجيل مرفوعة لهذا الكود حالياً.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {stuApprovals.map((a) => (
                              <div
                                key={a.approval_id}
                                className="py-1.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                    {a.summary_ar}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-blue-200/75 tabular-nums">
                                    <span>طلب #{a.approval_id}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{a.proposed_fee_jod} د.أ</span>
                                    <span aria-hidden="true">·</span>
                                    {renderStatusLabel(a.status)}
                                  </div>
                                </div>
                                {onDeleteApproval && (
                                  <button
                                    type="button"
                                    onClick={() => onDeleteApproval(a.approval_id)}
                                    aria-label={`حذف الطلب #${a.approval_id}`}
                                    title="حذف الطلب"
                                    className="w-8 h-8 rounded-full text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 flex items-center justify-center shrink-0 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}

                    {row.key === 'new_request' && onSubmitApproval && (
                      sections.length > 0 ? (
                        <form onSubmit={handleSubmitNewRequest} className="space-y-3 py-1">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label htmlFor="plan-section-select" className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">
                                الدورة والشعبة التدريبية
                              </label>
                              <select
                                id="plan-section-select"
                                value={effectiveSectionId}
                                onChange={(e) => setTargetSectionId(Number(e.target.value))}
                                className="w-full min-h-[42px] px-3.5 py-2 rounded-full border border-blue-400/45 dark:border-blue-300/25 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#2B82FF]"
                              >
                                {sections.map((sec) => (
                                  <option
                                    key={sec.section_id}
                                    value={sec.section_id}
                                    className="bg-[#E8F2FF] dark:bg-[#04184A] text-slate-900 dark:text-white"
                                  >
                                    #{sec.section_id} · {sec.course_code} {sec.course_title} ({sec.fee_jod} د.أ)
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label htmlFor="plan-request-note" className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">
                                ملاحظة للإدارة (اختياري)
                              </label>
                              <input
                                id="plan-request-note"
                                type="text"
                                value={requestNote}
                                onChange={(e) => setRequestNote(e.target.value)}
                                placeholder="مثال: أفضّل الشعبة المسائية"
                                className="w-full min-h-[42px] px-4 py-2 rounded-full border border-blue-400/45 dark:border-blue-300/25 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-blue-200/50 focus:outline-none focus:border-[#2B82FF]"
                              />
                            </div>
                          </div>
                        </form>
                      ) : (
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-blue-200/80 text-center py-2">
                          لا توجد شُعب تدريبية متاحة حالياً للتقديم.
                        </p>
                      )
                    )}

                    {reqFeedback && (
                      <p
                        className={`px-1 py-1 text-xs sm:text-sm font-medium ${
                          reqFeedback.type === 'ok'
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-red-700 dark:text-red-300'
                        }`}
                      >
                        {reqFeedback.text}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom High-Contrast Pill Primary CTA matching Continue button */}
        <div className="pt-2">
          <button
            type="button"
            disabled={submittingReq || (activeSection === 'new_request' && effectiveSectionId <= 0)}
            onClick={handleContinueAction}
            className="w-full min-h-[52px] px-6 py-3 rounded-full bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] hover:brightness-110 text-white dark:bg-none dark:bg-[#D5DDE8] dark:hover:bg-white dark:text-[#041438] text-sm sm:text-base font-bold shadow-lg shadow-blue-900/20 dark:shadow-black/40 transition-all duration-150 cursor-pointer disabled:opacity-50"
          >
            {activeSection === 'new_request'
              ? submittingReq
                ? 'جاري إرسال الطلب...'
                : 'إرسال الطلب للإدارة'
              : 'متابعة لتقديم طلب تسجيل'}
          </button>
        </div>
      </div>
    </div>
  );
};
