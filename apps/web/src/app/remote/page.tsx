'use client';

import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Crown,
  HardDrive,
  ListMusic,
  Lock,
  Pause,
  Play,
  Search,
  Sliders,
} from 'lucide-react';
import type {
  CachedCatalogResponse,
  ClientRole,
  ReactionType,
  SearchResponse,
  SongMetadata,
} from '@ktv/shared';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import {
  BrandMark,
  EqualizerBars,
  MotionProvider,
  MusicStageBackdrop,
  SING_SPRING,
  SingButton,
  TAB_VARIANTS,
} from '@/components/MotionPrimitives';
import {
  DeckControlsTab,
  JoinRoomScreen,
  QueueTab,
  SearchTab,
  VaultTab,
  type VaultSort,
} from '@/features/remote';
import { useDebounce } from '@/hooks/useDebounce';
import { getDaemonApiUrl, getDaemonWsUrl } from '@/lib/daemon-urls';
import { formatPitch } from '@/lib/format';
import { useKtvSocket } from '@/lib/use-ktv-socket';

const HostDrawerModal = lazy(() => import('@/features/remote/components/HostDrawerModal'));

type RemoteTab = 'search' | 'queue' | 'cached' | 'controls';

const STORAGE_NICKNAME_KEY = 'ktv_guest_nickname';
const STORAGE_CLIENT_ID_KEY = 'ktv_client_id';
const STORAGE_ROOM_PIN_KEY = 'ktv_room_pin';

function getOrCreateClientId(): string {
  if (typeof window === 'undefined') return 'guest-ssr';
  const existing = window.localStorage.getItem(STORAGE_CLIENT_ID_KEY);
  if (existing) return existing;
  const fresh =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `guest-${Math.random().toString(36).slice(2, 12)}`;
  window.localStorage.setItem(STORAGE_CLIENT_ID_KEY, fresh);
  return fresh;
}

