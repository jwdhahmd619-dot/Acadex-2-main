import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeftRight,
  BarChart3,
  Clock,
  Heart,
  Info,
  KeyRound,
  LayoutGrid,
  LogOut,
  MapPin,
  RefreshCw,
  SlidersHorizontal,
  Table as TableIcon,
  UserCheck,
} from 'lucide-react';
import type { AcademySettings, UserSession } from '../types';

interface PreferencesModalProps {
  open: boolean;
  onClose: () => void;
  user: UserSession;
  onSwitchUser?: (nextUser: UserSession) => void;
  onLogout: () => void;
  isAdmin: boolean;
  settings: AcademySettings;
  selectedGov: string;
  onChangeGov: (gov: string) => void;
  studyMode: string;
  onChangeStudyMode: (mode: string) => void;
  needCertificate: boolean;
  onToggleCertificate: (val: boolean) => void;
  needInstallment: boolean;
  onToggleInstallment: (val: boolean) => void;
  hasLaptop: boolean;
  onToggleLaptop: (val: boolean) => void;
  coursesViewMode: 'grid' | 'table' | 'chart';
  onChangeCoursesViewMode: (mode: 'grid' | 'table' | 'chart') => void;
  coursesSavedOnly: boolean;
  onToggleCoursesSavedOnly: () => void;
  savedCoursesCount: number;
  onUpdateAcademyName: (name: string) => Promise<void>;
  onResetDb: () => Promise<void>;
  sidebarNotice: string;
}

const GOVERNORATES = ['عمّان', 'إربد', 'الزرقاء', 'العقبة', 'الكرك', 'أونلاين (عن بُعد)'];
const STUDY_MODES = ['مسائي', 'صباحي', 'نهاية الأسبوع'];

