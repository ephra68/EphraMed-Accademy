'use client';

import { Colors } from '@/constants/Colors';

interface Reward {
  id: string;
  name: string;
  description: string;
  type: string;
  icon: string;
  cost: number;
}

interface RewardsShopProps {
  rewards: Reward[];
  userXp: number;
  onRedeem: (rewardId: string) => void;
}

export function RewardsShop({ rewards, userXp, onRedeem }: RewardsShopProps) {
  if (rewards.length === 0) {
    return (
      <div className="text-center py-8" style={{ color: Colors.light.textSecondary }}>
        <div className="text-4xl mb-2">🎁</div>
        <p>Boutique vide</p>
        <p className="text-sm">Revenez plus tard pour découvrir des récompenses !</p>
      </div>
    );
  }

  const canAfford = (cost: number) => userXp >= cost;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between p-4 rounded-lg" style={{ backgroundColor: Colors.light.primary + '20' }}>
        <div>
          <p className="text-sm" style={{ color: Colors.light.textSecondary }}>Votre solde</p>
          <p className="text-2xl font-bold" style={{ color: Colors.light.primary }}>
            {userXp} XP
          </p>
        </div>
        <div className="text-4xl">💰</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rewards.map((reward) => {
          const affordable = canAfford(reward.cost);

          return (
            <div
              key={reward.id}
              className="p-4 rounded-lg border-2 transition-all"
              style={{
                backgroundColor: Colors.light.surface,
                borderColor: affordable ? Colors.light.primary : Colors.light.border,
                opacity: affordable ? 1 : 0.6
              }}
            >
              <div className="flex items-start gap-3">
                <div className="text-3xl">{reward.icon}</div>
                <div className="flex-1">
                  <h3 className="font-semibold mb-1" style={{ color: Colors.light.text }}>
                    {reward.name}
                  </h3>
                  <p className="text-sm mb-2" style={{ color: Colors.light.textSecondary }}>
                    {reward.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold" style={{ color: Colors.light.primary }}>
                      {reward.cost} XP
                    </span>
                    <button
                      onClick={() => onRedeem(reward.id)}
                      disabled={!affordable}
                      className="px-4 py-2 rounded-lg text-sm font-semibold transition-all"
                      style={{
                        backgroundColor: affordable ? Colors.light.primary : Colors.light.border,
                        color: affordable ? 'white' : Colors.light.textSecondary
                      }}
                    >
                      {affordable ? 'Échanger' : 'Pas assez d\'XP'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}