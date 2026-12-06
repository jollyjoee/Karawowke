'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Disc3 } from 'lucide-react';
import type { QueueItem } from '@ktv/shared';
import { EqualizerBars, MusicStageBackdrop, SING_SPRING } from '@/components/MotionPrimitives';

interface LoadingCurtainProps {
  currentItem: QueueItem;
}

export const LoadingCurtain: React.FC<LoadingCurtainProps> = ({ currentItem }) => {
  const statusText =
    currentItem.downloadStatus === 'error'
      ? 'Error'
      : currentItem.downloadStatus === 'downloading'
        ? 'Loading'
        : 'Queued';

  return (
    <motion.div
      key="loading-curtain"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.3 }}
      className="stage-backdrop absolute inset-0 z-20 flex flex-col items-center justify-center p-10 text-center"
    >
      <MusicStageBackdrop density="subtle" />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -16, scale: 0.96 }}
        transition={SING_SPRING}
        className="jukebox-card relative z-10 w-full max-w-xl rounded-[2rem] p-9"
      >
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#ff3d81] via-[#ff6b6b] to-[#ffca28] text-[#11081f] shadow-[0_0_40px_rgba(255,61,129,0.5)]">
          <Disc3 className="animate-vinyl-spin h-10 w-10 stroke-[2.2]" />
        </div>

        <h2 className="mt-6 line-clamp-2 font-[family-name:var(--font-display)] text-3xl font-bold text-[#fffaf4] lg:text-4xl">
          {currentItem.title}
        </h2>

        <div className="mt-3 inline-flex items-center gap-2.5 rounded-full bg-[#fffaf4]/8 px-4 py-1.5 font-[family-name:var(--font-display)] text-base font-semibold text-[#ffca28]">
          <EqualizerBars active size="sm" />
          <span>{currentItem.requestedBy}</span>
        </div>

        <div className="mt-8">
          <div className="mb-2 flex items-center justify-between font-mono text-xs font-bold uppercase tabular-nums">
            <span className="text-[#baa8d6]">{statusText}</span>
            <span className="text-[#2ef2a3]">{currentItem.downloadProgress}%</span>
          </div>

          <div className="h-3.5 overflow-hidden rounded-full bg-[#11081f]/90 p-0.5 ring-1 ring-[#fffaf4]/12">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#ff3d81] via-[#ffca28] to-[#2ef2a3]"
              initial={{ width: '4%' }}
              animate={{ width: `${Math.max(5, currentItem.downloadProgress)}%` }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            />
          </div>

          {currentItem.errorMessage && (
            <p className="mt-4 font-mono text-xs text-[#ff80ab]">{currentItem.errorMessage}</p>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default LoadingCurtain;
