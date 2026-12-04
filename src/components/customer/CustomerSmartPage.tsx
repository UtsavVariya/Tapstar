'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Copy,
  RefreshCw,
  Sparkles,
  Star,
  Instagram,
  ArrowRight,
  Nfc,
  CheckCircle2,
  PenLine,
} from 'lucide-react';
import { toast } from 'sonner';
import { CustomerCardData } from '@/types';
import {
  formatWhatsAppUrl,
  formatInstagramUrl,
  isValidGoogleReviewUrl,
} from '@/lib/utils';

interface CustomerSmartPageProps {
  card: CustomerCardData;
}

// Inline official WhatsApp icon
function WhatsAppIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.888 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.456 5.711 1.457h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.405z" />
    </svg>
  );
}

export default function CustomerSmartPage({ card }: CustomerSmartPageProps) {
  const [reviews, setReviews] = useState<string[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [isLoadingReviews, setIsLoadingReviews] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isCopyingAi, setIsCopyingAi] = useState<boolean>(false);

  const [customReview, setCustomReview] = useState<string>('');
  const [isCopyingCustom, setIsCopyingCustom] = useState<boolean>(false);
  const [logoError, setLogoError] = useState<boolean>(false);

  // Track scan once on mount
  const hasTrackedScanRef = useRef(false);

  const trackEvent = useCallback(
    (eventType: 'scan' | 'review_click' | 'whatsapp_click' | 'instagram_click') => {
      try {
        fetch('/api/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            card_code: card.card_code,
            event_type: eventType,
          }),
        }).catch((err) => {
          console.debug('Tracking event error:', err);
        });
      } catch {
        // Non-blocking
      }
    },
    [card.card_code]
  );

  const loadAiReviews = useCallback(async () => {
    setIsRefreshing(true);

    try {
      const response = await fetch('/api/generate-reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ card_code: card.card_code, refresh: true }),
      });

      const data = await response.json().catch(() => null);

      if (response.ok && data?.success && Array.isArray(data.reviews) && data.reviews.length > 0) {
        setReviews(data.reviews.slice(0, 4));
        setSelectedIndex(0);
        toast.success('Fresh AI reviews generated!');
      } else {
        toast.error(data?.error || 'Could not load AI reviews right now.');
      }
    } catch (err) {
      console.error('Failed to fetch AI reviews:', err);
      toast.error('Network error loading reviews. You can still write your own below.');
    } finally {
      setIsRefreshing(false);
    }
  }, [card.card_code]);

  useEffect(() => {
    if (!hasTrackedScanRef.current) {
      hasTrackedScanRef.current = true;
      trackEvent('scan');
    }

    let cancelled = false;

    fetch('/api/generate-reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ card_code: card.card_code, refresh: false }),
    })
      .then((res) => res.json().catch(() => null).then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (cancelled) return;
        if (ok && data?.success && Array.isArray(data.reviews) && data.reviews.length > 0) {
          setReviews(data.reviews.slice(0, 4));
          setSelectedIndex(0);
        } else {
          toast.error(data?.error || 'Could not load AI reviews right now.');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Failed to fetch AI reviews:', err);
        toast.error('Network error loading reviews. You can still write your own below.');
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingReviews(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [card.card_code, trackEvent]);

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      return true;
    } catch (err) {
      console.debug('Clipboard copy failed:', err);
      return false;
    }
  };

  // Copy selected AI review & open Google
  const handleCopyAiAndOpenGoogle = async () => {
    const selectedReview = (reviews[selectedIndex] || '').trim();
    if (!selectedReview) {
      toast.error('Please select a review first.');
      return;
    }

    if (!card.google_review_url || !isValidGoogleReviewUrl(card.google_review_url)) {
      toast.error('Google review link is missing or invalid.');
      return;
    }

    setIsCopyingAi(true);

    const copied = await copyTextToClipboard(selectedReview);
    if (copied) {
      toast.success('AI Review copied! Just Paste & Post on Google.');
    } else {
      toast.info('Opening Google Review page...');
    }

    trackEvent('review_click');

    setTimeout(() => {
      window.open(card.google_review_url!, '_blank', 'noopener,noreferrer');
      setIsCopyingAi(false);
    }, 1500);
  };

  // Copy customer's own words & open Google
  const handleCopyCustomAndOpenGoogle = async () => {
    const trimmed = customReview.trim();
    if (!trimmed) {
      toast.error('Please write your review first, or tap "Write Directly on Google".');
      return;
    }

    if (!card.google_review_url || !isValidGoogleReviewUrl(card.google_review_url)) {
      toast.error('Google review link is missing or invalid.');
      return;
    }

    setIsCopyingCustom(true);

    const copied = await copyTextToClipboard(trimmed);
    if (copied) {
      toast.success('Your review is copied! Just Paste & Post on Google.');
    } else {
      toast.info('Opening Google Review page...');
    }

    trackEvent('review_click');

    setTimeout(() => {
      window.open(card.google_review_url!, '_blank', 'noopener,noreferrer');
      setIsCopyingCustom(false);
    }, 1500);
  };

  // Write directly on Google without copying
  const handleWriteDirectlyOnGoogle = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!card.google_review_url || !isValidGoogleReviewUrl(card.google_review_url)) {
      toast.error('Google review link is missing or invalid.');
      return;
    }
    trackEvent('review_click');
    window.open(card.google_review_url, '_blank', 'noopener,noreferrer');
  };

  const handleWhatsAppClick = () => {
    if (!card.whatsapp_url) return;
    trackEvent('whatsapp_click');
    const finalUrl = formatWhatsAppUrl(card.whatsapp_url);
    window.open(finalUrl, '_blank', 'noopener,noreferrer');
  };

  const handleInstagramClick = () => {
    if (!card.instagram_url) return;
    trackEvent('instagram_click');
    const finalUrl = formatInstagramUrl(card.instagram_url);
    window.open(finalUrl, '_blank', 'noopener,noreferrer');
  };

  const avatarLetter = (card.shop_name || 'S').trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-50/60 via-slate-50 to-white text-slate-900 flex flex-col justify-between antialiased">
      <main className="w-full max-w-md mx-auto px-4 py-6 sm:py-8 flex-1 flex flex-col gap-6 animate-fade-in">
        {/* ======================================================== */}
        {/* A. HEADER SECTION                                        */}
        {/* ======================================================== */}
        <header className="flex flex-col items-center text-center">
          {card.logo_url && !logoError ? (
            <div className="relative mb-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={card.logo_url}
                alt={card.shop_name || 'Shop Logo'}
                loading="lazy"
                decoding="async"
                onError={() => setLogoError(true)}
                className="w-20 h-20 rounded-2xl object-cover shadow-md border-2 border-white ring-2 ring-brand-100"
              />
            </div>
          ) : (
            <div className="relative mb-3">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-600 via-brand-500 to-indigo-600 flex items-center justify-center text-white text-3xl font-black shadow-lg shadow-brand-500/25 ring-4 ring-brand-100">
                {avatarLetter}
              </div>
            </div>
          )}

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {card.shop_name || 'Welcome!'}
          </h1>

          {card.business_category && (
            <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 border border-brand-200">
              <Sparkles className="w-3 h-3 text-brand-500" />
              <span>{card.business_category}</span>
            </div>
          )}
        </header>

        {/* ======================================================== */}
        {/* B. AI-GENERATED REVIEWS SECTION (LISTED FIRST)           */}
        {/* ======================================================== */}
        <section className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-slate-100 flex flex-col gap-4">
          <div className="text-center">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center justify-center gap-1.5">
              <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
              <span>Leave a 5-Star Review</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Select an AI review below (edit any word if you like) or write your own further down
            </p>
          </div>

          {isLoadingReviews ? (
            <div className="space-y-3" aria-label="Loading AI reviews">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="rounded-xl border-2 border-slate-100 bg-slate-50 p-4 animate-pulse space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-3.5 w-24 rounded bg-slate-200" />
                    <div className="h-5 w-5 rounded-full bg-slate-200" />
                  </div>
                  <div className="h-3 w-full rounded bg-slate-200" />
                  <div className="h-3 w-4/5 rounded bg-slate-200" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((reviewText, idx) => {
                const isSelected = selectedIndex === idx;
                return (
                  <div
                    key={idx}
                    onClick={() => setSelectedIndex(idx)}
                    className={`review-card cursor-pointer select-none transition-all duration-200 ${
                      isSelected ? 'selected' : ''
                    }`}
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === ' ' || e.key === 'Enter') {
                        e.preventDefault();
                        setSelectedIndex(idx);
                      }
                    }}
                  >
                    {/* 5 Stars + Radio Indicator */}
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1" aria-label="5 stars">
                        {[0, 1, 2, 3, 4].map((starIdx) => (
                          <Star
                            key={starIdx}
                            className="w-3.5 h-3.5 fill-amber-400 text-amber-400"
                          />
                        ))}
                        <span className="ml-1.5 text-xs font-semibold text-slate-500">
                          Option {idx + 1}
                        </span>
                      </div>

                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                          isSelected
                            ? 'border-2 border-brand-600 bg-brand-600 text-white shadow-sm'
                            : 'border-2 border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected ? <div className="w-2 h-2 rounded-full bg-white" /> : null}
                      </div>
                    </div>

                    {/* Editable AI Review Text */}
                    <textarea
                      aria-label={`Edit AI review option ${idx + 1}`}
                      value={reviewText}
                      maxLength={1200}
                      rows={3}
                      onFocus={() => setSelectedIndex(idx)}
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedIndex(idx);
                      }}
                      onChange={(event) =>
                        setReviews((current) =>
                          current.map((review, reviewIndex) =>
                            reviewIndex === idx ? event.target.value : review
                          )
                        )
                      }
                      className="w-full rounded-lg border border-slate-200/80 bg-white/80 px-3 py-2 text-sm text-slate-700 leading-relaxed focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 resize-y"
                    />
                  </div>
                );
              })}
            </div>
          )}

          {/* Primary Action: Copy AI Review & Open Google */}
          <div className="pt-1 flex flex-col gap-3">
            <button
              type="button"
              onClick={handleCopyAiAndOpenGoogle}
              disabled={isLoadingReviews || isCopyingAi || !reviews[selectedIndex]?.trim()}
              className="btn-primary w-full py-3.5 text-base font-bold shadow-md shadow-brand-500/20 active:scale-[0.98] transition-transform"
            >
              {isCopyingAi ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-green-300 animate-pulse" />
                  <span>Copied! Opening Google...</span>
                </>
              ) : (
                <>
                  <Copy className="w-5 h-5" />
                  <span>Copy Review & Open Google</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => void loadAiReviews()}
                disabled={isLoadingReviews || isRefreshing || isCopyingAi}
                className="btn-secondary text-xs px-3.5 py-2 inline-flex items-center gap-1.5"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-slate-500 ${
                    isRefreshing ? 'animate-spin' : ''
                  }`}
                />
                <span>{isRefreshing ? 'Generating...' : 'Generate New AI Reviews'}</span>
              </button>

              <button
                type="button"
                onClick={handleWriteDirectlyOnGoogle}
                className="text-xs font-semibold text-brand-600 hover:text-brand-700 hover:underline inline-flex items-center gap-1 transition-colors"
              >
                <span>Open Google Directly</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* ======================================================== */}
          {/* C. WRITE IN YOUR OWN WORDS (BELOW AI REVIEWS)            */}
          {/* ======================================================== */}
          <div className="mt-2 pt-4 border-t border-slate-100 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <PenLine className="w-4 h-4 text-brand-600" />
              <label
                htmlFor="custom-review-input"
                className="text-sm font-bold text-slate-800"
              >
                Or Write Your Own Review
              </label>
            </div>
            <p className="text-xs text-slate-500 -mt-1.5">
              Prefer writing in your own words? Type your review here and paste it straight onto Google.
            </p>
            <textarea
              id="custom-review-input"
              value={customReview}
              onChange={(event) => setCustomReview(event.target.value)}
              maxLength={1200}
              rows={3}
              placeholder={`Write your own experience at ${card.shop_name || 'this shop'}...`}
              className="input-field resize-y text-sm"
            />
            <button
              type="button"
              onClick={handleCopyCustomAndOpenGoogle}
              disabled={isCopyingCustom || !customReview.trim()}
              className="btn-secondary w-full py-3 text-sm font-semibold"
            >
              {isCopyingCustom ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 animate-pulse" />
                  <span>Copied! Opening Google...</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy My Review & Open Google</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* ======================================================== */}
        {/* D. WHATSAPP & INSTAGRAM BUTTONS                          */}
        {/* ======================================================== */}
        {(card.whatsapp_url || card.instagram_url) && (
          <section className="space-y-3">
            {card.whatsapp_url && (
              <button
                type="button"
                onClick={handleWhatsAppClick}
                className="btn-whatsapp w-full flex items-center justify-center gap-2 py-3.5 text-base font-bold"
              >
                <WhatsAppIcon className="w-5 h-5" />
                <span>Chat on WhatsApp</span>
              </button>
            )}

            {card.instagram_url && (
              <button
                type="button"
                onClick={handleInstagramClick}
                className="btn-instagram w-full flex items-center justify-center gap-2 py-3.5 text-base font-bold"
              >
                <Instagram className="w-5 h-5" />
                <span>Follow on Instagram</span>
              </button>
            )}
          </section>
        )}
      </main>

      <footer className="w-full text-center py-6 mt-4 border-t border-slate-100 bg-white/50 backdrop-blur-sm">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-600 transition-colors"
        >
          <span>Powered by</span>
          <span className="font-semibold text-brand-600 inline-flex items-center gap-1">
            <Nfc className="w-3.5 h-3.5" />
            SmartCard
          </span>
        </a>
      </footer>
    </div>
  );
}
