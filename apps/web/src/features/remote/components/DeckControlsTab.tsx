'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { PlayerState, ReactionType } from '@ktv/shared';
import { SING_SPRING, SingButton } from '@/components/MotionPrimitives';
import { formatPitch } from '@/lib/format';

const SEMITONE_SCALE = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6] as const;

const REACTION_PADS: Array<{ type: ReactionType; emoji: string; label: string }> = [
  { type: 'applause', emoji: '👏', label: 'Clap' },
  { type: 'fire', emoji: '🔥', label: 'Fire' },
  { type: 'heart', emoji: '❤️', label: 'Love' },
  { type: 'mic', emoji: '🎤', label: 'Encore' },
  { type: 'party', emoji: '🎉', label: 'Bravo' },
  { type: 'punch', emoji: '👊', label: 'Steffi' },
];

interface DeckControlsTabProps {
  state: PlayerState | null;
  canSkipCurrent: boolean;
  onRestart: () => void;
  onPlayPause: () => void;
  onSkip: () => void;
  onToggleMute: () => void;
  onVolumeChange: (volume: number) => void;
  onPitchChange: (semitones: number) => void;
  onSendReaction: (reaction: ReactionType) => void;
}

export const DeckControlsTab: React.FC<DeckControlsTabProps> = ({
  state,
  canSkipCurrent,
  onRestart,
  onPlayPause,
  onSkip,
  onToggleMute,
  onVolumeChange,
  onPitchChange,
  onSendReaction,
}) => {
  const activePitch = state?.pitchSemitones ?? 0;
  const pitchDisabled = !state?.currentItem || Boolean(state.pitchProcessing);

  return (
    <section className="space-y-4">
      {/* 1. Playback Transport */}
      <div className="jukebox-card rounded-3xl p-4">
        <div className="grid grid-cols-3 gap-3">
          <SingButton
            variant="surface"
            disabled={!state?.currentItem}
            onClick={onRestart}
            className="flex-col gap-1.5 rounded-2xl py-4 text-xs"
          >
            <RotateCcw className="h-5 w-5 text-[#00e5ff]" aria-hidden="true" />
            <span>Restart</span>
          </SingButton>

          <SingButton
            variant="pink"
            disabled={!state?.currentItem && (state?.queue.length ?? 0) === 0}
            onClick={onPlayPause}
            className="flex-col gap-1.5 rounded-2xl py-4 text-xs"
          >
            {state?.status === 'playing' ? (
              <>
                <Pause className="h-5 w-5 fill-current" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                <span>Play</span>
              </>
            )}
          </SingButton>

          <SingButton
            variant="surface"
            disabled={!canSkipCurrent}
            onClick={onSkip}
            className="flex-col gap-1.5 rounded-2xl py-4 text-xs"
          >
            <SkipForward className="h-5 w-5 text-[#ffca28]" aria-hidden="true" />
            <span>Skip</span>
          </SingButton>
        </div>
      </div>

      {/* 2. Volume */}
      <div className="jukebox-card rounded-3xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-[family-name:var(--font-display)] text-sm font-bold text-[#fffaf4]">
            Volume
          </span>
          <span className="pin-capsule rounded-full px-3 py-0.5 font-mono text-xs font-extrabold text-[#ffca28] tabular-nums">
            {state?.isMuted ? 'Muted' : `${state?.volume ?? 85}%`}
          </span>
        </div>

        <div className="flex items-center gap-3.5">
          <SingButton
            variant={state?.isMuted ? 'pink' : 'surface'}
            onClick={onToggleMute}
            className="h-11 w-11 shrink-0 rounded-2xl p-0"
            aria-label={state?.isMuted ? 'Unmute' : 'Mute'}
          >
            {state?.isMuted ? (
              <VolumeX className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            )}
          </SingButton>

          <input
            type="range"
            min={0}
            max={100}
            value={state?.volume ?? 85}
            onChange={(e) => onVolumeChange(Number.parseInt(e.target.value, 10))}
            aria-label="Volume"
            className="sing-fader flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00e5ff]"
          />
        </div>
      </div>

      {/* 3. Key / Pitch */}
      <div className="jukebox-card rounded-3xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-[family-name:var(--font-display)] text-sm font-bold text-[#fffaf4]">
            <span aria-hidden="true">🎵</span>
            <span>Key</span>
          </span>
          {state?.pitchProcessing ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#ffca28]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Changing…
            </span>
          ) : (
            <span className="mint-capsule rounded-full px-3 py-0.5 font-mono text-xs font-extrabold text-[#2ef2a3] tabular-nums">
              {formatPitch(activePitch)}
            </span>
          )}
        </div>

        {state && !state.pitchShiftSupported ? (
          <div className="rounded-2xl border border-[#ffca28]/35 bg-[#ffca28]/10 px-4 py-2.5 text-center text-xs font-bold text-[#ffca28]">
            Key change isn&apos;t available on this PC
          </div>
        ) : (
          <div className="space-y-3">
            {/* Interactive 13-Step Musical Key Bar */}
            <div className="grid grid-cols-13 gap-1 rounded-2xl bg-[#11081f]/80 p-2.5 ring-1 ring-[#fffaf4]/10">
              {SEMITONE_SCALE.map((step) => {
                const isSelected = step === activePitch;
                const isCenter = step === 0;
                const isBetween =
                  (activePitch > 0 && step > 0 && step <= activePitch) ||
                  (activePitch < 0 && step < 0 && step >= activePitch);

                return (
                  <motion.button
                    key={step}
                    type="button"
                    disabled={pitchDisabled}
                    whileHover={pitchDisabled ? undefined : { scaleY: 1.25 }}
                    whileTap={pitchDisabled ? undefined : { scale: 0.9 }}
                    transition={SING_SPRING}
                    onClick={() => onPitchChange(step)}
                    aria-label={`Key ${step > 0 ? `+${step}` : step}`}
                    className="flex cursor-pointer flex-col items-center gap-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00e5ff] disabled:cursor-default disabled:opacity-50"
                  >
                    <div
                      className={`h-4 w-full rounded-full transition-colors ${
                        isSelected
                          ? 'bg-[#2ef2a3] shadow-[0_0_12px_rgba(46,242,163,0.95)]'
                          : isBetween
                            ? 'bg-[#2ef2a3]/55'
                            : isCenter
                              ? 'bg-[#ffca28]/60'
                              : 'bg-[#fffaf4]/12'
                      }`}
                    />
                    <span className="font-mono text-[9px] font-bold text-[#baa8d6] tabular-nums">
                      {step === 0 ? '0' : step === -6 ? '-6' : step === 6 ? '+6' : '·'}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5">
              <SingButton
                variant="surface"
                disabled={pitchDisabled || activePitch <= -6}
                onClick={() => onPitchChange(Math.max(-6, activePitch - 1))}
                className="h-12 w-14 rounded-2xl p-0"
                aria-label="Key down"
              >
                <Minus className="h-5 w-5" aria-hidden="true" />
              </SingButton>

              <SingButton
                variant="surface"
                disabled={pitchDisabled || activePitch === 0}
                onClick={() => onPitchChange(0)}
                className="h-12 flex-1 rounded-2xl text-xs"
              >
                Original
              </SingButton>

              <SingButton
                variant="surface"
                disabled={pitchDisabled || activePitch >= 6}
                onClick={() => onPitchChange(Math.min(6, activePitch + 1))}
                className="h-12 w-14 rounded-2xl p-0"
                aria-label="Key up"
              >
                <Plus className="h-5 w-5" aria-hidden="true" />
              </SingButton>
            </div>
          </div>
        )}
      </div>

      {/* 4. Stage Cheers (Clean 3x2 Grid) */}
      <div className="jukebox-card rounded-3xl p-4">
        <div className="mb-3 flex items-center gap-1.5 font-[family-name:var(--font-display)] text-sm font-bold text-[#fffaf4]">
          <span aria-hidden="true">🎉</span>
          <span>Cheers</span>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {REACTION_PADS.map((pad) => (
            <motion.button
              key={pad.type}
              type="button"
              whileHover={{ scale: 1.06, y: -3 }}
              whileTap={{ scale: 0.88, rotate: -6 }}
              transition={SING_SPRING}
              onClick={() => onSendReaction(pad.type)}
              className="sing-btn sing-btn-surface flex cursor-pointer flex-col items-center gap-1 rounded-2xl py-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00e5ff]"
            >
              <span aria-hidden="true" className="text-3xl leading-none">
                {pad.emoji}
              </span>
              <span className="font-[family-name:var(--font-display)] text-xs font-semibold text-[#f3e6ff]">
                {pad.label}
              </span>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  );
};

export default DeckControlsTab;
