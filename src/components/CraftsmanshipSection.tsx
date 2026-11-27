export function CraftsmanshipSection() {
  return (
    <section id="pricing-guide" className="py-14 lg:py-20 border-b border-[#E7E3DA] bg-[#FAF9F6]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-14">
        {/* Transparent Pricing Formula */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-3">
            <h2 className="font-display text-3xl font-bold text-[#1C1917] text-balance">
              آلية حساب عرض السعر بكل وضوح
            </h2>
            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
              تعتمد حاسبة <span dir="ltr" className="font-semibold text-[#1C1917]">Golden Bakery</span>{' '}
              معادلة شفافة وواضحة تتيح لك معرفة تكلفة كل جزء من طلبك قبل الاعتماد.
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="p-5 bg-white border border-[#E7E3DA] rounded-xl space-y-2">
              <p className="text-xs font-medium text-[#92400E]">01. تكلفة المنتج</p>
              <p className="text-base font-bold text-[#1C1917]">سعر الحبة × الكمية</p>
              <p className="text-xs text-[#57534E] leading-relaxed">
                يُضرب سعر الصنف المختار في عدد الحبات المطلوبة مباشرة.
              </p>
            </div>

            <div className="p-5 bg-white border border-[#E7E3DA] rounded-xl space-y-2">
              <p className="text-xs font-medium text-[#92400E]">02. تكلفة الإضافات</p>
              <p className="text-base font-bold text-[#1C1917]">مجموع الصوصات × الكمية</p>
              <p className="text-xs text-[#57534E] leading-relaxed">
                تُضاف قيمة الصوصات والتزيينات المحددة لكل حبة في الطلب.
              </p>
            </div>

            <div className="p-5 bg-white border border-[#E7E3DA] rounded-xl space-y-2">
              <p className="text-xs font-medium text-[#92400E]">03. السعر النهائي</p>
              <p className="text-base font-bold text-[#1C1917]">المنتجات + الإضافات</p>
              <p className="text-xs text-[#57534E] leading-relaxed">
                يظهر المجموع النهائي فوراً عند تعديل الكمية أو أي مربع اختيار.
              </p>
            </div>
          </div>
        </div>

        {/* About the Bakery */}
        <div
          id="about"
          className="pt-12 border-t border-[#E7E3DA] grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          <div className="space-y-2">
            <h3 className="font-display text-2xl font-bold text-[#1C1917]">
              عن <span dir="ltr">Golden Bakery</span>
            </h3>
            <p className="text-sm text-[#57534E] leading-relaxed">
              مخبز حرفي متخصص في تقديم المخبوزات الصباحية والحلويات الكلاسيكية المحضّرة
              يومياً بكميات مدروسة للحفاظ على أعلى جودة.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-display text-2xl font-bold text-[#1C1917]">
              مكونات طبيعية منتقاة
            </h3>
            <p className="text-sm text-[#57534E] leading-relaxed">
              نعتمد على الزبدة الحيوانية الصافية، الدقيق الفاخر، والشوكولاتة البلجيكية
              والقرفة السيلانية دون أي محسنات صناعية.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-display text-2xl font-bold text-[#1C1917]">
              طلبات الضيافة والمناسبات
            </h3>
            <p className="text-sm text-[#57534E] leading-relaxed">
              يمكنك استخدام حاسبة عرض السعر لتقدير تكلفة طلباتك الفردية أو طلبات
              الاجتماعات والمناسبات العائلية بدقة فورية.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
