'use client';

import { Colors } from '@/constants/Colors';

interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  rarity: string;
  xpReward: number;
  earnedAt?: string;
}

interface BadgeGridProps {
  badges: Badge[];
  showEarnedDate?: boolean;
}

const rarityColors = {
  common: '#9ca3af',
  rare: '#3b82f6',
  epic: '#a855f7',
  legendary: '#f59e0b'
};

export function BadgeGrid({ badges, showEarnedDate = true }: BadgeGridProps) {
  if (badges.length === 0) {
    return (
      <div className="text-center py-8" style={{ color: Colors.light.textSecondary }}>
        <div className="text-4xl mb-2">🏆</div>
        <p>Aucun badge pour le moment</p>
        <p className="text-sm">Continuez à apprendre pour débloquer des badges !</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {badges.map((badge) => (
        <div
          key={badge.id}
          className="p-4 rounded-lg border-2 transition-all hover:scale-105"
          style={{
            backgroundColor: Colors.light.surface,
            borderColor: rarityColors[badge.rarity as keyof typeof rarityColors] || Colors.light.border
          }}
        >
          <div className="text-center">
            <div className="text-4xl mb-2">{badge.icon}</div>
            <h3 className="font-semibold text-sm mb-1" style={{ color: Colors.light.text }}>
              {badge.name}
            </h3>
            <p className="text-xs mb-2" style={{ color: Colors.light.textSecondary }}>
              {badge.description}
            </p>
            <div className="flex items-center justify-center gap-2">
              <span
                className="text-xs px-2 py-1 rounded-full"
                style={{
                  backgroundColor: rarityColors[badge.rarity as keyof typeof rarityColors],
                  color: 'white'
                }}
              >
                {badge.rarity}
              </span>
              <span className="text-xs" style={{ color: Colors.light.primary }}>
                +{badge.xpReward} XP
              </span>
            </div>
            {showEarnedDate && badge.earnedAt && (
              <p className="text-xs mt-2" style={{ color: Colors.light.textSecondary }}>
                Obtenu le {new Date(badge.earnedAt).toLocaleDateString('fr-FR')}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}