import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import jwt from "jsonwebtoken";
import { prisma } from "@ephramed/database";

type UserRole = "student" | "admin";

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

const scryptAsync = promisify(scrypt);
const passwordKeyLength = 64;
const accessTokenTtl = "15m";
const refreshTokenDays = 30;

function readSecret(name: "JWT_ACCESS_SECRET" | "JWT_REFRESH_SECRET"): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required`);
  }

  return value;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scryptAsync(password, salt, passwordKeyLength)) as Buffer;

  return `${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  const [salt, storedKey] = passwordHash.split(":");

  if (!salt || !storedKey) {
    return false;
  }

  const storedBuffer = Buffer.from(storedKey, "hex");
  const derivedKey = (await scryptAsync(password, salt, storedBuffer.length)) as Buffer;

  return storedBuffer.length === derivedKey.length && timingSafeEqual(storedBuffer, derivedKey);
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, readSecret("JWT_ACCESS_SECRET"), {
    expiresIn: accessTokenTtl
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, readSecret("JWT_ACCESS_SECRET"));

  if (typeof decoded === "string") {
    throw new Error("Invalid access token payload");
  }

  return {
    sub: decoded.sub,
    email: decoded.email,
    role: decoded.role
  } as AccessTokenPayload;
}

export function createRefreshToken(): { token: string; tokenHash: string; expiresAt: Date } {
  // Generate a cryptographically secure random token
  const token = randomBytes(64).toString("base64url");
  const tokenHash = hashRefreshToken(token);
  const expiresAt = new Date(Date.now() + refreshTokenDays * 24 * 60 * 60 * 1000);

  return { token, tokenHash, expiresAt };
}

// Token rotation: invalidate old refresh tokens when creating new ones
export async function invalidateUserRefreshTokens(userId: string): Promise<void> {
  try {
    await prisma.refreshToken.updateMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() }
      },
      data: { revokedAt: new Date() }
    });
  } catch (error) {
    console.error("Failed to invalidate refresh tokens:", error);
  }
}

export function hashRefreshToken(token: string): string {
  return createHash("sha256")
    .update(`${readSecret("JWT_REFRESH_SECRET")}:${token}`)
    .digest("hex");
}
