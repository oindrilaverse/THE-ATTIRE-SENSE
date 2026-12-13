/**
 * AttireSense – Fashion Intelligence Report & Hybrid Retrieval Engine
 * Combines semantic intent + visual color harmony retrieval over the 24-SKU catalog,
 * real-catalog B2B gap analytics, and interactive e-commerce card rendering.
 */

import { PRODUCT_CATALOG, PRODUCT_FALLBACK_IMAGE, computeVisualColorHarmony } from './catalog.js';

const shopperLogic = {
  outfitType: (occasion, style, weather) => {
    let base = '';
    if (occasion === 'Office/Work') {
      if (style === 'Minimalist') base = 'A sleek, monochromatic tailored suit or a structured midi dress.';
      else if (style === 'Streetwear') base = 'A smart-casual blazer paired with relaxed-fit trousers and clean, minimalist sneakers.';
      else base = 'Classic tailored trousers paired with a refined collared blouse or crisp shirt.';
    } else if (occasion === 'Date Night') {
      if (style === 'Elegant/Classic') base = 'Sophisticated evening attire featuring subtle, luxurious details.';
      else if (style === 'Grunge/Edgy') base = 'Dark denim or leather bottoms paired with a moody, textured top and a statement jacket.';
      else base = 'A chic, effortlessly stylish outfit with a focal statement piece to draw attention.';
    } else if (occasion === 'Casual') {
      if (style === 'Bohemian') base = 'Flowy, relaxed garments with earthy textures and layered lightweight accessories.';
      else if (style === 'Streetwear') base = 'An oversized graphic piece with versatile cargo bottoms and chunky footwear.';
      else base = 'A well-fitted premium cotton t-shirt with quality denim and versatile footwear.';
    } else if (occasion === 'Formal/Event') {
      base = 'A beautifully tailored tuxedo, sharp linen suiting, or a stunning evening gown exuding timeless elegance.';
    } else if (occasion === 'Party/Club') {
      base = 'A bold, stylish ensemble incorporating dynamic textures—like silk, subtle sequins, or faux leather—that catches the light.';
    } else {
      base = 'A versatile, balanced outfit that leans into your personal aesthetic.';
    }

    if (weather === 'Cold/Winter') {
      return base + ' Layered exquisitely with a structured topcoat or sophisticated trench.';
    }
    if (weather === 'Humid/Tropical') {
      return base + ' Constructed with unlined tailoring and breathable drape for high-humidity comfort.';
    }
    return base;
  },

  colorData: (skinTone, occasion, visualContext) => {
    const palettes = {
      Fair: {
        names: 'Navy blue, Emerald green, Deep burgundy, Pastel pink, Charcoal',
        hexes: ['#1A2421', '#50C878', '#800020', '#FFD1DC', '#36454F'],
        cnames: ['Navy', 'Emerald', 'Burgundy', 'Pastel Pink', 'Charcoal'],
      },
      Medium: {
        names: 'Earthy tones, Olive green, Warm mustard, Rich mocha, Cream',
        hexes: ['#A0522D', '#556B2F', '#E1AD01', '#5C4033', '#FFFDD0'],
        cnames: ['Terracotta', 'Olive', 'Mustard', 'Mocha', 'Cream'],
      },
      Olive: {
        names: 'Metallic gold, Rust, Deep lavender, Off-white, Forest green',
        hexes: ['#C9A227', '#B7410E', '#7B68EE', '#FAF9F6', '#228B22'],
        cnames: ['Gold', 'Rust', 'Lavender', 'Off-white', 'Forest'],
      },
      Deep: {
        names: 'Jewel tones, Sapphire blue, Ruby red, Crisp white, Bright indigo',
        hexes: ['#0F52BA', '#E0115F', '#FFFFFF', '#FFD700', '#4B0082'],
        cnames: ['Sapphire', 'Ruby', 'White', 'Yellow', 'Indigo'],
      },
      Dark: {
        names: 'Bold primary tones, Cobalt, Pure white, Fuchsia, Gold accents',
        hexes: ['#0000CD', '#FFFFFF', '#AEC6CF', '#FF00FF', '#CFB53B'],
        cnames: ['Cobalt', 'Pure White', 'Pastel Blue', 'Fuchsia', 'Gold'],
      },
    };

    const base = palettes[skinTone] || {
      names: 'Black, White, Soft grey, Deep navy',
      hexes: ['#000000', '#FFFFFF', '#808080', '#000080'],
      cnames: ['Black', 'White', 'Grey', 'Navy'],
    };

    let result = {
      names: base.names,
      hexes: [...base.hexes],
      cnames: [...base.cnames],
    };

    if (occasion === 'Formal/Event') {
      result = {
        names: 'Classic Black and White, muted sophisticated tones with a metallic accent',
        hexes: ['#000000', '#FFFFFF', '#2E2D2B', base.hexes[0], base.hexes[1]],
        cnames: ['Obsidian Black', 'Pure White', 'Charcoal', base.cnames[0], base.cnames[1]],
      };
    }

    if (visualContext?.hasImage && visualContext.dominantHex) {
      result.hexes[result.hexes.length - 1] = visualContext.dominantHex;
      result.cnames[result.cnames.length - 1] = `Anchor (${visualContext.dominantHex})`;
      result.names = `${result.names} — anchored around uploaded piece (${visualContext.dominantHex})`;
    }

    return result;
  },

  fabric: (weather, environment) => {
    if (weather === 'Sunny/Hot') {
      return environment === 'Outdoor'
        ? 'Lightweight, highly breathable fabrics like Linen, Seersucker, and crisp Cotton to keep you flawlessly cool under the sun.'
        : 'Breathable cotton and light blends to maintain comfort indoors.';
    }
    if (weather === 'Humid/Tropical') {
      return 'Moisture-wicking high-twist Linen, Tencel/Lyocell, and airy open-weave Cotton that prevent clinging in high humidity.';
    }
    if (weather === 'Mild/Breezy') {
      return 'Versatile and transitional materials like raw Denim, lightweight Wool, or elegant Silk layers.';
    }
    if (weather === 'Cold/Winter') {
      return 'Luxurious insulating layers: heavy Wool, Cashmere blends, structured Tweed, or tasteful down layers.';
    }
    if (weather === 'Rainy') {
      return 'High-performance water-resistant synthetics, treated Cotton, and sleek protective layers.';
    }
    return 'Comfortable, seasonless blends optimized for elegance.';
  },

  stylingTips: (bodyShape, capsuleRewear, budgetCeiling) => {
    let tip = '';
    switch (bodyShape) {
      case 'Slim':
        tip = 'Incorporate strategic layering to add depth and dimension. Structured jackets can subtly enhance your frame.';
        break;
      case 'Athletic':
        tip = 'Opt for tailored fits that gently highlight your physique while avoiding overly rigid or boxy cuts.';
        break;
      case 'Curvy':
        tip = 'Highlight your silhouette with elegant belts or tailored garments. Choose fabrics that drape beautifully rather than clinging excessively.';
        break;
      case 'Plus Size':
        tip = 'Structured pieces provide a sharp, confident silhouette. Consider monochromatic layers, which naturally elongate your frame.';
        break;
      default:
        tip = 'Your versatile proportions allow for experimenting with contrasting fits—try pairing a slim top with a relaxed bottom.';
    }

    if (capsuleRewear) {
      tip += ' Capsule priority: choose modular separates that remix across at least 4 distinct weekly outfits.';
    }
    if (budgetCeiling) {
      tip += ` Budget allocation (${budgetCeiling}): invest 60% in outerwear/footwear and 40% in crisp foundational layers.`;
    }
    return tip;
  },

  occasionAdvice: (occasion, visualContext) => {
    let advice = '';
    switch (occasion) {
      case 'Casual':
        advice = 'Keep your aesthetic effortless but intentional. Focus on the crisp fit of your basics rather than over-accessorizing.';
        break;
      case 'Office/Work':
        advice = 'Prioritize impeccable neatness. Ensure garments are perfectly pressed and footwear is polished for a distinct professional edge.';
        break;
      case 'Date Night':
        advice = 'Showcase your personality through subtle, memorable details—like a signature scent, a luxury watch, or exquisite jewelry.';
        break;
      case 'Formal/Event':
        advice = 'Adhere strictly to event dress codes but perfect the tailoring. A flawless fit is the ultimate hallmark of luxury.';
        break;
      case 'Party/Club':
        advice = 'Blend sharp style with comfort. Ensure your outfit allows freedom of movement so you remain confident throughout the night.';
        break;
      default:
        advice = 'Dress appropriately for the setting while maintaining a touch of your signature style.';
    }

    if (visualContext?.hasImage) {
      advice += ` Visual pairing note: harmonize accessories with your uploaded ${visualContext.temperature.toLowerCase()}-toned garment (${visualContext.dominantHex}).`;
    }
    return advice;
  },
};

