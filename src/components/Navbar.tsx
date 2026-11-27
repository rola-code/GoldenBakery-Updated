import { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  onQuoteClick: () => void;
}

export function Navbar({ onQuoteClick }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleMobileNav = (targetId: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E7E3DA]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark (single line, no pills or subtext) */}
        <a
          href="#top"
          className="font-display text-2xl font-bold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#92400E]"
          dir="ltr"
        >
          Golden Bakery
        </a>

        {/* Zone 2: 4 Concise Single-Line Navigation Links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
        >
          <a
            href="#products"
            className="hover:text-[#1C1917] hover:underline underline-offset-8 decoration-[#92400E] transition-colors whitespace-nowrap shrink-0"
          >
            المخبوزات
          </a>
          <a
            href="#quote"
            className="hover:text-[#1C1917] hover:underline underline-offset-8 decoration-[#92400E] transition-colors whitespace-nowrap shrink-0"
          >
            تخصيص الطلب
          </a>
          <a
            href="#pricing-guide"
            className="hover:text-[#1C1917] hover:underline underline-offset-8 decoration-[#92400E] transition-colors whitespace-nowrap shrink-0"
          >
            آلية التسعير
          </a>
          <a
            href="#about"
            className="hover:text-[#1C1917] hover:underline underline-offset-8 decoration-[#92400E] transition-colors whitespace-nowrap shrink-0"
          >
            عن المخبز
          </a>
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onQuoteClick}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-white bg-[#92400E] hover:bg-[#78350F] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#92400E]"
          >
            احصل على عرض سعر
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#E7E3DA] text-[#1C1917] hover:bg-[#F3F1EC] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E7E3DA] bg-[#FAF9F6] px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleMobileNav('products')}
            className="block w-full text-right px-3 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-[#F3F1EC] rounded-lg"
          >
            المخبوزات
          </button>
          <button
            type="button"
            onClick={() => handleMobileNav('quote')}
            className="block w-full text-right px-3 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-[#F3F1EC] rounded-lg"
          >
            تخصيص الطلب
          </button>
          <button
            type="button"
            onClick={() => handleMobileNav('pricing-guide')}
            className="block w-full text-right px-3 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-[#F3F1EC] rounded-lg"
          >
            آلية التسعير
          </button>
          <button
            type="button"
            onClick={() => handleMobileNav('about')}
            className="block w-full text-right px-3 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-[#F3F1EC] rounded-lg"
          >
            عن المخبز
          </button>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onQuoteClick();
              }}
              className="w-full py-3 px-4 text-sm font-medium text-white bg-[#92400E] hover:bg-[#78350F] rounded-lg transition-colors"
            >
              احصل على عرض سعر
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
