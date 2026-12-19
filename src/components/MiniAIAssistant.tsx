import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Bot, MessageCircle, Sparkles, X } from 'lucide-react';

interface MiniAIAssistantProps {
  activeTab: string;
  sending?: boolean;
  onOpenChat: () => void;
  onAskPrompt: (prompt: string) => void;
}

const PAGE_PROMPTS: Record<string, string[]> = {
  hub: ['اقترح دورة مناسبة لي', 'ما الدورات المتاحة؟'],
  courses: ['ساعدني باختيار دورة', 'ما الفرق بين المسارات؟'],
  plan: ['هل عندي طلبات معلقة؟', 'ما خطتي القادمة؟'],
  support: ['كيف أرسل استفساري؟', 'أحتاج مساعدة حالياً'],
  profile: ['لخص تقدمي التعليمي', 'كيف أحسن حضوري؟'],
};

export function MiniAIAssistant({
  activeTab,
  sending = false,
  onOpenChat,
  onAskPrompt,
}: MiniAIAssistantProps) {
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, []);

  const prompts = PAGE_PROMPTS[activeTab] || ['ساعدني بالتنقل', 'ما الذي تستطيع فعله؟'];
  const stateLabel = sending ? 'يفكر' : hovered ? 'جاهز' : 'متصل';

  return (
    <>
      <motion.button
        type="button"
        aria-label="فتح المساعد الذكي"
        aria-expanded={open}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onClick={() => setOpen((current) => !current)}
        className="acadex-ai-orb fixed z-[70] flex items-center justify-center"
        whileTap={{ scale: 0.92 }}
      >
        <span className="acadex-ai-orb-core">
          {sending ? <Sparkles className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
        </span>
        <span className="acadex-ai-orb-status">{stateLabel}</span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.aside
            role="dialog"
            aria-label="المساعد الذكي المصغر"
            className="acadex-ai-sheet"
            initial={reduceMotion ? false : { opacity: 0, y: 28, scale: 0.94, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: 18, scale: 0.96, filter: 'blur(5px)' }}
            transition={{ type: 'spring', stiffness: 360, damping: 30, mass: 0.78 }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-500 text-white shadow-lg shadow-violet-500/20">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">مساعد Acadex</h3>
                  <p className="mt-0.5 text-[10px] text-cyan-100/70">يمكنه توجيهك داخل المنصة</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="إغلاق المساعد"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/8 text-violet-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {prompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onAskPrompt(prompt);
                  }}
                  className="acadex-ai-chip"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>{prompt}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenChat();
              }}
              className="acadex-ai-open"
            >
              <MessageCircle className="h-4 w-4" />
              <span>افتح المحادثة الكاملة</span>
              <ArrowLeft className="h-4 w-4" />
            </button>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
