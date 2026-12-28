/**
 * AttireSense — Lightweight Ambient "Sparkling Drone" Guidance Pointer
 * Precision champagne-gold reticle + micro-stardust spark trail (lerp 0.16).
 * Automatically disabled on coarse/touch pointers and reduced-motion setups.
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

  // Small fixed pool of 10 micro-sparks (zero DOM thrash)
  const sparkPool = [];
  for (let i = 0; i < 10; i += 1) {
    const sp = document.createElement('span');
    sp.className = 'drone-cursor-spark';
    root.appendChild(sp);
    sparkPool.push({ el: sp, x: -100, y: -100, life: 0, maxLife: 24, vx: 0, vy: 0 });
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
  let rafId = null;

  const interactiveSelector = 'a, button, input[type="range"], [role="button"], .dome-hotspot-btn';

  const onMove = (e) => {
    targetX = e.clientX;
    targetY = e.clientY;
    if (!visible) {
      visible = true;
      currX = targetX;
      currY = targetY;
      root.classList.add('active');
    }

    const hit = e.target?.closest?.(interactiveSelector);
    const nextHover = Boolean(hit);
    if (nextHover !== hoveringInteractive) {
      hoveringInteractive = nextHover;
      ring.classList.toggle('aperture-open', hoveringInteractive);
    }

    // Spawn delicate micro-spark when gliding smoothly
    const dx = targetX - prevSpawnX;
    const dy = targetY - prevSpawnY;
    if (dx * dx + dy * dy > 320) {
      const sp = sparkPool[sparkCursor % sparkPool.length];
      sparkCursor += 1;
      sp.x = targetX + (Math.random() - 0.5) * 6;
      sp.y = targetY + (Math.random() - 0.5) * 6;
      sp.vx = (Math.random() - 0.5) * 0.45;
      sp.vy = 0.35 + Math.random() * 0.45;
      sp.life = sp.maxLife;
      prevSpawnX = targetX;
      prevSpawnY = targetY;
    }

    if (!rafId) rafId = requestAnimationFrame(loop);
  };

  const onLeave = () => {
    visible = false;
    root.classList.remove('active');
  };

  const loop = () => {
    currX += (targetX - currX) * 0.16;
    currY += (targetY - currY) * 0.16;

    core.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0)`;
    const scaleStr = hoveringInteractive ? 'scale(1.8)' : 'scale(1)';
    ring.style.transform = `translate3d(${currX.toFixed(1)}px, ${currY.toFixed(1)}px, 0) translate(-50%, -50%) ${scaleStr}`;

    let anySparkAlive = false;
    for (let i = 0; i < sparkPool.length; i += 1) {
      const sp = sparkPool[i];
      if (sp.life > 0) {
        anySparkAlive = true;
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.life -= 1;
        const alpha = (sp.life / sp.maxLife) * 0.72;
        const sc = 0.5 + (sp.life / sp.maxLife) * 0.7;
        sp.el.style.opacity = alpha.toFixed(2);
        sp.el.style.transform = `translate3d(${sp.x.toFixed(1)}px, ${sp.y.toFixed(1)}px, 0) scale(${sc.toFixed(2)})`;
      } else if (sp.el.style.opacity !== '0') {
        sp.el.style.opacity = '0';
      }
    }

    const settled = Math.abs(targetX - currX) < 0.15 && Math.abs(targetY - currY) < 0.15;
    if (!settled || anySparkAlive) {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = null;
    }
  };

  window.addEventListener('mousemove', onMove, { passive: true });
  document.addEventListener('mouseleave', onLeave, { passive: true });
}
