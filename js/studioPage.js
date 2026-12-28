import { initGoldDustCanvas } from './goldDustCanvas.js';
import { mountSharedChrome } from './sharedNav.js';
import {
    FIT_STUDIO_OPTIONS,
    formatHeightImperial,
    formatWeightLbs,
    predictSizeFromProfile,
    loadFitProfile,
    saveFitProfile,
    fetchLiveWeatherByCity,
    fetchLiveWeatherByCoords,
    getSessionGeminiKey,
    setSessionGeminiKey,
    callGeminiIntentEnrichment
} from './fitStudio.js';
import { analyzeImageFile, parseCommandIntent } from './intentParser.js';

let profile = loadFitProfile();
let liveWeather = profile.liveWeather || {
    city: profile.locationCity || 'Mumbai',
    tempC: 29,
    humidityPct: 64,
    apparentC: 31,
    conditionLabel: 'Warm Humid',
    climateTag: 'Humid/Tropical',
    seasonLabel: profile.seasonLabel || 'Monsoon / Humid'
};
let visualContext = null;
let currentSynthesis = null;

function mapOccasionLabel(id) {
    const map = {
        Casual: 'Casual Luxe & Resort Lounge',
        'Office/Work': 'Power Tailoring & Boardroom',
        'Date Night': 'Candlelit Date Night & Velvet Drapes',
        'Formal/Event': 'Heritage Wedding, Sangeet & Royal Formal',
        'Party/Club': 'Cocktail Evening & After-Hours Soiree'
    };
    return map[id] || id || 'Heritage Wedding & Royal Formal';
}

function getUndertonePalette(undertoneName, visualHex) {
    const palettes = {
        Fair: [
            { name: 'Pearl Alabaster', hex: '#FAF8F5' },
            { name: 'Soft Champagne Gold', hex: '#D8BE72' },
            { name: 'Rosewood Quartz', hex: '#A47169' },
            { name: 'Midnight Velvet', hex: '#141824' }
        ],
        Medium: [
            { name: 'Warm Cream Ivory', hex: '#F6F1E7' },
            { name: 'Antique Zari Gold', hex: '#C9A227' },
            { name: 'Emerald Velvet', hex: '#1B4D3E' },
            { name: 'Royal Obsidian', hex: '#111216' }
        ],
        Olive: [
            { name: 'Chandni Off-White', hex: '#FAF8F5' },
            { name: 'Imperial Champagne Gold', hex: '#C9A227' },
            { name: 'Burnished Bronze', hex: '#8F6A3E' },
            { name: 'Velvet Noir', hex: '#0B0C10' }
        ],
        Deep: [
            { name: 'Moonlight Ivory', hex: '#FDFBF7' },
            { name: 'Molten 24K Gold', hex: '#DFB642' },
            { name: 'Maroon Brocade', hex: '#5E1B28' },
            { name: 'Onyx Silk', hex: '#0B0C10' }
        ],
        Dark: [
            { name: 'Pure Crushed Ivory', hex: '#FAF8F5' },
            { name: 'Royal Heritage Gold', hex: '#E3BE4A' },
            { name: 'Amethyst Zari', hex: '#48236E' },
            { name: 'Jet Obsidian', hex: '#08090C' }
        ]
    };

    const base = (palettes[undertoneName] || palettes.Olive).map((p) => ({ ...p }));
    if (visualHex) {
        base[3] = { name: `Uploaded Swatch (${visualHex})`, hex: visualHex };
    }
    return base;
}

