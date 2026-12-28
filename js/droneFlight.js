/**
 * AttireSense — Strict-Keyframe Scroll-Scrubbed Suites & Spatial Suite 03
 * Guarantees strict mutual exclusion: enter -> hold -> completely fade out to
 * opacity: 0 & pointer-events: none before the next suite starts.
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

export const SUITE_03_DOME_ITEMS = [
  {
    id: 'left-dome',
    sku: 'AS-SR-101',
    title: 'Chandni Off-White Tissue Saree',
    brand: 'Kala & Loom',
    price: 8499,
    badge: '98% Match',
    batch: '90s',
    fitNote: '60-sec pre-draped pleats · Featherlight 95 GSM handloom tissue silk.',
    image: 'assets/products/ivory-saree.png',
    colorHex: '#F5F5F0',
    xPct: 36.0,
    yPct: 38.0,
    popoverSide: 'right',
  },
  {
    id: 'center-dome',
    sku: 'AS-SR-102',
    title: 'Noor Champagne Gold Organza Saree',
    brand: 'Kala & Loom',
    price: 11999,
    badge: 'Low Stock',
    batch: 'festive',
    fitNote: 'Hand-woven antique zari border · Breathable silk organza.',
    image: 'assets/products/royal-gold-saree.png',
    colorHex: '#D4AF37',
    xPct: 50.0,
    yPct: 37.0,
    popoverSide: 'right',
  },
  {
    id: 'right-dome',
    sku: 'AS-SR-103',
    title: 'Begum Royal Black Velvet Drape',
    brand: 'Rani & Co.',
    price: 14500,
    badge: 'Festive Edit',
    batch: 'festive',
    fitNote: 'Hand-sequined midnight velvet pallu · Tailored evening cocktail fit.',
    image: 'assets/products/black-cocktail-saree.png',
    colorHex: '#050505',
    xPct: 63.8,
    yPct: 38.5,
    popoverSide: 'left',
  },
  {
    id: 'far-right-alcove',
    sku: 'AS-SR-104',
    title: 'Zoya Ivory Chikankari Saree',
    brand: 'Awadh Atelier',
    price: 6999,
    badge: 'Breathable',
    batch: '60s',
    fitNote: '110 GSM pure georgette Lucknowi chikankari · Airy summer weave.',
    image: 'assets/products/pearl-anarkali.png',
    colorHex: '#F5F5F0',
    xPct: 86.5,
    yPct: 40.0,
    popoverSide: 'left',
  },
];

// Exclusive keyframe bands with dead-zone gaps between suites so zero overlap can ever occur
const SUITE_KEYFRAMES = [
  { id: 'chapterLobby',  start: 0.000, holdStart: 0.030, holdEnd: 0.190, end: 0.225, anchor: 0.110, mode: 'drift' },
  { id: 'chapterStore',  start: 0.255, holdStart: 0.295, holdEnd: 0.455, end: 0.495, anchor: 0.375, mode: 'drift' },
  { id: 'chapterStudio', start: 0.525, holdStart: 0.565, holdEnd: 0.720, end: 0.755, anchor: 0.640, mode: 'drift' },
  { id: 'chapterFinale', start: 0.785, holdStart: 0.825, holdEnd: 1.000, end: 1.010, anchor: 0.900, mode: 'ascend' },
];

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function evaluateEnvelope(p, kf) {
  if (p < kf.start || p > kf.end) {
    return { opacity: 0, localT: p < kf.start ? 0 : 1 };
  }
  let opacity = 1;
  if (p < kf.holdStart) {
    opacity = smoothstep(kf.start, kf.holdStart, p);
  } else if (p > kf.holdEnd && kf.end <= 1.0) {
    opacity = 1 - smoothstep(kf.holdEnd, kf.end, p);
  }
  const localT = clamp01((p - kf.start) / Math.max(0.001, Math.min(1, kf.end) - kf.start));
  return { opacity, localT };
}

export function initDroneFlight(sectionSelector = '#droneFlightSection', { cartController = null, onWishlistUpdated = null } = {}) {
  const section = document.querySelector(sectionSelector);
  if (!section) return;

  const stickyStage = section.querySelector('#chaptersStickyStage');
  const chapters = Array.from(section.querySelectorAll('.chapter-section'));
  const frames = chapters.map((ch) => ch.querySelector('.chapter-media-frame'));
  const floorNav = document.getElementById('floorNavigator');
  const navButtons = Array.from(section.querySelectorAll('.floor-nav-btn'));
  const suite03Chapter = section.querySelector('#chapterStore');
  const hotspotsLayer = section.querySelector('#suite03HotspotsLayer');
  const popoverEl = section.querySelector('#suite03SpatialPopover');
  const toastEl = section.querySelector('#dfToastNotice');
  const batchPills = Array.from(section.querySelectorAll('.batch-pill'));

  const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

  let sectionTop = 0;
  let scrollSpan = 1;
  let lastProgress = -1;
  let activeSuiteIdx = 0;
  let lastStardustMode = 'drift';
  let rafId = null;
  let activeDomeItem = null;
  let activePopoverSize = predictSizeFromProfile(loadFitProfile());
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  function dispatchStardustMode(mode) {
    if (mode === lastStardustMode) return;
    lastStardustMode = mode;
    window.dispatchEvent(new CustomEvent('attire:stardust-mode', { detail: { mode } }));
  }

  function measureGeometry() {
    const rect = section.getBoundingClientRect();
    sectionTop = rect.top + (window.scrollY || 0);
    const stageH = stickyStage?.offsetHeight || window.innerHeight || 900;
    scrollSpan = Math.max(1, section.offsetHeight - stageH);
  }

  function computeScrollProgress() {
    const raw = ((window.scrollY || 0) - sectionTop) / scrollSpan;
    return clamp01(raw);
  }

  function applySuiteStates(p) {
    let bestIdx = 0;
    let bestOpacity = -1;

    chapters.forEach((ch, idx) => {
      const kf = SUITE_KEYFRAMES[idx];
      const { opacity, localT } = reducedMotion
        ? { opacity: idx === activeSuiteIdx ? 1 : 0, localT: 0.5 }
        : evaluateEnvelope(p, kf);

      const isVisible = opacity > 0.005;
      const isInteractive = opacity >= 0.45;

      if (opacity > bestOpacity) {
        bestOpacity = opacity;
        bestIdx = idx;
      }

      if (!isVisible) {
        ch.classList.remove('is-active', 'is-interactive');
        ch.style.opacity = '0';
        ch.style.visibility = 'hidden';
        ch.style.pointerEvents = 'none';
        if (frames[idx]) frames[idx].style.transform = 'translate3d(0, 0, 0) scale(1)';
      } else {
        ch.classList.add('is-active');
        ch.classList.toggle('is-interactive', isInteractive);
        ch.style.opacity = opacity.toFixed(3);
        ch.style.visibility = 'visible';
        ch.style.pointerEvents = isInteractive ? 'auto' : 'none';

        const img = ch.querySelector('.chapter-media-frame img');
        if (img && img.getAttribute('loading') === 'lazy') {
          img.setAttribute('loading', 'eager');
        }

        if (frames[idx] && !reducedMotion) {
          const depthScale = 1 + localT * 0.036;
          frames[idx].style.transform = `translate3d(0, 0, 0) scale(${depthScale.toFixed(4)})`;
        }
      }
    });

    if (bestOpacity > 0.05) {
      activeSuiteIdx = bestIdx;
      const activeId = SUITE_KEYFRAMES[bestIdx].id;
      navButtons.forEach((btn) => {
        const match = btn.dataset.target === activeId;
        btn.classList.toggle('is-active', match);
        btn.setAttribute('aria-current', match ? 'true' : 'false');
      });
      dispatchStardustMode(SUITE_KEYFRAMES[bestIdx].mode);

      if (activeId !== 'chapterStore' && popoverEl?.classList.contains('open')) {
        closeSpatialPopover();
      }
    }
  }

  function renderFrame() {
    rafId = null;
    const nextProgress = computeScrollProgress();
    if (Math.abs(nextProgress - lastProgress) < 0.0005) return;
    lastProgress = nextProgress;
    applySuiteStates(nextProgress);
  }

  function scrollToChapterById(targetId) {
    const idx = SUITE_KEYFRAMES.findIndex((k) => k.id === targetId);
    if (idx === -1) return;
    if (reducedMotion) {
      activeSuiteIdx = idx;
      applySuiteStates(SUITE_KEYFRAMES[idx].anchor);
      return;
    }
    measureGeometry();
    const targetY = Math.round(sectionTop + SUITE_KEYFRAMES[idx].anchor * scrollSpan);
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }

  // ── Suite 03 Spatial Hotspots & Popover ──
  function positionSpatialPopover(item) {
    if (!popoverEl || !hotspotsLayer) return;
    if (window.innerWidth <= 768) {
      popoverEl.style.left = '';
      popoverEl.style.top = '';
      return;
    }

    const rect = hotspotsLayer.getBoundingClientRect();
    const anchorX = (item.xPct / 100) * rect.width;
    const anchorY = (item.yPct / 100) * rect.height;

    const popW = Math.min(340, rect.width - 28);
    let leftPx = item.popoverSide === 'left'
      ? anchorX - popW - 22
      : anchorX + 22;

    leftPx = Math.max(16, Math.min(rect.width - popW - 16, leftPx));
    const topPx = Math.max(76, Math.min(rect.height * 0.44 - 110, anchorY - 90));

    popoverEl.style.left = `${Math.round(leftPx)}px`;
    popoverEl.style.top = `${Math.round(topPx)}px`;
  }

  function closeSpatialPopover() {
    if (!popoverEl) return;
    popoverEl.classList.remove('open');
    activeDomeItem = null;
    hotspotsLayer?.querySelectorAll('.dome-hotspot-btn').forEach((btn) => {
      btn.classList.remove('active');
      btn.setAttribute('aria-pressed', 'false');
    });
  }

  function openSpatialPopover(item) {
    if (!popoverEl) return;
    activeDomeItem = item;

    const wishlist = loadWishlist();
    const isSaved = wishlist.has(item.sku);
    const predictedSize = predictSizeFromProfile(loadFitProfile());
    activePopoverSize = predictedSize;
    const sizes = ['XS', 'S', 'M', 'L', 'XL'];

    hotspotsLayer?.querySelectorAll('.dome-hotspot-btn').forEach((btn) => {
      const isSelected = btn.dataset.domeId === item.id;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    });

    positionSpatialPopover(item);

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
      <a href="./store.html" class="sp-pop-store-link" aria-label="Explore Royal Couture Store">Explore Store &rarr;</a>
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
      showToast(`Added ${item.title} (Size ${activePopoverSize}) to Bag · ${formatINR(item.price)}`);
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

    suite03Chapter?.addEventListener('click', (e) => {
      if (
        e.target.closest('.suite03-spatial-popover') ||
        e.target.closest('.dome-hotspot-btn') ||
        e.target.closest('.batch-pill')
      ) {
        return;
      }
      if (popoverEl?.classList.contains('open')) closeSpatialPopover();
    });
  }

  function bindChapterControls() {
    navButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        scrollToChapterById(btn.dataset.target);
      });
    });

    section.querySelectorAll('[data-jump-chapter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        scrollToChapterById(btn.dataset.jumpChapter);
      });
    });

    batchPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        batchPills.forEach((p) => p.classList.toggle('is-active', p === pill));
        const domeId = pill.dataset.dome;
        const item = SUITE_03_DOME_ITEMS.find((d) => d.id === domeId);
        if (item) openSpatialPopover(item);
      });
    });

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
        colorHex: '#D4AF37',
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

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const rect = section.getBoundingClientRect();
    const inShowcase = rect.top <= window.innerHeight * 0.4 && rect.bottom >= window.innerHeight * 0.4;
    if (!inShowcase && !(e.ctrlKey || e.metaKey)) return;

    e.preventDefault();
    const nextIdx = e.key === 'ArrowDown'
      ? Math.min(SUITE_KEYFRAMES.length - 1, activeSuiteIdx + 1)
      : Math.max(0, activeSuiteIdx - 1);
    scrollToChapterById(SUITE_KEYFRAMES[nextIdx].id);
  });

  if ('IntersectionObserver' in window && floorNav) {
    const navVisibilityObserver = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        floorNav.classList.toggle('is-visible', visible);
      },
      { threshold: 0.04 }
    );
    navVisibilityObserver.observe(section);
  } else {
    floorNav?.classList.add('is-visible');
  }

  const onScroll = () => {
    if (reducedMotion || rafId !== null) return;
    rafId = window.requestAnimationFrame(renderFrame);
  };

  let resizeTimer = null;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      measureGeometry();
      lastProgress = -1;
      renderFrame();
    }, 120);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });

  mountSuite03Hotspots();
  bindChapterControls();
  measureGeometry();
  lastProgress = computeScrollProgress();
  applySuiteStates(lastProgress);
}
