import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatInstagramUrl,
  formatWhatsAppUrl,
  generateCardCode,
  generatePassword,
  getCardUrl,
  isValidGoogleReviewUrl,
  isValidInstagramUrl,
  isValidLogoUrl,
  isValidWhatsAppUrl,
} from './utils';

test('card codes use the requested prefix and digit count', () => {
  assert.match(generateCardCode('CARD', 8), /^CARD\d{8}$/);
});

test('generated passwords are long and use the supported alphabet', () => {
  const password = generatePassword();
  assert.equal(password.length, 16);
  assert.match(password, /^[abcdefghijkmnpqrstuvwxyz23456789]+$/);
  assert.throws(() => generatePassword(8), RangeError);
});

test('contact link helpers normalize supported inputs and reject untrusted hosts', () => {
  assert.equal(formatWhatsAppUrl('+91 98765-43210'), 'https://wa.me/919876543210');
  assert.equal(formatInstagramUrl('@tapstar'), 'https://instagram.com/tapstar');
  assert.equal(isValidWhatsAppUrl('https://wa.me/919876543210'), true);
  assert.equal(isValidWhatsAppUrl('https://wa.me/'), false);
  assert.equal(isValidWhatsAppUrl('https://wa.me.attacker.example/123'), false);
  assert.equal(isValidInstagramUrl('https://www.instagram.com/tapstar'), true);
  assert.equal(isValidInstagramUrl('https://instagram.com.attacker.example/tapstar'), false);
});

test('Google review links must use HTTPS and a supported Google review destination', () => {
  assert.equal(isValidGoogleReviewUrl('https://g.page/r/example/review'), true);
  assert.equal(isValidGoogleReviewUrl('https://share.google/ASYPG0118w5tkIhxx'), true);
  assert.equal(isValidGoogleReviewUrl('https://maps.app.goo.gl/example123'), true);
  assert.equal(isValidGoogleReviewUrl('https://goo.gl/maps/example123'), true);
  assert.equal(
    isValidGoogleReviewUrl('https://search.google.com/local/writereview?placeid=example'),
    true
  );
  assert.equal(isValidGoogleReviewUrl('http://g.page/r/example/review'), false);
  assert.equal(isValidGoogleReviewUrl('https://share.google/'), false);
  assert.equal(isValidGoogleReviewUrl('https://share.google.attacker.example/abc'), false);
  assert.equal(isValidGoogleReviewUrl('https://google.com.attacker.example/maps'), false);
  assert.equal(isValidGoogleReviewUrl('javascript:alert(1)'), false);
});

test('card URLs use the configured public origin', () => {
  const previousUrl = process.env.NEXT_PUBLIC_APP_URL;
  const previousNodeEnv = process.env.NODE_ENV;
  const previousVercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const setEnv = (key: string, value: string | undefined) => {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  };
  setEnv('NEXT_PUBLIC_APP_URL', 'https://cards.example.com/');
  setEnv('NODE_ENV', 'production');
  try {
    assert.equal(getCardUrl('CARD12345678'), 'https://cards.example.com/c/CARD12345678');
    setEnv('NEXT_PUBLIC_APP_URL', '"https://cards.example.com/"');
    assert.equal(getCardUrl('CARD12345678'), 'https://cards.example.com/c/CARD12345678');
    setEnv('NEXT_PUBLIC_APP_URL', undefined);
    setEnv('VERCEL_PROJECT_PRODUCTION_URL', 'tapstar-woad.vercel.app');
    assert.equal(getCardUrl('CARD12345678'), 'https://tapstar-woad.vercel.app/c/CARD12345678');
    setEnv('NEXT_PUBLIC_APP_URL', 'http://cards.example.com');
    assert.throws(() => getCardUrl('CARD12345678'), /must use HTTPS/);
  } finally {
    setEnv('NEXT_PUBLIC_APP_URL', previousUrl);
    setEnv('NODE_ENV', previousNodeEnv);
    setEnv('VERCEL_PROJECT_PRODUCTION_URL', previousVercelProdUrl);
  }
});

test('logo URLs must use HTTPS without embedded credentials', () => {
  assert.equal(isValidLogoUrl('https://cdn.example.com/logo.png'), true);
  assert.equal(isValidLogoUrl('http://cdn.example.com/logo.png'), false);
  assert.equal(isValidLogoUrl('javascript:alert(1)'), false);
  assert.equal(isValidLogoUrl('https://user:pass@cdn.example.com/logo.png'), false);
});
