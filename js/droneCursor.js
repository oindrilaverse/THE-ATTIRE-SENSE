/**
 * AttireSense — Lightweight Ambient "Sparkling Drone" Guidance Pointer
 * Clamped dt rAF loop · Hard epsilon snap at rest · Zero raw-mousemove DOM writes.
 */

export function initDroneCursor() {
  const isCoarse = window.matchMedia?.('(pointer: coarse)')?.matches;
  const noHover = window.matchMedia?.('(hover: none)')?.matches;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  if (isCoarse || noHover || reducedMotion) return;

  const root = document.createElement('div');
  root.className = 'drone-cursor-root';
  root.setAttribute('aria-hidden', 'true');

  const ring = document.createElement('div');
  ring.className = 'drone-cursor-ring';
  ring.innerHTML = '<span class="dc-tick tl"></span><span class="dc-tick tr"></span><span class="dc-tick bl"></span><span class="dc-tick br"></span>';

  const core = document.createElement('div');
  core.className = 'drone-cursor-core';

  root.appendChild(ring);
  root.appendChild(core);

  const sparkPool = [];
  for (let i = 0; i < 8; i += 1) {
    const sp = document.createElement('span');
    sp.className = 'drone-cursor-spark';
    root.appendChild(sp);
    sparkPool.push({ el: sp, x: -100, y: -100, life: 0, maxLife: 22, vx: 0, vy: 0 });
  }

  document.body.appendChild(root);

  let targetX = window.innerWidth * 0.5;
  let targetY = window.innerHeight * 0.5;
  let currX = targetX;
  let currY = targetY;
  let prevSpawnX = targetX;
  let prevSpawnY = targetY;
  let sparkCursor = 0;
  let visible = false;
  let hoveringInteractive = false;
  let pendingTargetEl = null;
  let pointerDirty = false;
  let rafId = null;
  let lastNow = performance.now();

  const interactiveSelector = 'a, button, input[type="range"], [role="button"], .dome-hotspot-btn';

  const onMove = (e) => {
    targetX = e.clientX;
    targetY = e.clientY;
    pendingTargetEl = e.target;
    pointerDirty = true;

    if (!visible) {
      visible = true;
      currX = targetX;
      currY = targetY;
      root.classList.add('active');
    }

    if (!rafId) {
      lastNow = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  };

  const onLeave = () => {
    visible = false;
    pointerDirty = false;
    pendingTargetEl = null;
    root.classList.remove('active');
  };

  const loop = (now) => {
    const dt = Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000));
    lastNow = now;
    const frameScale = dt * 60;
    const lerpAlpha = 1 - Math.pow(1 - 0.16, frameScale);

    if (pointerDirty) {
      pointerDirty = false;
      const hit = pendingTargetEl?.closest?.(interactiveSelector);
      const nextHover = Boolean(hit);
      if (nextHover !== hoveringInteractive) {
        hoveringInteractive = nextHover;
        ring.classList.toggle('aperture-open', hoveringInteractive);
      }

      const dx = targetX - prevSpawnX;
      const dy = targetY - prevSpawnY;
      if (dx * dx + dy * dy > 360) {
        const sp = sparkPool[sparkCursor % sparkPool.length];
        sparkCursor += 1;
        sp.x = targetX + (Math.random() - 0.5) * 6;
        sp.y = targetY + (Math.random() - 0.5) * 6;
        sp.vx = (Math.random() - 0.5) * 0.4;
        sp.vy = 0.35 + Math.random() * 0.4;
        sp.life = sp.maxLife;
        prevSpawnX = targetX;
        prevSpawnY = targetY;
      }
    }

    currX += (targetX - currX) * lerpAlpha;
    currY += (targetY - currY) * lerpAlpha;

    // Hard epsilon snap at rest to eliminate sub-pixel jitter
    const dxRest = Math.abs(targetX - currX);
    const dyRest = Math.abs(targetY - currY);
    if (dxRest < 0.05 && dyRest < 0.05) {
      currX = targetX;
      currY = targetY;
    }

    core.style.transform = `translate3d(${Math.round(targetX)}px, ${Math.round(targetY)}px, 0)`;
    const scaleStr = hoveringInteractive ? 'scale(1.8)' : 'scale(1)';
    ring.style.transform = `translate3d(${currX.toFixed(1)}px, ${currY.toFixed(1)}px, 0) translate(-50%, -50%) ${scaleStr}`;

    let anySparkAlive = false;
    for (let i = 0; i < sparkPool.length; i += 1) {
      const sp = sparkPool[i];
      if (sp.life > 0) {
        anySparkAlive = true;
        sp.x += sp.vx * frameScale;
        sp.y += sp.vy * frameScale;
        sp.life -= frameScale;
        const lifeRatio = Math.max(0, sp.life / sp.maxLife);
        sp.el.style.opacity = (lifeRatio * 0.72).toFixed(2);
        sp.el.style.transform = `translate3d(${sp.x.toFixed(1)}px, ${sp.y.toFixed(1)}px, 0) scale(${(0.5 + lifeRatio * 0.7).toFixed(2)})`;
      } else if (sp.el.style.opacity !== '0') {
        sp.el.style.opacity = '0';
      }
    }

    if (currX !== targetX || currY !== targetY || anySparkAlive) {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = null;
    }
  };

  window.addEventListener('mousemove', onMove, { passive: true });
  document.addEventListener('mouseleave', onLeave, { passive: true });
}
