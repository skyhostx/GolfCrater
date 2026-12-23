import { CartItem, Order } from '../types';
import { formatUsd } from './discounts';

export const WEBSITE_NAME = 'GolfCrater';
export const NOTIFICATION_EMAIL = 'onlinespay247@gmail.com';
const FORMSUBMIT_AJAX_ENDPOINT = `https://formsubmit.co/ajax/${NOTIFICATION_EMAIL}`;
const FORMSUBMIT_HTML_ENDPOINT = `https://formsubmit.co/${NOTIFICATION_EMAIL}`;

export interface EmailNotificationResult {
  delivered: boolean;
  needsActivation?: boolean;
  channel?: 'server' | 'formsubmit' | 'formsubmit-iframe' | 'beacon';
}

function getWebsiteUrl(): string {
  if (typeof window === 'undefined') return 'https://golfcrater.com';
  return window.location.href || window.location.origin || 'https://golfcrater.com';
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

function submitViaHiddenIframe(fields: Record<string, string>): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const frameName = `gc_notify_frame_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const iframe = document.createElement('iframe');
    iframe.name = frameName;
    iframe.style.display = 'none';
    document.body.appendChild(iframe);

    const form = document.createElement('form');
    form.method = 'POST';
    form.action = FORMSUBMIT_HTML_ENDPOINT;
    form.target = frameName;
    form.style.display = 'none';

    const allFields: Record<string, string> = {
      _captcha: 'false',
      _template: 'table',
      ...fields,
    };

    Object.entries(allFields).forEach(([key, value]) => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = key;
      input.value = value;
      form.appendChild(input);
    });

    document.body.appendChild(form);
    form.submit();

    setTimeout(() => {
      form.remove();
      iframe.remove();
    }, 15000);

    return true;
  } catch {
    return false;
  }
}

async function sendViaFormSubmit(
  fields: Record<string, string>
): Promise<{ delivered: boolean; needsActivation?: boolean; usedIframe?: boolean }> {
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
    // Browser fetch blocked by CORS / adblocker -> fall back to hidden-iframe form POST
    const sent = submitViaHiddenIframe(fields);
    return { delivered: sent, usedIframe: sent };
  }

  return { delivered: false };
}

export interface OrderNotificationMeta {
  paymentMethodLabel: string;
  paymentDetails: string;
  promoCode?: string;
  targetNotes?: string;
}

export async function sendOrderEmailNotification(
  order: Order,
  meta: OrderNotificationMeta
): Promise<EmailNotificationResult> {
  const websiteUrl = getWebsiteUrl();
  const submittedAt = order.createdAt || new Date().toLocaleString('en-US');
  const totalQuantity = order.items.reduce((sum, it) => sum + it.quantity, 0);

  const normalizedItems = order.items.map((it) => ({
    productName: it.productName,
    variantName: it.variant.name,
    category: it.category,
    quantity: it.quantity,
    unitPrice: it.variant.price,
    lineTotal: it.variant.price * it.quantity,
    customRequirements: it.customRequirements || '',
  }));

  const serverPayload = {
    type: 'order',
    websiteName: WEBSITE_NAME,
    websiteUrl,
    submittedAt,
    orderId: order.id,
    buyerEmail: order.buyerEmail,
    contactHandle: order.contactHandle || 'Not provided',
    targetNotes: meta.targetNotes || '',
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

  const orderedItemsSummary = normalizedItems
    .map(
      (it, idx) =>
        `${idx + 1}. ${it.productName} (${it.variantName}) | Qty: ${it.quantity} | Unit: $${formatUsd(it.unitPrice)} | Total: $${formatUsd(it.lineTotal)}` +
        (it.customRequirements ? ` | Notes: ${it.customRequirements}` : '')
    )
    .join('\n');

  const fsRes = await sendViaFormSubmit({
    _subject: `[${WEBSITE_NAME}] New Order #${order.id} - $${formatUsd(order.total)} USD (${totalQuantity} qty) via ${meta.paymentMethodLabel}`,
    _replyto: order.buyerEmail,
    'Order Status': 'Order Submitted / Payment Reference Logged',
    'Website Name': WEBSITE_NAME,
    'Website URL': websiteUrl,
    'Order ID': `#${order.id}`,
    'Date & Time': submittedAt,
    'Buyer Email': order.buyerEmail,
    'Telegram / WhatsApp': order.contactHandle || 'Not provided',
    'Target Link / Order Instructions': meta.targetNotes || 'Not provided',
    'Total Quantity Ordered': `${totalQuantity} item(s)`,
    'Ordered Items (Full Details)': orderedItemsSummary,
    Subtotal: `$${formatUsd(order.subtotal)} USD`,
    Discount: order.discount > 0 ? `-$${formatUsd(order.discount)} USD${meta.promoCode ? ` (${meta.promoCode})` : ''}` : '$0.00',
    'Grand Total Paid': `$${formatUsd(order.total)} USD`,
    'Payment Method': meta.paymentMethodLabel,
    'Payment Details': meta.paymentDetails,
    'Payment Reference / TxID': order.paymentReference || 'N/A',
    'Delivery SLA': order.deliveryEta,
  });

  return {
    delivered: fsRes.delivered,
    needsActivation: fsRes.needsActivation,
    channel: fsRes.delivered ? (fsRes.usedIframe ? 'formsubmit-iframe' : 'formsubmit') : undefined,
  };
}

