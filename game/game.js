// STARFALL ROCKET — a tiny browser game built from one prompt.
// Prompt: "Build a tiny browser game: a neon rocket dodges falling meteors and
// collects stars. Arrow keys or mouse to steer, +10 points per star, 3 lives,
// game over screen with restart. One HTML file, canvas, no libraries."
// Controls: ArrowLeft / ArrowRight (or A / D), mouse / touch to steer.
// ?demo=1 in the URL starts an autopilot that flies the rocket itself
// (used to film the game running); in demo mode hits only flash, lives stay 3.

(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const params = new URLSearchParams(location.search);
  const DEMO = params.get('demo') === '1';

  const titleEl = document.getElementById('title');
  const overEl = document.getElementById('over');
  const finalScoreEl = document.getElementById('finalScore');
  document.getElementById('startBtn').addEventListener('click', startGame);
  document.getElementById('againBtn').addEventListener('click', startGame);

  // ---- state ---------------------------------------------------------------
  let state = 'title'; // 'title' | 'playing' | 'over'
  let score = 0, lives = 3, level = 1;
  let meteors = [], stars = [], parts = [], bgStars = [];
  let spawnT = 0, starT = 0, elapsed = 0, shake = 0, flash = 0;
  let lastTs = 0;

  const rocket = { x: W / 2, y: H - 130, w: 46, h: 62, vx: 0, inv: 0 };

  // ---- input ---------------------------------------------------------------
  const keys = {};
  let pointerX = null;
  addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === ' ') e.preventDefault();
    if ((e.key === 'r' || e.key === 'R' || e.key === 'Enter') && state !== 'playing') startGame();
  });
  addEventListener('keyup', (e) => { keys[e.key] = false; });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    pointerX = (e.clientX - r.left) * (W / r.width);
  });
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    pointerX = (e.clientX - r.left) * (W / r.width);
    if (state !== 'playing') startGame();
  });

  // ---- helpers -------------------------------------------------------------
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };

  function initBackground() {
    bgStars = [];
    for (let i = 0; i < 90; i++) {
      bgStars.push({ x: rand(0, W), y: rand(0, H), r: rand(0.6, 2.2), tw: rand(0, Math.PI * 2), sp: rand(0.5, 2) });
    }
  }

  function startGame() {
    score = 0; lives = 3; level = 1;
    meteors = []; stars = []; parts = [];
    spawnT = 0; starT = 0; elapsed = 0; shake = 0; flash = 0;
    rocket.x = W / 2; rocket.vx = 0; rocket.inv = 0;
    titleEl.style.display = 'none';
    overEl.style.display = 'none';
    state = 'playing';
    lastTs = performance.now();
    requestAnimationFrame(loop);
  }

  function gameOver() {
    state = 'over';
    finalScoreEl.textContent = 'Score: ' + score + '  ·  Level ' + level;
    overEl.style.display = 'block';
    burst(rocket.x, rocket.y, '#37e0ff', 46);
  }

  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), sp = rand(40, 260);
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.3, 0.8), max: 0.8, color, r: rand(1.5, 3.5) });
    }
  }

  // ---- spawning ------------------------------------------------------------
  function spawnMeteor() {
    const r = rand(14, 30);
    meteors.push({
      x: rand(r, W - r), y: -r - 10, r,
      vy: rand(150, 230) + level * 22,
      vx: rand(-30, 30),
      rot: rand(0, Math.PI * 2), vr: rand(-1.6, 1.6),
      crags: Array.from({ length: 7 }, () => rand(0.72, 1.05)),
    });
  }

  function spawnStar() {
    stars.push({ x: rand(24, W - 24), y: -24, r: 16, vy: rand(120, 170), rot: rand(0, Math.PI * 2), vr: rand(0.8, 1.6) });
  }

  // ---- autopilot (demo filming) --------------------------------------------
  function autopilot(dt) {
    // Chase the lowest star; dodge any meteor lined up with the rocket.
    let target = rocket.x;
    let best = null;
    for (const s of stars) if (!best || s.y > best.y) best = s;
    if (best) target = best.x;
    for (const m of meteors) {
      if (m.y > rocket.y - 260 && m.y < rocket.y && Math.abs(m.x - rocket.x) < 70) {
        target = m.x < rocket.x ? rocket.x + 140 : rocket.x - 140;
        break;
      }
    }
    target = clamp(target, 30, W - 30);
    const dx = target - rocket.x;
    rocket.vx = clamp(dx * 6, -520, 520);
    rocket.x = clamp(rocket.x + rocket.vx * dt, 24, W - 24);
  }

  // ---- update --------------------------------------------------------------
  function update(dt) {
    elapsed += dt;
    level = 1 + Math.floor(score / 100);
    if (rocket.inv > 0) rocket.inv -= dt;
    if (shake > 0) shake -= dt;
    if (flash > 0) flash -= dt;

    if (DEMO) { autopilot(dt); } else {
      const speed = 460;
      if (keys.ArrowLeft || keys.a || keys.A) rocket.vx = -speed;
      else if (keys.ArrowRight || keys.d || keys.D) rocket.vx = speed;
      else if (pointerX !== null) {
        const dx = pointerX - rocket.x;
        rocket.vx = clamp(dx * 8, -speed, speed);
        if (Math.abs(dx) < 4) rocket.vx = 0;
      } else rocket.vx = 0;
      rocket.x = clamp(rocket.x + rocket.vx * dt, 24, W - 24);
    }

    spawnT -= dt;
    if (spawnT <= 0) { spawnMeteor(); spawnT = Math.max(0.28, 0.85 - level * 0.06); }
    starT -= dt;
    if (starT <= 0) { spawnStar(); starT = rand(0.9, 1.7); }

    for (const m of meteors) {
      m.y += m.vy * dt; m.x += m.vx * dt; m.rot += m.vr * dt;
      if (m.x < m.r) { m.x = m.r; m.vx = Math.abs(m.vx); }
      if (m.x > W - m.r) { m.x = W - m.r; m.vx = -Math.abs(m.vx); }
    }
    meteors = meteors.filter((m) => m.y < H + 50);
    for (const s of stars) { s.y += s.vy * dt; s.rot += s.vr * dt; }
    stars = stars.filter((s) => s.y < H + 40);

    // star pickups
    for (let i = stars.length - 1; i >= 0; i--) {
      const s = stars[i];
      if (dist2(s.x, s.y, rocket.x, rocket.y - 6) < (s.r + 26) * (s.r + 26)) {
        stars.splice(i, 1);
        score += 10;
        burst(s.x, s.y, '#ffd23f', 14);
      }
    }
    // meteor hits
    if (rocket.inv <= 0) {
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        if (dist2(m.x, m.y, rocket.x, rocket.y - 6) < (m.r + 22) * (m.r + 22)) {
          meteors.splice(i, 1);
          burst(rocket.x, rocket.y, '#ff5d7a', 26);
          shake = 0.35; flash = 0.25;
          if (DEMO) { rocket.inv = 1.2; } // filming: hits only flash
          else {
            lives -= 1;
            rocket.inv = 1.6;
            if (lives <= 0) { gameOver(); return; }
          }
          break;
        }
      }
    }

    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.life -= dt; }
    parts = parts.filter((p) => p.life > 0);
    for (const b of bgStars) { b.tw += b.sp * dt; }
  }

  // ---- drawing -------------------------------------------------------------
  function drawStarShape(x, y, r, rot, color) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 === 0 ? r : r * 0.45;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function draw() {
    ctx.save();
    if (shake > 0) ctx.translate(rand(-6, 6) * shake * 10, rand(-6, 6) * shake * 10);

    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0a0a2e'); g.addColorStop(0.55, '#12083a'); g.addColorStop(1, '#1c0b33');
    ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);

    for (const b of bgStars) {
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(b.tw));
      ctx.fillStyle = '#cfe8ff';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const s of stars) {
      ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 16;
      drawStarShape(s.x, s.y, s.r, s.rot, '#ffd23f');
      ctx.shadowBlur = 0;
    }

    for (const m of meteors) {
      ctx.save();
      ctx.translate(m.x, m.y); ctx.rotate(m.rot);
      ctx.fillStyle = '#8a7f8d';
      ctx.beginPath();
      for (let i = 0; i < m.crags.length; i++) {
        const a = (i / m.crags.length) * Math.PI * 2;
        const rr = m.r * m.crags[i];
        ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.18)';
      ctx.beginPath(); ctx.arc(-m.r * 0.3, -m.r * 0.3, m.r * 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    for (const p of parts) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // rocket (skip blink frames while invulnerable)
    if (rocket.inv <= 0 || Math.floor(elapsed * 12) % 2 === 0) {
      const x = rocket.x, y = rocket.y;
      const flame = 16 + Math.sin(elapsed * 30) * 7;
      ctx.fillStyle = '#ff9d2e';
      ctx.beginPath();
      ctx.moveTo(x - 9, y + 26); ctx.lineTo(x, y + 26 + flame); ctx.lineTo(x + 9, y + 26);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff5d7a';
      ctx.beginPath();
      ctx.moveTo(x - 5, y + 24); ctx.lineTo(x, y + 24 + flame * 0.55); ctx.lineTo(x + 5, y + 24);
      ctx.closePath(); ctx.fill();
      ctx.shadowColor = '#37e0ff'; ctx.shadowBlur = 18;
      ctx.fillStyle = '#e8f6ff';
      ctx.beginPath();
      ctx.moveTo(x, y - 32); ctx.lineTo(x + 15, y + 18); ctx.lineTo(x + 7, y + 26); ctx.lineTo(x - 7, y + 26); ctx.lineTo(x - 15, y + 18);
      ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#37e0ff';
      ctx.beginPath(); ctx.moveTo(x, y - 32); ctx.lineTo(x + 7, y - 2); ctx.lineTo(x - 7, y - 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0a0a2e';
      ctx.beginPath(); ctx.arc(x, y - 6, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.arc(x, y - 6, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff5d7a';
      ctx.beginPath(); ctx.moveTo(x - 15, y + 10); ctx.lineTo(x - 24, y + 26); ctx.lineTo(x - 13, y + 24); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 15, y + 10); ctx.lineTo(x + 24, y + 26); ctx.lineTo(x + 13, y + 24); ctx.closePath(); ctx.fill();
    }

    // HUD
    ctx.fillStyle = 'rgba(5,5,20,.55)';
    ctx.fillRect(0, 0, W, 64);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 26px "DejaVu Sans", sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('SCORE ' + score, 18, 32);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#bfe3ff';
    ctx.font = 'bold 18px "DejaVu Sans", sans-serif';
    ctx.fillText('LEVEL ' + level, W / 2, 32);
    ctx.textAlign = 'right';
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < lives ? '#ff5d7a' : 'rgba(255,255,255,.18)';
      const hx = W - 28 - i * 34, hy = 32;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 8); ctx.bezierCurveTo(hx - 12, hy - 4, hx - 5, hy - 12, hx, hy - 4);
      ctx.bezierCurveTo(hx + 5, hy - 12, hx + 12, hy - 4, hx, hy + 8);
      ctx.fill();
    }
    ctx.textAlign = 'left';

    if (flash > 0) {
      ctx.fillStyle = 'rgba(255,60,90,' + (flash * 1.6) + ')';
      ctx.fillRect(-20, -20, W + 40, H + 40);
    }
    ctx.restore();
  }

  // ---- main loop -----------------------------------------------------------
  function loop(ts) {
    if (state !== 'playing') return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    update(dt);
    draw();
    if (state === 'playing') requestAnimationFrame(loop);
  }

  initBackground();
  draw();
  if (DEMO) startGame();
})();