function getBudgetMaxPerItem(budgetCeiling) {
  switch (budgetCeiling) {
    case 'Under $150':
      return 125;
    case '$150–$350':
      return 225;
    case '$350–$750':
      return 340;
    default:
      return 650;
  }
}

function scoreSkuForShopper(sku, parsed) {
  const { intent, constraints, visual_context: visual } = parsed;
  const queryLower = (intent.raw_query || '').toLowerCase();
  let score = 46;
  const reasons = [];

  if (sku.occasions.includes(constraints.occasion)) {
    score += 18;
  }
  if (sku.climates.includes(constraints.climate_humidity)) {
    score += 14;
    reasons.push(`${sku.fabrics[0]} suited for ${constraints.climate_humidity.toLowerCase()}`);
  } else {
    reasons.push(`${sku.fabrics[0]} layered versatility`);
  }

  if (sku.styles.includes(intent.inferred_style)) {
    score += 9;
  }

  const maxItemPrice = getBudgetMaxPerItem(constraints.budget_ceiling);
  if (sku.price <= maxItemPrice) {
    score += 6;
  } else {
    score -= 10;
  }

  // Semantic keyword boosts from raw query
  const searchable = `${sku.title} ${sku.department} ${sku.category} ${sku.fabrics.join(' ')} ${sku.fitNote}`.toLowerCase();
  const queryTokens = queryLower.split(/[^a-z0-9-]+/).filter((w) => w.length >= 4);
  let keywordHits = 0;
  for (const token of queryTokens) {
    if (searchable.includes(token)) keywordHits += 1;
  }
  score += Math.min(10, keywordHits * 4);

  if (/\bindo[-\s]?western|jaipur|bandhgala|khadi|kurta|festive|wedding\b/i.test(queryLower) && sku.department === 'Indo-Western') {
    score += 14;
  }
  if (/\bwomen|womenswear|slip|blazer|mule\b/i.test(queryLower) && sku.department === 'Womenswear') {
    score += 8;
  }
  if (/\bmen|menswear|overshirt|loafer\b/i.test(queryLower) && sku.department === 'Menswear') {
    score += 8;
  }

  if (intent.department_focus && intent.department_focus !== 'All') {
    if (sku.department === intent.department_focus) score += 16;
    else if (sku.department === 'Accessories') score += 4;
    else score -= 8;
  }

  if (visual?.hasImage && visual.dominantHex) {
    const harmony = computeVisualColorHarmony(visual.dominantHex, sku.colorHex);
    score += Math.round(harmony * 10);
    reasons.unshift(`pairs with your ${visual.dominantHex} upload`);
  } else if (constraints.capsule_rewearability && sku.occasions.length >= 3) {
    score += 5;
    reasons.push('high capsule re-wearability');
  }

  const clampedScore = Math.max(82, Math.min(98, score));
  return {
    skuObj: sku,
    matchScore: clampedScore,
    rationale: `${clampedScore}% Match · ${reasons.slice(0, 2).join(' · ')}`,
  };
}

