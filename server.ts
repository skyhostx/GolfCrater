import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import nodemailer from 'nodemailer';
import { PRODUCTS } from './src/data/products';
import { BLOG_POSTS } from './src/data/blogPostsData';

const PORT = 3000;
const isProd = process.env.NODE_ENV === 'production';
const NOTIFICATION_EMAIL = process.env.NOTIFICATION_EMAIL || 'onlinespay247@gmail.com';
const SITE_NAME = 'GolfCrater';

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
  productName: string;
  variantName: string;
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

function buildEmailContent(body: Record<string, unknown>): {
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
    const buyerEmail = sanitizeLine(body.buyerEmail, 254);
    const contactHandle = sanitizeLine(body.contactHandle, 120) || 'Not provided';
    const targetNotes = sanitizeText(body.targetNotes, 600);
    const cancelReason =
      sanitizeLine(body.cancelReason, 200) ||
      'Customer cancelled / closed checkout before completing payment';
    const paymentMethod = sanitizeLine(body.paymentMethod, 80) || 'Not selected';
    const paymentDetails = sanitizeText(body.paymentDetails, 600) || 'Payment not completed';
    const paymentReference = sanitizeLine(body.paymentReference, 300) || (isCancelled ? 'Not paid / Not entered' : 'N/A');
    const deliveryEta = sanitizeLine(body.deliveryEta, 120) || (isCancelled ? 'Not applicable (Order Incomplete)' : '1 - 3 Hours');
    const promoCode = sanitizeLine(body.promoCode, 60);
    const subtotal = Number(body.subtotal) || 0;
    const discount = Number(body.discount) || 0;
    const total = Number(body.total) || 0;

    const rawItems = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
    const items: NotifyOrderItem[] = rawItems.map((raw) => {
      const it = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
      const qty = Math.max(1, Math.min(9999, Math.floor(Number(it.quantity) || 1)));
      const unitPrice = Math.max(0, Number(it.unitPrice) || 0);
      const lineTotal = Math.max(0, Number(it.lineTotal) || unitPrice * qty);
      return {
        productName: sanitizeLine(it.productName, 180) || 'Digital Service',
        variantName: sanitizeLine(it.variantName, 180) || 'Standard',
        category: sanitizeLine(it.category, 80),
        quantity: qty,
        unitPrice,
        lineTotal,
        customRequirements: sanitizeText(it.customRequirements, 500),
      };
    });

    const fmtUsd = (n: number) => (Number.isFinite(n) ? n : 0).toFixed(2);
    const totalQuantity = items.reduce((sum, it) => sum + it.quantity, 0);
    const orderStatusLabel = isCancelled
      ? 'অর্ডারটি সম্পন্ন হয়নি (Order Incomplete / Cancelled Before Payment)'
      : 'Order Submitted / Payment Reference Logged';
    const subject = isCancelled
      ? `[${websiteName}] অর্ডারটি সম্পন্ন হয়নি (Cancelled Order) - $${fmtUsd(total)} USD (${totalQuantity} qty)`
      : `[${websiteName}] New Order #${orderId} - $${fmtUsd(total)} USD (${totalQuantity} qty) via ${paymentMethod}`;

    const textItems = items
      .map(
        (it, i) =>
          `${i + 1}. ${it.productName} — ${it.variantName}` +
          (it.category ? ` [${it.category}]` : '') +
          `\n   Quantity: ${it.quantity} | Unit Price: $${fmtUsd(it.unitPrice)} | Line Total: $${fmtUsd(it.lineTotal)}` +
          (it.customRequirements ? `\n   Custom Requirements: ${it.customRequirements}` : '')
      )
      .join('\n\n');

    const text = [
      `=====================================================`,
      isCancelled
        ? `অর্ডারটি সম্পন্ন হয়নি — INCOMPLETE / CANCELLED ORDER (${websiteName.toUpperCase()})`
        : `NEW ORDER SUMMARY — ${websiteName.toUpperCase()}`,
      `=====================================================`,
      `Order Status     : ${orderStatusLabel}`,
      isCancelled ? `Cancel Reason    : ${cancelReason}` : null,
      `Website Name     : ${websiteName}`,
      `Website URL      : ${websiteUrl}`,
      `Order ID         : ${isCancelled ? 'Not Completed (Cancelled)' : `#${orderId}`}`,
      `Date & Time      : ${submittedAt}`,
      `-----------------------------------------------------`,
      `CUSTOMER DETAILS`,
      `Buyer Email      : ${buyerEmail || 'Not provided'}`,
      `Telegram/WhatsApp: ${contactHandle}`,
      `Order Notes/Link : ${targetNotes || 'Not provided'}`,
      `-----------------------------------------------------`,
      `ORDER ITEMS (Total Quantity: ${totalQuantity})`,
      textItems || 'No items listed',
      `-----------------------------------------------------`,
      `PAYMENT SUMMARY`,
      `Payment Method   : ${paymentMethod}`,
      `Payment Details  : ${paymentDetails}`,
      `Reference / TxID : ${paymentReference}`,
      `Subtotal         : $${fmtUsd(subtotal)} USD`,
      discount > 0 ? `Discount         : -$${fmtUsd(discount)} USD${promoCode ? ` (${promoCode})` : ''}` : null,
      `Grand Total      : $${fmtUsd(total)} USD`,
      !isCancelled ? `Delivery SLA     : ${deliveryEta}` : null,
      `=====================================================`,
    ]
      .filter(Boolean)
      .join('\n');

    const htmlItemRows = items
      .map(
        (it, i) => `
          <tr>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;">
              <strong>${i + 1}. ${escapeHtml(it.productName)}</strong><br/>
              <span style="color:#475569;font-size:12px;">Variant: ${escapeHtml(it.variantName)}</span>
              ${it.category ? `<br/><span style="color:#64748b;font-size:11px;">Category: ${escapeHtml(it.category)}</span>` : ''}
              ${it.customRequirements ? `<br/><span style="color:#0f766e;font-size:11px;">Note: ${escapeHtml(it.customRequirements)}</span>` : ''}
            </td>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:center;font-weight:700;font-size:13px;color:#0f172a;">${it.quantity}</td>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:right;font-size:13px;color:#334155;">$${fmtUsd(it.unitPrice)}</td>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;font-size:13px;color:${isCancelled ? '#b45309' : '#059669'};">$${fmtUsd(it.lineTotal)}</td>
          </tr>`
      )
      .join('');

    const headerBg = isCancelled ? '#7c2d12' : '#0f172a';
    const accentColor = isCancelled ? '#fbbf24' : '#34d399';
    const summaryBg = isCancelled ? '#fffbeb' : '#ecfdf5';
    const summaryBorder = isCancelled ? '#fde68a' : '#a7f3d0';
    const summaryText = isCancelled ? '#92400e' : '#064e3b';

    const html = `
      <div style="font-family:Arial,Helvetica,sans-serif;max-width:680px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
        <div style="background:${headerBg};color:#ffffff;padding:20px 24px;">
          <div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:${accentColor};font-weight:700;">${escapeHtml(websiteName)} — ${isCancelled ? 'Incomplete / Cancelled Order Alert' : 'New Order Alert'}</div>
          <h2 style="margin:6px 0 0;font-size:20px;">${isCancelled ? `অর্ডারটি সম্পন্ন হয়নি — $${fmtUsd(total)} USD` : `Order #${escapeHtml(orderId)} — $${fmtUsd(total)} USD`}</h2>
          <div style="margin-top:4px;font-size:12px;color:#e2e8f0;">${escapeHtml(submittedAt)} &bull; <a href="${escapeHtml(websiteUrl)}" style="color:${accentColor};text-decoration:none;">${escapeHtml(websiteUrl)}</a></div>
        </div>
        <div style="padding:20px 24px;">
          ${isCancelled ? `<div style="margin-bottom:16px;padding:12px 14px;background:#fef3c7;border:1px solid #f59e0b;border-radius:8px;color:#92400e;font-size:13px;font-weight:700;">⚠️ অর্ডারটি সম্পন্ন হয়নি (Order Not Completed): পেমেন্ট সম্পন্ন না করেই কাস্টমার অর্ডারটি ক্যানসেল করেছে। নিচে কাস্টমারের দেওয়া সকল তথ্য দেওয়া হলো।</div>` : ''}
          <h3 style="margin:0 0 10px;font-size:14px;color:#0f172a;text-transform:uppercase;letter-spacing:0.5px;">Customer &amp; Payment Information</h3>
          <table style="width:100%;border-collapse:collapse;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:20px;">
            <tr><td style="padding:8px 12px;font-size:12px;color:#64748b;width:36%;">Order Status</td><td style="padding:8px 12px;font-size:13px;font-weight:700;color:${isCancelled ? '#b45309' : '#059669'};">${escapeHtml(orderStatusLabel)}</td></tr>
            ${isCancelled ? `<tr><td style="padding:8px 12px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">Cancel Reason</td><td style="padding:8px 12px;font-size:13px;color:#0f172a;border-top:1px solid #e2e8f0;">${escapeHtml(cancelReason)}</td></tr>` : ''}
            <tr><td style="padding:8px 12px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">Website Name</td><td style="padding:8px 12px;font-size:13px;font-weight:700;color:#0f172a;border-top:1px solid #e2e8f0;">${escapeHtml(websiteName)}</td></tr>
            <tr><td style="padding:8px 12px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">Buyer Email</td><td style="padding:8px 12px;font-size:13px;font-weight:700;color:#0f172a;border-top:1px solid #e2e8f0;">${escapeHtml(buyerEmail || 'Not provided')}</td></tr>
            <tr><td style="padding:8px 12px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">Telegram / WhatsApp</td><td style="padding:8px 12px;font-size:13px;color:#0f172a;border-top:1px solid #e2e8f0;">${escapeHtml(contactHandle)}</td></tr>
            <tr><td style="padding:8px 12px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">Target Link / Notes</td><td style="padding:8px 12px;font-size:12px;color:#0f172a;border-top:1px solid #e2e8f0;white-space:pre-line;">${escapeHtml(targetNotes || 'Not provided')}</td></tr>
            <tr><td style="padding:8px 12px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">Payment Method</td><td style="padding:8px 12px;font-size:13px;font-weight:700;color:${isCancelled ? '#b45309' : '#059669'};border-top:1px solid #e2e8f0;">${escapeHtml(paymentMethod)}</td></tr>
            <tr><td style="padding:8px 12px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">Payment Details</td><td style="padding:8px 12px;font-size:12px;color:#0f172a;border-top:1px solid #e2e8f0;white-space:pre-line;">${escapeHtml(paymentDetails)}</td></tr>
            <tr><td style="padding:8px 12px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">Reference / TxID</td><td style="padding:8px 12px;font-size:12px;font-family:monospace;font-weight:700;color:#0f172a;border-top:1px solid #e2e8f0;word-break:break-all;">${escapeHtml(paymentReference)}</td></tr>
            <tr><td style="padding:8px 12px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">Total Quantity</td><td style="padding:8px 12px;font-size:13px;font-weight:700;color:#0f172a;border-top:1px solid #e2e8f0;">${totalQuantity} item(s)</td></tr>
          </table>

          <h3 style="margin:0 0 10px;font-size:14px;color:#0f172a;text-transform:uppercase;letter-spacing:0.5px;">${isCancelled ? 'Selected Products (Not Paid)' : 'Ordered Products'}</h3>
          <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;">
            <thead>
              <tr style="background:#f1f5f9;">
                <th style="padding:10px;text-align:left;font-size:12px;color:#475569;">Product &amp; Variant</th>
                <th style="padding:10px;text-align:center;font-size:12px;color:#475569;">Qty</th>
                <th style="padding:10px;text-align:right;font-size:12px;color:#475569;">Unit</th>
                <th style="padding:10px;text-align:right;font-size:12px;color:#475569;">Total</th>
              </tr>
            </thead>
            <tbody>${htmlItemRows}</tbody>
          </table>

          <div style="margin-top:16px;padding:14px;background:${summaryBg};border:1px solid ${summaryBorder};border-radius:8px;text-align:right;">
            <div style="font-size:12px;color:${summaryText};">Subtotal: $${fmtUsd(subtotal)} USD</div>
            ${discount > 0 ? `<div style="font-size:12px;color:${summaryText};">Discount${promoCode ? ` (${escapeHtml(promoCode)})` : ''}: -$${fmtUsd(discount)} USD</div>` : ''}
            <div style="font-size:18px;font-weight:800;color:${summaryText};margin-top:4px;">${isCancelled ? 'Order Amount (Unpaid)' : 'Grand Total'}: $${fmtUsd(total)} USD</div>
          </div>
        </div>
      </div>`;

    const formFields: Record<string, string> = {
      _subject: subject,
      ...(isValidEmail(buyerEmail) ? { _replyto: buyerEmail } : {}),
      'Order Status': orderStatusLabel,
      ...(isCancelled ? { 'Cancel Reason': cancelReason } : {}),
      'Website Name': websiteName,
      'Website URL': websiteUrl,
      'Order ID': isCancelled ? 'Not Completed (Cancelled)' : `#${orderId}`,
      'Date & Time': submittedAt,
      'Buyer Email': buyerEmail || 'Not provided',
      'Telegram / WhatsApp': contactHandle,
      'Target Link / Order Instructions': targetNotes || 'Not provided',
      'Total Quantity': `${totalQuantity} item(s)`,
      'Items (Full Details)': textItems || 'No items listed',
      Subtotal: `$${fmtUsd(subtotal)} USD`,
      Discount: discount > 0 ? `-$${fmtUsd(discount)} USD${promoCode ? ` (${promoCode})` : ''}` : '$0.00',
      [isCancelled ? 'Total Amount (Unpaid)' : 'Grand Total Paid']: `$${fmtUsd(total)} USD`,
      'Payment Method': paymentMethod,
      'Payment Details': paymentDetails,
      'Payment Reference / TxID': paymentReference,
      ...(!isCancelled ? { 'Delivery SLA': deliveryEta } : {}),
    };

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
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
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

    const emailContent = buildEmailContent(body);
    if (!emailContent) {
      return res.status(400).json({ ok: false, error: 'Invalid or incomplete submission data.' });
    }

    // 1. Primary: Direct SMTP via Nodemailer when credentials are configured in environment
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      try {
        const smtpPort = Number(process.env.SMTP_PORT || 465);
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST || 'smtp.gmail.com',
          port: smtpPort,
          secure: smtpPort === 465,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });

        await transporter.sendMail({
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
      }
    }

    // 2. Secondary: Resend API when RESEND_API_KEY is configured in environment
    if (process.env.RESEND_API_KEY) {
      try {
        const resendResp = await fetch('https://api.resend.com/emails', {
          method: 'POST',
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

    // 3. Tertiary: Server-side FormSubmit AJAX relay with fixed canonical Origin/Referer
    // (Bypasses browser CORS, adblockers, iframe referrer stripping, and tab-close aborts)
    try {
      const canonicalOrigin = getCanonicalNotificationOrigin();
      const formSubmitEndpoint = `https://formsubmit.co/ajax/${encodeURIComponent(NOTIFICATION_EMAIL)}`;
      const fsResp = await fetch(formSubmitEndpoint, {
        method: 'POST',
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

    // 4. Fallback instruction for browser client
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
  });
}

startServer();
