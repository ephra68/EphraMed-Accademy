'use client';

import { Colors } from '@/constants/Colors';

interface XpProgressBarProps {
  currentXp: number;
  xpToNext: number;
  level: number;
  showLabel?: boolean;
}

export function XpProgressBar({ currentXp, xpToNext, level, showLabel = true }: XpProgressBarProps) {
  const totalXp = currentXp + xpToNext;
  const progressPercentage = (currentXp / totalXp) * 100;

  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-semibold" style={{ color: Colors.light.primary }}>
            Niveau {level}
          </span>
          <span className="text-xs" style={{ color: Colors.light.textSecondary }}>
            {currentXp} / {totalXp} XP
          </span>
        </div>
      )}
      <div className="w-full h-4 rounded-full overflow-hidden" style={{ backgroundColor: Colors.light.border }}>
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{
            width: `${progressPercentage}%`,
            backgroundColor: Colors.light.primary,
          }}
        />
      </div>
      <div className="text-xs mt-1 text-right" style={{ color: Colors.light.textSecondary }}>
        {xpToNext} XP pour le niveau {level + 1}
      </div>
    </div>
  );
}