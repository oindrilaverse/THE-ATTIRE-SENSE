/**
 * AttireSense – Dark-Glass Shopping Bag & Express Checkout Drawer
 * Manages cart state, AOV free-shipping progress, 15% 3+ item bundle discount, and simulated checkout.
 */

import { PRODUCT_FALLBACK_IMAGE } from './catalog.js';

const STORAGE_KEY = 'attiresense_bag_v2';
const FREE_SHIPPING_THRESHOLD = 250;
const BUNDLE_MIN_ITEMS = 3;
const BUNDLE_DISCOUNT_RATE = 0.15;

export function createCartController(dom) {
  const {
    triggerBtn,
    countBadge,
    triggerSubtotal,
    backdrop,
    drawer,
    closeBtn,
    itemsList,
    aovText,
    aovFill,
    bundleStatusPill,
    subtotalEl,
    discountRowEl,
    discountEl,
    shippingEl,
    totalEl,
    checkoutBtn,
    receiptPanel,
    receiptOrderId,
    receiptSummary,
    continueBtn,
  } = dom;

  let items = loadInitialCart();
  let lastOrder = null;

  function loadInitialCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function persistCart() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors in restricted contexts
    }
  }

  function formatMoney(amount) {
    return `$${Math.round(amount).toLocaleString('en-US')}`;
  }

  function computeTotals() {
    const totalCount = items.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const bundleUnlocked = totalCount >= BUNDLE_MIN_ITEMS;
    const discount = bundleUnlocked ? Math.round(subtotal * BUNDLE_DISCOUNT_RATE) : 0;
    const netAfterDiscount = Math.max(0, subtotal - discount);
    const freeShippingUnlocked = netAfterDiscount >= FREE_SHIPPING_THRESHOLD;
    const shipping = totalCount === 0 ? 0 : freeShippingUnlocked ? 0 : 15;
    const total = netAfterDiscount + shipping;
    const shippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - netAfterDiscount);
    const shippingPct = Math.min(100, Math.round((netAfterDiscount / FREE_SHIPPING_THRESHOLD) * 100));

    return {
      totalCount,
      subtotal,
      bundleUnlocked,
      discount,
      netAfterDiscount,
      freeShippingUnlocked,
      shipping,
      total,
      shippingRemaining,
      shippingPct,
    };
  }

  function render() {
    const totals = computeTotals();

    countBadge.textContent = String(totals.totalCount);
    triggerSubtotal.textContent = totals.totalCount > 0 ? formatMoney(totals.total) : 'Bag';

    if (lastOrder) {
      receiptPanel.classList.add('visible');
      receiptOrderId.textContent = lastOrder.orderId;
      receiptSummary.innerHTML = '';
      lastOrder.items.forEach((line) => {
        const li = document.createElement('li');
        li.textContent = `${line.qty}× ${line.title} (${line.size}) — ${formatMoney(line.price * line.qty)}`;
        receiptSummary.appendChild(li);
      });
      const totalLi = document.createElement('li');
      totalLi.className = 'receipt-total-line';
      totalLi.textContent = `Total Charged: ${formatMoney(lastOrder.total)}${
        lastOrder.discount > 0 ? ` (Saved ${formatMoney(lastOrder.discount)} with 15% Capsule Bundle)` : ''
      }`;
      receiptSummary.appendChild(totalLi);
    } else {
      receiptPanel.classList.remove('visible');
    }

    // AOV Progress Bar
    if (totals.totalCount === 0) {
      aovText.textContent = `Add ${formatMoney(FREE_SHIPPING_THRESHOLD)} for complimentary priority styling delivery`;
      aovFill.style.width = '0%';
    } else if (totals.freeShippingUnlocked) {
      aovText.textContent = 'Unlocked: Complimentary Priority Styling Delivery';
      aovFill.style.width = '100%';
    } else {
      aovText.textContent = `${formatMoney(totals.shippingRemaining)} away from complimentary priority styling delivery`;
      aovFill.style.width = `${totals.shippingPct}%`;
    }

    // 15% Bundle Status Pill
    if (totals.bundleUnlocked) {
      bundleStatusPill.textContent = `15% Complete-Capsule Bundle Applied (-${formatMoney(totals.discount)})`;
      bundleStatusPill.classList.add('unlocked');
    } else {
      const needed = BUNDLE_MIN_ITEMS - totals.totalCount;
      bundleStatusPill.textContent = `Add ${needed} more capsule ${needed === 1 ? 'item' : 'items'} to unlock 15% Bundle Savings`;
      bundleStatusPill.classList.remove('unlocked');
    }

    // Line items
    itemsList.innerHTML = '';
    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'cart-empty-state';
      empty.innerHTML =
        '<p>Your styling bag is currently empty.</p><span>Run a query or pick a preset, then add individual SKUs or the 1-Click Complete Look.</span>';
      itemsList.appendChild(empty);
    } else {
      items.forEach((item) => {
        const row = document.createElement('div');
        row.className = 'cart-line-item';

        const thumb = document.createElement('img');
        thumb.className = 'cart-item-thumb';
        thumb.src = item.image || PRODUCT_FALLBACK_IMAGE;
        thumb.alt = item.title;
        thumb.addEventListener('error', () => {
          if (thumb.src !== PRODUCT_FALLBACK_IMAGE) thumb.src = PRODUCT_FALLBACK_IMAGE;
        });

        const info = document.createElement('div');
        info.className = 'cart-item-info';

        const brand = document.createElement('div');
        brand.className = 'cart-item-brand';
        brand.textContent = `${item.brand} · ${item.sku}`;

        const title = document.createElement('div');
        title.className = 'cart-item-title';
        title.textContent = item.title;

        const meta = document.createElement('div');
        meta.className = 'cart-item-meta';
        meta.textContent = `Size ${item.size} · ${formatMoney(item.price)} each`;

        info.append(brand, title, meta);

        const controls = document.createElement('div');
        controls.className = 'cart-item-controls';

        const qtyWrap = document.createElement('div');
        qtyWrap.className = 'cart-qty-wrap';

        const minusBtn = document.createElement('button');
        minusBtn.type = 'button';
        minusBtn.className = 'cart-qty-btn';
        minusBtn.textContent = '−';
        minusBtn.setAttribute('aria-label', `Decrease quantity of ${item.title}`);
        minusBtn.addEventListener('click', () => updateQty(item.key, -1));

        const qtyVal = document.createElement('span');
        qtyVal.className = 'cart-qty-val';
        qtyVal.textContent = String(item.qty);

        const plusBtn = document.createElement('button');
        plusBtn.type = 'button';
        plusBtn.className = 'cart-qty-btn';
        plusBtn.textContent = '+';
        plusBtn.setAttribute('aria-label', `Increase quantity of ${item.title}`);
        plusBtn.addEventListener('click', () => updateQty(item.key, 1));

        qtyWrap.append(minusBtn, qtyVal, plusBtn);

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'cart-remove-btn';
        removeBtn.textContent = 'Remove';
        removeBtn.addEventListener('click', () => removeItem(item.key));

        controls.append(qtyWrap, removeBtn);
        row.append(thumb, info, controls);
        itemsList.appendChild(row);
      });
    }

    subtotalEl.textContent = formatMoney(totals.subtotal);
    discountRowEl.style.display = totals.bundleUnlocked ? 'flex' : 'none';
    discountEl.textContent = `-${formatMoney(totals.discount)}`;
    shippingEl.textContent =
      totals.totalCount === 0 ? '$0' : totals.freeShippingUnlocked ? 'Complimentary' : formatMoney(totals.shipping);
    totalEl.textContent = formatMoney(totals.total);
    checkoutBtn.disabled = totals.totalCount === 0;
  }

  function openDrawer() {
    drawer.classList.add('open');
    backdrop.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
  }

  function closeDrawer() {
    drawer.classList.remove('open');
    backdrop.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
  }

  function addItem(skuObj, size = 'M', openAfter = false) {
    lastOrder = null;
    const key = `${skuObj.sku}::${size}`;
    const existing = items.find((i) => i.key === key);
    if (existing) {
      existing.qty += 1;
    } else {
      items.push({
        key,
        sku: skuObj.sku,
        title: skuObj.title,
        brand: skuObj.brand,
        price: skuObj.price,
        colorHex: skuObj.colorHex,
        image: skuObj.image,
        size,
        qty: 1,
      });
    }
    persistCart();
    render();
    triggerBtn.classList.remove('bump');
    void triggerBtn.offsetWidth;
    triggerBtn.classList.add('bump');
    if (openAfter) openDrawer();
  }

  function addBundle(entries) {
    lastOrder = null;
    entries.forEach(({ skuObj, size }) => {
      const key = `${skuObj.sku}::${size || 'M'}`;
      const existing = items.find((i) => i.key === key);
      if (existing) {
        existing.qty += 1;
      } else {
        items.push({
          key,
          sku: skuObj.sku,
          title: skuObj.title,
          brand: skuObj.brand,
          price: skuObj.price,
          colorHex: skuObj.colorHex,
          image: skuObj.image,
          size: skuObj.sizes ? (size || 'M') : (size || 'M'),
          qty: 1,
        });
      }
    });
    persistCart();
    render();
    openDrawer();
  }

  function updateQty(key, delta) {
    const idx = items.findIndex((i) => i.key === key);
    if (idx === -1) return;
    items[idx].qty += delta;
    if (items[idx].qty <= 0) {
      items.splice(idx, 1);
    }
    persistCart();
    render();
  }

  function removeItem(key) {
    items = items.filter((i) => i.key !== key);
    persistCart();
    render();
  }

  function checkout() {
    if (items.length === 0) return;
    const totals = computeTotals();
    const randomCode = Math.floor(1000 + Math.random() * 9000);
    lastOrder = {
      orderId: `AS-2026-${randomCode}`,
      items: items.map((i) => ({ ...i })),
      subtotal: totals.subtotal,
      discount: totals.discount,
      total: totals.total,
    };
    items = [];
    persistCart();
    render();
  }

  triggerBtn.addEventListener('click', openDrawer);
  closeBtn.addEventListener('click', closeDrawer);
  backdrop.addEventListener('click', closeDrawer);
  checkoutBtn.addEventListener('click', checkout);
  continueBtn.addEventListener('click', () => {
    lastOrder = null;
    render();
    closeDrawer();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) {
      closeDrawer();
    }
  });

  render();

  return {
    addItem,
    addBundle,
    openDrawer,
    closeDrawer,
    getTotals: computeTotals,
  };
}