function computeWellnessMetrics(activeProfile, weather) {
    const temp = Number(weather?.tempC ?? 28);
    const humidity = Number(weather?.humidityPct ?? 58);
    const height = Number(activeProfile.heightCm || 170);
    const weight = Number(activeProfile.weightKg || 62);
    const bodyShape = activeProfile.bodyShape || 'Average';
    const bmiApprox = weight / Math.pow(height / 100, 2);

    const isHotHumid = temp >= 27 || humidity >= 65 || /Humid|Hot/i.test(activeProfile.climate || '');
    const isCool = temp <= 17 || /Cold|Winter/i.test(activeProfile.climate || '');

    const thermalBreathability = isHotHumid ? 95 : isCool ? 85 : 91;
    const moistureComfort = humidity >= 65 ? 94 : humidity <= 35 ? 87 : 92;
    const drapeEase = bmiApprox >= 18.5 && bmiApprox <= 26 ? 94 : 90;
    const skinFriendly = /Monsoon|Humid/i.test(activeProfile.seasonLabel || '') ? 94 : 96;
    const uvLayering = isCool ? 93 : temp >= 30 ? 89 : 93;

    const overall = Math.round(
        (thermalBreathability + moistureComfort + drapeEase + skinFriendly + uvLayering) / 5
    );

    const metrics = [
        {
            label: 'Thermal Breathability',
            score: thermalBreathability,
            note: isHotHumid
                ? 'Open-weave 95-120 GSM tissue & chanderi maximizes airflow.'
                : isCool
                    ? 'Layered raw silk & Pashmina-lined tailoring preserves core warmth.'
                    : 'Balanced medium-weight handloom regulates indoor-to-outdoor transitions.'
        },
        {
            label: 'Moisture & Humidity Comfort',
            score: moistureComfort,
            note: humidity >= 65
                ? `At ${humidity}% humidity, natural cellulose & unstarched cotton lining prevents cling.`
                : `Calibrated for ${humidity}% relative humidity with static-free silk lining.`
        },
        {
            label: 'Drape & Posture Ease',
            score: drapeEase,
            note: `Tailored for ${height} cm (${formatHeightImperial(height)}) · ${bodyShape} silhouette with zero-pin pre-stitched pleats.`
        },
        {
            label: 'Skin-Friendly Fabric Score',
            score: skinFriendly,
            note: 'Hypoallergenic organic Mulmul underskirts & soft-finished zari borders prevent skin chafing.'
        },
        {
            label: 'UV & Layering Balance',
            score: uvLayering,
            note: isCool
                ? 'Modular cape or bandhgala outer layer adds insulation without bulk.'
                : 'Sheer organza pallu & light sleeve drape shield direct sun glare gracefully.'
        }
    ];

    const tips = [
        isHotHumid
            ? `Microclimate (${temp}°C, ${humidity}% RH): Opt for breathable sleeveless or sheer-sleeve corsets with mulmul lining and mist rosewater before dusk arrivals.`
            : isCool
                ? `Microclimate (${temp}°C, ${humidity}% RH): Layer a structured wool-silk bandhgala or cape over ivory silk; warm ginger-tulsi hydration preserves skin glow.`
                : `Microclimate (${temp}°C, ${humidity}% RH): Balanced evening breeze allows fluid chiffon or tissue drapes with light hydration every 90 minutes.`,
        `Posture & Biometrics (${height} cm / ${weight} kg): Choose 2-inch block heels or embroidered juttis to preserve a clean vertical saree fall without ankle drag.`,
        `Fabric Care Advisory: Steam organza and chikankari gently from the reverse at low heat 2 hours prior to wear so crisp pleat memory lasts 6+ hours.`
    ];

    return { overall, metrics, tips };
}

