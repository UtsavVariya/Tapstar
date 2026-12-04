// Category-specific fallback templates used when no AI API key is configured
// or if an upstream AI request fails.

interface ReviewTemplateSet {
  quality: string[];
  service: string[];
  punchy: string[];
  value: string[];
}

const categoryTemplates: Record<string, ReviewTemplateSet> = {
  salon: {
    quality: [
      'Amazing experience at {shop}! The {keywords} turned out even better than I expected. Clean studio and great attention to detail.',
      'Really impressed with the grooming quality at {shop}. My {keywords} was done with real care and precision.',
    ],
    service: [
      'The staff at {shop} are super polite, welcoming, and fast. They listened carefully and made me feel comfortable right away.',
      'Friendly team and zero waiting hassle at {shop}. Warm atmosphere and professional {category} service from start to finish.',
    ],
    punchy: [
      'Best {category} in town! {shop} never disappoints—highly recommend for {keywords}.',
      '10/10 experience at {shop}! Walked out feeling fresh and confident. Definitely my go-to spot.',
    ],
    value: [
      'Great value for money at {shop}. Top-notch {keywords}, spotless place, and fair prices. Will definitely visit again!',
      'Worth every rupee at {shop}! Consistent quality and reasonable pricing—already planning my next visit.',
    ],
  },
  restaurant: {
    quality: [
      'Loved the food at {shop}! Everything we tried—especially the {keywords}—was fresh, hot, and full of flavor.',
      'Fantastic taste and generous portions at {shop}. You can really tell they use quality ingredients.',
    ],
    service: [
      'Quick service and super courteous staff at {shop}. The cozy ambiance made our visit even more enjoyable.',
      'Warm hospitality at {shop}! Our order arrived quickly and the staff checked in without being intrusive.',
    ],
    punchy: [
      'Hands down one of the best spots around! {shop} nailed the {keywords}. Must visit!',
      'Delicious food and great vibes at {shop}! Easily a 5-star experience every time.',
    ],
    value: [
      'Great value for money at {shop}. Tasty {keywords}, comfortable seating, and reasonable prices. Will be back soon!',
      'Worth every bit at {shop}! Amazing flavors at fair prices—our whole group left happy and full.',
    ],
  },
  'clothing store': {
    quality: [
      'Great collection at {shop}! Found stylish, well-made pieces with nice fabric quality and plenty of {keywords}.',
      'Impressed by the variety and stitching quality at {shop}. Everything looks fresh and carefully curated.',
    ],
    service: [
      'The staff at {shop} were patient and genuinely helpful in picking the right sizes and styles. Pleasant shopping experience!',
      'Welcoming store with organized racks and polite staff who make shopping at {shop} effortless.',
    ],
    punchy: [
      'My new favorite {category}! {shop} has awesome {keywords}. Definitely worth checking out!',
      'Stylish outfits and great vibes at {shop}! Walked in to browse and left with bags.',
    ],
    value: [
      'Awesome value for money at {shop}! Trendy {keywords} at prices that don’t break the bank. Will shop here again!',
      'Great quality for the price at {shop}. Fair rates, fresh styles, and I will gladly come back.',
    ],
  },
  electronics: {
    quality: [
      'Picked up genuine {keywords} from {shop} and everything works flawlessly. Great selection of authentic products.',
      'Reliable {category} store! {shop} stocks quality brands and makes sure everything is tested properly.',
    ],
    service: [
      'Very knowledgeable and polite staff at {shop}. They explained every feature clearly and got me set up fast.',
      'Honest advice and quick billing at {shop}. Zero pushiness—just helpful guidance.',
    ],
    punchy: [
      'Best place for {keywords}! {shop} is trustworthy, fast, and hassle-free. Highly recommended!',
      'Smooth tech shopping at {shop}! Genuine products and awesome support—5 stars.',
    ],
    value: [
      'Competitive pricing and solid after-sales support at {shop}. Great value for money—I will definitely come back!',
      'Got a great deal on {keywords} at {shop}. Transparent pricing and worth recommending to friends.',
    ],
  },
  clinic: {
    quality: [
      'Very thorough care at {shop}. The doctor listened carefully, explained everything clearly, and made the treatment reassuring.',
      'Clean, modern {category} with attentive care. Left {shop} feeling confident and well looked after.',
    ],
    service: [
      'Minimal wait time and a calm, welcoming staff at {shop}. Everyone was courteous and well organized.',
      'Gentle, patient, and respectful team at {shop}. Booking and check-in were smooth and quick.',
    ],
    punchy: [
      'Truly trustworthy care at {shop}! Clean facility and caring staff—highly recommend.',
      'Best {category} experience I have had! Thank you to the wonderful team at {shop}.',
    ],
    value: [
      'Clear consultation and fair fees at {shop}. Honest guidance with zero unnecessary extras—gladly recommend.',
      'Professional {keywords} at very reasonable charges at {shop}. Will definitely return whenever needed.',
    ],
  },
  gym: {
    quality: [
      'Well-maintained equipment and spotless workout floor at {shop}. Everything you need for {keywords} is right here.',
      'Great setup at {shop}! Clean machines, good ventilation, and plenty of space even during busy hours.',
    ],
    service: [
      'Supportive trainers and an encouraging atmosphere at {shop}. Staff keep things clean, safe, and welcoming.',
      'Friendly coaches at {shop} who actually check your form and help you stay consistent.',
    ],
    punchy: [
      'Love working out at {shop}! Great energy, awesome {keywords}, and real results!',
      'Best {category} around! {shop} makes it easy to stay motivated every single day.',
    ],
    value: [
      'Great membership value at {shop}. Modern gear, clean space, and helpful trainers—happy to renew here!',
      'Totally worth the fee at {shop}! Top equipment and supportive vibe that keeps me coming back.',
    ],
  },
  bakery: {
    quality: [
      'Freshly baked goodness every time at {shop}! Their {keywords} are soft, rich, and clearly made with care.',
      'Everything at {shop} tastes homemade and fresh out of the oven. Loved the texture and flavor!',
    ],
    service: [
      'Sweetest staff and fast counter service at {shop}. The whole place smells amazing the moment you walk in.',
      'Polite service, neat packaging, and quick pickup at {shop}. Always a pleasant stop.',
    ],
    punchy: [
      'Pure delight at {shop}! Best {keywords} in the neighborhood—you have to try it!',
      '5 stars for {shop}! Fresh bakes and unbeatable taste every single visit.',
    ],
    value: [
      'Great portions and fair prices for fresh {keywords} at {shop}. Will definitely order from here again!',
      'Worth every bite at {shop}! Quality bakes at reasonable rates—already craving my next visit.',
    ],
  },
  default: {
    quality: [
      'Had a wonderful experience at {shop}! Great quality {keywords} and real attention to detail throughout.',
      '{shop} really exceeded my expectations. Everything was neat, well done, and handled professionally.',
    ],
    service: [
      'Polite, helpful staff and quick service at {shop}. They made the whole visit easy and welcoming.',
      'Warm customer care at {shop}! The team was friendly, attentive, and respectful of my time.',
    ],
    punchy: [
      'Highly recommend {shop}! Consistently great {category} experience—definitely 5 stars.',
      'So glad I visited {shop}! Awesome {keywords} and a genuinely pleasant vibe.',
    ],
    value: [
      'Great value for money at {shop}. Honest pricing, quality {keywords}, and I will gladly visit again!',
      'Worth every penny at {shop}! Reliable quality and friendly service—my go-to place from now on.',
    ],
  },
};

