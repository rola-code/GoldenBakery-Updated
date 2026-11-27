import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type, type Content } from '@google/genai';
import {
  BAKERY_ADDONS,
  BAKERY_PRODUCTS,
  ORDER_STATUS_LABELS,
  PRODUCT_CATEGORIES,
  type OrderRecord,
  type OrderStatus,
  type SavedQuote,
  buildOrderRecord,
  buildSavedQuote,
  normalizePhoneDigits,
  sanitizeAiRecommendation,
  sanitizeOrdersList,
  validateCustomerDetails,
  validateQuoteInput,
} from './src/data/bakeryData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';
const DEFAULT_ORDERS_FILE = path.resolve(__dirname, 'data', 'orders.json');

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildCatalogDetailsText(): string {
  const productsText = BAKERY_PRODUCTS.map(
    (p) =>
      `- id: "${p.id}" | name: "${p.name}" (${p.arabicTitle}) | category: ${p.category} | price: ${p.price} SAR | description: ${p.description} | ingredients: ${p.ingredients} | allergens: ${p.allergens}`,
  ).join('\n');

  const addonsText = BAKERY_ADDONS.map(
    (a) =>
      `- id: "${a.id}" | name: "${a.name}" | pricePerUnit: ${a.pricePerUnit} SAR | description: ${a.description}`,
  ).join('\n');

  return `قائمة المنتجات المتاحة:
${productsText}

قائمة الإضافات المتاحة (تُحسب لكل حبة):
${addonsText}`;
}

function buildCatalogInstruction(): string {
  return `أنت مستشار طلبات ذكي في مخبز Golden Bakery.
مهمتك هي مساعدة العميل في اختيار أنسب منتج واحد وكمية وإضافات من القائمة المتوفرة فقط أدناه، بالاعتماد على وصف العميل لطلبه أو مناسبته.

${buildCatalogDetailsText()}

القواعد الصارمة:
1. اختر productId واحداً فقط من المعرّفات المذكورة أعلاه.
2. حدد quantity كعدد صحيح بين 1 و 500 يتناسب مع طلب العميل (أو 1-6 إذا لم يذكر عدداً محدداً).
3. اختر صفر أو أكثر من addonIds من القائمة أعلاه فقط. إذا طلب العميل بدون إضافات أو لم تناسب الإضافات، أرجع مصفوفة فارغة [].
4. اكتب reason باللغة العربية الفصحى السلسة في جملة أو جملتين قصيرتين توضّح سبب ملاءمة هذا الترشيح لطلب العميل دون ذكر أرقام أسعار نهائية.`;
}

function buildChatSystemInstruction(): string {
  return `أنت المساعد الودود لمخبز Golden Bakery ("جولدن بيكري")، وتساعد العملاء باللغة العربية بأسلوب دافئ وواضح ومختصر.
مهامك:
1. الإجابة عن أسئلة العملاء حول المنتجات، الأسعار بالريال السعودي، المكونات، مسببات الحساسية، والإضافات المتاحة، بالاعتماد حصراً على القائمة الرسمية أدناه دون اختراع منتجات غير موجودة.
2. توضيح أن الدفع المتاح حالياً هو الدفع عند الاستلام فقط (Cash on Delivery)، والحد الأقصى للطلب الفوري 500 حبة.
3. التذكر والاستفادة من الرسائل السابقة في المحادثة لفهم تفضيلات العميل ومناسبته وعدد ضيوفه.
4. عندما يكون ردك متضمناً ترشيحاً أو اختياراً جاهزاً للطلب (منتج وكمية وإضافات)، ضع hasRecommendation: true واملأ الحقول productId و quantity و addonIds و reason بدقة من القائمة فقط.
5. إذا كان سؤال العميل عاماً أو استفساراً عن المكونات أو الأسعار فقط دون ترشيح طلب محدد بعد، ضع hasRecommendation: false و addonIds: [].

${buildCatalogDetailsText()}`;
}

