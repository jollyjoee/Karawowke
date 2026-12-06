'use client';

import React from 'react';
import { MotionConfig, motion, type HTMLMotionProps } from 'framer-motion';
import { Mic2 } from 'lucide-react';

export const SING_SPRING = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 24,
  mass: 0.72,
};

export const SOFT_SPRING = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 26,
};

export const PAGE_VARIANTS = {
  initial: { opacity: 0, y: 18, scale: 0.985 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const },
  },
  exit: {
    opacity: 0,
    y: -12,
    scale: 0.985,
    transition: { duration: 0.22, ease: 'easeIn' as const },
  },
};

export const TAB_VARIANTS = {
  initial: { opacity: 0, y: 14, scale: 0.985 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring' as const, stiffness: 380, damping: 28 },
  },
  exit: {
    opacity: 0,
    y: -10,
    scale: 0.985,
    transition: { duration: 0.16, ease: 'easeIn' as const },
  },
};

export const MotionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <MotionConfig reducedMotion="user">{children}</MotionConfig>
);

interface FloatingNoteSpec {
  glyph: string;
  top: string;
  left: string;
  size: string;
  color: string;
  delay: string;
  duration: string;
}

const AMBIENT_NOTES: FloatingNoteSpec[] = [
  { glyph: '♪', top: '12%', left: '8%', size: 'text-3xl', color: 'text-[#ff3d81]', delay: '0s', duration: '6.2s' },
  { glyph: '♫', top: '22%', left: '88%', size: 'text-4xl', color: 'text-[#00e5ff]', delay: '1.4s', duration: '7.4s' },
  { glyph: '♬', top: '72%', left: '6%', size: 'text-3xl', color: 'text-[#ffca28]', delay: '2.1s', duration: '6.8s' },
  { glyph: '♪', top: '80%', left: '90%', size: 'text-4xl', color: 'text-[#2ef2a3]', delay: '0.8s', duration: '7.1s' },
  { glyph: '✦', top: '46%', left: '93%', size: 'text-xl', color: 'text-[#ffca28]', delay: '2.9s', duration: '5.5s' },
  { glyph: '♫', top: '52%', left: '4%', size: 'text-2xl', color: 'text-[#ff6b6b]', delay: '3.4s', duration: '6.6s' },
];

export const MusicStageBackdrop: React.FC<{ density?: 'full' | 'subtle' }> = React.memo(
  ({ density = 'full' }) => {
    const notes = density === 'full' ? AMBIENT_NOTES : AMBIENT_NOTES.slice(0, 3);
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        {/* Drifting stage glow blobs */}
        <div className="animate-spotlight absolute -top-28 -left-24 h-80 w-80 rounded-full bg-[#ff3d81]/18 blur-[95px]" />
        <div
          className="animate-spotlight absolute top-1/4 -right-24 h-80 w-80 rounded-full bg-[#00e5ff]/14 blur-[100px]"
          style={{ animationDelay: '-3.5s' }}
        />
        <div
          className="animate-spotlight absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-[#ffca28]/14 blur-[100px]"
          style={{ animationDelay: '-7s' }}
        />

        {/* Floating musical notes */}
        {notes.map((note, idx) => (
          <span
            key={idx}
            className={`animate-note-drift absolute font-[family-name:var(--font-display)] select-none ${note.size} ${note.color}`}
            style={{
              top: note.top,
              left: note.left,
              animationDelay: note.delay,
              animationDuration: note.duration,
            }}
          >
            {note.glyph}
          </span>
        ))}
      </div>
    );
  }
);
MusicStageBackdrop.displayName = 'MusicStageBackdrop';

