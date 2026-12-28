/**
 * AttireSense — 60fps Scroll-Driven FPV Flight + Zero-Jitter Spatial Suite 03
 * Clamped dt · Hard epsilon snap (< 0.0005) · Dynamic active-only will-change
 * Interactive text/popovers strictly outside scaled/tilted GPU layers.
 */

import { formatINR } from './catalog.js';
import {
  loadFitProfile,
  saveFitProfile,
  predictSizeFromProfile,
  formatHeightImperial,
  formatWeightLbs,
  loadWishlist,
  toggleWishlistCode,
} from './fitStudio.js';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeInOutQuart = (t) => {
  const x = clamp01(t);
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
};

const BEAT_RANGES = [
  { start: 0.00, end: 0.15, code: 'CUTAWAY', altStart: 12,  altEnd: 82  },
  { start: 0.15, end: 0.32, code: 'SUITE 01', altStart: 82,  altEnd: 168 },
  { start: 0.32, end: 0.49, code: 'SUITE 02', altStart: 168, altEnd: 256 },
  { start: 0.49, end: 0.68, code: 'SUITE 03', altStart: 256, altEnd: 348 },
  { start: 0.68, end: 0.85, code: 'SUITE 04', altStart: 348, altEnd: 425 },
  { start: 0.85, end: 1.00, code: 'SKYLINE ASCENT', altStart: 425, altEnd: 480 },
];

export const SUITE_03_DOME_ITEMS = [
  {
    id: 'left-dome',
    sku: 'AS-SR-101',
    title: 'Chandni Off-White Tissue Saree',
    brand: 'Kala & Loom',
    price: 8499,
    badge: '98% Match',
    fitNote: '60-sec pre-draped pleats · Featherlight 95 GSM handloom tissue silk.',
    image: 'assets/products/ivory-saree.png',
    colorHex: '#FAF8F5',
    xPct: 36.0,
    yPct: 58.0,
    popoverSide: 'right',
  },
  {
    id: 'center-dome',
    sku: 'AS-SR-102',
    title: 'Noor Champagne Gold Organza Saree',
    brand: 'Kala & Loom',
    price: 11999,
    badge: 'Low Stock',
    fitNote: 'Hand-woven antique zari border · Breathable silk organza.',
    image: 'assets/products/royal-gold-saree.png',
    colorHex: '#C9A227',
    xPct: 50.0,
    yPct: 58.0,
    popoverSide: 'right',
  },
  {
    id: 'right-dome',
    sku: 'AS-SR-103',
    title: 'Begum Royal Black Velvet Drape',
    brand: 'Rani & Co.',
    price: 14500,
    badge: 'Festive Edit',
    fitNote: 'Hand-sequined midnight velvet pallu · Tailored evening cocktail fit.',
    image: 'assets/products/black-cocktail-saree.png',
    colorHex: '#0B0C10',
    xPct: 63.8,
    yPct: 59.0,
    popoverSide: 'left',
  },
  {
    id: 'far-right-alcove',
    sku: 'AS-SR-104',
    title: 'Zoya Ivory Chikankari Saree',
    brand: 'Awadh Atelier',
    price: 6999,
    badge: 'Breathable',
    fitNote: '110 GSM pure georgette Lucknowi chikankari · Airy summer weave.',
    image: 'assets/products/pearl-anarkali.png',
    colorHex: '#F6F1E7',
    xPct: 87.5,
    yPct: 60.0,
    popoverSide: 'left',
  },
];

