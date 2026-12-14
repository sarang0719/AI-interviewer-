import React from 'react';

interface ScoreBadgeProps {
  score?: number | null;
  category?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

export const ScoreBadge: React.FC<ScoreBadgeProps> = ({ score, category, size = 'md' }) => {
  let displayCategory = category;
  if (!displayCategory && score !== null && score !== undefined) {
    if (score < 55) displayCategory = 'Needs Improvement';
    else if (score < 70) displayCategory = 'Developing';
    else if (score < 85) displayCategory = 'Proficient';
    else displayCategory = 'Strong';
  }

  const getColors = (cat?: string | null) => {
    switch (cat) {
      case 'Strong':
        return 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.15)]';
      case 'Proficient':
        return 'bg-violet-500/10 text-violet-300 border-violet-500/30 shadow-[0_0_12px_rgba(139,92,246,0.15)]';
      case 'Developing':
        return 'bg-amber-500/10 text-amber-300 border-amber-500/30 shadow-[0_0_12px_rgba(245,158,11,0.15)]';
      case 'Needs Improvement':
        return 'bg-rose-500/10 text-rose-300 border-rose-500/30 shadow-[0_0_12px_rgba(244,63,94,0.15)]';
      default:
        return 'bg-zinc-800/40 text-zinc-400 border-zinc-700/40';
    }
  };

  const sizeClasses = {
    sm: 'text-[11px] px-2.5 py-0.5',
    md: 'text-xs px-3 py-1 font-medium',
    lg: 'text-sm px-4 py-1.5 font-semibold'
  }[size];

  return (
    <span className={`inline-flex items-center gap-2 rounded-full border backdrop-blur-md ${getColors(displayCategory)} ${sizeClasses}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current shadow-[0_0_6px_currentColor] animate-pulse" />
      {score !== undefined && score !== null && (
        <span className="font-mono font-bold">{Math.round(score)}%</span>
      )}
      {displayCategory && <span>{displayCategory}</span>}
    </span>
  );
};
