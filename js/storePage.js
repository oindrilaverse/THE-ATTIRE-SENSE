import { initGoldDustCanvas } from './goldDustCanvas.js';
import { mountSharedChrome } from './sharedNav.js';
import {
    PRODUCT_CATALOG,
    PRODUCT_FALLBACK_IMAGE,
    formatINR
} from './catalog.js';
import {
    loadFitProfile,
    predictSizeFromProfile,
    loadWishlist,
    toggleWishlistCode
} from './fitStudio.js';

let chrome = null;
let profile = loadFitProfile();
let predictedSize = predictSizeFromProfile({
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    bodyShape: profile.bodyShape
});

let activeFilter = 'all';
let activeSort = 'match';
const selectedSizes = new Map();
let qvCurrentSku = null;
let qvSelectedSize = null;

function scoreProductForProfile(skuObj, userProfile) {
    let score = 81;

    if (skuObj.occasions?.includes(userProfile.occasion)) score += 9;
    else if (skuObj.occasions?.some((o) => ['Formal/Event', 'Party/Club'].includes(o))) score += 4;

    const climateTag = userProfile.liveWeather?.climateTag || userProfile.climate || 'Humid/Tropical';
    if (skuObj.climates?.includes(climateTag)) score += 5;
    else if (skuObj.climates?.includes('Mild/Breezy')) score += 2;

    if (skuObj.colorHex === '#FAF8F5' || skuObj.colorHex === '#C9A227' || skuObj.colorHex === '#0B0C10') {
        score += 3;
    }

    return Math.min(99, Math.max(76, score));
}

function getPreferredSize(skuObj) {
    if (selectedSizes.has(skuObj.sku)) return selectedSizes.get(skuObj.sku);
    const sizes = skuObj.sizes || ['Free Size'];
    if (sizes.includes(predictedSize)) return predictedSize;
    if (sizes.includes('M')) return 'M';
    return sizes[0];
}

function syncHeroAndCounts() {
    profile = loadFitProfile();
    predictedSize = predictSizeFromProfile({
        heightCm: profile.heightCm,
        weightKg: profile.weightKg,
        bodyShape: profile.bodyShape
    });

    const fitBadge = document.getElementById('storeFitSyncBadge');
    const wxSub = document.getElementById('storeWeatherSyncSub');
    if (fitBadge) {
        fitBadge.textContent = `Recommended for your ${profile.heightCm} cm / ${profile.weightKg} kg (${profile.bodyShape}) profile · Size ${predictedSize}`;
    }
    if (wxSub) {
        const wx = profile.liveWeather;
        if (wx && wx.city) {
            wxSub.textContent = `Climate Sync: ${wx.city} (${wx.tempC}°C · ${wx.humidityPct}% RH · ${wx.conditionLabel})`;
        } else {
            wxSub.textContent = `${profile.seasonLabel || 'Monsoon / Humid'} · Occasion: ${profile.occasion || 'Formal/Event'}`;
        }
    }

    const wishlist = loadWishlist();
    const inlineCount = document.getElementById('storeSavedCountInline');
    if (inlineCount) inlineCount.textContent = String(wishlist.size);
    chrome?.updateNavWishlistCount();
}

function getFilteredSortedItems() {
    const wishlist = loadWishlist();
    const scored = PRODUCT_CATALOG.map((item) => ({
        ...item,
        matchScore: scoreProductForProfile(item, profile)
    }));

    const filtered = scored.filter((item) => {
        if (activeFilter === 'all') return true;
        if (activeFilter === 'under7500') return item.price <= 7500;
        if (activeFilter === 'saved') return wishlist.has(item.sku);
        return item.department === activeFilter;
    });

    filtered.sort((a, b) => {
        if (activeSort === 'price-asc') return a.price - b.price;
        if (activeSort === 'price-desc') return b.price - a.price;
        return b.matchScore - a.matchScore || a.price - b.price;
    });

    return filtered;
}