function retrieveShopperCapsuleSkus(parsed, overrideSkus = null) {
  if (Array.isArray(overrideSkus) && overrideSkus.length > 0) {
    const mapped = overrideSkus.map((sku, idx) => ({
      skuObj: sku,
      matchScore: Math.max(91, 97 - idx * 2),
      rationale: `${Math.max(91, 97 - idx * 2)}% Match · Merchant-published ${sku.seasons[0]} ${sku.priceTier} hero (${sku.fabrics[0]})`,
    }));
    const rest = PRODUCT_CATALOG.filter((s) => !overrideSkus.some((o) => o.sku === s.sku)).map((s) =>
      scoreSkuForShopper(s, parsed)
    );
    return {
      bundleSkus: mapped,
      allRankedSkus: [...mapped, ...rest],
    };
  }

  const ranked = PRODUCT_CATALOG.map((sku) => scoreSkuForShopper(sku, parsed)).sort(
    (a, b) => b.matchScore - a.matchScore
  );

  // Pick up to 4 diverse categories so the user gets a complete outfit look
  const selected = [];
  const usedCategories = new Set();

  for (const entry of ranked) {
    if (selected.length >= 4) break;
    const catGroup =
      entry.skuObj.category === 'Dresses & Sets' || entry.skuObj.category === 'Outerwear'
        ? 'PrimaryOrLayer'
        : entry.skuObj.category;
    if (!usedCategories.has(catGroup)) {
      selected.push(entry);
      usedCategories.add(catGroup);
    }
  }

  for (const entry of ranked) {
    if (selected.length >= 4) break;
    if (!selected.some((s) => s.skuObj.sku === entry.skuObj.sku)) {
      selected.push(entry);
    }
  }

  return {
    bundleSkus: selected,
    allRankedSkus: ranked,
  };
}

function buildShopperCapsule(parsed, overrideSkus = null) {
  const { constraints, fit_profile: fitProfile } = parsed;
  const { bundleSkus, allRankedSkus } = retrieveShopperCapsuleSkus(parsed, overrideSkus);
  const rawTotal = bundleSkus.reduce((sum, item) => sum + item.skuObj.price, 0);
  const bundleTotal = Math.round(rawTotal * 0.85);
  const heightCm = fitProfile?.height_cm || 170;
  const weightKg = fitProfile?.weight_kg || 62;
  const predictedSize = fitProfile?.predicted_size || 'M';

  return {
    type: 'capsule',
    kicker: overrideSkus
      ? 'Published Storefront Capsule · Live 24-SKU Catalog'
      : 'Hybrid Semantic & Visual Retrieval · Live 24-SKU Catalog',
    title: 'Shop the Look: Agentic Capsule',
    summaryLabel: `Capsule Total: <strong>$${rawTotal}</strong> → <strong>$${bundleTotal}</strong> w/ 15% Bundle`,
    fitBadgeText: `Recommended for your ${heightCm}cm / ${weightKg}kg profile · Size ${predictedSize}`,
    predictedSize,
    rawTotal,
    bundleTotal,
    skus: bundleSkus,
    allRankedSkus,
  };
}

