'use client';

import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Crown, Settings2, X } from 'lucide-react';
import type { PlayerState } from '@ktv/shared';
import { SING_SPRING, SingButton } from '@/components/MotionPrimitives';

interface HostDrawerModalProps {
  isOpen: boolean;
  isHost: boolean;
  state: PlayerState | null;
  hostPinInput: string;
  newRoomPinInput: string;
  onClose: () => void;
  onHostPinInputChange: (val: string) => void;
  onNewRoomPinInputChange: (val: string) => void;
  onHostUnlock: (e: React.FormEvent) => void;
  onUpdateSettings: (patch: {
    showCornerQr?: boolean;
    guestCanSkip?: boolean;
    roomPin?: string;
  }) => void;
  onExitHostMode: () => void;
}

const SpringToggle: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-[#fffaf4]/12 bg-[#160b29]/90 px-4 py-3.5 text-left transition hover:border-[#ffca28]/40"
  >
    <span className="font-[family-name:var(--font-display)] text-sm font-semibold text-[#fffaf4]">
      {label}
    </span>
    <span
      className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${
        checked ? 'bg-[#2ef2a3]' : 'bg-[#331d5c]'
      }`}
    >
      <motion.span
        layout
        transition={SING_SPRING}
        className={`h-5 w-5 rounded-full bg-[#11081f] shadow ${checked ? 'ml-auto' : 'mr-auto'}`}
      />
    </span>
  </button>
);

export const HostDrawerModal: React.FC<HostDrawerModalProps> = ({
  isOpen,
  isHost,
  state,
  hostPinInput,
  newRoomPinInput,
  onClose,
  onHostPinInputChange,
  onNewRoomPinInputChange,
  onHostUnlock,
  onUpdateSettings,
  onExitHostMode,
}) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      dialogRef.current?.focus();
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="host-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#090314]/80 p-4 backdrop-blur-md sm:items-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={isHost ? 'Host Settings' : 'Host PIN'}
            tabIndex={-1}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
            }}
            initial={{ opacity: 0, y: 40, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.95 }}
            transition={SING_SPRING}
            className="jukebox-card w-full max-w-sm overflow-hidden rounded-[2rem] outline-none"
          >
            <div className="flex items-center justify-between border-b border-[#fffaf4]/10 px-6 py-4">
              <div className="flex items-center gap-2.5">
                {isHost ? (
                  <Settings2 className="h-5 w-5 text-[#ffca28]" />
                ) : (
                  <Crown className="h-5 w-5 text-[#ffca28]" />
                )}
                <h3 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#fffaf4]">
                  {isHost ? 'Host' : 'Host PIN'}
                </h3>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.12, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                transition={SING_SPRING}
                onClick={onClose}
                aria-label="Close"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#fffaf4]/10 text-[#f3e6ff] hover:bg-[#ff3d81] hover:text-[#fffaf4]"
              >
                <X className="h-4 w-4" />
              </motion.button>
            </div>

            <div className="p-6">
              {!isHost ? (
                <form onSubmit={onHostUnlock} className="space-y-4">
                  <input
                    type="password"
                    inputMode="numeric"
                    placeholder="PIN"
                    value={hostPinInput}
                    onChange={(e) => onHostPinInputChange(e.target.value)}
                    className="pin-capsule w-full rounded-2xl px-4 py-3.5 text-center font-mono text-xl font-extrabold tracking-[0.28em] text-[#ffca28] placeholder-[#7f6c9e]/60 focus:border-[#ffca28] focus:outline-none"
                  />
                  <SingButton type="submit" variant="gold" className="w-full py-3.5 text-base">
                    Unlock
                  </SingButton>
                </form>
              ) : (
                <div className="space-y-3">
                  <SpringToggle
                    label="Corner QR"
                    checked={state?.showCornerQr ?? true}
                    onChange={(val) => onUpdateSettings({ showCornerQr: val })}
                  />

                  <SpringToggle
                    label="Guest Skip"
                    checked={state?.guestCanSkip ?? true}
                    onChange={(val) => onUpdateSettings({ guestCanSkip: val })}
                  />

                  <div className="rounded-2xl border border-[#fffaf4]/12 bg-[#160b29]/90 p-3.5">
                    <div className="mb-2 flex items-center justify-between font-[family-name:var(--font-display)] text-xs font-semibold text-[#baa8d6]">
                      <span>Room PIN</span>
                      <span className="font-mono text-[#ffca28]">{state?.roomPin}</span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={12}
                        placeholder="New PIN"
                        value={newRoomPinInput}
                        onChange={(e) => onNewRoomPinInputChange(e.target.value)}
                        className="flex-1 rounded-xl border border-[#fffaf4]/15 bg-[#11081f] px-3 py-2 font-mono text-sm font-bold text-[#fffaf4] placeholder-[#7f6c9e] focus:border-[#2ef2a3] focus:outline-none"
                      />
                      <SingButton
                        variant="mint"
                        onClick={() => {
                          if (newRoomPinInput.trim().length >= 4) {
                            onUpdateSettings({ roomPin: newRoomPinInput.trim() });
                            onNewRoomPinInputChange('');
                          }
                        }}
                        className="rounded-xl px-4 py-2 text-xs"
                      >
                        Save
                      </SingButton>
                    </div>
                  </div>

                  <SingButton
                    variant="surface"
                    onClick={onExitHostMode}
                    className="mt-1 w-full rounded-2xl py-3 text-sm"
                  >
                    Lock
                  </SingButton>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default HostDrawerModal;
