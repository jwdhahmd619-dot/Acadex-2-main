import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  ClipboardList,
  Headphones,
  Home,
  LogOut,
  MessageSquare,
  Search,
  Settings,
  Timer,
  UserRound,
  UsersRound,
  Zap,
} from 'lucide-react';
import type { AppStatePayload, MenuLabels, UserSession } from './types';
import { apiUrl, mobileApiConfigurationError } from './api';
import { AuthScreen } from './components/AuthScreen';
import type { AppTabId } from './components/OverviewHub';
import { InstallAppButton } from './components/InstallAppButton';
import { CursorGlow, PageTransition, SkeletonBlock, SmoothScrollProvider } from './components/MotionPrimitives';
import { LivingBackground } from './components/LivingBackground';
import { MiniAIAssistant } from './components/MiniAIAssistant';

const ChatTab = lazy(() => import('./components/ChatTab').then((module) => ({ default: module.ChatTab })));
const OverviewHub = lazy(() => import('./components/OverviewHub').then((module) => ({ default: module.OverviewHub })));
const CoursesTab = lazy(() => import('./components/CoursesTab').then((module) => ({ default: module.CoursesTab })));
const PlanTab = lazy(() => import('./components/PlanTab').then((module) => ({ default: module.PlanTab })));
const StudyHubTab = lazy(() => import('./components/StudyHubTab').then((module) => ({ default: module.StudyHubTab })));
const PreferencesModal = lazy(() => import('./components/PreferencesModal').then((module) => ({ default: module.PreferencesModal })));
const ApprovalsTab = lazy(() => import('./components/AdminTabs').then((module) => ({ default: module.ApprovalsTab })));
const SettingsTab = lazy(() => import('./components/AdminTabs').then((module) => ({ default: module.SettingsTab })));
const StudentsTab = lazy(() => import('./components/AdminTabs').then((module) => ({ default: module.StudentsTab })));
const StudentEnergyTab = lazy(() => import('./components/StudentEnergyTab').then((module) => ({ default: module.StudentEnergyTab })));
const GlobalCommandPalette = lazy(() => import('./components/GlobalCommandPalette').then((module) => ({ default: module.GlobalCommandPalette })));
const ProfileHub = lazy(() => import('./components/ProfileHub').then((module) => ({ default: module.ProfileHub })));
const SupportHub = lazy(() => import('./components/SupportHub').then((module) => ({ default: module.SupportHub })));
const CalendarHub = lazy(() => import('./components/CalendarHub').then((module) => ({ default: module.CalendarHub })));

const SESSION_STORAGE_KEY = 'acadex_user_session_v1';

function getStoredSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY) || sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserSession;
    if (
      parsed &&
      parsed.username &&
      parsed.token &&
      (parsed.role === 'admin' || parsed.role === 'student')
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function authenticatedFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const session = getStoredSession();
  const headers = new Headers(init?.headers);
  if (session?.token) {
    headers.set('x-acadex-token', session.token);
  }
  const requestUrl = typeof input === 'string' ? apiUrl(input) : input;
  return fetch(requestUrl, { ...init, headers });
}

function readStoredSession(): UserSession | null {
  return getStoredSession();
}