function buildMerchantGapMatrix(parsed) {
  const { intent, constraints } = parsed;
  const season = constraints.target_season;
  const tier = constraints.price_tier;
  const margin = constraints.margin_target;
  const isGapActive = constraints.assortment_gap_check;
  const queryLower = (intent.raw_query || '').toLowerCase();

  // Retrieve real catalog slices matching season / price tier / query
  let matchedSkus = PRODUCT_CATALOG.filter(
    (s) => s.seasons.includes(season) || s.priceTier === tier
  );
  if (matchedSkus.length < 4) matchedSkus = [...PRODUCT_CATALOG];

  const scoredFeatured = [...matchedSkus]
    .sort((a, b) => {
      let scoreA = (a.seasons.includes(season) ? 20 : 0) + (a.priceTier === tier ? 15 : 0) + a.marginPct * 0.25;
      let scoreB = (b.seasons.includes(season) ? 20 : 0) + (b.priceTier === tier ? 15 : 0) + b.marginPct * 0.25;
      if (/\blinen\b/i.test(queryLower)) {
        if (a.fabrics.join(' ').toLowerCase().includes('linen')) scoreA += 18;
        if (b.fabrics.join(' ').toLowerCase().includes('linen')) scoreB += 18;
      }
      if (/\bwool|cashmere|outerwear\b/i.test(queryLower)) {
        if (a.category === 'Outerwear') scoreA += 18;
        if (b.category === 'Outerwear') scoreB += 18;
      }
      if (/\bstreetwear|cargo|utility\b/i.test(queryLower)) {
        if (a.styles.includes('Streetwear')) scoreA += 18;
        if (b.styles.includes('Streetwear')) scoreB += 18;
      }
      return scoreB - scoreA;
    })
    .slice(0, 4);

  const avgMargin = (
    matchedSkus.reduce((sum, s) => sum + s.marginPct, 0) / matchedSkus.length
  ).toFixed(1);
  const totalUnits = matchedSkus.reduce((sum, s) => sum + s.stockCount, 0);
  const lowStockList = matchedSkus.filter((s) => s.stockCount <= 7);

  // Real department distribution across full catalog
  const deptCounts = PRODUCT_CATALOG.reduce((acc, s) => {
    acc[s.department] = (acc[s.department] || 0) + 1;
    return acc;
  }, {});
  const underIndexedDept = Object.entries(deptCounts).sort((a, b) => a[1] - b[1])[0]?.[0] || 'Indo-Western';

  const kpis = [
    {
      label: 'Catalog Margin Forecast',
      value: `${avgMargin}% Avg GM`,
      highlight: true,
      sub: `Across ${matchedSkus.length} ${season} / ${tier} catalog SKUs (Target: ${margin})`,
    },
    {
      label: 'Active Stock Telemetry',
      value: `${totalUnits} Units · ${lowStockList.length} Low`,
      highlight: false,
      sub:
        lowStockList.length > 0
          ? `Reorder alert: ${lowStockList.slice(0, 2).map((s) => s.sku).join(', ')} (≤7 units)`
          : 'Healthy depth across all matched SKUs',
    },
    {
      label: 'Trend Velocity',
      value: season === 'SS27' || season === "Resort '27" ? '+34% YoY Pull' : '+26% YoY Pull',
      highlight: true,
      sub: `${intent.category_focus} demand acceleration in coastal & urban doors`,
    },
    {
      label: 'Assortment Gap Signal',
      value: isGapActive ? `${underIndexedDept} Gap` : 'Baseline Lock',
      highlight: false,
      sub: isGapActive
        ? `Smallest catalog share (${deptCounts[underIndexedDept]}/24 SKUs) — high white-space ROI`
        : 'Focusing on core SKU replenishment depth',
    },
  ];

  const categoryTotals = matchedSkus.reduce((acc, s) => {
    acc[s.category] = (acc[s.category] || 0) + s.stockCount;
    return acc;
  }, {});
  const pct = (cat) => `${Math.round(((categoryTotals[cat] || 0) / Math.max(1, totalUnits)) * 100)}% Stock`;

  const shifts = [
    {
      category: `${intent.category_focus} (Tops & Outerwear)`,
      currentMix: pct('Tops'),
      recommendedShift: '+18% Units',
      direction: 'up',
      rationale: `Replenish high-margin ${season} heroes (${scoredFeatured[0]?.sku}) ahead of peak sell-through`,
    },
    {
      category: `${underIndexedDept} & Cross-Over Bottoms`,
      currentMix: pct('Bottoms'),
      recommendedShift: isGapActive ? '+14% Units' : '+6% Units',
      direction: 'up',
      rationale: `Closes low-stock gap (${lowStockList[0]?.sku || 'AT-IW-303'}) with ${avgMargin}% blended GM`,
    },
    {
      category: 'High-Margin Accessories (Watch / Leather / Gold)',
      currentMix: pct('Accessories'),
      recommendedShift: 'Hold + Bundle',
      direction: 'hold',
      rationale: 'Anchors 15% Complete-Capsule attach rate at 76%–82% gross margin',
    },
    {
      category: 'Slow-Turn Seasonal Novelties',
      currentMix: pct('Dresses & Sets'),
      recommendedShift: '-12% Units',
      direction: 'down',
      rationale: `Shifts OTB capital toward ${tier} core silhouettes with lower markdown exposure`,
    },
  ];

  return {
    type: 'gapMatrix',
    kicker: 'Merchant Intelligence · Live Catalog Telemetry & OTB Matrix',
    title: 'Demand & Assortment Gap Matrix',
    summaryLabel: `${season} · ${tier} · <strong>${avgMargin}% Realized GM</strong>`,
    kpis,
    shifts,
    featuredSkus: scoredFeatured,
  };
}

function synthesizeShopperReport(parsed, overrideSkus = null) {
  const { intent, constraints, visual_context: visual } = parsed;
  const paletteObj = shopperLogic.colorData(intent.skin_tone, constraints.occasion, visual);

  const visualClause = visual.hasImage
    ? ` Anchored to your uploaded reference (<strong>${visual.dominantHex}</strong>, ${visual.temperature.toLowerCase()} undertone),`
    : '';

  const capsuleClause = constraints.capsule_rewearability
    ? ' Engineered for high <strong>capsule re-wearability</strong> across work and weekend rotations.'
    : '';

  const geminiSummary = parsed.gemini_enrichment?.editorial_summary
    ? `${parsed.gemini_enrichment.editorial_summary.replace(/</g, '&lt;')} `
    : '';

  const paragraphHtml = `${geminiSummary}For your upcoming <strong>${constraints.occasion.toLowerCase()}</strong> ${intent.inferred_environment.toLowerCase()} setting in <strong>${constraints.climate_humidity.toLowerCase()}</strong> conditions, we curated a <strong>${intent.inferred_style.toLowerCase()}</strong> ensemble tailored to your <strong>${intent.body_frame.toLowerCase()}</strong> frame (${parsed.fit_profile?.height_cm || 170}cm / ${parsed.fit_profile?.weight_kg || 62}kg · Size <strong>${parsed.fit_profile?.predicted_size || 'M'}</strong>) and <strong>${intent.skin_tone.toLowerCase()}</strong> complexion.${visualClause} Targeted within <strong>${constraints.budget_ceiling}</strong>.${capsuleClause}`;

  return {
    mode: 'shopper_copilot',
    title: 'The Curated Look',
    breakdownTitle: 'Style Breakdown',
    paletteTitle: 'Color Palette',
    paragraphHtml,
    rows: [
      { label: 'Recommended Outfit', value: shopperLogic.outfitType(constraints.occasion, intent.inferred_style, constraints.climate_humidity) },
      { label: 'Suitable Colors', value: paletteObj.names },
      { label: 'Fabric Suggestions', value: shopperLogic.fabric(constraints.climate_humidity, intent.inferred_environment) },
      { label: 'Styling Tips', value: shopperLogic.stylingTips(intent.body_frame, constraints.capsule_rewearability, constraints.budget_ceiling) },
      { label: 'Occasion Advice', value: shopperLogic.occasionAdvice(constraints.occasion, visual) },
    ],
    palette: paletteObj,
    adaptiveSection: buildShopperCapsule(parsed, overrideSkus),
  };
}