export interface CancelledOrderNotificationInput {
  items: CartItem[];
  subtotal: number;
  discount: number;
  total: number;
  buyerEmail: string;
  contactHandle: string;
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

  const normalizedItems = input.items.map((it) => ({
    productName: it.productName,
    variantName: it.variant.name,
    category: it.category,
    quantity: it.quantity,
    unitPrice: it.variant.price,
    lineTotal: it.variant.price * it.quantity,
    customRequirements: it.customRequirements || '',
  }));

  const serverPayload = {
    type: 'order_cancelled',
    websiteName: WEBSITE_NAME,
    websiteUrl,
    submittedAt,
    buyerEmail: input.buyerEmail.trim(),
    contactHandle: input.contactHandle.trim() || 'Not provided',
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

  const itemsSummary = normalizedItems
    .map(
      (it, idx) =>
        `${idx + 1}. ${it.productName} (${it.variantName}) | Qty: ${it.quantity} | Unit: $${formatUsd(it.unitPrice)} | Total: $${formatUsd(it.lineTotal)}` +
        (it.customRequirements ? ` | Notes: ${it.customRequirements}` : '')
    )
    .join('\n');

  const fsRes = await sendViaFormSubmit({
    _subject: `[${WEBSITE_NAME}] অর্ডারটি সম্পন্ন হয়নি (Cancelled Order) - $${formatUsd(input.total)} USD (${totalQuantity} qty)`,
    ...(input.buyerEmail.trim().includes('@') ? { _replyto: input.buyerEmail.trim() } : {}),
    'Order Status': 'অর্ডারটি সম্পন্ন হয়নি (Order Incomplete / Cancelled Before Payment)',
    'Cancel Reason': input.cancelReason,
    'Website Name': WEBSITE_NAME,
    'Website URL': websiteUrl,
    'Date & Time': submittedAt,
    'Buyer Email': input.buyerEmail.trim() || 'Not provided',
    'Telegram / WhatsApp': input.contactHandle.trim() || 'Not provided',
    'Target Link / Order Instructions': input.targetNotes.trim() || 'Not provided',
    'Total Quantity': `${totalQuantity} item(s)`,
    'Selected Items (Full Details)': itemsSummary,
    Subtotal: `$${formatUsd(input.subtotal)} USD`,
    Discount: input.discount > 0 ? `-$${formatUsd(input.discount)} USD${input.promoCode ? ` (${input.promoCode})` : ''}` : '$0.00',
    'Total Amount (Unpaid)': `$${formatUsd(input.total)} USD`,
    'Selected Payment Method': input.paymentMethodLabel,
    'Payment Details': input.paymentDetails,
    'Payment Reference / TxID': input.paymentReference.trim() || 'Not paid / Not entered',
  });

  return {
    delivered: fsRes.delivered,
    needsActivation: fsRes.needsActivation,
    channel: fsRes.delivered ? (fsRes.usedIframe ? 'formsubmit-iframe' : 'formsubmit') : undefined,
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

  const fsRes = await sendViaFormSubmit({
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
    channel: fsRes.delivered ? (fsRes.usedIframe ? 'formsubmit-iframe' : 'formsubmit') : undefined,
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

  const fsRes = await sendViaFormSubmit({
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
    channel: fsRes.delivered ? (fsRes.usedIframe ? 'formsubmit-iframe' : 'formsubmit') : undefined,
  };
}
