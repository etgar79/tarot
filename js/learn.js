// Learning tools: smart flashcards (Leitner), card pairs, full-text search.
import { CARDS, COURSE } from './data.js';
import { byId } from './engine.js';
import { LESSONS } from './lessons.js';
import { LOOK } from './look.js';
import { EL_HE } from './astro.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('tarot:' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('tarot:' + k, JSON.stringify(v)); } catch { } },
};
const DAY = 864e5, GAP = [0, 0, 1, 3, 7, 16, 35]; // days per Leitner box 1..6
const S = { flip: false, cur: null, pool: 'seen', a: null, b: null };

/* ---------------- smart flashcards ---------------- */
function srs() { return store.get('srs', {}); }
function poolIds() {
  const seen = new Set(store.get('seen', []));
  if (S.pool === 'major') return CARDS.filter(c => c.arc === 'major').map(c => c.id);
  if (S.pool === 'minor') return CARDS.filter(c => c.arc === 'minor').map(c => c.id);
  if (S.pool === 'seen' && seen.size >= 4) return CARDS.filter(c => seen.has(c.id)).map(c => c.id);
  return CARDS.map(c => c.id);
}
function nextCard() {
  const d = srs(), now = Date.now(), ids = poolIds();
  const due = ids.filter(id => d[id] && d[id].due <= now).sort((a, b) => d[a].box - d[b].box || d[a].due - d[b].due);
  if (due.length) return due[0];
  const fresh = ids.filter(id => !d[id]);
  if (fresh.length) return fresh[Math.floor(Math.random() * Math.min(fresh.length, 6))];
  return null;
}
export function study() {
  const d = srs(), ids = poolIds(), now = Date.now();
  if (!S.cur || !ids.includes(S.cur)) { S.cur = nextCard(); S.flip = false; }
  const boxes = [1, 2, 3, 4, 5, 6].map(b => ids.filter(id => d[id]?.box === b).length);
  const due = ids.filter(id => d[id] && d[id].due <= now).length, fresh = ids.filter(id => !d[id]).length;
  const c = S.cur && byId[S.cur];
  const pools = [['seen', 'קלפים שלמדתי'], ['all', 'כל 78'], ['major', 'ארקנה גבוהה'], ['minor', 'ארקנה נמוכה']];
  const nextDue = ids.map(id => d[id]?.due).filter(x => x > now).sort((a, b) => a - b)[0];
  return `<h1>תרגול חכם</h1><p class="mute text">כרטיסיות שחוזרות לפי מה שאת/ה יודע/ת: קלף שטועים בו חוזר מחר, קלף שיודעים מתרחק לכמה ימים ואחר כך לשבועות.</p>
  <div class="filters">${pools.map(([k, t]) => `<button data-pool="${k}" class="${k === S.pool ? 'on' : ''}">${t}</button>`).join('')}<a class="btn" href="#pairs">צמדי קלפים ←</a></div>
  <div class="boxes" title="קופסאות לייטנר">${boxes.map((n, i) => `<div><b>${n}</b><small>${['היום', 'מחר', '3 ימים', 'שבוע', 'שבועיים', 'חודש'][i]}</small></div>`).join('')}<div class="new"><b>${fresh}</b><small>חדשים</small></div></div>
  ${c ? `<div class="flash ${S.flip ? 'flipped' : ''}">
    <div class="fcard" data-flip><div class="ff"><img src="${c.img}" alt="קלף לתרגול"></div><div class="fb"><h2>${esc(c.name)}</h2><p class="mute">${esc(c.en)}</p><p><b>האור:</b> ${esc(c.kw)}</p><p><b>הצל:</b> ${esc(c.shadow)}</p>${LOOK[c.id] ? `<p class="note">${esc(LOOK[c.id].at(-1).t)}</p>` : ''}</div></div>
    <div class="fside">${S.flip ? `<p>ידעת?</p><div class="row"><button class="btn solid" data-grade="1">✓ ידעתי</button><button class="btn" data-grade="0">✗ עוד לא</button></div><p class="note">${d[c.id] ? `קופסה ${d[c.id].box}` : 'קלף חדש'}</p><a href="#card-${c.id}">לשיעור על הקלף</a>` : `<p style="font-size:20px">מה הקלף הזה אומר?</p><p class="note">לנסות להיזכר: השם, המילים, מה רואים בתמונה. ואז להפוך.</p><button class="btn solid" data-flip>להפוך את הקלף</button>`}
    <p class="note" style="margin-top:14px">${due} לחזרה עכשיו</p></div></div>`
    : `<div class="panel" style="text-align:center"><h2>אין כרגע קלפים לחזרה ✶</h2><p>${nextDue ? `החזרה הבאה: ${new Date(nextDue).toLocaleDateString('he-IL')}` : ''}</p><p class="note">אפשר לבחור קבוצה אחרת למעלה, או ללמוד עוד קלפים בקורס.</p></div>`}`;
}
function grade(ok) {
  const d = srs(), id = S.cur, cur = d[id] || { box: 1 };
  const box = ok ? Math.min(6, (d[id] ? cur.box : 1) + 1) : 1;
  d[id] = { box, due: Date.now() + GAP[box] * DAY - (box <= 1 ? 0 : 3600e3) }; // a little slack so "tomorrow" means tomorrow
  if (!ok) d[id].due = Date.now() + 10 * 60e3; // wrong: again in 10 minutes
  store.set('srs', d);
  S.cur = null; S.flip = false;
}

