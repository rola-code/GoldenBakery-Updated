import { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ProductCatalog } from './components/ProductCatalog';
import { QuoteCalculator } from './components/QuoteCalculator';
import { CraftsmanshipSection } from './components/CraftsmanshipSection';
import { Footer } from './components/Footer';
import { BakeryChatWidget } from './components/BakeryChatWidget';
import { CheckoutModal } from './components/CheckoutModal';
import {
  AiQuoteRecommendation,
  BakeryProduct,
  OrderRecord,
  calculateQuoteBreakdown,
  sanitizeOrdersList,
} from './data/bakeryData';

const ORDERS_STORAGE_KEY = 'golden_bakery_orders_v1';

export default function App() {
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [quantityRaw, setQuantityRaw] = useState<string>('1');
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutNotes, setCheckoutNotes] = useState('');

  const [recentOrders, setRecentOrders] = useState<OrderRecord[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
      if (!raw) return [];
      return sanitizeOrdersList(JSON.parse(raw));
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(
        ORDERS_STORAGE_KEY,
        JSON.stringify(recentOrders),
      );
    } catch {
      // ignore storage quota errors
    }
  }, [recentOrders]);

  const scrollToQuote = () => {
    const quoteEl = document.getElementById('quote');
    if (quoteEl) {
      quoteEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectProductFromCatalog = (product: BakeryProduct) => {
    setSelectedProductId(product.id);
    scrollToQuote();
  };

  const handleToggleAddon = (addonId: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(addonId)
        ? prev.filter((id) => id !== addonId)
        : [...prev, addonId],
    );
  };

  const handleReset = () => {
    setSelectedProductId('');
    setQuantityRaw('1');
    setSelectedAddonIds([]);
  };

  const handleApplyRecommendation = (
    productId: string,
    quantity: number,
    addonIds: string[],
  ) => {
    setSelectedProductId(productId);
    setQuantityRaw(String(quantity));
    setSelectedAddonIds(addonIds);
  };

  const handleApplyChatRecommendation = (rec: AiQuoteRecommendation) => {
    handleApplyRecommendation(rec.productId, rec.quantity, rec.addonIds);
    scrollToQuote();
  };

  const handleCheckoutFromChat = (rec: AiQuoteRecommendation) => {
    handleApplyRecommendation(rec.productId, rec.quantity, rec.addonIds);
    setCheckoutNotes('');
    setCheckoutOpen(true);
  };

  const handleOrderCreatedOrUpdated = (order: OrderRecord) => {
    setRecentOrders((prev) => {
      const exists = prev.some((o) => o.referenceCode === order.referenceCode);
      if (exists) {
        return prev.map((o) =>
          o.referenceCode === order.referenceCode ? order : o,
        );
      }
      return [order, ...prev].slice(0, 20);
    });
  };

  const currentBreakdown = calculateQuoteBreakdown({
    productId: selectedProductId,
    quantityRaw,
    selectedAddonIds,
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1C1917]">
      <Navbar onQuoteClick={scrollToQuote} />
      <main className="flex-1">
        <HeroSection onStartQuote={scrollToQuote} />
        <ProductCatalog
          selectedProductId={selectedProductId}
          onSelectProduct={handleSelectProductFromCatalog}
        />
        <QuoteCalculator
          productId={selectedProductId}
          quantityRaw={quantityRaw}
          selectedAddonIds={selectedAddonIds}
          recentOrders={recentOrders}
          onProductChange={setSelectedProductId}
          onQuantityChange={setQuantityRaw}
          onToggleAddon={handleToggleAddon}
          onApplyRecommendation={handleApplyRecommendation}
          onOpenCheckout={(notes) => {
            setCheckoutNotes(notes);
            setCheckoutOpen(true);
          }}
          onOrderUpdated={handleOrderCreatedOrUpdated}
          onReset={handleReset}
        />
        <CraftsmanshipSection />
      </main>
      <Footer />

      <BakeryChatWidget
        hasMobileStickyBar={Boolean(currentBreakdown.product)}
        onApplyRecommendation={handleApplyChatRecommendation}
        onCheckoutRecommendation={handleCheckoutFromChat}
      />

      <CheckoutModal
        isOpen={checkoutOpen}
        breakdown={currentBreakdown}
        initialNotes={checkoutNotes}
        onClose={() => setCheckoutOpen(false)}
        onOrderCreated={handleOrderCreatedOrUpdated}
      />
    </div>
  );
}
