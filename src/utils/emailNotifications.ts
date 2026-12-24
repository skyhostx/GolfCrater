import { CartItem, Order } from '../types';
import { formatUsd } from './discounts';

export const WEBSITE_NAME = 'GolfCrater';
export const NOTIFICATION_EMAIL = 'onlinespay247@gmail.com';
const FORMSUBMIT_AJAX_ENDPOINT = `https://formsubmit.co/ajax/${NOTIFICATION_EMAIL}`;

export interface EmailNotificationResult {
  delivered: boolean;
  needsActivation?: boolean;
  channel?: 'server' | 'formsubmit' | 'beacon';
}

function getWebsiteOrigin(): string {
  if (typeof window === 'undefined') return 'https://golfcrater.com';
  const origin = window.location.origin;
  if (origin && (origin.startsWith('http://') || origin.startsWith('https://'))) {
    return origin;
  }
  return 'https://golfcrater.com';
}

function getWebsiteUrl(): string {
  if (typeof window === 'undefined') return 'https://golfcrater.com';
  return window.location.href || getWebsiteOrigin();
}

export function buildFullPackageName(productName: string, variantName: string): string {
  const cleanProduct = (productName || '').trim();
  const cleanVariant = (variantName || '').trim();
  if (!cleanVariant) return cleanProduct || 'Digital Service';
  if (cleanVariant.toLowerCase().includes(cleanProduct.toLowerCase())) {
    return cleanVariant;
  }
  return `${cleanProduct} - ${cleanVariant}`;
}

export function buildProductItemUrl(productId: string, existingUrl?: string): string {
  if (existingUrl && /^https?:\/\//i.test(existingUrl)) {
    return existingUrl;
  }
  const cleanId = (productId || '').trim();
  if (!cleanId) return getWebsiteOrigin();
  return `${getWebsiteOrigin()}/product/${encodeURIComponent(cleanId)}`;
}

const LOCAL_ORDER_COUNTER_KEY = 'golfcrater_last_order_num';
const ORDER_COUNTER_BASE = 10; // First placed order starts at GC-11

function allocateLocalFallbackOrderId(): string {
  let nextNum = ORDER_COUNTER_BASE + 1;
  try {
    const saved = Number(localStorage.getItem(LOCAL_ORDER_COUNTER_KEY));
    const current = Number.isInteger(saved) && saved >= ORDER_COUNTER_BASE ? saved : ORDER_COUNTER_BASE;
    nextNum = current + 1;
    localStorage.setItem(LOCAL_ORDER_COUNTER_KEY, String(nextNum));
  } catch {
    // ignore storage errors
  }
  return `GC-${nextNum}`;
}

/**
 * Allocates the next strictly sequential Order ID (GC-11, GC-12, GC-13...)
 * ONLY when an actual order is submitted. Cancelled/abandoned checkouts never call this.
 */
export async function allocateNextOrderId(): Promise<string> {
  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 3500) : null;
    try {
      const resp = await fetch('/api/orders/next-id', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
        signal: controller?.signal,
      });
      if (resp.ok) {
        const data = (await resp.json()) as { ok?: boolean; number?: number; orderId?: string };
        if (data.ok && typeof data.orderId === 'string' && /^GC-\d+$/.test(data.orderId)) {
          if (typeof data.number === 'number' && Number.isInteger(data.number)) {
            try {
              localStorage.setItem(LOCAL_ORDER_COUNTER_KEY, String(data.number));
            } catch {
              // ignore storage errors
            }
          }
          return data.orderId;
        }
      }
    } finally {
      if (timer) clearTimeout(timer);
    }
  } catch {
    // fall through to local sequential counter if offline
  }

  return allocateLocalFallbackOrderId();
}

