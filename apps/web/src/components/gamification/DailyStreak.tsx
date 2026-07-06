'use client';

import { Colors } from '@/constants/Colors';

interface DailyStreak {
  streakDays: number;
  maxStreak: number;
  lastActivity: string;
}

interface DailyStreakProps {
  streak: DailyStreak | null;
}

export function DailyStreak({ streak }: DailyStreakProps) {
  if (!streak) {
    return (
      <div className="text-center py-6" style={{ color: Colors.light.textSecondary }}>
        <div className="text-4xl mb-2">🔥</div>
        <p>Commencez votre série !</p>
        <p className="text-sm">Connectez-vous chaque jour pour maintenir votre série</p>
      </div>
    );
  }

  const days = Array.from({ length: 7 }, (_, i) => i + 1);
  const today = new Date().getDate();

  return (
    <div className="p-6 rounded-lg" style={{ backgroundColor: Colors.light.surface }}>
      <div className="text-center mb-4">
        <div className="text-5xl mb-2">🔥</div>
        <h3 className="text-2xl font-bold mb-1" style={{ color: Colors.light.primary }}>
          {streak.streakDays} jours
        </h3>
        <p className="text-sm" style={{ color: Colors.light.textSecondary }}>
          Record: {streak.maxStreak} jours
        </p>
      </div>

      <div className="flex justify-between items-center mb-4">
        {days.map((day) => {
          const isActive = day <= streak.streakDays;
          const isToday = day === (streak.streakDays % 7) + 1;
          
          return (
            <div key={day} className="flex flex-col items-center">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold transition-all"
                style={{
                  backgroundColor: isActive ? Colors.light.primary : Colors.light.border,
                  color: isActive ? 'white' : Colors.light.textSecondary,
                  transform: isToday ? 'scale(1.2)' : 'scale(1)',
                  border: isToday ? `3px solid ${Colors.light.warning}` : 'none'
                }}
              >
                {isActive ? '✓' : day}
              </div>
              <span className="text-xs mt-1" style={{ color: Colors.light.textSecondary }}>
                J{day}
              </span>
            </div>
          );
        })}
      </div>

      <div className="text-center">
        <p className="text-sm" style={{ color: Colors.light.textSecondary }}>
          {streak.streakDays >= 7 
            ? 'Incroyable ! Vous êtes sur une série de 7 jours !' 
            : `Encore ${7 - streak.streakDays} jours pour atteindre 7 jours !`}
        </p>
      </div>
    </div>
  );
}