function buildCuratedLookData(activeProfile, weather, promptText, parsedIntent, geminiEnrichment) {
    const bodyShape = activeProfile.bodyShape || 'Average';
    const predictedSize = predictSizeFromProfile({
        heightCm: activeProfile.heightCm,
        weightKg: activeProfile.weightKg,
        bodyShape
    });

    const occasionLabel = mapOccasionLabel(activeProfile.occasion);
    const temp = Number(weather?.tempC ?? 28);
    const humidity = Number(weather?.humidityPct ?? 62);
    const city = weather?.city || activeProfile.locationCity || 'Mumbai';

    const fabricRec = temp >= 27 || humidity >= 65
        ? 'Crushed Tissue Silk, Handloom Chanderi & Mulmul-Lined Georgette (90–125 GSM)'
        : temp <= 17
            ? 'Pure Velvet-Trimmed Raw Silk, Jacquard Brocade & Cashmere Stole Layering (220–280 GSM)'
            : 'Fluid Organza Silk, Chikankari Voile & Lightweight Crepe Suiting (125–175 GSM)';

    const outfitByOccasion = {
        'Formal/Event': 'Chandni Off-White Pre-Draped Tissue Saree paired with a Sculpted Champagne Gold Corset Blouse',
        'Party/Club': 'Shabnam Midnight Obsidian Sequined Pre-Draped Cocktail Saree with Architectural Cape',
        'Date Night': 'Noor Ivory & Antique Zari Organza Saree with Baroque Pearl & Vermeil Drops',
        'Office/Work': 'Oatmeal Handloom Silk-Linen Tailored Blazer with High-Waist Obsidian Pleated Trousers',
        Casual: 'Noorani Ivory Chikankari Breathable Corset Kurta Set with Draped Organza Dupatta'
    };

    const recommendedOutfit = geminiEnrichment?.outfitRecommendation
        || outfitByOccasion[activeProfile.occasion]
        || outfitByOccasion['Formal/Event'];

    const undertoneName = activeProfile.undertone || 'Olive';
    const palette = getUndertonePalette(undertoneName, visualContext?.dominantHex);

    const stylingTip = geminiEnrichment?.stylingAdvice
        || `Calibrated for your ${activeProfile.heightCm} cm / ${activeProfile.weightKg} kg (${bodyShape}) proportions in Size ${predictedSize}: anchor the waist with an asymmetrical pallu drape to elongate vertical lines and keep jewelry monochrome in antique gold or baroque pearl.`;

    const occasionAdvice = `Live ${city} telemetry (${temp}°C, ${humidity}% RH) favors ${temp >= 27 ? 'high-ventilation pre-pleated silhouettes that prevent fabric cling' : temp <= 17 ? 'structured raw silk layering with lightweight warmth' : 'effortless drape retention for indoor-to-terrace evenings'}.`;

    const summaryParagraph = geminiEnrichment?.editorialSummary
        || geminiEnrichment?.editorial_summary
        || `Curated for ${occasionLabel} in ${city} (${temp}°C · ${humidity}% RH) tailored to your ${activeProfile.heightCm} cm, ${activeProfile.weightKg} kg ${bodyShape} profile (Predicted Size ${predictedSize}) and ${undertoneName} undertone.${promptText ? ` Prompt focus incorporated: "${promptText}".` : ''}`;

    const wellness = computeWellnessMetrics(activeProfile, weather);

    return {
        predictedSize,
        bodyShape,
        city,
        temp,
        humidity,
        occasionLabel,
        undertoneName,
        summaryParagraph,
        recommendedOutfit,
        colorsText: palette.map((c) => `${c.name} (${c.hex})`).join(' · '),
        fabricRec,
        stylingTip,
        occasionAdvice,
        palette,
        wellness,
        intentJson: parsedIntent
    };
}

function renderPills() {
    const mountSimple = (containerId, options, activeVal, onSelect) => {
        const container = document.getElementById(containerId);
        if (!container) return;
        container.innerHTML = options.map((val) => `
            <button type="button" class="ivory-pill ${val === activeVal ? 'active' : ''}" data-val="${val}">
                <span>${val}</span>
            </button>
        `).join('');

        container.querySelectorAll('.ivory-pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                onSelect(btn.dataset.val);
                renderPills();
                updateDerivedProfileBadges();
                saveFitProfile({ ...profile, liveWeather });
                runSynthesis();
            });
        });
    };

    mountSimple('studioBodyTypePills', FIT_STUDIO_OPTIONS.bodyTypes, profile.bodyShape, (val) => {
        profile.bodyShape = val;
    });

    // Seasons: { label, climate }
    const seasonWrap = document.getElementById('studioSeasonPills');
    if (seasonWrap) {
        seasonWrap.innerHTML = FIT_STUDIO_OPTIONS.seasons.map((s) => `
            <button type="button" class="ivory-pill ${s.label === profile.seasonLabel ? 'active' : ''}" data-label="${s.label}" data-climate="${s.climate}">
                <span>${s.label}</span>
            </button>
        `).join('');
        seasonWrap.querySelectorAll('.ivory-pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                profile.seasonLabel = btn.dataset.label;
                profile.climate = btn.dataset.climate;
                renderPills();
                updateDerivedProfileBadges();
                saveFitProfile({ ...profile, liveWeather });
                runSynthesis();
            });
        });
    }

    mountSimple('studioOccasionPills', FIT_STUDIO_OPTIONS.occasions, profile.occasion, (val) => {
        profile.occasion = val;
    });

    // Undertones: { name, hex }
    const undertoneWrap = document.getElementById('studioUndertonePills');
    if (undertoneWrap) {
        undertoneWrap.innerHTML = FIT_STUDIO_OPTIONS.undertones.map((u) => `
            <button type="button" class="ivory-pill ${u.name === profile.undertone ? 'active' : ''}" data-val="${u.name}">
                <span class="ivory-swatch-dot" style="background:${u.hex}"></span><span>${u.name}</span>
            </button>
        `).join('');
        undertoneWrap.querySelectorAll('.ivory-pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                profile.undertone = btn.dataset.val;
                renderPills();
                updateDerivedProfileBadges();
                saveFitProfile({ ...profile, liveWeather });
                runSynthesis();
            });
        });
    }
}

