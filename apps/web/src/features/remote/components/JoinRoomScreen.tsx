'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import {
  BrandMark,
  MusicStageBackdrop,
  SING_SPRING,
  SingButton,
} from '@/components/MotionPrimitives';

interface JoinRoomScreenProps {
  nickname: string;
  pin: string;
  authError: string | null;
  onNicknameChange: (value: string) => void;
  onPinChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const JoinRoomScreen: React.FC<JoinRoomScreenProps> = ({
  nickname,
  pin,
  authError,
  onNicknameChange,
  onPinChange,
  onSubmit,
}) => {
  return (
    <motion.main
      key="join-room"
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, y: -16, scale: 0.97 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="stage-backdrop relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-5 py-10"
    >
      <MusicStageBackdrop density="full" />

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={SING_SPRING}
        className="jukebox-card relative z-10 w-full max-w-sm rounded-[2rem] p-7"
      >
        <div className="flex justify-center">
          <BrandMark size="md" />
        </div>

        <form onSubmit={onSubmit} className="mt-7 space-y-4">
          <div>
            <label
              htmlFor="ktv-nickname"
              className="mb-1.5 block font-[family-name:var(--font-display)] text-xs font-semibold text-[#baa8d6] uppercase"
            >
              Name
            </label>
            <input
              id="ktv-nickname"
              type="text"
              required
              maxLength={32}
              autoComplete="nickname"
              placeholder="Your name"
              value={nickname}
              onChange={(e) => onNicknameChange(e.target.value)}
              className="w-full rounded-2xl border border-[#fffaf4]/15 bg-[#120822]/90 px-4 py-3.5 text-base font-semibold text-[#fffaf4] placeholder-[#7f6c9e] transition focus:border-[#ff3d81] focus:ring-2 focus:ring-[#ff3d81]/30 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="ktv-room-pin"
              className="mb-1.5 block font-[family-name:var(--font-display)] text-xs font-semibold text-[#baa8d6] uppercase"
            >
              PIN
            </label>
            <input
              id="ktv-room-pin"
              type="text"
              inputMode="numeric"
              required
              maxLength={12}
              placeholder="1234"
              value={pin}
              onChange={(e) => onPinChange(e.target.value)}
              className="pin-capsule w-full rounded-2xl px-4 py-3.5 text-center font-mono text-2xl font-extrabold tracking-[0.28em] text-[#ffca28] placeholder-[#7f6c9e]/60 transition focus:border-[#ffca28] focus:ring-2 focus:ring-[#ffca28]/35 focus:outline-none"
            />
          </div>

          <AnimatePresence>
            {authError && (
              <motion.div
                key="auth-error"
                role="alert"
                initial={{ opacity: 0, y: -6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={SING_SPRING}
                className="rounded-2xl border border-[#ff3d81]/50 bg-[#ff3d81]/18 px-4 py-2.5 text-center font-mono text-xs font-bold text-[#ff80ab]"
              >
                {authError}
              </motion.div>
            )}
          </AnimatePresence>

          <SingButton
            type="submit"
            variant="pink"
            className="mt-2 w-full py-4 text-lg tracking-wide"
          >
            <span>Join</span>
            <ArrowRight className="h-5 w-5 stroke-[2.6]" />
          </SingButton>
        </form>
      </motion.div>
    </motion.main>
  );
};

export default JoinRoomScreen;
