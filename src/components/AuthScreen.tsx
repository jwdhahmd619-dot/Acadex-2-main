import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { apiUrl, mobileApiConfigurationError } from '../api';
import type { UserSession } from '../types';
import { InstallAppButton } from './InstallAppButton';
import { MagneticButton } from './MotionPrimitives';
import loginBgImg from '../assets/images/programming_login_bg_1797189375602.jpg';

interface AuthScreenProps {
  onLoginSuccess: (user: UserSession, rememberMe?: boolean) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLoginSuccess }) => {
  const [authMode, setAuthMode] = useState<'login' | 'forgot'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [successCurtain, setSuccessCurtain] = useState(false);

  const [emailForReset, setEmailForReset] = useState('');
  const [resetInfoMsg, setResetInfoMsg] = useState('');
  const [resetCodeVisible, setResetCodeVisible] = useState(false);
  const [enteredCode, setEnteredCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [bgFailed, setBgFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const missingMobileApi = Capacitor.isNativePlatform() &&
    !(import.meta.env.VITE_API_BASE_URL || '').trim();
  const greeting =
    new Date().getHours() < 12
      ? 'صباحك أسعد، رحلتك تبدأ من هنا'
      : new Date().getHours() < 18
        ? 'مساؤك أجمل، أكمل رحلتك التعليمية'
        : 'مساء الخير، جاهز لليلة مليئة بالتعلم';

  useEffect(() => {
    if (reduceMotion) return;
    const card = cardRef.current;
    if (!card) return;
    const handleMove = (event: PointerEvent) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
      card.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
    };
    card.addEventListener('pointermove', handleMove, { passive: true });
    return () => card.removeEventListener('pointermove', handleMove);
  }, [reduceMotion]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'بيانات الدخول غير صحيحة.');
      } else {
        setSuccessCurtain(true);
        window.setTimeout(() => onLoginSuccess(data.user, rememberMe), reduceMotion ? 40 : 620);
      }
    } catch {
      setErrorMsg('تعذر الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendResetCode = async () => {
    setErrorMsg('');
    setResetInfoMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/auth/forgot-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailForReset }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'لم يتم العثور على حساب مرتبط بهذا البريد.');
      } else {
        setResetInfoMsg(data.message);
        setResetCodeVisible(true);
      }
    } catch {
      setErrorMsg('تعذر الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/auth/reset-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailForReset,
          code: enteredCode,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'الكود غير صحيح أو كلمة المرور قصيرة.');
      } else {
        setSuccessMsg('تم تحديث كلمة المرور بنجاح.');
        setResetCodeVisible(false);
        setResetInfoMsg('');
        setEnteredCode('');
        setNewPassword('');
        setAuthMode('login');
      }
    } catch {
      setErrorMsg('تعذر الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      className="acadex-auth-screen relative min-h-[100dvh] w-full overflow-x-hidden flex flex-col justify-between bg-[#171B2D] text-white"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      {/* Full-Bleed Programming Workstation Background */}
      {!bgFailed ? (
        <img
          src={loginBgImg}
          alt="بيئة برمجة وتطوير برمجيات"
          referrerPolicy="no-referrer"
          fetchPriority="high"
          onError={() => setBgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#171B2D] via-[#352B57] to-[#174B55]" />
      )}
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(124,58,237,0.38),rgba(37,47,78,0.78))]"
        animate={reduceMotion ? undefined : { scale: [1, 1.035, 1], x: [0, 8, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div aria-hidden="true" className="acadex-auth-grain absolute inset-0" />
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
        {[...Array(10)].map((_, index) => (
          <motion.span
            key={index}
            className="acadex-light-particle"
            style={{ left: `${8 + ((index * 19) % 86)}%`, top: `${12 + ((index * 31) % 76)}%` }}
            animate={reduceMotion ? undefined : {
              y: [0, index % 2 ? -24 : 18, 0],
              x: [0, index % 3 ? 14 : -12, 0],
              opacity: [0.25, 0.85, 0.25],
              scale: [0.8, 1.25, 0.8],
            }}
            transition={{ duration: 5 + (index % 5), repeat: Infinity, delay: index * 0.22 }}
          />
        ))}
      </div>

      {/* Top Header with Official Acadex Logo */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-3 sm:px-8 pt-3 sm:pt-6 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-3 shrink-0">
          {!logoFailed ? (
            <div className="w-10 h-10 rounded-xl overflow-hidden shadow-md shrink-0 ring-1 ring-blue-300/35">
              <img
                src="/assets/aistudio/acadex-mark.svg"
                alt="شعار Acadex"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="w-full h-full object-cover scale-[1.24]"
              />
            </div>
          ) : (
            <div className="w-10 h-10 rounded-xl bg-[#1A6EFF] flex items-center justify-center shadow-md font-bold text-white">
              A
            </div>
          )}
          <span className="text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            <span className="text-[#60A5FA]">Aca</span>dex
          </span>
        </div>
        <InstallAppButton />
      </header>

      {/* Main Centered Frosted-Glass Login Card */}
      <main className="acadex-auth-main relative z-10 flex-1 w-full max-w-6xl mx-auto px-2.5 sm:px-8 py-2 sm:py-6 flex items-center justify-center">
        <motion.div
          ref={cardRef}
          className="acadex-auth-card w-full max-w-md rounded-[22px] sm:rounded-3xl backdrop-blur-2xl bg-[#303245]/82 border border-violet-300/25 p-4 sm:p-9 shadow-[0_24px_60px_-14px_rgba(24,18,53,0.75)] space-y-4 sm:space-y-6"
          initial={reduceMotion ? false : { opacity: 0, y: 34, scale: 0.96, rotateX: 4 }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
            rotateX: 0,
            x: errorMsg && !reduceMotion ? [0, -5, 5, -3, 3, 0] : 0,
          }}
          transition={{ duration: 0.85, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="space-y-1.5 text-right">
            <h1 className="text-xl sm:text-3xl font-bold text-white tracking-tight font-arabic-alt">
              {authMode === 'login' ? 'تسجيل الدخول' : 'استعادة كلمة المرور'}
            </h1>
            {authMode === 'login' && (
              <motion.p
                key={greeting}
                initial={reduceMotion ? false : { opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-[10px] font-medium tracking-wide text-cyan-100/70"
              >
                {greeting}
              </motion.p>
            )}
            <p className="text-[11px] sm:text-sm text-blue-100/80 leading-relaxed">
              {authMode === 'login'
                ? 'أهلاً بعودتك، سجّل الدخول لمتابعة رحلتك التعليمية'
                : 'أدخل بريدك الإلكتروني لاستلام رمز التحقق'}
            </p>
            {missingMobileApi && (
              <p role="alert" className="mt-3 rounded-2xl border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-xs leading-5 text-amber-100">
                {mobileApiConfigurationError}
              </p>
            )}
          </div>

          {authMode === 'login' ? (
            <div className="space-y-5">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="relative">
                  <User className="w-4 h-4 text-blue-200/80 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-identifier"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="اسم المستخدم أو البريد الإلكتروني"
                    aria-label="اسم المستخدم أو البريد الإلكتروني"
                    className="w-full min-h-[46px] pr-4 pl-11 py-2.5 rounded-full bg-white/10 border border-blue-300/30 text-sm text-white placeholder:text-blue-200/65 focus:outline-none focus:border-[#60A5FA] transition-colors"
                  />
                </div>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                    className="w-8 h-8 flex items-center justify-center text-blue-200/80 hover:text-white absolute left-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="كلمة المرور"
                    aria-label="كلمة المرور"
                    className="w-full min-h-[46px] pr-4 pl-11 py-2.5 rounded-full bg-white/10 border border-blue-300/30 text-sm text-white placeholder:text-blue-200/65 focus:outline-none focus:border-[#60A5FA] transition-colors"
                  />
                </div>
                {password.length > 0 && (
                  <div aria-label="قوة كلمة المرور" className="px-1">
                    <div className="h-1 overflow-hidden rounded-full bg-white/10">
                      <motion.div
                        className={`h-full rounded-full ${
                          password.length < 6
                            ? 'bg-rose-400'
                            : password.length < 10
                              ? 'bg-amber-300'
                              : 'bg-emerald-400'
                        }`}
                        animate={{ width: `${Math.min(100, password.length * 10)}%` }}
                        transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-blue-100/90 px-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#2B82FF]"
                    />
                    <span>تذكرني</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setSuccessMsg('');
                      setAuthMode('forgot');
                    }}
                    className="text-[#60A5FA] hover:text-blue-200 hover:underline cursor-pointer"
                  >
                    نسيت كلمة المرور؟
                  </button>
                </div>

                {errorMsg && (
                  <div role="alert" className="rounded-2xl border border-red-400/50 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200">
                    {errorMsg}
                  </div>
                )}
                {successMsg && (
                  <div className="rounded-2xl border border-emerald-400/50 bg-emerald-950/50 px-3.5 py-2.5 text-xs text-emerald-200">
                    {successMsg}
                  </div>
                )}

                <MagneticButton
                  type="submit"
                  disabled={loading || missingMobileApi}
                  className="w-full min-h-[46px] px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#0891B2] hover:brightness-110 disabled:opacity-50 text-white text-sm font-bold shadow-lg shadow-violet-950/40 transition-all duration-150 cursor-pointer"
                >
                  {loading ? (
                    <span className="inline-flex items-center justify-center gap-2">
                      <motion.span
                        aria-hidden="true"
                        className="h-4 w-4 rounded-full border-2 border-white/35 border-t-white"
                        animate={reduceMotion ? undefined : { rotate: 360 }}
                        transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                      />
                      جاري التحقق
                    </span>
                  ) : 'تسجيل الدخول'}
                </MagneticButton>
              </form>

              <div className="pt-3 border-t border-blue-300/15 space-y-2.5">
                <p className="text-[11px] text-blue-200/75 text-center">حسابات التجربة السريعة</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIdentifier('admin');
                      setPassword('acadex-admin');
                    }}
                    className="min-h-[42px] px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-blue-300/20 text-xs font-medium text-white transition-colors cursor-pointer"
                  >
                    حساب الإدارة
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIdentifier('student');
                      setPassword('1234');
                    }}
                    className="min-h-[42px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-medium text-white transition-colors cursor-pointer"
                  >
                    حساب المتدرب
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-200/80 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="reset-email"
                  type="email"
                  value={emailForReset}
                  onChange={(e) => setEmailForReset(e.target.value)}
                  placeholder="student@acadex.local"
                  aria-label="البريد الإلكتروني المرتبط بالحساب"
                  className="w-full min-h-[46px] pr-4 pl-11 py-2.5 rounded-full bg-white/10 border border-white/30 text-sm text-white placeholder:text-slate-300/80 focus:outline-none focus:border-[#00C4F0]"
                />
              </div>

              <button
                type="button"
                disabled={loading || missingMobileApi}
                onClick={handleSendResetCode}
                className="w-full min-h-[44px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#00C4F0] to-[#0066FF] hover:brightness-110 text-white text-sm font-bold cursor-pointer"
              >
                إرسال كود التحقق
              </button>

              {resetInfoMsg && (
                <div className="rounded-xl border border-cyan-400/40 bg-cyan-950/50 px-3.5 py-2.5 text-xs text-cyan-100">
                  {resetInfoMsg}
                </div>
              )}

              {resetCodeVisible && (
                <div className="space-y-3 pt-3 border-t border-white/15">
                  <input
                    type="text"
                    value={enteredCode}
                    onChange={(e) => setEnteredCode(e.target.value)}
                    placeholder="كود التحقق (6 أرقام)"
                    className="w-full min-h-[42px] px-4 py-2 rounded-full bg-white/10 border border-white/30 text-sm text-white font-mono tabular-nums placeholder:text-slate-300/80"
                  />
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-200/80 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="كلمة المرور الجديدة"
                      className="w-full min-h-[42px] pr-4 pl-11 py-2 rounded-full bg-white/10 border border-white/30 text-sm text-white placeholder:text-slate-300/80"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={loading || missingMobileApi}
                    onClick={handleUpdatePassword}
                    className="w-full min-h-[42px] px-4 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold cursor-pointer"
                  >
                    تحديث كلمة المرور
                  </button>
                </div>
              )}

              {errorMsg && (
                <div role="alert" className="rounded-xl border border-red-400/50 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200">
                  {errorMsg}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setAuthMode('login');
                }}
                className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-medium text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>العودة لتسجيل الدخول</span>
              </button>
            </div>
          )}
        </motion.div>
      </main>
      <AnimatePresence>
        {successCurtain && (
          <motion.div
            aria-hidden="true"
            className="acadex-success-curtain"
            initial={reduceMotion ? false : { scaleY: 0, opacity: 0 }}
            animate={{ scaleY: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.58, ease: [0.76, 0, 0.24, 1] }}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
};
