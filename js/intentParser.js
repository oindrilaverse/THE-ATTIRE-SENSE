/**
 * AttireSense – Client-Side Multimodal Intent Parser
 * Converts natural language + tactile chip states + visual context into structured JSON.
 */

const KEYWORD_EXTRACTORS = {
  occasion: [
    { rx: /\b(gallery|gala|wedding|black\s?tie|formal|red\s?carpet|ceremony)\b/i, value: 'Formal/Event' },
    { rx: /\b(office|work|keynote|executive|interview|boardroom|conference|pitch)\b/i, value: 'Office/Work' },
    { rx: /\b(date|dinner|rooftop|anniversary|romantic|evening)\b/i, value: 'Date Night' },
    { rx: /\b(party|club|cocktail|nightlife|festival|concert)\b/i, value: 'Party/Club' },
    { rx: /\b(casual|weekend|brunch|errand|travel|airport|street)\b/i, value: 'Casual' },
  ],
  climate: [
    { rx: /\b(humid|tropical|monsoon|mumbai|singapore|miami|muggy)\b/i, value: 'Humid/Tropical' },
    { rx: /\b(sunny|hot|heat|summer|desert|beach|warm)\b/i, value: 'Sunny/Hot' },
    { rx: /\b(cold|winter|autumn|fall|chicago|snow|freezing|chilly)\b/i, value: 'Cold/Winter' },
    { rx: /\b(rain|rainy|wet|storm|drizzle)\b/i, value: 'Rainy' },
    { rx: /\b(mild|breezy|spring|london|temperate)\b/i, value: 'Mild/Breezy' },
  ],
  style: [
    { rx: /\b(minimalist|minimal|monochrome|clean|quiet\s?luxury|capsule)\b/i, value: 'Minimalist' },
    { rx: /\b(streetwear|cargo|utility|hoodie|oversized|sneaker|gen-z)\b/i, value: 'Streetwear' },
    { rx: /\b(edgy|grunge|leather|dark\s?denim|punk|rock)\b/i, value: 'Grunge/Edgy' },
    { rx: /\b(bohemian|boho|flowy|earthy|linen)\b/i, value: 'Bohemian' },
    { rx: /\b(preppy|collegiate|polo|blazer|oxford)\b/i, value: 'Preppy' },
    { rx: /\b(elegant|classic|tailored|sophisticated|suit|tuxedo)\b/i, value: 'Elegant/Classic' },
  ],
  skinTone: [
    { rx: /\bfair\b/i, value: 'Fair' },
    { rx: /\bmedium\b/i, value: 'Medium' },
    { rx: /\bolive\b/i, value: 'Olive' },
    { rx: /\bdeep\b/i, value: 'Deep' },
    { rx: /\bdark\b/i, value: 'Dark' },
  ],
  bodyShape: [
    { rx: /\bslim\b/i, value: 'Slim' },
    { rx: /\bathletic\b/i, value: 'Athletic' },
    { rx: /\bcurvy\b/i, value: 'Curvy' },
    { rx: /\bplus\s?size\b/i, value: 'Plus Size' },
    { rx: /\baverage\b/i, value: 'Average' },
  ],
  environment: [
    { rx: /\b(rooftop|outdoor|garden|beach|street|park|open-air)\b/i, value: 'Outdoor' },
    { rx: /\b(indoor|gallery|office|keynote|restaurant|hotel|studio)\b/i, value: 'Indoor' },
  ],
};

function matchFirst(text, rules, fallback) {
  if (!text) return fallback;
  for (const rule of rules) {
    if (rule.rx.test(text)) return rule.value;
  }
  return fallback;
}

