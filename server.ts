import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import compression from 'compression';
import path from 'path';
import fs from 'fs';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { PRODUCTS } from './src/data/products';
import { BLOG_POSTS } from './src/data/blogPostsData';

const PORT = 3000;
const isProd = process.env.NODE_ENV === 'production';
const NOTIFICATION_EMAIL = process.env.NOTIFICATION_EMAIL || 'onlinespay247@gmail.com';
const SITE_NAME = 'GolfCrater';

// Reusable pooled SMTP transporter for instant (1-2s) Gmail / SMTP delivery
let pooledSmtpTransporter: Transporter | null = null;
let smtpVerifyState: 'not_configured' | 'checking' | 'connected' | 'error' = 'not_configured';
let smtpVerifyCode = '';
let lastSmtpVerifyAt = 0;

function getPooledSmtpTransporter(): Transporter | null {
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
  if (!smtpUser || !smtpPass) {
    smtpVerifyState = 'not_configured';
    return null;
  }
  if (!pooledSmtpTransporter) {
    const smtpPort = Number(process.env.SMTP_PORT || 465);
    pooledSmtpTransporter = nodemailer.createTransport({
      pool: true,
      maxConnections: 5,
      maxMessages: Infinity,
      host: (process.env.SMTP_HOST || 'smtp.gmail.com').trim(),
      port: smtpPort,
      secure: smtpPort === 465,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 12000,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });
  }
  return pooledSmtpTransporter;
}

async function verifySmtpConnection(force = false): Promise<{ state: string; code: string }> {
  const smtp = getPooledSmtpTransporter();
  if (!smtp) {
    smtpVerifyState = 'not_configured';
    smtpVerifyCode = '';
    return { state: smtpVerifyState, code: smtpVerifyCode };
  }
  const now = Date.now();
  if (!force && smtpVerifyState === 'connected' && now - lastSmtpVerifyAt < 60_000) {
    return { state: smtpVerifyState, code: smtpVerifyCode };
  }
  if (!force && now - lastSmtpVerifyAt < 15_000 && smtpVerifyState !== 'not_configured') {
    return { state: smtpVerifyState, code: smtpVerifyCode };
  }
  smtpVerifyState = 'checking';
  lastSmtpVerifyAt = now;
  try {
    await smtp.verify();
    smtpVerifyState = 'connected';
    smtpVerifyCode = '';
  } catch (err) {
    const e = err as { code?: string; responseCode?: number };
    smtpVerifyState = 'error';
    smtpVerifyCode = e?.code || (e?.responseCode ? `SMTP_${e.responseCode}` : 'VERIFY_FAILED');
    pooledSmtpTransporter = null;
  }
  return { state: smtpVerifyState, code: smtpVerifyCode };
}

// Persistent strictly sequential Order ID counter (starts at 10 so first real order is GC-11)
const ORDER_COUNTER_START = 10;
const ORDER_COUNTER_DIR = path.join(process.cwd(), 'data');
const ORDER_COUNTER_FILE = path.join(ORDER_COUNTER_DIR, 'order-counter.json');

function loadLastOrderNumber(): number {
  try {
    if (fs.existsSync(ORDER_COUNTER_FILE)) {
      const raw = fs.readFileSync(ORDER_COUNTER_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as { lastOrderNumber?: unknown };
      const num = Number(parsed?.lastOrderNumber);
      if (Number.isInteger(num) && num >= ORDER_COUNTER_START) {
        return num;
      }
    }
  } catch {
    // ignore corrupt/missing file and start from base
  }
  return ORDER_COUNTER_START;
}

let lastAllocatedOrderNumber = loadLastOrderNumber();

function allocateNextOrderId(): { number: number; orderId: string } {
  const nextNumber = Math.max(ORDER_COUNTER_START, lastAllocatedOrderNumber) + 1;
  lastAllocatedOrderNumber = nextNumber;
  try {
    fs.mkdirSync(ORDER_COUNTER_DIR, { recursive: true });
    const tmpFile = `${ORDER_COUNTER_FILE}.tmp`;
    fs.writeFileSync(
      tmpFile,
      JSON.stringify({ lastOrderNumber: nextNumber, updatedAt: new Date().toISOString() }, null, 2),
      'utf-8'
    );
    fs.renameSync(tmpFile, ORDER_COUNTER_FILE);
  } catch (err) {
    console.error('Order counter persistence warning:', err instanceof Error ? err.message : 'Unknown error');
  }
  return { number: nextNumber, orderId: `GC-${nextNumber}` };
}

const regionDisplayNames =
  typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null;

function detectCountryFromRequest(req: Request): { code: string; country: string } {
  const headerKeys = [
    'cf-ipcountry',
    'x-appengine-country',
    'x-vercel-ip-country',
    'x-country-code',
    'x-geo-country',
    'x-client-country',
  ];

  for (const key of headerKeys) {
    const raw = req.headers[key];
    const val = (Array.isArray(raw) ? raw[0] : raw || '').trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(val) && val !== 'ZZ' && val !== 'XX' && val !== 'T1') {
      let countryName = val;
      try {
        const resolved = regionDisplayNames?.of(val);
        if (resolved) countryName = resolved;
      } catch {
        countryName = val;
      }
      return { code: val, country: countryName };
    }
  }
  return { code: '', country: '' };
}

