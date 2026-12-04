import { type ClassValue, clsx } from 'clsx';

// Simple clsx implementation (no external dep needed)
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}

// Format WhatsApp number to URL
export function formatWhatsAppUrl(input: string): string {
  const trimmed = input.trim();
  if (/^https?:\/\/wa\.me\//i.test(trimmed)) {
    return trimmed.replace(/^http:/i, 'https:');
  }
  if (/^https?:\/\/(api\.)?whatsapp\.com\//i.test(trimmed)) {
    return trimmed.replace(/^http:/i, 'https:');
  }
  // Remove spaces, dashes, and non-digit chars (except leading +)
  const cleaned = trimmed.replace(/[^\d+]/g, '');
  const number = cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;
  return `https://wa.me/${number}`;
}

// Format Instagram handle to URL
export function formatInstagramUrl(input: string): string {
  const trimmed = input.trim();
  if (/^https?:\/\/(www\.)?instagram\.com\//i.test(trimmed)) {
    return trimmed.replace(/^http:/i, 'https:');
  }
  const handle = trimmed.startsWith('@') ? trimmed.slice(1) : trimmed;
  return `https://instagram.com/${handle}`;
}

// Validate Google Review URL
export function isValidGoogleReviewUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return false;

    const hostname = parsed.hostname.toLowerCase();
    const isGoogleDomain =
      /(^|\.)google\.(com|[a-z]{2}(?:\.[a-z]{2})?)$/i.test(hostname);
    const isMapsSubdomain =
      /^maps\.google\.(com|[a-z]{2}(?:\.[a-z]{2})?)$/i.test(hostname);
    const isShortLink =
      hostname === 'g.page' ||
      hostname === 'maps.app.goo.gl' ||
      hostname === 'share.google';
    const isGooGlMaps =
      hostname === 'goo.gl' && /^\/maps(\/|$)/i.test(parsed.pathname);

    return (
      (isGoogleDomain && /\/(maps|local\/writereview)(\/|$)/i.test(parsed.pathname)) ||
      (isMapsSubdomain && (parsed.pathname.length > 1 || parsed.search.length > 1)) ||
      (isShortLink && parsed.pathname.length > 1) ||
      isGooGlMaps
    );
  } catch {
    return false;
  }
}

export function isValidWhatsAppUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      !parsed.username &&
      !parsed.password &&
      (parsed.hostname === 'wa.me' ||
        parsed.hostname === 'whatsapp.com' ||
        parsed.hostname === 'api.whatsapp.com') &&
      parsed.pathname.length > 1
    );
  } catch {
    return false;
  }
}

export function isValidInstagramUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      !parsed.username &&
      !parsed.password &&
      (parsed.hostname === 'instagram.com' || parsed.hostname === 'www.instagram.com') &&
      parsed.pathname.length > 1
    );
  } catch {
    return false;
  }
}

export function isValidLogoUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

// Generate a random card code
export function generateCardCode(prefix: string = 'CARD', length: number = 8): string {
  if (!Number.isInteger(length) || length < 1 || length > 12) {
    throw new RangeError('Card code digit length must be between 1 and 12.');
  }
  const cutoff = Math.floor(256 / 10) * 10;
  let digits = '';
  while (digits.length < length) {
    const bytes = new Uint8Array(length - digits.length);
    globalThis.crypto.getRandomValues(bytes);
    for (let index = 0; index < bytes.length; index++) {
      const byte = bytes[index];
      if (byte < cutoff) digits += String(byte % 10);
      if (digits.length === length) break;
    }
  }
  return `${prefix}${digits}`;
}

// Generate a readable username from a number
export function generateUsername(index: number): string {
  return `user_${index.toString().padStart(4, '0')}`;
}

// Generate a random password
export function generatePassword(length: number = 16): string {
  if (!Number.isInteger(length) || length < 12 || length > 128) {
    throw new RangeError('Generated passwords must be between 12 and 128 characters.');
  }
  const chars = 'abcdefghijkmnpqrstuvwxyz23456789';
  let password = '';
  const cutoff = Math.floor(256 / chars.length) * chars.length;
  while (password.length < length) {
    const bytes = new Uint8Array(length - password.length);
    globalThis.crypto.getRandomValues(bytes);
    for (let index = 0; index < bytes.length; index++) {
      const byte = bytes[index];
      if (byte < cutoff) password += chars[byte % chars.length];
      if (password.length === length) break;
    }
  }
  return password;
}

// Format date for display
export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

// Get full card URL
export function getCardUrl(cardCode: string): string {
  const rawConfigured = (process.env.NEXT_PUBLIC_APP_URL || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '');
  const vercelHost = (
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL ||
    ''
  ).trim();
  const browserOrigin =
    typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';

  const configuredUrl =
    rawConfigured ||
    (vercelHost ? `https://${vercelHost.replace(/^https?:\/\//i, '')}` : '') ||
    browserOrigin;

  if (!configuredUrl && process.env.NODE_ENV === 'production') {
    throw new Error('NEXT_PUBLIC_APP_URL must be set in production.');
  }
  const baseUrl = configuredUrl || 'http://localhost:3000';
  const parsedUrl = new URL(baseUrl);
  if (process.env.NODE_ENV === 'production' && parsedUrl.protocol !== 'https:') {
    throw new Error('NEXT_PUBLIC_APP_URL must use HTTPS in production.');
  }
  return `${parsedUrl.origin}/c/${encodeURIComponent(cardCode)}`;
}