function openQuickView(skuObj) {
    qvCurrentSku = skuObj;
    qvSelectedSize = getPreferredSize(skuObj);

    const modal = document.getElementById('productQuickViewModal');
    const backdrop = document.getElementById('quickViewBackdrop');
    if (!modal || !backdrop) return;

    const img = document.getElementById('qvImage');
    img.src = skuObj.image || PRODUCT_FALLBACK_IMAGE;
    img.onerror = () => {
        if (img.src !== PRODUCT_FALLBACK_IMAGE) img.src = PRODUCT_FALLBACK_IMAGE;
    };

    document.getElementById('qvMatchPill').textContent = `${skuObj.matchScore || 94}% Match`;
    document.getElementById('qvBrand').textContent = skuObj.brand.toUpperCase();
    document.getElementById('qvSku').textContent = skuObj.sku;
    document.getElementById('qvTitle').textContent = skuObj.title;
    document.getElementById('qvPrice').textContent = formatINR(skuObj.price);
    document.getElementById('qvOrigPrice').textContent = skuObj.originalPrice > skuObj.price ? formatINR(skuObj.originalPrice) : '';

    const lowStock = skuObj.stockCount <= 6;
    const stockBadge = document.getElementById('qvStockBadge');
    stockBadge.textContent = lowStock ? `Only ${skuObj.stockCount} Left` : 'In Stock · Low Return Risk';
    stockBadge.className = `quickview-stock ${lowStock ? 'low' : ''}`;

    document.getElementById('qvFitNote').textContent = skuObj.fitNote;
    document.getElementById('qvFabrics').textContent = `Materials: ${(skuObj.fabrics || []).join(' · ')} (${skuObj.colorName})`;
    document.getElementById('qvPersonalizedFit').textContent =
        skuObj.sizes.includes(predictedSize)
            ? `Auto-selected Size ${predictedSize} matched to your ${profile.heightCm} cm / ${profile.weightKg} kg profile.`
            : `Crafted in ${skuObj.sizes.join(', ')} with universal royal drape balance.`;

    const pillsWrap = document.getElementById('qvSizePills');
    pillsWrap.innerHTML = skuObj.sizes.map((s) => `
        <button type="button" class="size-pill ${s === qvSelectedSize ? 'selected' : ''}" data-size="${s}">${s}</button>
    `).join('');

    pillsWrap.querySelectorAll('.size-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
            qvSelectedSize = btn.dataset.size;
            selectedSizes.set(skuObj.sku, qvSelectedSize);
            pillsWrap.querySelectorAll('.size-pill').forEach((b) => b.classList.toggle('selected', b.dataset.size === qvSelectedSize));
            renderStoreGrid();
        });
    });

    const syncWishBtn = () => {
        const saved = loadWishlist().has(skuObj.sku);
        const wBtn = document.getElementById('qvWishBtn');
        wBtn.textContent = saved ? '♥ Saved' : '♡ Save';
        wBtn.classList.toggle('saved', saved);
    };
    syncWishBtn();

    document.getElementById('qvWishBtn').onclick = () => {
        toggleWishlistCode(skuObj.sku);
        syncWishBtn();
        syncHeroAndCounts();
        renderStoreGrid();
    };

    document.getElementById('qvAddBtn').onclick = () => {
        chrome?.cartController.addItem(skuObj, qvSelectedSize, true);
        closeQuickView();
    };

    modal.classList.add('open');
    backdrop.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
}

function closeQuickView() {
    const modal = document.getElementById('productQuickViewModal');
    const backdrop = document.getElementById('quickViewBackdrop');
    if (modal) {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
    }
    if (backdrop) backdrop.classList.remove('open');
}

