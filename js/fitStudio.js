/**
 * AttireSense – Fit & Vibe Studio, Shared Profile Persistence, Open-Meteo Live Weather & Wishlist
 */

const WISHLIST_STORAGE_KEY = 'attiresense_wishlist_v1';
const FIT_PROFILE_STORAGE_KEY = 'attiresense_fit_profile_v1';
const GEMINI_KEY_SESSION_KEY = 'attiresense_gemini_api_key';

export const DEFAULT_FIT_PROFILE = {
  heightCm: 170,
  weightKg: 62,
  bodyShape: 'Average',
  department: 'All',
  seasonLabel: 'Monsoon / Humid',
  climate: 'Humid/Tropical',
  occasion: 'Formal/Event',
  stylePreference: 'Elegant/Classic',
  undertone: 'Olive',
  predictedSize: 'M',
  locationCity: 'Mumbai',
  liveWeather: null,
};

export const FIT_STUDIO_OPTIONS = {
  bodyTypes: ['Slim', 'Athletic', 'Average', 'Curvy', 'Plus Size'],
  departments: ['All', 'Sarees & Drapes', 'Indo-Western', 'Royal Tailoring', 'Footwear & Accessories'],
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

export function loadFitProfile() {
  try {
    const raw = localStorage.getItem(FIT_PROFILE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const merged = { ...DEFAULT_FIT_PROFILE, ...parsed };
    merged.predictedSize = predictSizeFromProfile(merged);
    return merged;
  } catch {
    return { ...DEFAULT_FIT_PROFILE };
  }
}

export function saveFitProfile(profile) {
  try {
    localStorage.setItem(FIT_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage restrictions
  }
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
    // Ignore storage restrictions
  }
}

export function toggleWishlistCode(skuCode) {
  const set = loadWishlist();
  let saved = false;
  if (set.has(skuCode)) {
    set.delete(skuCode);
    saved = false;
  } else {
    set.add(skuCode);
    saved = true;
  }
  saveWishlist(set);
  return { saved, wishlistSet: set };
}

// ── Timeout-Safe Fetch Helper ──
async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('Request timed out');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// ── Live Weather via Open-Meteo (Free, No API Key Required) ──
function classifyWeatherTelemetry(tempC, humidityPct, weatherCode = 0) {
  let conditionLabel = 'Clear & Temperate';
  let climateTag = 'Mild/Breezy';
  let seasonLabel = 'Autumn / Breezy';

  if (weatherCode >= 51 && weatherCode <= 99) {
    conditionLabel = 'Rain & Showers';
    climateTag = 'Rainy';
    seasonLabel = 'Monsoon / Humid';
  } else if (tempC >= 26 && humidityPct >= 62) {
    conditionLabel = 'Warm & Humid';
    climateTag = 'Humid/Tropical';
    seasonLabel = 'Monsoon / Humid';
  } else if (tempC >= 28) {
    conditionLabel = 'Sunny & Warm';
    climateTag = 'Sunny/Hot';
    seasonLabel = 'Spring / Summer';
  } else if (tempC <= 16) {
    conditionLabel = 'Crisp & Cool';
    climateTag = 'Cold/Winter';
    seasonLabel = 'Winter / Cold';
  }

  return { conditionLabel, climateTag, seasonLabel };
}

export async function fetchLiveWeatherByCoords(latitude, longitude, label = 'Current Location') {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
    latitude
  )}&longitude=${encodeURIComponent(
    longitude
  )}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code`;

  const res = await fetchWithTimeout(url, {}, 8000);
  if (!res.ok) throw new Error(`Weather service returned HTTP ${res.status}`);
  const data = await res.json();
  const current = data?.current;
  if (!current) throw new Error('Weather data unavailable');

  const tempC = Math.round(current.temperature_2m);
  const humidityPct = Math.round(current.relative_humidity_2m);
  const apparentC = Math.round(current.apparent_temperature ?? tempC);
  const { conditionLabel, climateTag, seasonLabel } = classifyWeatherTelemetry(
    tempC,
    humidityPct,
    current.weather_code
  );

  return {
    city: label,
    tempC,
    humidityPct,
    apparentC,
    conditionLabel,
    climateTag,
    seasonLabel,
    fetchedAt: new Date().toISOString(),
  };
}

export async function fetchLiveWeatherByCity(cityName) {
  const trimmed = (cityName || '').trim();
  if (!trimmed) throw new Error('Enter a city name first.');

  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    trimmed
  )}&count=1&language=en&format=json`;
  const geoRes = await fetchWithTimeout(geoUrl, {}, 8000);
  if (!geoRes.ok) throw new Error('Could not resolve city coordinates.');
  const geoData = await geoRes.json();
  const hit = geoData?.results?.[0];
  if (!hit) throw new Error(`City "${trimmed}" not found.`);

  const displayLabel = [hit.name, hit.country_code].filter(Boolean).join(', ');
  return fetchLiveWeatherByCoords(hit.latitude, hit.longitude, displayLabel);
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

export async function callGeminiIntentEnrichment({ apiKey, query, parsedIntent }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const systemPrompt =
    'You are AttireSense AI. Given a fashion query and baseline parsed JSON, return STRICT JSON with keys: ' +
    '{"refined_style": string, "refined_occasion": string, "editorial_summary": string (2 concise sentences)}. ' +
    'Keep output strictly valid JSON with no markdown fences.';

  const res = await fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${systemPrompt}\n\nQuery: ${query}\nBaseline JSON: ${JSON.stringify(parsedIntent)}` }],
          },
        ],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 320,
          responseMimeType: 'application/json',
        },
      }),
    },
    10000
  );

  if (!res.ok) throw new Error(`Gemini API returned HTTP ${res.status}`);
  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Empty Gemini response');
  const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  return JSON.parse(cleaned);
}