function extractMatchedTerms(text) {
  if (!text) return [];
  const terms = new Set();
  const candidates = text.toLowerCase().match(/[a-z0-9$-]{3,}/g) || [];
  const signalWords = [
    'minimalist', 'linen', 'tailoring', 'tailored', 'monochrome', 'leather', 'denim',
    'wool', 'cashmere', 'silk', 'cotton', 'capsule', 'luxury', 'streetwear', 'utility',
    'cargo', 'resort', 'outerwear', 'womenswear', 'menswear', 'gen-z', 'humid', 'autumn',
    'gallery', 'keynote', 'rooftop', 'date', 'olive', 'gold', 'sustainable', 'margin',
  ];
  for (const word of candidates) {
    if (signalWords.includes(word)) terms.add(word);
  }
  return Array.from(terms).slice(0, 8);
}

function inferBudgetFromText(text, fallback) {
  if (!text) return fallback;
  const match = text.match(/\$\s?(\d{2,4})/);
  if (!match) return fallback;
  const num = Number(match[1]);
  if (num < 150) return 'Under $150';
  if (num <= 350) return '$150–$350';
  if (num <= 750) return '$350–$750';
  return 'Luxury ($750+)';
}

function rgbToHex(r, g, b) {
  const toHex = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

/**
 * Extract dominant color, tone temperature, and dimensions from an uploaded garment/moodboard image.
 */
export function analyzeImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please upload a valid image file (PNG, JPG, WebP).'));
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const size = 24;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let count = 0;

        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 32) continue;
          rSum += data[i];
          gSum += data[i + 1];
          bSum += data[i + 2];
          count += 1;
        }

        const r = count ? rSum / count : 128;
        const g = count ? gSum / count : 128;
        const b = count ? bSum / count : 128;
        const dominantHex = rgbToHex(r, g, b);
        const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const warmthDiff = r - b;

        const temperature = warmthDiff > 18 ? 'Warm' : warmthDiff < -18 ? 'Cool' : 'Neutral';
        const brightness = luminance < 0.35 ? 'Deep/Dark' : luminance > 0.7 ? 'Light/Airy' : 'Balanced Midtone';

        resolve({
          previewUrl,
          visualContext: {
            hasImage: true,
            fileName: file.name,
            dimensions: `${img.naturalWidth}×${img.naturalHeight}`,
            dominantHex,
            temperature,
            brightness,
          },
        });
      } catch (err) {
        resolve({
          previewUrl,
          visualContext: {
            hasImage: true,
            fileName: file.name,
            dimensions: `${img.naturalWidth}×${img.naturalHeight}`,
            dominantHex: '#607EA2',
            temperature: 'Neutral',
            brightness: 'Balanced Midtone',
          },
        });
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(previewUrl);
      reject(new Error('Could not decode the selected image.'));
    };
    img.src = previewUrl;
  });
}

/**
 * Parse natural language input + active chips + visual attachment into a structured JSON object.
 */
