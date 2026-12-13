import React, { useEffect, useRef, useState } from 'react';

export type RevealVariant = 'up' | 'down' | 'left' | 'right' | 'zoom';

interface ScrollRevealProps {
  children: React.ReactNode;
  variant?: RevealVariant;
  delay?: number;
  className?: string;
}

// Single shared IntersectionObserver across the entire app for minimal overhead
type ObserverCallback = () => void;
const observedElements = new WeakMap<Element, ObserverCallback>();
let sharedObserver: IntersectionObserver | null = null;

function getSharedObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
    return null;
  }
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const cb = observedElements.get(entry.target);
            if (cb) {
              cb();
              observedElements.delete(entry.target);
              sharedObserver?.unobserve(entry.target);
            }
          }
        }
      },
      {
        threshold: 0.06,
        rootMargin: '0px 0px -36px 0px',
      }
    );
  }
  return sharedObserver;
}

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  variant = 'up',
  delay = 0,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;

    // Immediately reveal if already inside viewport on mount
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
      setVisible(true);
      return;
    }

    const observer = getSharedObserver();
    if (!observer) {
      setVisible(true);
      return;
    }

    observedElements.set(node, () => setVisible(true));
    observer.observe(node);

    return () => {
      observedElements.delete(node);
      observer.unobserve(node);
    };
  }, [visible]);

  return (
    <div
      ref={ref}
      style={delay > 0 ? { transitionDelay: `${delay}ms` } : undefined}
      className={`reveal-el reveal-${variant} ${visible ? 'reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
};
