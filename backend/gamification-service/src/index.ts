import cors from "cors";
import "dotenv/config";
import express, { type Request, type Response, type NextFunction } from "express";
import helmet from "helmet";
import { z } from "zod";
import { prisma } from "@ephramed/database";
import { createHealthResponse, readPort } from "@ephramed/utilities";

const app = express();
const port = readPort(process.env.GAMIFICATION_SERVICE_PORT, 4007);

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_request, response) => {
  response.json(createHealthResponse("gamification-service"));
});

// ============================================================================
// SCHEMAS
// ============================================================================

const addXpSchema = z.object({
  userId: z.string().min(1),
  amount: z.number().int().min(1).max(1000),
  source: z.string().min(1),
  sourceId: z.string().optional()
});

const levelUpSchema = z.object({
  userId: z.string().min(1)
});

const awardBadgeSchema = z.object({
  userId: z.string().min(1),
  badgeId: z.string().min(1)
});

const updateStreakSchema = z.object({
  userId: z.string().min(1)
});

const startChallengeSchema = z.object({
  userId: z.string().min(1),
  challengeId: z.string().min(1)
});

const updateChallengeProgressSchema = z.object({
  userId: z.string().min(1),
  challengeId: z.string().min(1),
  progress: z.number().int().min(0)
});

const redeemRewardSchema = z.object({
  userId: z.string().min(1),
  rewardId: z.string().min(1)
});

const leaderboardSchema = z.object({
  period: z.enum(["daily", "weekly", "monthly", "all"]).default("all"),
  limit: z.number().int().min(1).max(100).default(10)
});

// ============================================================================
// GAMIFICATION ENGINE
// ============================================================================

class GamificationEngine {
  // XP Constants
  static readonly XP_PER_LEVEL = 100;
  static readonly XP_REWARDS = {
    COURSE_COMPLETED: 50,
    QUIZ_COMPLETED: 30,
    QUIZ_PERFECT: 100,
    DAILY_LOGIN: 10,
    STREAK_BONUS: 20,
    CHAT_MESSAGE: 5,
    FLASHCARD_REVIEWED: 3,
    EXERCISE_COMPLETED: 25
  };

  // Level calculation
  static calculateLevel(totalXp: number): { level: number; xpInCurrentLevel: number; xpToNext: number } {
    const level = Math.floor(totalXp / this.XP_PER_LEVEL) + 1;
    const xpInCurrentLevel = totalXp % this.XP_PER_LEVEL;
    const xpToNext = this.XP_PER_LEVEL - xpInCurrentLevel;
    return { level, xpInCurrentLevel, xpToNext };
  }

  // Add XP and handle level up
  static async addXp(userId: string, amount: number, source: string, sourceId?: string) {
    const userLevel = await prisma.userLevel.upsert({
      where: { userId },
      create: {
        userId,
        level: 1,
        xp: 0,
        xpToNext: this.XP_PER_LEVEL,
        totalXp: 0
      },
      update: {}
    });

    const newTotalXp = userLevel.totalXp + amount;
    const { level, xpInCurrentLevel, xpToNext } = this.calculateLevel(newTotalXp);
    const leveledUp = level > userLevel.level;

    const updatedLevel = await prisma.userLevel.update({
      where: { userId },
      data: {
        totalXp: newTotalXp,
        xp: xpInCurrentLevel,
        xpToNext,
        level
      }
    });

    // Update leaderboard
    await this.updateLeaderboard(userId, newTotalXp, level);

    // Check for level up achievements
    if (leveledUp) {
      await this.checkLevelUpAchievements(userId, level);
    }

    return { updatedLevel, leveledUp, newLevel: level };
  }

  // Update leaderboard
  static async updateLeaderboard(userId: string, xp: number, level: number) {
    await prisma.leaderboardEntry.upsert({
      where: { userId_period: { userId, period: "all" } },
      create: { userId, xp, level, period: "all" },
      update: { xp, level }
    });
  }

  // Check level up achievements
  static async checkLevelUpAchievements(userId: string, level: number) {
    const achievements = await prisma.achievement.findMany({
      where: {
        category: "level",
        isActive: true,
        criteria: { path: ["level"], equals: level }
      }
    });

    for (const achievement of achievements) {
      await prisma.userAchievement.upsert({
        where: { userId_achievementId: { userId, achievementId: achievement.id } },
        create: {
          userId,
          achievementId: achievement.id,
          target: 1,
          progress: 1,
          completed: true,
          completedAt: new Date()
        },
        update: {}
      });

      // Award XP for achievement
      await this.addXp(userId, achievement.xpReward, "achievement", achievement.id);
    }
  }

