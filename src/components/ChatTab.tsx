import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Camera,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Globe,
  Image as ImageIcon,
  Mic,
  MicOff,
  Paperclip,
  RotateCcw,
  Send,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import type { ChatAttachment, ChatMessage } from '../types';

interface ChatTabProps {
  isAdmin: boolean;
  messages: ChatMessage[];
  onSendMessage: (text: string, attachments?: ChatAttachment[]) => Promise<void>;
  onClearChat: () => Promise<void>;
  sending: boolean;
  onSuggestionSelect?: (prompt: string) => void;
}

interface SpeechRecognitionEventLike extends Event {
  results: ArrayLike<{
    0: { transcript: string };
    isFinal: boolean;
  }>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

const QUICK_PROMPTS_STUDENT = [
  'شو الدورات اللي تناسبني؟',
  'كيف وضعّي الدراسي؟',
  'بدي أبلش دورة برمجة',
];

const QUICK_PROMPTS_ADMIN = [
  'أعطني ملخص الأكاديمية الحالي',
  'اعرض كافة الدورات والشُعب والمقاعد',
  'افحص حالة الطالب STU-101',
];

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-inherit underline decoration-cyan-400/40 underline-offset-4">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          dir="ltr"
          className="px-1.5 py-0.5 mx-0.5 rounded-md bg-sky-500/10 dark:bg-cyan-400/10 text-[#0066FF] dark:text-[#00E5FF] font-mono text-xs border border-sky-300/40 dark:border-cyan-400/20"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderFormattedText(content: string) {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5 leading-relaxed text-[13.5px] sm:text-sm">
      {lines.map((line, i) => (
        <p key={i} dir="auto" className="whitespace-pre-wrap">
          {renderInlineFormatting(line)}
        </p>
      ))}
    </div>
  );
}

