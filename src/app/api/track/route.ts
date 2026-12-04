import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, getRateLimitKey, RATE_LIMITS } from '@/lib/rate-limit';

const VALID_EVENT_TYPES = [
  'review_click',
  'whatsapp_click',
  'instagram_click',
  'scan',
] as const;

type TrackEventType = (typeof VALID_EVENT_TYPES)[number];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, error: 'Invalid request body' },
        { status: 400 }
      );
    }

    const { card_code, event_type } = body;

    if (!card_code || !event_type) {
      return NextResponse.json(
        { success: false, error: 'Both card_code and event_type are required' },
        { status: 400 }
      );
    }

    const cleanCardCode = String(card_code).trim().toUpperCase();
    if (!/^[A-Z0-9_-]{8,32}$/.test(cleanCardCode)) {
      return NextResponse.json({ success: false, error: 'Invalid card code' }, { status: 400 });
    }
    const typedEventType = String(event_type).trim() as TrackEventType;

    if (!VALID_EVENT_TYPES.includes(typedEventType)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid event_type. Allowed types: ${VALID_EVENT_TYPES.join(', ')}`,
        },
        { status: 400 }
      );
    }

    const headerList = await headers();
    const forwardedFor = headerList.get('x-forwarded-for');
    const clientIp = forwardedFor ? forwardedFor.split(',')[0].trim() : (headerList.get('x-real-ip') || 'unknown');
    const { allowed, resetInMs } = await checkRateLimit(
      getRateLimitKey('tracking', clientIp),
      RATE_LIMITS.tracking
    );
    if (!allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many tracking requests. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil(resetInMs / 1000)) } }
      );
    }

    const card = await prisma.card.findUnique({
      where: { card_code: cleanCardCode },
    });

    if (!card) {
      return NextResponse.json(
        { success: false, error: 'Card not found' },
        { status: 404 }
      );
    }

    // Determine which metric counter to increment
    const updateData: Record<string, { increment: number }> = {};
    if (typedEventType === 'review_click') {
      updateData.review_clicks = { increment: 1 };
    } else if (typedEventType === 'whatsapp_click') {
      updateData.whatsapp_clicks = { increment: 1 };
    } else if (typedEventType === 'instagram_click') {
      updateData.instagram_clicks = { increment: 1 };
    } else if (typedEventType === 'scan') {
      updateData.scan_count = { increment: 1 };
    }

    const userAgent = request.headers.get('user-agent')?.slice(0, 512) || null;

    // Increment counter and create event log in a single transaction
    await prisma.$transaction([
      prisma.card.update({
        where: { id: card.id },
        data: updateData,
      }),
      prisma.cardEvent.create({
        data: {
          card_id: card.id,
          event_type: typedEventType,
          user_agent: userAgent,
        },
      }),
    ]);

    return NextResponse.json(
      {
        success: true,
        message: `Event '${typedEventType}' tracked successfully`,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error tracking event:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to record event' },
      { status: 500 }
    );
  }
}
