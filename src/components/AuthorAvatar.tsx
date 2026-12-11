import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  isImageLoaded,
  markImageLoaded,
  optimizeImageUrl,
} from '../utils/imageOptimization';

interface AuthorAvatarProps {
  src: string;
  name: string;
  className?: string;
}

export const AuthorAvatar: React.FC<AuthorAvatarProps> = React.memo(({
  src,
  name,
  className = 'w-8 h-8 rounded-full border border-slate-200',
}) => {
  const optimizedSrc = useMemo(
    () =>
      optimizeImageUrl(src, {
        width: 96,
        height: 96,
        quality: 68,
        cropFaces: true,
      }),
    [src]
  );

  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(() => isImageLoaded(optimizedSrc));
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setHasError(false);
    setIsLoaded(isImageLoaded(optimizedSrc));
  }, [optimizedSrc]);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      markImageLoaded(optimizedSrc);
      setIsLoaded(true);
    }
  }, [optimizedSrc]);

  const initials = useMemo(() => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase() || 'GC';
  }, [name]);

  if (hasError || !optimizedSrc) {
    return (
      <div
        className={`bg-slate-900 text-emerald-400 flex items-center justify-center font-bold text-[10px] uppercase shrink-0 select-none ${className}`}
        title={name}
      >
        {initials}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-slate-100 shrink-0 ${className}`}>
      {!isLoaded && (
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center bg-slate-900/90 text-emerald-400 font-bold text-[10px] select-none"
        >
          {initials}
        </span>
      )}
      <img
        ref={imgRef}
        src={optimizedSrc}
        width={96}
        height={96}
        alt={name}
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        onLoad={() => {
          markImageLoaded(optimizedSrc);
          setIsLoaded(true);
        }}
        onError={() => setHasError(true)}
        className={`w-full h-full object-cover transition-opacity duration-150 ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
});
