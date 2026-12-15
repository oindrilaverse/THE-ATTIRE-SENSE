import { initGoldDustCanvas } from './goldDustCanvas.js';
import { mountSharedChrome } from './sharedNav.js';
import { PRODUCT_CATALOG, formatINR } from './catalog.js';
import { loadFitProfile, predictSizeFromProfile } from './fitStudio.js';

function initHeroParallax() {
    const headerContent = document.querySelector('.header-content');
    const siteHeader = document.querySelector('.site-header');
    if (!headerContent || !siteHeader) return;

    window.addEventListener('scroll', () => {
        const y = window.scrollY || 0;
        const limit = siteHeader.offsetHeight || window.innerHeight;
        if (y <= limit) {
            const ratio = Math.min(1, y / limit);
            headerContent.style.transform = `translateY(${Math.round(y * 0.24)}px)`;
            headerContent.style.opacity = String(Math.max(0.18, 1 - ratio * 0.88));
        }
    }, { passive: true });
}

function hydrateHomePreviewSignals() {
    const fitBadge = document.getElementById('homeFitSyncPill');
    const catalogStat = document.getElementById('homeCatalogCount');
    const sareeStat = document.getElementById('homeStartingPrice');

    const profile = loadFitProfile();
    const predictedSize = predictSizeFromProfile(profile);

    if (fitBadge) {
        fitBadge.textContent = `Biometric Fit Ready · Size ${predictedSize} (${profile.heightCm} cm · ${profile.weightKg} kg)`;
    }

    if (catalogStat) {
        catalogStat.textContent = `${PRODUCT_CATALOG.length} Royal & Fusion Drops`;
    }

    if (sareeStat && PRODUCT_CATALOG.length > 0) {
        const minPrice = Math.min(...PRODUCT_CATALOG.map((item) => item.price));
        sareeStat.textContent = `From ${formatINR(minPrice)}`;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initGoldDustCanvas('#goldDustCanvas');
    mountSharedChrome({ activePage: 'home' });
    initHeroParallax();
    hydrateHomePreviewSignals();
});
