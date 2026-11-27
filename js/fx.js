// Visual effects: night sky + element particles around a card. Soft, slow, off under reduced-motion.
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function sky(canvas) {
  const ctx = canvas.getContext('2d');
  let W, H, stars = [], shooting = null, dpr = Math.min(devicePixelRatio || 1, 2);
  const resize = () => {
    W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = Array.from({ length: Math.round(W * H / 5200) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.3 + .2, p: Math.random() * 6.28, s: .4 + Math.random() * 1.2 }));
  };
  const skyRO = new ResizeObserver(resize); skyRO.observe(canvas); resize();
  const tick = t => {
    ctx.clearRect(0, 0, W, H);
    for (const s of stars) {
      const a = .35 + .45 * Math.sin(s.p + t / 1000 * s.s);
      ctx.fillStyle = `rgba(243,234,214,${a})`; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.28); ctx.fill();
    }
    if (!shooting && Math.random() < .002) shooting = { x: Math.random() * W, y: Math.random() * H * .4, l: 0 };
    if (shooting) {
      shooting.l += 9; const { x, y, l } = shooting;
      const g = ctx.createLinearGradient(x - l, y + l * .4, x, y);
      g.addColorStop(0, 'rgba(227,178,60,0)'); g.addColorStop(1, 'rgba(227,178,60,.9)');
      ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x - l, y + l * .4); ctx.lineTo(x, y); ctx.stroke();
      shooting.x -= 6; shooting.y += 2.4; if (l > 160) shooting = null;
    }
    if (!RM) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const EL = {
  fire: { c: ['#ffb347', '#ef7d3a', '#e2553b'], up: true, n: 46 },
  water: { c: ['#8fdcf5', '#4fb3d9', '#d8f4ff'], up: true, n: 34, bubble: true },
  air: { c: ['#ffffff', '#c7c0f0', '#8ec5e8'], side: true, n: 30 },
  earth: { c: ['#a8d88f', '#7fbf6a', '#e3b23c'], down: true, n: 30, leaf: true },
  spirit: { c: ['#ffe9a8', '#e3b23c', '#ffffff'], sparkle: true, n: 50 },
};

export function particles(canvas, el) {
  const cfg = EL[el] || EL.spirit, ctx = canvas.getContext('2d');
  let W, H, ps = [], alive = true, dpr = Math.min(devicePixelRatio || 1, 2);
  const mk = (init) => ({
    x: Math.random() * W, y: init ? Math.random() * H : (cfg.down ? -10 : cfg.up ? H + 10 : Math.random() * H),
    vx: cfg.side ? .4 + Math.random() * .7 : (Math.random() - .5) * .3, vy: cfg.up ? -(.25 + Math.random() * .7) : cfg.down ? .2 + Math.random() * .4 : (Math.random() - .5) * .2,
    r: cfg.bubble ? 1.5 + Math.random() * 3.5 : 1 + Math.random() * 2.2, c: cfg.c[Math.floor(Math.random() * cfg.c.length)], p: Math.random() * 6.28, life: 1,
  });
  const resize = () => { W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ps = Array.from({ length: cfg.n }, () => mk(true)); };
  const partRO = new ResizeObserver(resize); partRO.observe(canvas); resize();
  const draw = t => {
    if (!alive || !canvas.isConnected) { partRO.disconnect(); return; }
    ctx.clearRect(0, 0, W, H);
    for (const p of ps) {
      p.x += p.vx + Math.sin(t / 900 + p.p) * .25; p.y += p.vy;
      if (p.y < -12 || p.y > H + 12 || p.x > W + 12 || p.x < -12) Object.assign(p, mk(false), cfg.side ? { x: -10 } : {});
      const tw = .5 + .5 * Math.sin(t / 400 + p.p);
      ctx.globalAlpha = cfg.sparkle ? tw : cfg.side ? .45 : .75;
      ctx.fillStyle = p.c; ctx.strokeStyle = p.c;
      if (cfg.bubble) { ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.stroke(); }
      else if (cfg.leaf) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(t / 1200 + p.p); ctx.beginPath(); ctx.ellipse(0, 0, p.r * 2, p.r, 0, 0, 6.28); ctx.fill(); ctx.restore(); }
      else if (cfg.side) { ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 7 * p.r, p.y); ctx.stroke(); }
      else if (cfg.sparkle) { const r = p.r * 2 * tw; ctx.beginPath(); ctx.moveTo(p.x, p.y - r); ctx.lineTo(p.x + r * .3, p.y); ctx.lineTo(p.x, p.y + r); ctx.lineTo(p.x - r * .3, p.y); ctx.fill(); ctx.beginPath(); ctx.moveTo(p.x - r, p.y); ctx.lineTo(p.x, p.y + r * .3); ctx.lineTo(p.x + r, p.y); ctx.lineTo(p.x, p.y - r * .3); ctx.fill(); }
      else { const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3); g.addColorStop(0, p.c); g.addColorStop(1, 'transparent'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3, 0, 6.28); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    if (!RM) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
  return () => { alive = false; };
}

export function tilt(el) {
  if (RM) return;
  const on = e => {
    if (el.classList.contains('looking')) return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    el.style.transform = `rotateY(${x * 18}deg) rotateX(${-y * 14}deg)`;
  };
  el.addEventListener('pointermove', on);
  el.addEventListener('pointerleave', () => { el.style.transform = ''; });
}