function MobileRemoteContent() {
  const [wsUrl, setWsUrl] = useState<string>('ws://127.0.0.1:4000/ws');
  const [daemonApiUrl, setDaemonApiUrl] = useState<string>('http://127.0.0.1:4000');
  const [clientId, setClientId] = useState<string>('');

  const [nicknameInput, setNicknameInput] = useState<string>('');
  const [pinInput, setPinInput] = useState<string>('');
  const [joined, setJoined] = useState<boolean>(false);
  const [role, setRole] = useState<ClientRole>('guest');
  const [activePin, setActivePin] = useState<string>('');
  const [hostPin, setHostPin] = useState<string>('');
  const [showHostModal, setShowHostModal] = useState<boolean>(false);
  const [hostPinInput, setHostPinInput] = useState<string>('');
  const [newRoomPinInput, setNewRoomPinInput] = useState<string>('');

  const [activeTab, setActiveTab] = useState<RemoteTab>('search');

  const [searchInput, setSearchInput] = useState<string>('');
  const [appendKaraoke, setAppendKaraoke] = useState<boolean>(true);
  const [searching, setSearching] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchSource, setSearchSource] = useState<SearchResponse['source'] | null>(null);
  const [searchResults, setSearchResults] = useState<SongMetadata[]>([]);
  const [recentlyAddedIds, setRecentlyAddedIds] = useState<Record<string, boolean>>({});

  const [cachedCatalog, setCachedCatalog] = useState<CachedCatalogResponse | null>(null);
  const [cacheFilter, setCacheFilter] = useState<string>('');
  const debouncedCacheFilter = useDebounce(cacheFilter, 220);
  const [cacheSort, setCacheSort] = useState<VaultSort>('popular');
  const [loadingCache, setLoadingCache] = useState<boolean>(false);

  useEffect(() => {
    setWsUrl(getDaemonWsUrl('remote'));
    setDaemonApiUrl(getDaemonApiUrl());
    setClientId(getOrCreateClientId());

    const params = new URLSearchParams(window.location.search);
    const urlPin = params.get('pin')?.trim() ?? '';
    const savedPin = window.localStorage.getItem(STORAGE_ROOM_PIN_KEY) ?? '';
    const savedName = window.localStorage.getItem(STORAGE_NICKNAME_KEY) ?? '';

    const resolvedPin = urlPin || savedPin;
    setPinInput(resolvedPin);
    setNicknameInput(savedName);

    if (urlPin && savedName) {
      setActivePin(urlPin);
      window.localStorage.setItem(STORAGE_ROOM_PIN_KEY, urlPin);
      setJoined(true);
    }
  }, []);

  const { connectionStatus, authError, activeRole, state, toasts, send, pushToast } = useKtvSocket({
    wsUrl,
    role,
    pin: role === 'host' ? hostPin : activePin,
    nickname: nicknameInput.trim() || 'Guest',
    clientId: clientId || undefined,
    enabled: joined && Boolean(activePin || hostPin),
  });

  useEffect(() => {
    if (authError && role === 'guest') {
      setJoined(false);
    } else if (authError && role === 'host') {
      setRole('guest');
      setHostPin('');
      pushToast({
        id: `host-err-${Date.now()}`,
        level: 'error',
        title: authError,
        durationMs: 3500,
      });
    }
  }, [authError, role, pushToast]);

  const isHost = activeRole === 'host';

  const handleJoinSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const cleanName = nicknameInput.trim() || 'Singer';
      const cleanPin = pinInput.trim();
      if (!cleanPin) return;

      window.localStorage.setItem(STORAGE_NICKNAME_KEY, cleanName);
      window.localStorage.setItem(STORAGE_ROOM_PIN_KEY, cleanPin);
      setNicknameInput(cleanName);
      setActivePin(cleanPin);
      setRole('guest');
      setJoined(true);
    },
    [nicknameInput, pinInput]
  );

  const handleHostUnlock = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const pin = hostPinInput.trim();
      if (!pin) return;
      setHostPin(pin);
      setRole('host');
      setHostPinInput('');
      setShowHostModal(false);
    },
    [hostPinInput]
  );

  const handleSearch = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      const q = searchInput.trim();
      if (!q) return;

      setSearching(true);
      setSearchError(null);

      try {
        const url = new URL('/api/search', window.location.origin);
        url.searchParams.set('q', q);
        url.searchParams.set('karaoke', appendKaraoke ? '1' : '0');

        const res = await fetch(url.toString(), {
          headers: { 'x-room-pin': activePin },
        });

        const body = (await res.json()) as SearchResponse & { error?: string; detail?: string };
        if (!res.ok) {
          throw new Error(body.error || body.detail || `Search failed (${res.status})`);
        }

        setSearchResults(body.items ?? []);
        setSearchSource(body.source ?? null);
      } catch (err: unknown) {
        setSearchError(err instanceof Error ? err.message : 'Search failed');
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    },
    [searchInput, appendKaraoke, activePin]
  );

  const fetchCachedLibrary = useCallback(async () => {
    if (!activePin && !hostPin) return;
    setLoadingCache(true);
    try {
      const url = new URL(`${daemonApiUrl}/api/cache`);
      url.searchParams.set('sort', cacheSort);
      if (debouncedCacheFilter.trim()) {
        url.searchParams.set('q', debouncedCacheFilter.trim());
      }
      const res = await fetch(url.toString(), {
        headers: { 'x-room-pin': activePin || hostPin },
      });
      if (!res.ok) return;
      const data = (await res.json()) as CachedCatalogResponse;
      setCachedCatalog(data);
    } catch {
      // Ignore transient LAN fetch error
    } finally {
      setLoadingCache(false);
    }
  }, [daemonApiUrl, cacheSort, debouncedCacheFilter, activePin, hostPin]);

  useEffect(() => {
    if (joined && activeTab === 'cached') {
      void fetchCachedLibrary();
    }
  }, [joined, activeTab, fetchCachedLibrary]);

  const handleQueueSong = useCallback(
    (song: SongMetadata) => {
      const ok = send({
        type: 'queue:add',
        videoId: song.videoId,
        title: song.title,
        channel: song.channel,
        durationSec: song.durationSec,
        thumbnailUrl: song.thumbnailUrl,
        requestedBy: nicknameInput.trim() || 'Guest',
        pitchSemitones: 0,
      });
      if (ok) {
        setRecentlyAddedIds((prev) => ({ ...prev, [song.videoId]: true }));
        setTimeout(() => {
          setRecentlyAddedIds((prev) => {
            const copy = { ...prev };
            delete copy[song.videoId];
            return copy;
          });
        }, 2200);
      }
    },
    [send, nicknameInput]
  );

  const handleDeleteCachedTrack = useCallback(
    async (videoId: string) => {
      if (!isHost || !hostPin) return;
      try {
        const res = await fetch(`${daemonApiUrl}/api/cache/${encodeURIComponent(videoId)}`, {
          method: 'DELETE',
          headers: { 'x-host-pin': hostPin },
        });
        if (res.ok) {
          void fetchCachedLibrary();
          pushToast({
            id: `del-${Date.now()}`,
            level: 'info',
            title: 'Deleted',
            durationMs: 2500,
          });
        }
      } catch {
        // Ignore
      }
    },
    [isHost, hostPin, daemonApiUrl, fetchCachedLibrary, pushToast]
  );

  const canSkipCurrent = useMemo(() => {
    if (!state?.currentItem) return false;
    if (isHost) return true;
    if (state.guestCanSkip) return true;
    return state.currentItem.requestedByClientId === clientId;
  }, [state, isHost, clientId]);

  const showJoin = !joined || (connectionStatus === 'disconnected' && Boolean(authError));

  return (
    <MotionProvider>
      <AnimatePresence mode="wait">
        {showJoin ? (
          <JoinRoomScreen
            key="join-screen"
            nickname={nicknameInput}
            pin={pinInput}
            authError={authError}
            onNicknameChange={setNicknameInput}
            onPinChange={setPinInput}
            onSubmit={handleJoinSubmit}
          />
        ) : (
          <motion.div
            key="remote-shell"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="stage-backdrop relative mx-auto flex min-h-dvh w-full max-w-lg flex-col pb-24 text-[#fffaf4]"
          >
            <MusicStageBackdrop density="subtle" />

            {/* Sticky Top Bar */}
            <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[#fffaf4]/10 bg-[#140926]/85 px-4 py-3 backdrop-blur-xl">
              <div className="flex min-w-0 items-center gap-2.5">
                <BrandMark size="sm" />
                <div className="min-w-0 border-l border-[#fffaf4]/12 pl-2.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-block h-2 w-2 shrink-0 rounded-full ${
                        connectionStatus === 'connected'
                          ? 'bg-[#2ef2a3] shadow-[0_0_8px_#2ef2a3]'
                          : 'animate-pulse bg-[#ffca28]'
                      }`}
                    />
                    <span className="truncate text-xs font-bold text-[#f3e6ff]">
                      {nicknameInput}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] font-extrabold text-[#ffca28] tabular-nums">
                    {state?.roomPin ?? activePin}
                  </div>
                </div>
              </div>

              <SingButton
                variant={isHost ? 'gold' : 'surface'}
                onClick={() => setShowHostModal(true)}
                className="shrink-0 rounded-xl px-3 py-2 text-xs"
              >
                {isHost ? <Crown className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                <span>Host</span>
              </SingButton>
            </header>

            {/* Animated Now Playing Strip */}
            <AnimatePresence>
              {state?.currentItem && (
                <motion.div
                  key="now-playing-strip"
                  initial={{ opacity: 0, y: -12, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -12, scale: 0.96 }}
                  transition={SING_SPRING}
                  className="jukebox-card relative z-10 mx-4 mt-3 flex items-center gap-3 rounded-2xl border-[#ff3d81]/40 p-2.5"
                >
                  <img
                    src={
                      state.currentItem.thumbnailUrl ||
                      `https://i.ytimg.com/vi/${state.currentItem.videoId}/hqdefault.jpg`
                    }
                    alt=""
                    className="h-12 w-16 shrink-0 rounded-xl border border-[#fffaf4]/12 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <span className="inline-flex items-center gap-1.5 text-[#ffca28]">
                        {state.status === 'playing' && <EqualizerBars active size="sm" />}
                        {state.status === 'loading'
                          ? `${state.currentItem.downloadProgress}%`
                          : state.status === 'paused'
                            ? 'Paused'
                            : 'Playing'}
                      </span>
                      {state.pitchSemitones !== 0 && (
                        <span className="mint-capsule rounded-full px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#2ef2a3]">
                          {formatPitch(state.pitchSemitones)}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate font-[family-name:var(--font-display)] text-sm font-bold text-[#fffaf4]">
                      {state.currentItem.title}
                    </p>
                  </div>
                  <SingButton
                    variant="pink"
                    onClick={() =>
                      send({ type: state.status === 'playing' ? 'player:pause' : 'player:play' })
                    }
                    className="h-11 w-11 shrink-0 rounded-2xl p-0"
                    aria-label={state.status === 'playing' ? 'Pause' : 'Play'}
                  >
                    {state.status === 'playing' ? (
                      <Pause className="h-5 w-5 fill-current" />
                    ) : (
                      <Play className="ml-0.5 h-5 w-5 fill-current" />
                    )}
                  </SingButton>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Active Tab Body with Spring Transitions */}
            <main className="relative z-10 flex-1 px-4 pt-4">
              <AnimatePresence mode="wait">
                {activeTab === 'search' && (
                  <motion.div
                    key="tab-search"
                    variants={TAB_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                  >
                    <SearchTab
                      query={searchInput}
                      appendKaraoke={appendKaraoke}
                      searching={searching}
                      error={searchError}
                      source={searchSource}
                      results={searchResults}
                      recentlyAddedIds={recentlyAddedIds}
                      onQueryChange={setSearchInput}
                      onToggleKaraoke={() => setAppendKaraoke((v) => !v)}
                      onSubmit={handleSearch}
                      onQueueSong={handleQueueSong}
                    />
                  </motion.div>
                )}

                {activeTab === 'queue' && (
                  <motion.div
                    key="tab-queue"
                    variants={TAB_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                  >
                    <QueueTab
                      currentItem={state?.currentItem ?? null}
                      queue={state?.queue ?? []}
                      clientId={clientId}
                      isHost={isHost}
                      onRemove={(itemId) => send({ type: 'queue:remove', itemId })}
                      onPlayNext={(itemId) => send({ type: 'queue:playNext', itemId })}
                      onReorder={(itemId, targetIndex) =>
                        send({ type: 'queue:reorder', itemId, targetIndex })
                      }
                      onClear={() => send({ type: 'queue:clear' })}
                    />
                  </motion.div>
                )}

                {activeTab === 'cached' && (
                  <motion.div
                    key="tab-vault"
                    variants={TAB_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                  >
                    <VaultTab
                      catalog={cachedCatalog}
                      filter={cacheFilter}
                      sort={cacheSort}
                      loading={loadingCache}
                      isHost={isHost}
                      recentlyAddedIds={recentlyAddedIds}
                      onFilterChange={setCacheFilter}
                      onSortChange={setCacheSort}
                      onQueueSong={handleQueueSong}
                      onDeleteTrack={(videoId) => void handleDeleteCachedTrack(videoId)}
                    />
                  </motion.div>
                )}

                {activeTab === 'controls' && (
                  <motion.div
                    key="tab-controls"
                    variants={TAB_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                  >
                    <DeckControlsTab
                      state={state}
                      canSkipCurrent={canSkipCurrent}
                      onRestart={() => send({ type: 'player:restart' })}
                      onPlayPause={() =>
                        send({
                          type: state?.status === 'playing' ? 'player:pause' : 'player:play',
                        })
                      }
                      onSkip={() => send({ type: 'player:skip' })}
                      onToggleMute={() =>
                        send({ type: 'player:setMuted', isMuted: !state?.isMuted })
                      }
                      onVolumeChange={(volume) => send({ type: 'player:setVolume', volume })}
                      onPitchChange={(pitchSemitones) =>
                        send({ type: 'player:setPitch', pitchSemitones })
                      }
                      onSendReaction={(reaction: ReactionType) =>
                        send({
                          type: 'reaction:send',
                          reaction,
                          senderName: nicknameInput.trim() || 'Guest',
                        })
                      }
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </main>

            {/* Bouncy Bottom Nav Bar */}
            <nav
              aria-label="Remote navigation"
              className="fixed right-0 bottom-0 left-0 z-30 border-t border-[#fffaf4]/12 bg-[#140926]/92 px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur-xl"
            >
              <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
                {(
                  [
                    { id: 'search', label: 'Search', icon: Search },
                    {
                      id: 'queue',
                      label: 'Queue',
                      icon: ListMusic,
                      badge: state?.queue.length ?? 0,
                    },
                    { id: 'cached', label: 'Vault', icon: HardDrive },
                    { id: 'controls', label: 'Controls', icon: Sliders },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      transition={SING_SPRING}
                      onClick={() => setActiveTab(item.id)}
                      className={`relative flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl py-2 font-[family-name:var(--font-display)] text-[11px] font-bold transition ${
                        active ? 'text-[#11081f]' : 'text-[#baa8d6] hover:text-[#fffaf4]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="activeRemoteNav"
                          transition={SING_SPRING}
                          className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#ff3d81] via-[#ff6b6b] to-[#ffca28] shadow-[0_6px_18px_rgba(255,61,129,0.45)]"
                        />
                      )}
                      <div className="relative z-10">
                        <Icon className="h-5 w-5 stroke-[2.3]" />
                        {'badge' in item && item.badge > 0 && (
                          <motion.span
                            key={item.badge}
                            initial={{ scale: 0.5 }}
                            animate={{ scale: 1 }}
                            transition={SING_SPRING}
                            className={`absolute -top-2 -right-3 flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 font-mono text-[10px] font-extrabold tabular-nums ${
                              active
                                ? 'bg-[#11081f] text-[#ffca28]'
                                : 'bg-[#ff3d81] text-[#fffaf4]'
                            }`}
                          >
                            {item.badge}
                          </motion.span>
                        )}
                      </div>
                      <span className="relative z-10">{item.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </nav>

            {/* Animated Toast Stack */}
            <div className="pointer-events-none fixed right-4 bottom-24 left-4 z-40 mx-auto flex max-w-lg flex-col gap-2">
              <AnimatePresence initial={false}>
                {toasts.slice(-2).map((toast) => (
                  <motion.div
                    key={toast.id}
                    layout
                    initial={{ opacity: 0, y: 18, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.92 }}
                    transition={SING_SPRING}
                    className={`jukebox-card rounded-2xl px-4 py-3 text-sm ${
                      toast.level === 'error'
                        ? 'border-[#ff3d81]/65'
                        : toast.level === 'success'
                          ? 'border-[#2ef2a3]/60'
                          : 'border-[#ffca28]/55'
                    }`}
                  >
                    <div className="font-[family-name:var(--font-display)] text-sm font-bold text-[#fffaf4]">
                      {toast.title}
                    </div>
                    {toast.description && (
                      <div className="mt-0.5 text-xs text-[#baa8d6]">{toast.description}</div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Lazy-Loaded Host Settings Modal */}
            <Suspense fallback={null}>
              <HostDrawerModal
                isOpen={showHostModal}
                isHost={isHost}
                state={state}
                hostPinInput={hostPinInput}
                newRoomPinInput={newRoomPinInput}
                onClose={() => setShowHostModal(false)}
                onHostPinInputChange={setHostPinInput}
                onNewRoomPinInputChange={setNewRoomPinInput}
                onHostUnlock={handleHostUnlock}
                onUpdateSettings={(patch) => send({ type: 'settings:update', ...patch })}
                onExitHostMode={() => {
                  setRole('guest');
                  setHostPin('');
                  setShowHostModal(false);
                }}
              />
            </Suspense>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionProvider>
  );
}

export default function MobileRemotePage() {
  return (
    <ErrorBoundary fallbackTitle="Remote Error">
      <MobileRemoteContent />
    </ErrorBoundary>
  );
}
