/**
 * AttireSense – Shared Top Glass Navbar, INR Cart Drawer Mount, Footer & Tucked-Away B2B Modal
 * Connected across index.html, studio.html, and store.html.
 */

import { PRODUCT_CATALOG, formatINR } from './catalog.js';
import { createCartController } from './cartDrawer.js';
import { loadWishlist } from './fitStudio.js';

export function mountSharedChrome({ activePage = 'home', onWishlistPillClick = null } = {}) {
  // 1. Top Glass Navigation Bar
  const nav = document.createElement('nav');
  nav.className = 'as-navbar';
  nav.setAttribute('aria-label', 'Primary Navigation');

  nav.innerHTML = `
    <div class="as-navbar-inner">
      <a href="index.html" class="as-nav-logo">Attire<i>Sense</i></a>

      <div class="as-nav-links" role="navigation">
        <a href="index.html" class="as-nav-link ${activePage === 'home' ? 'active' : ''}">Home</a>
        <a href="studio.html" class="as-nav-link ${activePage === 'studio' ? 'active' : ''}">Curated Studio</a>
        <a href="store.html" class="as-nav-link ${activePage === 'store' ? 'active' : ''}">Royal Store (₹)</a>
      </div>

      <div class="as-nav-actions">
        <button type="button" class="nav-saved-pill" id="navWishlistBtn" aria-label="View saved couture pieces">
          <span class="nav-heart">♥</span>
          <span>Saved (<span id="navWishlistCount">0</span>)</span>
        </button>

        <button type="button" class="cart-trigger-pill nav-bag-pill" id="cartTriggerPill" aria-label="Open Royal Styling Bag">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <path d="M16 10a4 4 0 0 1-8 0"></path>
          </svg>
          <span id="cartTriggerSubtotal">Bag (₹)</span>
          <span class="cart-count-badge" id="cartCountBadge">0</span>
        </button>
      </div>
    </div>
  `;

  document.body.prepend(nav);

  // 1b. Subtle 2px Fixed Top Scroll-Progress Hairline
  const progressBar = document.createElement('div');
  progressBar.className = 'as-scroll-progress';
  progressBar.id = 'asScrollProgress';
  progressBar.setAttribute('aria-hidden', 'true');
  document.body.prepend(progressBar);

  let scrollRaf = null;
  let cachedMaxScroll = 1;

  const measureMaxScroll = () => {
    cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  };

  const updateScrollProgress = () => {
    scrollRaf = null;
    const ratio = Math.min(1, Math.max(0, window.scrollY / cachedMaxScroll));
    progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  };

  let navResizeTimer = null;
  const scheduleResizeMeasure = () => {
    clearTimeout(navResizeTimer);
    navResizeTimer = setTimeout(() => {
      measureMaxScroll();
      if (!scrollRaf) scrollRaf = requestAnimationFrame(updateScrollProgress);
    }, 120);
  };

  if ('ResizeObserver' in window) {
    const bodyResizeObserver = new ResizeObserver(scheduleResizeMeasure);
    bodyResizeObserver.observe(document.body);
  }

  measureMaxScroll();
  window.addEventListener('scroll', () => {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(updateScrollProgress);
  }, { passive: true });
  window.addEventListener('resize', scheduleResizeMeasure, { passive: true });
  updateScrollProgress();

  // 2. Shared Slide-Out Cart Drawer Markup
  const cartFragment = document.createElement('div');
  cartFragment.innerHTML = `
    <div class="cart-backdrop" id="cartBackdrop"></div>
    <aside class="cart-drawer" id="cartDrawer" aria-hidden="true" aria-label="Royal Styling Bag and Express Checkout">
      <div class="cart-drawer-header">
        <h3>Royal Styling <i>Bag</i></h3>
        <button type="button" class="cart-close-btn" id="cartCloseBtn" aria-label="Close bag">&times;</button>
      </div>

      <div class="cart-aov-banner">
        <div class="cart-aov-text" id="aovProgressText">Add ₹15,000 for complimentary royal white-glove delivery</div>
        <div class="cart-aov-track">
          <div class="cart-aov-fill" id="aovProgressFill"></div>
        </div>
        <div class="bundle-status-pill" id="bundleStatusPill">Add 3 more pieces to unlock 15% Royal Bundle</div>
      </div>

      <div class="cart-items-scroll" id="cartItemsList"></div>

      <div class="checkout-receipt-panel" id="checkoutReceiptPanel">
        <div class="receipt-header">Order Confirmed · Receipt <span id="receiptOrderId">AS-2026-0000</span></div>
        <ul class="receipt-list" id="receiptSummaryList"></ul>
        <button type="button" class="receipt-continue-btn" id="btnContinueStyling">Continue Exploring</button>
      </div>

      <div class="cart-drawer-footer">
        <div class="cart-summary-row">
          <span>Subtotal</span>
          <span id="cartSubtotalVal">₹0</span>
        </div>
        <div class="cart-summary-row discount" id="cartDiscountRow" style="display:none;">
          <span>15% Royal Capsule Bundle</span>
          <span id="cartDiscountVal">-₹0</span>
        </div>
        <div class="cart-summary-row">
          <span>White-Glove Delivery</span>
          <span id="cartShippingVal">₹0</span>
        </div>
        <div class="cart-summary-row total">
          <span>Estimated Total</span>
          <span id="cartTotalVal">₹0</span>
        </div>
        <button type="button" class="cart-checkout-btn" id="btnExpressCheckout">Proceed to Express Checkout</button>
      </div>
    </aside>
  `;
  document.body.appendChild(cartFragment);

  // 3. Shared Luxury Footer + Tucked-Away B2B Merchant Intelligence Modal
  const footer = document.createElement('footer');
  footer.className = 'as-footer';
  footer.innerHTML = `
    <div class="as-footer-inner">
      <div class="as-footer-brand">
        <span class="as-footer-wordmark">Attire<i>Sense</i></span>
        <span class="as-footer-tag">Luxury AI Styling, Climate Wellness &amp; Indian Royal Couture</span>
      </div>
      <div class="as-footer-links">
        <a href="index.html">Home</a>
        <a href="studio.html">Curated Studio</a>
        <a href="store.html">Royal Store (₹)</a>
        <button type="button" class="as-footer-b2b-btn" id="footerMerchantLink">Merchant Intelligence</button>
      </div>
    </div>
  `;
  document.body.appendChild(footer);

  // Tucked-away B2B Modal
  const avgMargin = (
    PRODUCT_CATALOG.reduce((sum, s) => sum + s.marginPct, 0) / PRODUCT_CATALOG.length
  ).toFixed(1);
  const totalUnits = PRODUCT_CATALOG.reduce((sum, s) => sum + s.stockCount, 0);
  const lowStockSkus = PRODUCT_CATALOG.filter((s) => s.stockCount <= 7);
  const totalCatalogValue = PRODUCT_CATALOG.reduce((sum, s) => sum + s.price * s.stockCount, 0);

  const b2bModalWrap = document.createElement('div');
  b2bModalWrap.innerHTML = `
    <div class="quickview-backdrop" id="merchantB2BBackdrop"></div>
    <div class="quickview-modal merchant-b2b-modal" id="merchantB2BModal" role="dialog" aria-modal="true" aria-hidden="true" aria-labelledby="b2bModalTitle">
      <button type="button" class="quickview-close" id="b2bCloseBtn" aria-label="Close Merchant Intelligence">&times;</button>
      <div class="adaptive-kicker">B2B Merchandising Telemetry · Live ${PRODUCT_CATALOG.length}-SKU Catalog</div>
      <h3 class="adaptive-title" id="b2bModalTitle" style="margin-bottom: 1.1rem;">Merchant Intelligence Overview</h3>
      <div class="matrix-kpi-grid">
        <div class="matrix-kpi-card">
          <div class="matrix-kpi-label">Realized Gross Margin</div>
          <div class="matrix-kpi-value gold">${avgMargin}% Avg GM</div>
          <div class="matrix-kpi-sub">Blended across Sarees, Indo-Western &amp; Tailoring</div>
        </div>
        <div class="matrix-kpi-card">
          <div class="matrix-kpi-label">Active Inventory Valuation</div>
          <div class="matrix-kpi-value">${formatINR(totalCatalogValue)}</div>
          <div class="matrix-kpi-sub">${totalUnits} units live · ${lowStockSkus.length} low-stock alerts</div>
        </div>
        <div class="matrix-kpi-card">
          <div class="matrix-kpi-label">Reorder Priority SKUs</div>
          <div class="matrix-kpi-value">${lowStockSkus.map((s) => s.sku).join(', ')}</div>
          <div class="matrix-kpi-sub">Under 7 units left — replenish pre-festive surge</div>
        </div>
      </div>
      <div class="b2b-modal-footer">
        <a href="store.html" class="bundle-cta-btn" style="text-decoration:none;">Inspect Live Royal Storefront →</a>
      </div>
    </div>
  `;
  document.body.appendChild(b2bModalWrap);

  const b2bBackdrop = document.getElementById('merchantB2BBackdrop');
  const b2bModal = document.getElementById('merchantB2BModal');
  const b2bClose = document.getElementById('b2bCloseBtn');
  const b2bTrigger = document.getElementById('footerMerchantLink');

  const openB2B = () => {
    b2bBackdrop.classList.add('open');
    b2bModal.classList.add('open');
    b2bModal.setAttribute('aria-hidden', 'false');
  };
  const closeB2B = () => {
    b2bBackdrop.classList.remove('open');
    b2bModal.classList.remove('open');
    b2bModal.setAttribute('aria-hidden', 'true');
  };

  b2bTrigger.addEventListener('click', openB2B);
  b2bClose.addEventListener('click', closeB2B);
  b2bBackdrop.addEventListener('click', closeB2B);

  // 4. Initialize Shared Cart Controller & Wishlist Counter
  const cartController = createCartController({
    triggerBtn: document.getElementById('cartTriggerPill'),
    countBadge: document.getElementById('cartCountBadge'),
    triggerSubtotal: document.getElementById('cartTriggerSubtotal'),
    backdrop: document.getElementById('cartBackdrop'),
    drawer: document.getElementById('cartDrawer'),
    closeBtn: document.getElementById('cartCloseBtn'),
    itemsList: document.getElementById('cartItemsList'),
    aovText: document.getElementById('aovProgressText'),
    aovFill: document.getElementById('aovProgressFill'),
    bundleStatusPill: document.getElementById('bundleStatusPill'),
    subtotalEl: document.getElementById('cartSubtotalVal'),
    discountRowEl: document.getElementById('cartDiscountRow'),
    discountEl: document.getElementById('cartDiscountVal'),
    shippingEl: document.getElementById('cartShippingVal'),
    totalEl: document.getElementById('cartTotalVal'),
    checkoutBtn: document.getElementById('btnExpressCheckout'),
    receiptPanel: document.getElementById('checkoutReceiptPanel'),
    receiptOrderId: document.getElementById('receiptOrderId'),
    receiptSummary: document.getElementById('receiptSummaryList'),
    continueBtn: document.getElementById('btnContinueStyling'),
  });

  const navWishlistCount = document.getElementById('navWishlistCount');
  const navWishlistBtn = document.getElementById('navWishlistBtn');

  const updateNavWishlistCount = (setOverride = null) => {
    const activeSet = setOverride || loadWishlist();
    if (navWishlistCount) navWishlistCount.textContent = String(activeSet.size);
  };

  navWishlistBtn.addEventListener('click', () => {
    if (onWishlistPillClick) {
      onWishlistPillClick();
    } else {
      window.location.href = 'store.html?filter=saved';
    }
  });

  window.addEventListener('storage', (e) => {
    if (e.key === 'attiresense_wishlist_v1') updateNavWishlistCount();
  });

  updateNavWishlistCount();

  return { cartController, updateNavWishlistCount };
}
