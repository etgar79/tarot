// Render a reading as a shareable PNG (canvas, same-origin images only).
const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

function wrap(ctx, text, maxW) {
  const words = String(text).split(/\s+/), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}

export async function renderShare({ spread, question, items, asker, summary }) {
  const W = 1080, n = items.length;
  const cols = n <= 4 ? n : n <= 7 ? Math.min(n, 7) : n <= 14 ? 7 : 7;
  const rows = Math.ceil(n / cols);
  const cw = Math.min(220, (W - 120 - (cols - 1) * 18) / cols), ch = cw * 12 / 7;
  const H = Math.round(330 + rows * (ch + 64) + 150);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  ctx.direction = 'rtl';
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#fff8ef'); g.addColorStop(.55, '#ffe9d6'); g.addColorStop(1, '#f3e3ff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // sparkles
  ctx.fillStyle = '#f6b42a';
  for (let i = 0; i < 40; i++) { const x = (i * 197) % W, y = (i * 311) % H, r = 1 + (i % 3); ctx.globalAlpha = .35; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  try { const logo = await load('img/logo-mark.png'); ctx.save(); ctx.beginPath(); ctx.arc(W - 90, 86, 46, 0, 7); ctx.clip(); ctx.drawImage(logo, W - 136, 40, 92, 92); ctx.restore(); } catch { }
  ctx.textAlign = 'right'; ctx.fillStyle = '#3b2352';
  ctx.font = '600 26px Assistant, sans-serif'; ctx.fillText('קורס טארוט · אתגר אהרוני', W - 156, 76);
  ctx.fillStyle = '#d9581c'; ctx.font = '400 40px Bellefair, Assistant, serif'; ctx.fillText(spread, W - 156, 120);
  ctx.fillStyle = '#3b2352'; ctx.font = '400 34px Assistant, sans-serif';
  let y = 196;
  const q = question ? `"${question}"` : 'פתיחה ללא שאלה';
  for (const line of wrap(ctx, q, W - 120).slice(0, 3)) { ctx.fillText(line, W - 60, y); y += 44; }
  ctx.fillStyle = '#76657f'; ctx.font = '400 22px Assistant, sans-serif';
  ctx.fillText([asker, new Date().toLocaleDateString('he-IL')].filter(Boolean).join(' · '), W - 60, y); y += 40;
  const imgs = await Promise.all(items.map(it => load(it.img).catch(() => null)));
  const rowW = c => c * cw + (c - 1) * 18;
  items.forEach((it, i) => {
    const r = Math.floor(i / cols), c = i % cols, inRow = Math.min(cols, n - r * cols);
    const x0 = W - (W - rowW(inRow)) / 2 - (c + 1) * cw - c * 18, y0 = y + r * (ch + 64);
    ctx.save(); ctx.shadowColor = '#5a2e5a55'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(x0 - 4, y0 - 4, cw + 8, ch + 8, 12); ctx.fill(); ctx.restore();
    if (imgs[i]) { ctx.save(); ctx.beginPath(); ctx.roundRect(x0, y0, cw, ch, 9); ctx.clip(); ctx.drawImage(imgs[i], x0, y0, cw, ch); ctx.restore(); }
    ctx.textAlign = 'center'; ctx.fillStyle = '#3b2352'; ctx.font = `600 ${cw < 140 ? 15 : 19}px Assistant, sans-serif`;
    ctx.fillText(it.name, x0 + cw / 2, y0 + ch + 28);
    ctx.fillStyle = '#76657f'; ctx.font = `400 ${cw < 140 ? 13 : 16}px Assistant, sans-serif`;
    ctx.fillText(it.pos.length > 18 ? it.pos.slice(0, 17) + '…' : it.pos, x0 + cw / 2, y0 + ch + 50);
  });
  y += rows * (ch + 64) + 20;
  if (summary) { ctx.textAlign = 'right'; ctx.fillStyle = '#3b2352'; ctx.font = '400 22px Assistant, sans-serif'; for (const line of wrap(ctx, summary, W - 120).slice(0, 2)) { ctx.fillText(line, W - 60, y); y += 32; } }
  ctx.textAlign = 'center'; ctx.fillStyle = '#d9581c'; ctx.font = '600 22px Assistant, sans-serif'; ctx.fillText('tarot.1979.co.il', W / 2, H - 34);
  return new Promise(r => cv.toBlob(r, 'image/png'));
}

export async function shareBlob(blob, name = 'tarot-reading.png') {
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: 'פריסת טארוט' }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancel'; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); return 'downloaded';
}
