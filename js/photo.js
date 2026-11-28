// Spread photo: camera/gallery → resize → AI recognition (worker) or on-device matching by tapping cards
// → review screen (positions, reversed, corrections, spread type) → place on the board.
let C = null; // context from app.js
const P = { url: '', w: 0, h: 0, cv: null, b64: '', dets: [], spread: null, mode: 'ai', size: 13, busy: false, err: '', order: 'tap' };
export function initPhoto(ctx) { C = ctx; }

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const $ = s => document.querySelector(s);

/* ---------- step 1: choose source ---------- */
export function openPhoto() {
  C.openModal(`<div class="row" style="justify-content:space-between"><h3 style="margin:0">צילום פריסה</h3><button class="btn ghost" data-close>סגור</button></div>
   <p>מצלמים את הקלפים שעל השולחן, והאתר מזהה אותם ומניח אותם על הלוח.</p>
   <ul class="note" style="margin:0 0 14px;padding-inline-start:18px"><li>לצלם מלמעלה, ישר מעל הקלפים</li><li>באור טוב, בלי השתקפויות</li><li>שכל הקלפים בתוך התמונה</li></ul>
   <div class="row"><label class="btn solid" for="phcam" style="cursor:pointer">📷 לצלם עכשיו</label><input id="phcam" type="file" accept="image/*" capture="environment" hidden>
   <label class="btn" for="phgal" style="cursor:pointer">🖼 לבחור תמונה</label><input id="phgal" type="file" accept="image/*" hidden></div>
   <p class="note" style="margin-top:12px">${C.WORKER_URL ? 'הזיהוי האוטומטי שולח את התמונה לשירות AI ולא שומר אותה. אפשר גם לסמן את הקלפים בעצמך.' : 'הזיהוי נעשה כאן בדפדפן: נוגעים בכל קלף בתמונה, והאתר משווה אותו ל-78 הקלפים.'}</p>`);
}

/* ---------- load + resize ---------- */
async function load(file) {
  const url = URL.createObjectURL(file);
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
  const cv = document.createElement('canvas'); cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  URL.revokeObjectURL(url);
  const data = cv.toDataURL('image/jpeg', .85);
  Object.assign(P, { url: data, w: cv.width, h: cv.height, cv, b64: data.split(',')[1], dets: [], spread: null, err: '', order: 'tap', sized: false, size: 13 });
}

export async function onPhotoFile(file) {
  C.openModal(`<h3>מכין את התמונה…</h3>`);
  try { await load(file); } catch { C.openModal(`<p>לא הצלחתי לפתוח את התמונה.</p><button class="btn" data-close>סגור</button>`); return; }
  if (C.WORKER_URL) { P.mode = 'ai'; await recognizeAI(); } else { P.mode = 'tap'; refs(); }
  review();
}

/* ---------- AI recognition ---------- */
async function recognizeAI() {
  C.openModal(`<h3>מזהה את הקלפים בתמונה…</h3><div class="phwrap"><img src="${P.url}" alt=""><div class="scan"></div></div><p class="note">זה לוקח כמה שניות.</p>`);
  try {
    const res = await fetch(C.WORKER_URL.replace(/\/$/, '') + '/recognize', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ image: P.b64, mediaType: 'image/jpeg', cards: C.CARDS.map(c => [c.id, c.en, c.name]), spreads: C.SPREADS.map(s => ({ id: s.id, name: s.name, count: s.id === 'bday' ? 14 : s.id === 'words' ? '3-7' : s.positions.length })) }) });
    const j = await res.json(); if (!res.ok) throw new Error(j.error || res.status);
    P.dets = (j.cards || []).map(c => ({ id: c.id, rev: c.reversed, lying: c.lying, x: c.x, y: c.y, w: c.w, h: c.h, conf: c.conf, alts: [] }));
    P.order = 'geo';
    const g = guess(); P.spread = (j.spread && C.SPREADS.some(s => s.id === j.spread) && fits(j.spread, P.dets.length)) ? j.spread : g;
  } catch (e) { P.err = `הזיהוי האוטומטי נכשל (${e.message}). אפשר לסמן את הקלפים ידנית.`; P.mode = 'tap'; refs(); }
}

