/**
 * AttireSense – Interactive Gold Stardust Canvas Engine
 * Optimized 60fps Canvas2D particle field (zero per-frame gradient allocations,
 * dt clamping, low-core particle scaling, and rAF-throttled pointer physics).
 */

const PALETTE = [
  '201, 162, 39',
  '243, 217, 139',
  '255, 255, 255',
];

function pickStarColor() {
  const r = Math.random();
  if (r <= 0.52) return PALETTE[0];
  if (r <= 0.86) return PALETTE[1];
  return PALETTE[2];
}

export function initGoldDustCanvas(selector = '#goldDustCanvas') {
  const canvas =
    document.querySelector(selector) ||
    (() => {
      const el = document.createElement('canvas');
      el.id = selector.replace(/^#/, '');
      el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
      return el;
    })();

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return () => {};

  const reducedMotionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = Boolean(reducedMotionQuery?.matches);

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 1.25);
  let rafId = null;
  let isDestroyed = false;
  let isVisibleInViewport = true;
  let isScrollPaused = false;
  let scrollResumeTimer = null;
  let flowMode = 'drift'; // 'drift' | 'converge' | 'ascend'
  let lastFrameTime = performance.now();

  const ambientParticles = [];
  const trailSparkles = [];
  const MAX_TRAIL_SPARKLES = 42;
  const INTERACTION_RADIUS = 140;

  const pointer = {
    x: -9999,
    y: -9999,
    vx: 0,
    vy: 0,
    active: false,
    dirty: false,
    nextX: -9999,
    nextY: -9999,
    lastSpawnX: -9999,
    lastSpawnY: -9999,
  };

  const onStardustMode = (e) => {
    const next = e.detail?.mode;
    if (next === 'converge' || next === 'ascend' || next === 'drift') {
      flowMode = next;
    }
  };

  function createAmbientParticle() {
    const baseVx = (Math.random() - 0.5) * 0.22;
    const baseVy = -0.14 - Math.random() * 0.28;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: baseVx,
      vy: baseVy,
      baseVx,
      baseVy,
      radius: 0.75 + Math.random() * 1.5,
      baseAlpha: 0.2 + Math.random() * 0.52,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.015 + Math.random() * 0.025,
      rgb: pickStarColor(),
      glowBoost: 0,
    };
  }

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.25);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const lowCore = (navigator.hardwareConcurrency || 8) <= 4;
    const targetCount = lowCore
      ? 26
      : Math.max(30, Math.min(55, Math.round((width * height) / 24000)));

    while (ambientParticles.length < targetCount) {
      ambientParticles.push(createAmbientParticle());
    }
    if (ambientParticles.length > targetCount) {
      ambientParticles.length = targetCount;
    }
  }

  function spawnSparkleTrail(x, y, vx, vy) {
    if (prefersReducedMotion) return;
    const distMoved = Math.hypot(x - pointer.lastSpawnX, y - pointer.lastSpawnY);
    if (distMoved < 12 && trailSparkles.length > 0) return;

    pointer.lastSpawnX = x;
    pointer.lastSpawnY = y;

    const count = Math.min(2, 1 + Math.floor(Math.hypot(vx, vy) / 14));
    for (let i = 0; i < count; i++) {
      if (trailSparkles.length >= MAX_TRAIL_SPARKLES) {
        trailSparkles.shift();
      }
      const angle = Math.random() * Math.PI * 2;
      const spreadSpeed = 0.25 + Math.random() * 0.7;
      trailSparkles.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: vx * 0.06 + Math.cos(angle) * spreadSpeed,
        vy: vy * 0.06 + Math.sin(angle) * spreadSpeed - 0.12,
        radius: 0.9 + Math.random() * 1.4,
        life: 1,
        decay: 0.028 + Math.random() * 0.022,
        rgb: pickStarColor(),
      });
    }
  }

  function queuePointerPosition(x, y) {
    pointer.nextX = x;
    pointer.nextY = y;
    pointer.active = true;
    pointer.dirty = true;
  }

  const onPointerMove = (e) => queuePointerPosition(e.clientX, e.clientY);
  const onTouchStart = (e) => {
    const t = e.touches?.[0];
    if (t) {
      pointer.x = t.clientX;
      pointer.y = t.clientY;
      queuePointerPosition(t.clientX, t.clientY);
    }
  };
  const onTouchMove = (e) => {
    const t = e.touches?.[0];
    if (t) queuePointerPosition(t.clientX, t.clientY);
  };
  const onPointerLeave = () => {
    pointer.active = false;
    pointer.dirty = false;
    pointer.vx = 0;
    pointer.vy = 0;
  };

  // Zero-allocation fast concentric glow draw (avoids per-particle RadialGradient GC churn)
  function drawParticleFast(x, y, radius, rgb, alpha, withCrossGlint = false) {
    const haloR = radius * 2.5;
    ctx.fillStyle = `rgba(${rgb}, ${(alpha * 0.22).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, haloR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(${rgb}, ${Math.min(1, alpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.78, 0, Math.PI * 2);
    ctx.fill();

    if (withCrossGlint && alpha > 0.48) {
      const arm = radius * 2.8;
      ctx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.5).toFixed(3)})`;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(x - arm, y);
      ctx.lineTo(x + arm, y);
      ctx.moveTo(x, y - arm);
      ctx.lineTo(x, y + arm);
      ctx.stroke();
    }
  }

  function renderStaticFrame() {
    ctx.clearRect(0, 0, width, height);
    for (const p of ambientParticles) {
      drawParticleFast(p.x, p.y, p.radius, p.rgb, p.baseAlpha, p.radius > 1.85);
    }
  }

  function stopLoop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function startLoop() {
    if (
      isDestroyed ||
      prefersReducedMotion ||
      document.hidden ||
      !isVisibleInViewport ||
      isScrollPaused ||
      rafId !== null
    ) {
      return;
    }
    lastFrameTime = performance.now();
    rafId = window.requestAnimationFrame(tick);
  }

  function tick(now) {
    if (isDestroyed || document.hidden || !isVisibleInViewport || isScrollPaused) {
      rafId = null;
      return;
    }

    // Clamp dt cleanly so tab-switch or slow frame never causes jump
    const dt = Math.min(0.05, Math.max(0.004, (now - lastFrameTime) / 1000));
    lastFrameTime = now;
    const frameScale = dt * 60;

    if (pointer.dirty) {
      const rawVx = pointer.x < -1000 ? 0 : pointer.nextX - pointer.x;
      const rawVy = pointer.y < -1000 ? 0 : pointer.nextY - pointer.y;
      pointer.vx = Math.max(-24, Math.min(24, rawVx));
      pointer.vy = Math.max(-24, Math.min(24, rawVy));
      pointer.x = pointer.nextX;
      pointer.y = pointer.nextY;
      pointer.dirty = false;
      spawnSparkleTrail(pointer.x, pointer.y, pointer.vx, pointer.vy);
    }

    ctx.clearRect(0, 0, width, height);

    pointer.vx *= 0.88;
    pointer.vy *= 0.88;

    const rSq = INTERACTION_RADIUS * INTERACTION_RADIUS;

    for (let i = 0; i < ambientParticles.length; i++) {
      const p = ambientParticles[i];
      p.twinklePhase += p.twinkleSpeed * frameScale;
      const twinkle = 0.68 + 0.32 * Math.sin(p.twinklePhase);

      if (pointer.active) {
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const distSq = dx * dx + dy * dy;

        if (distSq > 0.25 && distSq < rSq) {
          const dist = Math.sqrt(distSq);
          const strength = 1 - dist / INTERACTION_RADIUS;
          const nx = dx / dist;
          const ny = dy / dist;
          const swirlForce = strength * 0.38 * frameScale;
          p.vx += -ny * swirlForce + nx * strength * 0.12 * frameScale + pointer.vx * strength * 0.03;
          p.vy += nx * swirlForce + ny * strength * 0.12 * frameScale + pointer.vy * strength * 0.03;
          p.glowBoost = Math.min(0.4, p.glowBoost + strength * 0.1);
        }
      }

      let targetVx = p.baseVx;
      let targetVy = p.baseVy;
      if (flowMode === 'converge') {
        targetVx = (width * 0.5 - p.x) * 0.0018 + p.baseVx * 0.5;
        targetVy = Math.abs(p.baseVy) * 1.35 + 0.2;
      } else if (flowMode === 'ascend') {
        targetVx = p.baseVx * 0.7;
        targetVy = -Math.abs(p.baseVy) * 1.75 - 0.22;
      }

      p.vx = p.vx * 0.95 + targetVx * 0.05;
      p.vy = p.vy * 0.95 + targetVy * 0.05;
      p.glowBoost *= 0.93;

      p.x += p.vx * frameScale;
      p.y += p.vy * frameScale;

      if (p.x < -12) p.x = width + 12;
      else if (p.x > width + 12) p.x = -12;
      if (p.y < -12) p.y = height + 12;
      else if (p.y > height + 12) p.y = -12;

      const alpha = Math.min(0.9, p.baseAlpha * twinkle + p.glowBoost);
      drawParticleFast(p.x, p.y, p.radius, p.rgb, alpha, p.radius > 1.8 || p.glowBoost > 0.22);
    }

    for (let i = trailSparkles.length - 1; i >= 0; i--) {
      const s = trailSparkles[i];
      s.x += s.vx * frameScale;
      s.y += s.vy * frameScale;
      s.vx *= 0.94;
      s.vy *= 0.94;
      s.life -= s.decay * frameScale;

      if (s.life <= 0) {
        trailSparkles.splice(i, 1);
        continue;
      }

      drawParticleFast(s.x, s.y, s.radius * s.life, s.rgb, s.life * 0.82, s.life > 0.68);
    }

    rafId = window.requestAnimationFrame(tick);
  }

  let lastScrollY = window.scrollY || 0;
  let lastScrollStamp = performance.now();

  function onScrollThrottle() {
    const now = performance.now();
    const y = window.scrollY || 0;
    const dtScroll = Math.max(1, now - lastScrollStamp);
    const speedPxPerMs = Math.abs(y - lastScrollY) / dtScroll;
    lastScrollY = y;
    lastScrollStamp = now;

    // Pause particle drawing briefly during rapid scroll bursts to keep scroll at 60fps
    if (speedPxPerMs > 0.65 || dtScroll < 60) {
      isScrollPaused = true;
      stopLoop();
      if (scrollResumeTimer) clearTimeout(scrollResumeTimer);
      scrollResumeTimer = setTimeout(() => {
        isScrollPaused = false;
        startLoop();
      }, 140);
    }
  }

  let viewportObserver = null;
  if ('IntersectionObserver' in window) {
    viewportObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisibleInViewport = Boolean(entry?.isIntersecting);
        if (isVisibleInViewport) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.01 }
    );
    viewportObserver.observe(canvas);
  }

  function onVisibilityChange() {
    if (document.hidden) {
      stopLoop();
    } else {
      startLoop();
    }
  }

  resizeCanvas();

  window.addEventListener('resize', resizeCanvas, { passive: true });
  window.addEventListener('scroll', onScrollThrottle, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: true });
  window.addEventListener('mouseleave', onPointerLeave, { passive: true });
  window.addEventListener('attire:stardust-mode', onStardustMode);
  document.addEventListener('visibilitychange', onVisibilityChange);

  if (prefersReducedMotion) {
    renderStaticFrame();
  } else {
    startLoop();
  }

  return function destroy() {
    isDestroyed = true;
    stopLoop();
    if (scrollResumeTimer) clearTimeout(scrollResumeTimer);
    if (viewportObserver) viewportObserver.disconnect();
    window.removeEventListener('resize', resizeCanvas);
    window.removeEventListener('scroll', onScrollThrottle);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('touchstart', onTouchStart);
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('mouseleave', onPointerLeave);
    window.removeEventListener('attire:stardust-mode', onStardustMode);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}