function extractErrorInfo(error: unknown): {
  status: number | undefined;
  message: string;
  code: string | number | undefined;
} {
  const errObj = error as {
    status?: number;
    code?: number | string;
    message?: string;
    error?: { code?: number; status?: string; message?: string };
  };
  const status =
    typeof errObj?.status === 'number'
      ? errObj.status
      : typeof errObj?.error?.code === 'number'
        ? errObj.error.code
        : undefined;
  const message =
    errObj?.message || errObj?.error?.message || String(error ?? '');
  const code = errObj?.code ?? errObj?.error?.status;
  return { status, message, code };
}

function isModelOverload503(error: unknown): boolean {
  const { status, message, code } = extractErrorInfo(error);
  const upperMsg = message.toUpperCase();
  const upperCode = typeof code === 'string' ? code.toUpperCase() : '';
  return (
    status === 503 ||
    upperCode === 'UNAVAILABLE' ||
    upperMsg.includes('503') ||
    upperMsg.includes('UNAVAILABLE') ||
    upperMsg.includes('OVERLOADED') ||
    upperMsg.includes('HIGH DEMAND')
  );
}

function isTransientError(error: unknown): boolean {
  const { status, message } = extractErrorInfo(error);
  if (isModelOverload503(error)) {
    return true;
  }
  if (status && [500, 502, 504].includes(status)) {
    return true;
  }
  const msg = message.toUpperCase();
  return (
    msg.includes('ETIMEDOUT') ||
    msg.includes('ECONNRESET') ||
    msg.includes('FETCH FAILED')
  );
}

async function runWithTransientRetry<T>(task: () => Promise<T>): Promise<T> {
  const delaysMs = [500];
  let lastError: unknown;

  for (let attempt = 0; attempt <= delaysMs.length; attempt++) {
    try {
      return await task();
    } catch (error) {
      lastError = error;
      if (attempt < delaysMs.length && isTransientError(error)) {
        await new Promise((resolve) => setTimeout(resolve, delaysMs[attempt]));
        continue;
      }
      throw error;
    }
  }

  throw lastError;
}

