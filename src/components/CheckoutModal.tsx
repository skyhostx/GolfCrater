import React, { useState, useEffect, useRef } from 'react';
import { CartItem, Order } from '../types';
import {
  sendOrderEmailNotification,
  sendCancelledOrderNotification,
  buildFullPackageName,
  buildProductItemUrl,
  detectCustomerCountry,
  allocateNextOrderId,
} from '../utils/emailNotifications';
import {
  PROMO_CODE,
  PROMO_DISCOUNT_PERCENT,
  PROMO_MIN_SUBTOTAL,
  calculateOrderDiscount,
  formatUsd,
} from '../utils/discounts';
import confetti from 'canvas-confetti';
import QRCode from 'qrcode';
import { 
  X, 
  Lock, 
  Coins, 
  Wallet,
  CheckCircle2, 
  Copy, 
  Check, 
  ShieldCheck, 
  ArrowRight, 
  ArrowLeft,
  Download, 
  AlertCircle,
  Loader2,
  QrCode,
  Info,
  Tag,
  User,
  CreditCard,
  FileCheck2
} from 'lucide-react';

type CheckoutStep = 1 | 2 | 3;

const CHECKOUT_STEPS: { id: CheckoutStep; label: string; subtitle: string }[] = [
  { id: 1, label: 'Contact', subtitle: 'Delivery details' },
  { id: 2, label: 'Payment', subtitle: 'Choose & transfer' },
  { id: 3, label: 'Verify', subtitle: 'Confirm reference' },
];

export type CryptoCoinKey = 'BSC' | 'TRX' | 'ETH' | 'SOL' | 'BTC' | 'LTC' | 'DOGE';

export interface CryptoWalletInfo {
  symbol: CryptoCoinKey;
  name: string;
  network: string;
  address: string;
  badge: string;
  note: string;
  iconBg: string;
  accentColor: string;
}

export const CRYPTO_WALLETS: Record<CryptoCoinKey, CryptoWalletInfo> = {
  BSC: {
    symbol: 'BSC',
    name: 'Binance Smart Chain',
    network: 'BNB / BEP20 (Binance Smart Chain)',
    address: '0xb0a2b177e1770a03a5aa1d2629c52276fd93bdc6',
    badge: 'BNB / USDT (BEP20)',
    note: 'Send BNB or USDT on Binance Smart Chain (BEP20 network). Fast confirmations & low gas.',
    iconBg: 'bg-amber-100 text-amber-700 border-amber-300',
    accentColor: '#eab308'
  },
  TRX: {
    symbol: 'TRX',
    name: 'Tron Network',
    network: 'TRX / TRC20 (Tron Network)',
    address: 'TSezBSdMrdARFQQebAYiwzkPku1qHijQEh',
    badge: 'USDT (TRC20) / TRX',
    note: 'Send USDT (TRC20) or TRX on Tron Network. Instant settlement.',
    iconBg: 'bg-red-100 text-red-700 border-red-300',
    accentColor: '#ef4444'
  },
  ETH: {
    symbol: 'ETH',
    name: 'Ethereum',
    network: 'ETH / ERC20 (Ethereum Network)',
    address: '0xb0a2b177e1770a03a5aa1d2629c52276fd93bdc6',
    badge: 'ETH / USDT (ERC20)',
    note: 'Send ETH or USDT (ERC20) on Ethereum Network.',
    iconBg: 'bg-indigo-100 text-indigo-700 border-indigo-300',
    accentColor: '#6366f1'
  },
  SOL: {
    symbol: 'SOL',
    name: 'Solana',
    network: 'SOL (Solana Mainnet)',
    address: 'EDWaA1Kp6K9USLwuBAzmCvBxQkDiQ4Bk3LLgFxA2YdVr',
    badge: 'SOL / SPL Token',
    note: 'Send SOL or SPL Tokens on native Solana Mainnet. Sub-second confirmations.',
    iconBg: 'bg-purple-100 text-purple-700 border-purple-300',
    accentColor: '#a855f7'
  },
  BTC: {
    symbol: 'BTC',
    name: 'Bitcoin',
    network: 'BTC (Bitcoin Mainnet)',
    address: '18QpVzNvW5YVtywK4Zih1VKLB2gEhRojT9',
    badge: 'BTC Native',
    note: 'Send Bitcoin (BTC) on native Bitcoin blockchain network.',
    iconBg: 'bg-amber-50 text-amber-800 border-amber-300',
    accentColor: '#f59e0b'
  },
  LTC: {
    symbol: 'LTC',
    name: 'Litecoin',
    network: 'LTC (Litecoin Network)',
    address: 'LR676Tw3B3FatHCbnjT14D1TmGfpmwM2WG',
    badge: 'LTC Fast',
    note: 'Send Litecoin (LTC) on native network. Ultra-low fee.',
    iconBg: 'bg-blue-100 text-blue-700 border-blue-300',
    accentColor: '#3b82f6'
  },
  DOGE: {
    symbol: 'DOGE',
    name: 'Dogecoin',
    network: 'DOGE (Dogecoin Network)',
    address: 'DAVEHhBy6NVajnwF9g8eVHsQj1rmfVBx3n',
    badge: 'DOGE Direct',
    note: 'Send Dogecoin (DOGE) on native Dogecoin blockchain.',
    iconBg: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    accentColor: '#eab308'
  }
};