export const ChatTab: React.FC<ChatTabProps> = ({
  isAdmin,
  messages,
  onSendMessage,
  onClearChat,
  sending,
  onSuggestionSelect,
}) => {
  const [input, setInput] = useState('');
  const [openLogs, setOpenLogs] = useState<Record<number, boolean>>({});
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [attachmentError, setAttachmentError] = useState('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: sending ? 'auto' : 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    return () => recognitionRef.current?.stop();
  }, []);

  const toggleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const speechWindow = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceError('التسجيل الصوتي غير مدعوم في هذا المتصفح. استخدم Chrome أو Edge.');
      return;
    }

    const recognition = new Recognition();
    recognition.lang = navigator.language?.startsWith('ar') ? 'ar-JO' : navigator.language || 'en-US';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let transcript = '';
      for (let index = 0; index < event.results.length; index += 1) {
        transcript += event.results[index][0].transcript;
      }
      setInput(transcript.trim());
    };
    recognition.onerror = () => {
      setVoiceError('تعذر الوصول إلى الميكروفون أو لم يتم اكتشاف صوت واضح.');
      setIsListening(false);
    };
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    setVoiceError('');
    setIsListening(true);
    recognition.start();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if ((!trimmed && attachments.length === 0) || sending) return;
    setInput('');
    const selectedAttachments = attachments;
    setAttachments([]);
    await onSendMessage(trimmed, selectedAttachments);
  };

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    setAttachmentError('');
    const nextAttachments: ChatAttachment[] = [];
    for (const file of Array.from(files).slice(0, 3 - attachments.length)) {
      if (file.size > 5 * 1024 * 1024) {
        setAttachmentError('الحد الأقصى لكل ملف 5 ميجابايت.');
        continue;
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('تعذر قراءة الملف.'));
        reader.readAsDataURL(file);
      });
      nextAttachments.push({
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        size: file.size,
        dataUrl,
      });
    }
    setAttachments((current) => [...current, ...nextAttachments].slice(0, 3));
  };

  const quickPrompts = isAdmin ? QUICK_PROMPTS_ADMIN : QUICK_PROMPTS_STUDENT;
  const showQuickPrompts = messages.length <= 1 && !sending;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-blue-200/70 dark:border-blue-400/20">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-b from-[#8B5CF6] to-[#0891B2] text-white flex items-center justify-center shadow-md shadow-violet-600/25">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight">
              {isAdmin ? 'مساعد الأكاديمية الإداري' : 'مساعد Acadex الذكي'}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
              <span aria-hidden="true" className="acadex-live-dot h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-300" />
              <span>متصل • يفهم 50+ لغة ولهجتك الأردنية</span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClearChat}
          disabled={sending}
          className="min-h-[38px] px-4 py-2 rounded-full border border-blue-300/80 dark:border-blue-300/25 bg-[#C8DFFF] dark:bg-[#061847]/90 text-xs font-semibold text-[#0E3A9E] dark:text-blue-100 hover:bg-[#B4D3FF] dark:hover:bg-[#0B2568] transition-colors duration-150 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>محادثة جديدة</span>
        </button>
      </div>

      {/* Professional Chat Box Container */}
      <div className="acadex-chat-shell relative rounded-3xl border border-violet-300/25 bg-[#F7F4FF]/92 dark:bg-[#303246]/88 backdrop-blur-2xl flex flex-col shadow-[0_24px_70px_-28px_rgba(76,29,149,0.42)] overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="acadex-orb absolute -right-16 -top-20 h-52 w-52 rounded-full bg-violet-400/15 blur-3xl" />
          <div className="acadex-orb acadex-orb-delayed absolute -left-20 bottom-12 h-48 w-48 rounded-full bg-cyan-300/12 blur-3xl" />
          <div className="acadex-chat-grid absolute inset-0 opacity-40" />
        </div>
        {/* Scrollable Messages Viewport (div:nth-of-type(2) > div:nth-of-type(1)) */}
        <div className="acadex-chat-messages relative flex-1 p-3 sm:p-6 space-y-5 min-h-0 max-h-[58vh] sm:max-h-[540px] overflow-y-auto overscroll-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden bg-[radial-gradient(ellipse_at_top_right,rgba(139,92,246,0.12),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(34,211,238,0.08),transparent_55%)]">
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const logsOpen = !!openLogs[idx];
            const isStreamingPlaceholder =
              sending && !isUser && idx === messages.length - 1 && !msg.content;
            const isCurrentlyStreaming =
              sending && !isUser && idx === messages.length - 1 && Boolean(msg.content);

            return (
              <div
                key={idx}
                className={`flex items-end gap-2.5 sm:gap-3 ${
                  isUser ? 'justify-end' : 'justify-start'
                }`}
              >
                {!isUser && (
                  <div className="w-8 h-8 rounded-2xl flex items-center justify-center shrink-0 bg-gradient-to-b from-[#8B5CF6] to-[#0891B2] text-white shadow-sm shadow-violet-600/25 ring-2 ring-[#EEF5FF] dark:ring-violet-950">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                {isUser && msg.attachments && msg.attachments.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {msg.attachments.map((attachment, attachmentIndex) => (
                      <span
                        key={`${attachment.name}-${attachmentIndex}`}
                        className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/12 px-2 py-1 text-[10px] font-semibold"
                      >
                        {attachment.mimeType.startsWith('image/') ? (
                          <ImageIcon className="h-3 w-3" />
                        ) : (
                          <FileText className="h-3 w-3" />
                        )}
                        <span className="max-w-[130px] truncate">{attachment.name}</span>
                      </span>
                    ))}
                  </div>
                )}

                <div
                  className={`max-w-[88%] sm:max-w-[78%] rounded-[22px] px-4 py-3 transition-all ${
                    isUser
                      ? 'rounded-bl-md bg-gradient-to-l from-violet-600 to-cyan-700 text-white shadow-md shadow-violet-600/25'
                      : 'rounded-br-md bg-white/75 dark:bg-[#3A3654]/88 border border-violet-200/60 dark:border-violet-300/20 text-slate-800 dark:text-slate-100 shadow-xs'
                  }`}
                >
                  {!isUser && (
                    <div className="flex items-center gap-1.5 mb-1 text-[11px] font-bold text-[#1565FF] dark:text-[#60A5FA]">
                      <span>Acadex</span>
                      {isCurrentlyStreaming && (
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#60A5FA] animate-pulse" />
                      )}
                    </div>
                  )}

                  {isStreamingPlaceholder ? (
                    <div className="flex items-center gap-1.5 py-1.5 px-1">
                      <span className="w-2 h-2 rounded-full bg-[#2B82FF] dark:bg-[#60A5FA] animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-2 h-2 rounded-full bg-[#2B82FF] dark:bg-[#60A5FA] animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-2 h-2 rounded-full bg-[#2B82FF] dark:bg-[#60A5FA] animate-bounce" />
                    </div>
                  ) : (
                    renderFormattedText(msg.content)
                  )}

                  {!isUser && msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-blue-300/60 dark:border-blue-400/20 space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0E3A9E] dark:text-[#60A5FA]">
                        <Globe className="w-3.5 h-3.5 shrink-0" />
                        <span>مصادر Google ({msg.sources.length})</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.sources.slice(0, 6).map((src, sIdx) => (
                          <a
                            key={`${src.uri}-${sIdx}`}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 max-w-full px-2.5 py-1 rounded-full bg-[#C8DFFF] hover:bg-[#B4D3FF] dark:bg-[#061847] dark:hover:bg-[#0B2A75] border border-blue-300/80 dark:border-blue-400/25 text-[11px] font-medium text-[#0E3A9E] dark:text-blue-100 transition-colors"
                          >
                            <span className="truncate max-w-[180px]">{src.title || src.uri}</span>
                            <ExternalLink className="w-3 h-3 shrink-0 opacity-75" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {isAdmin && msg.logs && msg.logs.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-blue-200/60 dark:border-blue-400/20">
                      <button
                        type="button"
                        onClick={() => setOpenLogs((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                        className="flex items-center gap-1.5 text-xs font-medium text-[#1565FF] dark:text-[#60A5FA] hover:underline cursor-pointer tabular-nums"
                      >
                        <span>سجل استدعاء الأدوات ({msg.logs.length})</span>
                        {logsOpen ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                      {logsOpen && (
                        <div className="mt-2 space-y-2">
                          {msg.logs.map((log, lIdx) => (
                            <pre
                              key={lIdx}
                              dir="ltr"
                              className="text-left text-xs bg-[#030D24] border border-blue-400/20 rounded-xl p-3 overflow-x-auto text-sky-300 font-mono"
                            >
                              {JSON.stringify(log, null, 2)}
                            </pre>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {isUser && (
                  <div className="w-8 h-8 rounded-2xl flex items-center justify-center shrink-0 bg-[#C8DFFF] dark:bg-[#061847] text-[#0E3A9E] dark:text-blue-100 border border-blue-300/80 dark:border-blue-300/25">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}

          {showQuickPrompts && (
            <div className="pt-2 flex flex-wrap items-center gap-2">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSendMessage(prompt)}
                  className="px-3.5 py-2 rounded-full border border-blue-300/80 dark:border-blue-300/25 bg-[#D6E7FF] dark:bg-[#061847]/90 hover:border-[#2B82FF] dark:hover:border-[#60A5FA] text-xs font-medium text-[#0E3A9E] dark:text-blue-100 hover:text-[#1565FF] dark:hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Sparkles className="w-3 h-3 text-[#2B82FF] dark:text-[#60A5FA] shrink-0" />
                  <span>{prompt}</span>
                </button>
              ))}
            </div>
          )}

          {!showQuickPrompts &&
            messages.length > 0 &&
            messages[messages.length - 1]?.role === 'assistant' &&
            messages[messages.length - 1]?.suggestedActions &&
            !sending && (
              <div className="flex flex-wrap gap-2 pt-1">
                {messages[messages.length - 1].suggestedActions!.map((action) => (
                  <button
                    key={action}
                    type="button"
                    onClick={() => onSuggestionSelect?.(action)}
                    className="rounded-full border border-violet-200/70 bg-violet-50/80 px-3 py-1.5 text-[11px] font-semibold text-violet-700 transition-all hover:-translate-y-0.5 hover:bg-violet-100 dark:border-violet-300/20 dark:bg-violet-400/10 dark:text-violet-100"
                  >
                    {action}
                  </button>
                ))}
              </div>
            )}

          <div ref={endRef} />
        </div>

        {/* Sleek Composer Bar */}
        <form
          onSubmit={handleSubmit}
          className="p-3 sm:p-4 border-t border-blue-300/70 dark:border-blue-300/20 bg-[#DCEBFF]/95 dark:bg-[#071C4F]/92"
        >
          {attachments.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {attachments.map((attachment, index) => (
                <div
                  key={`${attachment.name}-${index}`}
                  className="flex items-center gap-2 rounded-2xl border border-violet-200/60 bg-violet-50/80 px-3 py-2 text-[11px] font-semibold text-violet-800 dark:border-violet-300/20 dark:bg-violet-400/10 dark:text-violet-100"
                >
                  {attachment.mimeType.startsWith('image/') ? (
                    <ImageIcon className="h-4 w-4" />
                  ) : (
                    <FileText className="h-4 w-4" />
                  )}
                  <span className="max-w-[150px] truncate">{attachment.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                    aria-label={`إزالة ${attachment.name}`}
                    className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-200/70 text-violet-800 dark:bg-white/10 dark:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="acadex-chat-composer flex items-center gap-2 rounded-[22px] border border-blue-300/80 dark:border-blue-300/25 bg-[#F5F9FF] dark:bg-[#0B2568] px-2.5 py-1.5 shadow-xs focus-within:border-[#2B82FF] dark:focus-within:border-[#60A5FA] focus-within:ring-2 focus-within:ring-blue-500/20 transition-all">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,.pdf,.txt,.doc,.docx"
              className="hidden"
              onChange={(event) => {
                void addFiles(event.target.files);
                event.target.value = '';
              }}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(event) => {
                void addFiles(event.target.files);
                event.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={sending || attachments.length >= 3}
              aria-label="إرفاق ملف"
              title="إرفاق ملف"
              className="acadex-attach-button flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-700 hover:bg-violet-200 disabled:opacity-40 dark:bg-violet-400/15 dark:text-violet-200"
            >
              <Paperclip className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              disabled={sending || attachments.length >= 3}
              aria-label="التقاط صورة بالكاميرا"
              title="التقاط صورة بالكاميرا"
              className="acadex-camera-button flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-100 text-cyan-700 hover:bg-cyan-200 disabled:opacity-40 dark:bg-cyan-400/15 dark:text-cyan-200"
            >
              <Camera className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleVoiceInput}
              disabled={sending}
              aria-label={isListening ? 'إيقاف التسجيل الصوتي' : 'التحدث إلى Acadex'}
              title={isListening ? 'إيقاف التسجيل' : 'التحدث إلى Acadex'}
              className={`acadex-mic-button relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all ${
                isListening
                  ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/30'
                  : 'bg-violet-100 text-violet-700 hover:bg-violet-200 dark:bg-violet-400/15 dark:text-violet-200'
              }`}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              {isListening && (
                <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full border border-rose-300" />
              )}
            </button>
            <textarea
              rows={1}
              dir="auto"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  if (!sending && (input.trim() || attachments.length > 0)) {
                    event.currentTarget.form?.requestSubmit();
                  }
                }
              }}
              placeholder="اكتب بأي لغة أو لهجة… Acadex بفهم عليك"
              disabled={sending}
              className="acadex-chat-input flex-1 min-h-[44px] max-h-24 resize-none overflow-y-auto px-3 py-2.5 bg-transparent text-sm leading-5 text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-violet-200/60 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || (!input.trim() && attachments.length === 0)}
              className="min-h-[38px] px-4 py-2 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#0891B2] hover:brightness-110 disabled:opacity-40 text-white text-xs sm:text-sm font-bold transition-all duration-150 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm shadow-violet-600/25"
            >
              <Send className="w-3.5 h-3.5" />
              <span>إرسال</span>
            </button>
          </div>
          {isListening && (
            <p className="mt-2 text-center text-[11px] font-medium text-rose-600 dark:text-rose-300">
              أتكلم الآن… سيتم تحويل صوتك إلى نص مباشرةً
            </p>
          )}
          {voiceError && (
            <p role="alert" className="mt-2 text-center text-[11px] text-rose-700 dark:text-rose-300">
              {voiceError}
            </p>
          )}
          {attachmentError && (
            <p role="alert" className="mt-2 text-center text-[11px] text-rose-700 dark:text-rose-300">
              {attachmentError}
            </p>
          )}
        </form>
      </div>
    </div>
  );
};