export default function App() {
  const [user, setUser] = useState<UserSession | null>(() => readStoredSession());
  const [selectedGov, setSelectedGov] = useState('عمّان');
  const [studyMode, setStudyMode] = useState('مسائي');
  const [needCertificate, setNeedCertificate] = useState(true);
  const [needInstallment, setNeedInstallment] = useState(false);
  const [hasLaptop, setHasLaptop] = useState(true);
  const [coursesViewMode, setCoursesViewMode] = useState<'grid' | 'table' | 'chart'>('grid');
  const [coursesSavedOnly, setCoursesSavedOnly] = useState(false);

  const [appState, setAppState] = useState<AppStatePayload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AppTabId>('hub');
  const [selectedStudentCode, setSelectedStudentCode] = useState(
    () => readStoredSession()?.studentCode ?? 'STU-101',
  );
  const [sendingChat, setSendingChat] = useState(false);
  const [sidebarNotice, setSidebarNotice] = useState('');
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [dockOpen, setDockOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const dockHideTimerRef = useRef<number | null>(null);

  const openDock = useCallback(() => {
    if (dockHideTimerRef.current !== null) {
      window.clearTimeout(dockHideTimerRef.current);
      dockHideTimerRef.current = null;
    }
    setDockOpen(true);
  }, []);

  const scheduleCloseDock = useCallback(() => {
    if (dockHideTimerRef.current !== null) {
      window.clearTimeout(dockHideTimerRef.current);
    }
    dockHideTimerRef.current = window.setTimeout(() => {
      setDockOpen(false);
      dockHideTimerRef.current = null;
    }, 200);
  }, []);

  useEffect(() => {
    return () => {
      if (dockHideTimerRef.current !== null) {
        window.clearTimeout(dockHideTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.style.colorScheme = 'dark';
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      setIsScrolled(y > 36);
      const height = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(height > 0 ? Math.min(100, (y / height) * 100) : 0);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [activeTab]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const fetchState = useCallback(async (session: UserSession, gov: string): Promise<boolean> => {
    try {
      const params = new URLSearchParams({
        username: session.username,
        role: session.role,
        gov,
      });
      const res = await authenticatedFetch(`/api/state?${params.toString()}`);
      if (res.ok) {
        const data: AppStatePayload = await res.json();
        setAppState(data);
        setLoadError(null);
        return true;
      }
      if (res.status === 401) {
        setUser(null);
        setAppState(null);
        setLoadError(null);
        try {
          localStorage.removeItem(SESSION_STORAGE_KEY);
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
        } catch {
          // Ignore storage errors
        }
        return false;
      }
      setLoadError('تعذر تحميل بيانات الأكاديمية من الخادم.');
      return false;
    } catch (error) {
      setLoadError(
        error instanceof Error && error.message === mobileApiConfigurationError
          ? error.message
          : 'تعذر الاتصال بالخادم حالياً.',
      );
      return false;
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchState(user, selectedGov);
    }
  }, [user, selectedGov, activeTab, fetchState]);

  useEffect(() => {
    if (!user) return;
    if (activeTab !== 'approvals' && activeTab !== 'plan' && activeTab !== 'hub') return;
    const timer = window.setInterval(() => {
      fetchState(user, selectedGov);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [user, selectedGov, activeTab, fetchState]);

  const updateSession = useCallback((nextUser: UserSession | null, persist = true) => {
    setUser(nextUser);
    try {
      if (nextUser) {
        if (persist) {
          localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextUser));
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
        } else {
          sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextUser));
          localStorage.removeItem(SESSION_STORAGE_KEY);
        }
      } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  if (!user) {
    return (
      <SmoothScrollProvider>
        <CursorGlow />
        <>
          <LivingBackground subtle />
          <AuthScreen
            onLoginSuccess={(loggedInUser, rememberMe = true) => {
              setLoadError(null);
              updateSession(loggedInUser, rememberMe);
              setSelectedStudentCode(loggedInUser.studentCode ?? 'STU-101');
              setActiveTab('hub');
            }}
          />
        </>
      </SmoothScrollProvider>
    );
  }

  if (!appState) {
    return (
      <div className="min-h-screen bg-[#EEF2FF] dark:bg-[#1B2238] p-4 sm:p-8">
        <div className="mx-auto max-w-5xl space-y-5">
          <SkeletonBlock className="h-20 w-full" rounded="rounded-[24px]" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SkeletonBlock className="h-40" />
            <SkeletonBlock className="h-40" />
            <SkeletonBlock className="h-40" />
          </div>
          <SkeletonBlock className="h-72 w-full" rounded="rounded-[28px]" />
        </div>
        <div className="mt-5 text-center text-sm text-slate-600 dark:text-slate-200">
          {loadError || 'جاري تحميل بيانات الأكاديمية...'}
        </div>
        {loadError && (
          <button
            type="button"
            onClick={() => fetchState(user, selectedGov)}
            className="min-h-[38px] px-5 py-1.5 rounded-full bg-gradient-to-r from-[#2B82FF] to-[#0E53D6] text-white text-xs font-bold cursor-pointer"
          >
            إعادة المحاولة
          </button>
        )}
        </div>
    );
  }

  const isAdmin = user.role === 'admin';
  const {
    courses,
    sections,
    students,
    approvals,
    enrollments,
    savedCourses = [],
    settings,
    chatMessages,
    journey,
    smartRecommendations,
  } = appState;
  const totalAvailableSeats = sections.reduce((sum, s) => sum + Number(s.available_seats || 0), 0);
  const pendingApprovalsCount = approvals.filter((a) => a.status === 'PENDING').length;

  const handleSendMessage = async (text: string, attachments: import('./types').ChatAttachment[] = []) => {
    setSendingChat(true);
    const extraPrefs: string[] = [];
    if (needCertificate) extraPrefs.push('شهادة إتمام معتمدة');
    if (needInstallment) extraPrefs.push('تقسيط رسوم الدورة');
    if (hasLaptop) extraPrefs.push('لابتوب متوفر');
    const prefsText = extraPrefs.length > 0 ? extraPrefs.join('، ') : 'لا يوجد';

    setAppState((prev) =>
      prev
        ? {
            ...prev,
            chatMessages: [
              ...prev.chatMessages,
              { role: 'user', content: text || 'يرجى تحليل المرفقات المرسلة.', logs: [], attachments },
              { role: 'assistant', content: '', logs: [] },
            ],
          }
        : prev,
    );

    let toolUsed = false;

    try {
      const res = await authenticatedFetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: user.username,
          role: user.role,
          gov: selectedGov,
          studyMode,
          prefsText,
          message: text,
          attachments,
        }),
      });

      if (!res.ok || !res.body) {
        const fallbackRes = await authenticatedFetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            gov: selectedGov,
            studyMode,
            prefsText,
            message: text,
            attachments,
          }),
        });
        if (fallbackRes.ok) {
          const fallbackData = await fallbackRes.json();
          if (Array.isArray(fallbackData.chatMessages)) {
            setAppState((prev) =>
              prev ? { ...prev, chatMessages: fallbackData.chatMessages } : prev,
            );
          }
        } else {
          const synced = await fetchState(user, selectedGov);
          if (!synced) {
            setAppState((prev) => {
              if (!prev || prev.chatMessages.length === 0) return prev;
              const updated = [...prev.chatMessages];
              const last = updated[updated.length - 1];
              if (last && last.role === 'assistant' && !last.content) {
                updated[updated.length - 1] = {
                  ...last,
                  content: 'تعذر الوصول إلى المساعد الذكي حالياً. يرجى المحاولة مرة أخرى.',
                };
              }
              return { ...prev, chatMessages: updated };
            });
          }
        }
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const evt of events) {
          const line = evt
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!line) continue;
          try {
            const payload = JSON.parse(line.slice(6)) as {
              type?: string;
              text?: string;
              chatMessages?: AppStatePayload['chatMessages'];
              toolUsed?: boolean;
            };
            if (payload.type === 'delta' && payload.text) {
              const delta = payload.text;
              setAppState((prev) => {
                if (!prev || prev.chatMessages.length === 0) return prev;
                const updated = [...prev.chatMessages];
                const lastIdx = updated.length - 1;
                const last = updated[lastIdx];
                if (last && last.role === 'assistant') {
                  updated[lastIdx] = { ...last, content: last.content + delta };
                }
                return { ...prev, chatMessages: updated };
              });
            } else if (payload.type === 'done') {
              toolUsed = Boolean(payload.toolUsed);
              if (Array.isArray(payload.chatMessages)) {
                setAppState((prev) =>
                  prev ? { ...prev, chatMessages: payload.chatMessages! } : prev,
                );
              }
            }
          } catch {
            // Ignore malformed partial SSE chunk
          }
        }
      }

      if (toolUsed) {
        await fetchState(user, selectedGov);
      }
    } catch {
      const synced = await fetchState(user, selectedGov);
      if (!synced) {
        setAppState((prev) => {
          if (!prev || prev.chatMessages.length === 0) return prev;
          const updated = [...prev.chatMessages];
          const last = updated[updated.length - 1];
          if (last && last.role === 'assistant' && !last.content) {
            updated[updated.length - 1] = {
              ...last,
              content: 'انقطع الاتصال أثناء استقبال الرد. يرجى المحاولة مرة أخرى.',
            };
          }
          return { ...prev, chatMessages: updated };
        });
      }
    } finally {
      setSendingChat(false);
    }
  };

  const handleClearChat = async () => {
    try {
      await authenticatedFetch('/api/chat/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user.username, role: user.role, gov: selectedGov }),
      });
      await fetchState(user, selectedGov);
    } catch {
      // Ignore network errors
    }
  };

  const handleAddCourse = async (payload: Record<string, unknown>) => {
    try {
      const res = await authenticatedFetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleUpdateStudent = async (code: string, payload: Record<string, unknown>) => {
    try {
      const res = await authenticatedFetch(`/api/students/${encodeURIComponent(code)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleSubmitApproval = async (payload: {
    student_code: string;
    section_id: number;
    note?: string;
  }) => {
    try {
      const res = await authenticatedFetch('/api/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleApprove = async (id: number) => {
    try {
      const res = await authenticatedFetch(`/api/approvals/${id}/approve`, { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleReject = async (id: number) => {
    try {
      const res = await authenticatedFetch(`/api/approvals/${id}/reject`, { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleSaveSettings = async (payload: { academy_policy: string; menu_labels: MenuLabels }) => {
    try {
      await authenticatedFetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      await fetchState(user, selectedGov);
    } catch {
      // Ignore network errors
    }
  };

  const handleUpdateAcademyName = async (name: string) => {
    if (!name.trim()) return;
    try {
      await authenticatedFetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ academy_name: name.trim() }),
      });
      await fetchState(user, selectedGov);
    } catch {
      // Ignore network errors
    }
  };

  const handleResetDb = async () => {
    try {
      const res = await authenticatedFetch('/api/admin/reset-db', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.ok) {
        setSidebarNotice(data.message);
        await fetchState(user, selectedGov);
        setTimeout(() => setSidebarNotice(''), 3500);
      }
    } catch {
      // Ignore network errors
    }
  };

  const handleToggleSaveCourse = async (courseCode: string) => {
    const cleanCode = courseCode.trim().toUpperCase();
    const isSaved = savedCourses.includes(cleanCode);
    try {
      const res = isSaved
        ? await authenticatedFetch(`/api/saved-courses/${encodeURIComponent(cleanCode)}`, {
            method: 'DELETE',
          })
        : await authenticatedFetch('/api/saved-courses', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: user.username, course_code: cleanCode }),
          });
      const data = await res.json();
      if (res.ok && data.ok && Array.isArray(data.savedCourses)) {
        setAppState((prev) => (prev ? { ...prev, savedCourses: data.savedCourses } : prev));
      }
    } catch {
      // Ignore network errors
    }
  };

  const handleDeleteCourse = async (courseCode: string) => {
    try {
      const res = await authenticatedFetch(`/api/courses/${encodeURIComponent(courseCode)}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleDeleteSection = async (sectionId: number) => {
    try {
      const res = await authenticatedFetch(`/api/sections/${sectionId}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleDeleteApproval = async (id: number) => {
    try {
      const res = await authenticatedFetch(`/api/approvals/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleDeleteEnrollment = async (id: number) => {
    try {
      const res = await authenticatedFetch(`/api/enrollments/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleUpdateEnrollment = async (id: number, payload: Record<string, unknown>) => {
    try {
      const res = await authenticatedFetch(`/api/enrollments/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleLogout = () => {
    void authenticatedFetch('/api/auth/logout', { method: 'POST' });
    updateSession(null);
    setAppState(null);
  };

  const handleAskFromPalette = (prompt: string) => {
    setActiveTab('chat');
    window.setTimeout(() => void handleSendMessage(prompt), 120);
  };

  const handleSubmitSupport = async (subject: string, message: string) => {
    try {
      const res = await authenticatedFetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, message }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        await fetchState(user, selectedGov);
      }
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleCreateCalendarEvent = async (payload: {
    title: string;
    description: string;
    starts_at: string;
    reminder_minutes: number;
    color: 'violet' | 'cyan' | 'rose' | 'amber';
  }) => {
    try {
      const res = await authenticatedFetch('/api/calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.ok) await fetchState(user, selectedGov);
      return data;
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleToggleCalendarEvent = async (id: number, completed: boolean) => {
    await authenticatedFetch(`/api/calendar/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed }),
    });
    await fetchState(user, selectedGov);
  };

  const handleDeleteCalendarEvent = async (id: number) => {
    await authenticatedFetch(`/api/calendar/${id}`, { method: 'DELETE' });
    await fetchState(user, selectedGov);
  };

  const topNavLinks: Array<{ id: AppTabId; label: string }> = isAdmin
    ? [
        { id: 'hub', label: 'الرئيسية' },
        { id: 'chat', label: 'المساعد' },
        { id: 'courses', label: 'الدورات' },
        { id: 'study', label: 'الدراسة' },
        { id: 'calendar', label: 'التقويم' },
        { id: 'approvals', label: 'الموافقات' },
        { id: 'students', label: 'الطلاب' },
        { id: 'profile', label: 'ملفي' },
        { id: 'support', label: 'الدعم' },
      ]
    : [
        { id: 'hub', label: 'الرئيسية' },
        { id: 'chat', label: 'المساعد' },
        { id: 'courses', label: 'الدورات' },
        { id: 'energy', label: 'مساحتك' },
        { id: 'plan', label: 'دوراتي' },
        { id: 'study', label: 'الدراسة' },
        { id: 'calendar', label: 'التقويم' },
        { id: 'profile', label: 'ملفي' },
        { id: 'support', label: 'الدعم' },
      ];

  const dockItems: Array<{ id: AppTabId; label: string; icon: React.ReactNode }> = [
    { id: 'courses', label: 'الدورات', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'chat', label: 'المساعد', icon: <MessageSquare className="w-4 h-4" /> },
    ...(isAdmin ? [] : [{ id: 'energy' as AppTabId, label: 'مساحتك', icon: <Zap className="w-4 h-4" /> }]),
    { id: 'study', label: 'الدراسة والملخصات', icon: <Timer className="w-4 h-4" /> },
    { id: 'calendar', label: 'التقويم', icon: <CalendarDays className="w-4 h-4" /> },
    {
      id: isAdmin ? 'approvals' : 'plan',
      label: isAdmin ? 'الموافقات' : 'دوراتي',
      icon: <ClipboardList className="w-4 h-4" />,
    },
    ...(isAdmin ? [{ id: 'students' as AppTabId, label: 'الطلاب', icon: <UsersRound className="w-4 h-4" /> }] : []),
    { id: 'hub', label: 'الرئيسية', icon: <Home className="w-4 h-4" /> },
    { id: 'profile', label: 'ملفي', icon: <UserRound className="w-4 h-4" /> },
    { id: 'support', label: 'الدعم', icon: <Headphones className="w-4 h-4" /> },
  ];

  const mobileDockIds: AppTabId[] = isAdmin
    ? ['hub', 'courses', 'approvals', 'students', 'profile']
    : ['hub', 'courses', 'chat', 'calendar', 'profile'];
  const mobileDockItems = mobileDockIds
    .map((id) => dockItems.find((item) => item.id === id))
    .filter((item): item is (typeof dockItems)[number] => item !== undefined);

  return (
    <SmoothScrollProvider>
      <CursorGlow />
      <div className="acadex-app-shell relative isolate min-h-screen flex flex-col overflow-hidden">
      <LivingBackground />
      <div aria-hidden="true" className="acadex-scroll-progress" style={{ transform: `scaleX(${scrollProgress / 100})` }} />
      <div aria-hidden="true" className="acadex-grid pointer-events-none absolute inset-0 -z-10" />
      <div aria-hidden="true" className="acadex-orb pointer-events-none absolute -right-24 top-24 -z-10 h-72 w-72 rounded-full bg-violet-300/25 blur-3xl dark:bg-violet-500/15" />
      <div aria-hidden="true" className="acadex-orb acadex-orb-delayed pointer-events-none absolute -left-24 bottom-32 -z-10 h-80 w-80 rounded-full bg-cyan-300/20 blur-3xl dark:bg-cyan-500/10" />
      {/* Floating Glassmorphism Top Navigation Bar */}
      <header
        className={`acadex-top-nav sticky top-2 z-30 mx-auto mt-2 w-[calc(100%-1rem)] max-w-5xl px-2.5 py-2 sm:top-3 sm:mt-3 sm:w-[calc(100%-1.5rem)] sm:px-4 rounded-[22px] border border-white/20 bg-[#242B46]/78 backdrop-blur-2xl saturate-150 shadow-[0_18px_45px_-18px_rgba(76,29,149,0.48),inset_0_1px_0_rgba(255,255,255,0.18)] flex flex-wrap items-center justify-between gap-x-2 gap-y-2 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isScrolled
            ? 'top-2 max-w-4xl rounded-full border-cyan-300/20 bg-[#242B46]/88 px-3 shadow-[0_18px_55px_-20px_rgba(34,211,238,0.42)]'
            : 'translate-y-0 opacity-100'
        }`}
      >
        <button
          type="button"
          onClick={() => setActiveTab('hub')}
          className="flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <div className="w-7 h-7 rounded-lg overflow-hidden shrink-0 ring-1 ring-blue-300/35">
            <img
              src="/assets/aistudio/acadex-mark.svg"
              alt="شعار Acadex"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-[1.24]"
            />
          </div>
          <span className="flex items-center gap-1.5 text-sm font-bold tracking-wide text-white whitespace-nowrap shrink-0">
            <span><span className="text-[#A78BFA]">Aca</span>dex</span>
            <span className="rounded-full border border-violet-300/30 bg-violet-400/10 px-1.5 py-0.5 text-[8px] font-bold text-violet-200">AI</span>
          </span>
        </button>

        <nav className="order-3 grid w-full grid-cols-5 gap-1 sm:order-none sm:flex sm:w-auto sm:flex-1 sm:items-center sm:justify-center sm:gap-1 lg:gap-2">
          {topNavLinks.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative min-h-[34px] min-w-0 px-1 sm:px-1.5 lg:px-2.5 rounded-xl text-[9px] sm:text-[10px] lg:text-[11px] font-medium whitespace-nowrap transition-all duration-200 cursor-pointer flex items-center justify-center ${
                  active
                    ? 'bg-gradient-to-r from-violet-500/30 to-cyan-400/20 text-white font-semibold shadow-[inset_0_0_0_1px_rgba(196,181,253,0.22)]'
                    : 'text-violet-100/75 hover:text-white hover:bg-white/8'
                }`}
              >
                <span>{tab.label}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-violet-400 to-cyan-300 shadow-[0_0_10px_1px_rgba(167,139,250,0.7)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="hidden min-h-[32px] items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 text-[10px] font-semibold text-violet-100 transition-colors hover:bg-white/15 md:flex"
          >
            <Search className="h-3.5 w-3.5" />
            <span>بحث سريع</span>
            <kbd className="rounded-md bg-black/20 px-1.5 py-0.5 font-mono text-[9px]">Ctrl K</kbd>
          </button>
          <div className="hidden md:flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-100">
            <span aria-hidden="true" className="acadex-live-dot h-1.5 w-1.5 rounded-full bg-emerald-300" />
            <span>المساعد متصل</span>
          </div>
          <InstallAppButton />
          <button
            type="button"
            onClick={() => setPreferencesOpen(true)}
            aria-label="الإعدادات"
            title="الإعدادات"
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
              preferencesOpen
                ? 'bg-violet-600 text-white shadow-md shadow-violet-500/40'
                : 'bg-white/10 text-blue-100 hover:text-white hover:bg-white/20'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-2.5 sm:px-6 lg:px-8 py-3 sm:py-6">
        <PageTransition activeKey={activeTab}>
        <Suspense fallback={
          <div className="space-y-4" aria-label="جاري تحميل الصفحة">
            <SkeletonBlock className="h-20 w-full" rounded="rounded-[24px]" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <SkeletonBlock className="h-36" />
              <SkeletonBlock className="h-36" />
              <SkeletonBlock className="h-36" />
            </div>
          </div>
        }>
        {activeTab === 'hub' && (
          <OverviewHub
            isAdmin={isAdmin}
            courses={courses}
            savedCourses={savedCourses}
            onToggleSaveCourse={handleToggleSaveCourse}
            onDeleteCourse={isAdmin ? handleDeleteCourse : undefined}
            counts={{
              courses: courses.length,
              sections: sections.length,
              availableSeats: totalAvailableSeats,
              pendingApprovals: pendingApprovalsCount,
              enrollments: enrollments.length,
              students: students.length,
            }}
            onNavigate={setActiveTab}
            journey={journey}
            recommendations={smartRecommendations}
          />
        )}

        {activeTab === 'chat' && (
          <ChatTab
            isAdmin={isAdmin}
            messages={chatMessages}
            onSendMessage={handleSendMessage}
            onClearChat={handleClearChat}
            sending={sendingChat}
            onSuggestionSelect={(prompt) => void handleSendMessage(prompt)}
          />
        )}

        {activeTab === 'courses' && (
          <CoursesTab
            sections={sections}
            students={students}
            approvals={approvals}
            enrollments={enrollments}
            savedCourses={savedCourses}
            onToggleSaveCourse={handleToggleSaveCourse}
            viewMode={coursesViewMode}
            savedOnly={coursesSavedOnly}
            onResetSavedOnly={() => setCoursesSavedOnly(false)}
            selectedStudentCode={selectedStudentCode}
            onChangeStudentCode={setSelectedStudentCode}
            isAdmin={isAdmin}
            onAddCourse={handleAddCourse}
            onDeleteSection={isAdmin ? handleDeleteSection : undefined}
            onSubmitApproval={handleSubmitApproval}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'plan' && (
          <PlanTab
            courses={courses}
            savedCourses={savedCourses}
            onToggleSaveCourse={handleToggleSaveCourse}
            students={students}
            sections={sections}
            approvals={approvals}
            enrollments={enrollments}
            selectedStudentCode={selectedStudentCode}
            onChangeStudentCode={setSelectedStudentCode}
            onSubmitApproval={handleSubmitApproval}
            onDeleteApproval={handleDeleteApproval}
            onDeleteEnrollment={handleDeleteEnrollment}
          />
        )}

        {activeTab === 'study' && <StudyHubTab courses={courses} />}

        {!isAdmin && activeTab === 'energy' && journey && (
          <StudentEnergyTab journey={journey} onNavigate={setActiveTab} />
        )}

        {isAdmin && activeTab === 'students' && (
          <StudentsTab
            students={students}
            onUpdateStudent={handleUpdateStudent}
          />
        )}

        {isAdmin && activeTab === 'approvals' && (
          <ApprovalsTab
            approvals={approvals}
            enrollments={enrollments}
            sections={sections}
            students={students}
            onApprove={handleApprove}
            onReject={handleReject}
            onDeleteApproval={handleDeleteApproval}
            onDeleteEnrollment={handleDeleteEnrollment}
            onUpdateEnrollment={handleUpdateEnrollment}
          />
        )}

        {isAdmin && activeTab === 'settings' && (
          <SettingsTab
            settings={settings}
            onSaveSettings={handleSaveSettings}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileHub
            user={user}
            isAdmin={isAdmin}
            student={students.find((student) => student.student_code === user.studentCode)}
            journey={journey}
            approvals={approvals}
            enrollments={enrollments}
          />
        )}

        {activeTab === 'support' && (
          <SupportHub
            requests={appState.supportRequests}
            isAdmin={isAdmin}
            onSubmit={handleSubmitSupport}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarHub
            events={appState.calendarEvents}
            isAdmin={isAdmin}
            onCreate={handleCreateCalendarEvent}
            onToggle={handleToggleCalendarEvent}
            onDelete={handleDeleteCalendarEvent}
          />
        )}
        </Suspense>
        </PageTransition>
      </main>

      {/* Auto-Hidden Floating Navigation Dock */}
      <nav
        aria-label="التنقل السريع"
        className={`hidden sm:flex fixed inset-x-0 z-40 px-4 flex-col items-center pointer-events-none transition-all duration-300 ease-out ${
          isScrolled ? 'top-2.5' : 'bottom-2'
        }`}
      >
        <div
          onMouseEnter={openDock}
          onMouseLeave={scheduleCloseDock}
          onFocus={openDock}
          onBlur={scheduleCloseDock}
          className={`h-12 rounded-full bg-[#242B46]/94 backdrop-blur-xl border border-violet-300/20 px-2.5 flex items-center gap-1.5 transition-all duration-250 ease-out ${
            dockOpen
              ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
              : `opacity-0 scale-95 pointer-events-none ${isScrolled ? '-translate-y-2' : 'translate-y-2'}`
          } shadow-[0_14px_34px_-6px_rgba(3,12,34,0.75)]`}
        >
          {mobileDockItems.map((item) => {
            const active =
              activeTab === item.id ||
              (item.id === 'hub' && (activeTab === 'students' || activeTab === 'settings'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setDockOpen(false);
                }}
                aria-label={item.label}
                title={item.label}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer ${
                  active
                    ? 'bg-gradient-to-tr from-[#1A6EFF] to-[#38BDF8] text-white shadow-md shadow-blue-500/40'
                    : 'text-blue-200/75 hover:text-white hover:bg-white/10'
                }`}
              >
                {item.icon}
              </button>
            );
          })}
          <span aria-hidden="true" className="w-px h-5 bg-blue-300/20 mx-0.5" />
          <button
            type="button"
            onClick={() => {
              setPreferencesOpen(true);
              setDockOpen(false);
            }}
            aria-label="الإعدادات"
            title="الإعدادات"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-blue-100 flex items-center justify-center transition-colors duration-150 cursor-pointer shrink-0"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="تسجيل الخروج"
            title="تسجيل الخروج"
            className="h-8 px-3 rounded-full bg-white/10 hover:bg-rose-600 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>

        <button
          type="button"
          aria-label="إظهار شريط التنقل السريع"
          onMouseEnter={openDock}
          onMouseLeave={scheduleCloseDock}
          onClick={() => setDockOpen((prev) => !prev)}
          className={`pointer-events-auto py-1.5 px-5 flex items-center justify-center cursor-pointer transition-opacity duration-200 ${
            isScrolled ? 'order-first' : ''
          } ${dockOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
        >
          <span className="block w-14 h-1.5 rounded-full bg-blue-500/45 hover:bg-blue-400/80 dark:bg-blue-400/45 dark:hover:bg-blue-300/85 backdrop-blur-sm transition-colors" />
        </button>
      </nav>

      <nav
        aria-label="التنقل الرئيسي للموبايل"
        className="acadex-mobile-nav fixed inset-x-3 bottom-3 z-50 sm:hidden"
      >
        <div
          className="grid items-center rounded-[24px] border border-white/20 bg-[#292742]/88 p-1.5 shadow-[0_20px_50px_-22px_rgba(30,20,70,0.85)] backdrop-blur-2xl"
          style={{ gridTemplateColumns: `repeat(${mobileDockItems.length}, minmax(0, 1fr))` }}
        >
          {mobileDockItems.map((item) => {
            const active =
              activeTab === item.id ||
              (item.id === 'hub' && (activeTab === 'students' || activeTab === 'settings'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                className={`relative min-h-[54px] rounded-[18px] px-1 py-1.5 text-[9px] font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  active
                    ? 'bg-gradient-to-br from-violet-500/90 to-cyan-500/80 text-white shadow-lg shadow-violet-950/35'
                    : 'text-violet-100/70 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex flex-col items-center gap-1">
                  {item.icon}
                  <span className="max-w-full truncate">{item.label.replace(' والملخصات', '')}</span>
                </span>
                {active && (
                  <span aria-hidden="true" className="absolute -top-1 left-1/2 h-1 w-5 -translate-x-1/2 rounded-full bg-cyan-200" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      <MiniAIAssistant
        activeTab={activeTab}
        sending={sendingChat}
        onOpenChat={() => setActiveTab('chat')}
        onAskPrompt={(prompt) => {
          setActiveTab('chat');
          window.setTimeout(() => void handleSendMessage(prompt), 180);
        }}
      />

      {/* Hidden Preferences & Support Modal triggered by the Settings button */}
      <Suspense fallback={null}>
      <PreferencesModal
        open={preferencesOpen}
        onClose={() => setPreferencesOpen(false)}
        user={user}
        onSwitchUser={(nextUser) => {
          updateSession(nextUser, true);
          setActiveTab('hub');
          setPreferencesOpen(false);
        }}
        onLogout={() => {
          setPreferencesOpen(false);
          handleLogout();
        }}
        isAdmin={isAdmin}
        settings={settings}
        selectedGov={selectedGov}
        onChangeGov={setSelectedGov}
        studyMode={studyMode}
        onChangeStudyMode={setStudyMode}
        needCertificate={needCertificate}
        onToggleCertificate={setNeedCertificate}
        needInstallment={needInstallment}
        onToggleInstallment={setNeedInstallment}
        hasLaptop={hasLaptop}
        onToggleLaptop={setHasLaptop}
        coursesViewMode={coursesViewMode}
        onChangeCoursesViewMode={setCoursesViewMode}
        coursesSavedOnly={coursesSavedOnly}
        onToggleCoursesSavedOnly={() => setCoursesSavedOnly((prev) => !prev)}
        savedCoursesCount={savedCourses.length}
        onUpdateAcademyName={handleUpdateAcademyName}
        onResetDb={handleResetDb}
        sidebarNotice={sidebarNotice}
      />
      </Suspense>

      <Suspense fallback={null}>
      <GlobalCommandPalette
        open={commandPaletteOpen}
        courses={courses}
        isAdmin={isAdmin}
        onClose={() => setCommandPaletteOpen(false)}
        onNavigate={setActiveTab}
        onAskAssistant={handleAskFromPalette}
      />
      </Suspense>
      </div>
    </SmoothScrollProvider>
  );
}
