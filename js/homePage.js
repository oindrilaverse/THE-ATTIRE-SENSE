import { initGoldDustCanvas } from './goldDustCanvas.js';
import { initDroneCursor } from './droneCursor.js';
import { initDroneFlight, SUITE_03_DOME_ITEMS } from './droneFlight.js';
import { mountSharedChrome } from './sharedNav.js';
import { formatINR } from './catalog.js';
import { loadFitProfile, predictSizeFromProfile, loadWishlist } from './fitStudio.js';

function initHeroVideoObserver() {
    const headerContent = document.querySelector('.header-content');
    const siteHeader = document.querySelector('.site-header');
    const bgVideo = document.querySelector('.bg-video');
    if (!siteHeader) return;

    const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

    // Fallback for prefers-reduced-motion: keep video paused and zero scroll parallax
    if (reducedMotion && bgVideo) {
        bgVideo.removeAttribute('autoplay');
        bgVideo.pause();
    }

    // Pause bgvideo.mp4 decoder when hero scrolls offscreen to free GPU cycles for FPV stage
    if (bgVideo && !reducedMotion && 'IntersectionObserver' in window) {
        const videoObserver = new IntersectionObserver(
            (entries) => {
                const entry = entries[0];
                if (!entry) return;
                if (entry.isIntersecting) {
                    bgVideo.play().catch(() => {});
                } else if (!bgVideo.paused) {
                    bgVideo.pause();
                }
            },
            { threshold: 0.02 }
        );
        videoObserver.observe(siteHeader);
    }

    if (!headerContent || reducedMotion) return;

    let heroRaf = null;
    let cachedHeaderLimit = siteHeader.offsetHeight || window.innerHeight;
    let settledOutOfHero = false;

    let resizeTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            cachedHeaderLimit = siteHeader.offsetHeight || window.innerHeight;
        }, 120);
    }, { passive: true });

    const syncHeroParallax = () => {
        heroRaf = null;
        const y = window.scrollY || 0;
        if (y <= cachedHeaderLimit) {
            settledOutOfHero = false;
            const ratio = Math.min(1, y / cachedHeaderLimit);
            headerContent.style.willChange = 'transform, opacity';
            headerContent.style.transform = y === 0 ? 'none' : `translate3d(0, ${Math.round(y * 0.24)}px, 0)`;
            headerContent.style.opacity = String(Math.max(0.18, 1 - ratio * 0.88));
        } else if (!settledOutOfHero) {
            settledOutOfHero = true;
            headerContent.style.willChange = 'auto';
        }
    };

    window.addEventListener('scroll', () => {
        if (!heroRaf) heroRaf = requestAnimationFrame(syncHeroParallax);
    }, { passive: true });
}

function hydrateHomePreviewSignals() {
    const fitBadge = document.getElementById('homeFitSyncPill');
    const droneClimateChip = document.getElementById('dfClimateChip');
    const droneWishChip = document.getElementById('dfWishCountChip');

    const profile = loadFitProfile();
    const predictedSize = predictSizeFromProfile(profile);

    if (fitBadge) {
        fitBadge.textContent = `Biometric Fit Ready · Size ${predictedSize} (${profile.heightCm} cm · ${profile.weightKg} kg)`;
    }

    if (droneClimateChip) {
        const wx = profile.liveWeather;
        droneClimateChip.textContent = wx && wx.city
            ? `${wx.city}: ${wx.tempC}°C · ${wx.humidityPct}% RH (${wx.conditionLabel})`
            : `Mumbai: 28°C · Humid (140 GSM Breathable Silk & Organza)`;
    }

    if (droneWishChip) {
        const savedCount = loadWishlist().size;
        droneWishChip.textContent = `${savedCount} Saved Lookbook ${savedCount === 1 ? 'Piece' : 'Pieces'}`;
    }
}

function bindVaultPedestals(cartController) {
    document.querySelectorAll('.vault-add-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const skuId = btn.dataset.sku;
            const match = SUITE_03_DOME_ITEMS.find((item) => item.sku === skuId);
            if (!match || !cartController) return;

            const size = predictSizeFromProfile(loadFitProfile());
            cartController.addItem(
                {
                    sku: match.sku,
                    title: match.title,
                    brand: match.brand,
                    price: match.price,
                    colorHex: match.colorHex,
                    image: match.image,
                },
                size,
                true
            );
            const origText = btn.textContent;
            btn.textContent = `Added · Size ${size} ✓`;
            setTimeout(() => {
                btn.textContent = origText;
            }, 1400);
        });
    });

    document.querySelectorAll('.vault-price[data-sku]').forEach((el) => {
        const match = SUITE_03_DOME_ITEMS.find((item) => item.sku === el.dataset.sku);
        if (match) el.textContent = formatINR(match.price);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    initGoldDustCanvas('#goldDustCanvas');
    initDroneCursor();
    const chrome = mountSharedChrome({ activePage: 'home' });
    initDroneFlight('#droneFlightSection', {
        cartController: chrome?.cartController,
        onWishlistUpdated: () => {
            chrome?.updateNavWishlistCount();
            hydrateHomePreviewSignals();
        }
    });
    bindVaultPedestals(chrome?.cartController);
    initHeroVideoObserver();
    hydrateHomePreviewSignals();
});
