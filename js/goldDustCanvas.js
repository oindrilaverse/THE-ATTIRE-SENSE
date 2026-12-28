/**
 * AttireSense – Interactive Gold Stardust Canvas Engine
 * 60fps HTML5 Canvas particle field matching bgvideo.mp4 (#c9a227, #f3d98b, #ffffff)
 * with cursor/touch swirl physics and subtle sparkle trails (pointer-events: none).
 */

const PALETTE = [
  { hex: '#c9a227', rgb: '201, 162, 39', weight: 0.52 },
  { hex: '#f3d98b', rgb: '243, 217, 139', weight: 0.34 },
  { hex: '#ffffff', rgb: '255, 255, 255', weight: 0.14 },
];

function pickStarColor() {
  const r = Math.random();
  let acc = 0;
  for (const c of PALETTE) {
    acc += c.weight;
    if (r <= acc) return c.rgb;
  }
  return PALETTE[0].rgb;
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
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let rafId = null;
  let isDestroyed = false;
  let flowMode = 'drift'; // 'drift' | 'converge' | 'ascend'

  const onStardustMode = (e) => {
    const next = e.detail?.mode;
    if (next === 'converge' || next === 'ascend' || next === 'drift') {
      flowMode = next;
    }
  };

  const ambientParticles = [];
  const trailSparkles = [];
  const MAX_TRAIL_SPARKLES = 70;
  const INTERACTION_RADIUS = 155;

  const pointer = {
    x: -9999,
    y: -9999,
    vx: 0,
    vy: 0,
    active: false,
    lastSpawnX: -9999,
    lastSpawnY: -9999,
  };

  function createAmbientParticle() {
    const baseVx = (Math.random() - 0.5) * 0.24;
    const baseVy = -0.14 - Math.random() * 0.32;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: baseVx,
      vy: baseVy,
      baseVx,
      baseVy,
      radius: 0.75 + Math.random() * 1.65,
      baseAlpha: 0.2 + Math.random() * 0.55,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.015 + Math.random() * 0.03,
      rgb: pickStarColor(),
      glowBoost: 0,
    };
  }

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetCount = Math.max(48, Math.min(130, Math.round((width * height) / 14000)));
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
    if (distMoved < 8 && trailSparkles.length > 0) return;

    pointer.lastSpawnX = x;
    pointer.lastSpawnY = y;

    const count = Math.min(3, 1 + Math.floor(Math.hypot(vx, vy) / 10));
    for (let i = 0; i < count; i++) {
      if (trailSparkles.length >= MAX_TRAIL_SPARKLES) {
        trailSparkles.shift();
      }
      const angle = Math.random() * Math.PI * 2;
      const spreadSpeed = 0.25 + Math.random() * 0.85;
      trailSparkles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: vx * 0.08 + Math.cos(angle) * spreadSpeed,
        vy: vy * 0.08 + Math.sin(angle) * spreadSpeed - 0.15,
        radius: 0.9 + Math.random() * 1.8,
        life: 1,
        decay: 0.022 + Math.random() * 0.02,
        rgb: Math.random() < 0.72 ? '243, 217, 139' : Math.random() < 0.85 ? '201, 162, 39' : '255, 255, 255',
      });
    }
  }

  function updatePointer(clientX, clientY) {
    const prevX = pointer.active ? pointer.x : clientX;
    const prevY = pointer.active ? pointer.y : clientY;
    pointer.vx = Math.max(-28, Math.min(28, clientX - prevX));
    pointer.vy = Math.max(-28, Math.min(28, clientY - prevY));
    pointer.x = clientX;
    pointer.y = clientY;
    pointer.active = true;
    spawnSparkleTrail(clientX, clientY, pointer.vx, pointer.vy);
  }

  const onMouseMove = (e) => updatePointer(e.clientX, e.clientY);
  const onPointerMove = (e) => {
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
      updatePointer(e.clientX, e.clientY);
    }
  };
  const onTouchStart = (e) => {
    const touch = e.touches?.[0];
    if (touch) {
      pointer.active = false;
      updatePointer(touch.clientX, touch.clientY);
    }
  };
  const onTouchMove = (e) => {
    const touch = e.touches?.[0];
    if (touch) updatePointer(touch.clientX, touch.clientY);
  };
  const onPointerLeave = () => {
    pointer.active = false;
    pointer.vx = 0;
    pointer.vy = 0;
  };

  function drawParticleGlow(x, y, radius, rgb, alpha, withCrossGlint = false) {
    const glowRadius = radius * 3.4;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, glowRadius);
    grad.addColorStop(0, `rgba(${rgb}, ${Math.min(1, alpha)})`);
    grad.addColorStop(0.45, `rgba(${rgb}, ${alpha * 0.42})`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, glowRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(${rgb}, ${Math.min(1, alpha * 1.15)})`;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.72, 0, Math.PI * 2);
    ctx.fill();

    if (withCrossGlint && alpha > 0.45) {
      const arm = radius * 3.2;
      ctx.strokeStyle = `rgba(${rgb}, ${alpha * 0.55})`;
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
      drawParticleGlow(p.x, p.y, p.radius, p.rgb, p.baseAlpha, p.radius > 1.9);
    }
  }

  function tick() {
    if (isDestroyed) return;
    ctx.clearRect(0, 0, width, height);

    pointer.vx *= 0.9;
    pointer.vy *= 0.9;

    // Update & draw ambient stardust
    for (const p of ambientParticles) {
      p.twinklePhase += p.twinkleSpeed;
      const twinkle = 0.65 + 0.35 * Math.sin(p.twinklePhase);

      if (pointer.active) {
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 0.5 && dist < INTERACTION_RADIUS) {
          const strength = (1 - dist / INTERACTION_RADIUS);
          const nx = dx / dist;
          const ny = dy / dist;
          // Tangential swirl + gentle outward/cursor wake
          const swirlForce = strength * 0.42;
          p.vx += -ny * swirlForce + nx * strength * 0.14 + pointer.vx * strength * 0.035;
          p.vy += nx * swirlForce + ny * strength * 0.14 + pointer.vy * strength * 0.035;
          p.glowBoost = Math.min(0.45, p.glowBoost + strength * 0.12);
        }
      }

      // Smoothly damp velocity back to base gentle stardust drift or directional flow
      let targetVx = p.baseVx;
      let targetVy = p.baseVy;
      if (flowMode === 'converge') {
        targetVx = (width * 0.5 - p.x) * 0.0018 + p.baseVx * 0.5;
        targetVy = Math.abs(p.baseVy) * 1.4 + 0.22;
      } else if (flowMode === 'ascend') {
        targetVx = p.baseVx * 0.7;
        targetVy = -Math.abs(p.baseVy) * 1.85 - 0.25;
      }
      p.vx = p.vx * 0.96 + targetVx * 0.04;
      p.vy = p.vy * 0.96 + targetVy * 0.04;
      p.glowBoost *= 0.94;

      p.x += p.vx;
      p.y += p.vy;

      // Wrap seamlessly around viewport edges
      if (p.x < -12) p.x = width + 12;
      else if (p.x > width + 12) p.x = -12;
      if (p.y < -12) p.y = height + 12;
      else if (p.y > height + 12) p.y = -12;

      const alpha = Math.min(0.92, p.baseAlpha * twinkle + p.glowBoost);
      drawParticleGlow(p.x, p.y, p.radius, p.rgb, alpha, p.radius > 1.95 || p.glowBoost > 0.22);
    }

    // Update & draw cursor/touch sparkle trails
    for (let i = trailSparkles.length - 1; i >= 0; i--) {
      const s = trailSparkles[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vx *= 0.95;
      s.vy *= 0.95;
      s.life -= s.decay;

      if (s.life <= 0) {
        trailSparkles.splice(i, 1);
        continue;
      }

      drawParticleGlow(s.x, s.y, s.radius * s.life, s.rgb, s.life * 0.85, s.life > 0.65);
    }

    rafId = window.requestAnimationFrame(tick);
  }

  function onVisibilityChange() {
    if (document.hidden) {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else if (!prefersReducedMotion && rafId === null && !isDestroyed) {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  resizeCanvas();

  window.addEventListener('resize', resizeCanvas, { passive: true });
  window.addEventListener('mousemove', onMouseMove, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: true });
  window.addEventListener('mouseleave', onPointerLeave, { passive: true });
  window.addEventListener('attire:stardust-mode', onStardustMode);
  document.addEventListener('visibilitychange', onVisibilityChange);

  if (prefersReducedMotion) {
    renderStaticFrame();
  } else {
    rafId = window.requestAnimationFrame(tick);
  }

  return function destroy() {
    isDestroyed = true;
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resizeCanvas);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('touchstart', onTouchStart);
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('mouseleave', onPointerLeave);
    window.removeEventListener('attire:stardust-mode', onStardustMode);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}