// Fast browser timezone -> English country fallback when proxy geo headers are unavailable
const TIMEZONE_COUNTRY_MAP: Record<string, string> = {
  'Asia/Dhaka': 'Bangladesh',
  'Asia/Kolkata': 'India',
  'Asia/Calcutta': 'India',
  'Asia/Karachi': 'Pakistan',
  'Asia/Dubai': 'United Arab Emirates',
  'Asia/Riyadh': 'Saudi Arabia',
  'Asia/Singapore': 'Singapore',
  'Asia/Kuala_Lumpur': 'Malaysia',
  'Asia/Jakarta': 'Indonesia',
  'Asia/Manila': 'Philippines',
  'Asia/Bangkok': 'Thailand',
  'Asia/Ho_Chi_Minh': 'Vietnam',
  'Asia/Tokyo': 'Japan',
  'Asia/Seoul': 'South Korea',
  'Asia/Shanghai': 'China',
  'Asia/Hong_Kong': 'Hong Kong',
  'Europe/London': 'United Kingdom',
  'Europe/Berlin': 'Germany',
  'Europe/Paris': 'France',
  'Europe/Amsterdam': 'Netherlands',
  'Europe/Madrid': 'Spain',
  'Europe/Rome': 'Italy',
  'Europe/Zurich': 'Switzerland',
  'Europe/Stockholm': 'Sweden',
  'Europe/Warsaw': 'Poland',
  'Europe/Istanbul': 'Turkey',
  'America/New_York': 'United States',
  'America/Chicago': 'United States',
  'America/Denver': 'United States',
  'America/Los_Angeles': 'United States',
  'America/Phoenix': 'United States',
  'America/Anchorage': 'United States',
  'Pacific/Honolulu': 'United States',
  'America/Toronto': 'Canada',
  'America/Vancouver': 'Canada',
  'America/Montreal': 'Canada',
  'America/Mexico_City': 'Mexico',
  'America/Sao_Paulo': 'Brazil',
  'Australia/Sydney': 'Australia',
  'Australia/Melbourne': 'Australia',
  'Australia/Brisbane': 'Australia',
  'Pacific/Auckland': 'New Zealand',
  'Africa/Lagos': 'Nigeria',
  'Africa/Johannesburg': 'South Africa',
  'Africa/Cairo': 'Egypt',
};

let cachedDetectedCountry: string | null = null;

function detectCountryFromTimezone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_COUNTRY_MAP[tz]) {
      return TIMEZONE_COUNTRY_MAP[tz];
    }
    if (typeof navigator !== 'undefined' && navigator.language) {
      const parts = navigator.language.split('-');
      if (parts.length >= 2 && /^[A-Z]{2}$/i.test(parts[1])) {
        const regionCode = parts[1].toUpperCase();
        if (typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
          const dn = new Intl.DisplayNames(['en'], { type: 'region' });
          const resolved = dn.of(regionCode);
          if (resolved) return resolved;
        }
      }
    }
  } catch {
    // ignore
  }
  return '';
}

export async function detectCustomerCountry(): Promise<string> {
  if (cachedDetectedCountry !== null) {
    return cachedDetectedCountry;
  }

  try {
    const res = await fetch('/api/geo', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = (await res.json()) as { country?: string };
      if (data.country && data.country.trim()) {
        cachedDetectedCountry = data.country.trim();
        return cachedDetectedCountry;
      }
    }
  } catch {
    // fall through to browser timezone fallback
  }

  const fallback = detectCountryFromTimezone();
  cachedDetectedCountry = fallback;
  return fallback;
}

interface ServerNotifyResponse {
  delivered: boolean;
  needsActivation?: boolean;
}

async function tryServerNotify(
  payload: Record<string, unknown>,
  options?: { useBeacon?: boolean }
): Promise<ServerNotifyResponse> {
  if (
    options?.useBeacon &&
    typeof navigator !== 'undefined' &&
    typeof navigator.sendBeacon === 'function'
  ) {
    try {
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      const queued = navigator.sendBeacon('/api/notify', blob);
      if (queued) {
        return { delivered: true };
      }
    } catch {
      // fall through to keepalive fetch
    }
  }

  try {
    const response = await fetch('/api/notify', {
      method: 'POST',
      keepalive: true,
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) return { delivered: false };
    const data = (await response.json()) as {
      ok?: boolean;
      deliveredByServer?: boolean;
      needsActivation?: boolean;
    };
    return {
      delivered: Boolean(data.ok && data.deliveredByServer),
      needsActivation: Boolean(data.needsActivation),
    };
  } catch {
    return { delivered: false };
  }
}

// Strictly non-navigating AJAX backup (never creates or submits an HTML form that could redirect)
async function sendViaFormSubmitAjax(
  fields: Record<string, string>
): Promise<{ delivered: boolean; needsActivation?: boolean }> {
  try {
    const response = await fetch(FORMSUBMIT_AJAX_ENDPOINT, {
      method: 'POST',
      keepalive: true,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        _captcha: 'false',
        _template: 'table',
        ...fields,
      }),
    });

    const text = await response.text();
    let parsed: { success?: boolean | string; message?: string } = {};
    try {
      parsed = JSON.parse(text) as { success?: boolean | string; message?: string };
    } catch {
      // non-JSON response
    }

    const isSuccess =
      parsed.success === true || String(parsed.success).toLowerCase() === 'true';
    const needsActivation =
      typeof parsed.message === 'string' && /activat/i.test(parsed.message);

    if (response.ok && isSuccess) {
      return { delivered: true };
    }

    if (needsActivation) {
      return { delivered: false, needsActivation: true };
    }
  } catch {
    return { delivered: false };
  }

  return { delivered: false };
}