function synthesizeMerchantReport(parsed) {
  const { intent, constraints, visual_context: visual } = parsed;
  const season = constraints.target_season;
  const tier = constraints.price_tier;
  const margin = constraints.margin_target;

  const seasonalPalettes = {
    SS27: {
      names: 'Sun-bleached Ecru, Mediterranean Olive, Coastal Slate, Terracotta Clay, Warm Gold',
      hexes: ['#F3EFE6', '#556B2F', '#607EA2', '#B85D43', '#C9A227'],
      cnames: ['Ecru', 'Olive', 'Coastal Slate', 'Terracotta', 'Gold'],
    },
    'FW26/27': {
      names: 'Obsidian Ink, Espresso Umber, Deep Aubergine, Brushed Pewter, Champagne Silk',
      hexes: ['#0E141C', '#4B3621', '#341B6E', '#8791AC', '#BDB3A3'],
      cnames: ['Obsidian', 'Espresso', 'Aubergine', 'Pewter', 'Champagne'],
    },
    "Resort '27": {
      names: 'Salt Linen, Seafoam Sage, Sunset Ochre, Indigo Wash, Antique Gold',
      hexes: ['#FAF9F6', '#7A9A8B', '#D48C2A', '#243B55', '#C9A227'],
      cnames: ['Salt Linen', 'Seafoam', 'Ochre', 'Indigo', 'Gold'],
    },
    'Holiday Capsule': {
      names: 'Midnight Velvet, Crimson Garnet, Metallic Gold, Bone Ivory, Steel Blue',
      hexes: ['#121624', '#800020', '#C9A227', '#F4F1EA', '#607EA2'],
      cnames: ['Midnight', 'Garnet', 'Metallic Gold', 'Ivory', 'Steel Blue'],
    },
  };

  const basePalette = seasonalPalettes[season] || seasonalPalettes.SS27;
  const paletteObj = {
    names: basePalette.names,
    hexes: [...basePalette.hexes],
    cnames: [...basePalette.cnames],
  };

  if (visual.hasImage && visual.dominantHex) {
    paletteObj.hexes[paletteObj.hexes.length - 1] = visual.dominantHex;
    paletteObj.cnames[paletteObj.cnames.length - 1] = `Moodboard (${visual.dominantHex})`;
    paletteObj.names = `${paletteObj.names} — calibrated to uploaded moodboard anchor (${visual.dominantHex})`;
  }

  const gapMatrix = buildMerchantGapMatrix(parsed);
  const gapText = constraints.assortment_gap_check
    ? `Assortment Gap Diagnostic: ${gapMatrix.kpis[3].value} identified across our 24-SKU catalog (${gapMatrix.kpis[1].sub}).`
    : 'Assortment Gap Check skipped — focusing on core hero SKU depth and rapid replenishment velocity.';

  const skuArchitecture = `4 Storefront Hero SKUs (${gapMatrix.featuredSkus.map((s) => s.sku).join(', ')}) anchored within our 24-SKU live catalog for ${intent.target_demographic}.`;
  const costingNote = `Target ${margin} gross margin (${gapMatrix.kpis[0].value} realized across matched catalog SKUs) via ${intent.fabrication_signals.join(', ')} mill consolidation.`;

  const visualClause = visual.hasImage
    ? ` Visual moodboard signal (${visual.dominantHex}, ${visual.temperature.toLowerCase()}) integrated into primary colorway allocation.`
    : '';

  const paragraphHtml = `Strategic merchandising intelligence for <strong>${season}</strong> (${intent.target_demographic} — <strong>${intent.category_focus}</strong>) positioned in the <strong>${tier}</strong> tier with a <strong>${margin}</strong> margin mandate.${visualClause} Backed by live inventory and margin telemetry from our 24-SKU catalog.`;

  return {
    mode: 'merchant_intelligence',
    title: 'Assortment Intelligence Brief',
    breakdownTitle: 'Merchandising Breakdown',
    paletteTitle: 'Seasonal Colorway Matrix',
    paragraphHtml,
    rows: [
      { label: 'Core Capsule Architecture', value: skuArchitecture },
      { label: 'Colorway Allocation', value: paletteObj.names },
      { label: 'Fabrication & Costing', value: `${intent.fabrication_signals.join(', ')} calibrated for ${tier} hand-feel and durability benchmarks.` },
      { label: 'Margin & Pricing Levers', value: costingNote },
      { label: 'Assortment Gap & Action', value: gapText },
    ],
    palette: paletteObj,
    adaptiveSection: gapMatrix,
  };
}

export function generateReportData(parsedIntent, options = {}) {
  if (parsedIntent.mode === 'merchant_intelligence') {
    return synthesizeMerchantReport(parsedIntent);
  }
  return synthesizeShopperReport(parsedIntent, options.overrideSkus || null);
}