  // Update daily streak
  static async updateDailyStreak(userId: string) {
    const streak = await prisma.dailyStreak.upsert({
      where: { userId },
      create: { userId, streakDays: 1, maxStreak: 1 },
      update: {}
    });

    const now = new Date();
    const lastActivity = new Date(streak.lastActivity);
    const daysSinceLastActivity = Math.floor((now.getTime() - lastActivity.getTime()) / (1000 * 60 * 60 * 24));

    let newStreak = streak.streakDays;
    let maxStreak = streak.maxStreak;

    if (daysSinceLastActivity === 1) {
      // Consecutive day
      newStreak += 1;
      maxStreak = Math.max(maxStreak, newStreak);
    } else if (daysSinceLastActivity > 1) {
      // Streak broken
      newStreak = 1;
    }

    const updatedStreak = await prisma.dailyStreak.update({
      where: { userId },
      data: {
        streakDays: newStreak,
        maxStreak,
        lastActivity: now
      }
    });

    // Award streak bonus
    if (newStreak > 1) {
      await this.addXp(userId, this.XP_REWARDS.STREAK_BONUS * newStreak, "daily_streak");
    }

    // Check streak achievements
    await this.checkStreakAchievements(userId, newStreak);

    return updatedStreak;
  }

  // Check streak achievements
  static async checkStreakAchievements(userId: string, streakDays: number) {
    const achievements = await prisma.achievement.findMany({
      where: {
        category: "streak",
        isActive: true,
        criteria: { path: ["days"], lte: streakDays }
      }
    });

    for (const achievement of achievements) {
      const existing = await prisma.userAchievement.findUnique({
        where: { userId_achievementId: { userId, achievementId: achievement.id } }
      });

      if (!existing || !existing.completed) {
        await prisma.userAchievement.upsert({
          where: { userId_achievementId: { userId, achievementId: achievement.id } },
          create: {
            userId,
            achievementId: achievement.id,
            target: achievement.criteria.days,
            progress: streakDays,
            completed: streakDays >= achievement.criteria.days,
            completedAt: streakDays >= achievement.criteria.days ? new Date() : null
          },
          update: {
            progress: streakDays,
            completed: streakDays >= achievement.criteria.days,
            completedAt: streakDays >= achievement.criteria.days ? new Date() : null
          }
        });

        if (streakDays >= achievement.criteria.days) {
          await this.addXp(userId, achievement.xpReward, "achievement", achievement.id);
        }
      }
    }
  }

  // Check and award badges
  static async checkBadges(userId: string) {
    const userLevel = await prisma.userLevel.findUnique({ where: { userId } });
    if (!userLevel) return;

    const badges = await prisma.badge.findMany({
      where: { isActive: true }
    });

    for (const badge of badges) {
      const criteria = badge.criteria as any;
      let shouldAward = false;

      // Check criteria
      if (criteria.type === "level" && userLevel.level >= criteria.level) {
        shouldAward = true;
      } else if (criteria.type === "xp" && userLevel.totalXp >= criteria.xp) {
        shouldAward = true;
      } else if (criteria.type === "streak" && userLevel.dailyStreaks?.[0]?.streakDays >= criteria.days) {
        shouldAward = true;
      }

      if (shouldAward) {
        await prisma.userBadge.upsert({
          where: { userId_badgeId: { userId, badgeId: badge.id } },
          create: { userId, badgeId: badge.id },
          update: {}
        });

        // Award XP
        await this.addXp(userId, badge.xpReward, "badge", badge.id);
      }
    }
  }

  // Get user gamification profile
  static async getUserProfile(userId: string) {
    const userLevel = await prisma.userLevel.findUnique({
      where: { userId },
      include: {
        userBadges: { include: { badge: true } },
        dailyStreaks: true,
        leaderboardEntries: { where: { period: "all" } }
      }
    });

    if (!userLevel) {
      return {
        level: 1,
        xp: 0,
        xpToNext: 100,
        totalXp: 0,
        badges: [],
        streak: null,
        rank: null
      };
    }

    const achievements = await prisma.userAchievement.findMany({
      where: { userId, completed: true },
      include: { achievement: true }
    });

    return {
      level: userLevel.level,
      xp: userLevel.xp,
      xpToNext: userLevel.xpToNext,
      totalXp: userLevel.totalXp,
      badges: userLevel.userBadges.map(ub => ub.badge),
      achievements,
      streak: userLevel.dailyStreaks,
      rank: userLevel.leaderboardEntries[0]?.rank
    };
  }
}