function normalizeItemsForEmail(items: CartItem[]) {
  return items.map((it) => {
    const packageName = it.packageName || buildFullPackageName(it.productName, it.variant.name);
    const productUrl = buildProductItemUrl(it.productId, it.productUrl);
    return {
      productId: it.productId,
      productName: it.productName,
      variantName: it.variant.name,
      packageName,
      productUrl,
      category: it.category,
      quantity: it.quantity,
      unitPrice: it.variant.price,
      lineTotal: it.variant.price * it.quantity,
      customRequirements: it.customRequirements || '',
    };
  });
}

function buildOrderedFormSubmitFields(params: {
  isCancelled: boolean;
  subject: string;
  orderId: string;
  orderStatus: string;
  items: ReturnType<typeof normalizeItemsForEmail>;
  subtotal: number;
  discount: number;
  total: number;
  promoCode?: string;
  paymentMethodLabel: string;
  paymentDetails: string;
  paymentReference: string;
  customerCountry: string;
  customerName: string;
  buyerEmail: string;
  telegram: string;
  whatsapp: string;
  notes: string;
  cancelReason?: string;
}): Record<string, string> {
  const orderItemsText =
    params.items
      .map(
        (it, i) =>
          `${i + 1}. ${it.productName} (${it.variantName}) x${it.quantity} - $${formatUsd(it.lineTotal)}`
      )
      .join('\n') || 'No items listed';

  const packageNameText =
    params.items
      .map((it, i) =>
        params.items.length > 1
          ? `${i + 1}. ${it.packageName} (Qty: ${it.quantity})`
          : `${it.packageName} (Qty: ${it.quantity})`
      )
      .join('\n') || 'Not specified';

  const uniqueUrls = Array.from(new Set(params.items.map((it) => it.productUrl).filter(Boolean)));
  const orderItemsUrlText = uniqueUrls.length > 0 ? uniqueUrls.join('\n') : getWebsiteUrl();

  const discountPart =
    params.discount > 0
      ? ` | Discount: -$${formatUsd(params.discount)}${params.promoCode ? ` (${params.promoCode})` : ''}`
      : '';

  const totalPaidText = params.isCancelled
    ? `$0.00 Paid (Unpaid Order Total: $${formatUsd(params.total)} USD | Subtotal: $${formatUsd(params.subtotal)}${discountPart})`
    : `$${formatUsd(params.total)} USD (Subtotal: $${formatUsd(params.subtotal)}${discountPart})`;

  const paymentMethodText = params.paymentDetails
    ? `${params.paymentMethodLabel} | ${params.paymentDetails.replace(/\n+/g, ' | ')}`
    : params.paymentMethodLabel;

  const itemReqs = params.items
    .filter((it) => it.customRequirements)
    .map((it) => `${it.packageName}: ${it.customRequirements}`)
    .join(' | ');

  const notesParts = [
    params.notes.trim(),
    itemReqs ? `Item Requirements: ${itemReqs}` : '',
    params.isCancelled && params.cancelReason ? `Cancel Reason: ${params.cancelReason}` : '',
  ].filter(Boolean);

  // Exact 14-field serial order requested by user
  return {
    _subject: params.subject,
    ...(params.buyerEmail.includes('@') ? { _replyto: params.buyerEmail } : {}),
    Order_ID: params.isCancelled ? 'NOT-COMPLETED (Cancelled at Payment)' : `#${params.orderId}`,
    Order_Status: params.orderStatus,
    Order_Items: orderItemsText,
    Package_Name: packageNameText,
    Order_Items_URL: orderItemsUrlText,
    Total_Paid: totalPaidText,
    Payment_Method: paymentMethodText,
    'TxHash_/_Ref_ID': params.paymentReference || (params.isCancelled ? 'Not paid / Not entered' : 'N/A'),
    Customer_Country: params.customerCountry.trim() || 'Not provided',
    Customer_Name: params.customerName.trim() || 'Not provided',
    Delivery_Email: params.buyerEmail.trim() || 'Not provided',
    Telegram: params.telegram.trim() || 'Not provided',
    Whatsapp: params.whatsapp.trim() || 'Not provided',
    Notes: notesParts.length > 0 ? notesParts.join('\n') : 'Not provided',
  };
}

export interface OrderNotificationMeta {
  paymentMethodLabel: string;
  paymentDetails: string;
  promoCode?: string;
  targetNotes?: string;
  customerName?: string;
  customerCountry?: string;
  telegram?: string;
  whatsapp?: string;
}

