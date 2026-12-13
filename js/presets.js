/**
 * AttireSense – Dual-Persona Config, Tactile Chips & Smart Prompt Presets
 */

export const PERSONA_CONFIG = {
  shopper: {
    id: 'shopper',
    modeKey: 'shopper_copilot',
    label: 'Shopper Copilot',
    tag: 'B2C',
    kicker: 'Personal Styling & Wardrobe Intelligence',
    placeholder:
      'Describe your event, weather, vibe, or drop a garment photo (e.g., "Humid gallery opening, olive undertone, minimalist look under $350")...',
    submitLabel: 'Curate Look',
    reportTitle: 'The Curated Look',
    breakdownTitle: 'Style Breakdown',
    paletteTitle: 'Color Palette',
    chips: [
      {
        id: 'occasion',
        label: 'Occasion',
        type: 'select',
        options: ['Casual', 'Office/Work', 'Date Night', 'Formal/Event', 'Party/Club'],
        defaultValue: 'Date Night',
      },
      {
        id: 'climate',
        label: 'Climate',
        type: 'select',
        options: ['Sunny/Hot', 'Humid/Tropical', 'Mild/Breezy', 'Cold/Winter', 'Rainy'],
        defaultValue: 'Mild/Breezy',
      },
      {
        id: 'budget',
        label: 'Budget',
        type: 'select',
        options: ['Under $150', '$150–$350', '$350–$750', 'Luxury ($750+)'],
        defaultValue: '$150–$350',
      },
      {
        id: 'capsule',
        label: 'Capsule Re-wearability',
        type: 'toggle',
        defaultValue: true,
      },
      {
        id: 'skinTone',
        label: 'Complexion',
        type: 'select',
        options: ['Auto-Detect', 'Fair', 'Medium', 'Olive', 'Deep', 'Dark'],
        defaultValue: 'Auto-Detect',
      },
      {
        id: 'bodyShape',
        label: 'Silhouette',
        type: 'select',
        options: ['Auto-Detect', 'Slim', 'Athletic', 'Average', 'Curvy', 'Plus Size'],
        defaultValue: 'Auto-Detect',
      },
    ],
    presets: [
      {
        id: 'shopper-gallery',
        label: 'Humid Gallery Opening',
        query:
          'Humid Mumbai gallery opening — breathable minimalist linen tailoring for an olive undertone under $350',
        chips: {
          occasion: 'Formal/Event',
          climate: 'Humid/Tropical',
          budget: '$150–$350',
          capsule: true,
          skinTone: 'Olive',
          bodyShape: 'Athletic',
        },
      },
      {
        id: 'shopper-date',
        label: 'Autumn Rooftop Date',
        query:
          'Autumn rooftop date night in Chicago — structured edgy silhouette with dark denim, textured layer, and high capsule re-wearability',
        chips: {
          occasion: 'Date Night',
          climate: 'Cold/Winter',
          budget: '$150–$350',
          capsule: true,
          skinTone: 'Medium',
          bodyShape: 'Average',
        },
      },
      {
        id: 'shopper-keynote',
        label: 'Executive Keynote',
        query:
          'Executive tech keynote in London — sharp minimalist monochrome suiting with crisp cotton shirting and subtle gold accents',
        chips: {
          occasion: 'Office/Work',
          climate: 'Mild/Breezy',
          budget: 'Luxury ($750+)',
          capsule: true,
          skinTone: 'Fair',
          bodyShape: 'Slim',
        },
      },
    ],
  },

  merchant: {
    id: 'merchant',
    modeKey: 'merchant_intelligence',
    label: 'Merchant Intelligence',
    tag: 'B2B',
    kicker: 'Assortment Strategy, Margin & Trend Forecasting',
    placeholder:
      'Describe target assortment, category gap, fabrication mix, or drop a moodboard (e.g., "SS27 Resort linen tailoring, Contemporary tier, 68% GM")...',
    submitLabel: 'Run Intelligence',
    reportTitle: 'Assortment Intelligence Brief',
    breakdownTitle: 'Merchandising Breakdown',
    paletteTitle: 'Seasonal Colorway Matrix',
    chips: [
      {
        id: 'season',
        label: 'Target Season',
        type: 'select',
        options: ['SS27', 'FW26/27', "Resort '27", 'Holiday Capsule'],
        defaultValue: 'SS27',
      },
      {
        id: 'priceTier',
        label: 'Price Tier',
        type: 'select',
        options: ['Mass / Value', 'Contemporary', 'Bridge Luxury', 'Luxury'],
        defaultValue: 'Contemporary',
      },
      {
        id: 'marginTarget',
        label: 'Margin Target',
        type: 'select',
        options: ['58%+ GM', '65%+ GM', '72%+ GM', '80%+ Luxury GM'],
        defaultValue: '65%+ GM',
      },
      {
        id: 'assortmentGap',
        label: 'Assortment Gap Check',
        type: 'toggle',
        defaultValue: true,
      },
    ],
    presets: [
      {
        id: 'merchant-resort',
        label: 'SS27 Resort Linen Capsule',
        query:
          "SS27 Resort women's breathable linen tailoring capsule — Contemporary tier targeting 65%+ GM with high core-neutral re-order potential",
        chips: {
          season: "Resort '27",
          priceTier: 'Contemporary',
          marginTarget: '65%+ GM',
          assortmentGap: true,
        },
      },
      {
        id: 'merchant-quiet-luxury',
        label: 'FW26 Quiet Luxury Outerwear',
        query:
          'FW26/27 Quiet Luxury menswear outerwear capsule — Bridge Luxury tier, wool-cashmere blends, 72%+ GM margin architecture',
        chips: {
          season: 'FW26/27',
          priceTier: 'Bridge Luxury',
          marginTarget: '72%+ GM',
          assortmentGap: true,
        },
      },
      {
        id: 'merchant-streetwear',
        label: 'Q3 Modular Streetwear Drop',
        query:
          'Holiday Capsule modular utility streetwear drop for Gen-Z — Mass/Contemporary crossover with convertible cargos at 58%+ GM',
        chips: {
          season: 'Holiday Capsule',
          priceTier: 'Mass / Value',
          marginTarget: '58%+ GM',
          assortmentGap: false,
        },
      },
    ],
  },
};
