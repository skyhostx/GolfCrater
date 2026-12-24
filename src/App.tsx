import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { PRODUCTS } from './data/products';
import { Product, ProductVariant, CartItem, Order } from './types';
import { AppRoute, getCurrentRoute, routeToPath } from './utils/navigation';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { ProductPage } from './pages/ProductPage';
import { CategoryPage } from './pages/CategoryPage';
import { ShopPage } from './pages/ShopPage';
import { SEO } from './components/SEO';
import { getCategorySeo, getProductSeo, getSiteStructuredData } from './utils/seoData';
import { FloatingContactWidget } from './components/FloatingContactWidget';
import { CustomCursor } from './components/CustomCursor';
import { ScrollProgressBar } from './components/ScrollProgressBar';
import { optimizeImageUrl, preloadImage } from './utils/imageOptimization';
import { buildFullPackageName, buildProductItemUrl } from './utils/emailNotifications';
import { Check } from 'lucide-react';

// Lazy-loaded secondary pages & heavy modals to keep initial load ultra-fast
const loadAboutPage = () => import('./pages/AboutPage');
const loadServicesPage = () => import('./pages/ServicesPage');
const loadPricingPage = () => import('./pages/PricingPage');
const loadFaqPage = () => import('./pages/FaqPage');
const loadContactPage = () => import('./pages/ContactPage');
const loadOrderTrackingPage = () => import('./pages/OrderTrackingPage');
const loadBlogPage = () => import('./pages/BlogPage');
const loadBlogPostRoute = () => import('./pages/BlogPostRoute');
const loadNotFoundPage = () => import('./pages/NotFoundPage');
const loadCartDrawer = () => import('./components/CartDrawer');
const loadCheckoutModal = () => import('./components/CheckoutModal');
const loadSearchModal = () => import('./components/SearchModal');

const AboutPage = lazy(() => loadAboutPage().then((m) => ({ default: m.AboutPage })));
const ServicesPage = lazy(() => loadServicesPage().then((m) => ({ default: m.ServicesPage })));
const PricingPage = lazy(() => loadPricingPage().then((m) => ({ default: m.PricingPage })));
const FaqPage = lazy(() => loadFaqPage().then((m) => ({ default: m.FaqPage })));
const ContactPage = lazy(() => loadContactPage().then((m) => ({ default: m.ContactPage })));
const OrderTrackingPage = lazy(() =>
  loadOrderTrackingPage().then((m) => ({ default: m.OrderTrackingPage }))
);
const BlogPage = lazy(() => loadBlogPage().then((m) => ({ default: m.BlogPage })));
const BlogPostRoute = lazy(() => loadBlogPostRoute().then((m) => ({ default: m.BlogPostRoute })));
const NotFoundPage = lazy(() => loadNotFoundPage().then((m) => ({ default: m.NotFoundPage })));
const CartDrawer = lazy(() => loadCartDrawer().then((m) => ({ default: m.CartDrawer })));
const CheckoutModal = lazy(() => loadCheckoutModal().then((m) => ({ default: m.CheckoutModal })));
const SearchModal = lazy(() => loadSearchModal().then((m) => ({ default: m.SearchModal })));

const TOP_BLOG_COVER_URLS = [
  'https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1556742044-3c52d6e88c62?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=1200&q=80',
];

let blogHeroPreloaded = false;
function preloadTopBlogImages() {
  if (blogHeroPreloaded) return;
  blogHeroPreloaded = true;
  preloadImage(
    optimizeImageUrl(TOP_BLOG_COVER_URLS[0], { width: 840, height: 525, quality: 74 })
  );
  TOP_BLOG_COVER_URLS.forEach((u) => {
    preloadImage(optimizeImageUrl(u, { width: 520, height: 325, quality: 68 }));
  });
}

