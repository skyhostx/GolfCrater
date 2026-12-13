import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  ShoppingBag,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  Star,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { Product } from '../types';
import { AppRoute, routeToPath } from '../utils/navigation';
import { getProductLogoUrl } from '../data/productLogos';

interface NavbarProps {
  products: Product[];
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenSearch: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  products,
  currentRoute,
  onNavigate,
  cartCount,
  onOpenCart,
  onOpenSearch,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [expandedMobileCategories, setExpandedMobileCategories] = useState<Record<string, boolean>>({});

  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const navRef = useRef<HTMLDivElement | null>(null);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, route: AppRoute, closeMobile = true) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate(route);
    setActiveDropdown(null);
    if (closeMobile) {
      setMobileMenuOpen(false);
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setActiveDropdown(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveDropdown(null);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const getCategoryProducts = (cat: string): Product[] => {
    if (!products) return [];
    if (cat === 'Reviews Service' || cat === 'Reviews') {
      return products.filter(
        (p) => (p.category as string) === 'Reviews' || (p.category as string) === 'Reviews Service'
      );
    }
    return products.filter((p) => p.category === cat);
  };

  const navLinks: { label: string; route?: AppRoute; category?: string }[] = [
    { label: 'Accounts', category: 'Account', route: { page: 'category', category: 'Account' } },
    { label: 'Banking', category: 'Bank Account', route: { page: 'category', category: 'Bank Account' } },
    { label: 'Crypto', category: 'Crypto Account', route: { page: 'category', category: 'Crypto Account' } },
    { label: 'Reviews', category: 'Reviews Service', route: { page: 'category', category: 'Reviews Service' } },
    { label: 'Social', category: 'SMM Account', route: { page: 'category', category: 'SMM Account' } },
    { label: 'Email', category: 'Email Service', route: { page: 'category', category: 'Email Service' } },
    { label: 'More', category: 'Other', route: { page: 'category', category: 'Other' } },
    { label: 'Shop', route: { page: 'shop' } },
    { label: 'Contact', route: { page: 'contact' } },
  ];

  const handleMouseEnter = (category: string) => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    setActiveDropdown(category);
  };

  const handleMouseLeave = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    hoverTimeoutRef.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 180);
  };

  const toggleMobileCategory = (cat: string) => {
    setExpandedMobileCategories((prev) => ({
      ...prev,
      [cat]: !prev[cat],
    }));
  };

  const isLinkActive = (item: (typeof navLinks)[0]) => {
    if (item.route?.page === 'home' && currentRoute.page === 'home') return true;
    if (item.route?.page === 'shop' && currentRoute.page === 'shop') return true;
    if (item.route?.page === 'contact' && currentRoute.page === 'contact') return true;
    if (
      item.category &&
      currentRoute.page === 'category' &&
      currentRoute.category.toLowerCase() === item.category.toLowerCase()
    ) {
      return true;
    }
    return false;
  };

  return (
    <header
      id="main-header"
      ref={navRef}
      className={`sticky top-0 z-40 transition-all duration-200 border-b ${
        isScrolled
          ? 'bg-white/90 backdrop-blur-xl border-slate-200/90 shadow-sm shadow-slate-900/5'
          : 'bg-white border-slate-200/70'
      }`}
    >
      {/* Sleek Top Utility Bar */}
      <div className="bg-[#0B1120] text-slate-300 text-xs py-2 px-4 hidden md:block">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-emerald-400 font-semibold">10% OFF ($500+)</span>
            <span className="text-slate-500">|</span>
            <span>
              Apply code <strong className="font-mono text-white font-semibold tracking-wide">GOLF20</strong> on orders over $500 · Up to 3% auto savings ($51–$500)
            </span>
          </div>
          <div className="flex items-center space-x-5">
            <a
              href={routeToPath({ page: 'track-order' })}
              onClick={(e) => handleLinkClick(e, { page: 'track-order' })}
              className="hover:text-white transition-colors font-medium"
            >
              Track Order
            </a>
            <a
              href="https://t.me/Go2Rapid?text=Hello%20GolfCrater%2C%20I%20need%20assistance%20with%20an%20inquiry"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 hover:text-emerald-300 transition-colors font-medium"
            >
              Telegram: @Go2Rapid
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Modern Brand Mark */}
          <a
            id="logo-brand-btn"
            href={routeToPath({ page: 'home' })}
            onClick={(e) => handleLinkClick(e, { page: 'home' })}
            className="flex items-center space-x-2.5 group whitespace-nowrap shrink-0"
            aria-label="GolfCrater Home"
          >
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm shadow-emerald-600/25 group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <span className="font-display text-xl font-extrabold tracking-tight text-slate-900">
              Golf<span className="text-emerald-600">Crater</span>
            </span>
          </a>

          {/* Primary Navigation */}
          <nav className="hidden lg:flex items-center space-x-0.5 xl:space-x-1 relative" aria-label="Main Navigation">
            {navLinks.map((link) => {
              const isCategory = !!link.category;
              const catProducts = isCategory ? getCategoryProducts(link.category!) : [];
              const hasSubmenu = isCategory && catProducts.length > 0;
              const isActive = isLinkActive(link);
              const isDropdownOpen = activeDropdown === link.category;

              if (!hasSubmenu) {
                return (
                  <a
                    key={link.label}
                    id={`nav-link-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
                    href={link.route ? routeToPath(link.route) : '#'}
                    onClick={(e) => {
                      if (link.route) handleLinkClick(e, link.route);
                    }}
                    className={`px-3 py-2 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'text-emerald-700 bg-emerald-50'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              }

              return (
                <div
                  key={link.label}
                  className="relative"
                  onMouseEnter={() => handleMouseEnter(link.category!)}
                  onMouseLeave={handleMouseLeave}
                >
                  <a
                    id={`nav-cat-btn-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
                    href={routeToPath({ page: 'category', category: link.category! })}
                    onClick={(e) => {
                      if (link.route) handleLinkClick(e, link.route);
                      setActiveDropdown(null);
                    }}
                    className={`px-3 py-2 rounded-lg text-[13px] font-semibold transition-colors flex items-center space-x-1 whitespace-nowrap shrink-0 ${
                      isActive || isDropdownOpen
                        ? 'text-emerald-700 bg-emerald-50'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                    }`}
                    aria-expanded={isDropdownOpen}
                    aria-haspopup="true"
                  >
                    <span>{link.label}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
                        isDropdownOpen ? 'rotate-180 text-emerald-600' : ''
                      }`}
                    />
                  </a>

                  {isDropdownOpen && (
                    <div
                      className="absolute top-full left-0 mt-1.5 w-88 sm:w-96 bg-white rounded-2xl shadow-2xl shadow-slate-900/12 border border-slate-200/90 py-2.5 z-50"
                      onMouseEnter={() => handleMouseEnter(link.category!)}
                      onMouseLeave={handleMouseLeave}
                    >
                      <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
                        <div>
                          <span className="font-display text-sm font-bold text-slate-900 block">
                            {link.category}
                          </span>
                          <span className="text-xs text-slate-500 tabular-nums">
                            {catProducts.length} verified listings
                          </span>
                        </div>
                        <a
                          href={routeToPath({ page: 'category', category: link.category! })}
                          onClick={(e) => handleLinkClick(e, { page: 'category', category: link.category! })}
                          className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center space-x-1"
                        >
                          <span>View all</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </a>
                      </div>

                      <div className="max-h-80 overflow-y-auto px-2 py-1.5 space-y-0.5">
                        {catProducts.map((product) => (
                          <a
                            key={product.id}
                            id={`submenu-product-${product.id}`}
                            href={routeToPath({ page: 'product', productId: product.id })}
                            onClick={(e) => handleLinkClick(e, { page: 'product', productId: product.id })}
                            className="w-full text-left p-2.5 rounded-xl hover:bg-slate-50 group transition-colors flex items-center space-x-3"
                          >
                            <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-50 shrink-0 border border-slate-200/80 p-1.5 flex items-center justify-center">
                              <img
                                src={getProductLogoUrl(product.id, product.name)}
                                alt={product.name}
                                width={40}
                                height={40}
                                className="w-full h-full object-contain"
                                loading="eager"
                                decoding="sync"
                              />
                            </div>

                            <div className="flex-1 min-w-0">
                              <h4 className="text-xs font-bold text-slate-900 group-hover:text-emerald-600 truncate">
                                {product.name}
                              </h4>
                              <div className="flex items-center space-x-1.5 mt-0.5 text-[11px] text-slate-500">
                                <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                                <span className="tabular-nums font-semibold text-slate-700">{product.rating}</span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{product.specifications.deliveryTime}</span>
                              </div>
                            </div>

                            <span className="font-mono text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg tabular-nums shrink-0">
                              ${product.startingPrice}
                            </span>
                          </a>
                        ))}
                      </div>

                      <div className="px-4 pt-2.5 pb-1 border-t border-slate-100">
                        <a
                          href={routeToPath({ page: 'category', category: link.category! })}
                          onClick={(e) => handleLinkClick(e, { page: 'category', category: link.category! })}
                          className="w-full py-1.5 text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center justify-between"
                        >
                          <span>Explore all {link.category}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Right Utility Actions */}
          <div className="flex items-center space-x-2 shrink-0">
            <button
              id="search-header-trigger"
              onClick={onOpenSearch}
              className="p-2.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              title="Search marketplace"
              aria-label="Search marketplace"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <button
              id="cart-header-trigger"
              onClick={onOpenCart}
              className="inline-flex items-center space-x-2 px-4 py-2.5 text-xs font-bold text-white bg-[#0B1120] hover:bg-emerald-600 rounded-xl transition-colors cursor-pointer whitespace-nowrap shadow-xs"
              aria-label="Open shopping cart"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Cart</span>
              <span className="font-mono tabular-nums px-1.5 py-0.5 text-[11px] rounded-md bg-white/15 text-white">
                {cartCount}
              </span>
            </button>

            <button
              id="mobile-menu-toggle-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 text-slate-800 lg:hidden rounded-xl hover:bg-slate-100"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-3 shadow-xl max-h-[82vh] overflow-y-auto">
          <div className="pb-3 border-b border-slate-100">
            <button
              onClick={() => {
                onOpenSearch();
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-center space-x-2 py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
            >
              <Search className="w-4 h-4 text-slate-500" />
              <span>Search accounts &amp; services</span>
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {navLinks.map((link) => {
              const isCategory = !!link.category;
              const catProducts = isCategory ? getCategoryProducts(link.category!) : [];
              const hasSubmenu = isCategory && catProducts.length > 0;
              const isExpanded = isCategory && !!expandedMobileCategories[link.category!];

              if (!hasSubmenu) {
                return (
                  <a
                    key={link.label}
                    href={link.route ? routeToPath(link.route) : '#'}
                    onClick={(e) => {
                      if (link.route) handleLinkClick(e, link.route);
                    }}
                    className="w-full text-left px-2 py-3 text-sm font-semibold flex items-center justify-between text-slate-900"
                  >
                    <span>{link.label}</span>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </a>
                );
              }

              return (
                <div key={link.label} className="py-1">
                  <div className="flex items-center justify-between px-2 py-2">
                    <a
                      href={routeToPath({ page: 'category', category: link.category! })}
                      onClick={(e) => handleLinkClick(e, { page: 'category', category: link.category! })}
                      className="flex items-center space-x-2 text-left flex-1"
                    >
                      <span className="text-sm font-semibold text-slate-900">{link.category}</span>
                      <span className="font-mono text-xs text-slate-400 tabular-nums">({catProducts.length})</span>
                    </a>

                    <button
                      onClick={() => toggleMobileCategory(link.category!)}
                      className="p-2 text-slate-500 hover:text-slate-900 cursor-pointer"
                      aria-label={`Toggle ${link.category} submenu`}
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-150 ${
                          isExpanded ? 'rotate-180 text-emerald-600' : ''
                        }`}
                      />
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="pl-3 pr-1 pb-2 space-y-1">
                      {catProducts.map((prod) => (
                        <a
                          key={prod.id}
                          href={routeToPath({ page: 'product', productId: prod.id })}
                          onClick={(e) => handleLinkClick(e, { page: 'product', productId: prod.id })}
                          className="w-full text-left py-2 px-2.5 rounded-xl hover:bg-slate-50 flex items-center justify-between"
                        >
                          <span className="text-xs font-medium text-slate-700 truncate pr-2">{prod.name}</span>
                          <span className="font-mono text-xs font-semibold text-emerald-600 tabular-nums shrink-0">
                            ${prod.startingPrice}
                          </span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
};
