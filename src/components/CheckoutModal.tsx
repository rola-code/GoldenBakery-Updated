import { FormEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Loader2,
  MapPin,
  PackageCheck,
  Phone,
  Truck,
  User,
  X,
} from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  OrderRecord,
  QuoteBreakdown,
  formatSAR,
  validateCustomerDetails,
} from '../data/bakeryData';

interface CheckoutModalProps {
  isOpen: boolean;
  breakdown: QuoteBreakdown;
  initialNotes: string;
  onClose: () => void;
  onOrderCreated: (order: OrderRecord) => void;
}

export function CheckoutModal({
  isOpen,
  breakdown,
  initialNotes,
  onClose,
  onOrderCreated,
}: CheckoutModalProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState(initialNotes);

  useEffect(() => {
    if (isOpen) {
      setOrderNotes(initialNotes);
    }
  }, [isOpen, initialNotes]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<
    'fullName' | 'phone' | 'deliveryAddress' | null
  >(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  if (!isOpen || !breakdown.product || !breakdown.isValidSelection) {
    return null;
  }

  const product = breakdown.product;

  const handleClose = () => {
    setErrorMessage(null);
    setErrorField(null);
    setConfirmedOrder(null);
    setCopiedReceipt(false);
    onClose();
  };

  const handleSubmitOrder = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setErrorField(null);

    const validation = validateCustomerDetails({
      fullName,
      phone,
      deliveryAddress,
    });

    if (!validation.valid) {
      setErrorMessage(validation.errorMessage);
      setErrorField(validation.field);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod: 'cod',
          productId: product.id,
          quantityRaw: String(breakdown.quantity),
          selectedAddonIds: breakdown.addons.map((a) => a.id),
          customerNotes: (orderNotes || initialNotes).trim(),
          customerName: fullName.trim(),
          customerPhone: phone.trim(),
          deliveryAddress: deliveryAddress.trim(),
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        order?: OrderRecord;
        error?: string;
        field?: 'fullName' | 'phone' | 'deliveryAddress' | null;
      } | null;

      if (!response.ok || !payload?.order) {
        setErrorMessage(
          payload?.error || 'تعذر إرسال الطلب حالياً. يرجى مراجعة البيانات وإعادة المحاولة.',
        );
        if (
          payload?.field === 'fullName' ||
          payload?.field === 'phone' ||
          payload?.field === 'deliveryAddress'
        ) {
          setErrorField(payload.field);
        }
        return;
      }

      setConfirmedOrder(payload.order);
      onOrderCreated(payload.order);
    } catch {
      setErrorMessage('تعذر الاتصال بالخادم لإتمام الطلب. يرجى المحاولة مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyReceipt = async () => {
    if (!confirmedOrder) return;
    const lines = [
      `تأكيد طلب Golden Bakery`,
      `رقم المرجع: ${confirmedOrder.referenceCode}`,
      `حالة الطلب: ${ORDER_STATUS_LABELS[confirmedOrder.status]}`,
      `المنتج: ${confirmedOrder.productName} — ${confirmedOrder.productArabicTitle}`,
      `الكمية: ${confirmedOrder.quantity} حبة`,
      confirmedOrder.addons.length > 0
        ? `الإضافات: ${confirmedOrder.addons.map((a) => a.name).join('، ')}`
        : 'الإضافات: بدون إضافات',
      `الإجمالي النهائي: ${formatSAR(confirmedOrder.total)}`,
      `وسيلة الدفع: الدفع عند الاستلام`,
      `الاسم: ${confirmedOrder.customerName}`,
      `الهاتف: ${confirmedOrder.customerPhone}`,
      `عنوان التوصيل: ${confirmedOrder.deliveryAddress}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedReceipt(true);
      setTimeout(() => setCopiedReceipt(false), 2500);
    } catch {
      setCopiedReceipt(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#1C1917]/50 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#FAF9F6] border border-[#E7E3DA] rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 px-5 sm:px-6 py-4 bg-white border-b border-[#E7E3DA] flex items-center justify-between gap-4">
          <div>
            <h2
              id="checkout-modal-title"
              className="font-display text-2xl font-bold text-[#1C1917]"
            >
              {confirmedOrder ? 'تم استلام طلبك بنجاح' : 'إتمام الطلب (الدفع عند الاستلام)'}
            </h2>
            <p className="text-xs text-[#57534E]">
              {confirmedOrder
                ? 'احتفظ برقم المرجع لمتابعة حالة تجهيز طلبك.'
                : 'راجع تفاصيل طلبك وأدخل بيانات التوصيل لإرسال الطلب مباشرة.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="إغلاق نافذة إتمام الطلب"
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl text-[#57534E] hover:text-[#1C1917] hover:bg-[#F3F1EC] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {confirmedOrder ? (
            /* Confirmation Receipt View */
            <div className="space-y-5">
              <div className="p-5 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] space-y-3">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-[#059669] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-base font-bold">
                      تم تأكيد الطلب برقم مرجعي: {confirmedOrder.referenceCode}
                    </p>
                    <p className="text-sm leading-relaxed">
                      حالة الطلب الحالية:{' '}
                      <span className="font-bold">
                        {ORDER_STATUS_LABELS[confirmedOrder.status]}
                      </span>{' '}
                      · وسيلة الدفع: الدفع عند الاستلام فقط
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#E7E3DA] rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-[#F3F1EC] pb-3">
                  <span className="text-sm font-bold text-[#1C1917]">ملخص الطلب</span>
                  <span className="text-xs font-medium text-[#78716C] tabular-nums">
                    {confirmedOrder.referenceCode}
                  </span>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-[#57534E]">المنتج والكمية</span>
                    <span className="font-semibold text-[#1C1917]">
                      {confirmedOrder.productName} × {confirmedOrder.quantity} حبة
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#57534E]">الإضافات</span>
                    <span className="font-medium text-[#1C1917] text-left">
                      {confirmedOrder.addons.length > 0
                        ? confirmedOrder.addons.map((a) => a.name).join('، ')
                        : 'بدون إضافات'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4 pt-2 border-t border-[#F3F1EC]">
                    <span className="font-bold text-[#1C1917]">
                      المبلغ المطلوب عند الاستلام
                    </span>
                    <span className="text-lg font-bold text-[#92400E] tabular-nums">
                      {formatSAR(confirmedOrder.total)}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#F3F1EC] space-y-1.5 text-xs sm:text-sm text-[#57534E]">
                  <p>
                    <span className="font-semibold text-[#1C1917]">العميل:</span>{' '}
                    {confirmedOrder.customerName}
                  </p>
                  <p>
                    <span className="font-semibold text-[#1C1917]">الهاتف:</span>{' '}
                    <span dir="ltr" className="tabular-nums">
                      {confirmedOrder.customerPhone}
                    </span>
                  </p>
                  <p>
                    <span className="font-semibold text-[#1C1917]">عنوان التوصيل:</span>{' '}
                    {confirmedOrder.deliveryAddress}
                  </p>
                  {confirmedOrder.customerNotes && (
                    <p>
                      <span className="font-semibold text-[#1C1917]">الملاحظات:</span>{' '}
                      {confirmedOrder.customerNotes}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => void handleCopyReceipt()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#1C1917] bg-white border border-[#D6D0C4] hover:bg-[#F3F1EC] rounded-xl transition-colors cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                  <span>{copiedReceipt ? 'تم نسخ الإيصال' : 'نسخ تفاصيل الطلب'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleClose}
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#92400E] hover:bg-[#78350F] rounded-xl transition-colors cursor-pointer"
                >
                  <PackageCheck className="w-4 h-4" />
                  <span>العودة للموقع ومتابعة الطلب</span>
                </button>
              </div>
            </div>
          ) : (
            /* Checkout Form View */
            <form onSubmit={handleSubmitOrder} noValidate className="space-y-5">
              {/* Verified Order Summary Box */}
              <div className="bg-white border border-[#E7E3DA] rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-[#F3F1EC] pb-2.5">
                  <span className="text-sm font-bold text-[#1C1917]">
                    ملخص الطلب المختار
                  </span>
                  <span className="text-xs text-[#78716C]">
                    التحقق من السعر يتم عبر الخادم
                  </span>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[#57534E]">
                      {product.name} — {product.arabicTitle} ({breakdown.quantity} حبة)
                    </span>
                    <span className="font-semibold text-[#1C1917] tabular-nums whitespace-nowrap">
                      {formatSAR(breakdown.baseSubtotal)}
                    </span>
                  </div>

                  {breakdown.addons.length > 0 && (
                    <div className="flex items-start justify-between gap-4">
                      <span className="text-[#57534E]">
                        الإضافات: {breakdown.addons.map((a) => a.name).join('، ')}
                      </span>
                      <span className="font-semibold text-[#1C1917] tabular-nums whitespace-nowrap">
                        {formatSAR(breakdown.addonsSubtotal)}
                      </span>
                    </div>
                  )}

                  <div className="pt-2.5 border-t border-[#E7E3DA] flex items-center justify-between">
                    <span className="font-bold text-[#1C1917]">الإجمالي النهائي</span>
                    <span className="text-xl font-bold text-[#92400E] tabular-nums">
                      {formatSAR(breakdown.total)}
                    </span>
                  </div>
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Customer Details Inputs */}
              <div className="bg-white border border-[#E7E3DA] rounded-2xl p-4 sm:p-5 space-y-4">
                <h3 className="text-sm font-bold text-[#1C1917]">
                  بيانات العميل والتوصيل
                </h3>

                <div className="space-y-1.5">
                  <label
                    htmlFor="checkout-name"
                    className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#1C1917]"
                  >
                    <User className="w-3.5 h-3.5 text-[#92400E]" />
                    <span>الاسم الكامل</span>
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    maxLength={100}
                    value={fullName}
                    onChange={(e) => {
                      setErrorMessage(null);
                      setErrorField(null);
                      setFullName(e.target.value);
                    }}
                    placeholder="مثال: سارة العتيبي"
                    aria-invalid={errorField === 'fullName'}
                    className={`w-full min-h-[44px] px-4 py-2.5 text-sm bg-[#FAF9F6] border rounded-xl text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#92400E]/30 focus:border-[#92400E] ${
                      errorField === 'fullName' ? 'border-[#DC2626]' : 'border-[#D6D0C4]'
                    }`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="checkout-phone"
                    className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#1C1917]"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#92400E]" />
                    <span>رقم الهاتف للتواصل</span>
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    inputMode="tel"
                    required
                    maxLength={20}
                    value={phone}
                    onChange={(e) => {
                      setErrorMessage(null);
                      setErrorField(null);
                      setPhone(e.target.value);
                    }}
                    placeholder="مثال: 0551234567"
                    dir="ltr"
                    aria-invalid={errorField === 'phone'}
                    className={`w-full min-h-[44px] px-4 py-2.5 text-sm text-right bg-[#FAF9F6] border rounded-xl text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#92400E]/30 focus:border-[#92400E] ${
                      errorField === 'phone' ? 'border-[#DC2626]' : 'border-[#D6D0C4]'
                    }`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="checkout-address"
                    className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#1C1917]"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#92400E]" />
                    <span>عنوان التوصيل بالتفصيل</span>
                  </label>
                  <textarea
                    id="checkout-address"
                    rows={2}
                    required
                    maxLength={300}
                    value={deliveryAddress}
                    onChange={(e) => {
                      setErrorMessage(null);
                      setErrorField(null);
                      setDeliveryAddress(e.target.value);
                    }}
                    placeholder="المدينة، الحي، اسم الشارع، رقم المبنى أو المعلم القريب"
                    aria-invalid={errorField === 'deliveryAddress'}
                    className={`w-full px-4 py-2.5 text-sm bg-[#FAF9F6] border rounded-xl text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#92400E]/30 focus:border-[#92400E] ${
                      errorField === 'deliveryAddress'
                        ? 'border-[#DC2626]'
                        : 'border-[#D6D0C4]'
                    }`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="checkout-notes"
                    className="block text-xs sm:text-sm font-semibold text-[#1C1917]"
                  >
                    ملاحظات التوصيل أو التغليف (اختياري)
                  </label>
                  <input
                    id="checkout-notes"
                    type="text"
                    maxLength={300}
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="مثال: الاتصال عند الوصول أو وضع الصوص منفصلاً"
                    className="w-full min-h-[42px] px-4 py-2 text-sm bg-[#FAF9F6] border border-[#D6D0C4] rounded-xl text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#92400E]/30 focus:border-[#92400E]"
                  />
                </div>
              </div>

              {/* Payment Method: Cash on Delivery Only */}
              <div className="bg-[#FEF3C7]/45 border border-[#FDE68A] rounded-2xl p-4 flex items-start gap-3">
                <Truck className="w-5 h-5 text-[#92400E] shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs sm:text-sm">
                  <p className="font-bold text-[#1C1917]">
                    طريقة الدفع: الدفع عند الاستلام فقط (Cash on Delivery)
                  </p>
                  <p className="text-[#57534E]">
                    يتم دفع إجمالي الطلب البالغ{' '}
                    <span className="font-bold text-[#92400E] tabular-nums">
                      {formatSAR(breakdown.total)}
                    </span>{' '}
                    مباشرة عند استلام الطلب دون الحاجة لأي بطاقة بنكية في الموقع.
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2.5 text-sm font-medium text-[#57534E] hover:text-[#1C1917] bg-[#F3F1EC] hover:bg-[#E7E3DA] rounded-xl transition-colors cursor-pointer"
                >
                  إلغاء
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#92400E] hover:bg-[#78350F] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {submitting ? 'جاري تأكيد الطلب...' : 'تأكيد وإرسال الطلب الآن'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
