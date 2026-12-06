'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Music, Play, QrCode } from 'lucide-react';
import type { SongMetadata } from '@ktv/shared';
import {
  BrandMark,
  EqualizerBars,
  MusicStageBackdrop,
  SING_SPRING,
} from '@/components/MotionPrimitives';
import { QrCodeCanvas } from '@/components/QrCodeCanvas';
import { StatusLamp, VfdReadout } from '@/components/VfdReadout';
import { formatDuration } from '@/lib/format';

interface AttractScreenProps {
  roomPin: string;
  qrTargetUrl: string;
  favorites: SongMetadata[];
  isConnected: boolean;
  onQuickPlay: (song: SongMetadata) => void;
}

const FavoriteCatalogCard = React.memo<{
  song: SongMetadata;
  index: number;
  onSelect: (song: SongMetadata) => void;
}>(({ song, index, onSelect }) => (
  <motion.button
    type="button"
    initial={{ opacity: 0, y: 16, scale: 0.96 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    transition={{ ...SING_SPRING, delay: 0.1 + index * 0.05 }}
    whileHover={{ y: -4, scale: 1.025 }}
    whileTap={{ scale: 0.96, y: 1 }}
    onClick={() => onSelect(song)}
    className="sing-btn jukebox-card group flex cursor-pointer items-center gap-3.5 rounded-2xl p-3 text-left hover:border-[#ffca28]/70"
  >
    <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-xl border border-[#fffaf4]/12 bg-[#11081f]">
      <img
        src={song.thumbnailUrl || `https://i.ytimg.com/vi/${song.videoId}/hqdefault.jpg`}
        alt=""
        className="h-full w-full object-cover transition duration-300 group-hover:scale-110"
      />
      <div className="absolute inset-0 flex items-center justify-center bg-[#11081f]/50 opacity-0 transition duration-200 group-hover:opacity-100">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ff3d81] text-[#fffaf4] shadow-[0_0_18px_rgba(255,61,129,0.75)]">
          <Play className="ml-0.5 h-4 w-4 fill-current" />
        </span>
      </div>
    </div>

    <div className="min-w-0 flex-1">
      <p className="line-clamp-1 font-[family-name:var(--font-display)] text-base font-semibold text-[#fffaf4]">
        {song.title}
      </p>
      <div className="mt-1 flex items-center gap-2 text-xs text-[#baa8d6]">
        <span className="truncate">{song.channel}</span>
        {song.durationSec > 0 && (
          <span className="shrink-0 font-mono text-[11px] font-bold text-[#ffca28] tabular-nums">
            {formatDuration(song.durationSec)}
          </span>
        )}
      </div>
    </div>
  </motion.button>
));
FavoriteCatalogCard.displayName = 'FavoriteCatalogCard';

export const AttractScreen: React.FC<AttractScreenProps> = ({
  roomPin,
  qrTargetUrl,
  favorites,
  isConnected,
  onQuickPlay,
}) => {
  const displayUrl = qrTargetUrl.replace(/^https?:\/\//, '');

  return (
    <motion.div
      key="attract-screen"
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="stage-backdrop relative flex h-full w-full flex-col justify-between overflow-hidden px-10 py-8 lg:px-16 lg:py-10"
    >
      <MusicStageBackdrop density="full" />

      {/* Top Header */}
      <motion.header
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SING_SPRING, delay: 0.04 }}
        className="relative z-10 flex items-center justify-between gap-4"
      >
        <BrandMark size="md" />

        <div className="flex items-center gap-3">
          <StatusLamp
            active={isConnected}
            activeLabel="Ready"
            inactiveLabel="Connecting"
            tone="mint"
          />
          <VfdReadout label="PIN" value={roomPin} tone="amber" />
        </div>
      </motion.header>

      {/* Main Split */}
      <section className="relative z-10 grid flex-1 grid-cols-1 items-center gap-10 py-6 lg:grid-cols-12">
        {/* Left: Favorites */}
        <div className="flex flex-col justify-center lg:col-span-7">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...SING_SPRING, delay: 0.08 }}
            className="mb-4 flex items-center gap-3"
          >
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#fffaf4] xl:text-4xl">
              Favorites
            </h2>
            {favorites.length > 0 && (
              <span className="mint-capsule rounded-full px-3 py-0.5 font-mono text-xs font-extrabold text-[#2ef2a3] tabular-nums">
                {favorites.length}
              </span>
            )}
          </motion.div>

          {favorites.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...SING_SPRING, delay: 0.14 }}
              className="jukebox-card flex flex-col items-center justify-center rounded-3xl border-dashed border-[#fffaf4]/18 px-8 py-16 text-center"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-[#ff3d81]/25 to-[#ffca28]/25 text-[#ffca28]">
                <Music className="h-8 w-8" />
              </div>
              <p className="mt-4 font-[family-name:var(--font-display)] text-2xl font-bold text-[#fffaf4]">
                No favorites yet
              </p>
              <EqualizerBars active size="md" className="mt-4" />
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {favorites.map((song, idx) => (
                <FavoriteCatalogCard
                  key={song.videoId}
                  song={song}
                  index={idx}
                  onSelect={onQuickPlay}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right: Scan to Sing QR Card */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ ...SING_SPRING, delay: 0.16 }}
          className="flex justify-center lg:col-span-5 lg:justify-end"
        >
          <div className="jukebox-card relative w-full max-w-[370px] overflow-hidden rounded-[2rem] border-[#ffca28]/35 p-7 text-center shadow-[0_24px_60px_rgba(255,61,129,0.2)]">
            <div className="pointer-events-none absolute -top-16 left-1/2 h-40 w-56 -translate-x-1/2 rounded-full bg-[#ff3d81]/22 blur-3xl" />

            <div className="relative flex items-center justify-center gap-2 font-[family-name:var(--font-display)] text-2xl font-bold text-[#fffaf4]">
              <QrCode className="h-6 w-6 text-[#ffca28]" />
              <span>Scan to Sing</span>
            </div>

            <motion.div
              whileHover={{ scale: 1.03, rotate: -1 }}
              transition={SING_SPRING}
              className="relative mx-auto mt-5 inline-block rounded-3xl bg-[#fffaf4] p-3 shadow-[0_14px_36px_rgba(17,8,31,0.55)]"
            >
              <QrCodeCanvas value={qrTargetUrl} size={228} className="p-0 shadow-none" />
            </motion.div>

            <p className="mt-4 truncate font-mono text-xs font-semibold text-[#00e5ff]">
              {displayUrl}
            </p>

            <div className="pin-capsule mt-5 flex items-center justify-between rounded-2xl px-5 py-3">
              <span className="font-[family-name:var(--font-display)] text-sm font-semibold text-[#baa8d6] uppercase">
                PIN
              </span>
              <span className="font-mono text-3xl font-extrabold tracking-[0.2em] text-[#ffca28] tabular-nums">
                {roomPin}
              </span>
            </div>
          </div>
        </motion.div>
      </section>
    </motion.div>
  );
};

export default AttractScreen;
