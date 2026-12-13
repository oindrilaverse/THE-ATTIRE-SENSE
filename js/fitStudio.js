/**
 * AttireSense – Fit & Vibe Studio, AI Size Auto-Predictor, Wishlist Store & Optional Gemini Live Client
 */

const WISHLIST_STORAGE_KEY = 'attiresense_wishlist_v1';
const GEMINI_KEY_SESSION_KEY = 'attiresense_gemini_api_key';

export const FIT_STUDIO_OPTIONS = {
  bodyTypes: ['Slim', 'Athletic', 'Average', 'Curvy', 'Plus Size'],
  departments: ['All', 'Menswear', 'Womenswear', 'Indo-Western'],
  seasons: [
    { label: 'Spring / Summer', climate: 'Sunny/Hot' },
    { label: 'Monsoon / Humid', climate: 'Humid/Tropical' },
    { label: 'Autumn / Breezy', climate: 'Mild/Breezy' },
    { label: 'Winter / Cold', climate: 'Cold/Winter' },
  ],
  occasions: ['Casual', 'Office/Work', 'Date Night', 'Formal/Event', 'Party/Club'],
  styles: ['Minimalist', 'Streetwear', 'Elegant/Classic', 'Grunge/Edgy', 'Bohemian', 'Preppy'],
  undertones: [
    { name: 'Fair', hex: '#f5d0c5' },
    { name: 'Medium', hex: '#dcb897' },
    { name: 'Olive', hex: '#c59f71' },
    { name: 'Deep', hex: '#8d5524' },
    { name: 'Dark', hex: '#3d2210' },
  ],
};

export function formatHeightImperial(cm) {
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${inches}"`;
}

export function formatWeightLbs(kg) {
  return `${Math.round(kg * 2.20462)} lbs`;
}

/**
 * Predicts garment size (XS–XL) from height (cm), weight (kg), and body shape.
 */
export function predictSizeFromProfile({ heightCm = 170, weightKg = 62, bodyShape = 'Average' }) {
  const shapeOffsetMap = {
    Slim: -6,
    Athletic: 2,
    Average: 0,
    Curvy: 4,
    'Plus Size': 14,
  };
  const offset = shapeOffsetMap[bodyShape] ?? 0;
  const score = (weightKg - 45) * 0.65 + (heightCm - 155) * 0.25 + offset;

  if (score < 8) return 'XS';
  if (score < 13.5) return 'S';
  if (score < 24) return 'M';
  if (score < 34) return 'L';
  return 'XL';
}

// ── Wishlist / Saved Lookbook (localStorage) ──
export function loadWishlist() {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

export function saveWishlist(wishlistSet) {
  try {
    localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(Array.from(wishlistSet)));
  } catch {
    // Ignore storage quota restrictions
  }
}

// ── Optional Live Gemini API Mode (sessionStorage only) ──
export function getSessionGeminiKey() {
  try {
    return sessionStorage.getItem(GEMINI_KEY_SESSION_KEY) || '';
  } catch {
    return '';
  }
}

export function setSessionGeminiKey(key) {
  try {
    const trimmed = (key || '').trim();
    if (trimmed) sessionStorage.setItem(GEMINI_KEY_SESSION_KEY, trimmed);
    else sessionStorage.removeItem(GEMINI_KEY_SESSION_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

/**
 * Calls Google Gemini REST API (only when user supplies a session key) to enrich intent JSON + executive narrative.
 */
export async function callGeminiIntentEnrichment({ apiKey, query, parsedIntent }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const systemPrompt =
    'You are AttireSense AI. Given a fashion/merchandising query and baseline parsed JSON, return STRICT JSON with keys: ' +
    '{"refined_style": string, "refined_occasion": string, "editorial_summary": string (2 concise sentences)}. ' +
    'Keep output strictly valid JSON with no markdown fences.';

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `${systemPrompt}\n\nQuery: ${query}\nBaseline JSON: ${JSON.stringify(parsedIntent)}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 320,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini API returned HTTP ${res.status}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Empty Gemini response');
  return JSON.parse(rawText);
}
