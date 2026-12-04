import * as jose from 'jose';
import * as bcrypt from 'bcryptjs';
import { timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters.');
  }
  return new TextEncoder().encode(secret);
}

// ─── Admin Auth ───────────────────────────────────────────────

export function verifyAdminAccessKey(suppliedKey?: string): boolean {
  const configuredKey = process.env.ADMIN_ACCESS_KEY?.trim();
  if (!configuredKey) return true;
  if (!suppliedKey || typeof suppliedKey !== 'string') return false;

  const supplied = Buffer.from(suppliedKey.trim());
  const expected = Buffer.from(configuredKey);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export async function verifyAdminCredentials(username: string, password: string): Promise<boolean> {
  const adminUser = process.env.ADMIN_USERNAME;
  const adminPass = process.env.ADMIN_PASSWORD;
  if (!adminUser || !adminPass || adminPass.length < 16) {
    throw new Error('ADMIN_USERNAME and an ADMIN_PASSWORD of at least 16 characters are required.');
  }

  const supplied = Buffer.from(password);
  const expected = Buffer.from(adminPass);
  const passwordMatches =
    supplied.length === expected.length && timingSafeEqual(supplied, expected);
  return username === adminUser && passwordMatches;
}

export async function createAdminToken(): Promise<string> {
  return new jose.SignJWT({ role: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(getJwtSecret());
}

export async function verifyAdminToken(token: string): Promise<boolean> {
  const secret = getJwtSecret();
  try {
    const { payload } = await jose.jwtVerify(token, secret);
    return payload.role === 'admin';
  } catch {
    return false;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get('admin_token')?.value;
  if (!token) return false;
  return verifyAdminToken(token);
}

// ─── Shopkeeper Auth ──────────────────────────────────────────

export async function verifyShopkeeperCredentials(
  inputUsername: string,
  inputPassword: string,
  storedUsername: string,
  storedPasswordHash: string
): Promise<boolean> {
  if (inputUsername.trim().toLowerCase() !== storedUsername.toLowerCase()) return false;
  return bcrypt.compare(inputPassword, storedPasswordHash);
}

export async function createShopkeeperToken(cardCode: string): Promise<string> {
  return new jose.SignJWT({ role: 'shopkeeper', cardCode })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('2h')
    .sign(getJwtSecret());
}

export async function verifyShopkeeperToken(token: string): Promise<{ cardCode: string } | null> {
  const secret = getJwtSecret();
  try {
    const { payload } = await jose.jwtVerify(token, secret);
    if (payload.role === 'shopkeeper' && typeof payload.cardCode === 'string') {
      return { cardCode: payload.cardCode };
    }
    return null;
  } catch {
    return null;
  }
}

// ─── Password Hashing ────────────────────────────────────────

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}
