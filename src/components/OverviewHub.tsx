import React, { useMemo, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Code2,
  Cpu,
  Database,
  Heart,
  LayoutGrid,
  PlayCircle,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Trash2,
} from 'lucide-react';
import type { Course, SmartRecommendation, StudentJourney } from '../types';
import { Marquee, TiltCard } from './MotionPrimitives';
import { StudentJourneyCard } from './StudentJourneyCard';
import codingLabImg from '../assets/images/programming_coding_lab_1797189375226.jpg';
import loginBgImg from '../assets/images/programming_login_bg_1797189375602.jpg';
import campusImg from '../assets/images/academy_campus_banner_1797185751579.jpg';
import heroImg from '../assets/images/academy_login_hero_1797185750949.jpg';

export type AppTabId =
  | 'hub'
  | 'chat'
  | 'courses'
  | 'plan'
  | 'study'
  | 'energy'
  | 'students'
  | 'approvals'
  | 'settings'
  | 'profile'
  | 'support'
  | 'calendar';

interface OverviewHubProps {
  isAdmin: boolean;
  courses: Course[];
  savedCourses: string[];
  onToggleSaveCourse: (code: string) => Promise<void>;
  onDeleteCourse?: (code: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  counts: {
    courses: number;
    sections: number;
    availableSeats: number;
    pendingApprovals: number;
    enrollments: number;
    students: number;
  };
  onNavigate: (tab: AppTabId) => void;
  journey?: StudentJourney;
  recommendations?: SmartRecommendation[];
}

const COURSE_IMAGES = [codingLabImg, heroImg, campusImg, loginBgImg];
const YOUTUBE_PROGRAMMING_URL = 'https://www.youtube.com/?app=desktop&hl=ar';

const CATEGORY_TILES: Array<{
  id: string;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'ALL', label: 'الكل', icon: <LayoutGrid className="w-5 h-5" /> },
  { id: 'SAVED', label: 'المحفوظة', icon: <Heart className="w-5 h-5" /> },
  { id: 'SOFTWARE', label: 'البرمجة والويب', icon: <Code2 className="w-5 h-5" /> },
  { id: 'AI', label: 'الذكاء والبيانات', icon: <Cpu className="w-5 h-5" /> },
  { id: 'DB', label: 'قواعد البيانات', icon: <Database className="w-5 h-5" /> },
  { id: 'SEC', label: 'الأمن السيبراني', icon: <ShieldCheck className="w-5 h-5" /> },
];