export const SKRILL_CONFIG = {
  email: 'onlinespay247@gmail.com',
  name: 'Md Sayrul Islam / GolfCrater',
};

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  discount: number;
  discountCode?: string;
  onPromoCodeChange?: (code: string) => void;
  onOrderComplete: (order: Order) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  items,
  discountCode = '',
  onPromoCodeChange,
  onOrderComplete,
}) => {
  const [promoInput, setPromoInput] = useState(discountCode);
  const [activePromoCode, setActivePromoCode] = useState(discountCode);

  useEffect(() => {
    setPromoInput(discountCode);
    setActivePromoCode(discountCode);
  }, [discountCode, isOpen]);

  // Form states
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [telegram, setTelegram] = useState('');
  const [customerCountry, setCustomerCountry] = useState('');
  const [targetNotes, setTargetNotes] = useState('');

  // 1st: Crypto Gateways, 2nd: Skrill E-Wallet
  const [paymentMethod, setPaymentMethod] = useState<'crypto' | 'skrill'>('crypto');
  
  // Crypto selection
  const [cryptoCoin, setCryptoCoin] = useState<CryptoCoinKey>('BSC');
  const [txHash, setTxHash] = useState('');

  // Skrill details
  const [skrillReference, setSkrillReference] = useState('');

  // QR Code data URL state
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');

  // Multi-step checkout state: 1 = Contact, 2 = Payment, 3 = Verify
  const [currentStep, setCurrentStep] = useState<CheckoutStep>(1);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Checkout submission states
  const [isProcessing, setIsProcessing] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [formError, setFormError] = useState('');

  // Track payment-step reach, submission, and cancellation so cancelled alerts ONLY fire after reaching Payment step
  const hasReachedPaymentStepRef = useRef(false);
  const hasSubmittedOrderRef = useRef(false);
  const hasSentCancelledRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      hasReachedPaymentStepRef.current = false;
      hasSubmittedOrderRef.current = false;
      hasSentCancelledRef.current = false;
      setCompletedOrder(null);
      setIsProcessing(false);
      setCurrentStep(1);
      setFormError('');

      // Auto-detect customer country without blocking checkout interaction
      let mounted = true;
      void detectCustomerCountry().then((detected) => {
        if (mounted && detected) {
          setCustomerCountry((prev) => (prev.trim() ? prev : detected));
        }
      });
      return () => {
        mounted = false;
      };
    }
  }, [isOpen]);

  const scrollModalTop = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const goToStep = (targetStep: CheckoutStep) => {
    setFormError('');
    if (targetStep >= 2) {
      hasReachedPaymentStepRef.current = true;
    }
    setCurrentStep(targetStep);
    scrollModalTop();
  };

  const validateContactStep = () => {
    if (!customerName.trim() || customerName.trim().length < 2) {
      setFormError('Please enter your full name before continuing.');
      return false;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid delivery email address before continuing.');
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    setFormError('');
    if (currentStep === 1) {
      if (!validateContactStep()) return;
      goToStep(2);
      return;
    }
    if (currentStep === 2) {
      goToStep(3);
    }
  };

  const handlePrevStep = () => {
    setFormError('');
    if (currentStep === 3) {
      goToStep(2);
    } else if (currentStep === 2) {
      goToStep(1);
    }
  };

  const handleStepClick = (targetStep: CheckoutStep) => {
    if (targetStep === currentStep) return;
    if (targetStep < currentStep) {
      goToStep(targetStep);
      return;
    }
    // Moving forward via step tab requires valid Contact step first
    if (currentStep === 1 && !validateContactStep()) return;
    goToStep(targetStep);
  };

  // Generate genuine high-resolution QR code whenever crypto coin or method changes
  useEffect(() => {
    let active = true;

    if (paymentMethod === 'crypto') {
      const address = CRYPTO_WALLETS[cryptoCoin].address;
      QRCode.toDataURL(address, {
        width: 320,
        margin: 1.5,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
        errorCorrectionLevel: 'H'
      }).then((url) => {
        if (active) setQrCodeUrl(url);
      }).catch((err) => {
        console.error('Failed to generate QR code:', err);
      });
    } else if (paymentMethod === 'skrill') {
      QRCode.toDataURL(SKRILL_CONFIG.email, {
        width: 320,
        margin: 1.5,
        color: {
          dark: '#7e1d4b',
          light: '#ffffff',
        },
        errorCorrectionLevel: 'H'
      }).then((url) => {
        if (active) setQrCodeUrl(url);
      }).catch((err) => {
        console.error('Failed to generate Skrill QR code:', err);
      });
    }

    return () => {
      active = false;
    };
  }, [paymentMethod, cryptoCoin]);

  const subtotal = items.reduce((acc, item) => acc + item.variant.price * item.quantity, 0);
  const totalQuantity = items.reduce((acc, item) => acc + item.quantity, 0);
  const pricing = calculateOrderDiscount(subtotal, activePromoCode);
  const effectiveDiscount = pricing.discountAmount;
  const total = pricing.total;

  const latestCheckoutSnapshotRef = useRef({
    items,
    subtotal: pricing.subtotal,
    discount: effectiveDiscount,
    total,
    customerName,
    customerCountry,
    email,
    telegram,
    whatsapp,
    targetNotes,
    paymentMethod,
    cryptoCoin,
    txHash,
    skrillReference,
    promoCode:
      pricing.appliedPromoCode ||
      promoInput.trim().toUpperCase() ||
      (pricing.source === 'auto' ? `AUTO ${pricing.discountPercent}%` : ''),
    isProcessing,
    completedOrder,
  });

  latestCheckoutSnapshotRef.current = {
    items,
    subtotal: pricing.subtotal,
    discount: effectiveDiscount,
    total,
    customerName,
    customerCountry,
    email,
    telegram,
    whatsapp,
    targetNotes,
    paymentMethod,
    cryptoCoin,
    txHash,
    skrillReference,
    promoCode:
      pricing.appliedPromoCode ||
      promoInput.trim().toUpperCase() ||
      (pricing.source === 'auto' ? `AUTO ${pricing.discountPercent}%` : ''),
    isProcessing,
    completedOrder,
  };

  const dispatchCancelledOrderAlert = (reason: string, useBeacon = false) => {
    const snap = latestCheckoutSnapshotRef.current;
    // Only send cancelled-order alerts if the customer actually reached the Payment step
    if (
      !hasReachedPaymentStepRef.current ||
      hasSubmittedOrderRef.current ||
      hasSentCancelledRef.current ||
      snap.isProcessing ||
      snap.completedOrder ||
      !snap.items ||
      snap.items.length === 0
    ) {
      return;
    }

    hasSentCancelledRef.current = true;

    const paymentMethodLabel =
      snap.paymentMethod === 'crypto'
        ? `Cryptocurrency (${CRYPTO_WALLETS[snap.cryptoCoin].name} - ${snap.cryptoCoin})`
        : 'Skrill E-Wallet';

    const paymentDetails =
      snap.paymentMethod === 'crypto'
        ? `Network: ${CRYPTO_WALLETS[snap.cryptoCoin].network} | Wallet: ${CRYPTO_WALLETS[snap.cryptoCoin].address}`
        : `Recipient: ${SKRILL_CONFIG.email}`;

    const partialReference =
      snap.paymentMethod === 'crypto' ? snap.txHash : snap.skrillReference;

    void sendCancelledOrderNotification(
      {
        items: snap.items.map((it) => ({
          ...it,
          packageName: it.packageName || buildFullPackageName(it.productName, it.variant.name),
          productUrl: buildProductItemUrl(it.productId, it.productUrl),
        })),
        subtotal: snap.subtotal,
        discount: snap.discount,
        total: snap.total,
        customerName: snap.customerName,
        customerCountry: snap.customerCountry,
        buyerEmail: snap.email,
        telegram: snap.telegram,
        whatsapp: snap.whatsapp,
        targetNotes: snap.targetNotes,
        paymentMethodLabel,
        paymentDetails,
        paymentReference: partialReference,
        promoCode: snap.promoCode,
        cancelReason: reason,
      },
      { useBeacon }
    );
  };

  const handleCloseOrCancel = (reason: string) => {
    dispatchCancelledOrderAlert(reason, false);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;

    const handlePageHide = () => {
      dispatchCancelledOrderAlert(
        'Customer left or closed the page during checkout without completing payment',
        true
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseOrCancel('Customer closed checkout with Escape key without completing payment');
      }
    };

    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleApplyPromo = () => {
    const cleaned = promoInput.trim().toUpperCase();
    setActivePromoCode(cleaned);
    const result = calculateOrderDiscount(subtotal, cleaned);
    onPromoCodeChange?.(result.appliedPromoCode);
  };

  const handleQuickApplyPromo = () => {
    setPromoInput(PROMO_CODE);
    setActivePromoCode(PROMO_CODE);
    onPromoCodeChange?.(PROMO_CODE);
  };

  const handleRemovePromo = () => {
    setPromoInput('');
    setActivePromoCode('');
    onPromoCodeChange?.('');
  };

  const copyToClipboard = (text: string, keyName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(keyName);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === keyName ? null : prev));
    }, 2000);
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isProcessing || hasSubmittedOrderRef.current) return;
    setFormError('');

    // If user presses Enter on Step 1 or Step 2, advance instead of submitting early
    if (currentStep < 3) {
      handleNextStep();
      return;
    }

    if (!customerName.trim() || customerName.trim().length < 2) {
      setCurrentStep(1);
      setFormError('Please enter your full name.');
      scrollModalTop();
      return;
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setCurrentStep(1);
      setFormError('Please enter a valid delivery email address.');
      scrollModalTop();
      return;
    }

    if (paymentMethod === 'crypto' && !txHash.trim()) {
      setFormError(`Please enter your ${cryptoCoin} Transaction Hash / TxID after sending.`);
      return;
    }

    if (paymentMethod === 'skrill' && !skrillReference.trim()) {
      setFormError('Please enter your Skrill Transaction ID or Sender Email address.');
      return;
    }

    hasSubmittedOrderRef.current = true;
    setIsProcessing(true);

    // Strictly sequential order ID starting at GC-11 (GC-11, GC-12, GC-13...)
    // Allocated ONLY after validation succeeds for a real placed order
    const nextOrderId = await allocateNextOrderId();
    const referenceValue =
      paymentMethod === 'crypto' ? txHash.trim() : skrillReference.trim();

    const enrichedItems = items.map((it) => ({
      ...it,
      packageName: it.packageName || buildFullPackageName(it.productName, it.variant.name),
      productUrl: buildProductItemUrl(it.productId, it.productUrl),
      variant: { ...it.variant },
    }));

    const contactSummary = [
      whatsapp.trim() ? `WhatsApp: ${whatsapp.trim()}` : '',
      telegram.trim() ? `Telegram: ${telegram.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    const newOrder: Order = {
      id: nextOrderId,
      createdAt: new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      items: enrichedItems,
      subtotal: pricing.subtotal,
      discount: effectiveDiscount,
      discountPercent: pricing.discountPercent,
      discountSource: pricing.source,
      promoCode: pricing.appliedPromoCode || undefined,
      total,
      customerName: customerName.trim(),
      buyerEmail: email.trim(),
      customerEmail: email.trim(),
      whatsapp: whatsapp.trim() || undefined,
      telegram: telegram.trim() || undefined,
      customerCountry: customerCountry.trim() || undefined,
      contactHandle: contactSummary || undefined,
      notes: targetNotes.trim() || undefined,
      paymentMethod,
      cryptoCurrency: paymentMethod === 'crypto' ? cryptoCoin : undefined,
      paymentReference: referenceValue,
      status: 'Processing',
      deliveryEta: '1 - 3 Hours to Email',
      accessCredentialsOrNotes: `Order #${nextOrderId} confirmed for ${customerName.trim()}. Encrypted credentials docket prepared for ${email.trim()}.`,
    };

    const paymentMethodLabel =
      paymentMethod === 'crypto'
        ? `Cryptocurrency (${CRYPTO_WALLETS[cryptoCoin].name} - ${cryptoCoin})`
        : 'Skrill E-Wallet';

    const paymentDetails =
      paymentMethod === 'crypto'
        ? `Network: ${CRYPTO_WALLETS[cryptoCoin].network} | Wallet: ${CRYPTO_WALLETS[cryptoCoin].address}`
        : `Recipient: ${SKRILL_CONFIG.email}`;

    // Fire email notification IMMEDIATELY on submit (0ms delay) for instant delivery
    void sendOrderEmailNotification(newOrder, {
      paymentMethodLabel,
      paymentDetails,
      promoCode:
        pricing.appliedPromoCode ||
        (pricing.source === 'auto' ? `AUTO ${pricing.discountPercent}%` : ''),
      targetNotes: targetNotes.trim(),
      customerName: customerName.trim(),
      customerCountry: customerCountry.trim(),
      telegram: telegram.trim(),
      whatsapp: whatsapp.trim(),
    });

    // Snappy confirmation transition right on the current page (no redirect)
    setTimeout(() => {
      setIsProcessing(false);
      setCompletedOrder(newOrder);
      onOrderComplete(newOrder);
      scrollModalTop();

      confetti({
        particleCount: 100,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#10b981', '#059669', '#34d399', '#0f172a'],
      });
    }, 450);
  };

  const getWhatsAppDeliveryUrl = (order: Order) => {
    const itemsList = order.items
      .map((it, idx) => {
        const fullPkg = it.packageName || buildFullPackageName(it.productName, it.variant.name);
        return `${idx + 1}. ${fullPkg} x${it.quantity} - $${formatUsd(
          it.variant.price * it.quantity
        )}`;
      })
      .join('\n');

    let paymentDetails = `Payment Method: ${order.paymentMethod.toUpperCase().replace('_', ' ')}`;
    if (order.cryptoCurrency) {
      paymentDetails += `\nCrypto Network: ${order.cryptoCurrency}`;
    }
    if (order.bankAccountType) {
      paymentDetails += `\nBank Account: ${order.bankAccountType}`;
    }
    if (order.paymentReference) {
      paymentDetails += `\nTxHash / Ref ID: ${order.paymentReference}`;
    }

    const discountLine =
      order.discount > 0
        ? `Discount${
            order.promoCode
              ? ` (${order.promoCode} · ${order.discountPercent || 10}%)`
              : order.discountPercent
              ? ` (Auto ${order.discountPercent}%)`
              : ''
          }: -$${formatUsd(order.discount)}\n`
        : '';

    const message = `Hello GolfCrater, here are my Order Details for Delivery:

ORDER FULL DETAILS
-------------------------------------
Order ID: #${order.id}
Date & Time: ${order.createdAt}
${order.customerName ? `Customer Name: ${order.customerName}\n` : ''}${order.customerCountry ? `Country: ${order.customerCountry}\n` : ''}Delivery Email: ${order.buyerEmail}
${order.whatsapp ? `WhatsApp: ${order.whatsapp}\n` : ''}${order.telegram ? `Telegram: ${order.telegram}\n` : ''}Payment Status: Submitted / Verified

ORDERED PACKAGES:
${itemsList}

Subtotal: $${formatUsd(order.subtotal)}
${discountLine}Grand Total: $${formatUsd(order.total)} USD

${paymentDetails}
Delivery ETA: ${order.deliveryEta}
-------------------------------------
Please confirm and arrange delivery!`;

    return `https://wa.me/12534080049?text=${encodeURIComponent(message)}`;
  };

  const selectedCrypto = CRYPTO_WALLETS[cryptoCoin];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-6 animate-in fade-in duration-200">
      <div 
        id="checkout-modal-container"
        className="relative bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[94vh] flex flex-col"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/90 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shadow-xs">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-extrabold text-slate-900">GolfCrater Checkout Gateway</h3>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                  SSL Encrypted
                </span>
              </div>
              <p className="text-[11px] text-slate-500">Secure Direct Settlement • Instant Allocation</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              handleCloseOrCancel('Customer closed checkout modal without completing payment')
            }
            className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-200/70 rounded-xl transition-colors cursor-pointer"
            aria-label="Close checkout"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3-Step Navigation Bar: Contact -> Payment -> Verify */}
        {!isProcessing && !completedOrder && (
          <div className="px-5 sm:px-7 py-3.5 border-b border-slate-100 bg-white shrink-0">
            <div className="grid grid-cols-3 gap-2 sm:gap-3 relative">
              {CHECKOUT_STEPS.map((stepItem) => {
                const isActive = currentStep === stepItem.id;
                const isCompleted = currentStep > stepItem.id;
                const StepIcon =
                  stepItem.id === 1
                    ? User
                    : stepItem.id === 2
                    ? CreditCard
                    : FileCheck2;

                return (
                  <button
                    key={stepItem.id}
                    type="button"
                    onClick={() => handleStepClick(stepItem.id)}
                    className={`group flex items-center gap-2.5 px-3 py-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      isActive
                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                        : isCompleted
                        ? 'bg-emerald-50/80 text-emerald-900 border-emerald-200 hover:bg-emerald-100/70'
                        : 'bg-slate-50 text-slate-500 border-slate-200/80 hover:bg-slate-100 hover:text-slate-700'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        isActive
                          ? 'bg-emerald-500 text-white'
                          : isCompleted
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white text-slate-500 border border-slate-200'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <StepIcon className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider block leading-none ${
                          isActive
                            ? 'text-emerald-300'
                            : isCompleted
                            ? 'text-emerald-700'
                            : 'text-slate-400'
                        }`}
                      >
                        Step {stepItem.id}
                      </span>
                      <span
                        className={`text-xs font-extrabold block truncate mt-0.5 ${
                          isActive
                            ? 'text-white'
                            : isCompleted
                            ? 'text-emerald-950'
                            : 'text-slate-700'
                        }`}
                      >
                        {stepItem.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Scrollable Container */}
        <div ref={scrollContainerRef} className="overflow-y-auto p-5 sm:p-7 flex-1">
          {/* Snappy Processing State View */}
          {isProcessing && (
            <div className="py-16 text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center animate-spin">
                <Loader2 className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-base font-bold text-slate-900">
                  Confirming Order &amp; Dispatching Instant Receipt...
                </h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Logging your payment reference now — you will stay right on this page.
                </p>
              </div>
            </div>
          )}

          {/* Same-Page Completed Order Confirmation Popup */}
          {!isProcessing && completedOrder && (
            <div className="py-6 text-center space-y-5 animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center shadow-xs">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 block">
                  Payment Submitted &amp; Order Logged
                </span>
                <h3 className="text-2xl font-black text-slate-900 mt-1.5">
                  Order Confirmed: #{completedOrder.id}
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 max-w-md mx-auto">
                  Thank you{completedOrder.customerName ? `, ${completedOrder.customerName}` : ''}. Your receipt and delivery package details have been logged for <strong>{completedOrder.buyerEmail}</strong>.
                </p>
              </div>

              {/* Order summary box with complete package names */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 text-left text-xs space-y-3 max-w-lg mx-auto">
                <div className="flex justify-between pb-2.5 border-b border-slate-200 font-bold text-slate-800">
                  <span>Payment Method:</span>
                  <span className="uppercase text-emerald-700">
                    {completedOrder.paymentMethod === 'crypto' && `Crypto (${completedOrder.cryptoCurrency})`}
                    {completedOrder.paymentMethod === 'skrill' && 'Skrill E-Wallet'}
                  </span>
                </div>

                <div className="space-y-2 text-slate-600 text-[11px]">
                  {completedOrder.items.map((it, i) => {
                    const fullPkg =
                      it.packageName || buildFullPackageName(it.productName, it.variant.name);
                    return (
                      <div
                        key={it.cartItemId || `${it.productId}-${it.variant.id}-${i}`}
                        className="flex justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200/80"
                      >
                        <div className="min-w-0 leading-snug">
                          <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 block">
                            Package
                          </span>
                          <strong className="text-slate-900 block">{fullPkg}</strong>
                          <span className="text-slate-500">Quantity: {it.quantity}</span>
                        </div>
                        <span className="font-mono font-bold text-slate-900 shrink-0 tabular-nums self-center">
                          ${formatUsd(it.variant.price * it.quantity)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2.5 border-t border-slate-200 space-y-1 text-[11px]">
                  <div className="flex justify-between text-slate-500">
                    <span>Subtotal:</span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">${formatUsd(completedOrder.subtotal)}</span>
                  </div>
                  {completedOrder.discount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>
                        {completedOrder.promoCode
                          ? `Promo (${completedOrder.promoCode} · ${completedOrder.discountPercent || 10}%):`
                          : `Automatic Discount (${completedOrder.discountPercent || 0}%):`}
                      </span>
                      <span className="font-mono tabular-nums">-${formatUsd(completedOrder.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs font-black text-slate-900 pt-1">
                    <span>Grand Total:</span>
                    <span className="font-mono text-emerald-700 tabular-nums">${formatUsd(completedOrder.total)} USD</span>
                  </div>
                </div>

                {completedOrder.paymentReference && (
                  <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-600 flex justify-between items-center gap-2">
                    <span>TxHash / Ref ID:</span>
                    <span className="font-mono font-bold text-slate-900 truncate max-w-[220px]">
                      {completedOrder.paymentReference}
                    </span>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200 text-emerald-700 font-bold flex items-center justify-between text-[11px]">
                  <span>Delivery ETA:</span>
                  <span>{completedOrder.deliveryEta}</span>
                </div>
              </div>

              {/* Next steps notice */}
              <div className="p-4 bg-emerald-50/70 rounded-2xl border border-emerald-200 text-xs text-emerald-950 text-left max-w-lg mx-auto space-y-1.5">
                <span className="font-bold flex items-center text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 mr-1.5 text-emerald-600" />
                  What happens next
                </span>
                <p className="text-[11px] leading-relaxed text-emerald-900/80">
                  Our desk has received your order instantly. Click <strong className="text-emerald-950">Whats-app for Delivery</strong> below to send your full package details to our handover team, or close this popup to continue browsing this page.
                </p>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-lg mx-auto pt-1">
                <a
                  href={getWhatsAppDeliveryUrl(completedOrder)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white font-black text-xs flex items-center justify-center space-x-2 cursor-pointer shadow-md shadow-[#25D366]/25 transition-all"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current shrink-0" aria-hidden="true">
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                  </svg>
                  <span>Whats-app for Delivery</span>
                </a>

                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center cursor-pointer transition-all shadow-xs"
                >
                  <span>Stay on Page</span>
                </button>
              </div>
            </div>
          )}

          {/* 3-Step Checkout Form: 1. Contact -> 2. Payment -> 3. Verify */}
          {!isProcessing && !completedOrder && (
            <form onSubmit={handlePay} noValidate className="space-y-6">

              {/* ================= STEP 1: CONTACT ================= */}
              {currentStep === 1 && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  {/* Order Price Summary & Itemized Variants */}
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3.5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="text-[11px] uppercase font-bold text-slate-500 block">Total Due:</span>
                        <span className="font-mono text-2xl font-black text-slate-900 tabular-nums">
                          ${formatUsd(total)} USD
                        </span>
                        {effectiveDiscount > 0 ? (
                          <span className="text-[11px] text-emerald-700 font-bold block mt-0.5">
                            {pricing.source === 'promo'
                              ? `Promo ${pricing.appliedPromoCode} (${pricing.discountPercent}% off): -$${formatUsd(effectiveDiscount)}`
                              : `Automatic discount (${pricing.discountPercent}% off): -$${formatUsd(effectiveDiscount)}`}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500 block mt-0.5">
                            No discount on orders up to $50
                          </span>
                        )}
                      </div>
                      <div className="text-right text-xs text-slate-500 shrink-0">
                        <span className="font-bold text-slate-800 block">
                          {items.length} {items.length === 1 ? 'Package' : 'Packages'} ({totalQuantity} qty)
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 block">
                          Subtotal: ${formatUsd(subtotal)}
                        </span>
                        <span className="text-emerald-600 font-semibold block">
                          Direct handover
                        </span>
                      </div>
                    </div>

                    {/* Itemized Product & Full Package Breakdown */}
                    <div className="pt-3 border-t border-slate-200/80 space-y-1.5 max-h-40 overflow-y-auto pr-1">
                      {items.map((it, idx) => {
                        const fullPkg =
                          it.packageName || buildFullPackageName(it.productName, it.variant.name);
                        return (
                          <div
                            key={it.cartItemId || `${it.productId}::${it.variant.id}::${idx}`}
                            className="flex items-start justify-between gap-3 text-xs bg-white px-3 py-2 rounded-xl border border-slate-200/70"
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-slate-900 block leading-snug">
                                {fullPkg}
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-slate-500">
                                <span>{it.category}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  ${formatUsd(it.variant.price)} × {it.quantity}
                                </span>
                              </div>
                            </div>
                            <span className="font-mono text-xs font-bold text-slate-900 shrink-0 tabular-nums">
                              ${formatUsd(it.variant.price * it.quantity)}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Inline Promo Code Box */}
                    <div className="pt-3 border-t border-slate-200/80 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-700 flex items-center gap-1">
                          <Tag className="w-3 h-3 text-emerald-600" />
                          <span>Promo Code ({PROMO_DISCOUNT_PERCENT}% off on orders over ${PROMO_MIN_SUBTOTAL})</span>
                        </span>
                        {activePromoCode ? (
                          <button
                            type="button"
                            onClick={handleRemovePromo}
                            className="text-slate-500 hover:text-red-600 font-semibold cursor-pointer"
                          >
                            Remove
                          </button>
                        ) : pricing.isPromoEligible ? (
                          <button
                            type="button"
                            onClick={handleQuickApplyPromo}
                            className="text-emerald-700 hover:text-emerald-800 font-bold cursor-pointer"
                          >
                            Apply {PROMO_CODE} (10% off)
                          </button>
                        ) : null}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                          placeholder={`Enter ${PROMO_CODE} (valid over $${PROMO_MIN_SUBTOTAL})`}
                          className="flex-1 px-3 py-2 text-xs font-mono uppercase rounded-xl border border-slate-200 bg-white focus:border-emerald-500 focus:outline-hidden text-slate-900 placeholder:normal-case placeholder:font-sans placeholder:text-slate-400"
                        />
                        <button
                          type="button"
                          onClick={handleApplyPromo}
                          className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white font-bold text-xs transition-colors cursor-pointer shrink-0"
                        >
                          Apply
                        </button>
                      </div>
                      {pricing.promoMessage && (
                        <p
                          className={`text-[11px] font-medium ${
                            pricing.promoStatus === 'applied'
                              ? 'text-emerald-700'
                              : pricing.promoStatus === 'ineligible'
                              ? 'text-amber-700'
                              : 'text-red-600'
                          }`}
                        >
                          {pricing.promoMessage}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Buyer Contact Information */}
                  <div className="space-y-3.5">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[10px] flex items-center justify-center font-bold">1</span>
                        Contact &amp; Delivery Information
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Enter your full name and delivery email. WhatsApp, Telegram, and Country help speed up handover.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={customerName}
                          onChange={(e) => {
                            setCustomerName(e.target.value);
                            if (formError) setFormError('');
                          }}
                          placeholder="e.g. Alex Morgan"
                          className="w-full text-xs bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 shadow-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Delivery Email Address *
                        </label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (formError) setFormError('');
                          }}
                          placeholder="name@business.com"
                          className="w-full text-xs bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 shadow-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          WhatsApp Number (Optional)
                        </label>
                        <input
                          type="tel"
                          value={whatsapp}
                          onChange={(e) => setWhatsapp(e.target.value)}
                          placeholder="+1 234 567 8900"
                          className="w-full text-xs bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 shadow-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Telegram Username (Optional)
                        </label>
                        <input
                          type="text"
                          value={telegram}
                          onChange={(e) => setTelegram(e.target.value)}
                          placeholder="@username"
                          className="w-full text-xs bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 shadow-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Country (Auto-detected, editable)
                        </label>
                        <input
                          type="text"
                          value={customerCountry}
                          onChange={(e) => setCustomerCountry(e.target.value)}
                          placeholder="e.g. United States"
                          className="w-full text-xs bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 shadow-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Target Link or Order Notes (Optional)
                        </label>
                        <input
                          type="text"
                          value={targetNotes}
                          onChange={(e) => setTargetNotes(e.target.value)}
                          placeholder="e.g. Google Maps URL or specifications"
                          className="w-full text-xs bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 shadow-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ================= STEP 2: PAYMENT ================= */}
              {currentStep === 2 && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  {/* Compact Amount Banner */}
                  <div className="bg-slate-900 text-white px-4 py-3.5 rounded-2xl flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 block">
                        Exact Amount to Transfer
                      </span>
                      <span className="font-mono text-xl font-black tabular-nums">
                        ${formatUsd(total)} USD
                      </span>
                    </div>
                    <div className="text-right text-[11px] text-slate-300">
                      <span className="block font-semibold text-white">{email}</span>
                      <span>
                        {items.length} {items.length === 1 ? 'Package' : 'Packages'} ({totalQuantity} qty)
                      </span>
                    </div>
                  </div>

                  {/* Payment Method Selector (1st: Crypto, 2nd: Skrill) */}
                  <div className="space-y-3">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[10px] flex items-center justify-center font-bold">2</span>
                        Select Payment Gateway & Transfer Funds
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Choose your preferred gateway, complete the transfer, then click Next to verify your transaction.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* 1st: Crypto Gateways */}
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('crypto')}
                        className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                          paymentMethod === 'crypto'
                            ? 'border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/20 shadow-xs'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center space-x-2">
                            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                              <Coins className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">1st Method</span>
                              <span className="text-xs font-extrabold text-slate-900 block">Crypto Gateways</span>
                            </div>
                          </div>
                          {paymentMethod === 'crypto' && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500">
                          BSC, TRX, ETH, SOL, BTC, LTC, DOGE with original QR code
                        </p>
                      </button>

                      {/* 2nd: Skrill E-Wallet */}
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('skrill')}
                        className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                          paymentMethod === 'skrill'
                            ? 'border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/20 shadow-xs'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center space-x-2">
                            <div className="w-8 h-8 rounded-xl bg-pink-100 text-pink-700 flex items-center justify-center font-black text-sm">
                              <Wallet className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-pink-700 block">2nd Method</span>
                              <span className="text-xs font-extrabold text-slate-900 block">Skrill E-Wallet</span>
                            </div>
                          </div>
                          {paymentMethod === 'skrill' && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Direct transfer to onlinespay247@gmail.com
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* GATEWAY 1: Crypto Gateways View */}
                  {paymentMethod === 'crypto' && (
                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                      {/* Coin Selector Chips */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                            <Coins className="w-4 h-4 text-amber-500" />
                            Select Cryptocurrency:
                          </span>
                          <span className="text-[11px] text-slate-500">
                            7 Official Networks Supported
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5">
                          {(Object.keys(CRYPTO_WALLETS) as CryptoCoinKey[]).map((coinKey) => {
                            const coin = CRYPTO_WALLETS[coinKey];
                            const isSelected = cryptoCoin === coinKey;
                            return (
                              <button
                                key={coinKey}
                                type="button"
                                onClick={() => setCryptoCoin(coinKey)}
                                className={`px-2.5 py-2 rounded-xl text-center transition-all cursor-pointer border ${
                                  isSelected
                                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs font-bold'
                                    : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200 font-medium'
                                }`}
                              >
                                <span className="text-xs block">{coin.symbol}</span>
                                <span className="text-[9px] opacity-75 block truncate">
                                  {coinKey === 'BSC' ? 'BEP20' : coinKey === 'TRX' ? 'TRC20' : coinKey === 'ETH' ? 'ERC20' : coinKey}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Active Coin Info Banner */}
                      <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3 shadow-xs">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-black text-slate-900">{selectedCrypto.name} ({selectedCrypto.symbol})</span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {selectedCrypto.badge}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-500 block mt-0.5">{selectedCrypto.note}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">Amount to Transfer:</span>
                            <span className="text-base font-black text-emerald-600 font-mono tabular-nums">${formatUsd(total)} USD</span>
                          </div>
                        </div>

                        {/* QR Code and Address Container */}
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
                          {/* Original QR Code Display */}
                          <div className="md:col-span-5 flex flex-col items-center justify-center p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                            {qrCodeUrl ? (
                              <div className="relative group">
                                <img 
                                  src={qrCodeUrl} 
                                  alt={`${selectedCrypto.symbol} Original QR Code`} 
                                  className="w-40 h-40 object-contain rounded-lg bg-white p-1.5 shadow-xs border border-slate-200"
                                />
                                <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-2xs opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                                  <a 
                                    href={qrCodeUrl} 
                                    download={`GolfCrater_${selectedCrypto.symbol}_QRCode.png`}
                                    className="px-2.5 py-1.5 bg-white text-slate-900 text-[10px] font-bold rounded-md flex items-center gap-1 shadow-md hover:bg-slate-100 transition-colors"
                                  >
                                    <Download className="w-3 h-3" />
                                    Save QR
                                  </a>
                                </div>
                              </div>
                            ) : (
                              <div className="w-40 h-40 bg-white rounded-lg border border-slate-200 flex items-center justify-center">
                                <Loader2 className="w-6 h-6 text-slate-400 animate-spin" />
                              </div>
                            )}
                            <span className="text-[10px] font-bold text-slate-500 mt-2 flex items-center gap-1">
                              <QrCode className="w-3 h-3 text-emerald-600" />
                              Scan with your crypto wallet app
                            </span>
                          </div>

                          {/* Address & Quick Copy */}
                          <div className="md:col-span-7 space-y-3">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                {selectedCrypto.symbol} Deposit Wallet Address:
                              </label>
                              <div className="p-2.5 bg-slate-100 rounded-xl border border-slate-200 break-all font-mono text-xs text-slate-900 select-all leading-relaxed">
                                {selectedCrypto.address}
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => copyToClipboard(selectedCrypto.address, `crypto_${selectedCrypto.symbol}`)}
                                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                              >
                                {copiedKey === `crypto_${selectedCrypto.symbol}` ? (
                                  <>
                                    <Check className="w-4 h-4 text-white" />
                                    <span>Address Copied!</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-4 h-4 text-white" />
                                    <span>Copy {selectedCrypto.symbol} Address</span>
                                  </>
                                )}
                              </button>

                              {qrCodeUrl && (
                                <a
                                  href={qrCodeUrl}
                                  download={`GolfCrater_${selectedCrypto.symbol}_QRCode.png`}
                                  className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5 text-slate-500" />
                                  <span>Download QR</span>
                                </a>
                              )}
                            </div>

                            <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200/80 text-[11px] text-amber-900 flex items-start gap-1.5">
                              <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                              <span>Please ensure you send funds on the <strong>{selectedCrypto.network}</strong> network only.</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* GATEWAY 2: Skrill E-Wallet View */}
                  {paymentMethod === 'skrill' && (
                    <div className="p-4 sm:p-5 rounded-2xl bg-pink-50/40 border border-pink-200/80 space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-pink-100">
                        <div className="flex items-center space-x-2">
                          <div className="w-8 h-8 rounded-xl bg-pink-600 text-white flex items-center justify-center font-black text-sm shadow-xs">
                            S
                          </div>
                          <div>
                            <h5 className="text-xs font-extrabold text-slate-900">Skrill E-Wallet Transfer</h5>
                            <p className="text-[11px] text-slate-500">Instant Skrill to Skrill transfer with 0 processing delay</p>
                          </div>
                        </div>
                        <span className="text-xs font-black text-pink-700 font-mono tabular-nums">${formatUsd(total)} USD</span>
                      </div>

                      {/* Skrill Details & QR */}
                      <div className="bg-white p-4 rounded-2xl border border-pink-100 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                        {/* QR Code */}
                        <div className="md:col-span-4 flex flex-col items-center justify-center p-3 bg-pink-50/50 rounded-xl border border-pink-100">
                          {qrCodeUrl ? (
                            <img 
                              src={qrCodeUrl} 
                              alt="Skrill QR Code" 
                              className="w-36 h-36 object-contain rounded-lg bg-white p-1 border border-pink-200 shadow-xs"
                            />
                          ) : (
                            <div className="w-36 h-36 bg-white rounded-lg flex items-center justify-center">
                              <Loader2 className="w-6 h-6 text-pink-400 animate-spin" />
                            </div>
                          )}
                          <span className="text-[10px] font-bold text-pink-900 mt-2 flex items-center gap-1">
                            <QrCode className="w-3 h-3 text-pink-600" />
                            Scan to Pay with Skrill
                          </span>
                        </div>

                        {/* Skrill Account Info */}
                        <div className="md:col-span-8 space-y-3">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                              Official Skrill Recipient Email:
                            </label>
                            <div className="flex items-center gap-2">
                              <div className="p-2.5 bg-slate-100 rounded-xl border border-slate-200 font-mono font-bold text-xs text-pink-950 flex-1 select-all">
                                {SKRILL_CONFIG.email}
                              </div>
                              <button
                                type="button"
                                onClick={() => copyToClipboard(SKRILL_CONFIG.email, 'skrill_email')}
                                className="px-3.5 py-2.5 bg-pink-600 hover:bg-pink-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer shrink-0"
                              >
                                {copiedKey === 'skrill_email' ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-white" />
                                    <span>Copied!</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5 text-white" />
                                    <span>Copy Email</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] space-y-1.5 text-slate-600">
                            <span className="font-bold text-slate-800 block">How to complete your Skrill payment:</span>
                            <ol className="list-decimal pl-4 space-y-0.5 text-slate-600">
                              <li>Log in to your <strong>Skrill</strong> account.</li>
                              <li>Click <strong>Send Money</strong> &rarr; <strong>Skrill to Skrill</strong>.</li>
                              <li>Send <strong>${formatUsd(total)} USD</strong> to <strong>{SKRILL_CONFIG.email}</strong>.</li>
                              <li>Click <strong>Next: Verify</strong> below to enter your Transaction ID.</li>
                            </ol>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ================= STEP 3: VERIFY ================= */}
              {currentStep === 3 && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[10px] flex items-center justify-center font-bold">3</span>
                      Verify Payment & Submit Order
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Paste your payment reference below and review your order details before confirming.
                    </p>
                  </div>

                  {/* Payment Proof Input Card */}
                  <div className={`p-4 sm:p-5 rounded-2xl border space-y-3.5 ${
                    paymentMethod === 'crypto'
                      ? 'bg-emerald-50/40 border-emerald-200'
                      : 'bg-pink-50/40 border-pink-200'
                  }`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/70">
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                          paymentMethod === 'crypto'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-pink-600 text-white'
                        }`}>
                          {paymentMethod === 'crypto' ? (
                            <Coins className="w-4 h-4" />
                          ) : (
                            <Wallet className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <span className="text-xs font-extrabold text-slate-900 block">
                            {paymentMethod === 'crypto'
                              ? `${selectedCrypto.name} (${selectedCrypto.symbol})`
                              : 'Skrill E-Wallet Transfer'}
                          </span>
                          <span className="text-[11px] text-slate-500 block">
                            {paymentMethod === 'crypto'
                              ? selectedCrypto.network
                              : `Recipient: ${SKRILL_CONFIG.email}`}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-bold uppercase text-slate-500 block">Amount Sent</span>
                        <span className="font-mono text-sm font-black text-emerald-700 tabular-nums">
                          ${formatUsd(total)} USD
                        </span>
                      </div>
                    </div>

                    {paymentMethod === 'crypto' ? (
                      <div>
                        <label className="block text-xs font-bold text-slate-800 mb-1.5">
                          Paste {selectedCrypto.symbol} Transaction Hash / TxID *
                        </label>
                        <input
                          type="text"
                          value={txHash}
                          onChange={(e) => {
                            setTxHash(e.target.value);
                            if (formError) setFormError('');
                          }}
                          placeholder="e.g. 0x3f4a9b... or 7e8d2c... (from your wallet transfer)"
                          className="w-full text-xs font-mono bg-white border border-slate-300 rounded-xl px-3.5 py-3 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 shadow-xs"
                        />
                        <p className="text-[11px] text-slate-500 mt-1.5">
                          Required for instant verification on <strong>{selectedCrypto.network}</strong>.
                        </p>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-xs font-bold text-slate-800 mb-1.5">
                          Your Skrill Transaction ID or Sender Email Address *
                        </label>
                        <input
                          type="text"
                          value={skrillReference}
                          onChange={(e) => {
                            setSkrillReference(e.target.value);
                            if (formError) setFormError('');
                          }}
                          placeholder="e.g. 1029384756 or buyer@email.com"
                          className="w-full text-xs font-mono bg-white border border-slate-300 rounded-xl px-3.5 py-3 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 shadow-xs"
                        />
                        <p className="text-[11px] text-slate-500 mt-1.5">
                          Required to match your transfer to <strong>{SKRILL_CONFIG.email}</strong>.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Final Order & Contact Review Box */}
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3 text-xs">
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
                      <span className="font-extrabold text-slate-800 uppercase tracking-wider text-[11px]">
                        Order Review Summary
                      </span>
                      <div className="flex items-center gap-3 text-[11px] font-bold">
                        <button
                          type="button"
                          onClick={() => goToStep(1)}
                          className="text-emerald-700 hover:text-emerald-800 underline cursor-pointer"
                        >
                          Edit Contact
                        </button>
                        <button
                          type="button"
                          onClick={() => goToStep(2)}
                          className="text-emerald-700 hover:text-emerald-800 underline cursor-pointer"
                        >
                          Change Payment
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                      <div className="bg-white p-2.5 rounded-xl border border-slate-200/70">
                        <span className="text-slate-400 font-bold uppercase text-[10px] block">Customer Name</span>
                        <span className="font-bold text-slate-900">{customerName}</span>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-slate-200/70">
                        <span className="text-slate-400 font-bold uppercase text-[10px] block">Delivery Email</span>
                        <span className="font-bold text-slate-900 break-all">{email}</span>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-slate-200/70">
                        <span className="text-slate-400 font-bold uppercase text-[10px] block">WhatsApp / Telegram</span>
                        <span className="font-bold text-slate-900">
                          {[
                            whatsapp.trim() ? `WA: ${whatsapp.trim()}` : '',
                            telegram.trim() ? `TG: ${telegram.trim()}` : '',
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'Not provided'}
                        </span>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-slate-200/70">
                        <span className="text-slate-400 font-bold uppercase text-[10px] block">Country</span>
                        <span className="font-bold text-slate-900">
                          {customerCountry.trim() || 'Auto-detected on submit'}
                        </span>
                      </div>
                    </div>

                    {targetNotes.trim() && (
                      <div className="bg-white p-2.5 rounded-xl border border-slate-200/70 text-[11px]">
                        <span className="text-slate-400 font-bold uppercase text-[10px] block">Notes</span>
                        <span className="font-medium text-slate-800 break-words">{targetNotes}</span>
                      </div>
                    )}

                    {/* Itemized Summary with Full Package Names */}
                    <div className="pt-2 border-t border-slate-200 space-y-1.5">
                      {items.map((it, idx) => {
                        const fullPkg =
                          it.packageName || buildFullPackageName(it.productName, it.variant.name);
                        return (
                          <div
                            key={it.cartItemId || `${it.productId}::${it.variant.id}::${idx}`}
                            className="flex justify-between gap-2 text-[11px]"
                          >
                            <span className="text-slate-700">
                              <strong className="text-slate-900">{fullPkg}</strong> × {it.quantity}
                            </span>
                            <span className="font-mono font-bold text-slate-900 shrink-0 tabular-nums">
                              ${formatUsd(it.variant.price * it.quantity)}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-2.5 border-t border-slate-200 space-y-1 text-[11px]">
                      <div className="flex justify-between text-slate-500">
                        <span>Subtotal:</span>
                        <span className="font-mono font-semibold text-slate-800">${formatUsd(subtotal)}</span>
                      </div>
                      {effectiveDiscount > 0 && (
                        <div className="flex justify-between text-emerald-700 font-semibold">
                          <span>
                            {pricing.source === 'promo'
                              ? `Promo ${pricing.appliedPromoCode} (${pricing.discountPercent}% off):`
                              : `Automatic Discount (${pricing.discountPercent}% off):`}
                          </span>
                          <span className="font-mono">-${formatUsd(effectiveDiscount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-sm font-black text-slate-900 pt-1">
                        <span>Grand Total:</span>
                        <span className="font-mono text-emerald-700 tabular-nums">${formatUsd(total)} USD</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {formError && (
                <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span className="font-medium">{formError}</span>
                </div>
              )}

              {/* Step Navigation: Back / Next / Submit + Cancel */}
              <div className="space-y-2.5 pt-1">
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5">
                  {currentStep > 1 ? (
                    <button
                      type="button"
                      onClick={handlePrevStep}
                      className="sm:w-36 py-3.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-2xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        handleCloseOrCancel('Customer clicked Cancel Order on Contact step without completing payment')
                      }
                      className="sm:w-36 py-3.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-2xl transition-colors cursor-pointer shrink-0"
                    >
                      Cancel Order
                    </button>
                  )}

                  {currentStep < 3 ? (
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="flex-1 py-3.5 px-5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm rounded-2xl transition-all shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{currentStep === 1 ? 'Next: Payment' : 'Next: Verify'}</span>
                      <ArrowRight className="w-4 h-4 text-white" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="flex-1 py-3.5 px-5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm rounded-2xl transition-all shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Lock className="w-4 h-4 text-white" />
                      <span>Verify & Submit Order — ${formatUsd(total)} USD</span>
                      <ArrowRight className="w-4 h-4 text-white" />
                    </button>
                  )}
                </div>

                {currentStep > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      handleCloseOrCancel(
                        `Customer clicked Cancel Order on Step ${currentStep} (${
                          currentStep === 2 ? 'Payment' : 'Verify'
                        }) without completing payment`
                      )
                    }
                    className="w-full py-2 text-slate-500 hover:text-red-600 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Cancel Order
                  </button>
                )}
              </div>

              <div className="text-center text-[11px] text-slate-500 flex items-center justify-center space-x-2 pt-1">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Backed by GolfCrater 60-Day Non-Drop & Money-Back Warranty</span>
              </div>

            </form>
          )}
        </div>

      </div>
    </div>
  );
};