function updateDerivedProfileBadges() {
    const bodyShape = profile.bodyShape || 'Average';
    const predictedSize = predictSizeFromProfile({
        heightCm: profile.heightCm,
        weightKg: profile.weightKg,
        bodyShape
    });
    profile.predictedSize = predictedSize;

    const sizeBadge = document.getElementById('studioPredictedSizeBadge');
    const bridgeSize = document.getElementById('bridgeSizeText');
    const heightReadout = document.getElementById('studioHeightVal');
    const weightReadout = document.getElementById('studioWeightVal');

    if (sizeBadge) sizeBadge.textContent = `AI Size Match: ${predictedSize} · ${bodyShape}`;
    if (bridgeSize) bridgeSize.textContent = `Size ${predictedSize}`;
    if (heightReadout) heightReadout.textContent = `${profile.heightCm} cm (${formatHeightImperial(profile.heightCm)})`;
    if (weightReadout) weightReadout.textContent = `${profile.weightKg} kg (${formatWeightLbs(profile.weightKg)})`;
}

function renderSynthesisReport(data) {
    currentSynthesis = data;

    const resultCard = document.getElementById('recommendationResult');
    if (resultCard) {
        resultCard.classList.remove('report-stagger-in');
        void resultCard.offsetWidth;
        resultCard.classList.add('report-stagger-in');
    }

    document.getElementById('outReportTitle').textContent = `Curated Look · Size ${data.predictedSize}`;
    document.getElementById('outParagraph').textContent = data.summaryParagraph;
    document.getElementById('outOutfitType').textContent = data.recommendedOutfit;
    document.getElementById('outColorsText').textContent = data.colorsText;
    document.getElementById('outFabric').textContent = data.fabricRec;
    document.getElementById('outStyling').textContent = data.stylingTip;
    document.getElementById('outOccasion').textContent = data.occasionAdvice;

    const paletteEl = document.getElementById('outColorPalette');
    paletteEl.innerHTML = data.palette.map((c) => `
        <div class="color-swatch ivory-swatch-card">
            <div class="swatch-box" style="background-color:${c.hex};"></div>
            <div class="swatch-info">
                <strong>${c.name}</strong>
                <span>${c.hex}</span>
            </div>
        </div>
    `).join('');

    const badgeEl = document.getElementById('wellnessOverallBadge');
    if (badgeEl) badgeEl.textContent = `Overall Wellness: ${data.wellness.overall} / 100`;

    const metricsGrid = document.getElementById('wellnessMetricsGrid');
    metricsGrid.innerHTML = data.wellness.metrics.map((m) => `
        <div class="wellness-metric-card">
            <div class="wellness-metric-top">
                <span class="wellness-metric-name">${m.label}</span>
                <strong class="wellness-metric-score">${m.score}/100</strong>
            </div>
            <div class="wellness-bar-track">
                <div class="wellness-bar-fill" style="width:${m.score}%;"></div>
            </div>
            <p class="wellness-metric-note">${m.note}</p>
        </div>
    `).join('');

    const tipsList = document.getElementById('wellnessTipsList');
    tipsList.innerHTML = data.wellness.tips.map((tip) => `<li>${tip}</li>`).join('');
}