export function normalizeCategory(category: string): string {
  const lower = (category || '').toLowerCase().trim();
  const mappings: Record<string, string> = {
    salon: 'salon',
    barber: 'salon',
    'beauty parlor': 'salon',
    spa: 'salon',
    'hair salon': 'salon',
    "men's salon": 'salon',
    restaurant: 'restaurant',
    cafe: 'restaurant',
    bistro: 'restaurant',
    food: 'restaurant',
    dhaba: 'restaurant',
    hotel: 'restaurant',
    bakery: 'bakery',
    cake: 'bakery',
    pastry: 'bakery',
    clothing: 'clothing store',
    'clothing store': 'clothing store',
    fashion: 'clothing store',
    boutique: 'clothing store',
    garments: 'clothing store',
    apparel: 'clothing store',
    electronics: 'electronics',
    'mobile shop': 'electronics',
    'computer shop': 'electronics',
    gadgets: 'electronics',
    clinic: 'clinic',
    hospital: 'clinic',
    dental: 'clinic',
    doctor: 'clinic',
    medical: 'clinic',
    pharmacy: 'clinic',
    gym: 'gym',
    fitness: 'gym',
    yoga: 'gym',
    crossfit: 'gym',
  };

  for (const [key, value] of Object.entries(mappings)) {
    if (lower.includes(key)) return value;
  }
  return 'default';
}

function pickOne(options: string[]): string {
  return options[Math.floor(Math.random() * options.length)];
}

function fillTemplate(
  template: string,
  shopName: string,
  category: string,
  keywords: string
): string {
  const cleanCategory = category.trim() || 'business';
  const cleanKeywords = keywords.trim() || cleanCategory.toLowerCase();
  return template
    .replace(/\{shop\}/g, shopName)
    .replace(/\{category\}/g, cleanCategory.toLowerCase())
    .replace(/\{keywords\}/g, cleanKeywords);
}

export function generateFallbackReviews(
  shopName: string,
  businessCategory: string,
  keywords: string
): string[] {
  const normalized = normalizeCategory(businessCategory);
  const set = categoryTemplates[normalized] || categoryTemplates.default;

  return [
    fillTemplate(pickOne(set.quality), shopName, businessCategory, keywords),
    fillTemplate(pickOne(set.service), shopName, businessCategory, keywords),
    fillTemplate(pickOne(set.punchy), shopName, businessCategory, keywords),
    fillTemplate(pickOne(set.value), shopName, businessCategory, keywords),
  ];
}
