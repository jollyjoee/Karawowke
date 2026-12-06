'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FastForward, VolumeX } from 'lucide-react';
import type { PlayerState, QueueItem } from '@ktv/shared';
import { EqualizerBars, SING_SPRING } from '@/components/MotionPrimitives';
import { QrCodeCanvas } from '@/components/QrCodeCanvas';
import { formatPitch } from '@/lib/format';

interface PlayerHudProps {
  currentItem: QueueItem;
  nextItem: QueueItem | null;
  state: PlayerState | null;
  roomPin: string;
  qrTargetUrl: string;
  hudVisible: boolean;
  showUpNext: boolean;
  skipPill: string | null;
}

export const PlayerHud: React.FC<PlayerHudProps> = ({
  currentItem,
  nextItem,
  state,
  roomPin,
  qrTargetUrl,
  hudVisible,
  showUpNext,
  skipPill,
}) => {
  return (
    <>
      {/* Top-Left Now Singing Pill */}
      <AnimatePresence>
        {hudVisible && (
          <motion.div
            key="now-playing-hud"
            initial={{ opacity: 0, y: -18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.96 }}
            transition={SING_SPRING}
            className="pointer-events-none fixed top-6 left-6 z-30 max-w-xl"
          >
            <div className="jukebox-card rounded-3xl px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#ff3d81]/20 px-3 py-1 font-[family-name:var(--font-display)] text-xs font-bold text-[#ff80ab]">
                  <EqualizerBars active={state?.status === 'playing'} size="sm" />
                  <span>{currentItem.requestedBy}</span>
                </span>

                {state && state.pitchSemitones !== 0 && (
                  <span className="mint-capsule rounded-full px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#2ef2a3] tabular-nums">
                    Key {formatPitch(state.pitchSemitones)}
                  </span>
                )}

                {state?.isMuted && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#ff3d81]/25 px-2.5 py-0.5 font-mono text-xs font-bold text-[#ff80ab]">
                    <VolumeX className="h-3.5 w-3.5" /> Muted
                  </span>
                )}
              </div>

              <p className="mt-1.5 line-clamp-1 font-[family-name:var(--font-display)] text-2xl font-bold text-[#fffaf4]">
                {currentItem.title}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top-Right Corner QR */}
      <AnimatePresence>
        {state?.showCornerQr !== false && (
          <motion.div
            key="corner-qr"
            initial={{ opacity: 0, scale: 0.88, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.88, y: -12 }}
            transition={SING_SPRING}
            className="jukebox-card fixed top-6 right-6 z-30 flex items-center gap-3 rounded-3xl p-2.5 pr-4"
          >
            <QrCodeCanvas value={qrTargetUrl} size={70} className="rounded-2xl p-1 shadow-none" />
            <div className="text-left">
              <div className="font-[family-name:var(--font-display)] text-[11px] font-semibold text-[#baa8d6] uppercase">
                PIN
              </div>
              <div className="font-mono text-xl font-extrabold tracking-[0.14em] text-[#ffca28] tabular-nums">
                {roomPin}
              </div>
              <div className="mt-0.5 font-mono text-[11px] font-bold text-[#2ef2a3] tabular-nums">
                {state?.queue.length ?? 0} queued
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sponsor Auto-Skip Pill */}
      <AnimatePresence>
        {skipPill && (
          <motion.div
            key="skip-pill"
            initial={{ opacity: 0, y: -20, scale: 0.86 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.9 }}
            transition={SING_SPRING}
            className="mint-capsule fixed top-24 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full px-5 py-2 font-[family-name:var(--font-display)] text-sm font-bold text-[#2ef2a3] shadow-2xl backdrop-blur-md"
          >
            <FastForward className="h-4 w-4" />
            <span>{skipPill}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-Right Up Next Card */}
      <AnimatePresence>
        {nextItem && showUpNext && (
          <motion.div
            key="up-next-card"
            initial={{ opacity: 0, x: 40, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.94 }}
            transition={SING_SPRING}
            className="jukebox-card pointer-events-none fixed right-6 bottom-6 z-30 max-w-md rounded-3xl border-[#ffca28]/40 px-5 py-3.5"
          >
            <div className="flex items-center justify-between gap-4">
              <span className="font-[family-name:var(--font-display)] text-xs font-bold tracking-wide text-[#ffca28] uppercase">
                Up Next
              </span>
              <span className="font-mono text-[11px] font-extrabold text-[#2ef2a3] tabular-nums">
                {nextItem.downloadStatus === 'ready'
                  ? 'Ready'
                  : nextItem.downloadStatus === 'downloading'
                    ? `${nextItem.downloadProgress}%`
                    : 'Queued'}
              </span>
            </div>
            <p className="mt-1 line-clamp-1 font-[family-name:var(--font-display)] text-lg font-bold text-[#fffaf4]">
              {nextItem.title}
            </p>
            <p className="mt-0.5 text-xs font-semibold text-[#baa8d6]">{nextItem.requestedBy}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default PlayerHud;
