'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, MonitorPlay, Music2, Smartphone } from 'lucide-react';
import {
  BrandMark,
  MotionProvider,
  MusicStageBackdrop,
  SING_SPRING,
} from '@/components/MotionPrimitives';

const MotionLink = motion.create(Link);

export const HomeStage: React.FC = () => {
  return (
    <MotionProvider>
      <main className="stage-backdrop relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 py-10">
        <MusicStageBackdrop density="full" />

        {/* Subtle spinning vinyl accent behind cards */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 z-0 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#ffca28]/12 sm:h-[46rem] sm:w-[46rem]"
        >
          <div className="animate-vinyl-spin flex h-full w-full items-center justify-center rounded-full">
            <div className="h-[72%] w-[72%] rounded-full border border-[#ff3d81]/14" />
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 flex w-full max-w-3xl flex-col items-center"
        >
          {/* Brand Logo */}
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ ...SING_SPRING, delay: 0.05 }}
          >
            <BrandMark size="lg" />
          </motion.div>

          {/* Two Big Sing-Songy Mode Cards */}
          <div className="mt-12 grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
            {/* TV Player Card */}
            <MotionLink
              href="/player"
              initial={{ opacity: 0, y: 28, rotate: -1.5 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ ...SING_SPRING, delay: 0.14 }}
              whileHover={{ y: -8, scale: 1.03, rotate: -0.6 }}
              whileTap={{ scale: 0.95, y: 2 }}
              className="sing-btn jukebox-card group relative flex min-h-[230px] flex-col items-center justify-between overflow-hidden rounded-[2rem] border-[#ff3d81]/35 p-8 text-center shadow-[0_8px_0_rgba(184,25,87,0.5),0_24px_50px_rgba(255,61,129,0.22)] hover:border-[#ff3d81]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00e5ff]"
            >
              <div className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full bg-[#ff3d81]/22 blur-2xl transition-transform duration-300 group-hover:scale-125 group-hover:bg-[#ffca28]/25" />

              <motion.div
                aria-hidden="true"
                className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-[#ff3d81] to-[#ffca28] text-[#11081f] shadow-[0_10px_28px_rgba(255,61,129,0.45)] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
              >
                <MonitorPlay className="h-10 w-10 stroke-[2.3]" aria-hidden="true" />
                <Music2 className="absolute -top-2 -right-2 h-5 w-5 text-[#fffaf4] opacity-0 transition-[opacity,transform] duration-300 group-hover:-translate-y-1 group-hover:opacity-100" aria-hidden="true" />
              </motion.div>

              <div className="mt-7 flex items-center gap-2.5">
                <span className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[#fffaf4]">
                  TV Player
                </span>
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ff3d81]/20 text-[#ffca28] transition-transform duration-300 group-hover:translate-x-1.5 group-hover:bg-[#ff3d81] group-hover:text-[#fffaf4]"
                >
                  <ArrowRight className="h-5 w-5 stroke-[2.6]" aria-hidden="true" />
                </span>
              </div>
            </MotionLink>

            {/* Pocket Remote Card */}
            <MotionLink
              href="/remote"
              initial={{ opacity: 0, y: 28, rotate: 1.5 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ ...SING_SPRING, delay: 0.22 }}
              whileHover={{ y: -8, scale: 1.03, rotate: 0.6 }}
              whileTap={{ scale: 0.95, y: 2 }}
              className="sing-btn jukebox-card group relative flex min-h-[230px] flex-col items-center justify-between overflow-hidden rounded-[2rem] border-[#00e5ff]/35 p-8 text-center shadow-[0_8px_0_rgba(11,138,108,0.5),0_24px_50px_rgba(0,229,255,0.18)] hover:border-[#2ef2a3]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00e5ff]"
            >
              <div className="pointer-events-none absolute -top-12 -left-12 h-36 w-36 rounded-full bg-[#00e5ff]/20 blur-2xl transition-transform duration-300 group-hover:scale-125 group-hover:bg-[#2ef2a3]/25" />

              <motion.div
                aria-hidden="true"
                className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-[#2ef2a3] to-[#00e5ff] text-[#11081f] shadow-[0_10px_28px_rgba(0,229,255,0.4)] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6"
              >
                <Smartphone className="h-10 w-10 stroke-[2.3]" aria-hidden="true" />
                <Music2 className="absolute -top-2 -left-2 h-5 w-5 text-[#fffaf4] opacity-0 transition-[opacity,transform] duration-300 group-hover:-translate-y-1 group-hover:opacity-100" aria-hidden="true" />
              </motion.div>

              <div className="mt-7 flex items-center gap-2.5">
                <span className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[#fffaf4]">
                  Remote
                </span>
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2ef2a3]/20 text-[#2ef2a3] transition-transform duration-300 group-hover:translate-x-1.5 group-hover:bg-[#2ef2a3] group-hover:text-[#11081f]"
                >
                  <ArrowRight className="h-5 w-5 stroke-[2.6]" aria-hidden="true" />
                </span>
              </div>
            </MotionLink>
          </div>
        </motion.div>
      </main>
    </MotionProvider>
  );
};

export default HomeStage;
