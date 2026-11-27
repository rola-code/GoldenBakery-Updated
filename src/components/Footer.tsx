export function Footer() {
  return (
    <footer className="bg-[#FAF9F6] pt-10 pb-24 lg:pb-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#57534E]">
        <div className="flex items-center gap-3">
          <span className="font-display text-lg font-bold text-[#1C1917]" dir="ltr">
            Golden Bakery
          </span>
          <span aria-hidden="true">·</span>
          <span>مخبوزات وحلويات طازجة يومياً</span>
        </div>

        <nav aria-label="روابط التذييل" className="flex items-center gap-6">
          <a href="#products" className="hover:text-[#1C1917] transition-colors">
            المخبوزات
          </a>
          <a href="#quote" className="hover:text-[#1C1917] transition-colors">
            تخصيص الطلب
          </a>
          <a href="#pricing-guide" className="hover:text-[#1C1917] transition-colors">
            آلية التسعير
          </a>
        </nav>

        <p className="text-xs text-[#78716C]">
          © {new Date().getFullYear()} Golden Bakery. جميع الحقوق محفوظة.
        </p>
      </div>
    </footer>
  );
}
