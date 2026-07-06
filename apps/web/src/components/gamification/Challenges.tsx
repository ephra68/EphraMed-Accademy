'use client';

import { Colors } from '@/constants/Colors';

interface Challenge {
  id: string;
  title: string;
  description: string;
  type: string;
  difficulty: string;
  xpReward: number;
  progress?: number;
  target?: number;
  completed?: boolean;
}

interface ChallengesProps {
  challenges: Challenge[];
}

export function Challenges({ challenges }: ChallengesProps) {
  if (challenges.length === 0) {
    return (
      <div className="text-center py-8" style={{ color: Colors.light.textSecondary }}>
        <div className="text-4xl mb-2">⚡</div>
        <p>Aucun défi disponible</p>
        <p className="text-sm">Revenez plus tard pour découvrir de nouveaux défis !</p>
      </div>
    );
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return '#22c55e';
      case 'medium': return '#f59e0b';
      case 'hard': return '#ef4444';
      default: return Colors.light.textSecondary;
    }
  };

  const getDifficultyLabel = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'Facile';
      case 'medium': return 'Moyen';
      case 'hard': return 'Difficile';
      default: return difficulty;
    }
  };

  return (
    <div className="space-y-4">
      {challenges.map((challenge) => {
        const progress = challenge.progress || 0;
        const target = challenge.target || 1;
        const progressPercentage = Math.min((progress / target) * 100, 100);
        const isCompleted = challenge.completed || false;

        return (
          <div
            key={challenge.id}
            className="p-4 rounded-lg border-2 transition-all"
            style={{
              backgroundColor: Colors.light.surface,
              borderColor: isCompleted ? Colors.light.success : Colors.light.border,
              opacity: isCompleted ? 0.8 : 1
            }}
          >
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold" style={{ color: Colors.light.text }}>
                    {challenge.title}
                  </h3>
                  {isCompleted && (
                    <span className="text-xs px-2 py-1 rounded-full" style={{ backgroundColor: Colors.light.success, color: 'white' }}>
                      ✓ Complété
                    </span>
                  )}
                </div>
                <p className="text-sm mb-2" style={{ color: Colors.light.textSecondary }}>
                  {challenge.description}
                </p>
                <div className="flex items-center gap-2">
                  <span
                    className="text-xs px-2 py-1 rounded-full"
                    style={{
                      backgroundColor: getDifficultyColor(challenge.difficulty),
                      color: 'white'
                    }}
                  >
                    {getDifficultyLabel(challenge.difficulty)}
                  </span>
                  <span className="text-xs" style={{ color: Colors.light.primary }}>
                    +{challenge.xpReward} XP
                  </span>
                </div>
              </div>
            </div>

            {!isCompleted && target > 0 && (
              <div className="mt-3">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs" style={{ color: Colors.light.textSecondary }}>
                    Progression
                  </span>
                  <span className="text-xs font-semibold" style={{ color: Colors.light.primary }}>
                    {progress} / {target}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: Colors.light.border }}>
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${progressPercentage}%`,
                      backgroundColor: Colors.light.primary
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}