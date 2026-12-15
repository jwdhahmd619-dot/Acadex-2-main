import React, { useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
  FileDown,
  MessageSquare,
  Pencil,
  Settings,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import type { AcademySettings, Approval, Enrollment, JoinedSection, MenuLabels, Student } from '../types';

interface StudentsTabProps {
  students: Student[];
  onUpdateStudent: (code: string, payload: Record<string, unknown>) => Promise<{ ok: boolean; error?: string; message?: string }>;
}

export const StudentsTab: React.FC<StudentsTabProps> = ({ students, onUpdateStudent }) => {
  const [selectedCode, setSelectedCode] = useState(students[0]?.student_code || 'STU-101');
  const current = students.find((s) => s.student_code === selectedCode) || students[0];

  const [cat, setCat] = useState(current?.student_category || 'متدرب منتظم');
  const [track, setTrack] = useState(current?.track_or_major || '');
  const [goal, setGoal] = useState(current?.course_goal || '');
  const [payStatus, setPayStatus] = useState(current?.payment_status || '');
  const [attRate, setAttRate] = useState(current?.attendance_rate ?? 90);
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeCode = current?.student_code || selectedCode;

  useEffect(() => {
    if (current) {
      setCat(current.student_category || 'متدرب منتظم');
      setTrack(current.track_or_major || '');
      setGoal(current.course_goal || '');
      setPayStatus(current.payment_status || '');
      setAttRate(current.attendance_rate ?? 90);
    }
  }, [selectedCode, current?.student_code]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!current) return;
    const safeAttRate = Math.min(100, Math.max(0, Number.isFinite(attRate) ? Math.round(attRate) : 0));
    setAttRate(safeAttRate);
    const res = await onUpdateStudent(current.student_code, {
      student_category: cat,
      track_or_major: track,
      course_goal: goal,
      payment_status: payStatus,
      attendance_rate: safeAttRate,
    });
    setFeedback(res.ok ? res.message || 'تم تحديث بيانات المتدرب.' : res.error || 'تعذر التحديث.');
    setTimeout(() => setFeedback(null), 3500);
  };

  const avgAttendance =
    students.length > 0
      ? Math.round(students.reduce((sum, s) => sum + Number(s.attendance_rate || 0), 0) / students.length)
      : 0;
  const enrolledCount = students.filter((s) => Boolean(s.enrolled_section_id)).length;

  return (
    <div className="space-y-6">
      {/* Deep Cobalt Header Banner + Highlighted Center Activity Tile */}
      <section className="rounded-3xl bg-gradient-to-b from-[#0A3594] via-[#072364] to-[#04143B] border border-blue-400/30 p-5 sm:p-6 text-white shadow-[0_22px_54px_-14px_rgba(3,16,56,0.8)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-white text-[#0B3B99] flex items-center justify-center shrink-0 shadow-md">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white">ملفات المتدربين وحالاتهم</h2>
              <p className="text-xs text-blue-100/80 mt-0.5">
                استعراض وتحديث بيانات الالتزام والحالة الأكاديمية للمتدربين
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white/8 backdrop-blur-md border border-blue-300/20 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] text-blue-100/80">إجمالي المتدربين</div>
              <div className="text-xl font-bold text-white mt-0.5 tabular-nums">{students.length}</div>
            </div>
            <div className="w-10 h-10 rounded-full bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Users className="w-4.5 h-4.5 text-[#60A5FA]" />
            </div>
          </div>
          <div className="rounded-2xl bg-gradient-to-b from-[#2E86FF] to-[#0D52D6] border border-blue-200/40 p-4 flex items-center justify-between gap-3 shadow-lg shadow-blue-600/35">
            <div>
              <div className="text-[11px] text-blue-100/90">متوسط الإنجاز</div>
              <div className="text-xl font-bold text-white mt-0.5 tabular-nums">{avgAttendance}%</div>
            </div>
            <div className="w-10 h-10 rounded-full bg-white text-[#0D52D6] flex items-center justify-center shrink-0">
              <Activity className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="rounded-2xl bg-white/8 backdrop-blur-md border border-blue-300/20 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] text-blue-100/80">المسجلون في شُعب</div>
              <div className="text-xl font-bold text-white mt-0.5 tabular-nums">{enrolledCount}</div>
            </div>
            <div className="w-10 h-10 rounded-full bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <UserCheck className="w-4.5 h-4.5 text-emerald-300" />
            </div>
          </div>
        </div>
      </section>

      {/* Sapphire Glass Students Data Table */}
      <div className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs whitespace-nowrap">
            <thead className="bg-[#DCEBFF] dark:bg-[#05143B]/90 text-slate-700 dark:text-blue-200 border-b border-blue-300/70 dark:border-blue-400/20">
              <tr>
                <th className="px-4 py-3.5 font-semibold">الكود</th>
                <th className="px-4 py-3.5 font-semibold">الاسم</th>
                <th className="px-4 py-3.5 font-semibold">التخصص الأكاديمي</th>
                <th className="px-4 py-3.5 font-semibold">الفئة</th>
                <th className="px-4 py-3.5 font-semibold">المستوى التدريبي</th>
                <th className="px-4 py-3.5 font-semibold">نسبة الالتزام</th>
                <th className="px-4 py-3.5 font-semibold">حالة التسجيل</th>
                <th className="px-4 py-3.5 font-semibold">الإنجاز (%)</th>
                <th className="px-4 py-3.5 font-semibold">الواجبات</th>
                <th className="px-4 py-3.5 font-semibold">الشعبة المسجلة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-200/70 dark:divide-blue-400/15 tabular-nums">
              {students.map((s) => (
                <tr key={s.student_code} className="hover:bg-[#DCEBFF]/60 dark:hover:bg-white/5 transition-colors">
                  <td className="px-4 py-3 font-mono font-bold text-[#1565FF] dark:text-[#60A5FA]">{s.student_code}</td>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{s.display_label}</td>
                  <td className="px-4 py-3">{s.academic_track}</td>
                  <td className="px-4 py-3">{s.student_category}</td>
                  <td className="px-4 py-3">{s.track_or_major}</td>
                  <td className="px-4 py-3">{s.course_goal}</td>
                  <td className="px-4 py-3">{s.payment_status}</td>
                  <td className="px-4 py-3 font-semibold text-[#1565FF] dark:text-[#60A5FA]">{s.attendance_rate}%</td>
                  <td className="px-4 py-3">{s.completed_assignments}/{s.total_assignments}</td>
                  <td className="px-4 py-3">{s.enrolled_section_id ? `#${s.enrolled_section_id}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sapphire Glass Edit Student Form */}
      {students.length > 0 && (
        <div className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">تعديل بيانات متدرب</h3>
            <div className="w-full sm:w-64">
              <select
                value={activeCode}
                onChange={(e) => setSelectedCode(e.target.value)}
                aria-label="اختر المتدرب"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm font-mono focus:outline-none focus:border-[#2B82FF]"
              >
                {students.map((s) => (
                  <option key={s.student_code} value={s.student_code}>
                    {s.student_code} — {s.display_label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">الفئة</label>
                <select value={cat} onChange={(e) => setCat(e.target.value)} className="w-full min-h-[42px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]">
                  {['متدرب منتظم', 'متدرب جديد', 'مسار مهني'].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">المستوى التدريبي</label>
                <input type="text" value={track} onChange={(e) => setTrack(e.target.value)} className="w-full min-h-[42px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">نسبة الالتزام بالحضور</label>
                <input type="text" value={goal} onChange={(e) => setGoal(e.target.value)} className="w-full min-h-[42px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm tabular-nums focus:outline-none focus:border-[#2B82FF]" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">حالة التسجيل</label>
                <input type="text" value={payStatus} onChange={(e) => setPayStatus(e.target.value)} className="w-full min-h-[42px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-blue-200/80">نسبة الإنجاز (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={attRate}
                  onChange={(e) => setAttRate(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 py-2 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm tabular-nums focus:outline-none focus:border-[#2B82FF]"
                />
              </div>
            </div>

            {feedback && (
              <div className="rounded-2xl border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
                {feedback}
              </div>
            )}

            <button type="submit" className="min-h-[42px] px-6 py-2 rounded-full bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] hover:brightness-110 text-white text-sm font-bold transition-all duration-150 cursor-pointer shadow-sm">
              حفظ تعديلات المتدرب
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

interface ApprovalsTabProps {
  approvals: Approval[];
  enrollments: Enrollment[];
  sections?: JoinedSection[];
  students?: Student[];
  onApprove: (id: number) => Promise<{ ok: boolean; error?: string; receipt_pdf?: string }>;
  onReject: (id: number) => Promise<{ ok: boolean; error?: string }>;
  onDeleteApproval?: (id: number) => Promise<{ ok: boolean; error?: string }>;
  onDeleteEnrollment?: (id: number) => Promise<{ ok: boolean; error?: string }>;
  onUpdateEnrollment?: (
    id: number,
    payload: Record<string, unknown>,
  ) => Promise<{ ok: boolean; error?: string; message?: string }>;
}

export const ApprovalsTab: React.FC<ApprovalsTabProps> = ({
  approvals,
  enrollments,
  sections = [],
  students = [],
  onApprove,
  onReject,
  onDeleteApproval,
  onDeleteEnrollment,
  onUpdateEnrollment,
}) => {
  const [banner, setBanner] = useState<{ type: 'ok' | 'err' | 'warn'; text: string } | null>(null);
  const [editingEnr, setEditingEnr] = useState<Enrollment | null>(null);
  const [editStudentCode, setEditStudentCode] = useState('');
  const [editSectionId, setEditSectionId] = useState<number>(0);
  const [editFeeJod, setEditFeeJod] = useState<string>('0');
  const [editCreatedAt, setEditCreatedAt] = useState('');
  const [editReceiptContent, setEditReceiptContent] = useState('');
  const [savingReceipt, setSavingReceipt] = useState(false);
  const [receiptEditError, setReceiptEditError] = useState<string | null>(null);

  const openReceiptEditor = (enr: Enrollment) => {
    setEditingEnr(enr);
    setEditStudentCode(enr.student_code);
    setEditSectionId(enr.section_id);
    setEditFeeJod(String(enr.fee_jod));
    setEditCreatedAt(enr.created_at);
    setEditReceiptContent(enr.receipt_content || '');
    setReceiptEditError(null);
  };

  const handleSaveReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEnr || !onUpdateEnrollment) return;
    const parsedFee = Number(editFeeJod);
    if (!Number.isFinite(parsedFee) || parsedFee < 0) {
      setReceiptEditError('يرجى إدخال قيمة رسوم صالحة.');
      return;
    }
    if (!editStudentCode.trim()) {
      setReceiptEditError('يرجى إدخال كود المتدرب.');
      return;
    }
    setSavingReceipt(true);
    setReceiptEditError(null);
    const res = await onUpdateEnrollment(editingEnr.enrollment_id, {
      student_code: editStudentCode.trim(),
      section_id: editSectionId,
      fee_jod: parsedFee,
      created_at: editCreatedAt.trim() || editingEnr.created_at,
      receipt_content: editReceiptContent,
    });
    setSavingReceipt(false);
    if (res.ok) {
      setBanner({
        type: 'ok',
        text: res.message || `تم تحديث الإيصال #${editingEnr.enrollment_id} بنجاح.`,
      });
      setEditingEnr(null);
    } else {
      setReceiptEditError(res.error || 'تعذر حفظ تعديلات الإيصال.');
    }
  };

  const handleApprove = async (id: number) => {
    const res = await onApprove(id);
    if (res.ok) {
      setBanner({ type: 'ok', text: `تم اعتماد الطلب #${id} وتوليد إيصال PDF بنجاح.` });
    } else {
      setBanner({ type: 'err', text: res.error || 'تعذر التنفيذ.' });
    }
  };

  const handleReject = async (id: number) => {
    const res = await onReject(id);
    if (res.ok) {
      setBanner({ type: 'warn', text: `تم رفض الطلب #${id}.` });
    } else {
      setBanner({ type: 'err', text: res.error || 'تعذر رفض الطلب.' });
    }
  };

  const pendingCount = approvals.filter((a) => a.status === 'PENDING').length;
  const approvedCount = approvals.filter((a) => a.status === 'APPROVED').length;

  return (
    <div className="space-y-6">
      {/* Deep Cobalt Header + Highlighted KPI Summary Tiles */}
      <section className="rounded-3xl bg-gradient-to-b from-[#0A3594] via-[#072364] to-[#04143B] border border-blue-400/30 p-5 sm:p-6 text-white shadow-[0_22px_54px_-14px_rgba(3,16,56,0.8)] space-y-5">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-full bg-white text-[#0B3B99] flex items-center justify-center shrink-0 shadow-md">
            <FileCheck2 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white">اعتماد طلبات التسجيل وإصدار الإيصالات</h2>
            <p className="text-xs text-blue-100/80 mt-0.5">
              مراجعة طلبات التسجيل المرفوعة من المساعد الذكي واعتمادها لحجز المقعد وإصدار الإيصال
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white/8 backdrop-blur-md border border-blue-300/20 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] text-blue-100/80">بانتظار الاعتماد</div>
              <div className="text-xl font-bold text-amber-300 mt-0.5 tabular-nums">{pendingCount}</div>
            </div>
            <div className="w-10 h-10 rounded-full bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Clock className="w-4.5 h-4.5 text-amber-300" />
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-b from-[#2E86FF] to-[#0D52D6] border border-blue-200/40 p-4 flex items-center justify-between gap-3 shadow-lg shadow-blue-600/35">
            <div>
              <div className="text-[11px] text-blue-100/90">تم اعتمادها</div>
              <div className="text-xl font-bold text-white mt-0.5 tabular-nums">{approvedCount}</div>
            </div>
            <div className="w-10 h-10 rounded-full bg-white text-[#0D52D6] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4.5 h-4.5" />
            </div>
          </div>

          <div className="rounded-2xl bg-white/8 backdrop-blur-md border border-blue-300/20 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] text-blue-100/80">الإيصالات الصادرة</div>
              <div className="text-xl font-bold text-[#60A5FA] mt-0.5 tabular-nums">{enrollments.length}</div>
            </div>
            <div className="w-10 h-10 rounded-full bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <FileDown className="w-4.5 h-4.5 text-[#60A5FA]" />
            </div>
          </div>
        </div>
      </section>

      {banner && (
        <div
          className={`rounded-2xl px-4 py-3 text-sm border ${
            banner.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
              : banner.type === 'warn'
              ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-300'
              : 'bg-red-50 dark:bg-red-950/50 border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-300'
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* Grouped Sapphire Approvals List */}
      {approvals.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-blue-300/80 dark:border-blue-300/25 bg-[#E5F0FF]/90 dark:bg-[#0A2363]/75 backdrop-blur-md px-5 py-7 text-sm text-slate-600 dark:text-blue-100/80 text-center">
          لا توجد طلبات موافقة حالياً. ستظهر الطلبات هنا فور رفعها من محادثة التسجيل الذكي.
        </div>
      ) : (
        <div className="acadex-soft-panel divide-y divide-violet-200/60 dark:divide-violet-300/15 rounded-3xl border backdrop-blur-xl shadow-sm overflow-hidden">
          {approvals.map((row) => (
            <div key={row.approval_id} className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#DCEBFF]/50 dark:hover:bg-white/5 transition-colors">
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    row.status === 'APPROVED'
                      ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                      : row.status === 'REJECTED'
                      ? 'bg-rose-50 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300'
                      : 'bg-amber-50 dark:bg-amber-500/20 text-amber-600 dark:text-amber-300'
                  }`}
                >
                  {row.status === 'APPROVED' && <CheckCircle2 className="w-5 h-5" />}
                  {row.status === 'REJECTED' && <XCircle className="w-5 h-5" />}
                  {row.status === 'PENDING' && <Clock className="w-5 h-5" />}
                </div>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-blue-200/75 tabular-nums">
                    <span className="font-mono font-bold text-slate-900 dark:text-white">طلب #{row.approval_id}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-[#1565FF] dark:text-[#60A5FA]">{row.student_code}</span>
                    <span aria-hidden="true">·</span>
                    {row.status === 'APPROVED' && (
                      <span className="text-emerald-600 dark:text-emerald-300 font-semibold">معتمد</span>
                    )}
                    {row.status === 'REJECTED' && (
                      <span className="text-rose-600 dark:text-rose-300 font-semibold">مرفوض</span>
                    )}
                    {row.status === 'PENDING' && (
                      <span className="text-amber-600 dark:text-amber-300 font-semibold">بانتظار الاعتماد</span>
                    )}
                  </div>

                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{row.summary_ar}</p>
                  <p className="text-xs text-slate-500 dark:text-blue-200/75 tabular-nums">
                    الرسوم المقترحة: {row.proposed_fee_jod} د.أ · الشعبة #{row.section_id} · {row.created_at}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {row.status === 'PENDING' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleApprove(row.approval_id)}
                      className="min-h-[40px] px-4 py-2 rounded-full bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] hover:brightness-110 text-white text-xs font-bold transition-all duration-150 flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow-sm"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>اعتماد</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReject(row.approval_id)}
                      className="min-h-[40px] px-4 py-2 rounded-full border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold transition-colors duration-150 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>رفض</span>
                    </button>
                  </>
                )}
                {onDeleteApproval && (
                  <button
                    type="button"
                    onClick={() => onDeleteApproval(row.approval_id)}
                    title="حذف الطلب"
                    aria-label={`حذف الطلب #${row.approval_id}`}
                    className="w-9 h-9 rounded-full border border-rose-300/70 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Approved Enrollments & PDF Receipts Table */}
      <div className="space-y-3">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">سجل التسجيلات المعتمدة والإيصالات (PDF)</h3>
        <div className="acadex-soft-panel rounded-3xl border backdrop-blur-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs whitespace-nowrap">
              <thead className="bg-[#DCEBFF] dark:bg-[#05143B]/90 text-slate-700 dark:text-blue-200 border-b border-blue-300/70 dark:border-blue-400/20">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">رقم التسجيل</th>
                  <th className="px-4 py-3.5 font-semibold">رقم الموافقة</th>
                  <th className="px-4 py-3.5 font-semibold">المتدرب</th>
                  <th className="px-4 py-3.5 font-semibold">الشعبة</th>
                  <th className="px-4 py-3.5 font-semibold">الرسوم (د.أ)</th>
                  <th className="px-4 py-3.5 font-semibold">التاريخ</th>
                  <th className="px-4 py-3.5 font-semibold">الإيصال</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-200/70 dark:divide-blue-400/15 tabular-nums">
                {enrollments.map((enr) => (
                  <tr key={enr.enrollment_id} className="hover:bg-[#DCEBFF]/60 dark:hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3 font-mono font-semibold">#{enr.enrollment_id}</td>
                    <td className="px-4 py-3 font-mono">#{enr.approval_id}</td>
                    <td className="px-4 py-3 font-mono font-bold text-[#1565FF] dark:text-[#60A5FA]">{enr.student_code}</td>
                    <td className="px-4 py-3">#{enr.section_id}</td>
                    <td className="px-4 py-3 font-semibold">{enr.fee_jod}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-blue-200/70 font-mono">{enr.created_at}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {onUpdateEnrollment && (
                          <button
                            type="button"
                            onClick={() => openReceiptEditor(enr)}
                            title="تحرير الإيصال"
                            aria-label={`تحرير الإيصال #${enr.enrollment_id}`}
                            className="w-8 h-8 rounded-full border border-blue-300/80 dark:border-blue-400/30 text-[#1565FF] dark:text-[#60A5FA] hover:bg-blue-50 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {onDeleteEnrollment && (
                          <button
                            type="button"
                            onClick={() => onDeleteEnrollment(enr.enrollment_id)}
                            title="حذف التسجيل"
                            aria-label={`حذف التسجيل #${enr.enrollment_id}`}
                            className="w-8 h-8 rounded-full border border-rose-300/70 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {enrollments.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-7 text-center text-slate-500 dark:text-blue-200/70">
                      لا توجد تسجيلات معتمدة حتى الآن.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Receipt & Enrollment Editor Modal */}
      {editingEnr && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-receipt-modal-title"
        >
          <form
            onSubmit={handleSaveReceipt}
            className="w-full max-w-lg rounded-3xl border border-blue-300/80 dark:border-blue-300/25 bg-[#EEF5FF] dark:bg-[#071D52] p-5 sm:p-6 shadow-2xl space-y-4 text-right"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#2B82FF] text-white flex items-center justify-center shrink-0">
                  <Pencil className="w-4 h-4" />
                </div>
                <div>
                  <h4 id="edit-receipt-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
                    تحرير الإيصال #{editingEnr.enrollment_id}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-blue-200/75">
                    تعديل بيانات التسجيل ومحتوى إيصال PDF القابل للتحميل
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingEnr(null)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-full bg-blue-100/70 dark:bg-white/10 hover:bg-blue-200 dark:hover:bg-white/20 text-slate-700 dark:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="block font-medium text-slate-600 dark:text-blue-200/80">تاريخ الإصدار</label>
                <input
                  type="text"
                  dir="ltr"
                  value={editCreatedAt}
                  onChange={(e) => setEditCreatedAt(e.target.value)}
                  className="acadex-soft-field w-full min-h-[38px] px-3 py-1.5 rounded-xl border text-slate-900 dark:text-white font-mono text-left focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-medium text-slate-600 dark:text-blue-200/80">كود المتدرب</label>
                {students.length > 0 ? (
                  <select
                    value={editStudentCode}
                    onChange={(e) => setEditStudentCode(e.target.value)}
                    className="acadex-soft-field w-full min-h-[38px] px-3 py-1.5 rounded-xl border text-slate-900 dark:text-white font-mono focus:outline-none focus:border-cyan-400"
                  >
                    {!students.some((s) => s.student_code === editStudentCode) && (
                      <option value={editStudentCode}>{editStudentCode}</option>
                    )}
                    {students.map((s) => (
                      <option key={s.student_code} value={s.student_code}>
                        {s.student_code} — {s.display_label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={editStudentCode}
                    onChange={(e) => setEditStudentCode(e.target.value)}
                    className="acadex-soft-field w-full min-h-[38px] px-3 py-1.5 rounded-xl border text-slate-900 dark:text-white font-mono focus:outline-none focus:border-cyan-400"
                  />
                )}
              </div>

              <div className="space-y-1">
                <label className="block font-medium text-slate-600 dark:text-blue-200/80">الشعبة</label>
                {sections.length > 0 ? (
                  <select
                    value={editSectionId}
                    onChange={(e) => setEditSectionId(Number(e.target.value))}
                    className="acadex-soft-field w-full min-h-[38px] px-3 py-1.5 rounded-xl border text-slate-900 dark:text-white focus:outline-none focus:border-cyan-400"
                  >
                    {!sections.some((s) => s.section_id === editSectionId) && (
                      <option value={editSectionId}>#{editSectionId}</option>
                    )}
                    {sections.map((s) => (
                      <option key={s.section_id} value={s.section_id}>
                        #{s.section_id} · {s.course_code} ({s.section_name})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    value={editSectionId}
                    onChange={(e) => setEditSectionId(Number(e.target.value))}
                    className="acadex-soft-field w-full min-h-[38px] px-3 py-1.5 rounded-xl border text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-cyan-400"
                  />
                )}
              </div>

              <div className="space-y-1">
                <label className="block font-medium text-slate-600 dark:text-blue-200/80">الرسوم (د.أ)</label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={editFeeJod}
                  onChange={(e) => setEditFeeJod(e.target.value)}
                  className="acadex-soft-field w-full min-h-[38px] px-3 py-1.5 rounded-xl border text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block font-medium text-slate-600 dark:text-blue-200/80">
                    محتوى ملف PDF (فارغ افتراضياً)
                  </label>
                  {editReceiptContent.trim() !== '' && (
                    <button
                      type="button"
                      onClick={() => setEditReceiptContent('')}
                      className="text-[11px] font-semibold text-rose-600 dark:text-rose-300 hover:underline cursor-pointer"
                    >
                      تفريغ الملف
                    </button>
                  )}
                </div>
                <textarea
                  rows={5}
                  value={editReceiptContent}
                  onChange={(e) => setEditReceiptContent(e.target.value)}
                  placeholder="اتركه فارغاً لتحميل ملف PDF فارغ، أو اكتب هنا المحتوى الذي تريد طباعته داخل الملف..."
                  className="acadex-soft-field w-full px-3 py-2 rounded-xl border text-slate-900 dark:text-white leading-relaxed focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            {receiptEditError && (
              <div className="rounded-xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-950/50 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                {receiptEditError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingEnr(null)}
                className="min-h-[40px] px-4 py-2 rounded-full border border-blue-300/80 dark:border-blue-400/25 text-slate-700 dark:text-blue-100 hover:bg-blue-100/60 dark:hover:bg-white/10 text-xs font-semibold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={savingReceipt}
                className="min-h-[40px] px-5 py-2 rounded-full bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] hover:brightness-110 disabled:opacity-50 text-white text-xs font-bold cursor-pointer shadow-sm"
              >
                {savingReceipt ? 'جاري الحفظ...' : 'حفظ وتحديث الإيصال'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

interface SettingsTabProps {
  settings: AcademySettings;
  onSaveSettings: (payload: { academy_policy: string; menu_labels: MenuLabels }) => Promise<void>;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({ settings, onSaveSettings }) => {
  const [policy, setPolicy] = useState(settings.academy_policy);
  const [labels, setLabels] = useState<MenuLabels>(settings.menu_labels);
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    setPolicy(settings.academy_policy);
    setLabels(settings.menu_labels);
  }, [settings.academy_policy, settings.menu_labels]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings({ academy_policy: policy, menu_labels: labels });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 3000);
  };

  const labelFields: Array<{
    key: keyof MenuLabels;
    title: string;
    icon: React.ReactNode;
  }> = [
    { key: 'admin_chat', title: 'اسم تبويب شات المسؤول', icon: <MessageSquare className="w-4 h-4" /> },
    { key: 'tab3', title: 'اسم تبويب الدورات والشُعب', icon: <BookOpen className="w-4 h-4" /> },
    { key: 'tab_plan', title: 'اسم تبويب دوراتي والطلبات', icon: <ClipboardList className="w-4 h-4" /> },
    { key: 'tab2', title: 'اسم تبويب ملفات المتدربين', icon: <Users className="w-4 h-4" /> },
    { key: 'tab4', title: 'اسم تبويب الموافقات', icon: <CheckCircle2 className="w-4 h-4" /> },
    { key: 'tab5', title: 'اسم تبويب الإعدادات', icon: <SlidersHorizontal className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Deep Cobalt Header Card */}
      <section className="rounded-3xl bg-gradient-to-b from-[#0A3594] via-[#072364] to-[#04143B] border border-blue-400/30 p-5 sm:p-6 text-white shadow-[0_22px_54px_-14px_rgba(3,16,56,0.8)] flex items-center gap-3.5">
        <div className="w-12 h-12 rounded-full bg-white text-[#0B3B99] flex items-center justify-center shrink-0 shadow-md">
          <Settings className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-white">تعديل أسماء القوائم وسياسة الأكاديمية</h2>
          <p className="text-xs text-blue-100/80 mt-0.5">
            تخصيص التوجيهات المرسلة للمساعد الذكي وعناوين تبويبات المنصة
          </p>
        </div>
      </section>

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-blue-300/75 dark:border-blue-300/25 bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl p-5 sm:p-6 space-y-5 shadow-sm"
      >
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700 dark:text-blue-200">
            سياسة الأكاديمية (تُمرر للمساعد الذكي)
          </label>
          <textarea
            rows={3}
            value={policy}
            onChange={(e) => setPolicy(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-sm focus:outline-none focus:border-[#2B82FF]"
          />
        </div>

        {/* Grouped Menu Label Rows inspired by FitRise Profile/Focus Settings */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-700 dark:text-blue-200">تخصيص عناوين التبويبات</div>
          <div className="rounded-2xl border border-blue-300/75 dark:border-blue-400/20 divide-y divide-blue-200/70 dark:divide-blue-400/15 bg-[#DCEBFF]/80 dark:bg-[#071A4B]/75 overflow-hidden">
            {labelFields.map((field) => (
              <div key={field.key} className="p-3 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                    {field.icon}
                  </div>
                  <label className="text-xs font-semibold text-slate-800 dark:text-white">
                    {field.title}
                  </label>
                </div>
                <input
                  type="text"
                  value={labels[field.key]}
                  onChange={(e) => setLabels({ ...labels, [field.key]: e.target.value })}
                  className="w-full sm:w-56 min-h-[38px] px-3 py-1.5 rounded-xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#081C4D] text-sm focus:outline-none focus:border-[#2B82FF]"
                />
              </div>
            ))}
          </div>
        </div>

        {savedMsg && (
          <div className="rounded-2xl border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
            تم تحديث القوائم والسياسة بنجاح.
          </div>
        )}

        <button
          type="submit"
          className="min-h-[44px] px-7 py-2 rounded-full bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] hover:brightness-110 text-white dark:bg-none dark:bg-[#EEF5FF] dark:text-[#062266] dark:hover:bg-[#DCEBFF] text-sm font-bold transition-all duration-150 cursor-pointer shadow-md"
        >
          حفظ إعدادات الأكاديمية
        </button>
      </form>
    </div>
  );
};
