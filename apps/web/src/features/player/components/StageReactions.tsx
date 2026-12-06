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
      <div className="pointer-events-none fixed bottom-6 left-6 z-40 flex max-w-sm flex-col gap-2.5">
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
                className={`jukebox-card rounded-2xl px-4 py-3 ${ringClass}`}
              >
                <div className="font-[family-name:var(--font-display)] text-sm font-bold text-[#fffaf4]">
                  {toast.title}
                </div>
                {toast.description && (
                  <div className="mt-0.5 line-clamp-2 text-xs text-[#baa8d6]">
                    {toast.description}
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Floating Stage Cheer Stream (Bottom-Right) */}
      <div className="pointer-events-none fixed right-16 bottom-20 z-40 h-80 w-44">
        {reactions.map((item) => (
          <div
            key={item.id}
            style={{ transform: `translateX(${item.offsetX}px)` }}
            className="animate-float-cheer absolute right-0 bottom-0 flex flex-col items-center"
          >
            <span className="text-5xl drop-shadow-[0_8px_18px_rgba(255,61,129,0.5)]">
              {REACTION_EMOJI[item.reaction]}
            </span>
            <span className="mt-1.5 rounded-full border border-[#ffca28]/45 bg-[#190d2e]/90 px-3 py-0.5 font-[family-name:var(--font-display)] text-xs font-bold text-[#ffca28]">
              {item.senderName}
            </span>
          </div>
        ))}
      </div>
    </>
  );
};

export default StageReactions;
