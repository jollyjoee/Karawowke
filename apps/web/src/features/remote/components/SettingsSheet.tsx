'use client';

import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { PlayerState } from '@ktv/shared';
import { SING_SPRING } from '@/components/MotionPrimitives';

interface SettingsSheetProps {
  isOpen: boolean;
  state: PlayerState | null;
  onClose: () => void;
  onUpdateSettings: (patch: { showCornerQr?: boolean }) => void;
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
    className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-[#fffaf4]/12 bg-[#160b29]/90 px-4 py-3.5 text-left transition-colors hover:border-[#ffca28]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00e5ff]"
  >
    <span className="font-[family-name:var(--font-display)] text-sm font-semibold text-[#fffaf4]">
      {label}
    </span>
    <span
      aria-hidden="true"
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

export const SettingsSheet: React.FC<SettingsSheetProps> = ({
  isOpen,
  state,
  onClose,
  onUpdateSettings,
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
          key="settings-sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end justify-center overscroll-contain bg-[#090314]/80 p-4 backdrop-blur-md sm:items-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Settings"
            tabIndex={-1}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
            }}
            initial={{ opacity: 0, y: 40, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.95 }}
            transition={SING_SPRING}
            className="jukebox-card w-full max-w-sm overflow-hidden overscroll-contain rounded-[2rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00e5ff]"
          >
            <div className="flex items-center justify-between border-b border-[#fffaf4]/10 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span aria-hidden="true" className="text-lg leading-none">
                  ⚙️
                </span>
                <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#fffaf4]">
                  Settings
                </h2>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.12, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                transition={SING_SPRING}
                onClick={onClose}
                aria-label="Close"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#fffaf4]/10 text-[#f3e6ff] transition-colors hover:bg-[#ff3d81] hover:text-[#fffaf4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00e5ff]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </motion.button>
            </div>

            <div className="space-y-3 p-6">
              <SpringToggle
                label="Show QR code on the TV"
                checked={state?.showCornerQr ?? true}
                onChange={(val) => onUpdateSettings({ showCornerQr: val })}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SettingsSheet;