export const EqualizerBars: React.FC<{
  active?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}> = React.memo(({ active = true, size = 'md', className = '' }) => {
  const heightClass = size === 'sm' ? 'h-3.5' : size === 'lg' ? 'h-7' : 'h-5';
  const widthClass = size === 'sm' ? 'w-1' : size === 'lg' ? 'w-1.5' : 'w-1';

  return (
    <span
      className={`inline-flex items-end gap-[3px] ${heightClass} ${className}`}
      aria-hidden="true"
    >
      <span
        className={`${widthClass} h-full origin-bottom rounded-full bg-[#ff3d81] ${
          active ? 'animate-eq-1' : 'scale-y-35 opacity-60'
        }`}
      />
      <span
        className={`${widthClass} h-full origin-bottom rounded-full bg-[#ffca28] ${
          active ? 'animate-eq-2' : 'scale-y-55 opacity-60'
        }`}
      />
      <span
        className={`${widthClass} h-full origin-bottom rounded-full bg-[#2ef2a3] ${
          active ? 'animate-eq-3' : 'scale-y-40 opacity-60'
        }`}
      />
      <span
        className={`${widthClass} h-full origin-bottom rounded-full bg-[#00e5ff] ${
          active ? 'animate-eq-4' : 'scale-y-30 opacity-60'
        }`}
      />
    </span>
  );
});
EqualizerBars.displayName = 'EqualizerBars';

export const BrandMark: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = React.memo(({ size = 'md' }) => {
  const boxClass =
    size === 'sm'
      ? 'h-9 w-9 rounded-2xl'
      : size === 'lg'
        ? 'h-14 w-14 rounded-3xl'
        : 'h-11 w-11 rounded-2xl';
  const iconClass = size === 'sm' ? 'h-4.5 w-4.5' : size === 'lg' ? 'h-7 w-7' : 'h-5.5 w-5.5';
  const textClass =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-3xl sm:text-4xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-3">
      <motion.div
        whileHover={{ rotate: [-6, 8, -4, 0], scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        transition={SING_SPRING}
        className={`flex shrink-0 items-center justify-center bg-gradient-to-br from-[#ff3d81] via-[#ff6b6b] to-[#ffca28] text-[#11081f] shadow-[0_6px_22px_rgba(255,61,129,0.45)] ${boxClass}`}
      >
        <Mic2 className={`${iconClass} stroke-[2.5]`} />
      </motion.div>
      <div className="flex items-center gap-2.5">
        <span
          className={`font-[family-name:var(--font-display)] font-bold tracking-tight text-[#fffaf4] ${textClass}`}
        >
          Kara<span className="text-[#ffca28]">wow</span>ke
        </span>
        {size !== 'sm' && <EqualizerBars active size={size === 'lg' ? 'md' : 'sm'} />}
      </div>
    </div>
  );
});
BrandMark.displayName = 'BrandMark';

export type SingButtonVariant = 'pink' | 'gold' | 'mint' | 'surface' | 'danger';

const VARIANT_CLASS: Record<SingButtonVariant, string> = {
  pink: 'sing-btn-pink',
  gold: 'sing-btn-gold',
  mint: 'sing-btn-mint',
  surface: 'sing-btn-surface',
  danger: 'sing-btn-danger',
};

export interface SingButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: SingButtonVariant;
  children: React.ReactNode;
}

export const SingButton: React.FC<SingButtonProps> = ({
  variant = 'pink',
  className = '',
  disabled,
  type = 'button',
  children,
  ...rest
}) => (
  <motion.button
    type={type}
    disabled={disabled}
    whileHover={disabled ? undefined : { scale: 1.03, y: -2 }}
    whileTap={disabled ? undefined : { scale: 0.94, y: 2 }}
    transition={SING_SPRING}
    className={`sing-btn inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl font-[family-name:var(--font-display)] font-semibold select-none disabled:pointer-events-none disabled:opacity-40 ${VARIANT_CLASS[variant]} ${className}`}
    {...rest}
  >
    {children}
  </motion.button>
);

export const SuspenseLoader: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center justify-center py-10 ${className}`}>
    <EqualizerBars active size="lg" />
  </div>
);