export function parseCommandIntent({ personaId, query, chipState, visualContext, fitProfile = null }) {
  const cleanQuery = (query || '').trim();
  const safeVisual = visualContext?.hasImage
    ? { ...visualContext }
    : { hasImage: false, fileName: null, dimensions: null, dominantHex: null, temperature: null, brightness: null };

  const detectedKeywords = extractMatchedTerms(cleanQuery);

  if (personaId === 'merchant') {
    const categoryFocus = /\bouterwear|coat|jacket\b/i.test(cleanQuery)
      ? 'Outerwear & Layering'
      : /\btailoring|suit|linen|blazer\b/i.test(cleanQuery)
      ? 'Tailoring & Resort Separates'
      : /\bstreetwear|cargo|utility|hoodie\b/i.test(cleanQuery)
      ? 'Modular Streetwear & Utility'
      : 'Core Ready-to-Wear Capsule';

    const targetDemographic = /\bwomen|womenswear\b/i.test(cleanQuery)
      ? 'Womenswear'
      : /\bmen|menswear\b/i.test(cleanQuery)
      ? 'Menswear'
      : /\bgen-?z\b/i.test(cleanQuery)
      ? 'Gen-Z / Youth Crossover'
      : 'Gender-Inclusive Contemporary';

    const fabricationSignals = [];
    if (/linen/i.test(cleanQuery)) fabricationSignals.push('European Flax Linen');
    if (/wool/i.test(cleanQuery)) fabricationSignals.push('Merino / Virgin Wool');
    if (/cashmere/i.test(cleanQuery)) fabricationSignals.push('Cashmere Blend');
    if (/cotton|denim/i.test(cleanQuery)) fabricationSignals.push('Organic Cotton / Raw Twill');
    if (fabricationSignals.length === 0) fabricationSignals.push('Season-Aligned Technical & Natural Blends');

    return {
      mode: 'merchant_intelligence',
      timestamp: new Date().toISOString(),
      intent: {
        raw_query: cleanQuery || 'Visual moodboard assortment analysis',
        category_focus: categoryFocus,
        target_demographic: targetDemographic,
        fabrication_signals: fabricationSignals,
        detected_keywords: detectedKeywords,
      },
      constraints: {
        target_season: chipState.season || 'SS27',
        price_tier: chipState.priceTier || 'Contemporary',
        margin_target: chipState.marginTarget || '65%+ GM',
        assortment_gap_check: Boolean(chipState.assortmentGap),
      },
      visual_context: safeVisual,
    };
  }

  // Shopper Copilot (B2C)
  const inferredOccasion = matchFirst(cleanQuery, KEYWORD_EXTRACTORS.occasion, chipState.occasion || 'Date Night');
  const inferredClimate = matchFirst(cleanQuery, KEYWORD_EXTRACTORS.climate, chipState.climate || 'Mild/Breezy');
  const inferredStyle =
    fitProfile?.stylePreference && fitProfile.stylePreference !== 'Auto'
      ? matchFirst(cleanQuery, KEYWORD_EXTRACTORS.style, fitProfile.stylePreference)
      : matchFirst(cleanQuery, KEYWORD_EXTRACTORS.style, 'Elegant/Classic');
  const inferredEnvironment = matchFirst(cleanQuery, KEYWORD_EXTRACTORS.environment, 'Outdoor');

  const resolvedSkinTone =
    fitProfile?.undertone
      ? fitProfile.undertone
      : chipState.skinTone && chipState.skinTone !== 'Auto-Detect'
      ? chipState.skinTone
      : matchFirst(
          cleanQuery,
          KEYWORD_EXTRACTORS.skinTone,
          safeVisual.temperature === 'Warm' ? 'Olive' : safeVisual.temperature === 'Cool' ? 'Fair' : 'Medium'
        );

  const resolvedBodyShape =
    fitProfile?.bodyShape
      ? fitProfile.bodyShape
      : chipState.bodyShape && chipState.bodyShape !== 'Auto-Detect'
      ? chipState.bodyShape
      : matchFirst(cleanQuery, KEYWORD_EXTRACTORS.bodyShape, 'Average');

  const budgetCeiling = inferBudgetFromText(cleanQuery, chipState.budget || '$150–$350');

  return {
    mode: 'shopper_copilot',
    timestamp: new Date().toISOString(),
    intent: {
      raw_query: cleanQuery || 'Visual garment styling analysis',
      inferred_occasion: chipState.occasion || inferredOccasion,
      inferred_style: inferredStyle,
      inferred_environment: inferredEnvironment,
      skin_tone: resolvedSkinTone,
      body_frame: resolvedBodyShape,
      department_focus: fitProfile?.department || 'All',
      detected_keywords: detectedKeywords,
    },
    fit_profile: {
      height_cm: fitProfile?.heightCm || 170,
      weight_kg: fitProfile?.weightKg || 62,
      body_shape: resolvedBodyShape,
      predicted_size: fitProfile?.predictedSize || 'M',
    },
    constraints: {
      occasion: chipState.occasion || inferredOccasion,
      climate_humidity: chipState.climate || inferredClimate,
      budget_ceiling: budgetCeiling,
      capsule_rewearability: Boolean(chipState.capsule),
    },
    visual_context: safeVisual,
  };
}
