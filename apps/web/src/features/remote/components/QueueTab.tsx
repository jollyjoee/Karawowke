'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, ArrowUpToLine, ListMusic, Trash2 } from 'lucide-react';
import type { QueueItem } from '@ktv/shared';
import { SING_SPRING, SingButton } from '@/components/MotionPrimitives';

interface QueueTabProps {
  currentItem: QueueItem | null;
  queue: QueueItem[];
  clientId: string;
  isHost: boolean;
  onRemove: (itemId: string) => void;
  onPlayNext: (itemId: string) => void;
  onReorder: (itemId: string, targetIndex: number) => void;
  onClear: () => void;
}

export const QueueTab: React.FC<QueueTabProps> = ({
  currentItem,
  queue,
  clientId,
  isHost,
  onRemove,
  onPlayNext,
  onReorder,
  onClear,
}) => {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#fffaf4]">
            Queue
          </h2>
          <span className="pin-capsule rounded-full px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#ffca28] tabular-nums">
            {queue.length}
          </span>
        </div>

        {isHost && queue.length > 0 && (
          <SingButton
            variant="danger"
            onClick={onClear}
            className="rounded-xl px-3 py-1.5 text-xs"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear</span>
          </SingButton>
        )}
      </div>

      {!currentItem && queue.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={SING_SPRING}
          className="jukebox-card flex flex-col items-center justify-center rounded-3xl border-dashed border-[#fffaf4]/16 px-6 py-14 text-center"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#00e5ff]/18 text-[#00e5ff]">
            <ListMusic className="h-7 w-7" />
          </div>
          <p className="mt-3.5 font-[family-name:var(--font-display)] text-lg font-bold text-[#fffaf4]">
            Queue is empty
          </p>
        </motion.div>
      ) : (
        <div className="space-y-2.5">
          <AnimatePresence initial={false}>
            {queue.map((item, index) => {
              const canRemove = isHost || item.requestedByClientId === clientId;
              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 14, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -30, scale: 0.94 }}
                  transition={SING_SPRING}
                  className="jukebox-card rounded-2xl p-3.5"
                >
                  <div className="flex items-start gap-3">
                    <span className="pin-capsule mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-extrabold text-[#ffca28] tabular-nums">
                      {index + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 font-[family-name:var(--font-display)] text-sm leading-snug font-semibold text-[#fffaf4]">
                        {item.title}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#baa8d6]">{item.requestedBy}</span>
                        <span
                          className={`font-mono text-[11px] font-extrabold tabular-nums ${
                            item.downloadStatus === 'ready'
                              ? 'text-[#2ef2a3]'
                              : item.downloadStatus === 'error'
                                ? 'text-[#ff80ab]'
                                : 'text-[#ffca28]'
                          }`}
                        >
                          {item.downloadStatus === 'ready'
                            ? 'Ready'
                            : item.downloadStatus === 'downloading'
                              ? `${item.downloadProgress}%`
                              : item.downloadStatus === 'error'
                                ? 'Error'
                                : 'Queued'}
                        </span>
                      </div>

                      {item.downloadStatus === 'downloading' && (
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#11081f]/80">
                          <motion.div
                            className="h-full rounded-full bg-gradient-to-r from-[#ff3d81] via-[#ffca28] to-[#2ef2a3]"
                            initial={{ width: '5%' }}
                            animate={{ width: `${Math.max(6, item.downloadProgress)}%` }}
                            transition={{ duration: 0.3 }}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {(isHost || canRemove) && (
                    <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-[#fffaf4]/10 pt-2.5">
                      {isHost && index > 0 && (
                        <>
                          <SingButton
                            variant="gold"
                            onClick={() => onPlayNext(item.id)}
                            className="rounded-xl px-2.5 py-1.5 text-[11px]"
                          >
                            <ArrowUpToLine className="h-3.5 w-3.5" />
                            <span>Next</span>
                          </SingButton>
                          <SingButton
                            variant="surface"
                            onClick={() => onReorder(item.id, index - 1)}
                            className="h-8 w-8 rounded-xl p-0"
                            aria-label="Move up"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </SingButton>
                        </>
                      )}
                      {isHost && index < queue.length - 1 && (
                        <SingButton
                          variant="surface"
                          onClick={() => onReorder(item.id, index + 1)}
                          className="h-8 w-8 rounded-xl p-0"
                          aria-label="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </SingButton>
                      )}
                      {canRemove && (
                        <SingButton
                          variant="danger"
                          onClick={() => onRemove(item.id)}
                          className="rounded-xl px-2.5 py-1.5 text-[11px]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </SingButton>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
};

export default QueueTab;