function prefetchPathChunk(pathname: string) {
  const p = pathname.toLowerCase();
  if (p.startsWith('/contact')) void loadContactPage();
  else if (p.startsWith('/about')) void loadAboutPage();
  else if (p.startsWith('/services')) void loadServicesPage();
  else if (p.startsWith('/pricing')) void loadPricingPage();
  else if (p.startsWith('/faq')) void loadFaqPage();
  else if (p.startsWith('/track-order')) void loadOrderTrackingPage();
  else if (p === '/blog') {
    void loadBlogPage();
    preloadTopBlogImages();
  } else if (p.startsWith('/blog/')) {
    void loadBlogPostRoute();
  }
}

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() => getCurrentRoute());
  const [routeKey, setRouteKey] = useState<number>(0);

  // Modal and Drawer states
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  const buildCartItemId = (productId: string, variant: ProductVariant, customReq?: string) =>
    `${productId}::${variant.id}::${variant.name.trim().toLowerCase()}::${(customReq || '').trim().toLowerCase()}`;

  // Cart & Orders state persisted in localStorage
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('golfcrater_cart');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (it): it is CartItem =>
            Boolean(
              it &&
                typeof it.productId === 'string' &&
                it.variant &&
                typeof it.variant.id === 'string' &&
                typeof it.variant.name === 'string' &&
                typeof it.variant.price === 'number'
            )
        )
        .map((it) => ({
          ...it,
          cartItemId:
            it.cartItemId ||
            `${it.productId}::${it.variant.id}::${it.variant.name.trim().toLowerCase()}::${(it.customRequirements || '').trim().toLowerCase()}`,
          packageName: it.packageName || buildFullPackageName(it.productName, it.variant.name),
          productUrl: it.productUrl || buildProductItemUrl(it.productId),
          variant: { ...it.variant },
          quantity: Math.max(1, Math.floor(Number(it.quantity) || 1)),
        }));
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem('golfcrater_orders');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [checkoutDiscount, setCheckoutDiscount] = useState<number>(0);
  const [appliedPromoCode, setAppliedPromoCode] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2600);
  }, []);

  // Warm-prefetch lazy modules on hover and during browser idle so every click opens with 0ms wait
  useEffect(() => {
    const handlePointerOver = (e: PointerEvent) => {
      if (!(e.target instanceof Element)) return;
      const anchor = e.target.closest('a[href]');
      if (anchor) {
        const href = anchor.getAttribute('href');
        if (href && href.startsWith('/')) {
          prefetchPathChunk(href);
        }
      }
      const cartBtn = e.target.closest('#cart-header-trigger');
      if (cartBtn) {
        void loadCartDrawer();
        void loadCheckoutModal();
      }
      const searchBtn = e.target.closest('#search-header-trigger');
      if (searchBtn) {
        void loadSearchModal();
      }
    };

    document.addEventListener('pointerover', handlePointerOver, { passive: true });

    const warmAll = () => {
      void loadCartDrawer();
      void loadSearchModal();
      void loadContactPage();
      void loadOrderTrackingPage();
      void loadPricingPage();
      void loadServicesPage();
      void loadAboutPage();
      void loadFaqPage();
      void loadCheckoutModal();
    };

    let idleHandle: number | undefined;
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

    if ('requestIdleCallback' in window) {
      idleHandle = (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(
        warmAll,
        { timeout: 600 }
      );
    } else {
      timeoutHandle = setTimeout(warmAll, 250);
    }

    return () => {
      document.removeEventListener('pointerover', handlePointerOver);
      if (idleHandle && 'cancelIdleCallback' in window) {
        (window as Window & { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(idleHandle);
      }
      if (timeoutHandle) clearTimeout(timeoutHandle);
    };
  }, []);

  // Browser Back/Forward synchronization
  useEffect(() => {
    if (window.location.hash || (window.location.search && window.location.search.startsWith('?/'))) {
      const normalizedRoute = getCurrentRoute();
      const cleanPath = routeToPath(normalizedRoute);
      window.history.replaceState(null, '', cleanPath);
      setCurrentRoute(normalizedRoute);
    }

    const handleLocationChange = () => {
      const newRoute = getCurrentRoute();
      setCurrentRoute(newRoute);
      setRouteKey((k) => k + 1);
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  // Ultra-fast instant SPA navigation with clean URL updates and fresh route mount
  const navigateTo = useCallback((route: AppRoute) => {
    const newPath = routeToPath(route);
    if (window.location.pathname !== newPath || window.location.search || window.location.hash) {
      window.history.pushState(null, '', newPath);
    }
    setCurrentRoute(route);
    setRouteKey((k) => k + 1);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('golfcrater_cart', JSON.stringify(cart));
    } catch (e) {
      console.error(e);
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('golfcrater_orders', JSON.stringify(orders));
    } catch (e) {
      console.error(e);
    }
  }, [orders]);

  // Cart actions
  const handleAddToCart = useCallback(
    (product: Product, variant: ProductVariant, customReq?: string, quantity = 1) => {
      void loadCartDrawer();
      void loadCheckoutModal();
      const safeQty = Math.max(1, Math.floor(Number(quantity) || 1));
      const normalizedReq = (customReq || '').trim();
      const targetLineId = buildCartItemId(product.id, variant, normalizedReq);

      setCart((prev) => {
        const existingIdx = prev.findIndex((it) => {
          const itemLineId =
            it.cartItemId || buildCartItemId(it.productId, it.variant, it.customRequirements);
          return itemLineId === targetLineId;
        });

        if (existingIdx > -1) {
          const next = [...prev];
          next[existingIdx] = {
            ...next[existingIdx],
            cartItemId: targetLineId,
            quantity: next[existingIdx].quantity + safeQty,
          };
          return next;
        }

        return [
          ...prev,
          {
            cartItemId: targetLineId,
            productId: product.id,
            productName: product.name,
            packageName: buildFullPackageName(product.name, variant.name),
            productUrl: buildProductItemUrl(product.id),
            productImage: product.image,
            category: product.category,
            variant: { ...variant },
            quantity: safeQty,
            customRequirements: normalizedReq || undefined,
          },
        ];
      });

      showToast(
        safeQty > 1
          ? `Added ${safeQty} × ${product.name} (${variant.name}) to cart!`
          : `Added ${product.name} (${variant.name}) to cart!`
      );
    },
    [showToast]
  );

  const handleBuyNow = useCallback(
    (product: Product, variant: ProductVariant, customReq?: string, quantity = 1) => {
      void loadCheckoutModal();
      const safeQty = Math.max(1, Math.floor(Number(quantity) || 1));
      const normalizedReq = (customReq || '').trim();
      const targetLineId = buildCartItemId(product.id, variant, normalizedReq);

      setCart((prev) => {
        const existingIdx = prev.findIndex((it) => {
          const itemLineId =
            it.cartItemId || buildCartItemId(it.productId, it.variant, it.customRequirements);
          return itemLineId === targetLineId;
        });
        if (existingIdx > -1) {
          return prev;
        }
        return [
          ...prev,
          {
            cartItemId: targetLineId,
            productId: product.id,
            productName: product.name,
            packageName: buildFullPackageName(product.name, variant.name),
            productUrl: buildProductItemUrl(product.id),
            productImage: product.image,
            category: product.category,
            variant: { ...variant },
            quantity: safeQty,
            customRequirements: normalizedReq || undefined,
          },
        ];
      });
      setCheckoutModalOpen(true);
    },
    []
  );

  const handleUpdateCartQuantity = useCallback(
    (index: number, quantity: number) => {
      if (quantity <= 0) {
        setCart((prev) => prev.filter((_, i) => i !== index));
        showToast('Item removed from cart.');
        return;
      }
      setCart((prev) => {
        const next = [...prev];
        next[index] = { ...next[index], quantity };
        return next;
      });
    },
    [showToast]
  );

  const handleRemoveCartItem = useCallback(
    (index: number) => {
      setCart((prev) => prev.filter((_, i) => i !== index));
      showToast('Item removed from cart.');
    },
    [showToast]
  );

  const handleClearCart = useCallback(() => {
    setCart([]);
    showToast('Cart cleared.');
  }, [showToast]);

  const handleProceedToCheckout = useCallback((discountAmount: number, discountCode: string) => {
    setCheckoutDiscount(discountAmount);
    setAppliedPromoCode(discountCode);
    setCartDrawerOpen(false);
    setCheckoutModalOpen(true);
  }, []);

  const handleOrderCompleted = useCallback(
    (newOrder: Order) => {
      setOrders((prev) => {
        const next = [newOrder, ...prev];
        try {
          localStorage.setItem('golfcrater_orders', JSON.stringify(next));
        } catch (e) {
          console.error(e);
        }
        return next;
      });
      setCart([]);
      setCheckoutDiscount(0);
      setAppliedPromoCode('');
      try {
        localStorage.setItem('golfcrater_cart', JSON.stringify([]));
      } catch (e) {
        console.error(e);
      }
      showToast(`Order ${newOrder.id} placed successfully!`);
    },
    [showToast]
  );

  const renderCurrentPage = () => {
    switch (currentRoute.page) {
      case 'shop':
        return (
          <>
            <SEO
              title="Shop Digital Services, Verified Accounts & Reviews | GolfCrater"
              description="Browse our complete catalog of verified digital products, business accounts, crypto exchanges, reputation reviews, and marketing infrastructure."
              canonicalUrl="/shop"
              breadcrumbs={[
                { name: 'Home', url: '/' },
                { name: 'Shop', url: '/shop' },
              ]}
            />
            <ShopPage
              products={PRODUCTS}
              onNavigate={navigateTo}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
            />
          </>
        );

      case 'category': {
        const catSeo = getCategorySeo(currentRoute.category);
        return (
          <>
            <SEO
              title={catSeo.title}
              description={catSeo.description}
              canonicalUrl={catSeo.canonical}
              breadcrumbs={[
                { name: 'Home', url: '/' },
                { name: currentRoute.category, url: catSeo.canonical },
              ]}
            />
            <CategoryPage
              category={currentRoute.category}
              products={PRODUCTS}
              onNavigate={navigateTo}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
            />
          </>
        );
      }

      case 'product': {
        const foundProduct = PRODUCTS.find(
          (p) => p.id === currentRoute.productId || p.slug === currentRoute.productId
        );
        if (!foundProduct) {
          return <NotFoundPage onNavigate={navigateTo} />;
        }
        const prodSeo = getProductSeo(foundProduct);
        return (
          <>
            <SEO
              title={prodSeo.title}
              description={prodSeo.description}
              canonicalUrl={prodSeo.canonicalUrl}
              ogType="product"
              breadcrumbs={[
                { name: 'Home', url: '/' },
                { name: foundProduct.category, url: routeToPath({ page: 'category', category: foundProduct.category }) },
                { name: foundProduct.name, url: prodSeo.canonicalUrl },
              ]}
              jsonLd={prodSeo.jsonLd}
            />
            <ProductPage
              product={foundProduct}
              cartItems={cart}
              onNavigate={navigateTo}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
            />
          </>
        );
      }

      case 'about':
        return <AboutPage onNavigate={navigateTo} />;

      case 'services':
        return <ServicesPage onNavigate={navigateTo} />;

      case 'pricing':
        return <PricingPage onNavigate={navigateTo} />;

      case 'blog':
        return <BlogPage onNavigate={navigateTo} />;

      case 'blog-post':
        return (
          <BlogPostRoute
            postSlug={currentRoute.postSlug}
            products={PRODUCTS}
            onNavigate={navigateTo}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
          />
        );

      case 'faq':
        return <FaqPage onNavigate={navigateTo} />;

      case 'contact':
        return (
          <>
            <SEO
              title="Contact Customer Support & 24/7 Live Desk | GolfCrater"
              description="Get in touch with GolfCrater customer support for assistance with verified digital accounts, orders, payment verification, and service inquiries."
              canonicalUrl="/contact"
              breadcrumbs={[
                { name: 'Home', url: '/' },
                { name: 'Contact', url: '/contact' },
              ]}
            />
            <ContactPage onNavigate={navigateTo} />
          </>
        );

      case 'track-order':
        return (
          <>
            <SEO
              title="Track Order Status & Delivery Credentials | GolfCrater"
              description="Secure live tracking for your GolfCrater order. Check delivery status, fulfillment progress, and retrieve verification documentation."
              canonicalUrl="/track-order"
              breadcrumbs={[
                { name: 'Home', url: '/' },
                { name: 'Track Order', url: '/track-order' },
              ]}
            />
            <OrderTrackingPage orders={orders} onNavigate={navigateTo} />
          </>
        );

      case 'not-found':
        return <NotFoundPage onNavigate={navigateTo} />;

      case 'home':
      default:
        return (
          <>
            <SEO
              title="GolfCrater | Verified Digital Marketplace & Professional Business Services"
              description="GolfCrater is the premier verified digital marketplace for business accounts, 5-star reputation reviews, aged Gmails, and SMTP relay services with instant processing."
              canonicalUrl="/"
              breadcrumbs={[{ name: 'Home', url: '/' }]}
              jsonLd={getSiteStructuredData()}
            />
            <HomePage
              products={PRODUCTS}
              onNavigate={navigateTo}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
            />
          </>
        );
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col font-sans">
      {/* Sleek Adaptive Custom Cursor */}
      <CustomCursor />

      {/* Smooth GPU Scroll Progress Bar */}
      <ScrollProgressBar />

      {/* Instant Route Progress Indicator */}
      {routeKey > 0 && (
        <div
          key={`progress-${routeKey}`}
          aria-hidden="true"
          className="fixed top-0 inset-x-0 h-[2.5px] bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600 z-50 pointer-events-none route-progress-bar"
        />
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="animate-faq-reveal fixed bottom-6 left-6 z-50 bg-[#0B1120] text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-xl flex items-center space-x-2.5 border border-slate-800">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Floating Instant Contact Buttons (Telegram @Go2Rapid & WhatsApp +12534080049) */}
      <FloatingContactWidget />

      {/* Primary Sticky Header */}
      <Navbar
        products={PRODUCTS}
        currentRoute={currentRoute}
        onNavigate={navigateTo}
        cartCount={cart.reduce((sum, it) => sum + it.quantity, 0)}
        onOpenCart={() => setCartDrawerOpen(true)}
        onOpenSearch={() => setSearchModalOpen(true)}
      />

      {/* Main Page Content Body */}
      <main className="flex-1">
        <Suspense fallback={<div className="min-h-[60vh] bg-white" />}>
          {renderCurrentPage()}
        </Suspense>
      </main>

      {/* Footer */}
      <Footer onNavigate={navigateTo} />

      {/* Slide-out Cart Drawer */}
      {cartDrawerOpen && (
        <Suspense fallback={null}>
          <CartDrawer
            isOpen={cartDrawerOpen}
            onClose={() => setCartDrawerOpen(false)}
            items={cart}
            initialPromoCode={appliedPromoCode}
            onPromoCodeChange={setAppliedPromoCode}
            onUpdateQuantity={handleUpdateCartQuantity}
            onRemoveItem={handleRemoveCartItem}
            onClearCart={handleClearCart}
            onProceedToCheckout={handleProceedToCheckout}
          />
        </Suspense>
      )}

      {/* Integrated Secure Payment Gateway Checkout Modal */}
      {checkoutModalOpen && (
        <Suspense fallback={null}>
          <CheckoutModal
            isOpen={checkoutModalOpen}
            onClose={() => setCheckoutModalOpen(false)}
            items={cart}
            discount={checkoutDiscount}
            discountCode={appliedPromoCode}
            onPromoCodeChange={setAppliedPromoCode}
            onOrderComplete={handleOrderCompleted}
          />
        </Suspense>
      )}

      {/* Search Modal */}
      {searchModalOpen && (
        <Suspense fallback={null}>
          <SearchModal
            isOpen={searchModalOpen}
            onClose={() => setSearchModalOpen(false)}
            products={PRODUCTS}
            onSelectProduct={(p) => {
              setSearchModalOpen(false);
              navigateTo({ page: 'product', productId: p.id });
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
