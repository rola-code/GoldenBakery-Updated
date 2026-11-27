import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Send,
  ShoppingBag,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  AiChatResponsePayload,
  AiQuoteRecommendation,
  ChatMessage,
  calculateQuoteBreakdown,
  formatSAR,
} from '../data/bakeryData';

interface BakeryChatWidgetProps {
  hasMobileStickyBar: boolean;
  onApplyRecommendation: (rec: AiQuoteRecommendation) => void;
  onCheckoutRecommendation: (rec: AiQuoteRecommendation) => void;
}

const QUICK_PROMPTS = [
  'ما مكونات وأسعار لفائف القرفة وتارت الفستق؟',
  'أقترح طلب ضيافة مناسب لـ 12 شخصاً مع قهوة',
  'ما الإضافات المتوفرة وما هي طريقة الدفع؟',
];

const INITIAL_GREETING: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'أهلاً بك في Golden Bakery! يسعدني الإجابة عن استفسارات المكونات والأسعار والإضافات، ومساعدتك في اختيار طلبك ونقله للحاسبة أو إتمامه مباشرة.',
  recommendation: null,
  createdAt: new Date().toISOString(),
};

export function BakeryChatWidget({
  hasMobileStickyBar,
  onApplyRecommendation,
  onCheckoutRecommendation,
}: BakeryChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_GREETING]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [chatRetryable, setChatRetryable] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [appliedMessageId, setAppliedMessageId] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen && listEndRef.current) {
      listEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages, isSending]);

  const sendMessageText = async (rawMessage: string, isRetry = false) => {
    const trimmed = rawMessage.trim();
    if (trimmed.length < 2) {
      setChatError('يرجى كتابة سؤال أو رسالة واضحة (حرفان على الأقل).');
      setChatRetryable(false);
      return;
    }

    setChatError(null);
    setChatRetryable(false);
    setLastFailedPrompt(null);

    const historyMessages = messages.filter((m) => m.id !== 'welcome');
    const historyPayload = historyMessages.map((m) => ({
      role: m.role === 'user' ? ('user' as const) : ('model' as const),
      text: m.text,
    }));

    if (!isRetry) {
      const userMsg: ChatMessage = {
        id: `u_${Date.now()}`,
        role: 'user',
        text: trimmed,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInputText('');
    }

    setIsSending(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 22000);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: isRetry ? historyPayload.slice(0, -1) : historyPayload,
        }),
        signal: controller.signal,
      });

      const payload = (await res.json().catch(() => null)) as
        | (AiChatResponsePayload & { error?: string; retryable?: boolean })
        | null;

      if (!res.ok || !payload?.reply) {
        setChatError(
          payload?.error ||
            (res.status === 503
              ? 'النموذج يشهد ضغطاً مرتفعاً حالياً (503). يرجى إعادة المحاولة.'
              : 'تعذر الحصول على رد من المساعد الذكي حالياً.'),
        );
        setChatRetryable(Boolean(payload?.retryable ?? res.status >= 500));
        setLastFailedPrompt(trimmed);
        return;
      }

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: payload.reply,
        recommendation: payload.recommendation ?? null,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (error) {
      const isTimeout = error instanceof DOMException && error.name === 'AbortError';
      setChatError(
        isTimeout
          ? 'استغرق الرد وقتاً أطول من المعتاد. يرجى إعادة المحاولة.'
          : 'تعذر الاتصال بالخادم حالياً. يرجى إعادة المحاولة.',
      );
      setChatRetryable(true);
      setLastFailedPrompt(trimmed);
    } finally {
      clearTimeout(timeoutId);
      setIsSending(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isSending) return;
    void sendMessageText(inputText);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!isSending) {
        void sendMessageText(inputText);
      }
    }
  };

  const handleResetChat = () => {
    setMessages([
      {
        ...INITIAL_GREETING,
        createdAt: new Date().toISOString(),
      },
    ]);
    setInputText('');
    setChatError(null);
    setChatRetryable(false);
    setLastFailedPrompt(null);
    setAppliedMessageId(null);
  };

  return (
    <>
      {/* Floating Chat Toggle Button (Respects mobile sticky bar clearance) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="فتح محادثة مساعد المخبز الذكي"
          className={`fixed left-4 sm:left-6 z-40 inline-flex items-center gap-2 px-4 h-11 rounded-xl bg-[#1C1917] hover:bg-[#292524] text-white text-xs sm:text-sm font-medium shadow-lg transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#92400E] ${
            hasMobileStickyBar ? 'bottom-20 lg:bottom-6' : 'bottom-5 lg:bottom-6'
          }`}
        >
          <MessageCircle className="w-4 h-4 text-[#FDE68A] shrink-0" />
          <span>اسأل مساعد المخبز</span>
        </button>
      )}

      {/* Conversational Drawer / Panel */}
      {isOpen && (
        <aside
          aria-label="محادثة مساعد Golden Bakery الذكي"
          className="fixed inset-x-3 bottom-3 sm:inset-x-auto sm:left-6 sm:bottom-6 z-50 sm:w-[410px] h-[78vh] max-h-[600px] flex flex-col bg-[#FAF9F6] border border-[#E7E3DA] rounded-2xl shadow-2xl overflow-hidden"
        >
          {/* Cozy Header */}
          <div className="px-4 py-3.5 bg-white border-b border-[#E7E3DA] flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#1C1917] truncate">
                مساعد Golden Bakery الذكي
              </h2>
              <p className="text-[11px] text-[#78716C] truncate">
                استفسارات المكونات والأسعار وتجهيز طلبك
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleResetChat}
                title="محادثة جديدة"
                aria-label="بدء محادثة جديدة"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#1C1917] bg-[#F3F1EC] hover:bg-[#E7E3DA] rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>جديدة</span>
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="إغلاق المحادثة"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#F3F1EC] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Scroll Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const recPreview = msg.recommendation
                ? calculateQuoteBreakdown({
                    productId: msg.recommendation.productId,
                    quantityRaw: String(msg.recommendation.quantity),
                    selectedAddonIds: msg.recommendation.addonIds,
                  })
                : null;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-start' : 'items-end'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                      isUser
                        ? 'bg-[#92400E] text-white rounded-br-sm'
                        : 'bg-white border border-[#E7E3DA] text-[#1C1917] rounded-bl-sm'
                    }`}
                  >
                    <p>{msg.text}</p>

                    {/* Actionable Recommendation Card Embedded in Assistant Reply */}
                    {msg.recommendation && recPreview?.product && (
                      <div className="mt-3 pt-3 border-t border-[#E7E3DA] space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-[#1C1917]">
                              {recPreview.product.name} — {recPreview.product.arabicTitle} (
                              {msg.recommendation.quantity} حبة)
                            </p>
                            <p className="text-[11px] text-[#57534E] mt-0.5">
                              الإضافات:{' '}
                              {recPreview.addons.length > 0
                                ? recPreview.addons.map((a) => a.name).join('، ')
                                : 'بدون إضافات'}
                            </p>
                          </div>
                          <span className="text-xs font-bold text-[#92400E] tabular-nums whitespace-nowrap shrink-0">
                            {formatSAR(recPreview.total)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onApplyRecommendation(msg.recommendation!);
                              setAppliedMessageId(msg.id);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-[#F3F1EC] hover:bg-[#E7E3DA] text-[#1C1917] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <SlidersHorizontal className="w-3 h-3" />
                            <span>
                              {appliedMessageId === msg.id
                                ? 'تم النقل للحاسبة'
                                : 'تطبيق في الحاسبة'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              onCheckoutRecommendation(msg.recommendation!);
                              setIsOpen(false);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-[#92400E] hover:bg-[#78350F] text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <ShoppingBag className="w-3 h-3" />
                            <span>إتمام الطلب الآن</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Starter Quick Prompts on fresh chat */}
            {messages.length === 1 && !isSending && (
              <div className="pt-1 space-y-1.5">
                <p className="text-[11px] font-medium text-[#78716C]">أسئلة سريعة:</p>
                <div className="flex flex-col gap-1.5">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessageText(prompt)}
                      className="text-right px-3 py-2 text-xs text-[#57534E] hover:text-[#1C1917] bg-white hover:bg-[#F3F1EC] border border-[#E7E3DA] rounded-xl transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isSending && (
              <div className="flex items-end justify-end">
                <div className="bg-white border border-[#E7E3DA] rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs text-[#57534E]">
                  جاري كتابة الرد...
                </div>
              </div>
            )}

            {chatError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs space-y-2"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{chatError}</span>
                </div>
                {chatRetryable && lastFailedPrompt && (
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={() => void sendMessageText(lastFailedPrompt, true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-white border border-[#FCA5A5] text-[#991B1B] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>إعادة المحاولة</span>
                  </button>
                )}
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Input Form */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-[#E7E3DA] flex items-end gap-2 shrink-0"
          >
            <textarea
              rows={1}
              maxLength={500}
              value={inputText}
              onChange={(e) => {
                setChatError(null);
                setInputText(e.target.value);
              }}
              onKeyDown={handleKeyDown}
              placeholder="اكتب سؤالك عن المنتجات أو اطلب اقتراحاً..."
              className="flex-1 min-h-[42px] max-h-24 resize-none px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF9F6] border border-[#D6D0C4] rounded-xl text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:ring-2 focus:ring-[#92400E]/30 focus:border-[#92400E]"
            />
            <button
              type="submit"
              disabled={isSending || inputText.trim().length < 2}
              aria-label="إرسال الرسالة"
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#92400E] hover:bg-[#78350F] disabled:opacity-50 text-white transition-colors shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
