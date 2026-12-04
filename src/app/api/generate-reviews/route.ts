import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, getRateLimitKey, RATE_LIMITS } from '@/lib/rate-limit';
import { generateFallbackReviews } from '@/lib/review-templates';

interface CachedReviewsEntry {
  reviews: string[];
  source: 'ai' | 'template';
  expiresAt: number;
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const reviewCache = new Map<string, CachedReviewsEntry>();

function buildReviewPrompt(
  shopName: string,
  businessCategory: string,
  keywords: string
): string {
  return (
    `You are a helpful customer review assistant. Generate 4 distinct, natural, authentic-sounding 5-star Google reviews ` +
    `(15 to 35 words each) for a business named '${shopName}' in the category '${businessCategory}' ` +
    `with highlights '${keywords}'. Make each review sound like it was written by a real happy customer:\n` +
    `- Option 1: Focus on product/service quality and overall satisfaction.\n` +
    `- Option 2: Focus on polite staff, quick service, and welcoming atmosphere.\n` +
    `- Option 3: Short, punchy, and enthusiastic recommendation.\n` +
    `- Option 4: Focus on great value for money and why they will visit again.\n` +
    `Return the output strictly as a JSON array of 4 strings.`
  );
}

function parseReviewArray(rawText: string): string[] | null {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const tryParse = (candidate: string): string[] | null => {
    try {
      const parsed = JSON.parse(candidate);
      if (Array.isArray(parsed)) {
        const strings = parsed
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim())
          .filter((item) => item.length > 0);
        if (strings.length >= 4) {
          return strings.slice(0, 4);
        }
      }
    } catch {
      return null;
    }
    return null;
  };

  const direct = tryParse(cleaned);
  if (direct) return direct;

  const startIdx = cleaned.indexOf('[');
  const endIdx = cleaned.lastIndexOf(']');
  if (startIdx !== -1 && endIdx > startIdx) {
    return tryParse(cleaned.slice(startIdx, endIdx + 1));
  }

  return null;
}

async function generateWithGemini(prompt: string): Promise<string[] | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.85,
            responseMimeType: 'application/json',
          },
        }),
        signal: AbortSignal.timeout(12000),
      }
    );

    if (!response.ok) return null;
    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof text !== 'string') return null;
    return parseReviewArray(text);
  } catch (err) {
    console.warn('Gemini review generation failed, falling back:', err);
    return null;
  }
}

async function generateWithOpenAI(prompt: string): Promise<string[] | null> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        temperature: 0.85,
        messages: [
          {
            role: 'system',
            content: 'You output only a valid JSON array of 4 concise customer review strings.',
          },
          { role: 'user', content: prompt },
        ],
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!response.ok) return null;
    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    if (typeof text !== 'string') return null;
    return parseReviewArray(text);
  } catch (err) {
    console.warn('OpenAI review generation failed, falling back:', err);
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, error: 'Invalid request body' },
        { status: 400 }
      );
    }

    const { card_code, refresh = false } = body as {
      card_code?: unknown;
      refresh?: unknown;
    };

    if (typeof card_code !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Card code is required' },
        { status: 400 }
      );
    }

    const cleanCardCode = card_code.trim();
    if (!/^[A-Za-z0-9_-]{3,32}$/.test(cleanCardCode)) {
      return NextResponse.json(
        { success: false, error: 'Invalid card code' },
        { status: 400 }
      );
    }

    const card = await prisma.card.findUnique({
      where: { card_code: cleanCardCode },
      select: {
        card_code: true,
        is_configured: true,
        shop_name: true,
        business_category: true,
        keywords: true,
        updated_at: true,
      },
    });

    if (!card) {
      return NextResponse.json(
        { success: false, error: 'Card not found' },
        { status: 404 }
      );
    }

    if (!card.is_configured || !card.shop_name) {
      return NextResponse.json(
        { success: false, error: 'This card is not configured yet' },
        { status: 409 }
      );
    }

    const cacheKey = `${card.card_code}:${card.updated_at.toISOString()}`;
    const forceRefresh = refresh === true;

    if (!forceRefresh) {
      const cached = reviewCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return NextResponse.json({
          success: true,
          reviews: cached.reviews,
          source: cached.source,
        });
      }
    }

    const headerList = await headers();
    const forwardedFor = headerList.get('x-forwarded-for');
    const clientIp = forwardedFor
      ? forwardedFor.split(',')[0].trim()
      : headerList.get('x-real-ip') || 'unknown';

    const { allowed, resetInMs } = await checkRateLimit(
      getRateLimitKey('apiReviews', clientIp),
      RATE_LIMITS.apiReviews
    );

    if (!allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests. Please try again shortly.' },
        {
          status: 429,
          headers: { 'Retry-After': String(Math.ceil(resetInMs / 1000)) },
        }
      );
    }

    const shopName = card.shop_name;
    const businessCategory = card.business_category || 'Business';
    const keywords = card.keywords || businessCategory.toLowerCase();
    const prompt = buildReviewPrompt(shopName, businessCategory, keywords);

    let reviews = await generateWithGemini(prompt);
    let source: 'ai' | 'template' = 'ai';

    if (!reviews) {
      reviews = await generateWithOpenAI(prompt);
    }

    if (!reviews) {
      reviews = generateFallbackReviews(shopName, businessCategory, keywords);
      source = 'template';
    }

    reviewCache.set(cacheKey, {
      reviews,
      source,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return NextResponse.json({
      success: true,
      reviews,
      source,
    });
  } catch (error) {
    console.error('Error generating reviews:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to generate reviews' },
      { status: 500 }
    );
  }
}