// ============================================================================
// ROUTES
// ============================================================================

// Add XP
app.post("/xp/add", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = addXpSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { userId, amount, source, sourceId } = parsed.data;
    const result = await GamificationEngine.addXp(userId, amount, source, sourceId);

    return response.json({
      success: true,
      xpAdded: amount,
      newTotalXp: result.updatedLevel.totalXp,
      newLevel: result.newLevel,
      leveledUp: result.leveledUp,
      message: result.leveledUp ? `Félicitations ! Vous avez atteint le niveau ${result.newLevel} !` : undefined
    });
  } catch (error) {
    return next(error);
  }
});

// Get user profile
app.get("/profile/:userId", async (request: Request, response: Response, next: NextFunction) => {
  try {
    const userId = request.params.userId;
    const profile = await GamificationEngine.getUserProfile(userId);

    return response.json({ profile });
  } catch (error) {
    return next(error);
  }
});

// Get leaderboard
app.get("/leaderboard", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = leaderboardSchema.safeParse(request.query);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { period, limit } = parsed.data;

    const entries = await prisma.leaderboardEntry.findMany({
      where: { period },
      orderBy: { xp: "desc" },
      take: limit,
      include: {
        user: {
          select: { id: true, email: true, role: true }
        }
      }
    });

    // Update ranks
    for (let i = 0; i < entries.length; i++) {
      await prisma.leaderboardEntry.update({
        where: { id: entries[i].id },
        data: { rank: i + 1 }
      });
    }

    return response.json({
      leaderboard: entries.map(entry => ({
        rank: entry.rank,
        userId: entry.userId,
        user: entry.user,
        xp: entry.xp,
        level: entry.level
      }))
    });
  } catch (error) {
    return next(error);
  }
});

// Get available badges
app.get("/badges", async (_request: Request, response: Response, next: NextFunction) => {
  try {
    const badges = await prisma.badge.findMany({
      where: { isActive: true },
      orderBy: [{ rarity: "asc" }, { name: "asc" }]
    });

    return response.json({ badges });
  } catch (error) {
    return next(error);
  }
});

// Get user badges
app.get("/badges/:userId", async (request: Request, response: Response, next: NextFunction) => {
  try {
    const userId = request.params.userId;

    const userBadges = await prisma.userBadge.findMany({
      where: { userId },
      include: { badge: true },
      orderBy: { earnedAt: "desc" }
    });

    return response.json({ badges: userBadges });
  } catch (error) {
    return next(error);
  }
});

// Get achievements
app.get("/achievements/:userId", async (request: Request, response: Response, next: NextFunction) => {
  try {
    const userId = request.params.userId;

    const userAchievements = await prisma.userAchievement.findMany({
      where: { userId },
      include: { achievement: true },
      orderBy: { earnedAt: "desc" }
    });

    return response.json({ achievements: userAchievements });
  } catch (error) {
    return next(error);
  }
}

// Get daily streak
app.get("/streak/:userId", async (request: Request, response: Response, next: NextFunction) => {
  try {
    const userId = request.params.userId;

    const streak = await prisma.dailyStreak.findUnique({
      where: { userId }
    });

    return response.json({ streak });
  } catch (error) {
    return next(error);
  }
}

// Update daily streak
app.post("/streak/update", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = updateStreakSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { userId } = parsed.data;
    const streak = await GamificationEngine.updateDailyStreak(userId);

    return response.json({
      success: true,
      streak,
      message: streak.streakDays > 1 
        ? `Incroyable ! ${streak.streakDays} jours consécutifs !` 
        : "Première connexion ! Continuez comme ça !"
    });
  } catch (error) {
    return next(error);
  }
});

// Get available challenges
app.get("/challenges", async (_request: Request, response: Response, next: NextFunction) => {
  try {
    const now = new Date();
    const challenges = await prisma.challenge.findMany({
      where: {
        isActive: true,
        startDate: { lte: now },
        endDate: { gte: now }
      },
      orderBy: { startDate: "desc" }
    });

    return response.json({ challenges });
  } catch (error) {
    return next(error);
  }
});