function renderAdaptiveSection(adaptiveSection, container, callbacks = {}) {
  if (!container || !adaptiveSection) return;
  container.innerHTML = '';

  const header = document.createElement('div');
  header.className = 'adaptive-header';

  const headerLeft = document.createElement('div');
  const kicker = document.createElement('div');
  kicker.className = 'adaptive-kicker';
  kicker.textContent = adaptiveSection.kicker;

  const title = document.createElement('h3');
  title.className = 'adaptive-title';
  title.textContent = adaptiveSection.title;
  headerLeft.append(kicker, title);

  const headerRight = document.createElement('div');
  headerRight.className = 'adaptive-header-actions';

  const summaryPill = document.createElement('div');
  summaryPill.className = 'adaptive-summary-pill';
  summaryPill.innerHTML = adaptiveSection.summaryLabel;
  headerRight.appendChild(summaryPill);

  if (adaptiveSection.type === 'capsule') {
    const bundleBtn = document.createElement('button');
    bundleBtn.type = 'button';
    bundleBtn.id = 'btnAddCompleteLook';
    bundleBtn.className = 'bundle-cta-btn';
    bundleBtn.textContent = `1-Click Add Complete Look (15% Bundle Savings · $${adaptiveSection.bundleTotal})`;
    headerRight.appendChild(bundleBtn);
  } else {
    const publishBtn = document.createElement('button');
    publishBtn.type = 'button';
    publishBtn.id = 'btnPublishToStorefront';
    publishBtn.className = 'bundle-cta-btn';
    publishBtn.textContent = 'Publish Capsule to Storefront →';
    publishBtn.addEventListener('click', () => {
      if (callbacks.onPublishStorefront) {
        callbacks.onPublishStorefront(adaptiveSection.featuredSkus);
      }
    });
    headerRight.appendChild(publishBtn);
  }

  header.append(headerLeft, headerRight);
  container.appendChild(header);

  if (adaptiveSection.type === 'capsule') {
    const selectedSizes = new Map();
    const wishlistSet = callbacks.wishlistSet || new Set();
    let activeFilter = 'all';

    // AI Fit Prediction Banner + Dynamic Sort & Filter Strip
    const toolbar = document.createElement('div');
    toolbar.className = 'storefront-toolbar';

    const fitBadge = document.createElement('div');
    fitBadge.className = 'fit-prediction-badge';
    fitBadge.id = 'capsuleFitBadge';
    fitBadge.textContent = `✦ ${adaptiveSection.fitBadgeText}`;

    const filterRow = document.createElement('div');
    filterRow.className = 'storefront-filter-strip';
    filterRow.setAttribute('role', 'group');
    filterRow.setAttribute('aria-label', 'Filter curated matches');

    const grid = document.createElement('div');
    grid.className = 'capsule-grid';

    const getFilteredEntries = () => {
      const pool = adaptiveSection.allRankedSkus || adaptiveSection.skus;
      if (activeFilter === 'under150') {
        return pool.filter((e) => e.skuObj.price < 150).slice(0, 6);
      }
      if (activeFilter === 'lowReturn') {
        return pool.filter((e) => e.skuObj.stockCount > 7).slice(0, 6);
      }
      if (activeFilter === 'rewear') {
        return pool
          .filter((e) => e.skuObj.occasions.length >= 3 || e.skuObj.department === 'Accessories')
          .slice(0, 6);
      }
      if (activeFilter === 'saved') {
        return PRODUCT_CATALOG.filter((s) => wishlistSet.has(s.sku)).map((s) => ({
          skuObj: s,
          matchScore: 95,
          rationale: `95% Match · Saved in your Lookbook (${s.fabrics[0]})`,
        }));
      }
      return adaptiveSection.skus;
    };

    const renderFilterPills = () => {
      filterRow.innerHTML = '';
      const filters = [
        { id: 'all', label: 'All Matches' },
        { id: 'under150', label: 'Under $150' },
        { id: 'lowReturn', label: 'Low Return Risk' },
        { id: 'rewear', label: 'High Re-wearability' },
        { id: 'saved', label: `♥ Saved (${wishlistSet.size})` },
      ];
      filters.forEach((f) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `storefront-filter-pill ${activeFilter === f.id ? 'active' : ''}`;
        btn.dataset.filter = f.id;
        btn.textContent = f.label;
        btn.addEventListener('click', () => {
          activeFilter = f.id;
          renderFilterPills();
          renderSkuCards();
        });
        filterRow.appendChild(btn);
      });
    };

    const renderSkuCards = () => {
      grid.innerHTML = '';
      const entries = getFilteredEntries();

      if (entries.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'capsule-empty-filter';
        empty.textContent =
          activeFilter === 'saved'
            ? 'No saved lookbook items yet — tap the ♥ icon on any garment to save it.'
            : 'No items matched this filter in the current capsule.';
        grid.appendChild(empty);
        return;
      }

      entries.forEach(({ skuObj, matchScore, rationale }) => {
        const card = document.createElement('article');
        card.className = 'sku-card';
        card.dataset.sku = skuObj.sku;

        const predicted = adaptiveSection.predictedSize || 'M';
        const defaultSize = skuObj.sizes.includes(predicted) ? predicted : skuObj.sizes[0];
        if (!selectedSizes.has(skuObj.sku)) {
          selectedSizes.set(skuObj.sku, defaultSize);
        }
        const activeSize = selectedSizes.get(skuObj.sku);

        // 4:5 Portrait Product Image Container
        const media = document.createElement('div');
        media.className = 'sku-media';
        media.title = 'Click to inspect garment & fit telemetry';

        const img = document.createElement('img');
        img.src = skuObj.image || PRODUCT_FALLBACK_IMAGE;
        img.alt = `${skuObj.brand} ${skuObj.title}`;
        img.loading = 'lazy';
        img.addEventListener('error', () => {
          if (img.src !== PRODUCT_FALLBACK_IMAGE) {
            img.src = PRODUCT_FALLBACK_IMAGE;
          }
        });

        const gradient = document.createElement('div');
        gradient.className = 'sku-media-gradient';

        const matchFloat = document.createElement('span');
        matchFloat.className = 'sku-match-float';
        matchFloat.textContent = `${matchScore}% Match`;

        const isLowStock = skuObj.stockCount <= 7;
        const stockFloat = document.createElement('span');
        stockFloat.className = `sku-stock-float ${isLowStock ? 'low' : 'in'}`;
        stockFloat.textContent = isLowStock
          ? `Low Stock · ${skuObj.stockCount} Left`
          : 'In Stock · Low Return Risk';

        // Wishlist Heart Button
        const wishBtn = document.createElement('button');
        wishBtn.type = 'button';
        const isSaved = wishlistSet.has(skuObj.sku);
        wishBtn.className = `sku-wish-btn ${isSaved ? 'saved' : ''}`;
        wishBtn.setAttribute(
          'aria-label',
          isSaved ? `Remove ${skuObj.title} from wishlist` : `Save ${skuObj.title} to wishlist`
        );
        wishBtn.textContent = isSaved ? '♥' : '♡';
        wishBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const nowSaved = callbacks.onToggleWishlist ? callbacks.onToggleWishlist(skuObj.sku) : false;
          wishBtn.classList.toggle('saved', nowSaved);
          wishBtn.textContent = nowSaved ? '♥' : '♡';
          renderFilterPills();
          if (activeFilter === 'saved' && !nowSaved) {
            renderSkuCards();
          }
        });

        const inspectHint = document.createElement('span');
        inspectHint.className = 'sku-inspect-hint';
        inspectHint.textContent = 'Quick View';

        media.append(img, gradient, matchFloat, stockFloat, wishBtn, inspectHint);
        media.addEventListener('click', () => {
          const currentDomSize = card.querySelector('.sku-size-btn.active')?.dataset.size || defaultSize;
          if (callbacks.onInspectSku) {
            callbacks.onInspectSku({
              skuObj,
              matchScore,
              rationale,
              selectedSize: currentDomSize,
            });
          }
        });

        // Editorial Card Body
        const body = document.createElement('div');
        body.className = 'sku-body';

        const brandRow = document.createElement('div');
        brandRow.className = 'sku-brand-row';
        const brandTag = document.createElement('span');
        brandTag.className = 'sku-brand-tag';
        brandTag.textContent = skuObj.brand;
        const codeTag = document.createElement('span');
        codeTag.className = 'sku-code-tag';
        codeTag.textContent = skuObj.sku;
        brandRow.append(brandTag, codeTag);

        const titleRow = document.createElement('div');
        titleRow.className = 'sku-title-row';

        const name = document.createElement('button');
        name.type = 'button';
        name.className = 'sku-name sku-name-btn';
        name.textContent = skuObj.title;
        name.addEventListener('click', () => {
          const currentDomSize = card.querySelector('.sku-size-btn.active')?.dataset.size || defaultSize;
          if (callbacks.onInspectSku) {
            callbacks.onInspectSku({
              skuObj,
              matchScore,
              rationale,
              selectedSize: currentDomSize,
            });
          }
        });

        const priceWrap = document.createElement('div');
        priceWrap.className = 'sku-price-wrap';
        const price = document.createElement('span');
        price.className = 'sku-price';
        price.textContent = `$${skuObj.price}`;
        priceWrap.appendChild(price);
        if (skuObj.originalPrice > skuObj.price) {
          const orig = document.createElement('span');
          orig.className = 'sku-orig-price';
          orig.textContent = `$${skuObj.originalPrice}`;
          priceWrap.appendChild(orig);
        }

        titleRow.append(name, priceWrap);

        // 1-line AI Fit & Fabric Telemetry
        const telemetryLine = document.createElement('div');
        telemetryLine.className = 'sku-telemetry-line';
        const conciseReason = rationale.replace(/^\d+%\s*Match\s*·\s*/i, '');
        telemetryLine.textContent = `${skuObj.fitNote.split('·')[1]?.trim() || skuObj.fabrics[0]} · ${conciseReason}`;

        // Size Selector Pills (XS–XL) + Full-Width Add to Bag
        const commerceFooter = document.createElement('div');
        commerceFooter.className = 'sku-commerce-footer';

        const sizeRowWrap = document.createElement('div');
        sizeRowWrap.className = 'sku-size-row';

        const sizeLabel = document.createElement('span');
        sizeLabel.className = 'sku-size-label';
        sizeLabel.textContent = `Fit: ${activeSize}`;

        const sizeRow = document.createElement('div');
        sizeRow.className = 'sku-size-pills';
        sizeRow.setAttribute('role', 'group');
        sizeRow.setAttribute('aria-label', `Select size for ${skuObj.title}`);

        skuObj.sizes.forEach((sz) => {
          const szBtn = document.createElement('button');
          szBtn.type = 'button';
          szBtn.dataset.size = sz;
          szBtn.className = `sku-size-btn ${sz === activeSize ? 'active' : ''}`;
          szBtn.textContent = sz;
          szBtn.addEventListener('click', () => {
            selectedSizes.set(skuObj.sku, sz);
            sizeLabel.textContent = `Fit: ${sz}`;
            sizeRow.querySelectorAll('.sku-size-btn').forEach((b) => b.classList.remove('active'));
            szBtn.classList.add('active');
          });
          sizeRow.appendChild(szBtn);
        });

        sizeRowWrap.append(sizeLabel, sizeRow);

        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'sku-add-btn';
        addBtn.textContent = 'Add to Bag';
        addBtn.addEventListener('click', () => {
          const chosenSize =
            card.querySelector('.sku-size-btn.active')?.dataset.size ||
            selectedSizes.get(skuObj.sku) ||
            defaultSize;
          if (callbacks.onAddSingleItem) {
            callbacks.onAddSingleItem(skuObj, chosenSize);
          }
          addBtn.textContent = 'Added ✓';
          addBtn.classList.add('added');
          setTimeout(() => {
            addBtn.textContent = 'Add to Bag';
            addBtn.classList.remove('added');
          }, 1200);
        });

        commerceFooter.append(sizeRowWrap, addBtn);
        body.append(brandRow, titleRow, telemetryLine, commerceFooter);
        card.append(media, body);
        grid.appendChild(card);
      });
    };

    toolbar.append(fitBadge, filterRow);
    container.append(toolbar, grid);
    renderFilterPills();
    renderSkuCards();

    const bundleBtn = container.querySelector('#btnAddCompleteLook');
    if (bundleBtn) {
      bundleBtn.addEventListener('click', () => {
        if (callbacks.onAddCompleteLook) {
          const entries = adaptiveSection.skus.map(({ skuObj }) => {
            const cardEl = grid.querySelector(`.sku-card[data-sku="${skuObj.sku}"]`);
            const domSize = cardEl?.querySelector('.sku-size-btn.active')?.dataset.size;
            return {
              skuObj,
              size: domSize || selectedSizes.get(skuObj.sku) || adaptiveSection.predictedSize || 'M',
            };
          });
          callbacks.onAddCompleteLook(entries);
        }
      });
    }
  } else {
    const kpiGrid = document.createElement('div');
    kpiGrid.className = 'matrix-kpi-grid';

    adaptiveSection.kpis.forEach((kpi) => {
      const card = document.createElement('div');
      card.className = 'matrix-kpi-card';

      const lbl = document.createElement('div');
      lbl.className = 'matrix-kpi-label';
      lbl.textContent = kpi.label;

      const val = document.createElement('div');
      val.className = `matrix-kpi-value ${kpi.highlight ? 'gold' : ''}`;
      val.textContent = kpi.value;

      const sub = document.createElement('div');
      sub.className = 'matrix-kpi-sub';
      sub.textContent = kpi.sub;

      card.append(lbl, val, sub);
      kpiGrid.appendChild(card);
    });

    const tableWrap = document.createElement('div');
    tableWrap.className = 'shift-table-wrap';
    const table = document.createElement('table');
    table.className = 'shift-table';

    const thead = document.createElement('thead');
    thead.innerHTML =
      '<tr><th>Assortment Category</th><th>Catalog Share</th><th>Production Shift</th><th>Strategic Rationale</th></tr>';

    const tbody = document.createElement('tbody');
    adaptiveSection.shifts.forEach((shift) => {
      const tr = document.createElement('tr');

      const tdCat = document.createElement('td');
      tdCat.textContent = shift.category;
      tdCat.style.fontWeight = '600';
      tdCat.style.color = '#ffffff';

      const tdCur = document.createElement('td');
      tdCur.textContent = shift.currentMix;
      tdCur.style.color = 'var(--steel-blue)';

      const tdShift = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = `shift-delta-badge ${shift.direction}`;
      badge.textContent = shift.recommendedShift;
      tdShift.appendChild(badge);

      const tdRat = document.createElement('td');
      tdRat.textContent = shift.rationale;
      tdRat.style.color = 'var(--warm-neutral)';

      tr.append(tdCat, tdCur, tdShift, tdRat);
      tbody.appendChild(tr);
    });

    table.append(thead, tbody);
    tableWrap.appendChild(table);
    container.append(kpiGrid, tableWrap);
  }

  container.classList.remove('show');
  void container.offsetWidth;
  container.classList.add('show');
}