export function initDroneFlight(sectionSelector = '#droneFlightSection', { cartController = null, onWishlistUpdated = null } = {}) {
  const section = document.querySelector(sectionSelector);
  if (!section) return;

  const bridgeEl = document.getElementById('stardustBridge');
  const bridgeStage = bridgeEl?.querySelector('#bridgeStage');
  const stickyStage = section.querySelector('.drone-sticky-stage');
  const gimbalRig = section.querySelector('#droneGimbalRig');
  const plates = Array.from(section.querySelectorAll('.drone-plate-layer'));
  const overlays = Array.from(section.querySelectorAll('.drone-beat-overlay'));
  const telemetryReadout = section.querySelector('#dfTelemetryReadout');
  const telemetryFill = section.querySelector('#dfTelemetryFill');
  const railButtons = Array.from(section.querySelectorAll('.df-rail-btn'));
  const toastEl = section.querySelector('#dfToastNotice');

  const hotspotsLayer = section.querySelector('#suite03HotspotsLayer');
  const popoverEl = section.querySelector('#suite03SpatialPopover');

  const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

  let targetProgress = 0;
  let currentProgress = reducedMotion ? 0.58 : 0;

  let targetBridgeT = 0;
  let currentBridgeT = 0;

  let targetTiltX = 0;
  let targetTiltY = 0;
  let currentTiltX = 0;
  let currentTiltY = 0;
  let isHoveringPopover = false;
  let inViewport = true;
  let rafId = null;
  let lastNow = performance.now();
  let toastTimer = null;
  let lastStardustMode = '';
  let scrollDirty = false;

  let cachedViewportH = window.innerHeight || 900;
  let cachedSectionTop = 0;
  let cachedScrollable = 1;
  let cachedBridgeTop = 0;

  const prevPlateOp = new Array(plates.length).fill(-1);
  const prevOverlayOp = new Array(overlays.length).fill(-1);

  let activeDomeItem = null;
  let activePopoverSize = null;

  const showToast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 2600);
  };

  const measureGeometry = () => {
    cachedViewportH = Math.max(1, window.innerHeight || 900);
    const scrollY = window.scrollY || 0;
    cachedSectionTop = section.getBoundingClientRect().top + scrollY;
    cachedScrollable = Math.max(1, section.offsetHeight - cachedViewportH);
    cachedBridgeTop = bridgeEl ? bridgeEl.getBoundingClientRect().top + scrollY : cachedSectionTop;
  };

  const computeScrollTargets = () => {
    const scrollY = window.scrollY || 0;
    const p = clamp01((scrollY - cachedSectionTop) / cachedScrollable);
    const bT = bridgeEl
      ? clamp01((scrollY - cachedBridgeTop) / cachedViewportH)
      : 1;
    return { p, bT };
  };

  const getActiveBeatIndex = (p) => {
    for (let i = 0; i < BEAT_RANGES.length; i += 1) {
      const r = BEAT_RANGES[i];
      if (p >= r.start && (p < r.end || i === BEAT_RANGES.length - 1)) return i;
    }
    return 0;
  };

  const renderFrame = (p, bT, tiltX, tiltY) => {
    if (bridgeStage) {
      const bridgeStageOp = 1 - easeInOutQuart(clamp01((bT - 0.25) / 0.55));
      const driftY = -bT * 42;
      const bScale = 1 - easeInOutQuart(bT) * 0.04;
      bridgeStage.style.opacity = bridgeStageOp.toFixed(3);
      bridgeStage.style.transform = `translate3d(0, ${driftY.toFixed(1)}px, 0) scale(${bScale.toFixed(3)})`;
    }

    // Subtle gimbal tilt on plate stack ONLY (never on interactive overlays or Suite 03 hotspots)
    if (gimbalRig) {
      const damp = isHoveringPopover || reducedMotion ? 0 : 1;
      const rx = tiltX * damp;
      const ry = tiltY * damp;
      if (Math.abs(rx) < 0.005 && Math.abs(ry) < 0.005) {
        gimbalRig.style.transform = 'none';
      } else {
        const shiftX = (ry * -3.0).toFixed(2);
        const shiftY = (rx * 2.5).toFixed(2);
        gimbalRig.style.transform = `translate3d(${shiftX}px, ${shiftY}px, 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      }
    }

    const activeIdx = getActiveBeatIndex(p);
    const activeBeat = BEAT_RANGES[activeIdx];
    const localBeatT = clamp01((p - activeBeat.start) / Math.max(0.01, activeBeat.end - activeBeat.start));

    const altM = Math.round(activeBeat.altStart + localBeatT * (activeBeat.altEnd - activeBeat.altStart));
    if (telemetryReadout) {
      telemetryReadout.textContent = `ALT ${String(altM).padStart(3, '0')}M · ${activeBeat.code}`;
    }
    if (telemetryFill) {
      telemetryFill.style.width = `${Math.max(5, Math.round(p * 100))}%`;
    }

    const transWindow = 0.036;

    for (let idx = 0; idx < plates.length; idx += 1) {
      const plate = plates[idx];
      const r = BEAT_RANGES[idx];
      const len = Math.max(0.01, r.end - r.start);
      const norm = clamp01((p - r.start) / len);

      let opacity = 0;
      let scale = 1.0;
      let translateY = 0;

      if (idx === 0 && p <= r.end + transWindow) {
        const crystalIn = easeInOutQuart(clamp01((bT - 0.22) / 0.65));
        const fadeOut = p > r.end - transWindow
          ? 1 - easeInOutQuart((p - (r.end - transWindow)) / (transWindow * 2))
          : 1;
        opacity = clamp01(Math.min(crystalIn, fadeOut));
        const pushPortion = Math.max(0, norm - 0.78) / 0.22;
        const entryScale = 0.96 + crystalIn * 0.04;
        scale = entryScale + easeInOutQuart(pushPortion) * 0.16;
        translateY = (1 - crystalIn) * 18;
      } else if (idx === BEAT_RANGES.length - 1 && p >= r.start - transWindow) {
        const fadeIn = p < r.start + transWindow
          ? easeInOutQuart((p - (r.start - transWindow)) / (transWindow * 2))
          : 1;
        opacity = clamp01(fadeIn);
        scale = 1.04 - easeInOutQuart(norm) * 0.04;
      } else if (p >= r.start - transWindow && p <= r.end + transWindow) {
        const fadeIn = p < r.start + transWindow
          ? easeInOutQuart((p - (r.start - transWindow)) / (transWindow * 2))
          : 1;
        const fadeOut = p > r.end - transWindow
          ? 1 - easeInOutQuart((p - (r.end - transWindow)) / (transWindow * 2))
          : 1;
        opacity = clamp01(Math.min(fadeIn, fadeOut));
        // Hold crisp at scale(1.0) during resting band (norm <= 0.8), subtle exit push only at end
        const pushPortion = Math.max(0, norm - 0.8) / 0.2;
        scale = 1.0 + easeInOutQuart(pushPortion) * 0.1;
      }

      // Skip redundant DOM style writes on invisible already-zeroed plates
      if (opacity === 0 && prevPlateOp[idx] === 0 && idx !== activeIdx) {
        continue;
      }
      prevPlateOp[idx] = opacity;

      plate.style.opacity = opacity.toFixed(3);
      plate.style.zIndex = String(idx === activeIdx ? 3 : idx < activeIdx ? 2 : 1);
      // Keep will-change strictly on the currently active beat plate only
      plate.style.willChange = idx === activeIdx ? 'transform, opacity' : 'auto';
      plate.style.transform =
        Math.abs(translateY) < 0.1 && Math.abs(scale - 1) < 0.001
          ? 'none'
          : `translate3d(0, ${translateY.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;

      if (idx === 5) {
        plate.classList.toggle('drone-hovering', inViewport && opacity > 0.55);
      }
    }

    // Suite 03 Hotspots live outside gimbalRig & scale so rings and popover stay razor-sharp
    if (hotspotsLayer) {
      const s3 = BEAT_RANGES[3];
      const hotIn = p < s3.start + 0.03 ? clamp01((p - s3.start) / 0.03) : 1;
      const hotOut = p > s3.end - 0.03 ? clamp01((s3.end - p) / 0.03) : 1;
      const hotOp = p >= s3.start && p <= s3.end ? Math.min(hotIn, hotOut) : 0;
      hotspotsLayer.style.opacity = hotOp.toFixed(3);
      hotspotsLayer.classList.toggle('interactive', hotOp > 0.65);
      if (hotOp <= 0.1 && popoverEl?.classList.contains('open')) {
        closeSpatialPopover();
      }
    }

    for (let idx = 0; idx < overlays.length; idx += 1) {
      const card = overlays[idx];
      const r = BEAT_RANGES[idx];
      let op = 0;

      if (idx === 0 && p < r.end) {
        const crystalIn = clamp01((bT - 0.78) / 0.22);
        const outOp = p > r.end - 0.025 ? clamp01((r.end - p) / 0.025) : 1;
        op = Math.min(crystalIn, outOp);
      } else if (idx === BEAT_RANGES.length - 1 && p >= r.start) {
        op = clamp01((p - r.start) / 0.04);
      } else if (p >= r.start && p <= r.end) {
        const inOp = clamp01((p - r.start) / 0.03);
        const outOp = clamp01((r.end - p) / 0.025);
        op = Math.min(inOp, outOp);
      }

      if (op === 0 && prevOverlayOp[idx] === 0) {
        continue;
      }
      prevOverlayOp[idx] = op;

      const dy = (1 - op) * 14;
      card.style.opacity = op.toFixed(3);
      card.style.transform = Math.abs(dy) < 0.2
        ? 'translate3d(-50%, 0, 0)'
        : `translate3d(-50%, ${dy.toFixed(1)}px, 0)`;
      card.classList.toggle('interactive', op > 0.6);
    }

    railButtons.forEach((btn, idx) => {
      const isActive = idx === activeIdx;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
      if (isActive) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    });

    let nextMode = 'drift';
    if (bT > 0.02 && bT < 0.92 && p <= 0.02) nextMode = 'converge';
    else if (p >= 0.83) nextMode = 'ascend';
    if (nextMode !== lastStardustMode) {
      lastStardustMode = nextMode;
      window.dispatchEvent(new CustomEvent('attire:stardust-mode', { detail: { mode: nextMode } }));
    }
  };

  const loop = (now) => {
    if (scrollDirty) {
      scrollDirty = false;
      const { p, bT } = computeScrollTargets();
      targetProgress = p;
      targetBridgeT = bT;
    }

    const dt = Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000));
    lastNow = now;
    const frameScale = dt * 60;

    const pAlpha = 1 - Math.pow(1 - 0.075, frameScale);
    const bAlpha = 1 - Math.pow(1 - 0.095, frameScale);
    const tAlpha = 1 - Math.pow(1 - 0.085, frameScale);

    const pDiff = targetProgress - currentProgress;
    const bDiff = targetBridgeT - currentBridgeT;
    const xDiff = targetTiltX - currentTiltX;
    const yDiff = targetTiltY - currentTiltY;

    // Hard epsilon snap (< 0.0005) to eliminate infinite sub-pixel lerp vibration
    if (
      Math.abs(pDiff) < 0.0005 &&
      Math.abs(bDiff) < 0.0005 &&
      Math.abs(xDiff) < 0.0005 &&
      Math.abs(yDiff) < 0.0005
    ) {
      currentProgress = targetProgress;
      currentBridgeT = targetBridgeT;
      currentTiltX = targetTiltX;
      currentTiltY = targetTiltY;
      renderFrame(currentProgress, currentBridgeT, currentTiltX, currentTiltY);
      rafId = null;
      return;
    }

    currentProgress += pDiff * pAlpha;
    currentBridgeT += bDiff * bAlpha;
    currentTiltX += xDiff * tAlpha;
    currentTiltY += yDiff * tAlpha;

    if (Math.abs(targetProgress - currentProgress) < 0.0005) currentProgress = targetProgress;
    if (Math.abs(targetBridgeT - currentBridgeT) < 0.0005) currentBridgeT = targetBridgeT;
    if (Math.abs(targetTiltX - currentTiltX) < 0.0005) currentTiltX = targetTiltX;
    if (Math.abs(targetTiltY - currentTiltY) < 0.0005) currentTiltY = targetTiltY;

    renderFrame(currentProgress, currentBridgeT, currentTiltX, currentTiltY);
    rafId = requestAnimationFrame(loop);
  };

  const requestTick = () => {
    if (!rafId) {
      lastNow = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  };

  const scrollToBeat = (beatProgress) => {
    measureGeometry();
    const destY = cachedSectionTop + clamp01(beatProgress) * cachedScrollable;
    window.scrollTo({ top: destY, behavior: 'smooth' });
  };

  function closeSpatialPopover() {
    if (!popoverEl) return;
    popoverEl.classList.remove('open');
    activeDomeItem = null;
    isHoveringPopover = false;
    hotspotsLayer?.querySelectorAll('.dome-hotspot-btn').forEach((b) => {
      b.classList.remove('active');
      b.setAttribute('aria-pressed', 'false');
    });
  }

  function openSpatialPopover(item) {
    if (!popoverEl) return;
    activeDomeItem = item;
    const profile = loadFitProfile();
    activePopoverSize = predictSizeFromProfile(profile);

    hotspotsLayer?.querySelectorAll('.dome-hotspot-btn').forEach((b) => {
      const isThis = b.dataset.domeId === item.id;
      b.classList.toggle('active', isThis);
      b.setAttribute('aria-pressed', String(isThis));
    });

    if (item.popoverSide === 'left') {
      popoverEl.style.left = 'auto';
      popoverEl.style.right = `${Math.max(8, 100 - item.xPct + 3.5)}%`;
    } else {
      popoverEl.style.right = 'auto';
      popoverEl.style.left = `${Math.min(62, item.xPct + 3.5)}%`;
    }
    popoverEl.style.top = `${Math.max(18, Math.min(48, item.yPct - 18))}%`;

    const isSaved = loadWishlist().has(item.sku);
    const sizes = ['XS', 'S', 'M', 'L', 'XL'];

    popoverEl.innerHTML = `
      <div class="sp-pop-top">
        <span class="sp-pop-badge">${item.badge} · Size ${activePopoverSize} Recommended</span>
        <button type="button" class="sp-pop-close" id="spPopCloseBtn" aria-label="Close product card">&times;</button>
      </div>
      <div class="sp-pop-brand">${item.brand} · ${item.sku}</div>
      <h4 class="sp-pop-title">${item.title}</h4>
      <div class="sp-pop-price">${formatINR(item.price)}</div>
      <p class="sp-pop-note">${item.fitNote}</p>
      <div class="sp-pop-sizes" id="spPopSizes">
        ${sizes.map((s) => `<button type="button" class="size-pill ${s === activePopoverSize ? 'selected' : ''}" data-size="${s}" aria-label="Select size ${s}">${s}</button>`).join('')}
      </div>
      <div class="sp-pop-actions">
        <button type="button" class="sp-pop-add" id="spPopAddBtn" aria-label="Add ${item.title} to Royal Bag">Add to Bag — ${formatINR(item.price)}</button>
        <button type="button" class="sp-pop-wish ${isSaved ? 'saved' : ''}" id="spPopWishBtn" aria-label="Save ${item.title} to Wishlist">
          ${isSaved ? '♥ Saved' : '♥ Wishlist'}
        </button>
      </div>
      <a href="./store.html" class="sp-pop-store-link" aria-label="Browse all 18 silhouettes in the Royal Store archive">Browse Full 18-Piece Archive &rarr;</a>
    `;

    popoverEl.classList.add('open');

    popoverEl.querySelector('#spPopCloseBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      closeSpatialPopover();
    });

    popoverEl.querySelectorAll('.size-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        activePopoverSize = pill.dataset.size;
        popoverEl.querySelectorAll('.size-pill').forEach((p) => p.classList.toggle('selected', p === pill));
      });
    });

    popoverEl.querySelector('#spPopAddBtn')?.addEventListener('click', () => {
      const skuObj = {
        sku: item.sku,
        title: item.title,
        brand: item.brand,
        price: item.price,
        colorHex: item.colorHex,
        image: item.image,
      };
      cartController?.addItem(skuObj, activePopoverSize || 'M', false);
      showToast(`Added ${item.title} (Size ${activePopoverSize}) to Royal Bag · ${formatINR(item.price)}`);
    });

    popoverEl.querySelector('#spPopWishBtn')?.addEventListener('click', (e) => {
      const res = toggleWishlistCode(item.sku);
      e.currentTarget.classList.toggle('saved', res.saved);
      e.currentTarget.textContent = res.saved ? '♥ Saved' : '♥ Wishlist';
      onWishlistUpdated?.();
      showToast(res.saved ? `Saved ${item.title} to Wishlist ♥` : `Removed ${item.title} from Wishlist`);
    });
  }

  function mountSuite03Hotspots() {
    if (!hotspotsLayer) return;
    const frame = hotspotsLayer.querySelector('#suite03HotspotsFrame') || hotspotsLayer;
    frame.querySelectorAll('.dome-hotspot-btn').forEach((n) => n.remove());

    SUITE_03_DOME_ITEMS.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dome-hotspot-btn';
      btn.dataset.domeId = item.id;
      btn.style.left = `${item.xPct}%`;
      btn.style.top = `${item.yPct}%`;
      btn.setAttribute('aria-label', `${item.title} — ${formatINR(item.price)}`);
      btn.setAttribute('aria-pressed', 'false');
      btn.innerHTML = `
        <span class="dome-hotspot-tag">${item.badge} · ${formatINR(item.price)}</span>
        <span class="dome-hotspot-core"></span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (activeDomeItem?.id === item.id && popoverEl?.classList.contains('open')) {
          closeSpatialPopover();
        } else {
          openSpatialPopover(item);
        }
      });
      frame.appendChild(btn);
    });

    popoverEl?.addEventListener('mouseenter', () => { isHoveringPopover = true; });
    popoverEl?.addEventListener('mouseleave', () => { isHoveringPopover = false; });
    stickyStage?.addEventListener('click', (e) => {
      if (e.target.closest('.suite03-spatial-popover') || e.target.closest('.dome-hotspot-btn')) return;
      if (popoverEl?.classList.contains('open')) closeSpatialPopover();
    });
  }

  function bindSuiteInteractiveControls() {
    section.querySelector('#dfSuite01Go02')?.addEventListener('click', () => scrollToBeat(0.40));
    section.querySelector('#dfSuite01Go03')?.addEventListener('click', () => scrollToBeat(0.58));

    const hSlider = section.querySelector('#dfBioHeightSlider');
    const wSlider = section.querySelector('#dfBioWeightSlider');
    const hVal = section.querySelector('#dfBioHeightVal');
    const wVal = section.querySelector('#dfBioWeightVal');
    const sizeBadge = section.querySelector('#dfFitSyncChip');

    const syncBioUI = (persist = false) => {
      const profile = loadFitProfile();
      if (hSlider) profile.heightCm = Number(hSlider.value);
      if (wSlider) profile.weightKg = Number(wSlider.value);
      const predicted = predictSizeFromProfile(profile);
      profile.predictedSize = predicted;

      if (hVal) hVal.textContent = `${profile.heightCm} cm (${formatHeightImperial(profile.heightCm)})`;
      if (wVal) wVal.textContent = `${profile.weightKg} kg (${formatWeightLbs(profile.weightKg)})`;
      if (sizeBadge) sizeBadge.textContent = `Predicted Fit: Size ${predicted} · ${profile.heightCm} cm / ${profile.weightKg} kg`;

      const navBadge = document.getElementById('homeFitSyncPill');
      if (navBadge) navBadge.textContent = `Biometric Fit Ready · Size ${predicted} (${profile.heightCm} cm · ${profile.weightKg} kg)`;

      if (persist) saveFitProfile(profile);
    };

    const initProfile = loadFitProfile();
    if (hSlider) hSlider.value = String(initProfile.heightCm || 170);
    if (wSlider) wSlider.value = String(initProfile.weightKg || 62);
    syncBioUI(false);

    hSlider?.addEventListener('input', () => syncBioUI(true));
    wSlider?.addEventListener('input', () => syncBioUI(true));

    section.querySelector('#dfAddFestiveCapsuleBtn')?.addEventListener('click', () => {
      const size = predictSizeFromProfile(loadFitProfile());
      const leftSaree = SUITE_03_DOME_ITEMS[0];
      const centerSaree = SUITE_03_DOME_ITEMS[1];
      const kundanStole = {
        sku: 'AS-FA-404',
        title: 'Sculptural Antique Gold Kundan-Vermeil Stole',
        brand: 'Vespera Studio',
        price: 3650,
        colorHex: '#C9A227',
        image: 'assets/products/handloom-stole.png',
      };
      cartController?.addBundle([
        { skuObj: leftSaree, size },
        { skuObj: centerSaree, size },
        { skuObj: kundanStole, size: 'Free Size' },
      ]);
      showToast('Added 3-Piece Festive Capsule (15% Bundle Savings Applied)');
    });
  }

  const updateGimbalFromPoint = (clientX, clientY) => {
    if (reducedMotion || !inViewport) return;
    const nx = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    targetTiltY = nx * 0.95;
    targetTiltX = -ny * 0.95;
    requestTick();
  };

  stickyStage?.addEventListener('mousemove', (e) => {
    updateGimbalFromPoint(e.clientX, e.clientY);
  }, { passive: true });

  stickyStage?.addEventListener('mouseleave', () => {
    targetTiltX = 0;
    targetTiltY = 0;
    requestTick();
  });

  stickyStage?.addEventListener('touchmove', (e) => {
    const touch = e.touches?.[0];
    if (touch) updateGimbalFromPoint(touch.clientX, touch.clientY);
  }, { passive: true });

  railButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      scrollToBeat(parseFloat(btn.dataset.beat || '0'));
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const rect = section.getBoundingClientRect();
    const inStage = rect.top <= window.innerHeight * 0.35 && rect.bottom >= window.innerHeight * 0.55;
    if (!inStage && !(e.ctrlKey || e.metaKey)) return;

    e.preventDefault();
    const activeIdx = getActiveBeatIndex(targetProgress);
    const nextIdx = e.key === 'ArrowDown'
      ? Math.min(railButtons.length - 1, activeIdx + 1)
      : Math.max(0, activeIdx - 1);
    const targetBeat = parseFloat(railButtons[nextIdx]?.dataset.beat || '0.06');
    scrollToBeat(targetBeat);
  });

  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        inViewport = entry.isIntersecting;
        if (!inViewport) {
          plates[5]?.classList.remove('drone-hovering');
        } else {
          renderFrame(currentProgress, currentBridgeT, currentTiltX, currentTiltY);
        }
      },
      { threshold: 0.01 }
    );
    sectionObserver.observe(section);
  }

  const handleScroll = () => {
    if (reducedMotion) return;
    scrollDirty = true;
    requestTick();
  };

  let resizeTimer = null;
  const handleResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      measureGeometry();
      if (!reducedMotion) {
        scrollDirty = true;
        requestTick();
      }
    }, 120);
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  window.addEventListener('resize', handleResize, { passive: true });

  mountSuite03Hotspots();
  bindSuiteInteractiveControls();
  measureGeometry();

  const initial = computeScrollTargets();
  targetProgress = reducedMotion ? 0.58 : initial.p;
  currentProgress = targetProgress;
  targetBridgeT = reducedMotion ? 1 : initial.bT;
  currentBridgeT = targetBridgeT;
  renderFrame(currentProgress, currentBridgeT, 0, 0);
}
