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
