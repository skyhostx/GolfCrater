// High-performance image URL optimization, responsive srcSet generation, and load cache

export interface ImageOptimizeOptions {
  width: number;
  height?: number;
  quality?: number;
  cropFaces?: boolean;
}

// Tracks URLs that have already completed loading in this session so revisits render in 0ms
const loadedImageUrls = new Set<string>();
const preloadingImageUrls = new Set<string>();

export function markImageLoaded(url: string): void {
  if (url) loadedImageUrls.add(url);
}

export function isImageLoaded(url: string): boolean {
  return Boolean(url) && loadedImageUrls.has(url);
}

/**
 * Rewrites Unsplash URLs to serve compressed WebP images sized to exact display dimensions.
 * Leaves data URIs and non-Unsplash URLs untouched.
 */
export function optimizeImageUrl(
  rawUrl: string,
  { width, height, quality = 70, cropFaces = false }: ImageOptimizeOptions
): string {
  if (!rawUrl || rawUrl.startsWith('data:') || !rawUrl.includes('images.unsplash.com')) {
    return rawUrl;
  }

  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.set('auto', 'format');
    parsed.searchParams.set('fm', 'webp');
    parsed.searchParams.set('fit', 'crop');
    parsed.searchParams.set('w', String(width));
    if (height) {
      parsed.searchParams.set('h', String(height));
    } else {
      parsed.searchParams.delete('h');
    }
    if (cropFaces) {
      parsed.searchParams.set('crop', 'faces,entropy');
    }
    parsed.searchParams.set('q', String(quality));
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

/**
 * Builds a responsive WebP srcSet string for Unsplash URLs so mobile and desktop screens
 * only download the resolution they actually need.
 */
export function buildResponsiveSrcSet(
  rawUrl: string,
  widths: number[],
  aspectRatio?: number,
  quality = 70
): string | undefined {
  if (!rawUrl || rawUrl.startsWith('data:') || !rawUrl.includes('images.unsplash.com')) {
    return undefined;
  }

  return widths
    .map((w) => {
      const h = aspectRatio ? Math.round(w / aspectRatio) : undefined;
      return `${optimizeImageUrl(rawUrl, { width: w, height: h, quality })} ${w}w`;
    })
    .join(', ');
}

/**
 * Quietly preloads an optimized image into the browser cache without blocking rendering.
 */
export function preloadImage(url: string): void {
  if (typeof window === 'undefined' || !url || loadedImageUrls.has(url) || preloadingImageUrls.has(url)) {
    return;
  }
  preloadingImageUrls.add(url);
  const img = new Image();
  img.referrerPolicy = 'no-referrer';
  img.decoding = 'async';
  img.onload = () => {
    loadedImageUrls.add(url);
    preloadingImageUrls.delete(url);
  };
  img.onerror = () => {
    preloadingImageUrls.delete(url);
  };
  img.src = url;
}
