'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Pause, WifiOff } from 'lucide-react';
import type {
  CachedCatalogResponse,
  DaemonHealth,
  SongMetadata,
  SponsorSegment,
} from '@ktv/shared';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { MotionProvider, SING_SPRING } from '@/components/MotionPrimitives';
import {
  AttractScreen,
  LoadingCurtain,
  PlayerHud,
  StageReactions,
} from '@/features/player';
import {
  buildMediaStreamUrl,
  getDaemonWsUrl,
  getLocalMediaDaemonUrl,
  resolveRemoteQrUrl,
} from '@/lib/daemon-urls';
import { formatPitch } from '@/lib/format';
import { useKtvSocket } from '@/lib/use-ktv-socket';

const SPONSOR_LABELS: Record<SponsorSegment['category'], string> = {
  intro: '⏩ Skipped the intro',
  outro: '⏩ Skipped the ending',
  sponsor: '⏩ Skipped an ad',
  selfpromo: '⏩ Skipped a promo',
  music_offtopic: '⏩ Skipped the talking',
};

function TvPlayerContent() {
  const [wsUrl, setWsUrl] = useState<string>('ws://127.0.0.1:4000/ws');
  const [mounted, setMounted] = useState<boolean>(false);
  const [lanRemoteUrls, setLanRemoteUrls] = useState<string[]>([]);
  const [favorites, setFavorites] = useState<SongMetadata[]>([]);
  const [hudVisible, setHudVisible] = useState<boolean>(true);
  const [showUpNext, setShowUpNext] = useState<boolean>(false);
  const [skipPill, setSkipPill] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [autoplayBlocked, setAutoplayBlocked] = useState<boolean>(false);
  const [activePitchForSrc, setActivePitchForSrc] = useState<number>(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pendingSeekSecRef = useRef<number | null>(null);
  const lastReportedSecRef = useRef<number>(-1);
  const skippedSegmentKeysRef = useRef<Set<string>>(new Set());
  const hudTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipPillTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warmedNextIdRef = useRef<string | null>(null);

  useEffect(() => {
    setMounted(true);
    setWsUrl(getDaemonWsUrl('player'));
  }, []);

  const { connectionStatus, state, toasts, reactions, lastCommand, send } = useKtvSocket({
    wsUrl,
    role: 'player',
    nickname: 'TV Player',
    enabled: true,
  });

  const refreshLocalMeta = useCallback(async () => {
    const localBase = getLocalMediaDaemonUrl();
    try {
      const [healthRes, cacheRes] = await Promise.all([
        fetch(`${localBase}/health`, { signal: AbortSignal.timeout(3000) }),
        fetch(`${localBase}/api/cache?sort=popular&limit=6`, {
          signal: AbortSignal.timeout(3000),
        }),
      ]);

      if (healthRes.ok) {
        const health = (await healthRes.json()) as DaemonHealth;
        if (Array.isArray(health.lanUrls)) {
          setLanRemoteUrls(health.lanUrls);
        }
      }

      if (cacheRes.ok) {
        const catalog = (await cacheRes.json()) as CachedCatalogResponse;
        if (Array.isArray(catalog.items)) {
          setFavorites(catalog.items);
        }
      }
    } catch {
      // Non-fatal while daemon boots up
    }
  }, []);

  useEffect(() => {
    void refreshLocalMeta();
    const timer = setInterval(() => void refreshLocalMeta(), 30_000);
    return () => clearInterval(timer);
  }, [refreshLocalMeta]);

  const currentItem = state?.currentItem ?? null;
  const nextItem = state?.queue[0] ?? null;
  const roomPin = state?.roomPin ?? '1234';

  const qrTargetUrl = useMemo(() => {
    if (!mounted) {
      return `http://localhost:3000/remote?pin=${encodeURIComponent(roomPin)}`;
    }
    return resolveRemoteQrUrl(roomPin, lanRemoteUrls);
  }, [mounted, roomPin, lanRemoteUrls]);

  const revealHudTemporarily = useCallback((durationMs = 8000) => {
    setHudVisible(true);
    if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    hudTimerRef.current = setTimeout(() => {
      setHudVisible(false);
    }, durationMs);
  }, []);

  useEffect(() => {
    if (!currentItem) {
      setHudVisible(true);
      setShowUpNext(false);
      setVideoError(null);
      skippedSegmentKeysRef.current.clear();
      return;
    }

    setVideoError(null);
    setActivePitchForSrc(currentItem.pitchSemitones);
    skippedSegmentKeysRef.current.clear();
    revealHudTemporarily(10_000);
    void refreshLocalMeta();
  }, [currentItem?.id, refreshLocalMeta, revealHudTemporarily]);

  useEffect(() => {
    if (state?.status === 'paused' || state?.pitchProcessing) {
      setHudVisible(true);
      if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    } else if (state?.status === 'playing') {
      revealHudTemporarily(6000);
    }
  }, [state?.status, state?.pitchProcessing, revealHudTemporarily]);

  const attemptPlay = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      await video.play();
      setAutoplayBlocked(false);
    } catch (err: unknown) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError') {
        setAutoplayBlocked(true);
      }
    }
  }, []);

  useEffect(() => {
    if (!autoplayBlocked) return;
    const unlock = () => {
      void attemptPlay();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [autoplayBlocked, attemptPlay]);

  useEffect(() => {
    if (!lastCommand) return;
    const video = videoRef.current;

    if (lastCommand.action === 'restart') {
      skippedSegmentKeysRef.current.clear();
      if (video) {
        video.currentTime = 0;
        void attemptPlay();
      }
      revealHudTemporarily(5000);
      return;
    }

    if (lastCommand.action === 'seek' && lastCommand.timeSec !== undefined) {
      if (video) {
        video.currentTime = lastCommand.timeSec;
      }
      revealHudTemporarily(5000);
      return;
    }

    if (lastCommand.action === 'reload_media') {
      pendingSeekSecRef.current = lastCommand.timeSec ?? video?.currentTime ?? 0;
      setActivePitchForSrc(lastCommand.pitchSemitones ?? state?.pitchSemitones ?? 0);
      revealHudTemporarily(7000);
    }
  }, [lastCommand, state?.pitchSemitones, revealHudTemporarily, attemptPlay]);

  const mediaUrl = useMemo(() => {
    if (!mounted || !currentItem || currentItem.downloadStatus !== 'ready') return null;
    return buildMediaStreamUrl(currentItem.videoId, activePitchForSrc);
  }, [mounted, currentItem?.videoId, currentItem?.downloadStatus, activePitchForSrc]);

  useEffect(() => {
    if (!mounted || !nextItem || nextItem.downloadStatus !== 'ready') return;
    if (warmedNextIdRef.current === nextItem.id) return;
    warmedNextIdRef.current = nextItem.id;

    const nextUrl = buildMediaStreamUrl(nextItem.videoId, nextItem.pitchSemitones);
    void fetch(nextUrl, {
      headers: { Range: 'bytes=0-262143' },
      signal: AbortSignal.timeout(4000),
    }).catch(() => {});
  }, [mounted, nextItem?.id, nextItem?.videoId, nextItem?.downloadStatus, nextItem?.pitchSemitones]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !state || !currentItem || currentItem.downloadStatus !== 'ready' || !mediaUrl) {
      return;
    }

    video.volume = Math.min(1, Math.max(0, state.volume / 100));
    video.muted = state.isMuted;

    if (state.status === 'playing') {
      void attemptPlay();
    } else if (state.status === 'paused') {
      setAutoplayBlocked(false);
      video.pause();
    }
  }, [
    state?.status,
    state?.volume,
    state?.isMuted,
    currentItem?.id,
    currentItem?.downloadStatus,
    mediaUrl,
    attemptPlay,
  ]);

  const handleQuickPlay = useCallback(
    (song: SongMetadata) => {
      send({
        type: 'queue:add',
        videoId: song.videoId,
        title: song.title,
        channel: song.channel,
        durationSec: song.durationSec,
        thumbnailUrl: song.thumbnailUrl,
        requestedBy: 'Quick Play',
        pitchSemitones: 0,
      });
    },
    [send]
  );

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;

    if (pendingSeekSecRef.current !== null && Number.isFinite(pendingSeekSecRef.current)) {
      const target = Math.min(
        Math.max(0, pendingSeekSecRef.current),
        Number.isFinite(video.duration) && video.duration > 1
          ? video.duration - 0.5
          : pendingSeekSecRef.current
      );
      video.currentTime = target;
      pendingSeekSecRef.current = null;
    }

    if (state?.status === 'playing') {
      void attemptPlay();
    }
  };

  const handleCanPlay = () => {
    if (state?.status === 'playing') {
      void attemptPlay();
    }
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !currentItem) return;

    const currentSec = video.currentTime;
    const duration =
      Number.isFinite(video.duration) && video.duration > 0
        ? video.duration
        : currentItem.durationSec;

    if (nextItem) {
      const inIntroWindow = currentSec <= 10;
      const inOutroWindow = duration > 25 && duration - currentSec <= 20;
      setShowUpNext(inIntroWindow || inOutroWindow);
    } else {
      setShowUpNext(false);
    }

    if (currentItem.sponsorSegments.length > 0) {
      for (const seg of currentItem.sponsorSegments) {
        const key = `${seg.category}:${seg.startSec}-${seg.endSec}`;
        if (
          !skippedSegmentKeysRef.current.has(key) &&
          currentSec >= seg.startSec &&
          currentSec < seg.endSec - 0.5
        ) {
          skippedSegmentKeysRef.current.add(key);
          const safeTarget =
            duration > 0 ? Math.min(seg.endSec, Math.max(0, duration - 0.25)) : seg.endSec;
          video.currentTime = safeTarget;

          setSkipPill(SPONSOR_LABELS[seg.category] ?? 'Skipped');
          if (skipPillTimerRef.current) clearTimeout(skipPillTimerRef.current);
          skipPillTimerRef.current = setTimeout(() => setSkipPill(null), 3200);
          break;
        }
      }
    }

    const rounded = Math.floor(currentSec);
    if (rounded !== lastReportedSecRef.current) {
      lastReportedSecRef.current = rounded;
      send({
        type: 'player:reportProgress',
        currentTimeSec: currentSec,
        status: video.paused ? 'paused' : 'playing',
      });
    }
  };

  const handleTrackEnded = () => {
    if (!currentItem) return;
    send({ type: 'player:trackEnded', itemId: currentItem.id });
  };

  const handleVideoError = () => {
    if (!currentItem) return;
    const msg = "😕 Can't play this one";
    setVideoError(msg);
    send({
      type: 'player:trackError',
      itemId: currentItem.id,
      message: msg,
    });
  };

  const isIdle = !currentItem || state?.status === 'idle';

  return (
    <MotionProvider>
      <main className="relative h-screen w-screen overflow-hidden bg-[#11081f] text-[#fffaf4] select-none">
        {/* Disconnected Pill */}
        <AnimatePresence>
          {connectionStatus !== 'connected' && !isIdle && (
            <motion.div
              key="disconnect-pill"
              initial={{ opacity: 0, y: -20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.9 }}
              transition={SING_SPRING}
              className="pin-capsule fixed top-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2.5 rounded-full px-5 py-2 font-[family-name:var(--font-display)] text-sm font-bold text-[#ffca28] shadow-2xl backdrop-blur-md"
            >
              <WifiOff className="h-4 w-4 animate-pulse" aria-hidden="true" />
              <span>
                {connectionStatus === 'connecting' || connectionStatus === 'authenticating'
                  ? 'Connecting…'
                  : 'Reconnecting…'}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {isIdle ? (
            <AttractScreen
              key="attract"
              qrTargetUrl={qrTargetUrl}
              favorites={favorites}
              isConnected={connectionStatus === 'connected'}
              onQuickPlay={handleQuickPlay}
            />
          ) : (
            <motion.div
              key="active-stage"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              className="relative h-full w-full bg-black"
            >
              {mediaUrl && (
                <video
                  ref={videoRef}
                  key={`${currentItem.id}:${activePitchForSrc}`}
                  src={mediaUrl}
                  preload="auto"
                  autoPlay
                  playsInline
                  onLoadedMetadata={handleLoadedMetadata}
                  onCanPlay={handleCanPlay}
                  onPlaying={() => setAutoplayBlocked(false)}
                  onTimeUpdate={handleTimeUpdate}
                  onEnded={handleTrackEnded}
                  onError={handleVideoError}
                  className="h-full w-full object-contain"
                />
              )}

              {/* Autoplay Unlock */}
              <AnimatePresence>
                {autoplayBlocked && state?.status === 'playing' && !videoError && (
                  <motion.button
                    key="autoplay-unblock"
                    type="button"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => void attemptPlay()}
                    className="absolute inset-0 z-30 flex cursor-pointer flex-col items-center justify-center bg-[#11081f]/80 p-8 text-center backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00e5ff]"
                  >
                    <motion.div
                      whileHover={{ scale: 1.1 }}
                      transition={SING_SPRING}
                      aria-hidden="true"
                      className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-[#ff3d81] to-[#ffca28] text-5xl shadow-[0_0_60px_rgba(255,61,129,0.65)]"
                    >
                      🎤
                    </motion.div>
                    <span className="mt-6 flex items-center gap-2 font-[family-name:var(--font-display)] text-4xl font-bold text-[#fffaf4]">
                      <span aria-hidden="true">▶️</span>
                      <span>Tap to start</span>
                    </span>
                  </motion.button>
                )}
              </AnimatePresence>

              {/* Loading Curtain */}
              <AnimatePresence>
                {(state?.status === 'loading' || currentItem.downloadStatus !== 'ready') &&
                  !videoError && <LoadingCurtain currentItem={currentItem} />}
              </AnimatePresence>

              {/* Playback Error Curtain */}
              <AnimatePresence>
                {videoError && (
                  <motion.div
                    key="video-error"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-30 flex items-center justify-center bg-[#11081f]/90 p-10 text-center"
                  >
                    <motion.div
                      initial={{ scale: 0.9, y: 14 }}
                      animate={{ scale: 1, y: 0 }}
                      transition={SING_SPRING}
                      role="alert"
                      className="jukebox-card max-w-md rounded-3xl border-[#ff3d81]/50 p-8"
                    >
                      <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#fffaf4]">
                        {videoError}
                      </h2>
                      <p className="mt-3 font-mono text-xs font-bold text-[#ffca28] uppercase">
                        Skipping in 5s
                      </p>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Paused Badge */}
              <AnimatePresence>
                {state?.status === 'paused' && !state.pitchProcessing && (
                  <motion.div
                    key="paused-overlay"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#11081f]/45"
                  >
                    <motion.div
                      initial={{ scale: 0.84, y: 12 }}
                      animate={{ scale: 1, y: 0 }}
                      exit={{ scale: 0.88, opacity: 0 }}
                      transition={SING_SPRING}
                      className="jukebox-card flex items-center gap-4 rounded-full px-10 py-5"
                    >
                      <Pause className="h-9 w-9 text-[#ffca28]" aria-hidden="true" />
                      <span className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#fffaf4]">
                        Paused
                      </span>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Pitch Shifting Pill */}
              <AnimatePresence>
                {state?.pitchProcessing && (
                  <motion.div
                    key="pitch-overlay"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#11081f]/55"
                  >
                    <motion.div
                      initial={{ scale: 0.85, y: 10 }}
                      animate={{ scale: 1, y: 0 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      transition={SING_SPRING}
                      className="mint-capsule flex items-center gap-4 rounded-full px-8 py-4 backdrop-blur-md"
                    >
                      <Loader2 className="h-7 w-7 animate-spin text-[#2ef2a3]" aria-hidden="true" />
                      <span className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#fffaf4]">
                        Key {formatPitch(state.pitchSemitones)}
                      </span>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              <PlayerHud
                currentItem={currentItem}
                nextItem={nextItem}
                state={state}
                qrTargetUrl={qrTargetUrl}
                hudVisible={hudVisible}
                showUpNext={showUpNext}
                skipPill={skipPill}
              />
            </motion.div>
          )}
        </AnimatePresence>

        <StageReactions toasts={toasts} reactions={reactions} />
      </main>
    </MotionProvider>
  );
}

export default function TvPlayerPage() {
  return (
    <ErrorBoundary fallbackTitle="Player Error">
      <TvPlayerContent />
    </ErrorBoundary>
  );
}
