'use client';

import { Colors } from '@/constants/Colors';

interface LeaderboardEntry {
  rank: number;
  userId: string;
  user: {
    email: string;
    role: string;
  };
  xp: number;
  level: number;
}

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  currentUserId?: string;
}

export function Leaderboard({ entries, currentUserId }: LeaderboardProps) {
  if (entries.length === 0) {
    return (
      <div className="text-center py-8" style={{ color: Colors.light.textSecondary }}>
        <div className="text-4xl mb-2">🏆</div>
        <p>Aucun classement disponible</p>
      </div>
    );
  }

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return '🥇';
      case 2: return '🥈';
      case 3: return '🥉';
      default: return `#${rank}`;
    }
  };

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1: return '#fbbf24';
      case 2: return '#94a3b8';
      case 3: return '#b45309';
      default: return Colors.light.textSecondary;
    }
  };

  return (
    <div className="space-y-2">
      {entries.map((entry) => {
        const isCurrentUser = entry.userId === currentUserId;
        
        return (
          <div
            key={entry.userId}
            className="flex items-center gap-4 p-4 rounded-lg transition-all"
            style={{
              backgroundColor: isCurrentUser ? Colors.light.primary + '20' : Colors.light.surface,
              border: isCurrentUser ? `2px solid ${Colors.light.primary}` : `2px solid ${Colors.light.border}`
            }}
          >
            <div className="text-2xl font-bold w-12 text-center" style={{ color: getRankColor(entry.rank) }}>
              {getRankIcon(entry.rank)}
            </div>
            
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold" style={{ color: Colors.light.text }}>
                  {entry.user.email}
                </span>
                {isCurrentUser && (
                  <span className="text-xs px-2 py-1 rounded-full" style={{ backgroundColor: Colors.light.primary, color: 'white' }}>
                    Vous
                  </span>
                )}
              </div>
              <div className="text-sm" style={{ color: Colors.light.textSecondary }}>
                Niveau {entry.level}
              </div>
            </div>

            <div className="text-right">
              <div className="text-lg font-bold" style={{ color: Colors.light.primary }}>
                {entry.xp} XP
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}