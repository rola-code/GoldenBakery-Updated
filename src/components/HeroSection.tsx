import { ArrowDownLeft } from 'lucide-react';
import { ResilientImage } from './ResilientImage';

interface HeroSectionProps {
  onStartQuote: () => void;
}

export function HeroSection({ onStartQuote }: HeroSectionProps) {
  return (
    <section id="top" className="border-b border-[#E7E3DA] bg-[#FAF9F6]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Editorial Copy Column */}
          <div className="lg:col-span-5 flex flex-col justify-between py-2">
            <div className="space-y-5">
              <p className="text-xs sm:text-sm font-medium text-[#92400E]">
                مخبوزات يومية · تحضير يدوي · تسعير فوري شفاف
              </p>

              <h1
                className="font-display text-4xl sm:text-5xl font-bold text-[#1C1917] leading-[1.2] text-balance"
              >
                مخبوزات ذهبية مخبوزة يومياً، مخصصة تماماً حسب ذوقك.
              </h1>

              <p className="text-base text-[#57534E] leading-relaxed max-w-xl">
                في <span className="font-semibold text-[#1C1917]" dir="ltr">Golden Bakery</span> نُعدّ
                أشهى المعجنات والحلويات الطازجة باستخدام الزبدة الطبيعية والمكونات المختارة.
                استعرض الأصناف، واختر الكمية والصوصات المفضلة لديك لتحصل على عرض السعر النهائي
                مباشرة.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onStartQuote}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm sm:text-base font-medium text-white bg-[#92400E] hover:bg-[#78350F] rounded-lg transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#92400E]"
              >
                <span>خصص طلبك الآن (Get A Quote)</span>
                <ArrowDownLeft className="w-4 h-4" />
              </button>

              <a
                href="#products"
                className="inline-flex items-center justify-center px-5 py-3 text-sm sm:text-base font-medium text-[#1C1917] border border-[#D6D0C4] hover:bg-[#F3F1EC] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                تصفح المنتجات
              </a>
            </div>
          </div>

          {/* 16:9 Editorial Visual Column */}
          <div className="lg:col-span-7">
            <div className="relative h-64 sm:h-80 lg:h-full min-h-[320px] rounded-2xl overflow-hidden bg-[#F3F1EC] border border-[#E7E3DA] cozy-card">
              <ResilientImage
                src="/src/assets/images/hero_golden_bakery_1795469925308.jpg"
                alt="تشكيلة مخبوزات Golden Bakery الطازجة من لفائف القرفة والكرواسون والتارت"
                fallbackTitle="Golden Bakery"
                fallbackSubtitle="مخبوزات وحلويات طازجة تُحضّر يومياً"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-Width 3-Column Commitment Strip Below Hero Split */}
        <div className="mt-10 pt-8 border-t border-[#E7E3DA] grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <p className="text-sm font-semibold text-[#1C1917]">خَبز يومي طازج</p>
            <p className="mt-1 text-sm text-[#57534E]">
              تخرج جميع الأصناف من الأفران الحجرية كل صباح لضمان القوام الهش والنكهة الغنية.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#1C1917]">تخصيص كامل للصوصات</p>
            <p className="mt-1 text-sm text-[#57534E]">
              أضف صوص الشوكولاتة أو الكراميل أو الجبن الكريمي والمكسرات حسب رغبتك لكل طلب.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#1C1917]">حساب فوري ودقيق للتكلفة</p>
            <p className="mt-1 text-sm text-[#57534E]">
              يتم تحديث السعر الإجمالي تلقائياً مع تفصيل سعر المنتج والكمية والإضافات المختارة.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
