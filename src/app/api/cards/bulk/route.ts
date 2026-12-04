import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isAdminAuthenticated, hashPassword } from '@/lib/auth';
import { generateCardCode, generateUsername, generatePassword, getCardUrl } from '@/lib/utils';

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const isAdmin = await isAdminAuthenticated();
    if (!isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Admin access required.' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { count = 10, prefix = 'CARD' } = body;

    const numCount = parseInt(String(count), 10);
    if (isNaN(numCount) || numCount < 1 || numCount > 500) {
      return NextResponse.json(
        {
          success: false,
          error: 'Count must be an integer between 1 and 500',
        },
        { status: 400 }
      );
    }

    const cleanPrefix = String(prefix || 'CARD').trim().toUpperCase();
    if (!/^[A-Z0-9]{1,12}$/.test(cleanPrefix)) {
      return NextResponse.json(
        { success: false, error: 'Prefix must be 1 to 12 letters or numbers' },
        { status: 400 }
      );
    }

    // Query existing codes and usernames to avoid collisions
    const existingCards = await prisma.card.findMany({
      select: { card_code: true, username: true },
    });

    const existingCodes = new Set(existingCards.map((c) => c.card_code.toUpperCase()));
    const existingUsernames = new Set(existingCards.map((c) => c.username.toLowerCase()));

    const pendingCards: { cardCode: string; username: string; plainPassword: string }[] = [];
    let usernameCounter = existingCards.length + 1;

    for (let i = 0; i < numCount; i++) {
      // 1. Generate unique card code
      let cardCode = '';
      let codeAttempts = 0;
      do {
        codeAttempts++;
        const length = codeAttempts > 60 ? 10 : 8;
        cardCode = generateCardCode(cleanPrefix, length).toUpperCase();
      } while (existingCodes.has(cardCode));
      existingCodes.add(cardCode);

      // 2. Generate unique username
      let username = '';
      do {
        username = generateUsername(usernameCounter++);
      } while (existingUsernames.has(username.toLowerCase()));
      existingUsernames.add(username.toLowerCase());

      // 3. Generate plain text password
      pendingCards.push({
        cardCode,
        username,
        plainPassword: generatePassword(16),
      });
    }

    const dbRecords = await Promise.all(
      pendingCards.map(async ({ cardCode, username, plainPassword }) => ({
        card_code: cardCode,
        username,
        password_hash: await hashPassword(plainPassword),
      }))
    );

    const plainCards = pendingCards.map(({ cardCode, username, plainPassword }) => ({
      card_code: cardCode,
      username,
      password: plainPassword,
      full_url: getCardUrl(cardCode),
    }));

    // Insert all cards in a single database round-trip
    await prisma.card.createMany({
      data: dbRecords,
    });

    return NextResponse.json(
      {
        success: true,
        message: `Successfully generated ${plainCards.length} cards`,
        cards: plainCards,
        data: {
          cards: plainCards,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error during bulk card generation:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to generate bulk cards' },
      { status: 500 }
    );
  }
}