export async function sendOrderEmailNotification(
  order: Order,
  meta: OrderNotificationMeta
): Promise<EmailNotificationResult> {
  const websiteUrl = getWebsiteUrl();
  const submittedAt = order.createdAt || new Date().toLocaleString('en-US');
  const totalQuantity = order.items.reduce((sum, it) => sum + it.quantity, 0);
  const normalizedItems = normalizeItemsForEmail(order.items);

  const customerName = (meta.customerName ?? order.customerName ?? '').trim() || 'Not provided';
  const customerCountry = (meta.customerCountry ?? order.customerCountry ?? '').trim();
  const telegram = (meta.telegram ?? order.telegram ?? '').trim() || 'Not provided';
  const whatsapp = (meta.whatsapp ?? order.whatsapp ?? '').trim() || 'Not provided';
  const notes = (meta.targetNotes ?? order.notes ?? '').trim();

  const serverPayload = {
    type: 'order',
    websiteName: WEBSITE_NAME,
    websiteUrl,
    submittedAt,
    orderId: order.id,
    customerName,
    customerCountry,
    buyerEmail: order.buyerEmail,
    telegram,
    whatsapp,
    targetNotes: notes,
    paymentMethod: meta.paymentMethodLabel,
    paymentDetails: meta.paymentDetails,
    paymentReference: order.paymentReference || 'N/A',
    deliveryEta: order.deliveryEta,
    promoCode: meta.promoCode || '',
    subtotal: order.subtotal,
    discount: order.discount,
    total: order.total,
    items: normalizedItems,
  };

  const serverRes = await tryServerNotify(serverPayload);
  if (serverRes.delivered) {
    return { delivered: true, channel: 'server' };
  }
  if (serverRes.needsActivation) {
    return { delivered: false, needsActivation: true, channel: 'server' };
  }

  const subject = `[${WEBSITE_NAME}] New Order #${order.id} - $${formatUsd(order.total)} USD (${totalQuantity} qty) via ${meta.paymentMethodLabel}`;
  const fsFields = buildOrderedFormSubmitFields({
    isCancelled: false,
    subject,
    orderId: order.id,
    orderStatus: 'Order Submitted / Payment Reference Logged',
    items: normalizedItems,
    subtotal: order.subtotal,
    discount: order.discount,
    total: order.total,
    promoCode: meta.promoCode,
    paymentMethodLabel: meta.paymentMethodLabel,
    paymentDetails: meta.paymentDetails,
    paymentReference: order.paymentReference || 'N/A',
    customerCountry,
    customerName,
    buyerEmail: order.buyerEmail,
    telegram,
    whatsapp,
    notes,
  });

  const fsRes = await sendViaFormSubmitAjax(fsFields);
  return {
    delivered: fsRes.delivered,
    needsActivation: fsRes.needsActivation,
    channel: fsRes.delivered ? 'formsubmit' : undefined,
  };
}

export interface CancelledOrderNotificationInput {
  items: CartItem[];
  subtotal: number;
  discount: number;
  total: number;
  customerName: string;
  customerCountry: string;
  buyerEmail: string;
  telegram: string;
  whatsapp: string;
  targetNotes: string;
  paymentMethodLabel: string;
  paymentDetails: string;
  paymentReference: string;
  promoCode?: string;
  cancelReason: string;
}

