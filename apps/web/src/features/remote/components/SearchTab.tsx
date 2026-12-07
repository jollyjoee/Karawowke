'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Loader2, Plus, Search } from 'lucide-react';
import type { SearchResponse, SongMetadata } from '@ktv/shared';
import { SING_SPRING, SingButton } from '@/components/MotionPrimitives';
import { formatDuration } from '@/lib/format';

interface SearchSongRowProps {
  song: SongMetadata;
  index: number;
  added: boolean;
  onQueue: (song: SongMetadata) => void;
}

const SearchSongRow = React.memo<SearchSongRowProps>(({ song, index, added, onQueue }) => (
  <motion.div
    layout
    initial={{ opacity: 0, y: 14, scale: 0.97 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    transition={{ ...SING_SPRING, delay: Math.min(index * 0.035, 0.25) }}
    className="jukebox-card flex items-center gap-3 rounded-2xl p-2.5 transition-colors hover:border-[#ffca28]/45"
  >
    <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-xl border border-[#fffaf4]/12 bg-[#11081f]">
      <img
        src={song.thumbnailUrl || `https://i.ytimg.com/vi/${song.videoId}/hqdefault.jpg`}
        alt=""
        width={96}
        height={56}
        loading="lazy"
        className="h-full w-full object-cover"
      />
      {song.durationSec > 0 && (
        <span className="absolute right-1 bottom-1 rounded-lg bg-[#11081f]/90 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#fffaf4] tabular-nums">
          {formatDuration(song.durationSec)}
        </span>
      )}
    </div>

    <div className="min-w-0 flex-1">
      <p className="line-clamp-2 font-[family-name:var(--font-display)] text-sm leading-snug font-semibold text-[#fffaf4]">
        {song.title}
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        <span className="min-w-0 truncate text-xs text-[#baa8d6]">{song.channel}</span>
        {song.isCached && (
          <span className="mint-capsule inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#2ef2a3]">
            <span aria-hidden="true">⚡</span>
            <span>Ready</span>
          </span>
        )}
      </div>
    </div>

    <SingButton
      variant={added ? 'mint' : 'gold'}
      onClick={() => onQueue(song)}
      className="h-10 shrink-0 rounded-xl px-3.5 text-xs"
      aria-label={added ? `Queued ${song.title}` : `Queue ${song.title}`}
    >
      {added ? (
        <>
          <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
          <span>Added</span>
        </>
      ) : (
        <>
          <Plus className="h-4 w-4 stroke-[3]" aria-hidden="true" />
          <span>Add</span>
        </>
      )}
    </SingButton>
  </motion.div>
));
SearchSongRow.displayName = 'SearchSongRow';

interface SearchTabProps {
  query: string;
  appendKaraoke: boolean;
  searching: boolean;
  error: string | null;
  source: SearchResponse['source'] | null;
  results: SongMetadata[];
  recentlyAddedIds: Record<string, boolean>;
  onQueryChange: (value: string) => void;
  onToggleKaraoke: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onQueueSong: (song: SongMetadata) => void;
}

export const SearchTab: React.FC<SearchTabProps> = ({
  query,
  appendKaraoke,
  searching,
  error,
  results,
  recentlyAddedIds,
  onQueryChange,
  onToggleKaraoke,
  onSubmit,
  onQueueSong,
}) => {
  return (
    <section className="space-y-4">
      <form onSubmit={onSubmit} className="space-y-3">
        <div className="relative flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-[#baa8d6]"
              aria-hidden="true"
            />
            <input
              type="search"
              name="song-search"
              autoComplete="off"
              aria-label="Search songs"
              placeholder="Song or artist…"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              className="w-full rounded-2xl border border-[#fffaf4]/15 bg-[#1b0e32]/90 py-3.5 pr-4 pl-11 text-sm font-semibold text-[#fffaf4] placeholder-[#7f6c9e] transition-colors focus-visible:border-[#ff3d81] focus-visible:ring-2 focus-visible:ring-[#ff3d81]/40 focus-visible:outline-none"
            />
          </div>
          <SingButton
            type="submit"
            variant="pink"
            disabled={searching}
            aria-label="Search"
            className="h-[50px] w-[54px] shrink-0 rounded-2xl p-0"
          >
            {searching ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="h-5 w-5" aria-hidden="true" />
            )}
          </SingButton>
        </div>

        <div className="flex items-center">
          <button
            type="button"
            role="switch"
            aria-checked={appendKaraoke}
            onClick={onToggleKaraoke}
            className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-[#fffaf4]/14 bg-[#1b0e32]/85 px-3.5 py-1.5 font-[family-name:var(--font-display)] text-xs font-semibold text-[#f3e6ff] transition-colors hover:border-[#ffca28]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00e5ff]"
          >
            <span aria-hidden="true">🎤</span>
            <span>Karaoke versions</span>
            <span
              aria-hidden="true"
              className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                appendKaraoke ? 'bg-[#ffca28]' : 'bg-[#331d5c]'
              }`}
            >
              <motion.span
                layout
                transition={SING_SPRING}
                className={`h-4 w-4 rounded-full bg-[#11081f] shadow ${
                  appendKaraoke ? 'ml-auto' : 'mr-auto'
                }`}
              />
            </span>
          </button>
        </div>
      </form>

      <div aria-live="polite">
        <AnimatePresence>
          {error && (
            <motion.div
              key="search-err"
              role="alert"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={SING_SPRING}
              className="rounded-2xl border border-[#ff3d81]/50 bg-[#ff3d81]/16 p-3.5 text-center text-xs font-bold text-[#ff80ab]"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {results.length === 0 && !searching && !error && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={SING_SPRING}
          className="jukebox-card flex flex-col items-center justify-center rounded-3xl border-dashed border-[#fffaf4]/16 px-6 py-14 text-center"
        >
          <span aria-hidden="true" className="text-4xl leading-none">
            🔎
          </span>
          <p className="mt-3.5 font-[family-name:var(--font-display)] text-lg font-bold text-[#fffaf4]">
            Find a song to sing
          </p>
        </motion.div>
      )}

      <div className="space-y-2.5">
        {results.map((song, idx) => (
          <SearchSongRow
            key={song.videoId}
            song={song}
            index={idx}
            added={Boolean(recentlyAddedIds[song.videoId])}
            onQueue={onQueueSong}
          />
        ))}
      </div>
    </section>
  );
};

export default SearchTab;
