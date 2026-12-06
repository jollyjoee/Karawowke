import React from 'react';

interface VfdReadoutProps {
  label: string;
  value: string;
  tone?: 'amber' | 'mint';
  className?: string;
}

export const VfdReadout: React.FC<VfdReadoutProps> = ({
  label,
  value,
  tone = 'amber',
  className = '',
}) => {
  const isGold = tone === 'amber';
  return (
    <div
      className={`inline-flex items-center gap-2.5 rounded-2xl px-4 py-2 ${
        isGold ? 'pin-capsule' : 'mint-capsule'
      } ${className}`}
    >
      <span className="font-[family-name:var(--font-display)] text-xs font-semibold text-[#baa8d6] uppercase">
        {label}
      </span>
      <span
        className={`font-mono text-xl font-extrabold tracking-[0.16em] tabular-nums ${
          isGold ? 'text-[#ffca28]' : 'text-[#2ef2a3]'
        }`}
      >
        {value}
      </span>
    </div>
  );
};

interface StatusLampProps {
  active: boolean;
  activeLabel: string;
  inactiveLabel: string;
  tone?: 'live' | 'mint' | 'amber';
}

export const StatusLamp: React.FC<StatusLampProps> = ({
  active,
  activeLabel,
  inactiveLabel,
  tone = 'mint',
}) => {
  const dotClass = active
    ? tone === 'live'
      ? 'bg-[#ff3d81] animate-live-beat'
      : tone === 'amber'
        ? 'bg-[#ffca28] shadow-[0_0_10px_rgba(255,202,40,0.85)]'
        : 'bg-[#2ef2a3] shadow-[0_0_10px_rgba(46,242,163,0.85)]'
    : 'bg-[#ffca28] animate-pulse';

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-[#fffaf4]/15 bg-[#1d0f36]/90 px-3.5 py-1.5 font-[family-name:var(--font-display)] text-xs font-semibold text-[#f3e6ff]">
      <span className={`h-2.5 w-2.5 rounded-full ${dotClass}`} />
      <span>{active ? activeLabel : inactiveLabel}</span>
    </span>
  );
};