async function runSynthesis() {
    const promptText = (document.getElementById('studioPromptInput')?.value || '').trim();
    const chipState = {
        occasion: profile.occasion,
        climate: liveWeather?.climateTag || profile.climate || 'Humid/Tropical',
        budget: 'luxury',
        capsuleToggle: true
    };

    const parsedIntent = parseCommandIntent({
        personaId: 'shopper',
        query: promptText || `${profile.occasion} look for ${liveWeather?.city || 'India'}`,
        chipState,
        visualContext,
        fitProfile: profile
    });

    let geminiResult = null;
    const key = getSessionGeminiKey();
    if (key) {
        try {
            geminiResult = await callGeminiIntentEnrichment({
                apiKey: key,
                query: promptText || `${profile.occasion} luxury look`,
                parsedIntent
            });
        } catch (err) {
            console.warn('Gemini studio fallback to Edge Heuristic:', err.message);
        }
    }

    const reportData = buildCuratedLookData(profile, liveWeather, promptText, parsedIntent, geminiResult);
    renderSynthesisReport(reportData);
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = String(text || '').split(/\s+/);
    let line = '';
    let currY = y;

    for (let i = 0; i < words.length; i++) {
        const test = line ? `${line} ${words[i]}` : words[i];
        if (ctx.measureText(test).width > maxWidth && line) {
            ctx.fillText(line, x, currY);
            line = words[i];
            currY += lineHeight;
        } else {
            line = test;
        }
    }
    if (line) {
        ctx.fillText(line, x, currY);
        currY += lineHeight;
    }
    return currY;
}

function downloadCuratedPng() {
    if (!currentSynthesis) return;
    const data = currentSynthesis;
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 1600;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, 1200, 1600);

    ctx.fillStyle = '#0B0B0D';
    ctx.fillRect(48, 48, 1104, 1504);

    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 48, 1104, 1504);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
    ctx.strokeRect(60, 60, 1080, 1480);

    ctx.fillStyle = '#D4AF37';
    ctx.font = '600 18px Inter, Arial, sans-serif';
    ctx.fillText('ATTIRESENSE · CURATED LOOKBOOK & WELLNESS CHART', 96, 118);

    ctx.fillStyle = '#F5F5F0';
    ctx.font = '600 44px Georgia, serif';
    ctx.fillText(`Curated Look · Size ${data.predictedSize}`, 96, 174);

    ctx.fillStyle = '#A8A296';
    ctx.font = '400 21px Inter, Arial, sans-serif';
    ctx.fillText(
        `${data.city} (${data.temp}°C · ${data.humidity}% RH)  |  ${profile.heightCm} cm · ${profile.weightKg} kg · ${data.bodyShape}  |  ${data.undertoneName} Undertone`,
        96,
        214
    );

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.25)';
    ctx.beginPath();
    ctx.moveTo(96, 240);
    ctx.lineTo(1104, 240);
    ctx.stroke();

    ctx.fillStyle = '#EAE6DC';
    ctx.font = 'italic 22px Georgia, serif';
    let y = wrapCanvasText(ctx, data.summaryParagraph, 96, 286, 1008, 32);
    y += 18;

    const rows = [
        ['RECOMMENDED LOOK', data.recommendedOutfit],
        ['FABRIC & GSM', data.fabricRec],
        ['STYLING & DRAPE TIP', data.stylingTip],
        ['CLIMATE ADVISORY', data.occasionAdvice]
    ];

    rows.forEach(([label, val]) => {
        ctx.fillStyle = '#D4AF37';
        ctx.font = '600 15px Inter, Arial, sans-serif';
        ctx.fillText(label, 96, y);
        y += 28;
        ctx.fillStyle = '#F5F5F0';
        ctx.font = '400 20px Inter, Arial, sans-serif';
        y = wrapCanvasText(ctx, val, 96, y, 1008, 28);
        y += 16;
    });

    y += 6;
    ctx.fillStyle = '#D4AF37';
    ctx.font = '600 15px Inter, Arial, sans-serif';
    ctx.fillText('HARMONIZED COLOR PALETTE', 96, y);
    y += 20;

    data.palette.forEach((swatch, idx) => {
        const sx = 96 + idx * 255;
        ctx.fillStyle = swatch.hex;
        ctx.fillRect(sx, y, 232, 64);
        ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
        ctx.strokeRect(sx, y, 232, 64);
        ctx.fillStyle = '#F5F5F0';
        ctx.font = '600 16px Inter, Arial, sans-serif';
        ctx.fillText(swatch.name, sx, y + 88);
        ctx.fillStyle = '#9C978E';
        ctx.font = '400 14px Inter, Arial, sans-serif';
        ctx.fillText(swatch.hex, sx, y + 108);
    });

    y += 146;

    ctx.fillStyle = '#0E0E10';
    ctx.fillRect(92, y, 1016, 480);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.32)';
    ctx.strokeRect(92, y, 1016, 480);

    ctx.fillStyle = '#F5F5F0';
    ctx.font = '600 26px Georgia, serif';
    ctx.fillText(`Fabric & Climate Wellness Chart (${data.wellness.overall}/100)`, 120, y + 48);

    let barY = y + 92;
    data.wellness.metrics.forEach((m) => {
        ctx.fillStyle = '#F5F5F0';
        ctx.font = '600 17px Inter, Arial, sans-serif';
        ctx.fillText(m.label, 120, barY);
        ctx.fillStyle = '#D4AF37';
        ctx.fillText(`${m.score}/100`, 995, barY);

        ctx.fillStyle = '#1B1B20';
        ctx.fillRect(120, barY + 12, 950, 12);
        ctx.fillStyle = '#D4AF37';
        ctx.fillRect(120, barY + 12, Math.round(950 * (m.score / 100)), 12);

        ctx.fillStyle = '#A8A296';
        ctx.font = '400 14px Inter, Arial, sans-serif';
        ctx.fillText(m.note.slice(0, 110), 120, barY + 42);
        barY += 68;
    });

    ctx.fillStyle = '#D4AF37';
    ctx.font = '500 15px Inter, Arial, sans-serif';
    ctx.fillText('Generated by AttireSense AI Atelier · https://attiresense.vercel.app', 96, 1515);

    const link = document.createElement('a');
    link.download = 'AttireSense-Curated-Report.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
}

