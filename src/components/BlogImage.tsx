import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Image as ImageIcon, ShieldCheck } from 'lucide-react';
import {
  buildResponsiveSrcSet,
  isImageLoaded,
  markImageLoaded,
  optimizeImageUrl,
} from '../utils/imageOptimization';

export type BlogImageVariant = 'card' | 'featured' | 'banner' | 'section';

interface BlogImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackCategory?: string;
  priority?: boolean;
  variant?: BlogImageVariant;
}

const VARIANT_CONFIG: Record<
  BlogImageVariant,
  {
    width: number;
    height: number;
    quality: number;
    widths: number[];
    aspectRatio: number;
    sizes: string;
  }
> = {
  card: {
    width: 520,
    height: 325,
    quality: 68,
    widths: [360, 520, 720],
    aspectRatio: 16 / 10,
    sizes: '(max-width: 768px) 92vw, (max-width: 1024px) 46vw, 380px',
  },
  featured: {
    width: 840,
    height: 525,
    quality: 74,
    widths: [480, 720, 960],
    aspectRatio: 16 / 10,
    sizes: '(max-width: 1024px) 95vw, 720px',
  },
  banner: {
    width: 960,
    height: 540,
    quality: 74,
    widths: [480, 800, 1080],
    aspectRatio: 16 / 9,
    sizes: '(max-width: 1024px) 95vw, 960px',
  },
  section: {
    width: 760,
    height: 428,
    quality: 72,
    widths: [480, 760, 960],
    aspectRatio: 16 / 9,
    sizes: '(max-width: 1024px) 92vw, 760px',
  },
};

const DEFAULT_FALLBACK_URL =
  'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=640&h=400&fm=webp&q=70';

export const BlogImage: React.FC<BlogImageProps> = React.memo(({
  src,
  alt,
  className = '',
  fallbackCategory,
  priority = false,
  variant = 'card',
}) => {
  const cfg = VARIANT_CONFIG[variant];

  const optimizedSrc = useMemo(
    () =>
      optimizeImageUrl(src, {
        width: cfg.width,
        height: cfg.height,
        quality: cfg.quality,
      }),
    [src, cfg.width, cfg.height, cfg.quality]
  );

  const responsiveSrcSet = useMemo(
    () => buildResponsiveSrcSet(src, cfg.widths, cfg.aspectRatio, cfg.quality),
    [src, cfg.widths, cfg.aspectRatio, cfg.quality]
  );

  const [currentSrc, setCurrentSrc] = useState<string>(optimizedSrc);
  const [useSrcSet, setUseSrcSet] = useState<boolean>(true);
  const [hasError, setHasError] = useState<boolean>(false);
  const [hasFallbackFailed, setHasFallbackFailed] = useState<boolean>(false);
  const [isLoaded, setIsLoaded] = useState<boolean>(() => isImageLoaded(optimizedSrc));
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setCurrentSrc(optimizedSrc);
    setUseSrcSet(true);
    setHasError(false);
    setHasFallbackFailed(false);
    const alreadyCached = isImageLoaded(optimizedSrc);
    setIsLoaded(alreadyCached);
  }, [optimizedSrc]);

  // Immediately reveal browser-cached images without waiting for onLoad
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      markImageLoaded(currentSrc);
      setIsLoaded(true);
    }
  }, [currentSrc]);

  const handleLoad = () => {
    markImageLoaded(currentSrc);
    setIsLoaded(true);
  };

  const handleError = () => {
    if (!hasError && currentSrc !== DEFAULT_FALLBACK_URL) {
      setHasError(true);
      setUseSrcSet(false);
      setCurrentSrc(DEFAULT_FALLBACK_URL);
    } else {
      setHasFallbackFailed(true);
    }
  };

  if (hasFallbackFailed) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center p-6 bg-linear-to-br from-slate-900 via-slate-800 to-slate-950 text-white relative select-none overflow-hidden ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] opacity-40 pointer-events-none" />
        <div className="relative z-10 flex flex-col items-center text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <ImageIcon className="w-6 h-6" />
          </div>
          {fallbackCategory && (
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/80 px-2.5 py-0.5 rounded-md border border-emerald-800/60">
              {fallbackCategory}
            </span>
          )}
          <p className="text-xs font-semibold text-slate-300 max-w-[85%] line-clamp-2">
            {alt}
          </p>
          <div className="flex items-center space-x-1 text-[10px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>GolfCrater Verified Architecture</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden bg-slate-100 ${className}`}>
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-slate-100 via-slate-200/70 to-slate-100 animate-pulse"
        />
      )}

      <img
        ref={imgRef}
        src={currentSrc}
        srcSet={useSrcSet ? responsiveSrcSet : undefined}
        sizes={useSrcSet && responsiveSrcSet ? cfg.sizes : undefined}
        width={cfg.width}
        height={cfg.height}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding={priority ? 'sync' : 'async'}
        onLoad={handleLoad}
        onError={handleError}
        className={`w-full h-full object-cover transition-opacity duration-150 ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
});
