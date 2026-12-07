'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { ReactionType, ToastMessage } from '@ktv/shared';
import { SING_SPRING } from '@/components/MotionPrimitives';
import type { FloatingReaction } from '@/lib/use-ktv-socket';

const REACTION_EMOJI: Record<ReactionType, string> = {
  applause: '👏',
  fire: '🔥',
  heart: '❤️',
  mic: '🎤',
  party: '🎉',
  punch: '👊',
};

interface StageReactionsProps {
  toasts: ToastMessage[];
  reactions: FloatingReaction[];
}

export const StageReactions: React.FC<StageReactionsProps> = ({ toasts, reactions }) => {
  return (
    <>
      {/* Animated Toast Stack (Bottom-Left) */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-6 left-6 z-40 flex max-w-xl flex-col gap-3"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => {
            const ringClass =
              toast.level === 'error'
                ? 'border-[#ff3d81]/65'
                : toast.level === 'success'
                  ? 'border-[#2ef2a3]/60'
                  : toast.level === 'warning'
                    ? 'border-[#ffca28]/65'
                    : 'border-[#00e5ff]/45';

            return (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, x: -24, scale: 0.92 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -24, scale: 0.9 }}
                transition={SING_SPRING}
                className={`jukebox-card rounded-3xl px-6 py-4 ${ringClass}`}
              >
                <div className="font-[family-name:var(--font-display)] text-xl font-bold text-[#fffaf4] lg:text-3xl">
                  {toast.title}
                </div>
                {toast.description && (
                  <div className="mt-1 line-clamp-2 text-base text-[#baa8d6] lg:text-xl">
                    {toast.description}
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Random Screen-Wide Cheer Pops */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
      >
        {reactions.map((item) => (
          <div
            key={item.id}
            style={
              {
                left: `${item.xPct}%`,
                top: `${item.yPct}%`,
                '--cheer-rot': `${item.rotate}deg`,
              } as React.CSSProperties
            }
            className="animate-cheer-pop absolute flex flex-col items-center"
          >
            <span className="text-7xl leading-none drop-shadow-[0_10px_24px_rgba(255,61,129,0.55)] lg:text-8xl">
              {REACTION_EMOJI[item.reaction]}
            </span>
            <span className="mt-2 rounded-full border border-[#ffca28]/55 bg-[#190d2e]/92 px-3.5 py-1 font-[family-name:var(--font-display)] text-base font-bold text-[#ffca28] shadow-lg lg:text-lg">
              {item.senderName}
            </span>
          </div>
        ))}
      </div>
    </>
  );
};

export default StageReactions;
