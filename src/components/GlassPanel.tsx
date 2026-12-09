import type { ReactNode } from 'react';

interface GlassPanelProps {
  children: ReactNode;
  variant?: 'light' | 'navy';
  className?: string;
}

export function GlassPanel({
  children,
  variant = 'light',
  className = '',
}: GlassPanelProps) {
  const baseClass =
    variant === 'navy' ? 'glass-navy text-white' : 'glass-light text-[#101C2C]';

  return (
    <div className={`${baseClass} rounded-[18px] ${className}`}>{children}</div>
  );
}