function renderStoreGrid() {
    const grid = document.getElementById('storeGrid');
    const countEl = document.getElementById('storeResultCount');
    if (!grid) return;

    const wishlist = loadWishlist();
    const items = getFilteredSortedItems();
    if (countEl) {
        countEl.textContent = `Showing ${items.length} Royal Couture ${items.length === 1 ? 'Piece' : 'Pieces'}`;
    }

    if (items.length === 0) {
        grid.innerHTML = `
            <div class="store-empty-box">
                <h3>No saved items in your lookbook yet</h3>
                <p>Tap the ♥ icon on any saree, bandhgala, or couture accessory to save pieces here.</p>
                <button type="button" class="ivory-btn-gold" id="btnResetStoreFilter">View All 18 Royal Drops</button>
            </div>
        `;
        document.getElementById('btnResetStoreFilter')?.addEventListener('click', () => {
            setFilter('all');
        });
        return;
    }

    grid.innerHTML = '';

    items.forEach((skuObj) => {
        const chosenSize = getPreferredSize(skuObj);
        const isSaved = wishlist.has(skuObj.sku);
        const isLowStock = skuObj.stockCount <= 6;
        const autoFitApplied = skuObj.sizes.includes(predictedSize);

        const card = document.createElement('article');
        card.className = 'sku-card store-sku-card';

        card.innerHTML = `
            <div class="sku-media-wrap">
                <img src="${skuObj.image}" alt="${skuObj.title}" loading="lazy" decoding="async">
                <span class="sku-match-float">${skuObj.matchScore}% Match</span>
                <span class="sku-stock-float ${isLowStock ? 'low' : ''}">
                    ${isLowStock ? `Only ${skuObj.stockCount} Left` : 'In Stock'}
                </span>
                <button type="button" class="sku-wish-float ${isSaved ? 'saved' : ''}" aria-label="Save ${skuObj.title} to lookbook" title="Save to lookbook">
                    ${isSaved ? '♥' : '♡'}
                </button>
            </div>
            <div class="sku-card-body">
                <div class="sku-brand-row">
                    <span class="sku-brand-tag">${skuObj.brand}</span>
                    <span class="sku-code-tag">${skuObj.department}</span>
                </div>
                <h4 class="sku-title" role="button" tabindex="0">${skuObj.title}</h4>
                <div class="sku-price-row">
                    <span class="sku-price-main">${formatINR(skuObj.price)}</span>
                    ${skuObj.originalPrice > skuObj.price ? `<span class="sku-price-orig">${formatINR(skuObj.originalPrice)}</span>` : ''}
                    <span class="sku-swatch-pill">
                        <i style="background:${skuObj.colorHex}"></i>${skuObj.colorName}
                    </span>
                </div>
                <p class="sku-telemetry-line">${skuObj.fitNote}</p>
                ${autoFitApplied ? `<div class="sku-auto-fit-tag">Recommended for your ${profile.heightCm}cm / ${profile.weightKg}kg profile · Size ${predictedSize}</div>` : ''}
                <div class="sku-size-pills">
                    ${skuObj.sizes.map((s) => `
                        <button type="button" class="size-pill ${s === chosenSize ? 'selected' : ''}" data-size="${s}">${s}</button>
                    `).join('')}
                </div>
                <button type="button" class="sku-add-btn">Add to Bag · ${formatINR(skuObj.price)}</button>
            </div>
        `;

        const img = card.querySelector('img');
        img.addEventListener('error', () => {
            if (img.src !== PRODUCT_FALLBACK_IMAGE) img.src = PRODUCT_FALLBACK_IMAGE;
        });

        card.querySelector('.sku-media-wrap').addEventListener('click', (e) => {
            if (e.target.closest('.sku-wish-float')) return;
            openQuickView(skuObj);
        });
        card.querySelector('.sku-title').addEventListener('click', () => openQuickView(skuObj));

        card.querySelector('.sku-wish-float').addEventListener('click', (e) => {
            e.stopPropagation();
            const res = toggleWishlistCode(skuObj.sku);
            e.currentTarget.classList.toggle('saved', res.saved);
            e.currentTarget.textContent = res.saved ? '♥' : '♡';
            syncHeroAndCounts();
            if (activeFilter === 'saved') renderStoreGrid();
        });

        card.querySelectorAll('.size-pill').forEach((pill) => {
            pill.addEventListener('click', () => {
                selectedSizes.set(skuObj.sku, pill.dataset.size);
                card.querySelectorAll('.size-pill').forEach((p) => p.classList.toggle('selected', p === pill));
            });
        });

        card.querySelector('.sku-add-btn').addEventListener('click', () => {
            const sizeToAdd = getPreferredSize(skuObj);
            chrome?.cartController.addItem(skuObj, sizeToAdd, true);
        });

        grid.appendChild(card);
    });
}

function setFilter(nextFilter) {
    activeFilter = nextFilter;
    document.querySelectorAll('.store-filter-pill').forEach((pill) => {
        pill.classList.toggle('active', pill.dataset.filter === nextFilter);
    });
    renderStoreGrid();
}

function addCompleteFestiveLook() {
    const scored = PRODUCT_CATALOG.map((item) => ({
        item,
        score: scoreProductForProfile(item, profile)
    })).sort((a, b) => b.score - a.score);

    const sareeLead = scored.find((x) => x.item.department === 'Sarees & Drapes')?.item;
    const indoLead = scored.find((x) => x.item.department === 'Indo-Western' || x.item.department === 'Royal Tailoring')?.item;
    const accLead = scored.find((x) => x.item.department === 'Footwear & Accessories')?.item;

    const entries = [sareeLead, indoLead, accLead]
        .filter(Boolean)
        .map((skuObj) => ({ skuObj, size: getPreferredSize(skuObj) }));

    if (entries.length > 0) {
        chrome?.cartController.addBundle(entries);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initGoldDustCanvas('#goldDustCanvas');
    chrome = mountSharedChrome({
        activePage: 'store',
        onWishlistPillClick: () => {
            setFilter(activeFilter === 'saved' ? 'all' : 'saved');
            document.getElementById('storeGrid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });

    syncHeroAndCounts();
    renderStoreGrid();

    document.querySelectorAll('.store-filter-pill').forEach((btn) => {
        btn.addEventListener('click', () => setFilter(btn.dataset.filter));
    });

    document.getElementById('storeSortSelect')?.addEventListener('change', (e) => {
        activeSort = e.target.value;
        renderStoreGrid();
    });

    document.getElementById('btnCompleteFestiveLook')?.addEventListener('click', addCompleteFestiveLook);
    document.getElementById('qvCloseBtn')?.addEventListener('click', closeQuickView);
    document.getElementById('quickViewBackdrop')?.addEventListener('click', closeQuickView);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeQuickView();
    });

    window.addEventListener('storage', () => {
        syncHeroAndCounts();
        renderStoreGrid();
    });
});
