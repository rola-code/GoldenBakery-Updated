export type ProductCategory = 'الكل' | 'المعجنات' | 'الحلويات' | 'الكيك';

export interface BakeryProduct {
  id: string;
  name: string;
  arabicTitle: string;
  category: Exclude<ProductCategory, 'الكل'>;
  price: number;
  description: string;
  ingredients: string;
  allergens: string;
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
    ingredients: 'دقيق القمح الفاخر، زبدة طبيعية، حليب طازج، بيض، قرفة سيلانية، سكر بني، فانيليا.',
    allergens: 'يحتوي على القمح (الغلوتين)، الحليب، والبيض.',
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
    ingredients: 'دقيق فرنسي، زبدة حيوانية عالية الدسم، حليب، خميرة طبيعية، ملح بحري.',
    allergens: 'يحتوي على القمح (الغلوتين) ومشتقات الحليب.',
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
    ingredients: 'عجينة الشو، كريمة فانيليا طبيعية، شوكولاتة بلجيكية داكنة، كريمة خفق، بيض، زبدة.',
    allergens: 'يحتوي على القمح (الغلوتين)، الحليب، البيض، وقد يحتوي على آثار الصويا.',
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
    ingredients: 'عجينة سابليه بالزبدة، كريمة الفستق الحلبي المحمص، لوز مطحون، كريمة، فانيليا.',
    allergens: 'يحتوي على المكسرات (فستق ولوز)، القمح (الغلوتين)، الحليب، والبيض.',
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
    ingredients: 'عجينة بريوش غنية بالزبدة والبيض، عسل زهور طبيعي، حليب، سمسم محمص.',
    allergens: 'يحتوي على القمح (الغلوتين)، الحليب، البيض، والسمسم.',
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
    ingredients: 'كيك إسفنجي بالفانيليا الطبيعية، جبنة ماسكربوني، كريمة طازجة، توت بري وأزرق طازج.',
    allergens: 'يحتوي على القمح (الغلوتين)، الحليب، والبيض.',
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

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendation?: AiQuoteRecommendation | null;
  createdAt: string;
}

export interface AiChatResponsePayload {
  reply: string;
  recommendation: AiQuoteRecommendation | null;
}

export interface SavedQuote {
  id: string;
  referenceCode: string;
  productId: string;
  productName: string;
  productArabicTitle: string;
  unitPrice: number;
  quantity: number;
  addonIds: string[];
  addons: QuoteAddonLine[];
  baseSubtotal: number;
  addonsSubtotal: number;
  total: number;
  customerNotes: string;
  createdAt: string;
  updatedAt: string;
}

