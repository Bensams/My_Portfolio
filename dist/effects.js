/* One bounded animation loop; no dependencies, DOM particles, or per-frame layout reads. */
(() => {
  const field = document.querySelector('#tech-field');
  const sparks = document.querySelector('#cursor-sparks');
  const toggle = document.querySelector('#effects-toggle');
  const ctx = field?.getContext('2d', { alpha: true });
  const ink = sparks?.getContext('2d', { alpha: true });
  if (!ctx || !ink || !toggle) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)');
  const pointer = { x: -1000, y: -1000, active: false, moved: false };
  const portrait = document.querySelector('.portrait-frame');
  const scene = document.querySelector('.portrait-scene');
  const tilt = { x: 0, y: 0, targetX: 0, targetY: 0, bounds: null };
  function resetTilt() {
    tilt.targetX = tilt.targetY = 0;
    tilt.bounds = null;
  }
  scene?.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') tilt.bounds = scene.getBoundingClientRect();
  });
  scene?.addEventListener('pointermove', event => {
    if (!tilt.bounds || paused || reduced.matches || coarse.matches) return;
    const bounds = tilt.bounds;
    tilt.targetX = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1)) * -5;
    tilt.targetY = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1)) * 5;
  }, { passive: true });
  scene?.addEventListener('pointerleave', resetTilt);
  addEventListener('scroll', resetTilt, { passive: true });
  addEventListener('blur', resetTilt);
  const motes = [];
  // Reuse a fixed pool, even during rapid pointer movement.
  const particles = Array.from({ length: 32 }, () => ({ life: 0 }));
  let width = 0, height = 0, ratio = 1, raf = 0, previous = 0, fieldTime = 0;
  let nextParticle = 0, lastEmission = 0, slowFrames = 0, economical = false;
  let paused = false;
  try { paused = localStorage.getItem('portfolio-effects') === 'paused'; } catch { /* Storage is optional. */ }

  // Prepaint glows once; avoid expensive shadowBlur and gradient creation in the loop.
  const glow = document.createElement('canvas');
  glow.width = glow.height = 128;
  const glowCtx = glow.getContext('2d');
  const gradient = glowCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, '#62deff99');
  gradient.addColorStop(.18, '#26b9f63d');
  gradient.addColorStop(1, '#168bf000');
  glowCtx.fillStyle = gradient;
  glowCtx.fillRect(0, 0, 128, 128);

  function resize() {
    width = innerWidth;
    height = innerHeight;
    ratio = Math.min(devicePixelRatio || 1, coarse.matches ? 1 : 1.5);
    for (const canvas of [field, sparks]) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ink.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.min(coarse.matches ? 18 : 44, Math.max(12, Math.floor(width * height / 25000)));
    motes.length = 0;
    for (let i = 0; i < count; i++) {
      motes.push({ x: Math.random() * width, y: Math.random() * height,
        vx: (Math.random() - .5) * 10, vy: (Math.random() - .5) * 10,
        phase: Math.random() * Math.PI * 2, glyph: i % 5 });
    }
  }

  function paintField(dt, time) {
    ctx.clearRect(0, 0, width, height);
    if (pointer.active) {
      ctx.globalAlpha = .2;
      ctx.drawImage(glow, pointer.x - 220, pointer.y - 220, 440, 440);
    }
    const count = economical ? Math.min(22, motes.length) : motes.length;
    for (let i = 0; i < count; i++) {
      const mote = motes[i];
      mote.x += mote.vx * dt;
      mote.y += mote.vy * dt;
      if (pointer.active) {
        const dx = mote.x - pointer.x, dy = mote.y - pointer.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 1 && distance < 150) {
          const force = (1 - distance / 150) * dt * 30;
          mote.x += dx / distance * force;
          mote.y += dy / distance * force;
        }
      }
      if (mote.x < -20) mote.x = width + 20;
      if (mote.x > width + 20) mote.x = -20;
      if (mote.y < -20) mote.y = height + 20;
      if (mote.y > height + 20) mote.y = -20;
    }
    ctx.strokeStyle = '#36b8ed';
    ctx.lineWidth = .65;
    for (let i = 0; i < count; i++) {
      const a = motes[i];
      // Each node links only to its next three neighbors: linear, bounded work.
      for (let j = i + 1; j < Math.min(i + 4, count); j++) {
        const b = motes[j];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (distance > 240) continue;
        ctx.globalAlpha = (1 - distance / 240) * .24;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo((a.x + b.x) / 2, a.y);
        ctx.lineTo((a.x + b.x) / 2, b.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.globalAlpha = .35 + Math.sin(time * .0007 + a.phase) * .15;
      ctx.fillStyle = '#75d9ff';
      ctx.fillRect(a.x - 1.2, a.y - 1.2, 2.4, 2.4);
      if (a.glyph === 0) {
        const angle = time * .00015 + a.phase;
        ctx.globalAlpha = .2;
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(angle);
        ctx.strokeRect(-9, -9, 18, 18);
        ctx.restore();
      } else if (a.glyph === 1) {
        ctx.globalAlpha = .18;
        ctx.beginPath();
        ctx.arc(a.x, a.y, 12, a.phase + time * .0003, a.phase + time * .0003 + 4.2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function paintSparks(dt, time) {
    if (!particles.some(p => p.life > 0) && !(pointer.active && pointer.moved)) return;
    ink.clearRect(0, 0, width, height);
    if (pointer.active && pointer.moved && time - lastEmission > 15) {
      lastEmission = time;
      pointer.moved = false;
      for (let i = 0; i < 2; i++) {
        const p = particles[nextParticle++ % particles.length];
        p.x = pointer.x + (Math.random() - .5) * 10;
        p.y = pointer.y + (Math.random() - .5) * 10;
        p.vx = (Math.random() - .5) * 32;
        p.vy = (Math.random() - .5) * 32;
        p.life = .55;
        p.size = 1.3 + Math.random() * 2;
      }
    }
    for (const p of particles) {
      if (p.life <= 0) continue;
      p.life = Math.max(0, p.life - dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const alpha = p.life / .55;
      const size = p.size * alpha;
      ink.globalAlpha = alpha * .7;
      ink.drawImage(glow, p.x - 10, p.y - 10, 20, 20);
      ink.strokeStyle = '#b7f3ff';
      ink.lineWidth = .8;
      ink.beginPath();
      ink.moveTo(p.x - size * 2, p.y);
      ink.lineTo(p.x + size * 2, p.y);
      ink.moveTo(p.x, p.y - size * 2);
      ink.lineTo(p.x, p.y + size * 2);
      ink.stroke();
    }
    ink.globalAlpha = 1;
  }

  function frame(time) {
    raf = requestAnimationFrame(frame);
    const interval = coarse.matches || economical ? 1000 / 30 : 1000 / 60;
    if (time - previous < interval - 1) return;
    const dt = Math.min((time - (previous || time)) / 1000, .05);
    previous = time;
    const start = performance.now();
    if (portrait && (Math.abs(tilt.x - tilt.targetX) > .01 || Math.abs(tilt.y - tilt.targetY) > .01)) {
      const ease = 1 - Math.exp(-dt * 12);
      tilt.x += (tilt.targetX - tilt.x) * ease;
      tilt.y += (tilt.targetY - tilt.y) * ease;
      portrait.style.transform = `perspective(900px) rotateX(${tilt.x.toFixed(2)}deg) rotateY(${tilt.y.toFixed(2)}deg) rotateZ(3deg)`;
    }
    // Ambient circuitry at 30 fps; cursor sparkles can update at 60 fps.
    if (time - fieldTime >= 32) {
      paintField(Math.min((time - (fieldTime || time)) / 1000, .08), time);
      fieldTime = time;
    }
    paintSparks(dt, time);
    if (performance.now() - start > 8 && ++slowFrames > 12) economical = true;
  }

  function sync() {
    cancelAnimationFrame(raf);
    raf = 0;
    previous = fieldTime = 0;
    const disabled = paused || reduced.matches;
    if (disabled || document.hidden || coarse.matches) {
      resetTilt();
      tilt.x = tilt.y = 0;
      portrait?.style.removeProperty('transform');
    }
    document.body.classList.toggle('effects-paused', disabled);
    document.body.classList.toggle('effects-tab-hidden', document.hidden);
    toggle.hidden = reduced.matches;
    toggle.textContent = paused ? 'Resume effects' : 'Pause effects';
    toggle.setAttribute('aria-pressed', String(paused));
    field.hidden = sparks.hidden = disabled;
    if (disabled) {
      particles.forEach(p => { p.life = 0; });
      ink.clearRect(0, 0, width, height);
    } else if (!document.hidden) raf = requestAnimationFrame(frame);
  }

  addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || paused || reduced.matches) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = pointer.moved = true;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.active = false; });
  addEventListener('blur', () => { pointer.active = false; });
  addEventListener('resize', () => { resetTilt(); resize(); }, { passive: true });
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  coarse.addEventListener('change', () => {
    pointer.active = pointer.moved = false;
    particles.forEach(p => { p.life = 0; });
    resize();
  });
  toggle.addEventListener('click', () => {
    paused = !paused;
    try { localStorage.setItem('portfolio-effects', paused ? 'paused' : 'enabled'); } catch { /* Optional. */ }
    sync();
  });
  resize();
  sync();
})();
