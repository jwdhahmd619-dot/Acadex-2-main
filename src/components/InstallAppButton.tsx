import React, { useEffect, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const InstallAppButton: React.FC = () => {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    const iosDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setIsIos(iosDevice && !standalone);
    const ua = navigator.userAgent;
    const safari = /Safari/.test(ua) &&
      !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/.test(ua);
    setIsIosSafari(safari);

    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => setInstallPrompt(null);

    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  if (!installPrompt && !isIos) return null;

  const handleInstall = async () => {
    if (!installPrompt) {
      setShowInstructions(true);
      return;
    }

    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') setInstallPrompt(null);
    } catch (error) {
      console.error('تعذر فتح نافذة تثبيت Acadex:', error);
    }
  };

  const shareOrCopyLink = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Acadex',
          text: 'افتح Acadex وأضفه إلى شاشتك الرئيسية',
          url: window.location.origin,
        });
        return;
      }
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore cancellation from the native share sheet.
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleInstall()}
        className="inline-flex min-h-9 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 text-[11px] font-bold text-white shadow-sm backdrop-blur-xl transition-colors hover:bg-white/20"
      >
        <Download className="h-3.5 w-3.5" />
        <span>تثبيت Acadex</span>
      </button>

      {showInstructions && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-[#171426]/65 p-3 backdrop-blur-sm sm:items-center"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowInstructions(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-acadex-title"
            className="w-full max-w-sm rounded-[28px] border border-white/20 bg-[#302b48]/95 p-5 text-right text-white shadow-2xl backdrop-blur-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="install-acadex-title" className="text-lg font-bold">أضف Acadex إلى هاتفك</h2>
                <p className="mt-1 text-xs leading-6 text-violet-100/80">
                  {isIos
                        ? isIosSafari
                          ? 'افتح Acadex من Safari، ثم اضغط مشاركة ← إضافة إلى الشاشة الرئيسية.'
                          : 'افتح هذا الرابط في Safari، ثم اضغط مشاركة ← إضافة إلى الشاشة الرئيسية.'
                    : 'من قائمة المتصفح اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». '}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                aria-label="إغلاق"
                className="rounded-full bg-white/10 p-2 text-violet-100 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {isIos && (
              <>
                <div className="mt-4 space-y-2">
                  <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-cyan-100">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cyan-400/15">1</span>
                    <span>افتح قائمة المشاركة في Safari.</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-cyan-100">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cyan-400/15">2</span>
                    <span>اختر «إضافة إلى الشاشة الرئيسية».</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void shareOrCopyLink()}
                  className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-cyan-600 text-sm font-bold text-white"
                >
                  <Share2 className="h-4 w-4" />
                  <span>{copied ? 'تم نسخ رابط Acadex' : 'مشاركة الرابط وفتحه في Safari'}</span>
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
};