export const PreferencesModal: React.FC<PreferencesModalProps> = ({
  open,
  onClose,
  user,
  onLogout,
  isAdmin,
  settings,
  selectedGov,
  onChangeGov,
  studyMode,
  onChangeStudyMode,
  needCertificate,
  onToggleCertificate,
  needInstallment,
  onToggleInstallment,
  hasLaptop,
  onToggleLaptop,
  coursesViewMode,
  onChangeCoursesViewMode,
  coursesSavedOnly,
  onToggleCoursesSavedOnly,
  savedCoursesCount,
  onUpdateAcademyName,
  onResetDb,
  sidebarNotice,
}) => {
  const [academyNameDraft, setAcademyNameDraft] = useState(settings.academy_name);
  const [expandedPref, setExpandedPref] = useState<'gov' | 'mode' | 'opts' | 'admin' | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    setAcademyNameDraft(settings.academy_name);
  }, [settings.academy_name]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-[#020A1E]/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.24 }}
    >
      <motion.div
        className="acadex-soft-panel w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl border p-5 sm:p-6 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        initial={reduceMotion ? false : { opacity: 0, y: 36, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 360, damping: 30, mass: 0.82 }}
      >

        {/* Account & Login Switcher Section */}
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">الحساب وتسجيل الدخول</h3>
          <div className="acadex-soft-panel rounded-3xl border divide-y divide-violet-200/60 dark:divide-violet-300/15 shadow-sm overflow-hidden">
            <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white font-mono">
                      {user.username}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#C8DFFF] dark:bg-blue-500/25 text-[#0E3A9E] dark:text-[#60A5FA]">
                      {isAdmin ? 'حساب الإدارة' : 'حساب المتدرب'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-blue-200/75 mt-0.5 font-mono">
                    {user.email}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-rose-100 hover:bg-rose-600 text-rose-700 hover:text-white dark:bg-rose-500/20 dark:hover:bg-rose-600 dark:text-rose-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>تسجيل الخروج</span>
              </button>
            </div>

            <div>
              <button
                type="button"
                onClick={onLogout}
                className="w-full min-h-[54px] px-4 py-2.5 flex items-center justify-between gap-3 text-right hover:bg-[#DCEBFF]/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-300/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">تسجيل الدخول وتبديل الحساب</div>
                    <div className="text-xs text-slate-600 dark:text-blue-200/75 mt-0.5">
                      بدّل فوراً بين المتدرب والإدارة أو سجّل الدخول بحساب آخر
                    </div>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* Preferences Grouped List */}
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">التفضيلات والإعدادات</h3>
          <div className="acadex-soft-panel rounded-3xl border divide-y divide-violet-200/60 dark:divide-violet-300/15 shadow-sm overflow-hidden">
            {/* Row 1: Branch / Governorate */}
            <div>
              <button
                type="button"
                onClick={() => setExpandedPref(expandedPref === 'gov' ? null : 'gov')}
                className="w-full min-h-[56px] px-4 py-2.5 flex items-center justify-between gap-3 text-right hover:bg-[#DCEBFF]/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                    <MapPin className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">الفرع / المحافظة</div>
                    <div className="text-xs text-slate-500 dark:text-blue-200/75 mt-0.5">
                      الاختيار الحالي: {selectedGov}
                    </div>
                  </div>
                </div>
              </button>
              {expandedPref === 'gov' && (
                <div className="px-4 pb-4 pt-1 flex flex-wrap gap-2">
                  {GOVERNORATES.map((gov) => (
                    <button
                      key={gov}
                      type="button"
                      onClick={() => onChangeGov(gov)}
                      className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        selectedGov === gov
                          ? 'bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] border-blue-300/40 text-white'
                          : 'bg-[#DCEBFF] dark:bg-[#05143B] border-blue-200 dark:border-blue-400/20 text-slate-700 dark:text-blue-100'
                      }`}
                    >
                      {gov}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Row 2: Study Mode */}
            <div>
              <button
                type="button"
                onClick={() => setExpandedPref(expandedPref === 'mode' ? null : 'mode')}
                className="w-full min-h-[56px] px-4 py-2.5 flex items-center justify-between gap-3 text-right hover:bg-[#DCEBFF]/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">الفترة التدريبية</div>
                    <div className="text-xs text-slate-500 dark:text-blue-200/75 mt-0.5">
                      الفترة المفضلة: {studyMode}
                    </div>
                  </div>
                </div>
              </button>
              {expandedPref === 'mode' && (
                <div className="px-4 pb-4 pt-1 flex flex-wrap gap-2">
                  {STUDY_MODES.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onChangeStudyMode(mode)}
                      className={`min-h-[36px] px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        studyMode === mode
                          ? 'bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] border-blue-300/40 text-white'
                          : 'bg-[#DCEBFF] dark:bg-[#05143B] border-blue-200 dark:border-blue-400/20 text-slate-700 dark:text-blue-100'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Row 3: Additional Course Preferences */}
            <div>
              <button
                type="button"
                onClick={() => setExpandedPref(expandedPref === 'opts' ? null : 'opts')}
                className="w-full min-h-[56px] px-4 py-2.5 flex items-center justify-between gap-3 text-right hover:bg-[#DCEBFF]/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">خيارات الدورة الإضافية</div>
                    <div className="text-xs text-slate-500 dark:text-blue-200/75 mt-0.5">
                      الشهادة المعتمدة · تقسيط الرسوم · توفر اللابتوب
                    </div>
                  </div>
                </div>
              </button>
              {expandedPref === 'opts' && (
                <div className="px-4 pb-4 pt-1 flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-blue-100 cursor-pointer min-h-[34px]">
                    <input
                      type="checkbox"
                      checked={needCertificate}
                      onChange={(e) => onToggleCertificate(e.target.checked)}
                      className="accent-[#2B82FF] w-4 h-4"
                    />
                    <span>شهادة إتمام معتمدة</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-blue-100 cursor-pointer min-h-[34px]">
                    <input
                      type="checkbox"
                      checked={needInstallment}
                      onChange={(e) => onToggleInstallment(e.target.checked)}
                      className="accent-[#2B82FF] w-4 h-4"
                    />
                    <span>تقسيط رسوم الدورة</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-blue-100 cursor-pointer min-h-[34px]">
                    <input
                      type="checkbox"
                      checked={hasLaptop}
                      onChange={(e) => onToggleLaptop(e.target.checked)}
                      className="accent-[#2B82FF] w-4 h-4"
                    />
                    <span>لدي جهاز لابتوب للتدريب</span>
                  </label>
                </div>
              )}
            </div>

            {/* Row 4: Courses View Mode & Saved Filter */}
            <div className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                  <LayoutGrid className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">طريقة عرض الدورات</div>
                  <div className="text-xs text-slate-600 dark:text-blue-200/75 mt-0.5">
                    بطاقات، جدول كامل، السعة، أو المحفوظة فقط
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onToggleCoursesSavedOnly}
                  className={`min-h-[36px] px-3 py-1 rounded-full text-xs font-semibold border flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                    coursesSavedOnly
                      ? 'bg-rose-500 border-rose-400 text-white shadow-sm'
                      : 'bg-[#DCEBFF] dark:bg-[#05143B] border-blue-300/80 dark:border-blue-400/20 text-[#0E3A9E] dark:text-blue-100 hover:border-rose-400'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${coursesSavedOnly ? 'fill-current' : ''}`} />
                  <span>المحفوظة ({savedCoursesCount})</span>
                </button>
                <div className="inline-flex items-center p-1 rounded-full bg-[#DCEBFF] dark:bg-[#05143B] border border-blue-300/80 dark:border-blue-400/20">
                  <button
                    type="button"
                    onClick={() => onChangeCoursesViewMode('grid')}
                    className={`min-h-[32px] px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-all cursor-pointer ${
                      coursesViewMode === 'grid'
                        ? 'bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] text-white shadow-sm'
                        : 'text-slate-600 dark:text-blue-100/75 hover:text-[#1565FF] dark:hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="w-3 h-3" />
                    <span>بطاقات</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeCoursesViewMode('table')}
                    className={`min-h-[32px] px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-all cursor-pointer ${
                      coursesViewMode === 'table'
                        ? 'bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] text-white shadow-sm'
                        : 'text-slate-600 dark:text-blue-100/75 hover:text-[#1565FF] dark:hover:text-white'
                    }`}
                  >
                    <TableIcon className="w-3 h-3" />
                    <span>جدول كامل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeCoursesViewMode('chart')}
                    className={`min-h-[32px] px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-all cursor-pointer ${
                      coursesViewMode === 'chart'
                        ? 'bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] text-white shadow-sm'
                        : 'text-slate-600 dark:text-blue-100/75 hover:text-[#1565FF] dark:hover:text-white'
                    }`}
                  >
                    <BarChart3 className="w-3 h-3" />
                    <span>السعة</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Row 5 (Admin Only): Quick Academy Control */}
            {isAdmin && (
              <div>
                <button
                  type="button"
                  onClick={() => setExpandedPref(expandedPref === 'admin' ? null : 'admin')}
                  className="w-full min-h-[56px] px-4 py-2.5 flex items-center justify-between gap-3 text-right hover:bg-[#DCEBFF]/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                      <RefreshCw className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">تحكم الإدارة السريع</div>
                      <div className="text-xs text-slate-500 dark:text-blue-200/75 mt-0.5">
                        تعديل اسم الأكاديمية أو إعادة بناء البيانات
                      </div>
                    </div>
                  </div>
                </button>
                {expandedPref === 'admin' && (
                  <div className="px-4 pb-4 pt-1 space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={academyNameDraft}
                        onChange={(e) => setAcademyNameDraft(e.target.value)}
                        className="flex-1 min-h-[38px] px-3 py-1.5 rounded-2xl border border-blue-300/80 dark:border-blue-400/25 bg-[#F5F9FF] dark:bg-[#05143B] text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => onUpdateAcademyName(academyNameDraft)}
                        className="min-h-[38px] px-4 py-1.5 rounded-full bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] text-white text-xs font-semibold cursor-pointer"
                      >
                        حفظ الاسم
                      </button>
                      <button
                        type="button"
                        onClick={onResetDb}
                        className="min-h-[38px] px-4 py-1.5 rounded-full border border-blue-300/80 dark:border-blue-400/25 bg-[#DCEBFF] dark:bg-transparent text-xs font-medium text-slate-700 dark:text-blue-100 hover:bg-[#C8DFFF] dark:hover:bg-white/10 cursor-pointer"
                      >
                        إعادة بناء البيانات
                      </button>
                    </div>
                    {sidebarNotice && (
                      <div className="rounded-2xl border border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                        {sidebarNotice}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Support & Reference Info List */}
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">الدعم والمعلومات</h3>
          <div className="rounded-3xl bg-[#EEF5FF] dark:bg-[#0A1F55]/85 border border-blue-300/70 dark:border-blue-400/20 divide-y divide-blue-200/70 dark:divide-blue-400/15 shadow-sm">
            <div className="px-4 py-3.5 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                <KeyRound className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">أكواد المتدربين للتجربة</div>
                <div className="text-xs text-slate-500 dark:text-blue-200/75 mt-0.5 font-mono">
                  STU-101 (متوسط) · STU-102 (مبتدئ) · STU-103 (متقدم)
                </div>
              </div>
            </div>

            <div className="px-4 py-3.5 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#C8DFFF] dark:bg-[#061847] border border-blue-200/80 dark:border-blue-300/25 text-[#1565FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                <Info className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">سياسة الأكاديمية</div>
                <div className="text-xs text-slate-500 dark:text-blue-200/75 mt-0.5 leading-relaxed">
                  {settings.academy_policy}
                </div>
              </div>
            </div>
          </div>
        </section>
      </motion.div>
    </motion.div>
  );
};