function readOrdersFromDisk(filePath: string): OrderRecord[] {
  try {
    if (!fs.existsSync(filePath)) {
      return [];
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    if (!raw.trim()) return [];
    return sanitizeOrdersList(JSON.parse(raw));
  } catch {
    return [];
  }
}

function writeOrdersToDisk(filePath: string, orders: OrderRecord[]): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(orders, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

export interface ChatTurnInput {
  role: 'user' | 'model';
  text: string;
}

function sanitizeChatHistory(rawHistory: unknown): ChatTurnInput[] {
  if (!Array.isArray(rawHistory)) {
    return [];
  }

  const normalized: ChatTurnInput[] = [];
  for (const item of rawHistory.slice(-14)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const rawRole = obj.role;
    const role: 'user' | 'model' | null =
      rawRole === 'user'
        ? 'user'
        : rawRole === 'model' || rawRole === 'assistant'
          ? 'model'
          : null;
    const text = typeof obj.text === 'string' ? obj.text.trim().slice(0, 800) : '';
    if (!role || !text) continue;

    // Gemini chat history must start with 'user' and alternate user/model cleanly
    if (normalized.length === 0 && role !== 'user') {
      continue;
    }
    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === role) {
      prev.text = `${prev.text}\n${text}`.slice(0, 1200);
      continue;
    }
    normalized.push({ role, text });
  }

  // Ensure history ends on 'model' so the upcoming user message alternates cleanly
  if (normalized.length > 0 && normalized[normalized.length - 1].role === 'user') {
    normalized.pop();
  }

  return normalized;
}

export interface CreateAppOptions {
  ordersFilePath?: string;
  generateRecommendation?: (preferenceText: string) => Promise<{ text?: string }>;
  generateChatReply?: (params: {
    message: string;
    history: ChatTurnInput[];
  }) => Promise<{ text?: string }>;
}

const VALID_STATUS_SET = new Set<OrderStatus>([
  'new',
  'preparing',
  'completed',
  'cancelled',
]);

function handleGeminiRouteError(
  res: express.Response,
  error: unknown,
  fallbackMessage: string,
) {
  const { status, message, code } = extractErrorInfo(error);
  console.error('[Gemini API Error]', {
    model: MODEL_NAME,
    hasKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
    status,
    code,
    message,
  });

  if (
    status === 400 ||
    status === 403 ||
    message.includes('API_KEY_INVALID') ||
    message.includes('PERMISSION_DENIED')
  ) {
    res.status(502).json({
      error:
        'تعذر التحقق من صلاحية مفتاح Gemini API على الخادم. يرجى مراجعة المفتاح في لوحة Settings > Secrets.',
      retryable: false,
      upstreamStatus: status ?? 403,
    });
    return;
  }

  if (status === 404 || message.includes('NOT_FOUND')) {
    res.status(502).json({
      error:
        'النموذج المطلوب (gemini-4-hydrogen) غير متاح حالياً عبر مفتاح API المستخدم.',
      retryable: false,
      upstreamStatus: status ?? 404,
    });
    return;
  }

  if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
    res.status(429).json({
      error:
        'تم الوصول إلى حد الاستخدام المجاني المؤقت (Free Tier). يرجى الانتظار قليلاً ثم إعادة المحاولة.',
      retryable: true,
      upstreamStatus: 429,
      upstreamDetail: message.slice(0, 300),
    });
    return;
  }

  if (isModelOverload503(error)) {
    res.status(503).json({
      error:
        'النموذج يشهد ضغطاً مرتفعاً حالياً (خطأ 503). يرجى إعادة المحاولة أو إعادة التحميل بعد لحظات.',
      retryable: true,
      upstreamStatus: status ?? 503,
      upstreamDetail: message.slice(0, 300),
    });
    return;
  }

  res.status(502).json({
    error: fallbackMessage,
    retryable: true,
    upstreamStatus: status ?? 502,
    upstreamDetail: message.slice(0, 300),
  });
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();
  app.use(express.json({ limit: '32kb' }));

  const ordersFilePath = options.ordersFilePath
    ? path.resolve(options.ordersFilePath)
    : DEFAULT_ORDERS_FILE;

  const quotesStore: SavedQuote[] = [];
  const ordersStore: OrderRecord[] = readOrdersFromDisk(ordersFilePath);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      model: MODEL_NAME,
      geminiConfigured: Boolean(getGeminiClient()),
      paymentMethods: ['cod'],
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/catalog', (_req, res) => {
    res.json({
      products: BAKERY_PRODUCTS,
      addons: BAKERY_ADDONS,
      categories: PRODUCT_CATEGORIES,
    });
  });

  // Saved Quotes CRUD
  app.get('/api/quotes', (_req, res) => {
    res.json({ quotes: quotesStore });
  });

  app.post('/api/quotes', (req, res) => {
    const productId =
      typeof req.body?.productId === 'string' ? req.body.productId : '';
    const quantityRaw =
      typeof req.body?.quantityRaw === 'string' ||
      typeof req.body?.quantityRaw === 'number'
        ? String(req.body.quantityRaw)
        : typeof req.body?.quantity === 'string' ||
            typeof req.body?.quantity === 'number'
          ? String(req.body.quantity)
          : '';
    const selectedAddonIds = Array.isArray(req.body?.selectedAddonIds)
      ? req.body.selectedAddonIds.filter(
          (id: unknown): id is string => typeof id === 'string',
        )
      : Array.isArray(req.body?.addonIds)
        ? req.body.addonIds.filter(
            (id: unknown): id is string => typeof id === 'string',
          )
        : [];
    const customerNotes =
      typeof req.body?.customerNotes === 'string' ? req.body.customerNotes : '';

    const validation = validateQuoteInput({
      productId,
      quantityRaw,
      selectedAddonIds,
    });

    if (!validation.valid) {
      res.status(400).json({
        error: validation.errorMessage,
        field: validation.field,
      });
      return;
    }

    const quote = buildSavedQuote({
      productId,
      quantityRaw,
      selectedAddonIds,
      customerNotes,
      id: typeof req.body?.id === 'string' ? req.body.id : undefined,
      referenceCode:
        typeof req.body?.referenceCode === 'string'
          ? req.body.referenceCode
          : undefined,
    });

    if (!quote) {
      res.status(400).json({ error: 'تعذر إنشاء عرض السعر من البيانات المدخلة.' });
      return;
    }

    const existingIdx = quotesStore.findIndex((q) => q.id === quote.id);
    if (existingIdx >= 0) {
      quotesStore[existingIdx] = quote;
    } else {
      quotesStore.unshift(quote);
    }

    res.status(201).json({ quote });
  });

  app.patch('/api/quotes/:id', (req, res) => {
    const { id } = req.params;
    const idx = quotesStore.findIndex((q) => q.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'عرض السعر المطلوب غير موجود.' });
      return;
    }

    const existing = quotesStore[idx];
    const productId =
      typeof req.body?.productId === 'string'
        ? req.body.productId
        : existing.productId;
    const quantityRaw =
      typeof req.body?.quantityRaw === 'string' ||
      typeof req.body?.quantityRaw === 'number'
        ? String(req.body.quantityRaw)
        : typeof req.body?.quantity === 'string' ||
            typeof req.body?.quantity === 'number'
          ? String(req.body.quantity)
          : String(existing.quantity);
    const selectedAddonIds = Array.isArray(req.body?.selectedAddonIds)
      ? req.body.selectedAddonIds.filter(
          (item: unknown): item is string => typeof item === 'string',
        )
      : existing.addonIds;
    const customerNotes =
      typeof req.body?.customerNotes === 'string'
        ? req.body.customerNotes
        : existing.customerNotes;

    const validation = validateQuoteInput({
      productId,
      quantityRaw,
      selectedAddonIds,
    });
    if (!validation.valid) {
      res.status(400).json({
        error: validation.errorMessage,
        field: validation.field,
      });
      return;
    }

    const updated = buildSavedQuote({
      id: existing.id,
      referenceCode: existing.referenceCode,
      createdAt: existing.createdAt,
      productId,
      quantityRaw,
      selectedAddonIds,
      customerNotes,
    });

    if (!updated) {
      res.status(400).json({ error: 'تعذر تحديث عرض السعر.' });
      return;
    }

    quotesStore[idx] = updated;
    res.json({ quote: updated });
  });

  app.delete('/api/quotes/:id', (req, res) => {
    const { id } = req.params;
    const idx = quotesStore.findIndex((q) => q.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'عرض السعر المطلوب غير موجود.' });
      return;
    }
    quotesStore.splice(idx, 1);
    res.json({ deletedId: id });
  });

  // Checkout & Cash on Delivery Orders (Server-Authoritative Pricing + Disk Persistence)
  app.post('/api/orders', (req, res) => {
    const requestedPayment =
      typeof req.body?.paymentMethod === 'string'
        ? req.body.paymentMethod.trim().toLowerCase()
        : 'cod';

    if (requestedPayment !== 'cod') {
      res.status(400).json({
        error: 'وسيلة الدفع المتاحة حالياً هي الدفع عند الاستلام فقط.',
      });
      return;
    }

    const productId =
      typeof req.body?.productId === 'string' ? req.body.productId : '';
    const quantityRaw =
      typeof req.body?.quantityRaw === 'string' ||
      typeof req.body?.quantityRaw === 'number'
        ? String(req.body.quantityRaw)
        : typeof req.body?.quantity === 'string' ||
            typeof req.body?.quantity === 'number'
          ? String(req.body.quantity)
          : '';
    const selectedAddonIds = Array.isArray(req.body?.selectedAddonIds)
      ? req.body.selectedAddonIds.filter(
          (id: unknown): id is string => typeof id === 'string',
        )
      : Array.isArray(req.body?.addonIds)
        ? req.body.addonIds.filter(
            (id: unknown): id is string => typeof id === 'string',
          )
        : [];
    const customerNotes =
      typeof req.body?.customerNotes === 'string' ? req.body.customerNotes : '';
    const fullName =
      typeof req.body?.customerName === 'string'
        ? req.body.customerName
        : typeof req.body?.fullName === 'string'
          ? req.body.fullName
          : '';
    const phone =
      typeof req.body?.customerPhone === 'string'
        ? req.body.customerPhone
        : typeof req.body?.phone === 'string'
          ? req.body.phone
          : '';
    const deliveryAddress =
      typeof req.body?.deliveryAddress === 'string'
        ? req.body.deliveryAddress
        : '';

    const quoteValidation = validateQuoteInput({
      productId,
      quantityRaw,
      selectedAddonIds,
    });
    if (!quoteValidation.valid) {
      res.status(400).json({
        error: quoteValidation.errorMessage,
        field: quoteValidation.field,
      });
      return;
    }

    const customerValidation = validateCustomerDetails({
      fullName,
      phone,
      deliveryAddress,
    });
    if (!customerValidation.valid) {
      res.status(400).json({
        error: customerValidation.errorMessage,
        field: customerValidation.field,
      });
      return;
    }

    // Generate unique reference code guaranteed not to collide in persisted store
    let referenceCode = `GB-${Math.floor(100000 + Math.random() * 900000)}`;
    while (ordersStore.some((o) => o.referenceCode === referenceCode)) {
      referenceCode = `GB-${Math.floor(100000 + Math.random() * 900000)}`;
    }

    // Always recalculate unitPrice, baseSubtotal, addonsSubtotal, and total on the server
    const order = buildOrderRecord({
      productId,
      quantityRaw,
      selectedAddonIds,
      customerNotes,
      fullName,
      phone,
      deliveryAddress,
      referenceCode,
      status: 'new',
    });

    if (!order) {
      res.status(400).json({ error: 'تعذر اعتماد الطلب من البيانات المدخلة.' });
      return;
    }

    ordersStore.unshift(order);
    try {
      writeOrdersToDisk(ordersFilePath, ordersStore);
    } catch (err) {
      ordersStore.shift();
      console.error('[Orders Store Write Error]', err);
      res.status(500).json({ error: 'تعذر حفظ الطلب حالياً. يرجى إعادة المحاولة.' });
      return;
    }

    res.status(201).json({
      order,
      statusLabel: ORDER_STATUS_LABELS[order.status],
    });
  });

  app.get('/api/orders/track', (req, res) => {
    const rawRef =
      typeof req.query?.referenceCode === 'string'
        ? req.query.referenceCode.trim().toUpperCase()
        : '';
    const rawPhone =
      typeof req.query?.phone === 'string' ? req.query.phone.trim() : '';

    if (!rawRef || !rawPhone) {
      res.status(400).json({
        error: 'يرجى إدخال رقم المرجع ورقم الهاتف المطابق للطلب.',
      });
      return;
    }

    const normalizedPhone = normalizePhoneDigits(rawPhone);
    const match = ordersStore.find(
      (o) =>
        o.referenceCode.toUpperCase() === rawRef &&
        normalizePhoneDigits(o.customerPhone) === normalizedPhone,
    );

    if (!match) {
      res.status(404).json({
        error: 'لم يتم العثور على طلب مطابق لرقم المرجع ورقم الهاتف المدخلين.',
      });
      return;
    }

    res.json({
      order: match,
      statusLabel: ORDER_STATUS_LABELS[match.status],
    });
  });

  app.patch('/api/orders/:referenceCode/status', (req, res) => {
    const ref = req.params.referenceCode.trim().toUpperCase();
    const targetStatus =
      typeof req.body?.status === 'string'
        ? (req.body.status.trim() as OrderStatus)
        : null;
    const rawPhone =
      typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';

    if (!targetStatus || !VALID_STATUS_SET.has(targetStatus)) {
      res.status(400).json({ error: 'حالة الطلب المحددة غير صالحة.' });
      return;
    }

    const idx = ordersStore.findIndex(
      (o) => o.referenceCode.toUpperCase() === ref,
    );
    if (idx === -1) {
      res.status(404).json({ error: 'الطلب المطلوب غير موجود.' });
      return;
    }

    const order = ordersStore[idx];
    if (
      !rawPhone ||
      normalizePhoneDigits(rawPhone) !== normalizePhoneDigits(order.customerPhone)
    ) {
      res.status(403).json({
        error: 'يرجى إدخال رقم الهاتف المطابق للطلب لتحديث حالته.',
      });
      return;
    }

    if (order.status === 'completed' && targetStatus === 'cancelled') {
      res.status(400).json({
        error: 'لا يمكن إلغاء طلب مكتمل.',
      });
      return;
    }

    if (targetStatus === 'cancelled' && order.status !== 'new') {
      res.status(400).json({
        error: 'يمكن إلغاء الطلبات التي ما زالت في حالة «جديد» فقط.',
      });
      return;
    }

    const updatedOrder: OrderRecord = {
      ...order,
      status: targetStatus,
      updatedAt: new Date().toISOString(),
    };
    ordersStore[idx] = updatedOrder;

    try {
      writeOrdersToDisk(ordersFilePath, ordersStore);
    } catch (err) {
      ordersStore[idx] = order;
      console.error('[Orders Store Update Error]', err);
      res.status(500).json({ error: 'تعذر تحديث حالة الطلب حالياً.' });
      return;
    }

    res.json({
      order: updatedOrder,
      statusLabel: ORDER_STATUS_LABELS[updatedOrder.status],
    });
  });

  // Smart Order Advisor (Preserved standalone one-shot recommender)
  app.post('/api/quote-recommendation', async (req, res) => {
    const rawText = req.body?.preferenceText;
    const preferenceText = typeof rawText === 'string' ? rawText.trim() : '';

    if (preferenceText.length < 3) {
      res.status(400).json({
        error: 'يرجى كتابة وصف واضح لطلبك أو مناسبتك (3 أحرف على الأقل).',
        retryable: false,
      });
      return;
    }

    if (preferenceText.length > 300) {
      res.status(400).json({
        error: 'الوصف طويل جداً، يرجى اختصاره إلى 300 حرف كحد أقصى.',
        retryable: false,
      });
      return;
    }

    const customGenerator = options.generateRecommendation;
    const ai = customGenerator ? null : getGeminiClient();

    if (!customGenerator && !ai) {
      res.status(500).json({
        error:
          'مفتاح Gemini API غير مهيأ على الخادم. يرجى إضافة مفتاح مجاني في لوحة Settings > Secrets.',
        retryable: false,
      });
      return;
    }

    const runGenerate = customGenerator
      ? () => customGenerator(preferenceText)
      : () =>
          ai!.models.generateContent({
            model: MODEL_NAME,
            contents: `وصف العميل: ${preferenceText}`,
            config: {
              systemInstruction: buildCatalogInstruction(),
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  productId: {
                    type: Type.STRING,
                    description: 'Valid product id from the Golden Bakery catalog.',
                  },
                  quantity: {
                    type: Type.INTEGER,
                    description: 'Recommended integer quantity between 1 and 500.',
                  },
                  addonIds: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description:
                      'Zero or more valid addon ids from the Golden Bakery catalog.',
                  },
                  reason: {
                    type: Type.STRING,
                    description:
                      'Brief Arabic explanation of why this combination fits the request.',
                  },
                },
                required: ['productId', 'quantity', 'addonIds', 'reason'],
              },
            },
          });

    try {
      const response = await runWithTransientRetry(runGenerate);

      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({
          error: 'لم يرد المستشار الذكي بنتيجة صالحة. يرجى إعادة المحاولة.',
          retryable: true,
        });
        return;
      }

      const parsed = JSON.parse(rawJson);
      const recommendation = sanitizeAiRecommendation(parsed);

      if (!recommendation) {
        res.status(502).json({
          error:
            'تعذر مطابقة الاقتراح مع قائمة المخبز الحالية. يرجى إعادة المحاولة بوصف أوضح.',
          retryable: true,
        });
        return;
      }

      res.json({ recommendation });
    } catch (error: unknown) {
      handleGeminiRouteError(
        res,
        error,
        'حدث خطأ أثناء الاتصال بالمستشار الذكي. يرجى إعادة المحاولة.',
      );
    }
  });

  // Multi-turn AI Chatbot Endpoint
  app.post('/api/chat', async (req, res) => {
    const rawMessage = req.body?.message;
    const message = typeof rawMessage === 'string' ? rawMessage.trim() : '';

    if (message.length < 2) {
      res.status(400).json({
        error: 'يرجى كتابة رسالتك أو سؤالك أولاً (حرفان على الأقل).',
        retryable: false,
      });
      return;
    }

    if (message.length > 500) {
      res.status(400).json({
        error: 'الرسالة طويلة جداً، يرجى اختصارها إلى 500 حرف كحد أقصى.',
        retryable: false,
      });
      return;
    }

    const history = sanitizeChatHistory(req.body?.history);
    const customChat = options.generateChatReply;
    const ai = customChat ? null : getGeminiClient();

    if (!customChat && !ai) {
      res.status(500).json({
        error:
          'مفتاح Gemini API غير مهيأ على الخادم. يرجى إضافة مفتاح مجاني في لوحة Settings > Secrets.',
        retryable: false,
      });
      return;
    }

    const runChat = customChat
      ? () => customChat({ message, history })
      : async () => {
          const sdkHistory: Content[] = history.map((turn) => ({
            role: turn.role,
            parts: [{ text: turn.text }],
          }));

          const chat = ai!.chats.create({
            model: MODEL_NAME,
            history: sdkHistory,
            config: {
              systemInstruction: buildChatSystemInstruction(),
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  reply: {
                    type: Type.STRING,
                    description:
                      'Helpful, warm Arabic reply to the customer grounded in Golden Bakery catalog.',
                  },
                  hasRecommendation: {
                    type: Type.BOOLEAN,
                    description:
                      'True only when proposing a concrete order item ready to apply to the quote calculator.',
                  },
                  productId: {
                    type: Type.STRING,
                    description:
                      'Valid catalog productId when hasRecommendation is true, otherwise empty string.',
                  },
                  quantity: {
                    type: Type.INTEGER,
                    description:
                      'Recommended quantity (1-500) when hasRecommendation is true.',
                  },
                  addonIds: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description:
                      'Valid catalog addonIds when hasRecommendation is true, otherwise empty array.',
                  },
                  reason: {
                    type: Type.STRING,
                    description:
                      'Short Arabic summary of why this order fits the customer request.',
                  },
                },
                required: ['reply', 'hasRecommendation', 'addonIds'],
              },
            },
          });

          return chat.sendMessage({ message });
        };

    try {
      const response = await runWithTransientRetry(runChat);
      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({
          error: 'لم يرد المساعد الذكي بإجابة صالحة. يرجى إعادة المحاولة.',
          retryable: true,
        });
        return;
      }

      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      const reply =
        typeof parsed.reply === 'string' && parsed.reply.trim().length > 0
          ? parsed.reply.trim()
          : 'أهلاً بك في Golden Bakery! يسعدني مساعدتك في اختيار المخبوزات والكمية المناسبة.';

      const recommendation =
        parsed.hasRecommendation === true
          ? sanitizeAiRecommendation({
              productId: parsed.productId,
              quantity: parsed.quantity,
              addonIds: parsed.addonIds,
              reason:
                typeof parsed.reason === 'string' && parsed.reason.trim()
                  ? parsed.reason
                  : reply,
            })
          : null;

      res.json({
        reply,
        recommendation,
      });
    } catch (error: unknown) {
      handleGeminiRouteError(
        res,
        error,
        'حدث خطأ أثناء الاتصال بمساعد المحادثة. يرجى إعادة المحاولة.',
      );
    }
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Golden Bakery server running at http://localhost:${PORT}`);
  });
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectExecution) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
