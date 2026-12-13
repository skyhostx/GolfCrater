import { Order } from '../types';
import { formatUsd } from './discounts';

export const WEBSITE_NAME = 'GolfCrater';
export const NOTIFICATION_EMAIL = 'onlinespay247@gmail.com';
const FORMSUBMIT_AJAX_ENDPOINT = `https://formsubmit.co/ajax/${NOTIFICATION_EMAIL}`;

export interface EmailNotificationResult {
  delivered: boolean;
  channel?: 'server' | 'formsubmit';
}

function getWebsiteUrl(): string {
  if (typeof window === 'undefined') return 'https://golfcrater.com';
  return window.location.href || window.location.origin || 'https://golfcrater.com';
}

async function tryServerNotify(payload: Record<string, unknown>): Promise<boolean> {
  try {
    const response = await fetch('/api/notify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) return false;
    const data = (await response.json()) as { ok?: boolean; deliveredByServer?: boolean };
    return Boolean(data.ok && data.deliveredByServer);
  } catch {
    return false;
  }
}

async function sendViaFormSubmit(fields: Record<string, string>): Promise<boolean> {
  try {
    const response = await fetch(FORMSUBMIT_AJAX_ENDPOINT, {
      method: 'POST',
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
    return response.ok;
  } catch {
    return false;
  }
}

export interface OrderNotificationMeta {
  paymentMethodLabel: string;
  paymentDetails: string;
  promoCode?: string;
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

  const deliveredByServer = await tryServerNotify(serverPayload);
  if (deliveredByServer) {
    return { delivered: true, channel: 'server' };
  }

  const orderedItemsSummary = normalizedItems
    .map(
      (it, idx) =>
        `${idx + 1}. ${it.productName} (${it.variantName}) | Qty: ${it.quantity} | Unit: $${formatUsd(it.unitPrice)} | Total: $${formatUsd(it.lineTotal)}` +
        (it.customRequirements ? ` | Notes: ${it.customRequirements}` : '')
    )
    .join('\n');

  const formSubmitOk = await sendViaFormSubmit({
    _subject: `[${WEBSITE_NAME}] New Order #${order.id} - $${formatUsd(order.total)} USD (${totalQuantity} qty) via ${meta.paymentMethodLabel}`,
    _replyto: order.buyerEmail,
    'Website Name': WEBSITE_NAME,
    'Website URL': websiteUrl,
    'Submission Type': 'New Order / Purchase',
    'Order ID': `#${order.id}`,
    'Date & Time': submittedAt,
    'Buyer Email': order.buyerEmail,
    'Telegram / WhatsApp': order.contactHandle || 'Not provided',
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

  return { delivered: formSubmitOk, channel: formSubmitOk ? 'formsubmit' : undefined };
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

  const deliveredByServer = await tryServerNotify(serverPayload);
  if (deliveredByServer) {
    return { delivered: true, channel: 'server' };
  }

  const formSubmitOk = await sendViaFormSubmit({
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

  return { delivered: formSubmitOk, channel: formSubmitOk ? 'formsubmit' : undefined };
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

  const deliveredByServer = await tryServerNotify(serverPayload);
  if (deliveredByServer) {
    return { delivered: true, channel: 'server' };
  }

  const formSubmitOk = await sendViaFormSubmit({
    _subject: `[${WEBSITE_NAME}] New Newsletter Subscriber: ${email}`,
    _replyto: email,
    'Website Name': WEBSITE_NAME,
    'Website URL': websiteUrl,
    'Form Source': 'Newsletter Subscription Form',
    'Date & Time': submittedAt,
    'Subscriber Email': email,
  });

  return { delivered: formSubmitOk, channel: formSubmitOk ? 'formsubmit' : undefined };
}
