import React, { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export function LivingBackground({ subtle = false }: { subtle?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion || window.matchMedia('(pointer: coarse)').matches) return;
    const element = ref.current;
    if (!element) return;
    const handleMove = (event: PointerEvent) => {
      const x = event.clientX / window.innerWidth - 0.5;
      const y = event.clientY / window.innerHeight - 0.5;
      element.style.setProperty('--living-x', `${50 + x * 8}%`);
      element.style.setProperty('--living-y', `${50 + y * 8}%`);
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, [reduceMotion]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`acadex-living-background ${subtle ? 'is-subtle' : ''}`}
    >
      <motion.div
        className="acadex-living-aurora aurora-one"
        animate={reduceMotion ? undefined : { x: [0, 32, -18, 0], y: [0, -22, 18, 0], scale: [1, 1.08, 0.96, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="acadex-living-aurora aurora-two"
        animate={reduceMotion ? undefined : { x: [0, -28, 20, 0], y: [0, 24, -18, 0], scale: [1, 0.94, 1.1, 1] }}
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div className="acadex-living-grid" />
      <div className="acadex-living-noise" />
    </div>
  );
}