function initEngineControls() {
    const btn = document.getElementById('studioEngineBtn');
    const popover = document.getElementById('studioEnginePopover');
    const label = document.getElementById('studioEngineLabel');
    const dot = document.getElementById('studioEngineDot');
    const keyInput = document.getElementById('studioGeminiKeyInput');
    const saveBtn = document.getElementById('studioSaveKeyBtn');
    const clearBtn = document.getElementById('studioClearKeyBtn');

    const syncEngineBadge = () => {
        const active = Boolean(getSessionGeminiKey());
        if (label) label.textContent = active ? 'Engine: Gemini Live ▾' : 'Engine: Edge Heuristic ▾';
        if (dot) dot.classList.toggle('live', active);
    };

    syncEngineBadge();

    btn?.addEventListener('click', () => {
        const nextHidden = !popover.hidden;
        popover.hidden = nextHidden;
        btn.setAttribute('aria-expanded', String(!nextHidden));
        if (!nextHidden && keyInput) {
            keyInput.value = getSessionGeminiKey();
        }
    });

    saveBtn?.addEventListener('click', () => {
        setSessionGeminiKey(keyInput?.value || '');
        syncEngineBadge();
        popover.hidden = true;
        runSynthesis();
    });

    clearBtn?.addEventListener('click', () => {
        setSessionGeminiKey('');
        if (keyInput) keyInput.value = '';
        syncEngineBadge();
        popover.hidden = true;
        runSynthesis();
    });
}