export const OverviewHub: React.FC<OverviewHubProps> = ({
  isAdmin,
  courses,
  savedCourses,
  onToggleSaveCourse,
  onDeleteCourse,
  counts,
  onNavigate,
  journey,
  recommendations = [],
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [levelFilter, setLevelFilter] = useState<string>('ALL');
  const [activeCategory, setActiveCategory] = useState<string>('ALL');
  const [heroSlide, setHeroSlide] = useState<number>(0);
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start end', 'end start'],
  });
  const heroY = useTransform(scrollYProgress, [0, 1], [28, -28]);
  const heroScale = useTransform(scrollYProgress, [0, 0.5, 1], [0.97, 1, 1.035]);

  const slides: Array<{
    title: string;
    subtitle: string;
    ctaLabel: string;
    targetTab: AppTabId;
    image: string;
  }> = [
    {
      title: 'طوّر مهاراتك البرمجية بخطوات عملية',
      subtitle: `${counts.courses} دورات متخصصة و ${counts.availableSeats} مقعداً متاحاً للتسجيل الفوري في المسارات الحديثة.`,
      ctaLabel: 'استكشف الدورات',
      targetTab: 'courses',
      image: codingLabImg,
    },
    {
      title: 'مساعدك الأكاديمي الذكي معك دائماً',
      subtitle: 'استفسر عن أي مسار تدريبي، افحص وضعك، أو ارفع طلب تسجيلك بكل سلاسة.',
      ctaLabel: 'تحدث مع المساعد',
      targetTab: 'chat',
      image: heroImg,
    },
    {
      title: 'مؤقت دراسة وملخصات منظمة لموادك',
      subtitle: 'نظّم جلسات تركيزك واحفظ أهم مفاهيم كل مادة في مساحتك الدراسية الخاصة.',
      ctaLabel: 'ابدأ المذاكرة',
      targetTab: 'study',
      image: campusImg,
    },
  ];

  const currentSlide = slides[heroSlide] || slides[0];

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((c) => {
      if (activeCategory === 'SAVED' && !savedCourses.includes(c.code)) return false;
      if (activeCategory === 'SOFTWARE' && !c.track_name.includes('البرمجيات')) return false;
      if (activeCategory === 'AI' && !c.track_name.includes('الذكاء')) return false;
      if (activeCategory === 'DB' && !c.track_name.includes('قواعد البيانات')) return false;
      if (activeCategory === 'SEC' && !c.track_name.includes('الأمن')) return false;
      if (levelFilter !== 'ALL' && !c.level.includes(levelFilter)) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.track_name.toLowerCase().includes(q)
      );
    });
  }, [courses, savedCourses, activeCategory, levelFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <Marquee
        items={[
          'تعلّم بلا حدود',
          'مسارات تدريبية ذكية',
          'أكاديمية المنارة',
          'مشاريع وتقارير فورية',
          'رحلتك تبدأ هنا',
        ]}
        speed={34}
      />
      {journey && <StudentJourneyCard journey={journey} />}
      {recommendations.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-violet-700 dark:text-violet-200">
                <Sparkles className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
                <span>مختارة لك بواسطة Acadex</span>
              </div>
              <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">توصيات ذكية تناسب رحلتك</h2>
            </div>
            <span className="text-[10px] font-semibold text-slate-500 dark:text-violet-100/65">
              تحديث مباشر حسب ملفك
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {recommendations.map((recommendation) => (
              <button
                key={recommendation.courseCode}
                type="button"
                onClick={() => onNavigate('courses')}
                className="group rounded-[24px] border border-violet-200/60 bg-gradient-to-br from-violet-50/90 to-cyan-50/70 p-4 text-right shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg dark:border-violet-300/15 dark:from-violet-400/10 dark:to-cyan-400/10"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-violet-100 px-2 py-1 text-[10px] font-bold text-violet-700 dark:bg-violet-400/15 dark:text-violet-200">
                    {recommendation.matchScore}% توافق
                  </span>
                  <span className="font-mono text-[10px] font-bold text-cyan-700 dark:text-cyan-200">
                    {recommendation.courseCode}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">{recommendation.title}</h3>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-violet-100/70">
                  {recommendation.reason}
                </p>
                <div className="mt-3 flex items-center justify-between text-[10px] font-semibold text-slate-500 dark:text-violet-100/65">
                  <span>{recommendation.level}</span>
                  <span>{recommendation.fee} د.أ</span>
                </div>
              </button>
            ))}
          </div>
      </section>
      )}
      {/* 1. Pill Search Bar + Filter Toggle Button */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 dark:text-blue-200/70 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن دورة، مسار، أو رمز..."
              className="w-full min-h-[46px] pr-11 pl-4 py-2.5 rounded-full bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl border border-blue-300/80 dark:border-blue-300/25 text-sm text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-blue-200/60 shadow-sm focus:outline-none focus:border-[#2B7FFF]"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            aria-label="تصفية المستوى"
            className={`w-[46px] h-[46px] rounded-full border flex items-center justify-center shrink-0 transition-all cursor-pointer shadow-sm ${
              showFilters || levelFilter !== 'ALL'
                ? 'bg-gradient-to-b from-[#2B82FF] to-[#0E53D6] border-blue-300/40 text-white shadow-blue-600/35'
                : 'bg-[#C8DFFF] dark:bg-[#061847]/92 backdrop-blur-xl border-blue-300/80 dark:border-blue-300/25 text-[#0E3A9E] dark:text-blue-100 hover:border-[#2B7FFF]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        {showFilters && (
          <div className="flex flex-wrap items-center gap-2 px-1">
            {['ALL', 'مبتدئ', 'متوسط', 'متقدم'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                  levelFilter === lvl
                    ? 'bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] border-blue-300/40 text-white shadow-sm shadow-blue-600/30'
                    : 'bg-[#C8DFFF] dark:bg-[#061847]/90 border-blue-300/80 dark:border-blue-300/20 text-slate-800 dark:text-blue-100/85'
                }`}
              >
                {lvl === 'ALL' ? 'جميع المستويات' : lvl}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 2. Featured Hero Banner Card (FitRise Cobalt Hero Aesthetic) */}
      <motion.section ref={heroRef} className="space-y-3" style={{ y: heroY, scale: heroScale }}>
        <div className="acadex-shimmer group relative rounded-3xl overflow-hidden bg-gradient-to-l from-[#242B46] via-[#4C3F78] to-[#176873] border border-violet-300/25 shadow-[0_20px_50px_-14px_rgba(46,16,101,0.45)]">
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_22%_20%,rgba(196,181,253,0.22),transparent_28%),radial-gradient(circle_at_80%_70%,rgba(34,211,238,0.15),transparent_30%)]" />
          <div aria-hidden="true" className="absolute left-5 top-5 z-10 flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold text-violet-100 backdrop-blur-md">
            <Sparkles className="h-3 w-3 text-cyan-200" />
            <span>منصة تعلم ذكية</span>
          </div>
          <button
            type="button"
            aria-label="الشريحة السابقة"
            onClick={() => setHeroSlide((prev) => (prev - 1 + slides.length) % slides.length)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-[#041232]/55 hover:bg-[#041232]/80 backdrop-blur-md border border-blue-300/25 text-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all duration-200 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="الشريحة التالية"
            onClick={() => setHeroSlide((prev) => (prev + 1) % slides.length)}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-[#041232]/55 hover:bg-[#041232]/80 backdrop-blur-md border border-blue-300/25 text-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all duration-200 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="grid grid-cols-1 md:grid-cols-12 items-center">
            <div className="md:col-span-7 p-6 sm:p-8 space-y-4 text-right relative z-10">
              <h1 className="text-2xl sm:text-3xl font-bold text-white leading-snug">
                {currentSlide.title}
              </h1>
              <p className="text-xs sm:text-sm text-blue-100/85 leading-relaxed max-w-md">
                {currentSlide.subtitle}
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate(currentSlide.targetTab)}
                  className="min-h-[42px] px-6 py-2 rounded-full bg-[#EEF5FF] text-[#062266] text-xs sm:text-sm font-bold hover:bg-[#DCEBFF] transition-all shadow-md shadow-blue-950/30 cursor-pointer"
                >
                  {currentSlide.ctaLabel}
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onNavigate('approvals')}
                    className="min-h-[42px] px-4 py-2 rounded-full bg-white/12 hover:bg-white/20 border border-blue-200/25 text-white text-xs font-semibold cursor-pointer tabular-nums"
                  >
                    الموافقات المعلقة ({counts.pendingApprovals})
                  </button>
                )}
              </div>
            </div>

            <div className="md:col-span-5 h-44 md:h-64 relative overflow-hidden">
              <img
                src={currentSlide.image}
                alt={currentSlide.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div className="hidden md:block absolute inset-y-0 right-0 w-20 bg-gradient-to-l from-[#4C3F78] to-transparent" />
            </div>
          </div>
        </div>

        {/* Carousel Dots */}
        <div className="flex items-center justify-center gap-2">
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`الشريحة ${idx + 1}`}
              onClick={() => setHeroSlide(idx)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                heroSlide === idx
                  ? 'w-5 bg-[#2B82FF] dark:bg-[#60A5FA]'
                  : 'w-2 bg-blue-300/80 dark:bg-blue-300/30 hover:bg-blue-400/80'
              }`}
            />
          ))}
        </div>
      </motion.section>

      {/* 3. Horizontal Category Icon Tiles (Active Glowing Cobalt Gradient Tile) */}
      <section className="flex items-start justify-between sm:justify-start gap-3 sm:gap-5 overflow-x-auto pb-1">
        {CATEGORY_TILES.map((cat) => {
          const active = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className="flex flex-col items-center gap-2 shrink-0 group cursor-pointer"
            >
              <div
                className={`w-14 h-14 rounded-2xl border flex items-center justify-center transition-all ${
                  active
                    ? 'bg-gradient-to-b from-[#2B82FF] to-[#0E53D6] border-blue-300/50 text-white shadow-lg shadow-blue-600/35'
                    : 'bg-[#C8DFFF] dark:bg-[#061847]/92 backdrop-blur-md border-blue-300/85 dark:border-blue-300/25 text-[#0E3A9E] dark:text-blue-100 group-hover:border-[#2B7FFF]'
                }`}
              >
                {cat.icon}
              </div>
              <span
                className={`text-xs font-semibold whitespace-nowrap ${
                  active ? 'text-[#1565FF] dark:text-[#60A5FA]' : 'text-slate-700 dark:text-blue-100/90'
                }`}
              >
                {cat.label}
              </span>
            </button>
          );
        })}

        <a
          href={YOUTUBE_PROGRAMMING_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center gap-2 shrink-0 group cursor-pointer"
        >
          <div className="w-14 h-14 rounded-2xl border bg-[#C8DFFF] dark:bg-[#061847]/92 backdrop-blur-md border-rose-300/80 dark:border-rose-400/30 text-rose-600 dark:text-rose-400 group-hover:bg-rose-600 group-hover:text-white group-hover:border-rose-500 flex items-center justify-center transition-all shadow-sm">
            <PlayCircle className="w-5 h-5" />
          </div>
          <span className="text-xs font-semibold whitespace-nowrap text-slate-700 dark:text-blue-100/90 group-hover:text-rose-600 dark:group-hover:text-rose-400">
            فيديوهات البرمجة
          </span>
        </a>

        <button
          type="button"
          onClick={() => onNavigate('study')}
          className="flex flex-col items-center gap-2 shrink-0 group cursor-pointer"
        >
          <div className="w-14 h-14 rounded-2xl border bg-[#C8DFFF] dark:bg-[#061847]/92 backdrop-blur-md border-blue-300/85 dark:border-blue-300/25 text-[#0E3A9E] dark:text-blue-100 group-hover:border-[#2B7FFF] flex items-center justify-center transition-all">
            <Timer className="w-5 h-5" />
          </div>
          <span className="text-xs font-semibold whitespace-nowrap text-slate-700 dark:text-blue-100/90">
            مؤقت الدراسة
          </span>
        </button>
      </section>

      {/* 4. Featured Courses Showcase (Cobalt Glass + Photographic Explore Styling) */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            أبرز الدورات التدريبية
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="text-xs font-semibold text-[#1565FF] dark:text-[#60A5FA] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>عرض الكل</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>

        {filteredCourses.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-blue-300 dark:border-blue-300/25 bg-[#E5F0FF]/90 dark:bg-[#0A2363]/75 backdrop-blur-md p-8 text-center text-xs text-slate-600 dark:text-blue-200/75">
            لا توجد دورات مطابقة لبحثك الحالي.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredCourses.slice(0, activeCategory === 'SAVED' ? filteredCourses.length : 8).map((course, idx) => {
              const isFav = savedCourses.includes(course.code);
              const thumb = COURSE_IMAGES[idx % COURSE_IMAGES.length];
              return (
                <TiltCard
                  key={course.code}
                  className="rounded-3xl bg-[#EEF5FF]/95 dark:bg-[#0A2363]/85 backdrop-blur-xl border border-blue-300/75 dark:border-blue-300/25 p-3 flex flex-col justify-between gap-3 shadow-sm hover:border-[#2B7FFF] dark:hover:border-blue-300/45 transition-all"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate('courses')}
                    className="text-right space-y-2.5 cursor-pointer w-full"
                  >
                    <div className="relative h-32 rounded-2xl overflow-hidden bg-[#041438]">
                      <img
                        src={thumb}
                        alt={course.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#031233]/85 via-transparent to-transparent" />
                      <span className="absolute bottom-2 right-2.5 text-[10px] font-semibold text-blue-100">
                        {course.level} · {course.code}
                      </span>
                    </div>
                    <div className="px-0.5">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                        {course.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-blue-200/75 mt-0.5 flex items-center gap-1.5">
                        <BookOpen className="w-3 h-3 shrink-0 text-[#2B82FF] dark:text-[#60A5FA]" />
                        <span className="truncate">{course.track_name}</span>
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center justify-between pt-1.5 px-0.5 border-t border-blue-200/70 dark:border-blue-400/15">
                    <span className="text-sm font-bold text-[#1565FF] dark:text-[#60A5FA] tabular-nums">
                      {Number(course.fee_jod || 0).toFixed(0)} د.أ
                    </span>
                    <div className="flex items-center gap-1">
                      {course.track_name.includes('البرمجيات') && (
                        <a
                          href={YOUTUBE_PROGRAMMING_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="فيديوهات البرمجة على YouTube"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 hover:bg-rose-600 hover:text-white text-[10px] font-semibold transition-colors"
                        >
                          <PlayCircle className="w-3 h-3" />
                          <span>يوتيوب</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleSaveCourse(course.code)}
                        aria-label={isFav ? 'حذف من المحفوظات' : 'حفظ الدورة'}
                        title={isFav ? 'حذف من المحفوظات' : 'حفظ الدورة'}
                        className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                          isFav
                            ? 'text-rose-500 bg-rose-50 dark:bg-rose-500/20'
                            : 'text-slate-400 dark:text-blue-200/60 hover:text-rose-500'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                      {isAdmin && onDeleteCourse && (
                        <button
                          type="button"
                          onClick={() => onDeleteCourse(course.code)}
                          aria-label={`حذف الدورة ${course.code}`}
                          title="حذف الدورة"
                          className="p-1.5 rounded-full text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/20 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </TiltCard>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
