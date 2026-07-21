import { useEffect, useState } from 'react';

interface CuteLoaderProps {
  label?: string;
  subLabel?: string;
  fullScreen?: boolean;
  delayMs?: number;
}

export default function CuteLoader({
  label = 'Preparing your view',
  subLabel = 'Just a moment while things settle in.',
  fullScreen = true,
  delayMs = 120,
}: CuteLoaderProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsVisible(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs]);

  if (!isVisible) return null;

  return (
    <div
      className={
        fullScreen
          ? 'fixed inset-0 z-60 flex items-center justify-center bg-(--color-backdrop)/70 px-4 backdrop-blur-md'
          : 'flex items-center justify-center py-8'
      }
    >
      <div className="relative flex flex-col items-center gap-4 rounded-[28px] border border-white/20 bg-(--color-surface)/95 px-7 py-6 text-center shadow-[0_24px_80px_rgba(15,23,42,0.16)]">
        <div className="relative flex h-16 w-16 items-center justify-center">
          <div className="cute-loader-ring" />
          <div className="cute-loader-orbit" />
          <div className="cute-loader-core" />
        </div>

        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.36em] text-(--color-primary)">
            {label}
          </p>
          <p className="mt-1 text-sm text-(--color-muted)">{subLabel}</p>
        </div>
      </div>
    </div>
  );
}