export function renderReport(reportData, dom, callbacks = {}) {
  const {
    resultContainer,
    adaptiveSectionEl,
    outTitle,
    outBreakdownTitle,
    outPaletteTitle,
    outParagraph,
    tableRows,
    outColorPalette,
  } = dom;

  outTitle.textContent = reportData.title;
  outBreakdownTitle.textContent = reportData.breakdownTitle;
  outPaletteTitle.textContent = reportData.paletteTitle;
  outParagraph.innerHTML = reportData.paragraphHtml;

  reportData.rows.forEach((row, idx) => {
    if (!tableRows[idx]) return;
    tableRows[idx].th.textContent = row.label;
    tableRows[idx].td.textContent = row.value;
  });

  outColorPalette.innerHTML = '';
  reportData.palette.hexes.forEach((hex, idx) => {
    const cname = reportData.palette.cnames[idx] || hex;
    const wrapper = document.createElement('div');
    wrapper.className = 'color-swatch-wrapper';

    const swatch = document.createElement('div');
    swatch.className = 'color-swatch';
    swatch.style.backgroundColor = hex;
    swatch.title = `${cname} (${hex})`;

    const name = document.createElement('span');
    name.className = 'color-name';
    name.textContent = cname;

    wrapper.appendChild(swatch);
    wrapper.appendChild(name);
    outColorPalette.appendChild(wrapper);
  });

  resultContainer.classList.remove('show');
  void resultContainer.offsetWidth;
  resultContainer.classList.add('show');

  renderAdaptiveSection(reportData.adaptiveSection, adaptiveSectionEl, callbacks);
}

export function syncPredictedSizeOnRenderedCards(container, { heightCm, weightKg, predictedSize }) {
  if (!container) return;
  const badge = container.querySelector('#capsuleFitBadge');
  if (badge) {
    badge.textContent = `✦ Recommended for your ${heightCm}cm / ${weightKg}kg profile · Size ${predictedSize}`;
  }
  container.querySelectorAll('.sku-card').forEach((card) => {
    const sizeBtns = card.querySelectorAll('.sku-size-btn');
    const sizeLabel = card.querySelector('.sku-size-label');
    let matched = false;
    sizeBtns.forEach((btn) => {
      const isMatch = btn.dataset.size === predictedSize;
      btn.classList.toggle('active', isMatch);
      if (isMatch) matched = true;
    });
    if (matched && sizeLabel) {
      sizeLabel.textContent = `Fit: ${predictedSize}`;
    }
  });
}
