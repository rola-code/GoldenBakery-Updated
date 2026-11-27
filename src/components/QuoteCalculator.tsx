import { useEffect, useState, FormEvent, KeyboardEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Loader2,
  Minus,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import {
  AiQuoteRecommendation,
  BAKERY_ADDONS,
  BAKERY_PRODUCTS,
  ORDER_STATUS_LABELS,
  OrderRecord,
  QuoteBreakdown,
  SavedQuote,
  buildSavedQuote,
  calculateQuoteBreakdown,
  formatSAR,
  sanitizeSavedQuotesList,
  validateQuoteInput,
} from '../data/bakeryData';

const SAVED_QUOTES_STORAGE_KEY = 'golden_bakery_saved_quotes_v1';

interface QuoteCalculatorProps {
  productId: string;
  quantityRaw: string;
  selectedAddonIds: string[];
  recentOrders: OrderRecord[];
  onProductChange: (id: string) => void;
  onQuantityChange: (qty: string) => void;
  onToggleAddon: (addonId: string) => void;
  onApplyRecommendation: (
    productId: string,
    quantity: number,
    addonIds: string[],
  ) => void;
  onOpenCheckout: (notes: string) => void;
  onOrderUpdated: (order: OrderRecord) => void;
  onReset: () => void;
}

interface SubmittedQuoteState {
  referenceCode: string;
  breakdown: QuoteBreakdown;
  customerNotes: string;
}

export function QuoteCalculator({
  productId,
  quantityRaw,
  selectedAddonIds,
  recentOrders,
  onProductChange,
  onQuantityChange,
  onToggleAddon,
  onApplyRecommendation,
  onOpenCheckout,
  onOrderUpdated,
  onReset,
}: QuoteCalculatorProps) {
  const [customerNotes, setCustomerNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<'product' | 'quantity' | null>(null);
  const [submittedQuote, setSubmittedQuote] = useState<SubmittedQuoteState | null>(
    null,
  );
  const [copiedNotice, setCopiedNotice] = useState(false);

  const [aiPreference, setAiPreference] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiLoadingLabel, setAiLoadingLabel] = useState('جاري التحليل...');
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiRetryable, setAiRetryable] = useState(false);
  const [aiRecommendation, setAiRecommendation] =
    useState<AiQuoteRecommendation | null>(null);
  const [aiAppliedNotice, setAiAppliedNotice] = useState(false);

  const [savedQuotes, setSavedQuotes] = useState<SavedQuote[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(SAVED_QUOTES_STORAGE_KEY);
      if (!raw) return [];
      return sanitizeSavedQuotesList(JSON.parse(raw));
    } catch {
      return [];
    }
  });
  const [editingQuoteId, setEditingQuoteId] = useState<string | null>(null);
  const [savedQuotesNotice, setSavedQuotesNotice] = useState<string | null>(null);
  const [copiedQuoteId, setCopiedQuoteId] = useState<string | null>(null);

  const [trackRefInput, setTrackRefInput] = useState('');
  const [trackPhoneInput, setTrackPhoneInput] = useState('');
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackedOrder, setTrackedOrder] = useState<OrderRecord | null>(null);
  const [orderActionNotice, setOrderActionNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SAVED_QUOTES_STORAGE_KEY,
        JSON.stringify(savedQuotes),
      );
    } catch {
      // ignore storage quota failure
    }
  }, [savedQuotes]);

  const breakdown = calculateQuoteBreakdown({
    productId,
    quantityRaw,
    selectedAddonIds,
  });

  const liveQuantityWarning = (() => {
    const trimmed = quantityRaw.trim();
    if (trimmed === '') return 'أدخل عدداً صحيحاً لا يقل عن 1 لحساب التكلفة.';
    const num = Number(trimmed);
    if (!Number.isFinite(num) || !Number.isInteger(num) || num < 1) {
      return 'الكمية يجب أن تكون عدداً صحيحاً من 1 فأكثر.';
    }
    if (num > 500) {
      return 'الحد الأقصى للطلب عبر الحاسبة هو 500 حبة.';
    }
    return null;
  })();

  const handleStepQuantity = (delta: number) => {
    setErrorMessage(null);
    setErrorField(null);
    setSubmittedQuote(null);
    const current = Number(quantityRaw.trim());
    const safeCurrent =
      Number.isFinite(current) && Number.isInteger(current) && current >= 1
        ? current
        : 1;
    const next = Math.min(500, Math.max(1, safeCurrent + delta));
    onQuantityChange(String(next));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setCopiedNotice(false);
    setSavedQuotesNotice(null);

    const validation = validateQuoteInput({
      productId,
      quantityRaw,
      selectedAddonIds,
    });

    if (!validation.valid) {
      setErrorMessage(validation.errorMessage);
      setErrorField(validation.field);
      setSubmittedQuote(null);
      return;
    }

    setErrorMessage(null);
    setErrorField(null);

    const existingQuote = editingQuoteId
      ? savedQuotes.find((q) => q.id === editingQuoteId)
      : undefined;

    const saved = buildSavedQuote({
      id: existingQuote?.id,
      referenceCode: existingQuote?.referenceCode,
      createdAt: existingQuote?.createdAt,
      productId,
      quantityRaw,
      selectedAddonIds,
      customerNotes: customerNotes.trim(),
    });

    if (!saved) {
      return;
    }

    setSubmittedQuote({
      referenceCode: saved.referenceCode,
      breakdown,
      customerNotes: saved.customerNotes,
    });

    if (existingQuote) {
      setSavedQuotes((prev) =>
        prev.map((q) => (q.id === saved.id ? saved : q)),
      );
      setEditingQuoteId(null);
      setSavedQuotesNotice(`تم تحديث عرض السعر #${saved.referenceCode} بنجاح.`);

      void fetch(`/api/quotes/${encodeURIComponent(saved.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          quantityRaw,
          selectedAddonIds,
          customerNotes: saved.customerNotes,
        }),
      }).catch(() => undefined);
    } else {
      setSavedQuotes((prev) => [saved, ...prev]);
      setSavedQuotesNotice(`تم حفظ عرض السعر #${saved.referenceCode} في السجل.`);

      void fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: saved.id,
          referenceCode: saved.referenceCode,
          productId,
          quantityRaw,
          selectedAddonIds,
          customerNotes: saved.customerNotes,
        }),
      }).catch(() => undefined);
    }
  };

  const handleEditSavedQuote = (quote: SavedQuote) => {
    setErrorMessage(null);
    setErrorField(null);
    setSubmittedQuote(null);
    setSavedQuotesNotice(null);
    setEditingQuoteId(quote.id);
    onApplyRecommendation(quote.productId, quote.quantity, quote.addonIds);
    setCustomerNotes(quote.customerNotes);
    const formEl = document.getElementById('quote');
    if (formEl) {
      formEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleCancelEdit = () => {
    setEditingQuoteId(null);
    setSavedQuotesNotice(null);
  };

  const handleDeleteSavedQuote = (quote: SavedQuote) => {
    setSavedQuotes((prev) => prev.filter((q) => q.id !== quote.id));
    if (editingQuoteId === quote.id) {
      setEditingQuoteId(null);
    }
    setSavedQuotesNotice(`تم حذف عرض السعر #${quote.referenceCode}.`);

    void fetch(`/api/quotes/${encodeURIComponent(quote.id)}`, {
      method: 'DELETE',
    }).catch(() => undefined);
  };

  const handleCopySavedQuote = async (quote: SavedQuote) => {
    const lines = [
      `عرض سعر Golden Bakery (${quote.referenceCode})`,
      `المنتج: ${quote.productName} — ${quote.productArabicTitle}`,
      `سعر الحبة: ${formatSAR(quote.unitPrice)}`,
      `الكمية: ${quote.quantity} حبة`,
      `تكلفة المنتج الأساسية: ${formatSAR(quote.baseSubtotal)}`,
      quote.addons.length > 0
        ? `الإضافات: ${quote.addons
            .map((a) => `${a.name} (${formatSAR(a.subtotal)})`)
            .join('، ')}`
        : 'الإضافات: بدون إضافات',
      `الإجمالي النهائي: ${formatSAR(quote.total)}`,
      quote.customerNotes ? `ملاحظات: ${quote.customerNotes}` : '',
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedQuoteId(quote.id);
      setTimeout(() => setCopiedQuoteId(null), 2000);
    } catch {
      setCopiedQuoteId(null);
    }
  };

  const handleResetAll = () => {
    setErrorMessage(null);
    setErrorField(null);
    setSubmittedQuote(null);
    setEditingQuoteId(null);
    setSavedQuotesNotice(null);
    setCustomerNotes('');
    setCopiedNotice(false);
    setAiPreference('');
    setAiError(null);
    setAiRetryable(false);
    setAiRecommendation(null);
    setAiAppliedNotice(false);
    onReset();
  };

  const handleRequestRecommendation = async () => {
    const trimmed = aiPreference.trim();
    if (trimmed.length < 3) {
      setAiError('يرجى كتابة وصف قصير لذوقك أو مناسبتك (3 أحرف على الأقل).');
      setAiRetryable(false);
      setAiRecommendation(null);
      setAiAppliedNotice(false);
      return;
    }

    setAiLoading(true);
    setAiLoadingLabel('جاري التحليل...');
    setAiError(null);
    setAiRetryable(false);
    setAiAppliedNotice(false);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch('/api/quote-recommendation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferenceText: trimmed }),
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => null)) as {
        recommendation?: AiQuoteRecommendation;
        error?: string;
        retryable?: boolean;
      } | null;

      if (!response.ok || !payload?.recommendation) {
        const is503 = response.status === 503;
        setAiError(
          payload?.error ||
            (is503
              ? 'النموذج يشهد ضغطاً مرتفعاً حالياً (503). يرجى إعادة المحاولة أو إعادة تحميل الصفحة.'
              : 'تعذر الحصول على توصية في الوقت الحالي. يرجى المحاولة لاحقاً.'),
        );
        setAiRetryable(Boolean(payload?.retryable ?? (is503 || response.status >= 500)));
        setAiRecommendation(null);
        return;
      }

      setAiRecommendation(payload.recommendation);
      setAiRetryable(false);
    } catch (error) {
      const isTimeout = error instanceof DOMException && error.name === 'AbortError';
      setAiError(
        isTimeout
          ? 'استغرق الاتصال بالنموذج وقتاً أطول من المعتاد. يرجى إعادة المحاولة أو إعادة تحميل الصفحة.'
          : 'تعذر الاتصال بالخادم للحصول على التوصية. يمكنك إعادة المحاولة أو إعادة تحميل الصفحة.',
      );
      setAiRetryable(true);
      setAiRecommendation(null);
    } finally {
      clearTimeout(timeoutId);
      setAiLoading(false);
      setAiLoadingLabel('جاري التحليل...');
    }
  };

  const handleAiInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void handleRequestRecommendation();
    }
  };

  const handleApplyAiRecommendation = () => {
    if (!aiRecommendation) return;
    setErrorMessage(null);
    setErrorField(null);
    setSubmittedQuote(null);
    onApplyRecommendation(
      aiRecommendation.productId,
      aiRecommendation.quantity,
      aiRecommendation.addonIds,
    );
    setAiAppliedNotice(true);
  };

  const recommendedPreview = aiRecommendation
    ? calculateQuoteBreakdown({
        productId: aiRecommendation.productId,
        quantityRaw: String(aiRecommendation.quantity),
        selectedAddonIds: aiRecommendation.addonIds,
      })
    : null;

  const handleCopyQuote = async () => {
    if (!submittedQuote) return;
    const { breakdown: q, referenceCode, customerNotes: notes } = submittedQuote;
    if (!q.product) return;

    const lines = [
      `عرض سعر Golden Bakery (${referenceCode})`,
      `المنتج: ${q.product.name} — ${q.product.arabicTitle}`,
      `سعر الحبة: ${formatSAR(q.product.price)}`,
      `الكمية: ${q.quantity} حبة`,
      `تكلفة المنتج الأساسية: ${formatSAR(q.baseSubtotal)}`,
      q.addons.length > 0
        ? `الإضافات: ${q.addons
            .map((a) => `${a.name} (${formatSAR(a.subtotal)})`)
            .join('، ')}`
        : 'الإضافات: بدون إضافات',
      `الإجمالي النهائي: ${formatSAR(q.total)}`,
      notes ? `ملاحظات: ${notes}` : '',
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2500);
    } catch {
      setCopiedNotice(false);
    }
  };

  return (
    <section id="quote" className="py-14 lg:py-20 border-b border-[#E7E3DA] bg-[#F3F1EC]/60">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-10 space-y-2">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1C1917] text-balance">
            تخصيص الطلب وحساب عرض السعر (Get A Quote)
          </h2>
          <p className="text-sm sm:text-base text-[#57534E]">
            اختر المنتج المطلوب، وحدد الكمية والإضافات التي ترغب بها ليظهر لك السعر النهائي
            بشكل تلقائي ومفصل.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Form Column */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-7 bg-white border border-[#E7E3DA] rounded-2xl p-5 sm:p-8 space-y-7 cozy-card"
          >
            {/* Smart Order Advisor (AI Recommendation) */}
            <div className="pb-6 border-b border-[#E7E3DA] space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label
                  htmlFor="ai-preference-input"
                  className="text-sm font-bold text-[#1C1917]"
                >
                  اقتراح ذكي للطلب حسب ذوقك
                </label>
                <span className="text-xs text-[#78716C]">
                  مدعوم بالذكاء الاصطناعي · اختياري
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  id="ai-preference-input"
                  type="text"
                  maxLength={300}
                  value={aiPreference}
                  onChange={(e) => {
                    setAiError(null);
                    setAiAppliedNotice(false);
                    setAiPreference(e.target.value);
                  }}
                  onKeyDown={handleAiInputKeyDown}
                  placeholder="مثال: أريد 3 حبات سينابون رول مع صوص الشوكولاتة، أو ضيافة قهوة لـ 5 أشخاص"
                  className="flex-1 min-h-[44px] px-4 py-2 text-sm bg-[#FAF9F6] border border-[#D6D0C4] rounded-lg text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:ring-2 focus:ring-[#92400E]/30 focus:border-[#92400E]"
                />
                <button
                  type="button"
                  disabled={aiLoading}
                  aria-busy={aiLoading}
                  onClick={() => void handleRequestRecommendation()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#1C1917] bg-[#F3F1EC] hover:bg-[#E7E3DA] disabled:opacity-60 border border-[#D6D0C4] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {aiLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{aiLoading ? aiLoadingLabel : 'اقترح لي طلبًا'}</span>
                </button>
              </div>

              {aiError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs sm:text-sm space-y-2.5"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{aiError}</span>
                  </div>

                  {aiRetryable && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => void handleRequestRecommendation()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-[#FCA5A5] text-[#991B1B] hover:bg-[#FEE2E2] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>إعادة المحاولة</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-transparent border border-[#FCA5A5] text-[#991B1B] hover:bg-[#FEE2E2] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>إعادة تحميل الصفحة</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {aiRecommendation && recommendedPreview?.product && (
                <div
                  role="status"
                  aria-live="polite"
                  className="p-4 rounded-lg bg-[#FAF9F6] border border-[#E7E3DA] space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#1C1917]">
                        التوصية: {recommendedPreview.product.name} —{' '}
                        {recommendedPreview.product.arabicTitle} ({aiRecommendation.quantity}{' '}
                        حبة)
                      </p>
                      <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
                        {aiRecommendation.reason}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-[#92400E] tabular-nums whitespace-nowrap shrink-0">
                      {formatSAR(recommendedPreview.total)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E7E3DA]">
                    <p className="text-xs text-[#57534E]">
                      الإضافات:{' '}
                      {recommendedPreview.addons.length > 0
                        ? recommendedPreview.addons.map((a) => a.name).join('، ')
                        : 'بدون إضافات'}
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAiRecommendation(null);
                          setAiAppliedNotice(false);
                        }}
                        className="inline-flex items-center justify-center px-3 py-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917] bg-white border border-[#D6D0C4] hover:bg-[#F3F1EC] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        مسح الاقتراح
                      </button>

                      <button
                        type="button"
                        onClick={handleApplyAiRecommendation}
                        className="inline-flex items-center justify-center px-3.5 py-2 text-xs font-semibold text-white bg-[#92400E] hover:bg-[#78350F] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {aiAppliedNotice ? 'تم التطبيق على الحاسبة' : 'تطبيق التوصية على الحاسبة'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Error Alert Banner */}
            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-3 p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B]"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="text-sm leading-relaxed">
                  <p className="font-bold">يرجى التحقق من المدخلات</p>
                  <p>{errorMessage}</p>
                </div>
              </div>
            )}

            {/* Step 1: Product Select */}
            <div className="space-y-2">
              <label
                htmlFor="quote-product"
                className="block text-sm font-bold text-[#1C1917]"
              >
                1. اختيار المنتج
              </label>
              <select
                id="quote-product"
                value={productId}
                onChange={(e) => {
                  setErrorMessage(null);
                  setErrorField(null);
                  setSubmittedQuote(null);
                  onProductChange(e.target.value);
                }}
                aria-invalid={errorField === 'product'}
                className={`w-full min-h-[46px] px-4 py-2.5 text-sm sm:text-base bg-[#FAF9F6] border rounded-lg text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#92400E]/30 focus:border-[#92400E] transition-colors ${
                  errorField === 'product' ? 'border-[#DC2626]' : 'border-[#D6D0C4]'
                }`}
              >
                <option value="">-- اختر المنتج --</option>
                {BAKERY_PRODUCTS.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} — {product.arabicTitle} ({formatSAR(product.price)})
                  </option>
                ))}
              </select>
            </div>

            {/* Step 2: Quantity Input & Stepper */}
            <div className="space-y-2">
              <label
                htmlFor="quote-quantity"
                className="block text-sm font-bold text-[#1C1917]"
              >
                2. تحديد الكمية المطلوبة (بالحبة)
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="تقليل الكمية"
                  onClick={() => handleStepQuantity(-1)}
                  className="inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#D6D0C4] bg-[#FAF9F6] hover:bg-[#F3F1EC] text-[#1C1917] transition-colors cursor-pointer shrink-0"
                >
                  <Minus className="w-4 h-4" />
                </button>

                <input
                  id="quote-quantity"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={500}
                  step={1}
                  value={quantityRaw}
                  onChange={(e) => {
                    setErrorMessage(null);
                    setErrorField(null);
                    setSubmittedQuote(null);
                    onQuantityChange(e.target.value);
                  }}
                  aria-invalid={errorField === 'quantity' || Boolean(liveQuantityWarning)}
                  className={`w-full max-w-[160px] min-h-[44px] px-4 py-2 text-center text-base font-bold tabular-nums bg-[#FAF9F6] border rounded-lg text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#92400E]/30 focus:border-[#92400E] transition-colors ${
                    errorField === 'quantity' || liveQuantityWarning
                      ? 'border-[#DC2626]'
                      : 'border-[#D6D0C4]'
                  }`}
                />

                <button
                  type="button"
                  aria-label="زيادة الكمية"
                  onClick={() => handleStepQuantity(1)}
                  className="inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#D6D0C4] bg-[#FAF9F6] hover:bg-[#F3F1EC] text-[#1C1917] transition-colors cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {liveQuantityWarning && (
                <p className="text-xs font-medium text-[#B91C1C] flex items-center gap-1.5 pt-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{liveQuantityWarning}</span>
                </p>
              )}
            </div>

            {/* Step 3: Add-ons Checkboxes */}
            <fieldset className="space-y-3">
              <legend className="text-sm font-bold text-[#1C1917]">
                3. الصوصات والتزيينات الإضافية (تُحسب لكل حبة)
              </legend>

              <div className="divide-y divide-[#E7E3DA] border border-[#E7E3DA] rounded-lg overflow-hidden">
                {BAKERY_ADDONS.map((addon) => {
                  const isChecked = selectedAddonIds.includes(addon.id);
                  return (
                    <label
                      key={addon.id}
                      htmlFor={`addon-${addon.id}`}
                      className={`flex items-center justify-between gap-4 px-4 py-3.5 min-h-[52px] cursor-pointer transition-colors ${
                        isChecked ? 'bg-[#FEF3C7]/45' : 'bg-white hover:bg-[#FAF9F6]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          id={`addon-${addon.id}`}
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {
                            setSubmittedQuote(null);
                            onToggleAddon(addon.id);
                          }}
                          className="mt-1 w-4 h-4 rounded border-[#D6D0C4] text-[#92400E] accent-[#92400E] cursor-pointer shrink-0"
                        />
                        <div>
                          <span className="block text-sm font-semibold text-[#1C1917]">
                            {addon.name}
                          </span>
                          <span className="block text-xs text-[#57534E]">
                            {addon.description}
                          </span>
                        </div>
                      </div>

                      <span className="text-sm font-bold text-[#92400E] tabular-nums whitespace-nowrap shrink-0">
                        + {formatSAR(addon.pricePerUnit)} / حبة
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Step 4: Optional Notes */}
            <div className="space-y-2">
              <label
                htmlFor="quote-notes"
                className="block text-sm font-bold text-[#1C1917]"
              >
                4. ملاحظات التقديم أو التغليف (اختياري)
              </label>
              <textarea
                id="quote-notes"
                rows={2}
                value={customerNotes}
                onChange={(e) => {
                  setSubmittedQuote(null);
                  setCustomerNotes(e.target.value);
                }}
                placeholder="مثال: وضع الصوص في علبة جانبية أو كتابة عبارة تهنئة..."
                className="w-full px-4 py-2.5 text-sm bg-[#FAF9F6] border border-[#D6D0C4] rounded-lg text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:ring-2 focus:ring-[#92400E]/30 focus:border-[#92400E]"
              />
            </div>

            {/* Form Actions */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="flex-1 sm:flex-none inline-flex items-center justify-center px-6 py-3 text-sm sm:text-base font-medium text-white bg-[#92400E] hover:bg-[#78350F] rounded-lg transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                {editingQuoteId
                  ? 'حفظ التعديلات على العرض'
                  : 'اعتماد عرض السعر (Get A Quote)'}
              </button>

              {editingQuoteId && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="inline-flex items-center justify-center px-4 py-3 text-sm font-medium text-[#92400E] bg-[#FEF3C7]/60 hover:bg-[#FEF3C7] border border-[#FDE68A] rounded-lg transition-colors duration-150 cursor-pointer whitespace-nowrap"
                >
                  إلغاء التعديل
                </button>
              )}

              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 text-sm font-medium text-[#57534E] hover:text-[#1C1917] bg-[#F3F1EC] hover:bg-[#E7E3DA] rounded-lg transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة تعيين</span>
              </button>
            </div>
          </form>

          {/* Live Price Breakdown Summary Column */}
          <aside id="quote-summary" className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            <div className="bg-white border border-[#E7E3DA] rounded-2xl p-6 space-y-5 cozy-card">
              <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-4">
                <h3 className="font-display text-2xl font-bold text-[#1C1917]">
                  تفاصيل السعر النهائي
                </h3>
                <span className="text-xs font-medium text-[#78716C]">
                  تحديث تلقائي مباشر
                </span>
              </div>

              {breakdown.product ? (
                <div className="space-y-4">
                  {/* Base Product Cost */}
                  <div className="flex items-start justify-between gap-4 text-sm">
                    <div>
                      <p className="font-bold text-[#1C1917]">
                        {breakdown.product.name} — {breakdown.product.arabicTitle}
                      </p>
                      <p className="text-xs text-[#57534E] tabular-nums mt-0.5">
                        {formatSAR(breakdown.product.price)} × {breakdown.quantity} حبة
                      </p>
                    </div>
                    <span className="font-bold text-[#1C1917] tabular-nums whitespace-nowrap">
                      {formatSAR(breakdown.baseSubtotal)}
                    </span>
                  </div>

                  {/* Selected Add-ons Breakdown */}
                  <div className="border-t border-[#F3F1EC] pt-4 space-y-2.5">
                    <p className="text-xs font-bold text-[#78716C]">
                      الإضافات والصوصات المختارة
                    </p>

                    {breakdown.addons.length > 0 ? (
                      breakdown.addons.map((addon) => (
                        <div
                          key={addon.id}
                          className="flex items-start justify-between gap-4 text-sm"
                        >
                          <div>
                            <p className="font-medium text-[#1C1917]">{addon.name}</p>
                            <p className="text-xs text-[#57534E] tabular-nums">
                              {formatSAR(addon.pricePerUnit)} × {addon.quantity} حبة
                            </p>
                          </div>
                          <span className="font-semibold text-[#1C1917] tabular-nums whitespace-nowrap">
                            {formatSAR(addon.subtotal)}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-[#78716C]">
                        لم يتم اختيار أي إضافات أو صوصات.
                      </p>
                    )}
                  </div>

                  {/* Subtotals & Grand Total */}
                  <div className="border-t border-[#E7E3DA] pt-4 space-y-2">
                    <div className="flex items-center justify-between text-sm text-[#57534E]">
                      <span>إجمالي المنتجات الأساسية</span>
                      <span className="tabular-nums font-medium text-[#1C1917]">
                        {formatSAR(breakdown.baseSubtotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm text-[#57534E]">
                      <span>إجمالي الإضافات والصوصات</span>
                      <span className="tabular-nums font-medium text-[#1C1917]">
                        {formatSAR(breakdown.addonsSubtotal)}
                      </span>
                    </div>

                    <div className="pt-3 mt-2 border-t border-[#E7E3DA] flex items-baseline justify-between">
                      <span className="text-base font-bold text-[#1C1917]">
                        السعر النهائي الإجمالي
                      </span>
                      <span
                        data-testid="quote-total-price"
                        className="text-2xl sm:text-3xl font-bold text-[#92400E] tabular-nums"
                      >
                        {formatSAR(breakdown.total)}
                      </span>
                    </div>
                  </div>

                  {/* Primary Checkout Action */}
                  {breakdown.isValidSelection && (
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => onOpenCheckout(customerNotes)}
                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm sm:text-base font-semibold text-white bg-[#1C1917] hover:bg-[#292524] rounded-xl transition-colors cursor-pointer"
                      >
                        <ShoppingBag className="w-4 h-4 text-[#FDE68A]" />
                        <span>إتمام الطلب (الدفع عند الاستلام)</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-8 text-center space-y-2">
                  <p className="text-sm font-semibold text-[#1C1917]">
                    لم يتم تحديد منتج بعد
                  </p>
                  <p className="text-xs text-[#57534E] leading-relaxed">
                    اختر منتجاً من القائمة أو اضغط على «تخصيص الطلب» في بطاقات المنتجات
                    لمعاينة التكلفة التفصيلية هنا.
                  </p>
                  <div className="pt-4 border-t border-[#F3F1EC] flex items-center justify-between">
                    <span className="text-sm font-bold text-[#1C1917]">
                      السعر النهائي الإجمالي
                    </span>
                    <span
                      data-testid="quote-total-price"
                      className="text-2xl font-bold text-[#78716C] tabular-nums"
                    >
                      0 ريال
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Confirmation Success Message */}
            {submittedQuote && submittedQuote.breakdown.product && (
              <div
                role="status"
                aria-live="polite"
                className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-5 space-y-3 text-[#065F46]"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#059669]" />
                  <div className="space-y-1 text-sm">
                    <p className="font-bold">
                      تم إعداد عرض السعر بنجاح — مرجع #{submittedQuote.referenceCode}
                    </p>
                    <p className="leading-relaxed">
                      طلبك يتضمن {submittedQuote.breakdown.quantity} حبة من{' '}
                      <span className="font-semibold">
                        {submittedQuote.breakdown.product.name}
                      </span>{' '}
                      بتكلفة نهائية قدرها{' '}
                      <span className="font-bold tabular-nums">
                        {formatSAR(submittedQuote.breakdown.total)}
                      </span>
                      .
                    </p>
                    {submittedQuote.customerNotes && (
                      <p className="text-xs pt-1">
                        ملاحظاتك: {submittedQuote.customerNotes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-1 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCopyQuote}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-[#A7F3D0] text-[#065F46] hover:bg-[#D1FAE5] rounded-lg transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedNotice ? 'تم نسخ الملخص' : 'نسخ تفاصيل العرض'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Saved Quotes History (CRUD: View, Edit, Copy, Delete) */}
            <div className="bg-white border border-[#E7E3DA] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-3">
                <h3 className="font-display text-xl font-bold text-[#1C1917]">
                  سجل عروض الأسعار المحفوظة
                </h3>
                <span className="text-xs font-medium text-[#78716C] tabular-nums">
                  {savedQuotes.length} {savedQuotes.length === 1 ? 'عرض' : 'عروض'}
                </span>
              </div>

              {savedQuotesNotice && (
                <p
                  role="status"
                  aria-live="polite"
                  className="text-xs font-medium text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg px-3 py-2"
                >
                  {savedQuotesNotice}
                </p>
              )}

              {savedQuotes.length > 0 ? (
                <div className="divide-y divide-[#F3F1EC]">
                  {savedQuotes.map((quote) => {
                    const isEditing = editingQuoteId === quote.id;
                    return (
                      <div
                        key={quote.id}
                        className={`py-3.5 first:pt-0 last:pb-0 space-y-2 ${
                          isEditing ? 'bg-[#FEF3C7]/30 -mx-2 px-2 rounded-lg' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-bold text-[#1C1917]">
                              #{quote.referenceCode} · {quote.productName} ({quote.quantity} حبة)
                            </p>
                            <p className="text-xs text-[#57534E] mt-0.5">
                              {quote.addons.length > 0
                                ? quote.addons.map((a) => a.name).join('، ')
                                : 'بدون إضافات'}
                            </p>
                            {quote.customerNotes && (
                              <p className="text-xs text-[#78716C] mt-0.5">
                                ملاحظة: {quote.customerNotes}
                              </p>
                            )}
                          </div>
                          <span className="text-sm font-bold text-[#92400E] tabular-nums whitespace-nowrap shrink-0">
                            {formatSAR(quote.total)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleEditSavedQuote(quote)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1C1917] bg-[#F3F1EC] hover:bg-[#E7E3DA] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>{isEditing ? 'قيد التعديل' : 'تعديل'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleCopySavedQuote(quote)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#1C1917] bg-white border border-[#E7E3DA] hover:bg-[#FAF9F6] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Copy className="w-3 h-3" />
                            <span>{copiedQuoteId === quote.id ? 'تم النسخ' : 'نسخ'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteSavedQuote(quote)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#991B1B] bg-[#FEF2F2] hover:bg-[#FEE2E2] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>حذف</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-[#78716C] leading-relaxed">
                  لم يتم حفظ أي عرض سعر بعد. عند الضغط على «اعتماد عرض السعر» سيُحفظ هنا
                  لتتمكن من تعديله أو نسخه أو حذفه لاحقاً.
                </p>
              )}
            </div>

            {/* Submitted COD Orders & Live Status Tracking */}
            <div className="bg-white border border-[#E7E3DA] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-3">
                <h3 className="font-display text-xl font-bold text-[#1C1917]">
                  طلباتي وتتبع الحالة
                </h3>
                <span className="text-xs font-medium text-[#78716C] tabular-nums">
                  {recentOrders.length} {recentOrders.length === 1 ? 'طلب' : 'طلبات'}
                </span>
              </div>

              {orderActionNotice && (
                <p
                  role="status"
                  className="text-xs font-medium text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg px-3 py-2"
                >
                  {orderActionNotice}
                </p>
              )}

              {/* Reference Lookup Form */}
              <div className="space-y-2 pb-3 border-b border-[#F3F1EC]">
                <p className="text-xs font-semibold text-[#57534E]">
                  تتبع حالة طلب برقم المرجع ورقم الهاتف:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={trackRefInput}
                    onChange={(e) => {
                      setTrackError(null);
                      setTrackRefInput(e.target.value);
                    }}
                    placeholder="رقم المرجع (مثال: GB-482910)"
                    dir="ltr"
                    className="px-3 py-2 text-xs text-right bg-[#FAF9F6] border border-[#D6D0C4] rounded-lg text-[#1C1917]"
                  />
                  <input
                    type="tel"
                    value={trackPhoneInput}
                    onChange={(e) => {
                      setTrackError(null);
                      setTrackPhoneInput(e.target.value);
                    }}
                    placeholder="رقم الهاتف (05xxxxxxxx)"
                    dir="ltr"
                    className="px-3 py-2 text-xs text-right bg-[#FAF9F6] border border-[#D6D0C4] rounded-lg text-[#1C1917]"
                  />
                </div>
                <button
                  type="button"
                  disabled={trackLoading}
                  onClick={async () => {
                    const ref = trackRefInput.trim().toUpperCase();
                    const phone = trackPhoneInput.trim();
                    if (!ref || !phone) {
                      setTrackError('يرجى إدخال رقم المرجع ورقم الهاتف.');
                      return;
                    }
                    setTrackLoading(true);
                    setTrackError(null);
                    try {
                      const res = await fetch(
                        `/api/orders/track?referenceCode=${encodeURIComponent(ref)}&phone=${encodeURIComponent(phone)}`,
                      );
                      const payload = (await res.json().catch(() => null)) as {
                        order?: OrderRecord;
                        error?: string;
                      } | null;
                      if (!res.ok || !payload?.order) {
                        setTrackedOrder(null);
                        setTrackError(
                          payload?.error || 'لم يتم العثور على طلب مطابق.',
                        );
                        return;
                      }
                      setTrackedOrder(payload.order);
                      onOrderUpdated(payload.order);
                    } catch {
                      setTrackError('تعذر الاتصال بالخادم للتحقق من حالة الطلب.');
                    } finally {
                      setTrackLoading(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#F3F1EC] hover:bg-[#E7E3DA] text-[#1C1917] rounded-lg transition-colors cursor-pointer"
                >
                  {trackLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  <span>عرض حالة الطلب</span>
                </button>

                {trackError && (
                  <p className="text-xs text-[#991B1B]">{trackError}</p>
                )}

                {trackedOrder && (
                  <div className="p-3 rounded-xl bg-[#FAF9F6] border border-[#E7E3DA] text-xs space-y-1">
                    <p className="font-bold text-[#1C1917]">
                      {trackedOrder.referenceCode} · الحالة:{' '}
                      <span className="text-[#92400E]">
                        {ORDER_STATUS_LABELS[trackedOrder.status]}
                      </span>
                    </p>
                    <p className="text-[#57534E]">
                      {trackedOrder.productName} ({trackedOrder.quantity} حبة) ·{' '}
                      {formatSAR(trackedOrder.total)} · الدفع عند الاستلام
                    </p>
                  </div>
                )}
              </div>

              {recentOrders.length > 0 ? (
                <div className="divide-y divide-[#F3F1EC]">
                  {recentOrders.map((order) => (
                    <div key={order.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-[#1C1917]">
                            {order.referenceCode} · {order.productName} ({order.quantity} حبة)
                          </p>
                          <p className="text-xs text-[#57534E]">
                            الحالة:{' '}
                            <span className="font-semibold text-[#92400E]">
                              {ORDER_STATUS_LABELS[order.status]}
                            </span>{' '}
                            · الدفع عند الاستلام
                          </p>
                        </div>
                        <span className="text-sm font-bold text-[#1C1917] tabular-nums whitespace-nowrap">
                          {formatSAR(order.total)}
                        </span>
                      </div>

                      {order.status === 'new' && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await fetch(
                                `/api/orders/${encodeURIComponent(order.referenceCode)}/status`,
                                {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    status: 'cancelled',
                                    phone: order.customerPhone,
                                  }),
                                },
                              );
                              const payload = (await res.json().catch(() => null)) as {
                                order?: OrderRecord;
                              } | null;
                              if (res.ok && payload?.order) {
                                onOrderUpdated(payload.order);
                                setOrderActionNotice(
                                  `تم إلغاء الطلب ${order.referenceCode}.`,
                                );
                              }
                            } catch {
                              // ignore transient network error
                            }
                          }}
                          className="text-xs font-medium text-[#991B1B] hover:underline cursor-pointer"
                        >
                          إلغاء الطلب
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#78716C] leading-relaxed">
                  عند إتمام أي طلب عبر زر «إتمام الطلب»، سيظهر هنا مع رقمه المرجعي وحالته
                  الحالية (جديد، قيد التجهيز، مكتمل، ملغي).
                </p>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Compact Mobile Sticky Price Bar (< 15% viewport height) */}
      {breakdown.product && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-t border-[#E7E3DA] px-4 py-2.5">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] text-[#57534E] truncate">
                {breakdown.product.name} · {breakdown.quantity} حبة
              </p>
              <p className="text-sm font-bold text-[#92400E] tabular-nums">
                الإجمالي: {formatSAR(breakdown.total)}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <a
                href="#quote-summary"
                className="inline-flex items-center justify-center px-3 py-2 text-xs font-medium text-[#1C1917] bg-[#F3F1EC] hover:bg-[#E7E3DA] rounded-lg whitespace-nowrap"
              >
                التفاصيل
              </a>
              {breakdown.isValidSelection && (
                <button
                  type="button"
                  onClick={() => onOpenCheckout(customerNotes)}
                  className="inline-flex items-center justify-center px-3 py-2 text-xs font-semibold text-white bg-[#92400E] hover:bg-[#78350F] rounded-lg whitespace-nowrap cursor-pointer"
                >
                  إتمام الطلب
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