// Get user challenges
app.get("/challenges/:userId", async (request: Request, response: Response, next: NextFunction) => {
  try {
    const userId = request.params.userId;

    const userChallenges = await prisma.userChallenge.findMany({
      where: { userId },
      include: { challenge: true },
      orderBy: { startedAt: "desc" }
    });

    return response.json({ challenges: userChallenges });
  } catch (error) {
    return next(error);
  }
}

// Start challenge
app.post("/challenges/start", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = startChallengeSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { userId, challengeId } = parsed.data;

    const challenge = await prisma.challenge.findUnique({
      where: { id: challengeId }
    });

    if (!challenge) {
      return response.status(404).json({ message: "Challenge not found" });
    }

    const userChallenge = await prisma.userChallenge.create({
      data: {
        userId,
        challengeId,
        target: challenge.requirements.target as number
      },
      include: { challenge: true }
    });

    return response.json({ challenge: userChallenge });
  } catch (error) {
    return next(error);
  }
});

// Update challenge progress
app.post("/challenges/update-progress", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = updateChallengeProgressSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { userId, challengeId, progress } = parsed.data;

    const userChallenge = await prisma.userChallenge.findUnique({
      where: { userId_challengeId: { userId, challengeId } }
    });

    if (!userChallenge) {
      return response.status(404).json({ message: "Challenge not started" });
    }

    const completed = progress >= userChallenge.target;
    const updated = await prisma.userChallenge.update({
      where: { id: userChallenge.id },
      data: {
        progress,
        completed,
        completedAt: completed ? new Date() : null
      },
      include: { challenge: true }
    });

    // Award XP if completed
    if (completed) {
      await GamificationEngine.addXp(userId, updated.challenge.xpReward, "challenge", challengeId);
    }

    return response.json({ challenge: updated, completed });
  } catch (error) {
    return next(error);
  }
});

// Get available rewards
app.get("/rewards", async (_request: Request, response: Response, next: NextFunction) => {
  try {
    const rewards = await prisma.reward.findMany({
      where: { isActive: true },
      orderBy: { cost: "asc" }
    });

    return response.json({ rewards });
  } catch (error) {
    return next(error);
  }
});

// Get user rewards
app.get("/rewards/:userId", async (request: Request, response: Response, next: NextFunction) => {
  try {
    const userId = request.params.userId;

    const userRewards = await prisma.userReward.findMany({
      where: { userId },
      include: { reward: true },
      orderBy: { redeemedAt: "desc" }
    });

    return response.json({ rewards: userRewards });
  } catch (error) {
    return next(error);
  }
}

// Redeem reward
app.post("/rewards/redeem", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = redeemRewardSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { userId, rewardId } = parsed.data;

    const reward = await prisma.reward.findUnique({
      where: { id: rewardId }
    });

    if (!reward) {
      return response.status(404).json({ message: "Reward not found" });
    }

    const userLevel = await prisma.userLevel.findUnique({ where: { userId } });
    if (!userLevel || userLevel.totalXp < reward.cost) {
      return response.status(400).json({ message: "Insufficient XP" });
    }

    // Deduct XP
    await prisma.userLevel.update({
      where: { userId },
      data: { totalXp: { decrement: reward.cost } }
    });

    // Create user reward
    const userReward = await prisma.userReward.create({
      data: { userId, rewardId },
      include: { reward: true }
    });

    return response.json({ reward: userReward });
  } catch (error) {
    return next(error);
  }
});

// Get gamification stats
app.get("/stats/:userId", async (request: Request, response: Response, next: NextFunction) => {
  try {
    const userId = request.params.userId;

    const profile = await GamificationEngine.getUserProfile(userId);
    const badges = await prisma.userBadge.findMany({ where: { userId } });
    const achievements = await prisma.userAchievement.findMany({
      where: { userId, completed: true }
    });
    const streak = await prisma.dailyStreak.findUnique({ where: { userId } });
    const activeChallenges = await prisma.userChallenge.count({
      where: { userId, completed: false }
    });

    return response.json({
      profile,
      stats: {
        totalBadges: badges.length,
        totalAchievements: achievements.length,
        currentStreak: streak?.streakDays || 0,
        maxStreak: streak?.maxStreak || 0,
        activeChallenges
      }
    });
  } catch (error) {
    return next(error);
  }
});

app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  console.error(error);
  response.status(500).json({ message: "Internal server error" });
});

app.listen(port, () => {
  console.log(`gamification-service listening on ${port}`);
});