import React from 'react';
import { getProductLogoUrl } from '../data/productLogos';

interface ProductLogoProps {
  productId: string;
  productName: string;
  className?: string;
  size?: 'small' | 'medium' | 'large';
}

export const ProductLogo: React.FC<ProductLogoProps> = ({
  productId,
  productName,
  className = '',
  size = 'medium',
}) => {
  const logoSrc = getProductLogoUrl(productId, productName);

  return (
    <div
      className={`relative flex items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100/80 overflow-hidden select-none ${className}`}
    >
      <div
        className={`relative z-10 flex items-center justify-center bg-white rounded-2xl border border-slate-200/80 shadow-sm transition-transform duration-300 group-hover:scale-105 ${
          size === 'small'
            ? 'w-14 h-14 p-2.5'
            : size === 'large'
            ? 'w-44 h-44 sm:w-52 sm:h-52 p-7'
            : 'w-28 h-28 sm:w-32 sm:h-32 p-4'
        }`}
      >
        <img
          src={logoSrc}
          alt={`${productName} logo`}
          className="w-full h-full object-contain"
          loading="lazy"
          decoding="async"
        />
      </div>
    </div>
  );
};
