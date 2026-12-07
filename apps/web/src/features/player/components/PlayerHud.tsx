'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { VolumeX } from 'lucide-react';
import type { PlayerState, QueueItem } from '@ktv/shared';
import { EqualizerBars, SING_SPRING } from '@/components/MotionPrimitives';
import { QrCodeCanvas } from '@/components/QrCodeCanvas';
import { formatPitch } from '@/lib/format';

function useViewportQrSize(): number {
  const [size, setSize] = useState<number>(170);

  useEffect(() => {
    const update = () => {
      setSize(Math.round(Math.min(220, Math.max(140, window.innerHeight * 0.17))));
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return size;
}

interface PlayerHudProps {
  currentItem: QueueItem;
  nextItem: QueueItem | null;
  state: PlayerState | null;
  qrTargetUrl: string;
  hudVisible: boolean;
  showUpNext: boolean;
  skipPill: string | null;
}

export const PlayerHud: React.FC<PlayerHudProps> = ({
  currentItem,
  nextItem,
  state,
  qrTargetUrl,
  hudVisible,
  showUpNext,
  skipPill,
}) => {
  const qrSize = useViewportQrSize();
  const queueCount = state?.queue.length ?? 0;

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
            className="pointer-events-none fixed top-6 left-6 z-30 max-w-3xl"
          >
            <div className="jukebox-card rounded-3xl px-6 py-4.5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2.5 rounded-full bg-[#ff3d81]/20 px-4 py-1.5 font-[family-name:var(--font-display)] text-lg font-bold text-[#ff80ab] lg:text-xl">
                  <EqualizerBars active={state?.status === 'playing'} size="sm" />
                  <span aria-hidden="true">🎤</span>
                  <span>{currentItem.requestedBy}</span>
                </span>

                {state && state.pitchSemitones !== 0 && (
                  <span className="mint-capsule rounded-full px-3 py-1 font-mono text-sm font-extrabold text-[#2ef2a3] tabular-nums lg:text-base">
                    Key {formatPitch(state.pitchSemitones)}
                  </span>
                )}

                {state?.isMuted && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ff3d81]/25 px-3 py-1 font-mono text-sm font-bold text-[#ff80ab] lg:text-base">
                    <VolumeX className="h-4 w-4" aria-hidden="true" />
                    <span>Muted</span>
                  </span>
                )}
              </div>

              <p className="mt-2 line-clamp-2 font-[family-name:var(--font-display)] text-3xl font-bold text-[#fffaf4] lg:text-5xl">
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
            className="jukebox-card fixed top-6 right-6 z-30 flex flex-col items-center rounded-3xl p-3.5 text-center"
          >
            <QrCodeCanvas value={qrTargetUrl} size={qrSize} className="rounded-2xl p-1.5 shadow-none" />
            <div className="mt-2.5 flex items-center gap-1.5 font-[family-name:var(--font-display)] text-base font-bold text-[#fffaf4] lg:text-lg">
              <span aria-hidden="true">📱</span>
              <span>Scan to add songs</span>
            </div>
            <div className="mt-0.5 font-[family-name:var(--font-display)] text-sm font-bold text-[#2ef2a3] tabular-nums">
              {queueCount > 0 ? (
                <>
                  <span aria-hidden="true">🎶</span> {queueCount} in line
                </>
              ) : (
                'Queue is empty'
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sponsor Auto-Skip Pill */}
      <div aria-live="polite">
        <AnimatePresence>
          {skipPill && (
            <motion.div
              key="skip-pill"
              initial={{ opacity: 0, y: -20, scale: 0.86 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.9 }}
              transition={SING_SPRING}
              className="mint-capsule fixed top-24 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full px-5 py-2 font-[family-name:var(--font-display)] text-base font-bold text-[#2ef2a3] shadow-2xl backdrop-blur-md"
            >
              <span>{skipPill}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom-Right Up Next Card */}
      <AnimatePresence>
        {nextItem && showUpNext && (
          <motion.div
            key="up-next-card"
            initial={{ opacity: 0, x: 40, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.94 }}
            transition={SING_SPRING}
            className="jukebox-card pointer-events-none fixed right-6 bottom-6 z-30 max-w-xl rounded-3xl border-[#ffca28]/40 px-7 py-5"
          >
            <div className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 font-[family-name:var(--font-display)] text-base font-bold tracking-wide text-[#ffca28] uppercase lg:text-lg">
                <span aria-hidden="true">⏭️</span>
                <span>Up next</span>
              </span>
              <span className="font-mono text-sm font-extrabold text-[#2ef2a3] tabular-nums lg:text-base">
                {nextItem.downloadStatus === 'ready'
                  ? '✅ Ready'
                  : nextItem.downloadStatus === 'downloading'
                    ? `⏳ Getting ready… ${nextItem.downloadProgress}%`
                    : '⏳ Waiting'}
              </span>
            </div>
            <p className="mt-1.5 line-clamp-2 font-[family-name:var(--font-display)] text-2xl font-bold text-[#fffaf4] lg:text-4xl">
              {nextItem.title}
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-lg font-semibold text-[#baa8d6] lg:text-xl">
              <span aria-hidden="true">🎤</span>
              <span className="truncate">{nextItem.requestedBy}</span>
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default PlayerHud;
