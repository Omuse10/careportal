import type { ReactNode } from 'react';

interface BadgeProps {
  children: ReactNode;
  color?: 'teal' | 'amber' | 'sky' | 'rose' | 'emerald' | 'violet' | 'sand' | 'indigo';
  variant?: 'solid' | 'soft';
}

const colorMap = {
  teal: { solid: 'bg-teal-500 text-white', soft: 'bg-teal-50 text-teal-700 border-teal-200' },
  amber: { solid: 'bg-amber-500 text-white', soft: 'bg-amber-50 text-amber-700 border-amber-200' },
  sky: { solid: 'bg-sky-500 text-white', soft: 'bg-sky-50 text-sky-700 border-sky-200' },
  rose: { solid: 'bg-rose-400 text-white', soft: 'bg-rose-50 text-rose-700 border-rose-200' },
  emerald: { solid: 'bg-emerald-500 text-white', soft: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  violet: { solid: 'bg-violet-500 text-white', soft: 'bg-violet-50 text-violet-700 border-violet-200' },
  indigo: { solid: 'bg-indigo-500 text-white', soft: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  sand: { solid: 'bg-sand-500 text-white', soft: 'bg-sand-100 text-sand-700 border-sand-300' },
};

export function Badge({ children, color = 'teal', variant = 'soft' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${
        colorMap[color][variant]
      }`}
    >
      {children}
    </span>
  );
}
