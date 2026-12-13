export const PROMO_CODE = 'GOLF20';
export const ACCEPTED_PROMO_CODES = ['GOLF20', 'GOLF10'] as const;

export const AUTO_DISCOUNT_MIN_SUBTOTAL = 50; // Orders <= $50 get 0% discount
export const PROMO_MIN_SUBTOTAL = 500; // Promo code works strictly on orders > $500
export const MAX_AUTO_DISCOUNT_PERCENT = 3; // Automatic discount never exceeds 3%
export const PROMO_DISCOUNT_PERCENT = 10; // Promo code gives 10% off on orders > $500

export type DiscountSource = 'none' | 'auto' | 'promo';
export type PromoStatus = 'idle' | 'applied' | 'ineligible' | 'invalid';

export interface OrderDiscountBreakdown {
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  total: number;
  source: DiscountSource;
  appliedPromoCode: string;
  promoStatus: PromoStatus;
  promoMessage: string;
  nextTierHint: string;
  isPromoEligible: boolean;
}

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatUsd(amount: number): string {
  return roundCurrency(Number(amount) || 0).toFixed(2);
}

export function isValidPromoCode(code: string): boolean {
  const normalized = code.trim().toUpperCase();
  return (ACCEPTED_PROMO_CODES as readonly string[]).includes(normalized);
}

/**
 * Automatic discount schedule:
 * - Subtotal <= $50: 0% (no discount)
 * - $50 < Subtotal <= $150: 1%
 * - $150 < Subtotal <= $300: 2%
 * - Subtotal > $300: 3% (hard-capped at 3% max automatic discount)
 */
export function getAutomaticDiscountPercent(subtotal: number): number {
  const cleanSubtotal = roundCurrency(Math.max(0, subtotal));
  if (cleanSubtotal <= AUTO_DISCOUNT_MIN_SUBTOTAL) return 0;
  if (cleanSubtotal <= 150) return 1;
  if (cleanSubtotal <= 300) return 2;
  return MAX_AUTO_DISCOUNT_PERCENT;
}

export function calculateOrderDiscount(
  rawSubtotal: number,
  promoCodeInput = ''
): OrderDiscountBreakdown {
  const subtotal = roundCurrency(Math.max(0, Number(rawSubtotal) || 0));
  const normalizedCode = promoCodeInput.trim().toUpperCase();
  const hasCodeInput = normalizedCode.length > 0;
  const codeIsValid = hasCodeInput && isValidPromoCode(normalizedCode);
  const isPromoEligible = subtotal > PROMO_MIN_SUBTOTAL;

  const autoPercent = getAutomaticDiscountPercent(subtotal);

  let discountPercent = autoPercent;
  let source: DiscountSource = autoPercent > 0 ? 'auto' : 'none';
  let appliedPromoCode = '';
  let promoStatus: PromoStatus = 'idle';
  let promoMessage = '';

  if (hasCodeInput) {
    if (!codeIsValid) {
      promoStatus = 'invalid';
      promoMessage = `Invalid promo code. Use ${PROMO_CODE} on orders over $${PROMO_MIN_SUBTOTAL} for ${PROMO_DISCOUNT_PERCENT}% off.`;
    } else if (!isPromoEligible) {
      promoStatus = 'ineligible';
      const remainingToQualify = roundCurrency(Math.max(0.01, PROMO_MIN_SUBTOTAL + 0.01 - subtotal));
      promoMessage = `Promo code ${normalizedCode} only works on orders over $${PROMO_MIN_SUBTOTAL}. Add $${formatUsd(remainingToQualify)} more to unlock ${PROMO_DISCOUNT_PERCENT}% off.`;
    } else {
      discountPercent = PROMO_DISCOUNT_PERCENT;
      source = 'promo';
      appliedPromoCode = normalizedCode;
      promoStatus = 'applied';
      promoMessage = `${normalizedCode} applied — ${PROMO_DISCOUNT_PERCENT}% off your order over $${PROMO_MIN_SUBTOTAL}.`;
    }
  }

  const discountAmount = roundCurrency((subtotal * discountPercent) / 100);
  const total = roundCurrency(Math.max(0, subtotal - discountAmount));

  let nextTierHint = '';
  if (subtotal <= AUTO_DISCOUNT_MIN_SUBTOTAL) {
    const needed = roundCurrency(Math.max(0.01, AUTO_DISCOUNT_MIN_SUBTOTAL + 0.01 - subtotal));
    nextTierHint = `No discount on orders up to $${AUTO_DISCOUNT_MIN_SUBTOTAL}. Add $${formatUsd(needed)} more for automatic savings (up to ${MAX_AUTO_DISCOUNT_PERCENT}%).`;
  } else if (!isPromoEligible) {
    const needed = roundCurrency(Math.max(0.01, PROMO_MIN_SUBTOTAL + 0.01 - subtotal));
    nextTierHint = `Automatic ${autoPercent}% discount applied (max ${MAX_AUTO_DISCOUNT_PERCENT}% under $${PROMO_MIN_SUBTOTAL}). Add $${formatUsd(needed)} more to unlock ${PROMO_DISCOUNT_PERCENT}% off with ${PROMO_CODE}.`;
  } else if (source !== 'promo') {
    nextTierHint = `Your order is over $${PROMO_MIN_SUBTOTAL}! Apply promo code ${PROMO_CODE} to upgrade from ${autoPercent}% to ${PROMO_DISCOUNT_PERCENT}% off.`;
  }

  return {
    subtotal,
    discountPercent,
    discountAmount,
    total,
    source,
    appliedPromoCode,
    promoStatus,
    promoMessage,
    nextTierHint,
    isPromoEligible,
  };
}