export function buildSavedQuote(
  input: QuoteInput & {
    customerNotes?: string;
    id?: string;
    referenceCode?: string;
    createdAt?: string;
  },
): SavedQuote | null {
  const validation = validateQuoteInput(input);
  if (!validation.valid) {
    return null;
  }

  const breakdown = calculateQuoteBreakdown(input);
  if (!breakdown.product || !breakdown.isValidSelection) {
    return null;
  }

  const nowIso = new Date().toISOString();
  const id =
    typeof input.id === 'string' && input.id.trim().length > 0
      ? input.id.trim()
      : `q_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
  const referenceCode =
    typeof input.referenceCode === 'string' && input.referenceCode.trim().length > 0
      ? input.referenceCode.trim()
      : `GB-${Math.floor(1000 + Math.random() * 9000)}`;
  const customerNotes =
    typeof input.customerNotes === 'string'
      ? input.customerNotes.trim().slice(0, 300)
      : '';

  return {
    id,
    referenceCode,
    productId: breakdown.product.id,
    productName: breakdown.product.name,
    productArabicTitle: breakdown.product.arabicTitle,
    unitPrice: breakdown.product.price,
    quantity: breakdown.quantity,
    addonIds: breakdown.addons.map((a) => a.id),
    addons: breakdown.addons,
    baseSubtotal: breakdown.baseSubtotal,
    addonsSubtotal: breakdown.addonsSubtotal,
    total: breakdown.total,
    customerNotes,
    createdAt: input.createdAt ?? nowIso,
    updatedAt: nowIso,
  };
}

export function sanitizeSavedQuotesList(raw: unknown): SavedQuote[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const result: SavedQuote[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const rebuilt = buildSavedQuote({
      id: typeof obj.id === 'string' ? obj.id : undefined,
      referenceCode: typeof obj.referenceCode === 'string' ? obj.referenceCode : undefined,
      productId: typeof obj.productId === 'string' ? obj.productId : '',
      quantityRaw:
        typeof obj.quantity === 'number' || typeof obj.quantity === 'string'
          ? String(obj.quantity)
          : '',
      selectedAddonIds: Array.isArray(obj.addonIds)
        ? obj.addonIds.filter((id): id is string => typeof id === 'string')
        : [],
      customerNotes: typeof obj.customerNotes === 'string' ? obj.customerNotes : '',
      createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : undefined,
    });
    if (rebuilt) {
      result.push(rebuilt);
    }
  }
  return result;
}

export type OrderStatus = 'new' | 'preparing' | 'completed' | 'cancelled';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'جديد',
  preparing: 'قيد التجهيز',
  completed: 'مكتمل',
  cancelled: 'ملغي',
};

export interface CustomerDetails {
  fullName: string;
  phone: string;
  deliveryAddress: string;
}

export interface CustomerValidationResult {
  valid: boolean;
  field: 'fullName' | 'phone' | 'deliveryAddress' | null;
  errorMessage: string | null;
}

export function normalizePhoneDigits(rawPhone: string): string {
  const digits = rawPhone.replace(/[^\d]/g, '');
  if (digits.startsWith('00966') && digits.length >= 14) {
    return `0${digits.slice(5)}`;
  }
  if (digits.startsWith('966') && digits.length >= 12) {
    return `0${digits.slice(3)}`;
  }
  return digits;
}

export function validateCustomerDetails(
  input: CustomerDetails,
): CustomerValidationResult {
  const name = input.fullName.trim();
  if (name.length < 2 || name.length > 100) {
    return {
      valid: false,
      field: 'fullName',
      errorMessage: 'يرجى إدخال اسم العميل الكامل (حرفان على الأقل).',
    };
  }

  const normalizedPhone = normalizePhoneDigits(input.phone.trim());
  if (normalizedPhone.length < 9 || normalizedPhone.length > 15) {
    return {
      valid: false,
      field: 'phone',
      errorMessage: 'يرجى إدخال رقم هاتف صحيح للتواصل عند التوصيل (مثال: 05xxxxxxxx).',
    };
  }

  const address = input.deliveryAddress.trim();
  if (address.length < 6 || address.length > 300) {
    return {
      valid: false,
      field: 'deliveryAddress',
      errorMessage: 'يرجى إدخال عنوان التوصيل بوضوح (المدينة والحي والشارع).',
    };
  }

  return {
    valid: true,
    field: null,
    errorMessage: null,
  };
}

export interface OrderRecord {
  id: string;
  referenceCode: string;
  status: OrderStatus;
  paymentMethod: 'cod';
  paymentLabel: string;
  productId: string;
  productName: string;
  productArabicTitle: string;
  unitPrice: number;
  quantity: number;
  addonIds: string[];
  addons: QuoteAddonLine[];
  baseSubtotal: number;
  addonsSubtotal: number;
  total: number;
  customerNotes: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  createdAt: string;
  updatedAt: string;
}

const VALID_ORDER_STATUSES = new Set<OrderStatus>([
  'new',
  'preparing',
  'completed',
  'cancelled',
]);

export function buildOrderRecord(
  input: QuoteInput &
    CustomerDetails & {
      customerNotes?: string;
      id?: string;
      referenceCode?: string;
      status?: OrderStatus;
      createdAt?: string;
      updatedAt?: string;
    },
): OrderRecord | null {
  const quoteValidation = validateQuoteInput(input);
  if (!quoteValidation.valid) {
    return null;
  }

  const customerValidation = validateCustomerDetails(input);
  if (!customerValidation.valid) {
    return null;
  }

  const breakdown = calculateQuoteBreakdown(input);
  if (!breakdown.product || !breakdown.isValidSelection) {
    return null;
  }

  const nowIso = new Date().toISOString();
  const id =
    typeof input.id === 'string' && input.id.trim().length > 0
      ? input.id.trim()
      : `ord_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
  const referenceCode =
    typeof input.referenceCode === 'string' && input.referenceCode.trim().length > 0
      ? input.referenceCode.trim().toUpperCase()
      : `GB-${Math.floor(100000 + Math.random() * 900000)}`;
  const status: OrderStatus =
    input.status && VALID_ORDER_STATUSES.has(input.status) ? input.status : 'new';

  return {
    id,
    referenceCode,
    status,
    paymentMethod: 'cod',
    paymentLabel: 'الدفع عند الاستلام (Cash on Delivery)',
    productId: breakdown.product.id,
    productName: breakdown.product.name,
    productArabicTitle: breakdown.product.arabicTitle,
    unitPrice: breakdown.product.price,
    quantity: breakdown.quantity,
    addonIds: breakdown.addons.map((a) => a.id),
    addons: breakdown.addons,
    baseSubtotal: breakdown.baseSubtotal,
    addonsSubtotal: breakdown.addonsSubtotal,
    total: breakdown.total,
    customerNotes:
      typeof input.customerNotes === 'string'
        ? input.customerNotes.trim().slice(0, 300)
        : '',
    customerName: input.fullName.trim().slice(0, 100),
    customerPhone: normalizePhoneDigits(input.phone.trim()),
    deliveryAddress: input.deliveryAddress.trim().slice(0, 300),
    createdAt: input.createdAt ?? nowIso,
    updatedAt: input.updatedAt ?? nowIso,
  };
}

export function sanitizeOrdersList(raw: unknown): OrderRecord[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const result: OrderRecord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const rebuilt = buildOrderRecord({
      id: typeof obj.id === 'string' ? obj.id : undefined,
      referenceCode:
        typeof obj.referenceCode === 'string' ? obj.referenceCode : undefined,
      status:
        typeof obj.status === 'string' &&
        VALID_ORDER_STATUSES.has(obj.status as OrderStatus)
          ? (obj.status as OrderStatus)
          : 'new',
      productId: typeof obj.productId === 'string' ? obj.productId : '',
      quantityRaw:
        typeof obj.quantity === 'number' || typeof obj.quantity === 'string'
          ? String(obj.quantity)
          : '',
      selectedAddonIds: Array.isArray(obj.addonIds)
        ? obj.addonIds.filter((id): id is string => typeof id === 'string')
        : [],
      customerNotes:
        typeof obj.customerNotes === 'string' ? obj.customerNotes : '',
      fullName: typeof obj.customerName === 'string' ? obj.customerName : '',
      phone: typeof obj.customerPhone === 'string' ? obj.customerPhone : '',
      deliveryAddress:
        typeof obj.deliveryAddress === 'string' ? obj.deliveryAddress : '',
      createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : undefined,
      updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : undefined,
    });
    if (rebuilt) {
      result.push(rebuilt);
    }
  }
  return result;
}
