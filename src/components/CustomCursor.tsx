import React, { useEffect, useRef } from 'react';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], select, summary, label[for], .cursor-pointer, [data-cursor="pointer"]';
const TEXT_INPUT_SELECTOR =
  'input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, [contenteditable="true"]';
const DARK_SURFACE_SELECTOR =
  'footer, [data-cursor-theme="dark"], .bg-\\[\\#0B1120\\], .bg-slate-900, .bg-slate-950';

export const CustomCursor: React.FC = () => {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const rippleRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Only enable on desktop devices with a fine pointer and without reduced-motion preference
    const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointerQuery.matches || reducedMotionQuery.matches) {
      return;
    }

    const dotEl = dotRef.current;
    const ringEl = ringRef.current;
    const rippleEl = rippleRef.current;
    if (!dotEl || !ringEl || !rippleEl) return;

    let isVisible = false;
    let isPointer = false;
    let isTextInput = false;
    let isPressed = false;
    let isDark = false;
    let rafId = 0;

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;

    const applyVisualState = () => {
      if (!isVisible || isTextInput) {
        dotEl.style.opacity = '0';
        ringEl.style.opacity = '0';
        return;
      }

      dotEl.style.opacity = '1';
      ringEl.style.opacity = '1';

      // Dot styling
      const dotScale = isPressed ? 0.72 : isPointer ? 0.65 : 1;
      dotEl.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) scale(${dotScale})`;
      dotEl.style.backgroundColor = isDark ? '#34d399' : '#059669';
      dotEl.style.boxShadow = isDark
        ? '0 0 0 2px rgba(11, 17, 32, 0.85), 0 0 12px rgba(52, 211, 153, 0.7)'
        : '0 0 0 2px rgba(255, 255, 255, 0.92), 0 2px 8px rgba(5, 150, 105, 0.35)';

      // Ring styling
      const ringSize = isPressed ? 26 : isPointer ? 44 : 32;
      ringEl.style.width = `${ringSize}px`;
      ringEl.style.height = `${ringSize}px`;
      ringEl.style.borderColor = isPointer
        ? isDark
          ? 'rgba(52, 211, 153, 0.9)'
          : 'rgba(5, 150, 105, 0.85)'
        : isDark
        ? 'rgba(148, 163, 184, 0.55)'
        : 'rgba(15, 23, 42, 0.28)';
      ringEl.style.backgroundColor = isPointer
        ? isDark
          ? 'rgba(52, 211, 153, 0.14)'
          : 'rgba(5, 150, 105, 0.10)'
        : 'transparent';
    };

    const tick = () => {
      // Smooth spring lerp for outer ring while inner dot stays 1:1 instant
      const ease = isPointer ? 0.26 : 0.22;
      ringX += (mouseX - ringX) * ease;
      ringY += (mouseY - ringY) * ease;

      ringEl.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;

      if (Math.abs(mouseX - ringX) > 0.15 || Math.abs(mouseY - ringY) > 0.15) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ringX = mouseX;
        ringY = mouseY;
        ringEl.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
        rafId = 0;
      }
    };

    const scheduleTick = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const updateTargetState = (target: EventTarget | null) => {
      if (!(target instanceof Element)) {
        isPointer = false;
        isTextInput = false;
        isDark = false;
        return;
      }

      isTextInput = Boolean(target.closest(TEXT_INPUT_SELECTOR));
      isPointer = !isTextInput && Boolean(target.closest(INTERACTIVE_SELECTOR));
      isDark = Boolean(target.closest(DARK_SURFACE_SELECTOR));

      if (isTextInput) {
        document.documentElement.classList.remove('custom-cursor-active');
      } else if (isVisible) {
        document.documentElement.classList.add('custom-cursor-active');
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;

      mouseX = e.clientX;
      mouseY = e.clientY;

      if (!isVisible) {
        isVisible = true;
        ringX = mouseX;
        ringY = mouseY;
        document.documentElement.classList.add('custom-cursor-active');
      }

      updateTargetState(e.target);
      applyVisualState();
      scheduleTick();
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      isPressed = true;
      mouseX = e.clientX;
      mouseY = e.clientY;
      updateTargetState(e.target);
      applyVisualState();

      // Trigger crisp emerald click ripple
      if (!isTextInput) {
        rippleEl.classList.remove('cursor-ripple-animate');
        rippleEl.style.left = `${mouseX}px`;
        rippleEl.style.top = `${mouseY}px`;
        // Force reflow to restart animation cleanly
        void rippleEl.offsetWidth;
        rippleEl.classList.add('cursor-ripple-animate');
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      isPressed = false;
      updateTargetState(e.target);
      applyVisualState();
    };

    const handleMouseLeave = () => {
      isVisible = false;
      document.documentElement.classList.remove('custom-cursor-active');
      applyVisualState();
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      document.documentElement.classList.remove('custom-cursor-active');
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] hidden md:block">
      {/* Click Ripple */}
      <div
        ref={rippleRef}
        className="fixed w-8 h-8 -translate-x-1/2 -translate-y-1/2 rounded-full border border-emerald-500/80 opacity-0 pointer-events-none"
      />
      {/* Trailing Morphing Ring */}
      <div
        ref={ringRef}
        style={{ opacity: 0, width: 32, height: 32 }}
        className="fixed top-0 left-0 rounded-full border-[1.5px] pointer-events-none will-change-transform transition-[width,height,background-color,border-color,opacity] duration-150 ease-out"
      />
      {/* Zero-Latency Precision Core Dot */}
      <div
        ref={dotRef}
        style={{ opacity: 0 }}
        className="fixed top-0 left-0 w-2.5 h-2.5 rounded-full pointer-events-none will-change-transform transition-[opacity,background-color] duration-100 ease-out"
      />
    </div>
  );
};