/* ---------- on-device matching ---------- */
const RW = 18, RH = 30;
let REF = null, refP = null;
function vecFrom(src, sx, sy, sw, sh, rot = 0) {
  const c = document.createElement('canvas'); c.width = RW; c.height = RH; const x = c.getContext('2d', { willReadFrequently: true });
  x.translate(RW / 2, RH / 2); x.rotate(rot * Math.PI / 180);
  const sideways = rot % 180 !== 0, dw = sideways ? RH : RW, dh = sideways ? RW : RH;
  x.drawImage(src, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
  const d = x.getImageData(0, 0, RW, RH).data, v = new Float32Array(RW * RH * 3);
  for (let i = 0, k = 0; i < d.length; i += 4) { v[k++] = d[i]; v[k++] = d[i + 1]; v[k++] = d[i + 2]; }
  let m = 0; for (const t of v) m += t; m /= v.length; let n = 0; for (let i = 0; i < v.length; i++) { v[i] -= m; n += v[i] * v[i]; }
  n = Math.sqrt(n) || 1; for (let i = 0; i < v.length; i++) v[i] /= n; return v;
}
function refs() {
  if (refP) return refP;
  refP = Promise.all(C.CARDS.map(c => new Promise(res => { const i = new Image(); i.onload = () => res([c.id, vecFrom(i, 0, 0, i.naturalWidth, i.naturalHeight)]); i.onerror = () => res(null); i.src = c.img; })))
    .then(list => { REF = list.filter(Boolean); return REF; });
  return refP;
}
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
async function matchAt(d, wide = false) {
  await refs();
  const used = new Set(P.dets.filter(o => o !== d).map(o => o.id));
  const rots = d.lying ? [90, 270] : [0, 180];
  // search card size and a small offset around the tap, keep the best match
  const base = d.w, scales = wide ? [.4, .5, .6, .7, .8, .9, 1, 1.15, 1.3, 1.5, 1.75, 2.1] : [.8, .9, 1, 1.1, 1.22];
  let top = null;
  for (const k of scales) {
    const w = base * k, h = w * (12 / 7) * (P.w / P.h), cw = (d.lying ? h * P.h / P.w * P.w : w * P.w), ch = (d.lying ? w * P.w : h * P.h);
    for (const ox of [-.06, 0, .06]) for (const oy of [-.06, 0, .06]) {
      const cx = d.x * P.w + ox * cw, cy = d.y * P.h + oy * ch;
      const sx = Math.max(0, cx - cw / 2), sy = Math.max(0, cy - ch / 2), sw = Math.min(cw, P.w - sx), sh = Math.min(ch, P.h - sy);
      if (sw < 8 || sh < 8) continue;
      const vs = rots.map(r => vecFrom(P.cv, sx, sy, sw, sh, r));
      for (const [id, v] of REF) {
        const s0 = dot(vs[0], v), s1 = dot(vs[1], v), sc = Math.max(s0, s1);
        if (!top || sc > top.s) top = { id, s: sc, rev: s1 > s0, k, cx: cx / P.w, cy: cy / P.h };
      }
    }
  }
  // final ranking at the best size/offset
  const w = base * top.k, h = w * (12 / 7) * (P.w / P.h), cw = w * P.w, ch = h * P.h;
  const sx = Math.max(0, top.cx * P.w - cw / 2), sy = Math.max(0, top.cy * P.h - ch / 2);
  const vs = rots.map(r => vecFrom(P.cv, sx, sy, Math.min(cw, P.w - sx), Math.min(ch, P.h - sy), r));
  const scored = REF.map(([id, v]) => { const s0 = dot(vs[0], v), s1 = dot(vs[1], v); return { id, s: Math.max(s0, s1), rev: s1 > s0 }; }).sort((a, b) => b.s - a.s);
  const best = scored.find(x => !used.has(x.id)) || scored[0], second = scored.find(x => x.id !== best.id);
  d.id = best.id; d.rev = best.rev; d.w = w; d.h = h; d.x = top.cx; d.y = top.cy;
  d.conf = Math.max(0, Math.min(1, (best.s - second.s) / .12 + (best.s > .45 ? .25 : 0)));
  d.alts = scored.filter(x => x.id !== best.id).slice(0, 3).map(x => x.id);
  return top.k;
}

/* ---------- spread type + positions from geometry ---------- */
function positionsFor(id, n) { return C.positionsFor(id, n); }
function fits(id, n) { const p = positionsFor(id, n); return p && p.length === n; }
function assign(id, pts) {
  const pos = positionsFor(id, pts.length); if (!pos || pos.length !== pts.length) return null;
  const nb = (arr, kx, ky) => { const xs = arr.map(a => a[kx]), ys = arr.map(a => a[ky]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); return arr.map(a => [(a[kx] - x0) / ((x1 - x0) || 1), (a[ky] - y0) / ((y1 - y0) || 1)]); };
  const A = nb(pts, 'x', 'y'), B = nb(pos, 'x', 'y');
  const pairs = []; A.forEach((a, i) => B.forEach((b, j) => pairs.push([Math.hypot(a[0] - b[0], a[1] - b[1]), i, j])));
  pairs.sort((p, q) => p[0] - q[0]);
  const ai = new Set(), bj = new Set(), map = {}; let cost = 0;
  for (const [d, i, j] of pairs) { if (ai.has(i) || bj.has(j)) continue; ai.add(i); bj.add(j); map[i] = pos[j].n; cost += d; }
  return { map, cost: cost / pts.length };
}
function guess() {
  const n = P.dets.length; if (!n) return C.state.spread;
  let best = null;
  for (const s of C.SPREADS) { const r = fits(s.id, n) && assign(s.id, P.dets); if (r && (!best || r.cost < best.cost)) best = { id: s.id, cost: r.cost }; }
  return best ? best.id : (n <= 7 ? 'words' : C.state.spread);
}
function placedMap() {
  const out = {}, rev = {};
  if (P.order === 'geo') { const r = assign(P.spread, P.dets); if (r) { P.dets.forEach((d, i) => { if (d.id) { out[r.map[i]] = d.id; if (d.rev) rev[r.map[i]] = true; } }); return { out, rev }; } }
  P.dets.forEach((d, i) => { if (d.id) { out[i + 1] = d.id; if (d.rev) rev[i + 1] = true; } });
  return { out, rev };
}

/* ---------- review screen ---------- */
function review() {
  const n = P.dets.length, pos = positionsFor(P.spread || C.state.spread, n) || [];
  const { out } = placedMap(); const nOf = {}; Object.entries(out).forEach(([k, id]) => { nOf[id] = +k; });
  const posName = k => pos.find(p => p.n === k)?.name || `מקום ${k}`;
  const opts = sel => C.CARDS.map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  const marks = P.dets.map((d, i) => { const k = P.order === 'geo' ? nOf[d.id] : i + 1; return `<div class="mk ${d.lying ? 'lying' : ''} ${d.conf != null && d.conf < .45 ? 'low' : ''}" style="left:${d.x * 100}%;top:${d.y * 100}%;width:${d.w * 100}%;height:${d.h * 100}%"><b>${k ?? '?'}</b></div>`; }).join('');
  const order = P.dets.map((d, i) => i); if (P.order === 'geo') order.sort((a, b) => (nOf[P.dets[a].id] ?? 99) - (nOf[P.dets[b].id] ?? 99));
  const rows = order.map(i => { const d = P.dets[i], c = d.id && C.byId[d.id], k = P.order === 'geo' ? nOf[d.id] : i + 1; return `<div class="phrow">
     <span class="pn">${k ?? '?'}</span>${c ? `<img src="${c.img}" alt="" class="${d.rev ? 'rev' : ''}">` : '<span class="ph0">…</span>'}
     <div><small class="mute">${esc(posName(k))}${d.conf != null ? ` · ${d.conf >= .75 ? 'בטוח' : d.conf >= .45 ? 'כנראה' : 'לא בטוח'}` : ''}</small>
     <select data-phid="${i}">${opts(d.id)}</select>
     ${d.alts?.length ? `<div class="chips">${d.alts.map(a => `<button class="chipbtn" data-phalt="${i}:${a}">${esc(C.byId[a].name)}</button>`).join('')}</div>` : ''}
     <label class="chk"><input type="checkbox" data-phrev="${i}" ${d.rev ? 'checked' : ''}> הפוך</label></div>
     <button class="btn ghost" data-phdel="${i}" aria-label="הסרה">✕</button></div>`; }).join('');
  const cands = C.SPREADS.filter(s => fits(s.id, n));
  C.openModal(`<div class="row" style="justify-content:space-between"><h3 style="margin:0">${P.mode === 'ai' ? 'מה זוהה בתמונה' : 'סימון הקלפים בתמונה'}</h3><button class="btn ghost" data-close>סגור</button></div>
   ${P.err ? `<p class="qtip warn">${esc(P.err)}</p>` : ''}
   ${P.mode === 'tap' ? `<p class="note">לגעת במרכז של כל קלף בתמונה, לפי סדר הפריסה (1, 2, 3…). האתר מוצא לבד את גודל הקלף. אם המסגרות לא יושבות על הקלפים, אפשר לתקן ב"גודל קלף".</p>
     <div class="row"><label class="fld" style="flex:1;margin:0">גודל קלף<input type="range" id="phsize" min="5" max="35" value="${P.size}"></label><button class="btn ghost" id="phundo" ${n ? '' : 'disabled'}>ביטול אחרון</button>${C.WORKER_URL ? '' : ''}</div>` : `<div class="row"><button class="btn ghost" id="phtap">לסמן בעצמי</button></div>`}
   <div class="phgrid"><div class="phwrap ${P.mode === 'tap' ? 'tap' : ''}" id="phwrap"><img src="${P.url}" alt="התמונה שצולמה">${marks}</div>
   <div class="phside">
     ${n ? `<label class="fld">סוג הפריסה<select id="phsp">${(cands.length ? cands : C.SPREADS).map(s => `<option value="${s.id}" ${s.id === P.spread ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
       ${P.dets.length > 1 ? `<label class="chk"><input type="checkbox" id="phgeo" ${P.order === 'geo' ? 'checked' : ''}> לסדר את המקומות לפי הצורה בתמונה</label>` : ''}
       <div class="phrows">${rows}</div>
       <button class="btn solid" id="phok">להניח על הלוח (${n} קלפים)</button>` : `<p class="mute">${P.mode === 'tap' ? 'עוד לא סומנו קלפים.' : 'לא זוהו קלפים בתמונה.'}</p>`}
   </div></div>`);
  $('#modal .box')?.classList.add('wide');
}

/* ---------- events ---------- */
export function photoClick(e) {
  const t = e.target;
  const wrap = t.closest('#phwrap.tap');
  if (wrap && !t.closest('.mk')) {
    const img = wrap.querySelector('img'), r = img.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    const w = P.size / 100, h = w * (12 / 7) * (P.w / P.h);
    const d = { x, y, w, h, lying: false, id: null, rev: false, conf: null, alts: [] };
    const first = !P.sized; P.dets.push(d); review();
    matchAt(d, first).then(k => { if (first) { P.sized = true; P.size = Math.round(P.size * k * 10) / 10; } P.spread = P.dets.length >= 2 ? guess() : (P.spread || C.state.spread); review(); });
    return true;
  }
  const b = t.closest('#phtap,#phundo,#phok,[data-phdel],[data-phalt]'); if (!b) return false;
  if (b.id === 'phtap') { P.mode = 'tap'; refs(); review(); return true; }
  if (b.id === 'phundo') { P.dets.pop(); P.spread = P.dets.length > 1 ? guess() : P.spread; review(); return true; }
  if (b.dataset.phdel) { P.dets.splice(+b.dataset.phdel, 1); review(); return true; }
  if (b.dataset.phalt) { const [i, id] = b.dataset.phalt.split(':'); const d = P.dets[+i]; d.alts = [d.id, ...d.alts.filter(a => a !== id)].slice(0, 3); d.id = id; d.conf = null; review(); return true; }
  if (b.id === 'phok') { const { out, rev } = placedMap(); C.apply(P.spread || C.state.spread, out, rev); return true; }
  return false;
}
export function photoChange(el) {
  if (el.id === 'phcam' || el.id === 'phgal') { if (el.files[0]) onPhotoFile(el.files[0]); return true; }
  if (el.dataset.phid) { const d = P.dets[+el.dataset.phid]; d.id = el.value; d.conf = null; review(); return true; }
  if (el.dataset.phrev) { P.dets[+el.dataset.phrev].rev = el.checked; review(); return true; }
  if (el.id === 'phsp') { P.spread = el.value; review(); return true; }
  if (el.id === 'phgeo') { P.order = el.checked ? 'geo' : 'tap'; review(); return true; }
  if (el.id === 'phsize') {
    P.size = +el.value; P.sized = true;
    for (const d of P.dets) { d.w = P.size / 100; d.h = d.w * (12 / 7) * (P.w / P.h); }
    review(); Promise.all(P.dets.map(matchAt)).then(review); return true;
  }
  return false;
}
