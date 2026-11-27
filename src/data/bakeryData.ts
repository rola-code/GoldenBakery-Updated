export type ProductCategory = 'الكل' | 'المعجنات' | 'الحلويات' | 'الكيك';

export interface BakeryProduct {
  id: string;
  name: string;
  arabicTitle: string;
  category: Exclude<ProductCategory, 'الكل'>;
  price: number;
  description: string;
  image: string;
  prepNote: string;
}

export interface BakeryAddon {
  id: string;
  name: string;
  pricePerUnit: number;
  description: string;
}

export interface QuoteInput {
  productId: string;
  quantityRaw: string;
  selectedAddonIds: string[];
}

export interface QuoteAddonLine {
  id: string;
  name: string;
  pricePerUnit: number;
  quantity: number;
  subtotal: number;
}

export interface QuoteBreakdown {
  isValidSelection: boolean;
  product: BakeryProduct | null;
  quantity: number;
  baseSubtotal: number;
  addons: QuoteAddonLine[];
  addonsSubtotal: number;
  total: number;
}

export interface ValidationResult {
  valid: boolean;
  errorMessage: string | null;
  field: 'product' | 'quantity' | null;
}

export const BAKERY_PRODUCTS: BakeryProduct[] = [
  {
    id: 'cinnamon-roll',
    name: 'Cinnamon Roll',
    arabicTitle: 'لفائف القرفة الذهبية',
    category: 'المعجنات',
    price: 6,
    description: 'عجينة هشة مخبوزة بالزبدة الطبيعية والقرفة السيلانية مع لمسة سكر ناعمة.',
    image: '/src/assets/images/product_cinnamon_roll_1795469925435.jpg',
    prepNote: 'طازج من الفرن',
  },
  {
    id: 'butter-croissant',
    name: 'Butter Croissant',
    arabicTitle: 'كرواسون الزبدة الفرنسية',
    category: 'المعجنات',
    price: 8,
    description: 'طبقات ذهبية مقرمشة من الخارج وطرية من الداخل محضّرة بالزبدة الفاخرة.',
    image: '/src/assets/images/product_butter_croissant_1795469925839.jpg',
    prepNote: 'تخمير 24 ساعة',
  },
  {
    id: 'chocolate-eclair',
    name: 'Chocolate Éclair',
    arabicTitle: 'إكلير الشوكولاتة الداكنة',
    category: 'الحلويات',
    price: 10,
    description: 'عجينة الشو المحشوة بكريمة الباتيسيير الغنية ومغطاة بجاناش الشوكولاتة.',
    image: '/src/assets/images/product_chocolate_eclair_1795469925635.jpg',
    prepNote: 'شوكولاتة بلجيكية',
  },
  {
    id: 'pistachio-tart',
    name: 'Pistachio Tart',
    arabicTitle: 'تارت الفستق الحلبي',
    category: 'الحلويات',
    price: 14,
    description: 'قاعدة بسكويت مقرمشة محشوة بكريمة الفستق الفاخرة ومزينة بالفستق المحمص.',
    image: '/src/assets/images/product_pistachio_tart_1795469926288.jpg',
    prepNote: 'تحضير يدوي',
  },
  {
    id: 'honeycomb-brioche',
    name: 'Honeycomb Brioche',
    arabicTitle: 'خلية البريوش بالعسل',
    category: 'المعجنات',
    price: 12,
    description: 'كرات بريوش قطنية مدهونة بالعسل الطبيعي والسمسم المحمص.',
    image: '/src/assets/images/product_honeycomb_brioche_1795469927073.jpg',
    prepNote: 'عسل طبيعي',
  },
  {
    id: 'vanilla-berry-cake',
    name: 'Vanilla Berry Cake',
    arabicTitle: 'شريحة كيك الفانيليا والتوت',
    category: 'الكيك',
    price: 15,
    description: 'طبقات كيك إسفنجي بالفانيليا وكريمة الماسكربوني مع التوت البري الطازج.',
    image: '/src/assets/images/product_berry_cake_slice_1795469925772.jpg',
    prepNote: 'فواكه موسمية',
  },
];

export const BAKERY_ADDONS: BakeryAddon[] = [
  {
    id: 'chocolate-sauce',
    name: 'صوص الشوكولاتة',
    pricePerUnit: 2,
    description: 'صوص شوكولاتة بلجيكية دافئ يضاف لكل حبة',
  },
  {
    id: 'caramel-sauce',
    name: 'صوص الكراميل',
    pricePerUnit: 2,
    description: 'كراميل مملح محضّر منزلياً يضاف لكل حبة',
  },
  {
    id: 'cream-cheese',
    name: 'صوص الجبن الكريمي',
    pricePerUnit: 3,
    description: 'كريمة جبن ناعمة بنكهة الفانيليا',
  },
  {
    id: 'roasted-nuts',
    name: 'تزيين المكسرات المحمصة',
    pricePerUnit: 3,
    description: 'جوز البيكان واللوز المحمص والمكسر',
  },
  {
    id: 'cinnamon-crumble',
    name: 'رقائق القرفة المقرمشة',
    pricePerUnit: 1,
    description: 'طبقة ستروسل مقرمشة بالسكر البني والقرفة',
  },
];

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'الكل',
  'المعجنات',
  'الحلويات',
  'الكيك',
];