function initWeatherControls() {
    const cityInput = document.getElementById('studioCityInput');
    const fetchBtn = document.getElementById('btnFetchCityWeather');
    const gpsBtn = document.getElementById('btnDetectWeather');
    const weatherText = document.getElementById('liveWeatherText');

    const applyWeather = (wx) => {
        liveWeather = wx;
        if (wx.seasonLabel) profile.seasonLabel = wx.seasonLabel;
        if (wx.climateTag) profile.climate = wx.climateTag;
        if (wx.city) profile.locationCity = wx.city;
        if (cityInput && wx.city) cityInput.value = wx.city;
        if (weatherText) {
            weatherText.textContent = `Live Open-Meteo · ${wx.city}: ${wx.tempC}°C · ${wx.humidityPct}% RH · ${wx.conditionLabel}`;
        }
        saveFitProfile({ ...profile, liveWeather });
        renderPills();
        updateDerivedProfileBadges();
        runSynthesis();
    };

    if (liveWeather?.city && cityInput) {
        cityInput.value = liveWeather.city;
        if (weatherText && liveWeather.fetchedAt) {
            weatherText.textContent = `Live Open-Meteo · ${liveWeather.city}: ${liveWeather.tempC}°C · ${liveWeather.humidityPct}% RH · ${liveWeather.conditionLabel}`;
        }
    }

    fetchBtn?.addEventListener('click', async () => {
        const city = (cityInput?.value || '').trim() || 'Mumbai';
        weatherText.textContent = `Syncing Open-Meteo weather for ${city}...`;
        try {
            const wx = await fetchLiveWeatherByCity(city);
            applyWeather(wx);
        } catch (err) {
            weatherText.textContent = `Weather lookup failed (${err.message}). Using fallback climate.`;
        }
    });

    gpsBtn?.addEventListener('click', () => {
        if (!navigator.geolocation) {
            fetchBtn?.click();
            return;
        }
        weatherText.textContent = 'Requesting browser GPS coordinates...';
        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                try {
                    const wx = await fetchLiveWeatherByCoords(
                        pos.coords.latitude,
                        pos.coords.longitude,
                        'Your Location'
                    );
                    applyWeather(wx);
                } catch {
                    fetchBtn?.click();
                }
            },
            () => {
                fetchBtn?.click();
            },
            { timeout: 6000 }
        );
    });
}

function initPhotoUpload() {
    const input = document.getElementById('studioPhotoInput');
    const previewWrap = document.getElementById('studioPhotoPreview');
    const thumb = document.getElementById('studioPhotoThumb');
    const hexTag = document.getElementById('studioPhotoHexTag');
    const clearBtn = document.getElementById('studioPhotoClearBtn');

    const handleFile = async (file) => {
        if (!file) return;
        try {
            const result = await analyzeImageFile(file);
            visualContext = result.visualContext;
            if (thumb) thumb.src = result.previewUrl;
            if (hexTag) hexTag.textContent = visualContext.dominantHex;
            if (previewWrap) previewWrap.hidden = false;
            runSynthesis();
        } catch (err) {
            console.warn('Could not inspect uploaded image:', err?.message || err);
        }
    };

    input?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (file) handleFile(file);
    });

    clearBtn?.addEventListener('click', () => {
        visualContext = null;
        if (previewWrap) previewWrap.hidden = true;
        if (input) input.value = '';
        runSynthesis();
    });
}

document.addEventListener('DOMContentLoaded', () => {
    initGoldDustCanvas('#goldDustCanvas');
    mountSharedChrome({ activePage: 'studio' });

    const heightSlider = document.getElementById('studioHeightSlider');
    const weightSlider = document.getElementById('studioWeightSlider');
    if (heightSlider) {
        heightSlider.value = String(profile.heightCm || 170);
        heightSlider.addEventListener('input', () => {
            profile.heightCm = Number(heightSlider.value);
            updateDerivedProfileBadges();
        });
        heightSlider.addEventListener('change', () => {
            saveFitProfile({ ...profile, liveWeather });
            runSynthesis();
        });
    }
    if (weightSlider) {
        weightSlider.value = String(profile.weightKg || 62);
        weightSlider.addEventListener('input', () => {
            profile.weightKg = Number(weightSlider.value);
            updateDerivedProfileBadges();
        });
        weightSlider.addEventListener('change', () => {
            saveFitProfile({ ...profile, liveWeather });
            runSynthesis();
        });
    }

    renderPills();
    updateDerivedProfileBadges();
    initEngineControls();
    initWeatherControls();
    initPhotoUpload();

    document.getElementById('btnGenerateStudioReport')?.addEventListener('click', runSynthesis);
    document.getElementById('btnDownloadReportPng')?.addEventListener('click', downloadCuratedPng);
    document.getElementById('btnPrintReport')?.addEventListener('click', () => window.print());
    document.getElementById('btnShopMatchingStore')?.addEventListener('click', () => {
        saveFitProfile({ ...profile, liveWeather });
    });

    runSynthesis();
});
