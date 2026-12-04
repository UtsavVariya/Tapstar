CREATE TABLE "Card" (
    "id" TEXT NOT NULL,
    "card_code" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "is_configured" BOOLEAN NOT NULL DEFAULT false,
    "shop_name" TEXT,
    "business_category" TEXT,
    "keywords" TEXT,
    "logo_url" TEXT,
    "google_review_url" TEXT,
    "whatsapp_url" TEXT,
    "instagram_url" TEXT,
    "expires_at" TIMESTAMP(3),
    "scan_count" INTEGER NOT NULL DEFAULT 0,
    "review_clicks" INTEGER NOT NULL DEFAULT 0,
    "whatsapp_clicks" INTEGER NOT NULL DEFAULT 0,
    "instagram_clicks" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Card_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CardEvent" (
    "id" TEXT NOT NULL,
    "card_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CardEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RateLimitBucket" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "resetAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RateLimitBucket_pkey" PRIMARY KEY ("key")
);

CREATE UNIQUE INDEX "Card_card_code_key" ON "Card"("card_code");
CREATE INDEX "CardEvent_card_id_idx" ON "CardEvent"("card_id");
CREATE INDEX "CardEvent_event_type_idx" ON "CardEvent"("event_type");
CREATE INDEX "CardEvent_created_at_idx" ON "CardEvent"("created_at");
CREATE INDEX "RateLimitBucket_resetAt_idx" ON "RateLimitBucket"("resetAt");

ALTER TABLE "CardEvent"
ADD CONSTRAINT "CardEvent_card_id_fkey"
FOREIGN KEY ("card_id") REFERENCES "Card"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
