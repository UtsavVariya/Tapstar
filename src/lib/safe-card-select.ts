import { Prisma } from '@prisma/client';

export const safeCardSelect = {
  id: true,
  card_code: true,
  username: true,
  is_configured: true,
  shop_name: true,
  business_category: true,
  keywords: true,
  logo_url: true,
  google_review_url: true,
  whatsapp_url: true,
  instagram_url: true,
  expires_at: true,
  scan_count: true,
  review_clicks: true,
  whatsapp_clicks: true,
  instagram_clicks: true,
  created_at: true,
  updated_at: true,
} satisfies Prisma.CardSelect;
