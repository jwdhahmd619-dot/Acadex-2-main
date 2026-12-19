import React, { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import Lenis from 'lenis';

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) return;
    const lenis = new Lenis({
      duration: 1.08,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.92,
      touchMultiplier: 1,
    });
    let frame = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      frame = window.requestAnimationFrame(raf);
    };
    frame = window.requestAnimationFrame(raf);
    return () => {
      window.cancelAnimationFrame(frame);
      lenis.destroy();
    };
  }, [reduceMotion]);

  return <>{children}</>;
}

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 18, filter: 'blur(8px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.72, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function CursorGlow() {
  const dotRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion || window.matchMedia('(pointer: coarse)').matches) return;
    let x = -100;
    let y = -100;
    let haloX = -100;
    let haloY = -100;
    let frame = 0;
    const move = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (dotRef.current) dotRef.current.style.transform = `translate3d(${x - 4}px, ${y - 4}px, 0)`;
    };
    const loop = () => {
      haloX += (x - haloX) * 0.14;
      haloY += (y - haloY) * 0.14;
      if (haloRef.current) {
        haloRef.current.style.transform = `translate3d(${haloX - 28}px, ${haloY - 28}px, 0)`;
      }
      frame = window.requestAnimationFrame(loop);
    };
    window.addEventListener('pointermove', move, { passive: true });
    frame = window.requestAnimationFrame(loop);
    return () => {
      window.removeEventListener('pointermove', move);
      window.cancelAnimationFrame(frame);
    };
  }, [reduceMotion]);

  if (reduceMotion) return null;
  return (
    <>
      <div ref={haloRef} aria-hidden="true" className="acadex-cursor-halo" />
      <div ref={dotRef} aria-hidden="true" className="acadex-cursor-dot" />
    </>
  );
}

export function PageTransition({ children, activeKey }: { children: React.ReactNode; activeKey: string }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      key={activeKey}
      initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.992, filter: 'blur(7px)' }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-full"
    >
      {children}
    </motion.div>
  );
}

export function TiltCard({
  children,
  className,
  intensity = 5,
}: {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
}) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduceMotion || window.matchMedia('(pointer: coarse)').matches) return;
    const element = ref.current;
    if (!element) return;
    const handleMove = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      element.style.transform = `perspective(900px) rotateX(${py * -intensity}deg) rotateY(${px * intensity}deg) translateZ(0)`;
      element.style.setProperty('--motion-x', `${event.clientX - rect.left}px`);
      element.style.setProperty('--motion-y', `${event.clientY - rect.top}px`);
    };
    const reset = () => {
      element.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0)';
    };
    element.addEventListener('pointermove', handleMove, { passive: true });
    element.addEventListener('pointerleave', reset);
    return () => {
      element.removeEventListener('pointermove', handleMove);
      element.removeEventListener('pointerleave', reset);
    };
  }, [intensity, reduceMotion]);

  return (
    <div ref={ref} className={`acadex-tilt-card ${className || ''}`}>
      {children}
    </div>
  );
}

export function SkeletonBlock({
  className,
  rounded = 'rounded-2xl',
}: {
  className?: string;
  rounded?: string;
}) {
  return <div aria-hidden="true" className={`acadex-skeleton ${rounded} ${className || ''}`} />;
}

export function SpringModal({
  open,
  children,
  className,
  onClose,
}: {
  open: boolean;
  children: React.ReactNode;
  className?: string;
  onClose: () => void;
}) {
  const reduceMotion = useReducedMotion();
  if (!open) return null;

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#020A1E]/72 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        className={className}
        initial={reduceMotion ? false : { opacity: 0, y: 42, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 380, damping: 32, mass: 0.8 }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

export function MagneticButton({
  children,
  className,
  onClick,
  strength = 10,
  type = 'button',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  strength?: number;
}) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (reduceMotion || window.matchMedia('(pointer: coarse)').matches) return;
    const element = ref.current;
    if (!element) return;
    const move = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      const x = event.clientX - (rect.left + rect.width / 2);
      const y = event.clientY - (rect.top + rect.height / 2);
      element.style.transform = `translate3d(${x / strength}px, ${y / strength}px, 0)`;
    };
    const reset = () => {
      element.style.transform = 'translate3d(0, 0, 0)';
    };
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerleave', reset);
    return () => {
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerleave', reset);
    };
  }, [reduceMotion, strength]);

  return (
    <button
      ref={ref}
      type={type}
      onClick={onClick}
      className={`acadex-magnetic-button ${className || ''}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Marquee({
  items,
  reverse = false,
  speed = 28,
}: {
  items: string[];
  reverse?: boolean;
  speed?: number;
}) {
  const repeated = [...items, ...items];
  return (
    <div className="acadex-marquee" dir="ltr">
      <motion.div
        className="acadex-marquee-track"
        animate={{ x: reverse ? ['-50%', '0%'] : ['0%', '-50%'] }}
        transition={{ duration: speed, repeat: Infinity, ease: 'linear' }}
      >
        {repeated.map((item, index) => (
          <span key={`${item}-${index}`} className="acadex-marquee-item">
            {item}
            <span aria-hidden="true" className="acadex-marquee-dot" />
          </span>
        ))}
      </motion.div>
    </div>
  );
}
