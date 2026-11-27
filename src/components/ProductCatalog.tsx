import { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  BAKERY_PRODUCTS,
  PRODUCT_CATEGORIES,
  BakeryProduct,
  ProductCategory,
  formatSAR,
} from '../data/bakeryData';
import { ResilientImage } from './ResilientImage';

interface ProductCatalogProps {
  selectedProductId: string;
  onSelectProduct: (product: BakeryProduct) => void;
}

export function ProductCatalog({
  selectedProductId,
  onSelectProduct,
}: ProductCatalogProps) {
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('الكل');

  const filteredProducts =
    activeCategory === 'الكل'
      ? BAKERY_PRODUCTS
      : BAKERY_PRODUCTS.filter((item) => item.category === activeCategory);

  return (
    <section id="products" className="py-14 lg:py-20 border-b border-[#E7E3DA] bg-[#FAF9F6]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Section Header + Category Tabs */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="space-y-2 max-w-xl">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1C1917] text-balance">
              تشكيلة المخبوزات والحلويات
            </h2>
            <p className="text-sm sm:text-base text-[#57534E]">
              اختر أي منتج للانتقال مباشرة إلى حاسبة عرض السعر وتخصيص الكمية والإضافات.
            </p>
          </div>

          {/* Interactive Filter Controls */}
          <div
            role="tablist"
            aria-label="تصنيف المنتجات"
            className="inline-flex items-center gap-1 p-1 bg-[#F3F1EC] border border-[#E7E3DA] rounded-lg self-start md:self-auto overflow-x-auto max-w-full"
          >
            {PRODUCT_CATEGORIES.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(category)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#1C1917] shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3-Column Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredProducts.map((product) => {
            const isSelected = selectedProductId === product.id;

            return (
              <article
                key={product.id}
                className={`group flex flex-col justify-between bg-white rounded-2xl border cozy-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                  isSelected ? 'border-[#92400E]' : 'border-[#E7E3DA]'
                }`}
              >
                <div>
                  {/* 4:3 Studio Product Photography Container */}
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-t-2xl bg-[#F3F1EC] border-b border-[#E7E3DA]">
                    <ResilientImage
                      src={product.image}
                      alt={`${product.name} - ${product.arabicTitle}`}
                      fallbackTitle={product.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>

                  {/* Card Body: Clean Unboxed Metadata + Title + Description */}
                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs text-[#78716C]">
                      <span>{product.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{product.prepNote}</span>
                    </div>

                    <h3 className="text-lg font-bold text-[#1C1917] leading-snug">
                      {product.name} — {product.arabicTitle}
                    </h3>

                    <p className="text-sm text-[#57534E] leading-relaxed">
                      {product.description}
                    </p>
                  </div>
                </div>

                {/* Card Footer: Tabular Price + Customize Action */}
                <div className="px-5 pb-5 pt-3 border-t border-[#F3F1EC] flex items-center justify-between gap-4">
                  <div>
                    <span className="block text-xs text-[#78716C]">سعر الحبة</span>
                    <span className="text-base font-bold text-[#1C1917] tabular-nums">
                      {formatSAR(product.price)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-[#92400E] text-white hover:bg-[#78350F]'
                        : 'bg-[#F3F1EC] text-[#1C1917] hover:bg-[#E7E3DA]'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isSelected ? 'محدد للتخصيص' : 'تخصيص الطلب'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
