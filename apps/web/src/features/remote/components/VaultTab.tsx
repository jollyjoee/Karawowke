'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Check, Plus, Trash2 } from 'lucide-react';
import type { CachedCatalogResponse, SongMetadata } from '@ktv/shared';
import { EqualizerBars, SING_SPRING, SingButton } from '@/components/MotionPrimitives';
import { formatBytes } from '@/lib/format';

export type VaultSort = 'popular' | 'recent' | 'added';

interface VaultTabProps {
  catalog: CachedCatalogResponse | null;
  filter: string;
  sort: VaultSort;
  loading: boolean;
  recentlyAddedIds: Record<string, boolean>;
  onFilterChange: (value: string) => void;
  onSortChange: (sort: VaultSort) => void;
  onQueueSong: (song: SongMetadata) => void;
  onDeleteTrack: (videoId: string) => void;
}

const SORT_OPTIONS: ReadonlyArray<readonly [VaultSort, string]> = [
  ['popular', 'Most sung'],
  ['recent', 'Recent'],
  ['added', 'New'],
];

export const VaultTab: React.FC<VaultTabProps> = ({
  catalog,
  filter,
  sort,
  loading,
  recentlyAddedIds,
  onFilterChange,
  onSortChange,
  onQueueSong,
  onDeleteTrack,
}) => {
  const usedPct =
    catalog && catalog.maxBytes > 0
      ? Math.min(100, (catalog.totalBytes / catalog.maxBytes) * 100)
      : 0;

  return (
    <section className="space-y-4">
      {/* Storage Pill */}
      <div className="mint-capsule rounded-2xl p-3.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <h2 className="inline-flex items-center gap-1.5 font-[family-name:var(--font-display)] text-sm font-bold text-[#2ef2a3]">
            <span aria-hidden="true">💾</span>
            <span>Saved songs</span>
          </h2>
          <span className="font-mono text-[11px] font-bold text-[#f3e6ff] tabular-nums">
            {catalog
              ? `${catalog.totalCount} · ${formatBytes(catalog.totalBytes)} / ${formatBytes(catalog.maxBytes)}`
              : 'Loading…'}
          </span>
        </div>
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#11081f]/75">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[#2ef2a3] to-[#00e5ff]"
            initial={{ width: '2%' }}
            animate={{ width: `${Math.max(3, usedPct)}%` }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Filter Input */}
      <input
        type="search"
        name="saved-filter"
        autoComplete="off"
        aria-label="Search saved songs"
        placeholder="Search saved songs…"
        value={filter}
        onChange={(e) => onFilterChange(e.target.value)}
        className="w-full rounded-2xl border border-[#fffaf4]/15 bg-[#1b0e32]/90 px-4 py-3 text-sm font-semibold text-[#fffaf4] placeholder-[#7f6c9e] transition-colors focus-visible:border-[#2ef2a3] focus-visible:ring-2 focus-visible:ring-[#2ef2a3]/30 focus-visible:outline-none"
      />

      {/* Sliding Sort Pills */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-[#fffaf4]/12 bg-[#170b2b]/90 p-1">
        {SORT_OPTIONS.map(([key, label]) => {
          const active = sort === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSortChange(key)}
              className={`relative cursor-pointer rounded-xl py-2 font-[family-name:var(--font-display)] text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00e5ff] ${
                active ? 'text-[#11081f]' : 'text-[#baa8d6] hover:text-[#fffaf4]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="vaultSortPill"
                  transition={SING_SPRING}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#2ef2a3] to-[#00e5ff] shadow-[0_4px_14px_rgba(46,242,163,0.35)]"
                />
              )}
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Track List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <EqualizerBars active size="lg" />
        </div>
      ) : !catalog || catalog.items.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={SING_SPRING}
          className="jukebox-card flex flex-col items-center justify-center rounded-3xl border-dashed border-[#fffaf4]/16 px-6 py-14 text-center"
        >
          <span aria-hidden="true" className="text-4xl leading-none">
            💾
          </span>
          <p className="mt-3.5 font-[family-name:var(--font-display)] text-lg font-bold text-[#fffaf4]">
            Songs you play get saved here
          </p>
        </motion.div>
      ) : (
        <div className="space-y-2.5">
          {catalog.items.map((song, idx) => {
            const added = Boolean(recentlyAddedIds[song.videoId]);
            return (
              <motion.div
                key={song.videoId}
                layout
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ ...SING_SPRING, delay: Math.min(idx * 0.03, 0.22) }}
                className="jukebox-card flex items-center gap-3 rounded-2xl p-2.5"
              >
                <img
                  src={
                    song.thumbnailUrl || `https://i.ytimg.com/vi/${song.videoId}/hqdefault.jpg`
                  }
                  alt=""
                  width={88}
                  height={56}
                  loading="lazy"
                  className="h-14 w-22 shrink-0 rounded-xl border border-[#fffaf4]/12 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 font-[family-name:var(--font-display)] text-sm leading-snug font-semibold text-[#fffaf4]">
                    {song.title}
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-[#baa8d6]">
                    <span className="min-w-0 truncate">{song.channel}</span>
                    {song.playCount !== undefined && song.playCount > 0 && (
                      <span className="shrink-0 font-mono text-[11px] font-bold text-[#2ef2a3] tabular-nums">
                        {song.playCount}x
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <SingButton
                    variant="danger"
                    onClick={() => onDeleteTrack(song.videoId)}
                    className="h-10 w-10 rounded-xl p-0"
                    aria-label={`Delete ${song.title}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </SingButton>
                  <SingButton
                    variant={added ? 'mint' : 'gold'}
                    onClick={() => onQueueSong(song)}
                    className="h-10 rounded-xl px-3.5 text-xs"
                  >
                    {added ? (
                      <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                    ) : (
                      <Plus className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                    )}
                    <span>{added ? 'Added' : 'Sing'}</span>
                  </SingButton>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default VaultTab;