/* ---------------- card pairs ---------------- */
const FRIEND = { fire: 'air', air: 'fire', water: 'earth', earth: 'water' }, ENEMY = { fire: 'water', water: 'fire', air: 'earth', earth: 'air' };
const CURATED = {
  'm19+m16': 'המגדל שובר, והשמש מאירה את מה שנחשף. אחרי ההתמוטטות מגיעה בהירות: מה שנפל לא היה בנוי על אמת, ועכשיו רואים.',
  'm13+m14': 'מוות ואחריו מתינות, כמו בסדר הקלפים. משהו הסתיים, ועכשיו בונים מחדש בסבלנות, ומחברים את מה שנשאר.',
  'm00+m21': 'ההתחלה והסוף של המסע. מעגל שנסגר ומיד נפתח מחדש: סיום של פרק שהוא גם קפיצה לדרך חדשה.',
  'm01+m02': 'הקוסם והכוהנת: העשייה והשקט. יש את הכלים לפעול, אבל קודם צריך להקשיב פנימה. הרצון המודע פוגש את הידיעה הלא מודעת.',
  'm03+m04': 'אמא ואבא ארכיטיפיים. שפע וגבול, הכלה וסדר. בשאלות על משפחה או זוגיות: האיזון בין רוך לסמכות.',
  'm06+m15': 'הנאהבים והשטן: אותו זוג, פעם בבחירה חופשית ופעם בשרשראות. השאלה היא אם הקשר נבחר מהלב או מתוך תלות.',
  'm17+m18': 'הכוכב והירח: תקווה ופחד. אחרי הריפוי מגיע הלילה של הלא מודע. לא לאבד את האור של הכוכב כשהולכים בשביל הירח.',
  'm18+m19': 'הלילה והבוקר. מה שהיה מבלבל ומפחיד עומד להתבהר. ללכת דרך הפחד, כי בצד השני יש שמש.',
  'm10+m21': 'הגלגל מסתובב והעולם שלם. סוף מחזור: מה שהתחיל בגלגל מגיע לשלמות.',
  'm06+s03': 'הנאהבים ושלוש החרבות: בחירה שכואבת. אהבה שצריך להחליט לגביה, גם כשזה פוגע.',
  'm16+s10': 'המגדל ועשר החרבות: הסוף הכי סופי. אין יותר לאן ליפול, ומכאן אפשר רק לקום.',
  'c02+m06': 'שני הגביעים והנאהבים: קשר שמתחיל מהלב ומגיע לבחירה. חיבור רגשי שהופך להחלטה.',
  'p10+m10': 'עשר המטבעות וגלגל המזל: שפע ומשפחה ששם שותפים לסיבוב של הגלגל. מה שנבנה לדורות, וגם מה שמשתנה בו.',
  'w01+m01': 'אס המוטות והקוסם: ניצוץ של רעיון, וכל הכלים להגשים אותו. התחלה חזקה מאוד.',
  'c05+m14': 'חמשת הגביעים ומתינות: אחרי האבל, ריפוי. לא להישאר מול הגביעים שנשפכו, אלא למזוג מחדש.',
  's09+m18': 'תשע החרבות והירח: פחדי לילה. הרבה מהפחד נמצא בראש. לבדוק מה אמת ומה דמיון.',
};
const key = (a, b) => [a, b].sort().join('+');
for (const k of Object.keys(CURATED)) { const n = key(...k.split('+')); if (n !== k) { CURATED[n] = CURATED[k]; delete CURATED[k]; } }
export function pairReading(a, b) {
  const A = byId[a], B = byId[b];
  const lines = [];
  const cur = CURATED[key(a, b)];
  const mj = [A, B].filter(c => c.arc === 'major');
  if (mj.length === 2) lines.push(['שני קלפי ארקנה גבוהה', 'הצמד הזה מדבר על שיעור גדול, על כוחות ארכיטיפיים. זה לא עניין של יום-יום.']);
  else if (mj.length === 1) { const m = mj[0], o = m === A ? B : A; lines.push(['ארקנה גבוהה ונמוכה', `${m.name} נותן/ת את השיעור הגדול, ו${o.name} מראה איפה הוא פוגש את היום-יום.`]); }
  if (A.arc === 'minor' && B.arc === 'minor') {
    if (A.el === B.el) lines.push(['אותו יסוד', `שני קלפי ${EL_HE[A.el]}: היסוד מתחזק. ${Object.values(COURSE.suits).find(s => s.elkey === A.el)?.theme || ''}`]);
    else if (FRIEND[A.el] === B.el) lines.push(['יסודות תומכים', `${EL_HE[A.el]} ו${EL_HE[B.el]} מזינים זה את זה: הקלפים מחזקים אחד את השני.`]);
    else if (ENEMY[A.el] === B.el) lines.push(['יסודות מנוגדים', `${EL_HE[A.el]} ו${EL_HE[B.el]} מחלישים זה את זה: יש מתח בין שני התחומים, וכל קלף ממתן את השני.`]);
    else lines.push(['יסודות שונים', `${EL_HE[A.el]} ו${EL_HE[B.el]}: שני תחומים שונים בחיים שנפגשים.`]);
    if (A.num === B.num && A.num <= 10) lines.push([`מספר ${A.num} פעמיים`, `מספר שחוזר הוא מסר. ${(COURSE.numerology[A.num] || '').split('\n')[0]}`]);
    if (A.num >= 11 && B.num >= 11) lines.push(['שני קלפי מלוכה', 'אולי שני אנשים, או שני חלקים באישיות. כדאי לבדוק מי הם ואיך הם מדברים זה עם זה.']);
  }
  const pol = A.pol + B.pol;
  lines.push(['הכיוון', pol >= 2 ? 'שני קלפים פתוחים ומעודדים: הצמד תומך.' : pol <= -2 ? 'שני קלפים של התמודדות: הצמד מצביע על קושי שצריך לעבור.' : (A.pol > 0) !== (B.pol > 0) && A.pol && B.pol ? `אחד מאיר ואחד מאתגר: ${A.pol > 0 ? A.name : B.name} יכול/ה לעזור מול ${A.pol > 0 ? B.name : A.name}.` : 'צמד מעורב, שתלוי במיקום בפתיחה.']);
  return { A, B, cur, lines };
}
export function pairs() {
  if (!S.a) { const sh = CARDS.map(c => c.id).sort(() => Math.random() - .5); S.a = sh[0]; S.b = sh[1]; }
  const r = pairReading(S.a, S.b);
  const sel = (id, v) => `<select id="${id}">${CARDS.map(c => `<option value="${c.id}" ${c.id === v ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>`;
  const famous = Object.keys(CURATED).map(k => { const [a, b] = k.split('+'); return `<button class="chipbtn" data-pair="${k}">${esc(byId[a].name)} + ${esc(byId[b].name)}</button>`; }).join('');
  return `<h1>צמדי קלפים</h1><p class="mute text">איך קוראים שני קלפים יחד? בפתיחה קלפים מדברים זה עם זה: יסוד מול יסוד, מספר מול מספר, ארקנה גבוהה מול יום-יום.</p>
  <div class="pairsel form"><div>${sel('pa', S.a)}</div><span>+</span><div>${sel('pb', S.b)}</div><button class="btn" id="pairrnd">צמד אקראי</button></div>
  <div class="pairview"><a href="#card-${r.A.id}" class="mini"><div class="frame"><img src="${r.A.img}" alt=""></div><span>${esc(r.A.name)}</span></a><a href="#card-${r.B.id}" class="mini"><div class="frame"><img src="${r.B.img}" alt=""></div><span>${esc(r.B.name)}</span></a>
   <div><p><b>${esc(r.A.name)}:</b> ${esc(r.A.kw)}</p><p><b>${esc(r.B.name)}:</b> ${esc(r.B.kw)}</p>${r.cur ? `<p class="ins"><b>יחד</b>${esc(r.cur)}</p>` : ''}${r.lines.map(([t, d]) => `<div class="ins"><b>${esc(t)}</b>${esc(d)}</div>`).join('')}</div></div>
  <h3>צמדים מוכרים</h3><div class="chips">${famous}</div>`;
}

/* ---------------- search ---------------- */
let IDX = null;
function index() {
  if (IDX) return IDX;
  IDX = [];
  for (const c of CARDS) {
    IDX.push({ h: `#card-${c.id}`, t: c.name, k: 'קלף', s: [c.name, c.en, c.kw, c.shadow].join(' · ') });
    c.lessons.forEach(l => IDX.push({ h: `#card-${c.id}`, t: c.name, k: 'שיעור', s: l.text }));
    IDX.push({ h: `#card-${c.id}`, t: c.name, k: 'יונג', s: c.jung });
    if (LOOK[c.id]) IDX.push({ h: `#card-${c.id}`, t: c.name, k: 'מסתכלים על הקלף', s: LOOK[c.id].map(x => x.t).join(' ') });
  }
  for (const l of LESSONS) if (!l.single) IDX.push({ h: `#lesson-${l.id}`, t: l.title, k: 'שיעור', s: [l.title, l.sub, l.text || '', l.pre || ''].join('\n') });
  Object.entries(COURSE.numerology).forEach(([n, t]) => IDX.push({ h: '#lesson-fire', t: `נומרולוגיה: מספר ${n}`, k: 'נומרולוגיה', s: t }));
  return IDX;
}
const norm = s => s.replace(/[֑-ׇ]/g, '');
export function search(q) {
  q = (q || '').trim();
  let res = [];
  if (q.length >= 2) {
    const words = norm(q).split(/\s+/).filter(Boolean);
    const seen = new Set();
    for (const e of index()) {
      const s = norm(e.s);
      if (!words.every(w => s.includes(w))) continue;
      const k = e.h + e.k; if (seen.has(k)) continue; seen.add(k);
      const i = s.indexOf(words[0]), a = Math.max(0, i - 70), snip = s.slice(a, i + 110).replace(/\s+/g, ' ');
      const score = (norm(e.t).includes(words[0]) ? 10 : 0) + words.reduce((n, w) => n + s.split(w).length - 1, 0);
      res.push({ ...e, snip: (a ? '…' : '') + snip + '…', score });
    }
    res.sort((x, y) => y.score - x.score);
  }
  const mark = t => { let h = esc(t); norm(q).split(/\s+/).filter(Boolean).forEach(w => { h = h.split(esc(w)).join(`<mark>${esc(w)}</mark>`); }); return h; };
  return `<h1>חיפוש</h1><div class="filters"><input id="sq" type="search" placeholder="מילה או נושא: פחד, אבא, בחירה, מזל עקרב…" value="${esc(q)}" aria-label="חיפוש בקורס" style="flex:1;min-width:240px"></div>
  ${q.length >= 2 ? `<p class="mute">${res.length} תוצאות</p><div class="sres">${res.slice(0, 60).map(r => `<a href="${r.h}"><b>${esc(r.t)}</b> <span class="chip">${esc(r.k)}</span><p>${mark(r.snip)}</p></a>`).join('') || '<p>לא נמצא. נסה/י מילה אחרת.</p>'}</div>` : '<p class="note">החיפוש עובר על כל השיעורים, הקלפים, יונג, "מסתכלים על הקלף" והנומרולוגיה.</p>'}`;
}
export const searchState = { q: '' };

/* ---------------- events ---------------- */
export function onClick(t, route) {
  if (t.dataset.pool) { S.pool = t.dataset.pool; S.cur = null; route(); return true; }
  if ('flip' in t.dataset) { S.flip = !S.flip; route(); return true; }
  if (t.dataset.grade) { grade(t.dataset.grade === '1'); route(); return true; }
  if (t.id === 'pairrnd') { S.a = null; route(); return true; }
  if (t.dataset.pair) { [S.a, S.b] = t.dataset.pair.split('+'); route(); return true; }
  return false;
}
export function onChange(el, route) {
  if (el.id === 'pa') { S.a = el.value; route(); return true; }
  if (el.id === 'pb') { S.b = el.value; route(); return true; }
  return false;
}
export const LEARN_SEL = '[data-pool],[data-flip],[data-grade],[data-pair],#pairrnd';