// Simple in-memory per-IP rate limiter for public notification endpoint
const notifyRateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX_REQUESTS = 30;

function checkNotifyRateLimit(ip: string): boolean {
  const now = Date.now();
  // Periodic cleanup if map grows large
  if (notifyRateLimitMap.size > 1000) {
    for (const [key, entry] of notifyRateLimitMap.entries()) {
      if (now > entry.resetAt) notifyRateLimitMap.delete(key);
    }
  }
  const existing = notifyRateLimitMap.get(ip);
  if (!existing || now > existing.resetAt) {
    notifyRateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  existing.count += 1;
  return true;
}

function sanitizeLine(val: unknown, maxLen = 200): string {
  if (typeof val !== 'string' && typeof val !== 'number') return '';
  return String(val).replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeText(val: unknown, maxLen = 3000): string {
  if (typeof val !== 'string' && typeof val !== 'number') return '';
  return String(val).replace(/\r\n/g, '\n').trim().slice(0, maxLen);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(val: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val) && val.length <= 254;
}

function sanitizeHttpUrl(val: unknown): string {
  if (typeof val !== 'string') return 'https://golfcrater.com';
  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().slice(0, 500);
    }
  } catch {
    // ignore invalid URL
  }
  return 'https://golfcrater.com';
}

interface NotifyOrderItem {
  productId?: string;
  productName: string;
  variantName: string;
  packageName: string;
  productUrl: string;
  category?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  customRequirements?: string;
}

function getCanonicalNotificationOrigin(): string {
  const raw = process.env.APP_URL || '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin;
    }
  } catch {
    // fallback below
  }
  return 'https://golfcrater.com';
}

