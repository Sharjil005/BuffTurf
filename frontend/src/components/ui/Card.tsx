import { type ReactNode } from 'react';

export default function Card({
  children,
  className = '',
  hoverEffect = true,
}: {
  children: ReactNode;
  className?: string;
  hoverEffect?: boolean;
}) {
  return (
    <div
      className={`relative rounded-2xl border border-emerald-500/10 bg-[#101A15]/90 text-slate-100 shadow-xl transition-all duration-200 ${
        hoverEffect ? 'glass-panel-hover' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}