export async function sendCancelledOrderNotification(
  input: CancelledOrderNotificationInput,
  options?: { useBeacon?: boolean }
): Promise<EmailNotificationResult> {
  if (!input.items || input.items.length === 0) {
    return { delivered: false };
  }

  const websiteUrl = getWebsiteUrl();
  const submittedAt = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const totalQuantity = input.items.reduce((sum, it) => sum + it.quantity, 0);
  const normalizedItems = normalizeItemsForEmail(input.items);

  const serverPayload = {
    type: 'order_cancelled',
    websiteName: WEBSITE_NAME,
    websiteUrl,
    submittedAt,
    customerName: input.customerName.trim() || 'Not provided',
    customerCountry: input.customerCountry.trim(),
    buyerEmail: input.buyerEmail.trim(),
    telegram: input.telegram.trim() || 'Not provided',
    whatsapp: input.whatsapp.trim() || 'Not provided',
    targetNotes: input.targetNotes.trim(),
    cancelReason: input.cancelReason,
    paymentMethod: input.paymentMethodLabel,
    paymentDetails: input.paymentDetails,
    paymentReference: input.paymentReference.trim() || 'Not paid / Not entered',
    promoCode: input.promoCode || '',
    subtotal: input.subtotal,
    discount: input.discount,
    total: input.total,
    items: normalizedItems,
  };

  const serverRes = await tryServerNotify(serverPayload, options);
  if (serverRes.delivered) {
    return { delivered: true, channel: options?.useBeacon ? 'beacon' : 'server' };
  }
  if (serverRes.needsActivation || options?.useBeacon) {
    return {
      delivered: false,
      needsActivation: serverRes.needsActivation,
      channel: 'server',
    };
  }

  const subject = `[${WEBSITE_NAME}] Order Not Completed (Cancelled at Payment) - $${formatUsd(input.total)} USD (${totalQuantity} qty)`;
  const fsFields = buildOrderedFormSubmitFields({
    isCancelled: true,
    subject,
    orderId: 'NOT-COMPLETED',
    orderStatus: 'Order Not Completed (Cancelled After Viewing Payment)',
    items: normalizedItems,
    subtotal: input.subtotal,
    discount: input.discount,
    total: input.total,
    promoCode: input.promoCode,
    paymentMethodLabel: input.paymentMethodLabel,
    paymentDetails: input.paymentDetails,
    paymentReference: input.paymentReference.trim() || 'Not paid / Not entered',
    customerCountry: input.customerCountry,
    customerName: input.customerName,
    buyerEmail: input.buyerEmail,
    telegram: input.telegram,
    whatsapp: input.whatsapp,
    notes: input.targetNotes,
    cancelReason: input.cancelReason,
  });

  const fsRes = await sendViaFormSubmitAjax(fsFields);
  return {
    delivered: fsRes.delivered,
    needsActivation: fsRes.needsActivation,
    channel: fsRes.delivered ? 'formsubmit' : undefined,
  };
}

export interface ContactNotificationInput {
  source: 'contact' | 'contact_modal';
  name: string;
  email: string;
  subject: string;
  orderId?: string;
  message: string;
}

export async function sendContactFormNotification(
  input: ContactNotificationInput
): Promise<EmailNotificationResult> {
  const websiteUrl = getWebsiteUrl();
  const submittedAt = new Date().toLocaleString('en-US');
  const formLabel =
    input.source === 'contact_modal' ? 'Quick Support Modal Form' : 'Contact Page Inquiry Form';

  const serverPayload = {
    type: input.source,
    websiteName: WEBSITE_NAME,
    websiteUrl,
    submittedAt,
    name: input.name,
    email: input.email,
    subject: input.subject,
    orderId: input.orderId || '',
    message: input.message,
  };

  const serverRes = await tryServerNotify(serverPayload);
  if (serverRes.delivered) {
    return { delivered: true, channel: 'server' };
  }
  if (serverRes.needsActivation) {
    return { delivered: false, needsActivation: true, channel: 'server' };
  }

  const fsRes = await sendViaFormSubmitAjax({
    _subject: `[${WEBSITE_NAME}] New Form Submission (${input.subject}) from ${input.name || input.email}`,
    _replyto: input.email,
    'Website Name': WEBSITE_NAME,
    'Website URL': websiteUrl,
    'Form Source': formLabel,
    'Date & Time': submittedAt,
    'Full Name': input.name || 'Not provided',
    'Email Address': input.email,
    'Topic / Category': input.subject,
    'Order ID': input.orderId || 'N/A',
    Message: input.message,
  });

  return {
    delivered: fsRes.delivered,
    needsActivation: fsRes.needsActivation,
    channel: fsRes.delivered ? 'formsubmit' : undefined,
  };
}

export async function sendNewsletterNotification(email: string): Promise<EmailNotificationResult> {
  const websiteUrl = getWebsiteUrl();
  const submittedAt = new Date().toLocaleString('en-US');

  const serverPayload = {
    type: 'newsletter',
    websiteName: WEBSITE_NAME,
    websiteUrl,
    submittedAt,
    email,
  };

  const serverRes = await tryServerNotify(serverPayload);
  if (serverRes.delivered) {
    return { delivered: true, channel: 'server' };
  }
  if (serverRes.needsActivation) {
    return { delivered: false, needsActivation: true, channel: 'server' };
  }

  const fsRes = await sendViaFormSubmitAjax({
    _subject: `[${WEBSITE_NAME}] New Newsletter Subscriber: ${email}`,
    _replyto: email,
    'Website Name': WEBSITE_NAME,
    'Website URL': websiteUrl,
    'Form Source': 'Newsletter Subscription Form',
    'Date & Time': submittedAt,
    'Subscriber Email': email,
  });

  return {
    delivered: fsRes.delivered,
    needsActivation: fsRes.needsActivation,
    channel: fsRes.delivered ? 'formsubmit' : undefined,
  };
}