function buildEmailContent(
  body: Record<string, unknown>,
  detectedCountry = ''
): {
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
  formFields: Record<string, string>;
} | null {
  const type = sanitizeLine(body.type, 40);
  const allowedTypes = new Set(['order', 'order_cancelled', 'contact', 'contact_modal', 'newsletter']);
  if (!allowedTypes.has(type)) {
    return null;
  }

  const websiteName = sanitizeLine(body.websiteName, 100) || SITE_NAME;
  const websiteUrl = sanitizeHttpUrl(body.websiteUrl);
  const submittedAt = sanitizeLine(body.submittedAt, 80) || new Date().toUTCString();

  if (type === 'order' || type === 'order_cancelled') {
    const isCancelled = type === 'order_cancelled';
    const orderId = sanitizeLine(body.orderId, 60) || (isCancelled ? 'NOT-COMPLETED' : 'N/A');
    const customerName = sanitizeLine(body.customerName, 140) || 'Not provided';
    const buyerEmail = sanitizeLine(body.buyerEmail, 254);
    const telegram = sanitizeLine(body.telegram, 120) || 'Not provided';
    const whatsapp = sanitizeLine(body.whatsapp, 120) || 'Not provided';
    const customerCountry =
      sanitizeLine(body.customerCountry, 100) ||
      sanitizeLine(detectedCountry, 100) ||
      'Not provided';
    const targetNotes = sanitizeText(body.targetNotes, 800);
    const cancelReason =
      sanitizeLine(body.cancelReason, 220) ||
      'Customer cancelled or exited after viewing Payment options without completing payment';
    const paymentMethod = sanitizeLine(body.paymentMethod, 120) || 'Not selected';
    const paymentDetails = sanitizeText(body.paymentDetails, 600);
    const paymentReference =
      sanitizeLine(body.paymentReference, 300) || (isCancelled ? 'Not paid / Not entered' : 'N/A');
    const promoCode = sanitizeLine(body.promoCode, 60);
    const subtotal = Number(body.subtotal) || 0;
    const discount = Number(body.discount) || 0;
    const total = Number(body.total) || 0;

    let originBase = 'https://golfcrater.com';
    try {
      originBase = new URL(websiteUrl).origin;
    } catch {
      originBase = 'https://golfcrater.com';
    }

    const rawItems = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
    const items: NotifyOrderItem[] = rawItems.map((raw) => {
      const it = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
      const qty = Math.max(1, Math.min(9999, Math.floor(Number(it.quantity) || 1)));
      const unitPrice = Math.max(0, Number(it.unitPrice) || 0);
      const lineTotal = Math.max(0, Number(it.lineTotal) || unitPrice * qty);
      const productId = sanitizeLine(it.productId, 120);
      const productName = sanitizeLine(it.productName, 180) || 'Digital Service';
      const variantName = sanitizeLine(it.variantName, 180) || 'Standard Package';
      const explicitPkg = sanitizeLine(it.packageName, 300);
      const packageName = explicitPkg || `${productName} - ${variantName}`;
      const fallbackUrl = productId ? `${originBase}/product/${encodeURIComponent(productId)}` : websiteUrl;
      const productUrl = sanitizeHttpUrl(it.productUrl || fallbackUrl);

      return {
        productId,
        productName,
        variantName,
        packageName,
        productUrl,
        category: sanitizeLine(it.category, 80),
        quantity: qty,
        unitPrice,
        lineTotal,
        customRequirements: sanitizeText(it.customRequirements, 500),
      };
    });

    const fmtUsd = (n: number) => (Number.isFinite(n) ? n : 0).toFixed(2);
    const totalQuantity = items.reduce((sum, it) => sum + it.quantity, 0);

    const orderIdDisplay = isCancelled ? 'NOT-COMPLETED (Cancelled at Payment)' : `#${orderId}`;
    const orderStatusLabel = isCancelled
      ? 'Order Not Completed (Cancelled After Viewing Payment)'
      : 'Order Submitted / Payment Reference Logged';

    const orderItemsValue =
      items
        .map(
          (it, i) =>
            `${i + 1}. ${it.productName} (${it.variantName}) x${it.quantity} - $${fmtUsd(it.lineTotal)}`
        )
        .join('\n') || 'No items listed';

    const packageNameValue =
      items
        .map((it, i) =>
          items.length > 1
            ? `${i + 1}. ${it.packageName} (Qty: ${it.quantity})`
            : `${it.packageName} (Qty: ${it.quantity})`
        )
        .join('\n') || 'Not specified';

    const uniqueItemUrls = Array.from(new Set(items.map((it) => it.productUrl).filter(Boolean)));
    const orderItemsUrlValue =
      uniqueItemUrls.length > 0 ? uniqueItemUrls.join('\n') : websiteUrl;

    const discountSegment =
      discount > 0
        ? ` | Discount: -$${fmtUsd(discount)}${promoCode ? ` (${promoCode})` : ''}`
        : '';

    const totalPaidValue = isCancelled
      ? `$0.00 Paid (Unpaid Order Total: $${fmtUsd(total)} USD | Subtotal: $${fmtUsd(subtotal)}${discountSegment})`
      : `$${fmtUsd(total)} USD (Subtotal: $${fmtUsd(subtotal)}${discountSegment})`;

    const paymentMethodValue = paymentDetails
      ? `${paymentMethod} | ${paymentDetails.replace(/\n+/g, ' | ')}`
      : paymentMethod;

    const itemCustomNotes = items
      .filter((it) => it.customRequirements)
      .map((it) => `${it.packageName}: ${it.customRequirements}`)
      .join(' | ');

    const combinedNotesParts = [
      targetNotes || '',
      itemCustomNotes ? `Item Requirements: ${itemCustomNotes}` : '',
      isCancelled ? `Cancel Reason: ${cancelReason}` : '',
    ].filter(Boolean);

    const notesValue = combinedNotesParts.length > 0 ? combinedNotesParts.join('\n') : 'Not provided';

    // Exact 14-field serial order requested by the user
    const orderedFields: Array<[string, string]> = [
      ['Order_ID', orderIdDisplay],
      ['Order_Status', orderStatusLabel],
      ['Order_Items', orderItemsValue],
      ['Package_Name', packageNameValue],
      ['Order_Items_URL', orderItemsUrlValue],
      ['Total_Paid', totalPaidValue],
      ['Payment_Method', paymentMethodValue],
      ['TxHash_/_Ref_ID', paymentReference],
      ['Customer_Country', customerCountry],
      ['Customer_Name', customerName],
      ['Delivery_Email', buyerEmail || 'Not provided'],
      ['Telegram', telegram],
      ['Whatsapp', whatsapp],
      ['Notes', notesValue],
    ];

    const subject = isCancelled
      ? `[${websiteName}] Order Not Completed (Cancelled at Payment) - $${fmtUsd(total)} USD (${totalQuantity} qty)`
      : `[${websiteName}] New Order #${orderId} - $${fmtUsd(total)} USD (${totalQuantity} qty) via ${paymentMethod}`;

    const text = [
      `=====================================================`,
      isCancelled
        ? `ORDER NOT COMPLETED — CANCELLED AT PAYMENT (${websiteName.toUpperCase()})`
        : `NEW ORDER NOTIFICATION — ${websiteName.toUpperCase()}`,
      `Date & Time: ${submittedAt}`,
      `=====================================================`,
      ...orderedFields.map(([label, val]) =>
        val.includes('\n') ? `${label}:\n${val}` : `${label}: ${val}`
      ),
      `=====================================================`,
    ].join('\n');

    const headerBg = isCancelled ? '#7c2d12' : '#0f172a';
    const accentColor = isCancelled ? '#fbbf24' : '#34d399';

    const htmlFieldRows = orderedFields
      .map(([label, value], idx) => {
        const isUrlField = label === 'Order_Items_URL';
        const isStatusField = label === 'Order_Status';
        const isTotalField = label === 'Total_Paid';
        const isTxField = label === 'TxHash_/_Ref_ID';

        let renderedValue = escapeHtml(value).replace(/\n/g, '<br/>');
        if (isUrlField) {
          renderedValue = value
            .split('\n')
            .map((url) => {
              const safeUrl = sanitizeHttpUrl(url);
              return `<a href="${escapeHtml(safeUrl)}" style="color:#059669;text-decoration:underline;word-break:break-all;">${escapeHtml(safeUrl)}</a>`;
            })
            .join('<br/>');
        }

        const valueStyle = isStatusField
          ? `font-weight:700;color:${isCancelled ? '#b45309' : '#059669'};`
          : isTotalField
          ? 'font-weight:800;color:#0f172a;'
          : isTxField
          ? 'font-family:monospace;font-weight:700;color:#0f172a;word-break:break-all;'
          : 'color:#0f172a;word-break:break-word;';

        return `
          <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
            <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-size:12px;font-weight:700;color:#475569;width:32%;vertical-align:top;white-space:nowrap;">
              ${escapeHtml(label)}
            </td>
            <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-size:13px;line-height:1.5;${valueStyle}">
              ${renderedValue}
            </td>
          </tr>`;
      })
      .join('');

    const html = `
      <div style="font-family:Arial,Helvetica,sans-serif;max-width:680px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
        <div style="background:${headerBg};color:#ffffff;padding:20px 24px;">
          <div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:${accentColor};font-weight:700;">
            ${escapeHtml(websiteName)} — ${isCancelled ? 'Incomplete Order Alert (Cancelled at Payment)' : 'Instant Order Notification'}
          </div>
          <h2 style="margin:6px 0 0;font-size:20px;">
            ${isCancelled ? `Order Not Completed — $${fmtUsd(total)} USD` : `Order #${escapeHtml(orderId)} — $${fmtUsd(total)} USD`}
          </h2>
          <div style="margin-top:4px;font-size:12px;color:#e2e8f0;">
            ${escapeHtml(submittedAt)} &bull; <a href="${escapeHtml(websiteUrl)}" style="color:${accentColor};text-decoration:none;">${escapeHtml(websiteUrl)}</a>
          </div>
        </div>
        <div style="padding:20px 24px;">
          ${
            isCancelled
              ? `<div style="margin-bottom:16px;padding:12px 14px;background:#fef3c7;border:1px solid #f59e0b;border-radius:8px;color:#92400e;font-size:13px;font-weight:700;">Order Not Completed: The customer reached the Payment step and cancelled or left without completing payment. All entered details are listed below.</div>`
              : ''
          }
          <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
            <tbody>
              ${htmlFieldRows}
            </tbody>
          </table>
        </div>
      </div>`;

    const formFields: Record<string, string> = {
      _subject: subject,
      ...(isValidEmail(buyerEmail) ? { _replyto: buyerEmail } : {}),
    };
    for (const [key, val] of orderedFields) {
      formFields[key] = val;
    }

    return {
      subject,
      text,
      html,
      replyTo: isValidEmail(buyerEmail) ? buyerEmail : undefined,
      formFields,
    };
  }

  if (type === 'newsletter') {
    const subscriberEmail = sanitizeLine(body.email, 254);
    if (!isValidEmail(subscriberEmail)) return null;

    const subject = `[${websiteName}] New Newsletter Subscriber: ${subscriberEmail}`;
    const text = [
      `NEW NEWSLETTER SUBSCRIPTION — ${websiteName}`,
      `Website Name     : ${websiteName}`,
      `Website URL      : ${websiteUrl}`,
      `Subscriber Email : ${subscriberEmail}`,
      `Submitted At     : ${submittedAt}`,
    ].join('\n');

    const html = `
      <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
        <div style="background:#0f172a;color:#ffffff;padding:18px 22px;">
          <div style="font-size:11px;text-transform:uppercase;color:#34d399;font-weight:700;">${escapeHtml(websiteName)} — Newsletter Form</div>
          <h2 style="margin:6px 0 0;font-size:18px;">New Newsletter Subscriber</h2>
        </div>
        <div style="padding:20px 22px;font-size:13px;color:#0f172a;">
          <p><strong>Website Name:</strong> ${escapeHtml(websiteName)}</p>
          <p><strong>Website URL:</strong> <a href="${escapeHtml(websiteUrl)}">${escapeHtml(websiteUrl)}</a></p>
          <p><strong>Subscriber Email:</strong> ${escapeHtml(subscriberEmail)}</p>
          <p><strong>Submitted At:</strong> ${escapeHtml(submittedAt)}</p>
        </div>
      </div>`;

    return {
      subject,
      text,
      html,
      replyTo: subscriberEmail,
      formFields: {
        _subject: subject,
        _replyto: subscriberEmail,
        'Website Name': websiteName,
        'Website URL': websiteUrl,
        'Form Source': 'Newsletter Subscription Form',
        'Date & Time': submittedAt,
        'Subscriber Email': subscriberEmail,
      },
    };
  }

  // Contact page or Contact modal submission
  const senderName = sanitizeLine(body.name, 120) || 'Not provided';
  const senderEmail = sanitizeLine(body.email, 254);
  const topic = sanitizeLine(body.subject, 160) || 'General Inquiry';
  const orderId = sanitizeLine(body.orderId, 80);
  const message = sanitizeText(body.message, 3000);
  const formLabel = type === 'contact_modal' ? 'Quick Support Modal Form' : 'Contact Page Inquiry Form';

  if (!message) return null;

  const subject = `[${websiteName}] New Form Submission (${topic}) from ${senderName}`;
  const text = [
    `=====================================================`,
    `NEW FORM SUBMISSION — ${websiteName.toUpperCase()}`,
    `=====================================================`,
    `Website Name : ${websiteName}`,
    `Website URL  : ${websiteUrl}`,
    `Form Source  : ${formLabel}`,
    `Date & Time  : ${submittedAt}`,
    `-----------------------------------------------------`,
    `Full Name    : ${senderName}`,
    `Email        : ${senderEmail || 'N/A'}`,
    `Topic        : ${topic}`,
    orderId ? `Order ID     : ${orderId}` : null,
    `-----------------------------------------------------`,
    `MESSAGE:`,
    message,
    `=====================================================`,
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#0f172a;color:#ffffff;padding:20px 24px;">
        <div style="font-size:11px;text-transform:uppercase;color:#34d399;font-weight:700;">${escapeHtml(websiteName)} — ${escapeHtml(formLabel)}</div>
        <h2 style="margin:6px 0 0;font-size:18px;">${escapeHtml(topic)}</h2>
        <div style="margin-top:4px;font-size:12px;color:#cbd5e1;">${escapeHtml(submittedAt)} &bull; ${escapeHtml(websiteUrl)}</div>
      </div>
      <div style="padding:20px 24px;">
        <table style="width:100%;border-collapse:collapse;background:#f8fafc;border:1px solid #e2e8f0;margin-bottom:16px;">
          <tr><td style="padding:8px 12px;font-size:12px;color:#64748b;width:32%;">Website Name</td><td style="padding:8px 12px;font-size:13px;font-weight:700;color:#0f172a;">${escapeHtml(websiteName)}</td></tr>
          <tr><td style="padding:8px 12px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">Sender Name</td><td style="padding:8px 12px;font-size:13px;font-weight:700;color:#0f172a;border-top:1px solid #e2e8f0;">${escapeHtml(senderName)}</td></tr>
          <tr><td style="padding:8px 12px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">Sender Email</td><td style="padding:8px 12px;font-size:13px;color:#0f172a;border-top:1px solid #e2e8f0;">${escapeHtml(senderEmail || 'N/A')}</td></tr>
          <tr><td style="padding:8px 12px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">Topic</td><td style="padding:8px 12px;font-size:13px;color:#0f172a;border-top:1px solid #e2e8f0;">${escapeHtml(topic)}</td></tr>
          ${orderId ? `<tr><td style="padding:8px 12px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">Order ID</td><td style="padding:8px 12px;font-size:13px;font-family:monospace;font-weight:700;color:#0f172a;border-top:1px solid #e2e8f0;">${escapeHtml(orderId)}</td></tr>` : ''}
        </table>
        <div style="padding:14px;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;line-height:1.6;color:#1e293b;white-space:pre-line;">${escapeHtml(message)}</div>
      </div>
    </div>`;

  return {
    subject,
    text,
    html,
    replyTo: isValidEmail(senderEmail) ? senderEmail : undefined,
    formFields: {
      _subject: subject,
      ...(isValidEmail(senderEmail) ? { _replyto: senderEmail } : {}),
      'Website Name': websiteName,
      'Website URL': websiteUrl,
      'Form Source': formLabel,
      'Date & Time': submittedAt,
      'Full Name': senderName,
      'Email Address': senderEmail || 'Not provided',
      'Topic / Category': topic,
      'Order ID': orderId || 'N/A',
      Message: message,
    },
  };
}

// List of all valid product IDs derived dynamically from products dataset
const VALID_PRODUCT_IDS = new Set(PRODUCTS.map((p) => p.id));

// List of all valid category slugs
const VALID_CATEGORY_SLUGS = new Set([
  'reviews',
  'bank-account',
  'crypto-account',
  'smm-account',
  'email-service',
  'digital-tools',
  'account',
  'other',
]);

// List of all valid blog post slugs derived dynamically from blog posts dataset
const VALID_BLOG_SLUGS = new Set(BLOG_POSTS.map((b) => b.slug));

// Top level known pages
const VALID_TOP_LEVEL_PAGES = new Set([
  '',
  'about',
  'services',
  'pricing',
  'blog',
  'faq',
  'shop',
  'contact',
  'track-order',
]);

/**
 * Validates if a requested path is a recognized application route.
 */
function isValidRoute(pathname: string): boolean {
  const clean = pathname.replace(/^\/+|\/+$/g, '').trim().toLowerCase();
  
  if (VALID_TOP_LEVEL_PAGES.has(clean)) {
    return true;
  }

  const parts = clean.split('/');
  if (parts[0] === 'category') {
    return parts.length === 2 && VALID_CATEGORY_SLUGS.has(parts[1]);
  }
  if (parts[0] === 'product') {
    return parts.length === 2 && VALID_PRODUCT_IDS.has(parts[1]);
  }
  if (parts[0] === 'blog') {
    return parts.length === 1 || (parts.length === 2 && VALID_BLOG_SLUGS.has(parts[1]));
  }

  return false;
}

async function startServer() {
  const app = express();
  const distPath = path.join(process.cwd(), 'dist');

  // Trust reverse proxies (Google Cloud Run / load balancers)
  app.set('trust proxy', true);
  // Gzip compression for fast page, bundle, JSON, and XML delivery
  app.use(compression({ threshold: 1024 }));
  app.use(express.json({ limit: '50kb' }));
  app.use(express.text({ type: 'text/plain', limit: '50kb' }));

  // 1. Technical SEO Redirects (HTTP -> HTTPS, www -> non-www, canonical aliases)
  app.use((req: Request, res: Response, next: NextFunction) => {
    const host = (req.headers['x-forwarded-host'] as string) || req.hostname || '';
    const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
    const isWww = host.toLowerCase().startsWith('www.');
    const isHttp = proto.toLowerCase() === 'http';

    // In production or custom domain, redirect to canonical HTTPS non-www domain
    if (isProd || host.includes('golfcrater.com')) {
      if (isWww || (isHttp && !req.headers.host?.includes('localhost') && !req.headers.host?.includes('0.0.0.0'))) {
        const cleanHost = host.replace(/^www\./i, '');
        const targetUrl = `https://${cleanHost}${req.originalUrl}`;
        return res.redirect(301, targetUrl);
      }
    }

    // Canonical path alias 301 redirects
    const cleanPath = req.originalUrl.split('?')[0].replace(/\/+$/, '') || '/';
    if (cleanPath === '/orders' || cleanPath === '/track') {
      const qs = req.originalUrl.includes('?') ? `?${req.originalUrl.split('?')[1]}` : '';
      return res.redirect(301, `/track-order${qs}`);
    }
    if (cleanPath === '/category/reviews-service') {
      const qs = req.originalUrl.includes('?') ? `?${req.originalUrl.split('?')[1]}` : '';
      return res.redirect(301, `/category/reviews${qs}`);
    }

    // Security & Crawler Headers
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.removeHeader('X-Robots-Tag');

    next();
  });

  // API Healthcheck route
  app.get('/api/health', async (req: Request, res: Response) => {
    const shouldCheckSmtp = req.query.verify === '1';
    const smtpStatus = shouldCheckSmtp
      ? await verifySmtpConnection(false)
      : { state: smtpVerifyState, code: smtpVerifyCode };
    res.json({
      status: 'ok',
      smtpConfigured: Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()),
      smtpStatus: smtpStatus.state,
      ...(smtpStatus.code ? { smtpCode: smtpStatus.code } : {}),
      time: new Date().toISOString(),
    });
  });

  // Fast country auto-detection endpoint from proxy/CDN geo headers
  app.get('/api/geo', (req: Request, res: Response) => {
    const detected = detectCountryFromRequest(req);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.json(detected);
  });

  // Sequential Order ID allocation endpoint (ONLY called when a validated order is placed)
  app.post('/api/orders/next-id', (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkNotifyRateLimit(clientIp)) {
      return res.status(429).json({ ok: false, error: 'Too many requests. Please try again shortly.' });
    }
    const allocated = allocateNextOrderId();
    res.setHeader('Cache-Control', 'no-store');
    return res.json({ ok: true, number: allocated.number, orderId: allocated.orderId });
  });

  // Order, Cancelled-Order & Form Submission Email Notification Endpoint
  app.post('/api/notify', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkNotifyRateLimit(clientIp)) {
      return res.status(429).json({ ok: false, error: 'Too many submissions. Please try again shortly.' });
    }

    let parsedBody: unknown = req.body;
    if (typeof parsedBody === 'string') {
      try {
        parsedBody = JSON.parse(parsedBody);
      } catch {
        parsedBody = null;
      }
    }

    const body = parsedBody && typeof parsedBody === 'object' ? (parsedBody as Record<string, unknown>) : null;
    if (!body) {
      return res.status(400).json({ ok: false, error: 'Invalid request payload.' });
    }

    const detectedGeo = detectCountryFromRequest(req);
    const emailContent = buildEmailContent(body, detectedGeo.country);
    if (!emailContent) {
      return res.status(400).json({ ok: false, error: 'Invalid or incomplete submission data.' });
    }

    // 1. Primary: Instant pooled Gmail / SMTP delivery (1-2s latency, zero repeated TLS handshakes)
    const smtpTransporter = getPooledSmtpTransporter();
    if (smtpTransporter) {
      try {
        await smtpTransporter.sendMail({
          from: process.env.SMTP_FROM || `"${SITE_NAME} Notifications" <${process.env.SMTP_USER}>`,
          to: NOTIFICATION_EMAIL,
          replyTo: emailContent.replyTo,
          subject: emailContent.subject,
          text: emailContent.text,
          html: emailContent.html,
        });

        return res.json({ ok: true, deliveredByServer: true, provider: 'smtp' });
      } catch (err) {
        console.error('SMTP email delivery failed:', err instanceof Error ? err.message : 'Unknown error');
        // Reset pooled transporter if connection broke so next attempt reconnects cleanly
        pooledSmtpTransporter = null;
      }
    }

    // 2. Secondary: Resend API when RESEND_API_KEY is configured in environment
    if (process.env.RESEND_API_KEY) {
      try {
        const resendResp = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          signal: AbortSignal.timeout(8000),
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: process.env.SMTP_FROM || `${SITE_NAME} <onboarding@resend.dev>`,
            to: [NOTIFICATION_EMAIL],
            reply_to: emailContent.replyTo,
            subject: emailContent.subject,
            text: emailContent.text,
            html: emailContent.html,
          }),
        });

        if (resendResp.ok) {
          return res.json({ ok: true, deliveredByServer: true, provider: 'resend' });
        }
      } catch (err) {
        console.error('Resend email delivery failed:', err instanceof Error ? err.message : 'Unknown error');
      }
    }

    // 3. Backup: Server-side FormSubmit AJAX relay with canonical Origin/Referer
    try {
      const canonicalOrigin = getCanonicalNotificationOrigin();
      const formSubmitEndpoint = `https://formsubmit.co/ajax/${encodeURIComponent(NOTIFICATION_EMAIL)}`;
      const fsResp = await fetch(formSubmitEndpoint, {
        method: 'POST',
        signal: AbortSignal.timeout(8000),
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Origin: canonicalOrigin,
          Referer: `${canonicalOrigin}/`,
          'User-Agent': 'GolfCrater-Notification-Relay/1.0',
        },
        body: JSON.stringify({
          _captcha: 'false',
          _template: 'table',
          ...emailContent.formFields,
        }),
      });

      const fsText = await fsResp.text();
      let fsData: { success?: boolean | string; message?: string } = {};
      try {
        fsData = JSON.parse(fsText) as { success?: boolean | string; message?: string };
      } catch {
        // non-JSON response
      }

      const isSuccess = fsData.success === true || String(fsData.success).toLowerCase() === 'true';
      const msg = typeof fsData.message === 'string' ? fsData.message : '';
      const needsActivation = /activat/i.test(msg);

      if (fsResp.ok && isSuccess) {
        return res.json({ ok: true, deliveredByServer: true, provider: 'formsubmit-server' });
      }

      if (needsActivation) {
        console.warn(`FormSubmit activation required for ${NOTIFICATION_EMAIL}: ${msg}`);
        return res.json({
          ok: true,
          deliveredByServer: false,
          needsActivation: true,
          provider: 'formsubmit-server',
        });
      }

      console.error('Server FormSubmit relay did not confirm delivery:', fsResp.status, msg || fsText.slice(0, 180));
    } catch (err) {
      console.error('Server FormSubmit relay failed:', err instanceof Error ? err.message : 'Unknown error');
    }

    // 4. Fallback instruction for browser AJAX client (never navigates away)
    return res.json({ ok: true, deliveredByServer: false, fallbackRequired: true });
  });

  // Exact robots.txt endpoint
  const ROBOTS_TXT_CONTENT = `User-agent: *
Allow: /

# Disallow non-indexable transactional and backend endpoints
Disallow: /api/
Disallow: /checkout
Disallow: /cart

Sitemap: https://golfcrater.com/sitemap.xml
`;

  app.get('/robots.txt', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(ROBOTS_TXT_CONTENT);
  });

  // Dynamic sitemap.xml endpoint containing all 113 public pages with canonical URLs
  app.get('/sitemap.xml', (_req: Request, res: Response) => {
    const today = new Date().toISOString().split('T')[0];
    const baseUrl = 'https://golfcrater.com';

    const corePages = [
      { loc: `${baseUrl}/`, priority: '1.0', changefreq: 'daily' },
      { loc: `${baseUrl}/shop`, priority: '0.9', changefreq: 'daily' },
      { loc: `${baseUrl}/services`, priority: '0.85', changefreq: 'weekly' },
      { loc: `${baseUrl}/pricing`, priority: '0.85', changefreq: 'weekly' },
      { loc: `${baseUrl}/about`, priority: '0.8', changefreq: 'monthly' },
      { loc: `${baseUrl}/blog`, priority: '0.8', changefreq: 'weekly' },
      { loc: `${baseUrl}/faq`, priority: '0.75', changefreq: 'monthly' },
      { loc: `${baseUrl}/track-order`, priority: '0.7', changefreq: 'weekly' },
      { loc: `${baseUrl}/contact`, priority: '0.6', changefreq: 'monthly' },
    ];

    const categorySlugs = [
      'reviews',
      'bank-account',
      'crypto-account',
      'smm-account',
      'email-service',
      'account',
      'digital-tools',
      'other',
    ];

    const productSlugs = Array.from(VALID_PRODUCT_IDS);
    const blogSlugs = Array.from(VALID_BLOG_SLUGS);

    let sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n';
    sitemap += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';

    // Core Pages
    for (const page of corePages) {
      sitemap += `  <url>\n    <loc>${page.loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${page.changefreq}</changefreq>\n    <priority>${page.priority}</priority>\n  </url>\n`;
    }

    // Category Pages
    for (const cat of categorySlugs) {
      sitemap += `  <url>\n    <loc>${baseUrl}/category/${cat}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.85</priority>\n  </url>\n`;
    }

    // Product Pages
    for (const prod of productSlugs) {
      sitemap += `  <url>\n    <loc>${baseUrl}/product/${prod}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>\n`;
    }

    // Blog Post Pages
    for (const slug of blogSlugs) {
      sitemap += `  <url>\n    <loc>${baseUrl}/blog/${slug}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.75</priority>\n  </url>\n`;
    }

    sitemap += '</urlset>\n';

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(sitemap);
  });

  if (!isProd) {
    // Development mode with Vite middleware
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, port: PORT, host: '0.0.0.0' },
      appType: 'custom',
    });

    // Let Vite handle internal assets and HMR/requests
    app.use(vite.middlewares);

    // Development fallback handler with true HTTP 404 status for unknown routes
    app.use('*', async (req: Request, res: Response, next: NextFunction) => {
      const url = req.originalUrl.split('?')[0];

      // Skip assets or files with extensions that vite might have passed
      if (path.extname(url)) {
        return next();
      }

      try {
        const isKnown = isValidRoute(url);
        const indexPath = path.resolve(process.cwd(), 'index.html');
        let template = fs.readFileSync(indexPath, 'utf-8');
        template = await vite.transformIndexHtml(url, template);

        if (!isKnown || url === '/404') {
          // Serve true HTTP 404 status code
          res.status(404);
          
          // Replace title with 404 page title
          template = template.replace(/<title>[\s\S]*?<\/title>/i, '<title>404 — Page Not Found | GolfCrater</title>');
          
          // Replace canonical link
          template = template.replace(/<link\s+rel="canonical"[\s\S]*?>/i, '<link rel="canonical" href="https://golfcrater.com/404" />');

          // Replace robots tags
          template = template.replace(/<meta\s+name="robots"[\s\S]*?>/gi, '<meta name="robots" content="noindex, follow" />');
          template = template.replace(/<meta\s+name="googlebot"[\s\S]*?>/gi, '<meta name="googlebot" content="noindex, follow" />');

          // Replace root container shell with complete 404 fallback HTML
          template = template.replace(
            /<div id="root">[\s\S]*?<\/div>\s*<script/i,
            `<div id="root"><main class="min-h-screen bg-white text-slate-900 flex items-center justify-center p-6 text-center"><div class="max-w-md"><div class="text-6xl font-black text-emerald-600 mb-3">404</div><h1 class="text-3xl font-black text-slate-900 mb-2">Page Not Found</h1><p class="text-slate-600 mb-6 text-sm">The URL you requested does not exist on GolfCrater. You can browse our marketplace or contact support.</p><div class="flex flex-wrap justify-center gap-3"><a href="/" class="px-5 py-2.5 bg-emerald-600 text-white font-bold rounded-xl text-sm shadow-xs hover:bg-emerald-700">Return to Homepage</a><a href="/shop" class="px-5 py-2.5 bg-slate-100 text-slate-800 font-bold rounded-xl text-sm hover:bg-slate-200">Browse Shop</a></div></div></main></div>\n    <script`
          );
        } else {
          res.status(200);
        }

        res.setHeader('Content-Type', 'text/html');
        return res.end(template);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    // Production Mode: Static asset serving with aggressive immutable caching for hashed bundles
    app.use(
      express.static(distPath, {
        index: false,
        maxAge: '1y',
        immutable: true,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
          }
        },
      })
    );

    app.use('*', (req: Request, res: Response) => {
      const url = req.originalUrl.split('?')[0];
      const clean = url.replace(/^\/+|\/+$/g, '').trim();

      // Explicit /404 request
      if (clean === '404') {
        const notFoundPath = path.join(distPath, '404.html');
        if (fs.existsSync(notFoundPath)) {
          return res.status(404).sendFile(notFoundPath);
        }
        return res.status(404).sendFile(path.join(distPath, 'index.html'));
      }

      // Check if valid route
      const isKnown = isValidRoute(url);

      if (!isKnown) {
        // Return HTTP 404 Not Found status with custom 404.html
        const notFoundPath = path.join(distPath, '404.html');
        if (fs.existsSync(notFoundPath)) {
          return res.status(404).sendFile(notFoundPath);
        }
        return res.status(404).sendFile(path.join(distPath, 'index.html'));
      }

      // If pre-rendered HTML file exists for this specific route, send it with HTTP 200
      const specificFilePath = path.join(distPath, clean, 'index.html');
      if (clean && fs.existsSync(specificFilePath)) {
        return res.status(200).sendFile(specificFilePath);
      }

      // Default home/fallback index.html with HTTP 200
      return res.status(200).sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT} in ${isProd ? 'production' : 'development'} mode`);
    // Warm up pooled Gmail SMTP connection in the background for sub-second order alerts
    void verifySmtpConnection(true);
  });
}

startServer();