export function formatSAR(amount: number): string {
  const rounded = Number.isInteger(amount) ? amount : Number(amount.toFixed(2));
  if (rounded === 0) return '0 ريال';
  if (rounded === 1) return '1 ريال';
  if (rounded === 2) return '2 ريال';
  if (rounded >= 3 && rounded <= 10) return `${rounded} ريالات`;
  return `${rounded} ريالاً`;
}

export function validateQuoteInput(input: QuoteInput): ValidationResult {
  if (!input.productId || !BAKERY_PRODUCTS.some((p) => p.id === input.productId)) {
    return {
      valid: false,
      field: 'product',
      errorMessage: 'يرجى اختيار المنتج أولاً من القائمة قبل اعتماد عرض السعر.',
    };
  }

  const trimmed = input.quantityRaw.trim();
  if (trimmed === '') {
    return {
      valid: false,
      field: 'quantity',
      errorMessage: 'يرجى إدخال الكمية المطلوبة (عدد صحيح لا يقل عن 1).',
    };
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 1) {
    return {
      valid: false,
      field: 'quantity',
      errorMessage: 'الكمية غير صحيحة. يرجى إدخال عدد صحيح يبدأ من 1 فأكثر.',
    };
  }

  if (parsed > 500) {
    return {
      valid: false,
      field: 'quantity',
      errorMessage: 'الحد الأقصى للطلب الفوري عبر الحاسبة هو 500 حبة.',
    };
  }

  return {
    valid: true,
    field: null,
    errorMessage: null,
  };
}

export function calculateQuoteBreakdown(input: QuoteInput): QuoteBreakdown {
  const product = BAKERY_PRODUCTS.find((p) => p.id === input.productId) ?? null;
  const parsedQuantity = Number(input.quantityRaw.trim());
  const isValidQuantity =
    input.quantityRaw.trim() !== '' &&
    Number.isFinite(parsedQuantity) &&
    Number.isInteger(parsedQuantity) &&
    parsedQuantity >= 1 &&
    parsedQuantity <= 500;

  const effectiveQuantity = isValidQuantity ? parsedQuantity : 0;

  const addons: QuoteAddonLine[] = BAKERY_ADDONS.filter((addon) =>
    input.selectedAddonIds.includes(addon.id),
  ).map((addon) => ({
    id: addon.id,
    name: addon.name,
    pricePerUnit: addon.pricePerUnit,
    quantity: effectiveQuantity,
    subtotal: addon.pricePerUnit * effectiveQuantity,
  }));

  const baseSubtotal = product ? product.price * effectiveQuantity : 0;
  const addonsSubtotal = addons.reduce((sum, item) => sum + item.subtotal, 0);
  const total = baseSubtotal + addonsSubtotal;

  return {
    isValidSelection: Boolean(product) && isValidQuantity,
    product,
    quantity: effectiveQuantity,
    baseSubtotal,
    addons,
    addonsSubtotal,
    total,
  };
}

export interface AiQuoteRecommendation {
  productId: string;
  quantity: number;
  addonIds: string[];
  reason: string;
}

export function sanitizeAiRecommendation(raw: unknown): AiQuoteRecommendation | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const candidate = raw as Record<string, unknown>;
  const productId = typeof candidate.productId === 'string' ? candidate.productId.trim() : '';
  const validProduct = BAKERY_PRODUCTS.find((p) => p.id === productId);
  if (!validProduct) {
    return null;
  }

  const rawQuantity = Number(candidate.quantity);
  const quantity = Number.isFinite(rawQuantity)
    ? Math.min(500, Math.max(1, Math.round(rawQuantity)))
    : 1;

  const validAddonSet = new Set(BAKERY_ADDONS.map((a) => a.id));
  const addonIds = Array.isArray(candidate.addonIds)
    ? Array.from(
        new Set(
          candidate.addonIds.filter(
            (id): id is string => typeof id === 'string' && validAddonSet.has(id),
          ),
        ),
      )
    : [];

  const reason =
    typeof candidate.reason === 'string' && candidate.reason.trim().length > 0
      ? candidate.reason.trim()
      : `تم اختيار ${validProduct.arabicTitle} بناءً على تفضيلاتك.`;

  return {
    productId: validProduct.id,
    quantity,
    addonIds,
    reason,
  };
}
