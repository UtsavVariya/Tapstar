import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isAdminAuthenticated, verifyShopkeeperToken } from '@/lib/auth';
import {
  formatWhatsAppUrl,
  formatInstagramUrl,
  getCardUrl,
  isValidGoogleReviewUrl,
  isValidInstagramUrl,
  isValidLogoUrl,
  isValidWhatsAppUrl,
} from '@/lib/utils';
import { safeCardSelect } from '@/lib/safe-card-select';

interface RouteContext {
  params: Promise<{
    card_code: string;
  }>;
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    const { card_code } = await params;
    const cardCode = decodeURIComponent(card_code).trim();

    const isAdmin = await isAdminAuthenticated();
    let isAuthorizedShopkeeper = false;
    if (!isAdmin) {
      const authHeader = request.headers.get('authorization');
      if (authHeader?.startsWith('Bearer ')) {
        const payload = await verifyShopkeeperToken(authHeader.substring(7).trim());
        isAuthorizedShopkeeper =
          payload?.cardCode.toUpperCase() === cardCode.toUpperCase();
      }
    }
    if (!isAdmin && !isAuthorizedShopkeeper) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Card owner or admin access required.' },
        { status: 401 }
      );
    }

    const card = await prisma.card.findUnique({
      where: { card_code: cardCode },
      select: safeCardSelect,
    });

    if (!card) {
      return NextResponse.json(
        { success: false, error: 'Card not found' },
        { status: 404 }
      );
    }

    const safeCard = card;

    const formattedCard = {
      ...safeCard,
      created_at: safeCard.created_at.toISOString(),
      updated_at: safeCard.updated_at.toISOString(),
      expires_at: safeCard.expires_at ? safeCard.expires_at.toISOString() : null,
      full_url: getCardUrl(safeCard.card_code),
    };

    return NextResponse.json(
      {
        success: true,
        data: formattedCard,
        card: formattedCard,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching card:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve card' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    const { card_code } = await params;
    const cardCode = decodeURIComponent(card_code).trim();

    // 1. Authorization check: Admin token OR valid shopkeeper token for this card
    const isAdmin = await isAdminAuthenticated();
    let isAuthorizedShopkeeper = false;

    if (!isAdmin) {
      const authHeader = request.headers.get('authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7).trim();
        const payload = await verifyShopkeeperToken(token);
        if (payload && payload.cardCode.toLowerCase() === cardCode.toLowerCase()) {
          isAuthorizedShopkeeper = true;
        }
      }
    }

    if (!isAdmin && !isAuthorizedShopkeeper) {
      return NextResponse.json(
        {
          success: false,
          error: 'Unauthorized. Valid admin or shopkeeper authentication required.',
        },
        { status: 401 }
      );
    }

    // 2. Locate the existing card
    const existingCard = await prisma.card.findUnique({
      where: { card_code: cardCode },
    });

    if (!existingCard) {
      return NextResponse.json(
        { success: false, error: 'Card not found' },
        { status: 404 }
      );
    }

    // 3. Parse request body
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, error: 'Invalid request body' },
        { status: 400 }
      );
    }

    const {
      shop_name,
      business_category,
      keywords,
      logo_url,
      google_review_url,
      whatsapp_url,
      instagram_url,
    } = body;

    const textFields: [string, unknown, number][] = [
      ['shop_name', shop_name, 120],
      ['business_category', business_category, 80],
      ['keywords', keywords, 500],
      ['logo_url', logo_url, 2048],
      ['google_review_url', google_review_url, 2048],
      ['whatsapp_url', whatsapp_url, 2048],
      ['instagram_url', instagram_url, 2048],
    ];
    for (const [field, value, maxLength] of textFields) {
      if (value !== undefined && value !== null && typeof value !== 'string') {
        return NextResponse.json({ success: false, error: `${field} must be text` }, { status: 400 });
      }
      if (typeof value === 'string' && value.length > maxLength) {
        return NextResponse.json(
          { success: false, error: `${field} must be ${maxLength} characters or fewer` },
          { status: 400 }
        );
      }
    }
    if (
      logo_url !== undefined &&
      logo_url !== null &&
      String(logo_url).trim() &&
      !isValidLogoUrl(String(logo_url))
    ) {
      return NextResponse.json(
        { success: false, error: 'Enter a valid HTTPS logo image URL' },
        { status: 400 }
      );
    }
    if (
      google_review_url !== undefined &&
      google_review_url !== null &&
      String(google_review_url).trim() &&
      !isValidGoogleReviewUrl(String(google_review_url))
    ) {
      return NextResponse.json(
        { success: false, error: 'Enter a valid HTTPS Google review link' },
        { status: 400 }
      );
    }

    const nextShopName =
      shop_name === undefined ? existingCard.shop_name : String(shop_name || '').trim() || null;
    const nextGoogleReviewUrl =
      google_review_url === undefined
        ? existingCard.google_review_url
        : String(google_review_url || '').trim() || null;
    if (!nextShopName || !nextGoogleReviewUrl || !isValidGoogleReviewUrl(nextGoogleReviewUrl)) {
      return NextResponse.json(
        { success: false, error: 'A business name and valid HTTPS Google review link are required' },
        { status: 400 }
      );
    }

    // 4. Format contact URLs using utility functions
    const formattedWhatsapp =
      whatsapp_url !== undefined && whatsapp_url !== null
        ? String(whatsapp_url).trim()
          ? formatWhatsAppUrl(String(whatsapp_url).trim())
          : null
        : existingCard.whatsapp_url;

    const formattedInstagram =
      instagram_url !== undefined && instagram_url !== null
        ? String(instagram_url).trim()
          ? formatInstagramUrl(String(instagram_url).trim())
          : null
        : existingCard.instagram_url;

    if (
      formattedWhatsapp &&
      whatsapp_url !== undefined &&
      !isValidWhatsAppUrl(formattedWhatsapp)
    ) {
      return NextResponse.json(
        { success: false, error: 'Enter a valid WhatsApp number or HTTPS link' },
        { status: 400 }
      );
    }
    if (
      formattedInstagram &&
      instagram_url !== undefined &&
      !isValidInstagramUrl(formattedInstagram)
    ) {
      return NextResponse.json(
        { success: false, error: 'Enter a valid Instagram username or HTTPS link' },
        { status: 400 }
      );
    }

    // 5. Update card in database
    const updatedCard = await prisma.card.update({
      where: { id: existingCard.id },
      data: {
        shop_name: nextShopName,
        business_category:
          business_category !== undefined
            ? business_category
              ? String(business_category).trim()
              : null
            : existingCard.business_category,
        keywords:
          keywords !== undefined
            ? keywords
              ? String(keywords).trim()
              : null
            : existingCard.keywords,
        logo_url:
          logo_url !== undefined
            ? logo_url
              ? String(logo_url).trim() || null
              : null
            : existingCard.logo_url,
        google_review_url: nextGoogleReviewUrl,
        whatsapp_url: formattedWhatsapp,
        instagram_url: formattedInstagram,
        is_configured: true,
      },
      select: safeCardSelect,
    });

    const safeCard = updatedCard;

    const formattedCard = {
      ...safeCard,
      created_at: safeCard.created_at.toISOString(),
      updated_at: safeCard.updated_at.toISOString(),
      expires_at: safeCard.expires_at ? safeCard.expires_at.toISOString() : null,
      full_url: getCardUrl(safeCard.card_code),
    };

    return NextResponse.json(
      {
        success: true,
        message: 'Card configuration saved successfully',
        data: formattedCard,
        card: formattedCard,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error updating card:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update card configuration' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  try {
    const isAdmin = await isAdminAuthenticated();
    if (!isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Admin access required.' },
        { status: 401 }
      );
    }

    const { card_code } = await params;
    const cardCode = decodeURIComponent(card_code).trim();

    const card = await prisma.card.findUnique({
      where: { card_code: cardCode },
    });

    if (!card) {
      return NextResponse.json(
        { success: false, error: 'Card not found' },
        { status: 404 }
      );
    }

    // Delete related events and card
    await prisma.$transaction([
      prisma.cardEvent.deleteMany({ where: { card_id: card.id } }),
      prisma.card.delete({ where: { id: card.id } }),
    ]);

    return NextResponse.json(
      {
        success: true,
        message: `Card ${cardCode} and associated events deleted successfully`,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error deleting card:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete card' },
      { status: 500 }
    );
  }
}
