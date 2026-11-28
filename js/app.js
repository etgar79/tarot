import { CARDS, COURSE } from './data.js';
import { SPREADS } from './spreads.js';
import { interpret, byId, coreMeaning } from './engine.js';
import * as A from './astro.js';
import { sky, particles, tilt } from './fx.js';
import { LOOK } from './look.js';
import { WORKER_URL, ETGAR_EMAIL, ETGAR_WHATSAPP } from './config.js';
import { LESSONS, Q, MAJ_INTRO } from './lessons.js';
import { coupleReport, isLoveQuestion } from './couple.js';
import * as LR from './learn.js';
import { renderShare, shareBlob } from './share.js';
import * as TTS from './tts.js';
import { initPhoto, openPhoto, photoClick, photoChange } from './photo.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const para = t => esc(t).split(/\n{2,}/).map(p => `<p>${p}</p>`).join('');
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('tarot:' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('tarot:' + k, JSON.stringify(v)); } catch { } },
};
const seen = new Set(store.get('seen', []));
const markSeen = id => { seen.add(id); store.set('seen', [...seen]); };
const doneL = new Set(store.get('doneL', []));
const lessonDone = l => doneL.has(l.id) || l.cards.every(c => seen.has(c));
const toggleDone = id => { doneL.has(id) ? doneL.delete(id) : doneL.add(id); store.set('doneL', [...doneL]); };
const doneBtn = l => `<button class="btn ${doneL.has(l.id) ? 'solid' : ''}" data-done="${l.id}">${doneL.has(l.id) ? '✓ סיימתי את השיעור' : 'סימון: סיימתי את השיעור'}</button>`;
const ids = (s, a, b) => Array.from({ length: b - a + 1 }, (_, i) => s + String(a + i).padStart(2, '0'));
const EL_GLYPH = { fire: '🜂', water: '🜄', air: '🜁', earth: '🜃', spirit: '✶' };

const lessonOf = id => LESSONS.find(l => l.cards.includes(id));
const lessonTitle = l => l.single ? `${byId[l.single].name}` : l.title;

/* ---------------- views ---------------- */
function home() {
  const fan = ['m00', 'm01', 'm02', 'm17', 'm19', 'm21', 'm10'];
  const st = [['🜂🜄🜁🜃', 'שיעורים 1–4', 'ארבע הסדרות, אס עד עשר', 'lesson-fire'], ['♔', 'שיעורים 5–8', 'משפחות המלוכה והאבירים', 'lesson-royals-fire'], ['✶', 'שיעורים 9–30', 'הארקנה הגבוהה, קלף בכל שיעור', 'lesson-major-0'], ['?', 'בכל שיעור', 'בחירת השאלה ופריסות', 'reading']];
  const done = LESSONS.filter(lessonDone).length, last = store.get('last', null);
  const lastL = last && (last.startsWith('#lesson-') ? LESSONS.find(l => '#lesson-' + l.id === last) : null), lastC = last && last.startsWith('#card-') ? byId[last.slice(6)] : null;
  const nextL = LESSONS.find(l => !lessonDone(l));
  const srs = store.get('srs', {}), dueN = Object.values(srs).filter(x => x.due <= Date.now()).length;
  return `<section class="hero fadein">
    <div>
      <img class="herologo" src="img/logo-full.webp" width="240" height="240" alt="לוגו: יד פורסת קלפי טארוט בקשת">
      <h1>הטארוט כשפת החלום של הנפש</h1>
      <p class="lead">"תפקיד הקורא הוא להיות מתורגמן: לתרגם לאדם השואל את הלא מודע שלו לשפה מודעת." הכול מתחיל בשאלה הנכונה. קורס של 30 שיעורים שנבנה מתוך השיעורים המקוריים.</p>
      <div class="row">${last ? `<a class="btn solid" href="${last}">להמשיך מאיפה שעצרתי: ${esc(lastL ? lessonTitle(lastL) : lastC ? lastC.name : '')}</a>` : `<a class="btn solid" href="#lesson-fire">להתחיל: שיעור 1</a>`}<a class="btn" href="#reading">לפרוס קלפים</a>${installEvt ? '<button class="btn ghost" id="installbtn">📲 התקנה כאפליקציה</button>' : ''}</div>
      <div class="prog" style="margin:16px 0 6px;max-width:420px" title="${done}/${LESSONS.length}"><i style="width:${Math.round(done / LESSONS.length * 100)}%"></i></div>
      <p class="note">${done} מתוך ${LESSONS.length} שיעורים הושלמו · ${seen.size} מתוך 78 קלפים נלמדו${nextL && last ? ` · השיעור הבא: <a href="#lesson-${nextL.id}">${esc(lessonTitle(nextL))}</a>` : ''}${dueN ? ` · <a href="#study">${dueN} קלפים מחכים לחזרה</a>` : ''}</p>
    </div>
    <div class="fan" aria-hidden="true">${fan.map((id, i) => { const a = (i - 3) * 11; return `<div class="c" style="--a:${a}deg;--a2:${a * 1.35}deg;z-index:${10 - Math.abs(i - 3)}"><img src="cards/${id}.webp" alt=""></div>`; }).join('')}</div>
  </section>
  <h2 style="margin-top:20px">מבנה הקורס</h2>
  <div class="journey" style="grid-template-columns:repeat(4,minmax(0,1fr))">${st.map(([g, a, b, h]) => `<a class="station" href="#${h}"><div class="glyph">${g}</div><b>${a}</b><small>${b}</small></a>`).join('')}</div>`;
}

function course() {
  const pct = Math.round(LESSONS.filter(lessonDone).length / LESSONS.length * 100);
  const item = (l, i) => {
    const done = lessonDone(l);
    const title = l.single ? `${byId[l.single].name}` : l.title;
    const sub = l.single ? (l.spread ? 'ארקנה גבוהה · תרגול פריסה' : 'ארקנה גבוהה') : l.sub;
    return `<a class="lesson fadein" style="animation-delay:${i * 25}ms" href="#lesson-${l.id}"><span class="no">${i + 1}</span><b>${esc(title)}</b><span class="mute" style="font-size:15px">${esc(sub)}</span>${done ? '<span class="done">✓ הושלם</span>' : ''}<span class="strip">${l.cards.slice(0, 10).map(c => `<img src="cards/${c}.webp" alt="" loading="lazy">`).join('')}</span></a>`;
  };
  const grp = (t, d, a, b) => `<h2 style="margin-top:26px">${t}</h2><p class="mute text">${d}</p><div class="lessons">${LESSONS.slice(a, b).map((l, k) => item(l, a + k)).join('')}</div>`;
  return `<h1>הקורס</h1><p class="mute text">30 שיעורים. בכל שיעור יש דגש על בחירת השאלה, ובין השיעורים נלמדות הפריסות.</p>
  <p class="note" style="margin-bottom:0">${pct}% מהקורס הושלם</p><div class="prog" title="${pct}%"><i style="width:${pct}%"></i></div>
  ${grp('ארבע הסדרות', 'אש, מים, אוויר ואדמה: אס עד עשר. סיטואציות מחיי היום-יום וההתמודדות איתן.', 0, 4)}
  ${grp('משפחות המלוכה', 'מלך, מלכה, נסיך ואביר בכל סדרה: מבנה האישיות דרך המזלות, והאנרגיה הנקייה של כל יסוד.', 4, 8)}
  ${grp('הארקנה הגבוהה', MAJ_INTRO, 8, 30)}`;
}

function qPanel(key) {
  const q = Q[key]; if (!q) return '';
  return `<section class="panel qfocus fadein" style="margin:26px 0"><h2>✎ ${esc(q.t)}</h2><ul class="qlist">${q.p.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="ins"><b>תרגול</b>${esc(q.try)}</p></section>`;
}
function spreadPanel(id, title = 'פריסה בשיעור') {
  const s = SPREADS.find(x => x.id === id); if (!s) return '';
  return `<section class="panel fadein" style="margin:22px 0"><p class="mute">${esc(title)}</p><h2>${esc(s.name)}</h2><p class="mute" style="font-size:15px">${esc(s.source)}</p><p>${esc(s.about)}</p><ol>${s.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>${s.positions.length && s.positions.length < 10 ? `<p><b>המיקומים:</b></p><ol>${s.positions.map(p => `<li><b>${esc(p.name)}</b>: ${esc(p.desc || '')}</li>`).join('')}</ol>` : ''}<a class="btn solid" href="#reading-${s.id}">לפרוס עכשיו</a></section>`;
}

function lesson(id) {
  const i = LESSONS.findIndex(l => l.id === id), l = LESSONS[i];
  if (!l) return notFound();
  if (l.single) return cardPage(l.single, state.tab || 'lesson', { l, i });
  const prev = LESSONS[i - 1], next = LESSONS[i + 1];
  let body = '';
  if (l.pre) body += `<details class="panel" style="margin:0 0 18px"><summary><b>${esc(l.preTitle)}</b> · לקריאה לפני שמתחילים</summary><div class="text" style="margin-top:10px">${para(l.pre)}</div></details>`;
  if (l.q === 'basics') body += qPanel(l.q);
  if (l.text) body += `${TTS.ttsAvailable() ? `<div class="row" style="margin:0 0 10px"><button class="btn ghost" id="readbtn" data-read="#ltext">🔊 הקראה</button></div>` : ''}<div class="text" id="ltext">${para(l.text)}</div>`;
  if (l.text2) body += `<details class="panel" style="margin:14px 0"><summary>גרסה נוספת של השיעור (שיעורי חנה)</summary><div class="text" style="margin-top:10px">${para(l.text2)}</div></details>`;
  if (l.knights) body += `<details class="panel" style="margin:14px 0"><summary>האבירים: האנרגיה הנקייה של כל יסוד</summary><div class="text" style="margin-top:10px">${para(COURSE.knightsIntro)}</div></details>`;
  const cards = l.cards.map(c => byId[c]);
  body += `<h2 style="margin-top:28px">הקלפים בשיעור</h2><div class="cardrow">${cards.map(c => `<a class="mini ${seen.has(c.id) ? 'seen' : ''}" href="#card-${c.id}"><div class="frame"><img src="${c.img}" alt="${esc(c.name)}" loading="lazy"></div><span>${LOOK[c.id] ? '<i class="eye" title="יש הסתכלות מודרכת">👁</i> ' : ''}${esc(c.name)}</span></a>`).join('')}</div>`;
  if (l.numerology) body += `<details class="panel" style="margin:14px 0"><summary><b>נומרולוגיה: המספרים 1–10</b> (מהשיעור הראשון, עוזר לקרוא את מספרי הקלפים)</summary>${Object.entries(COURSE.numerology).map(([n, t]) => `<div style="margin:12px 0;display:grid;grid-template-columns:54px minmax(0,1fr);gap:14px;align-items:start"><div style="font:400 46px/1 Bellefair,serif;color:var(--gold);text-align:center">${n}</div><div class="text">${para(t)}</div></div>`).join('')}${COURSE.numNotes.map(t => `<p class="ins">${esc(t)}</p>`).join('')}</details>`;
  if (l.q !== 'basics') body += qPanel(l.q);
  if (l.spread) body += spreadPanel(l.spread);
  return `<div class="lesson-head"><div><p class="mute">שיעור ${i + 1} מתוך ${LESSONS.length}${l.src ? '' : ' · <span class="chip sup">תוכן משלים</span>'}</p><h1>${esc(l.title)}</h1><p class="mute">${esc(l.sub)}</p></div><a class="btn" href="#quiz-${l.id}">תרגול: זיהוי קלפים</a></div>
  ${body}
  <div class="row" style="margin-top:22px">${doneBtn(l)}</div>
  <div class="pager">${prev ? `<a class="btn" href="#lesson-${prev.id}">→ ${esc(lessonTitle(prev))}</a>` : '<span></span>'}${next ? `<a class="btn solid" href="#lesson-${next.id}">${esc(lessonTitle(next))} ←</a>` : ''}</div>`;
}

function numText(c) {
  let n = c.arc === 'major' ? c.num : c.num;
  if (c.arc === 'minor' && n > 10) return '';
  if (c.arc === 'major') { while (n > 10) n = String(n).split('').reduce((a, b) => a + +b, 0); if (n === 0) return 'השוטה הוא אפס: הפוטנציאל לפני כל מספר. הוא נמצא מחוץ לסדר וגם בתוך כל שלב בו.'; }
  return `<b>מספר ${n}${c.arc === 'major' && c.num !== n ? ` (${c.num} → ${n})` : ''}</b>\n\n` + (COURSE.numerology[n] || '');
}

function cardPage(id, tab = 'lesson', ctx = null) {
  const c = byId[id]; if (!c) return notFound();
  markSeen(id);
  const L = lessonOf(id), list = L ? L.cards : CARDS.map(x => x.id), k = list.indexOf(id);
  const prev = list[k - 1], next = list[k + 1];
  const li = L ? LESSONS.indexOf(L) : -1, pl = LESSONS[li - 1], nl = LESSONS[li + 1];
  const suit = c.suit ? COURSE.suits[c.suit] : null;
  const tabs = [['lesson', 'מהשיעור'], ['jung', 'יונג וארכיטיפים'], ['astro', 'אסטרולוגיה'], ['num', 'נומרולוגיה']].filter(t => t[0] !== 'num' || numText(c));
  let content = '';
  if (tab === 'lesson') {
    content = c.lessons.length ? `<div class="text">${para(c.lessons[0].text)}</div>` + c.lessons.slice(1).map(l => `<details class="panel" style="margin-top:18px"><summary>גרסה נוספת · ${esc(l.src)}</summary><div class="text" style="margin-top:10px">${para(l.text)}</div></details>`).join('')
      : `<p><span class="chip sup">תוכן משלים · השיעור על הקלף הזה לא נמצא במיילים</span></p><div class="text">${para(c.extra)}</div>`;
  } else if (tab === 'jung') {
    content = `<div class="text">${para(c.jung)}</div>` + (suit ? `<p class="ins"><b>פונקציית ${esc(suit.jung)} (יונג) · יסוד ה${esc(suit.el)}</b>בשיעור הראשון: "גם אצל יונג יש חלוקת האדם ל-4 טיפוסים שונים: אינטואיטיבי, רגשי, שכלי, פיסי". כל סדרה בטארוט מקבילה לאחד מהם.</p>` : `<p class="ins"><b>מסע האינדיבידואציה</b>קלף ${c.num} מתוך 22 תחנות במסע של השוטה, מהאפס אל העולם.</p>`) + `<p class="note">לשאלת התבוננות (דמיון פעיל, בשיטת יונג): הסתכל/י על הקלף דקה בשקט. איזו דמות בו מושכת אותך? מה היא הייתה אומרת לך אילו דיברה?</p>`;
  } else if (tab === 'astro') {
    const sg = A.SIGNS.find(s => s.royal === c.id);
    content = `<div class="stat"><div><small>שיוך אסטרולוגי</small><b style="font-size:22px">${esc(c.astro)}</b></div>${suit ? `<div><small>מזלות היסוד</small><b style="font-size:22px">${esc(suit.signs)}</b></div>` : ''}</div>` +
      (sg ? `<p class="ins"><b>קלף מזל ${sg.he} ${sg.glyph}</b>לפי השיעור, "קלף המזל מרמז על אדם באותו מזל שקרוב אלינו". בפתיחה ה-21 מוציאים את קלף המזל של השואל ומניחים אותו לפני הפריסה.</p>` : '') +
      (c.arc === 'minor' && c.num <= 10 && c.num > 1 ? `<p class="note">השיוך לדקאנים (עשרה מעלות במזל) הוא לפי מסדר השחר המוזהב, שבו היו חברים גם וייט וגם פמלה קולמן סמית', יוצרי החפיסה.</p>` : '') +
      (c.arc === 'minor' && c.num >= 11 && c.num !== 12 ? `<p class="note">המיפוי מלך = יוזם, מלכה = קבוע, נסיך = משתנה הוא המיפוי שנלמד בקורס.</p>` : '');
  } else content = `<div class="text">${para(numText(c))}</div>`;
  return `<div class="cardpage">
    <div class="stage"><div class="fxwrap"><canvas id="fx"></canvas></div><div class="tcard ${c.arc === 'major' ? 'major' : ''}" id="tc"><img src="${c.img}" alt="${esc(c.name)}"><div class="shine"></div>${LOOK[id] ? '<div class="spot" id="spot"></div>' : ''}</div>${LOOK[id] ? `<div class="lookbar" id="lookbar" aria-live="polite"><button class="btn solid lookgo" id="lookgo" data-look="${id}">👁 מסתכלים על הקלף</button><p class="note">${LOOK[id].length - 1} פרטים בתמונה, אחד אחרי השני</p></div>` : ''}</div>
    <div class="fadein">
      <p class="mute">${L ? (L.single ? `<a href="#course">שיעור ${li + 1} מתוך ${LESSONS.length}</a> · ארקנה גבוהה` : `<a href="#lesson-${L.id}">${esc(L.title)}</a>`) : ''}</p>
      <h1>${esc(c.name)}</h1><p class="mute" style="margin-top:-8px">${esc(c.en)}</p>
      <div class="meta"><span class="chip ${c.el}">${EL_GLYPH[c.el]} ${c.arc === 'major' ? 'ארקנה גבוהה' : 'יסוד ה' + esc(suit.el)}</span><span class="chip">${esc(c.astro)}</span>${c.lessons.length ? `<span class="chip src">מהשיעורים</span>` : `<span class="chip sup">תוכן משלים</span>`}</div>
      ${TTS.ttsAvailable() ? `<div class="row" style="margin:6px 0 12px"><button class="btn ghost" id="readbtn" data-read="#tabc">🔊 הקראה</button></div>` : ''}
      <div class="kw"><div><b>האור · מילות מפתח</b>${esc(c.kw)}</div><div><b>הצל · ממה להיזהר</b>${esc(c.shadow)}</div></div>
      <div class="ttabs" role="tablist">${tabs.map(([k, t]) => `<button role="tab" data-tab="${k}" class="${k === tab ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div id="tabc">${content}</div>
      ${L?.single ? `<section class="panel qfocus" style="margin:26px 0"><h2>✎ שאלה לתרגול</h2><p style="font-size:20px">"${esc(L.mq)}"</p><p class="note">כמו בכל שיעור, קודם השאלה. כתוב/כתבי אותה במילים שלך, בדוק/י שהיא עלייך ושיש בה נושא אחד, ורק אז פרוס/י. הקלף של השיעור יכול לשמש גם כנקודת מוצא להתבוננות.</p><div class="row"><a class="btn" href="#reading" data-askq="${esc(L.mq)}">לפרוס על השאלה הזו</a></div></section>${L.spread ? spreadPanel(L.spread, 'תרגול פריסה') : ''}` : ''}
      ${L?.single ? `<div class="row" style="margin-top:22px">${doneBtn(L)}</div>` : ''}
      ${L?.single ? `<div class="pager">${pl ? `<a class="btn" href="#lesson-${pl.id}">→ ${esc(lessonTitle(pl))}</a>` : '<span></span>'}${nl ? `<a class="btn solid" href="#lesson-${nl.id}">${esc(lessonTitle(nl))} ←</a>` : ''}</div>` :
      `<div class="pager">${prev ? `<a class="btn" href="#card-${prev}">→ ${esc(byId[prev].name)}</a>` : '<span></span>'}${next ? `<a class="btn solid" href="#card-${next}">${esc(byId[next].name)} ←</a>` : (L ? `<a class="btn solid" href="#lesson-${L.id}">חזרה לשיעור</a>${nl ? ` <a class="btn" href="#lesson-${nl.id}">לשיעור הבא: ${esc(lessonTitle(nl))} ←</a>` : ''}` : '')}</div>`}
    </div></div>`;
}

function gallery() {
  const f = state.filter || 'all', q = (state.q || '').trim();
  const groups = [['all', 'הכול'], ['major', 'ארקנה גבוהה'], ['w', 'מוטות'], ['c', 'גביעים'], ['s', 'חרבות'], ['p', 'מטבעות'], ['royal', 'מלוכה ואבירים']];
  const list = CARDS.filter(c => (f === 'all' || (f === 'major' ? c.arc === 'major' : f === 'royal' ? c.num > 10 && c.arc === 'minor' : c.suit === f)) && (!q || (c.name + c.kw + c.en).includes(q)));
  return `<h1>78 הקלפים</h1><div class="filters">${groups.map(([k, t]) => `<button data-filter="${k}" class="${k === f ? 'on' : ''}">${t}</button>`).join('')}<input id="q" type="search" placeholder="חיפוש: שם או מילת מפתח" value="${esc(q)}" aria-label="חיפוש קלף"></div>
  <div class="cardrow">${list.map(c => `<a class="mini ${seen.has(c.id) ? 'seen' : ''}" href="#card-${c.id}"><div class="frame"><img src="${c.img}" alt="${esc(c.name)}" loading="lazy"></div><span>${esc(c.name)}</span></a>`).join('') || '<p class="mute">לא נמצאו קלפים</p>'}</div>`;
}

/* ---------------- reading ---------------- */
const state = { spread: 'shem', placed: {}, q: '', filter: 'all', words: [] };
const HEB_MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
function bdayPositions() {
  const m0 = new Date().getMonth();
  const pos = Array.from({ length: 12 }, (_, i) => { const a = (90 + i * 30) * Math.PI / 180; return { n: i + 1, name: HEB_MONTHS[(m0 + i) % 12], kind: 'month', desc: i ? `החודש ה-${i + 1}: ההתמודדות של החודש` : 'החודש הנוכחי: איפה השואל נמצא עכשיו', x: 50 + 39 * Math.cos(a), y: 50 - 39 * Math.sin(a) }; });
  pos.push({ n: 13, name: 'נושא השנה', kind: 'topic', desc: 'הקלף העומד באמצע: הנושא המרכזי של השנה', x: 43, y: 50 });
  pos.push({ n: 14, name: 'ממה להיזהר', kind: 'warn', desc: 'הקלף השוכב באמצע: ממה להיזהר השנה', x: 60, y: 50, cross: true });
  return pos;
}
function currentSpread() {
  const s = SPREADS.find(x => x.id === state.spread) || SPREADS[0];
  if (s.id === 'bday') return { ...s, positions: bdayPositions() };
  if (s.id !== 'words') return s;
  const w = state.words.length ? state.words : ['האם', 'מילה', 'נושא'];
  const pos = [...w.slice(0, 6).map((t, i) => ({ n: i + 1, name: t, kind: i === 0 ? 'word' : 'word', desc: i === 0 ? 'מילת השאלה: מאיזה מקום נשאלת השאלה' : `המילה "${t}" בשאלה` })), { n: w.slice(0, 6).length + 1, name: 'תשובה סופית', kind: 'final', desc: 'התשובה הסופית' }];
  const cols = pos.length;
  pos.forEach((p, i) => { p.x = 92 - i * (84 / Math.max(1, cols - 1)); p.y = 48; });
  return { ...s, positions: pos, cards: pos.length };
}
/* ---------------- people (saved askers) ---------------- */
const loveOn = () => state.love || isLoveQuestion(state.question);
const BLANK = { name: '', date: '', time: '', city: 'תל אביב' };
function people() {
  let p = store.get('people', null);
  if (!p) { const old = store.get('profile', null); p = old && old.date ? [{ id: 'p1', ...old }] : []; store.set('people', p); if (p.length) store.set('me', 'p1'); }
  return p;
}
const meId = () => { const p = people(), m = store.get('me', null); return p.some(x => x.id === m) ? m : (p[0]?.id || null); };
const personById = id => people().find(x => x.id === id);
const profileInput = () => personById(meId()) || { ...BLANK };
const profOf = x => { try { return x && x.date ? A.profile(x) : null; } catch { return null; } };
const getProfile = () => profOf(profileInput());
function savePerson(o) {
  const p = people(); const i = p.findIndex(x => x.id === o.id);
  if (i >= 0) p[i] = o; else { o.id = 'p' + Date.now().toString(36); p.push(o); }
  store.set('people', p); return o.id;
}
function updateMe(field, val) {
  const cur = personById(meId());
  if (cur) { cur[field] = val; savePerson(cur); }
  else { const id = savePerson({ ...BLANK, [field]: val }); store.set('me', id); }
}
function removePerson(id) { store.set('people', people().filter(x => x.id !== id)); if (store.get('me') === id) store.set('me', people()[0]?.id || null); if (state.partner === id) state.partner = null; }
const personLabel = x => x.name || (x.date ? x.date.split('-').reverse().join('.') : 'ללא שם');
function whoSelect(id, sel, opts = {}) {
  const list = people().filter(x => !opts.exclude || x.id !== opts.exclude);
  return `<select id="${id}">${opts.empty ? `<option value="">${opts.empty}</option>` : ''}${list.map(x => `<option value="${x.id}" ${x.id === sel ? 'selected' : ''}>${esc(personLabel(x))}</option>`).join('')}<option value="__new">+ אדם חדש…</option></select>`;
}
function personModal(target) {
  state.newFor = target;
  openModal(`<h3>אדם חדש</h3><p class="note">הנתונים נשמרים רק בדפדפן שלך.</p>
   <label class="fld">שם בעברית<input id="nn"></label>
   <div class="grid2" style="gap:10px"><label class="fld">תאריך לידה<input id="nd" type="date"></label><label class="fld">שעת לידה (לא חובה)<input id="nt" type="time"></label></div>
   <label class="fld">מקום לידה<select id="nc">${A.CITIES.map(c => `<option>${c[0]}</option>`).join('')}</select></label>
   <div class="row" style="margin-top:12px"><button class="btn solid" id="savep">שמירה</button><button class="btn ghost" data-close>ביטול</button></div>`);
}
function coupleHTML(P1, P2) {
  const r = coupleReport(P1, P2, COURSE.numerology);
  const li = arr => arr.map(i => `<div class="ins"><b>${esc(i.t)}</b><small class="mute">${esc(i.rel || '')}</small><br>${esc(i.d)}</div>`).join('');
  const card = (id, cap) => `<a class="mini" href="#card-${id}" style="max-width:96px"><div class="frame"><img src="${byId[id].img}" alt=""></div><span>${esc(cap)}</span></a>`;
  return `<p class="ins"><b>תמונה כללית</b>${esc(r.summary)}</p>
   ${r.good.length ? `<h3>✓ מה זורם</h3>${li(r.good)}` : ''}
   ${r.hard.length ? `<h3>⚠ האתגרים</h3>${li(r.hard)}` : ''}
   ${r.mix.length ? `<h3>⇄ משיכה ומתח</h3>${li(r.mix)}` : ''}
   <h3>נומרולוגיה של הזוג</h3>${r.num.map(i => `<div class="ins"><b>${esc(i.t)}</b>${esc(i.d)}</div>`).join('')}
   <h3>הקלפים של הקשר</h3><div class="row" style="align-items:flex-start;gap:14px">${card(r.cards.a, r.A)}${card(r.cards.b, r.B)}${card(r.cards.together, 'הקשר')}</div>
   <p class="note">${r.noTime ? 'בלי שעת לידה אין אופק, ומזל הירח עלול לסטות ביום שבו הירח עובר מזל. ' : ''}אסטרולוגיה ונומרולוגיה מראות נטיות ואתגרים, לא גזר דין. כל זוג כותב את הסיפור שלו.</p>`;
}

function reading() {
  const s = currentSpread(), P = getProfile();
  const many = s.positions.length > 10, w = s.w || 11;
  const sigId = s.significator && P?.sunSign ? P.sunSign.royal : null;
  const slots = s.positions.map(p => {
    const id = state.placed[p.n]; const c = id && byId[id];
    return `<button class="slot ${c ? 'filled' : ''} ${p.cross ? 'cross' : ''} ${c && state.rev?.[p.n] ? 'rev' : ''}" style="left:${p.x}%;top:${p.y}%;--w:${w}%" data-pos="${p.n}" title="${esc(p.name)}${p.desc ? ': ' + esc(p.desc) : ''}"><span class="fc"><span class="back"></span><span class="face">${c ? `<img src="${c.img}" alt="${esc(c.name)}">` : ''}</span></span><span class="num">${c ? '' : p.n}</span><span class="lbl">${esc(p.name)}</span></button>`;
  }).join('') + (sigId ? `<div class="slot filled sig" style="left:91%;top:70%;--w:${w}%" title="קלף המזל של השואל"><span class="fc"><span class="back"></span><span class="face"><img src="${byId[sigId].img}" alt=""></span></span><span class="lbl">קלף המזל</span></div>` : '');
  const filled = s.positions.filter(p => state.placed[p.n]).length;
  return `<h1>פריסה ופיענוח</h1>
  <section class="panel qfocus form" style="margin-bottom:18px"><h2 style="margin:0 0 4px">שלב 1 · השאלה</h2><p class="mute" style="margin:0">רוב העבודה בטארוט היא בחירת השאלה. כתוב/כתבי אותה כאן, והבודק יציע איך לחדד אותה ואיזו פריסה מתאימה.</p>
   <textarea id="qq" placeholder="למשל: מה אני צריך/ה לדעת על המעבר לעבודה החדשה?">${esc(state.question || '')}</textarea><div id="qcheck">${qcheckHTML(state.question)}</div></section>
  <h2>שלב 2 · הפריסה</h2>
  <div class="spreads">${SPREADS.map(x => `<button data-spread="${x.id}" class="${x.id === s.id ? 'on' : ''}">${esc(x.name)}</button>`).join('')}</div>
  <div class="rd">
    <div>
      ${s.id === 'words' ? `<div class="panel form" style="margin-bottom:14px"><label for="wq">השאלה (על כל מילה מרכזית יונח קלף, ובסוף תשובה סופית)</label><div class="row"><input id="wq" value="${esc(state.wq || state.question || '')}" placeholder="למשל: האם אצליח בעבודה החדשה" style="flex:1"><button class="btn" id="mkwords">צור מיקומים</button></div></div>` : ''}
      <div class="boardwrap"><div class="board ${many ? 'many' : ''}" id="board" style="aspect-ratio:${s.aspect || '16/10'}">${slots}</div></div>${many ? '<p class="note phone-only">אפשר לגלול את הלוח הצידה</p>' : ''}
      <div class="row" style="margin-top:14px">
        <button class="btn solid" id="draw">ערבב ושלוף</button>
        <button class="btn" id="photobtn">📷 צילום פריסה</button>
        <button class="btn" id="clear">נקה</button>
        <span class="note">${filled}/${s.positions.length} קלפים · לחיצה על מקום בוחרת קלף ידנית</span>
      </div>
      <p class="note" style="margin-top:10px">${esc(s.about)}</p>
    </div>
    <aside class="panel form">
      <h3>השואל/ת</h3>
      ${people().length ? `<label for="who">מי שואל/ת</label>${whoSelect('who', meId())}` : ''}
      <label for="pn">שם (לחישוב גימטריה)</label><input id="pn" value="${esc(profileInput().name)}">
      <div class="grid2" style="gap:10px"><div><label for="pd">תאריך לידה</label><input id="pd" type="date" value="${esc(profileInput().date)}"></div><div><label for="pt">שעה (לא חובה)</label><input id="pt" type="time" value="${esc(profileInput().time)}"></div></div>
      <label for="pc">מקום לידה</label><select id="pc">${A.CITIES.map(c => `<option ${c[0] === profileInput().city ? 'selected' : ''}>${c[0]}</option>`).join('')}</select>
      ${P ? `<p class="note" style="margin-top:10px">שמש ב${P.sunSign.he} ${P.sunSign.glyph} · ירח ב${P.moonSign.he}${P.ascSign ? ` · אופק ${P.ascSign.he}` : ''} · מספר גורל ${P.lifePath} · קלף המזל: ${byId[P.sunSign.royal].name}</p>` : ''}
      ${loveOn() ? `<div class="lovebox"><h3 style="margin:14px 0 4px">♡ שאלה על זוגיות</h3><label for="partner">בן/בת הזוג</label>${whoSelect('partner', state.partner, { exclude: meId(), empty: 'לבחור…' })}${state.partner && profOf(personById(state.partner)) ? `<p class="note">בפיענוח יופיעו גם החוזקות והאתגרים של הזוג לפי האסטרולוגיה והנומרולוגיה.</p>` : '<p class="note">אם תבחר/י את בן/בת הזוג, הפיענוח יכלול גם את החוזקות והאתגרים של הזוג.</p>'}</div>` : `<label class="chk"><input type="checkbox" id="lovechk"> השאלה על זוגיות</label>`}
      <div class="row" style="margin-top:12px"><button class="btn solid" id="go" ${filled ? '' : 'disabled'}>פענח לפי הלימוד</button><button class="btn" id="ai" ${filled ? '' : 'disabled'}>פיענוח עמוק (AI)</button><button class="btn" id="askme" ${filled ? '' : 'disabled'}>✉ לבקש את דעתו של אתגר</button></div>
    </aside>
  </div>
  <div id="out" class="out"></div>`;
}

function renderInterpretation() {
  const s = currentSpread(), P = getProfile();
  const placed = s.positions.map(p => ({ pos: p, id: state.placed[p.n], rev: !!state.rev?.[p.n] }));
  const r = interpret(s, placed, { profile: P, question: state.question });
  $('#out').innerHTML = `<div class="panel fadein" style="margin-top:22px"><h2>הפיענוח</h2><p class="ins"><b>תמונה כללית</b>${esc(r.summary)}</p>
   <h3>מה הלימוד אומר על הפתיחה</h3>${r.insights.map(i => `<div class="ins"><b>${esc(i.t)}</b>${esc(i.d)}</div>`).join('')}
   <h3>קלף אחר קלף</h3>${r.per.map(p => `<div class="pcard"><a href="#card-${p.card.id}"><img src="${p.card.img}" alt=""></a><div><b>${p.pos.n}. ${esc(p.pos.name)}</b> · <a href="#card-${p.card.id}">${esc(p.card.name)}</a><br><span class="mute">${esc(p.pos.desc || '')}</span><p style="margin:6px 0 0">${esc(p.main)}</p>${p.core ? `<p class="note">מהשיעור: "${esc(p.core)}"</p>` : (p.card.lessons.length ? '' : `<p class="note">תוכן משלים: ${esc((p.card.extra || '').split(/(?<=\.)\s/).slice(-2).join(' '))}</p>`)}${p.note ? `<p class="note">${esc(p.note)}</p>` : ''}</div></div>`).join('')}
   ${(() => { const P2 = loveOn() && state.partner ? profOf(personById(state.partner)) : null; if (!P || !P2) return ''; const hit = r.per.find(p => p.card.id === P2.sunSign.royal); return `<h3>♡ הזוג לפי האסטרולוגיה והנומרולוגיה</h3>${hit ? `<p class="ins"><b>קלף המזל של ${esc(P2.name || 'בן/בת הזוג')} הופיע</b>${esc(hit.card.name)} בעמדה "${esc(hit.pos.name)}": הקלף מדבר כאן על בן/בת הזוג עצמו/ה.</p>` : ''}${coupleHTML(P, P2)}`; })()}
   <div class="row" style="margin-top:16px"><button class="btn solid" id="savej">${state.savedJ ? '✓ נשמר ביומן' : '📓 שמירה ליומן'}</button><button class="btn" id="sharei">📷 תמונה לשיתוף</button><span class="note" id="sharemsg"></span></div>
   <p class="note" style="margin-top:14px">כמו שנאמר בשיעור הראשון: הקלפים מספרים את העתיד עד הרמה שתת-המודע שלנו מחובר אליה. הם כלי להתבוננות, לא גזר דין.</p></div><div class="panel askpanel fadein" style="margin-top:16px"><h3>רוצה עין אנושית על הפריסה?</h3><p>אפשר לשלוח את השאלה והקלפים לאתגר ולקבל את הדעה שלו על הפתיחה.</p><button class="btn solid" id="askme2">✉ לבקש את דעתו של אתגר</button></div><div id="aiout"></div>`;
  $('#out').scrollIntoView({ behavior: 'smooth', block: 'start' });
}


function spreadText(note, name) {
  const s = currentSpread(), P = getProfile();
  const lines = [`שלום אתגר, אשמח לדעתך על הפריסה.`, '', `השאלה: ${state.question || '(לא נכתבה שאלה)'}`, `הפריסה: ${s.name}`, ''];
  s.positions.forEach(p => { const id = state.placed[p.n]; if (id) lines.push(`${p.n}. ${p.name}: ${byId[id].name}`); });
  if (P) lines.push('', `מזל שמש ${P.sunSign.he}, ירח ${P.moonSign.he}${P.ascSign ? `, אופק ${P.ascSign.he}` : ''} · מספר גורל ${P.lifePath}`);
  const P2 = loveOn() && state.partner ? profOf(personById(state.partner)) : null;
  if (P2) lines.push(`בן/בת הזוג${P2.name ? ' (' + P2.name + ')' : ''}: שמש ${P2.sunSign.he}, ירח ${P2.moonSign.he}${P2.ascSign ? `, אופק ${P2.ascSign.he}` : ''} · מספר גורל ${P2.lifePath}`);
  if (note) lines.push('', note);
  if (name) lines.push('', name);
  return lines.join('\n');
}
function askEtgar() {
  const filled = currentSpread().positions.some(p => state.placed[p.n]);
  if (!filled) return;
  state.question = $('#qq')?.value || state.question;
  openModal(`<h3>לבקש את דעתו של אתגר</h3><p class="note">השאלה והקלפים כבר בפנים. אפשר להוסיף כמה מילים על הרקע, ושם כדי שיֵדע למי לענות.</p>
    <label class="fld">שם<input id="askn" autocomplete="name"></label>
    <label class="fld">מה עוד חשוב לדעת (לא חובה)<textarea id="askt" rows="3"></textarea></label>
    <details class="panel" style="margin:10px 0"><summary>מה יישלח</summary><pre class="askpre" id="askpre">${esc(spreadText())}</pre></details>
    <div class="row">${ETGAR_WHATSAPP ? `<button class="btn solid" data-send="wa">שליחה בוואטסאפ</button>` : ''}<button class="btn ${ETGAR_WHATSAPP ? '' : 'solid'}" data-send="mail">שליחה במייל</button><button class="btn" data-send="copy">העתקה</button><button class="btn ghost" data-close>ביטול</button></div><p class="note" id="askmsg"></p>`);
}
function sendEtgar(how) {
  const txt = spreadText($('#askt')?.value.trim(), $('#askn')?.value.trim());
  if (how === 'wa') open(`https://wa.me/${ETGAR_WHATSAPP}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
  else if (how === 'mail') location.href = `mailto:${ETGAR_EMAIL}?subject=${encodeURIComponent('בקשה לדעה על פריסת טארוט')}&body=${encodeURIComponent(txt)}`;
  else navigator.clipboard?.writeText(txt).then(() => { $('#askmsg').textContent = 'הועתק. אפשר להדביק בכל מקום ולשלוח לאתגר.'; });
}

async function aiReading() {
  const s = currentSpread(), P = getProfile();
  const box = $('#aiout') || (renderInterpretation(), $('#aiout'));
  if (!WORKER_URL) { box.innerHTML = `<div class="panel" style="margin-top:16px"><h3>פיענוח AI עוד לא מחובר</h3><p class="note">כדי להפעיל פיענוח עמוק וזיהוי קלפים מצילום, צריך להקים את ה-Worker הקטן (התיקייה worker בפרויקט) ולהכניס את הכתובת שלו בקובץ js/config.js. עד אז, הפיענוח לפי הלימוד עובד במלואו.</p></div>`; return; }
  box.innerHTML = `<div class="panel" style="margin-top:16px"><h3>פיענוח עמוק</h3><p class="note">הקלפים מדברים… ✶</p></div>`;
  const cards = s.positions.filter(p => state.placed[p.n]).map(p => { const c = byId[state.placed[p.n]]; return { position: p.name, positionMeaning: p.desc || '', card: c.name + (state.rev?.[p.n] ? ' (יצא הפוך)' : ''), en: c.en, keywords: c.kw, shadow: c.shadow, lesson: (c.lessons[0]?.text || c.extra).slice(0, 1600), jung: c.jung, astro: c.astro }; });
  const rules = interpret(s, s.positions.map(p => ({ pos: p, id: state.placed[p.n] })), { profile: P });
  try {
    const res = await fetch(WORKER_URL.replace(/\/$/, '') + '/read', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ spread: { name: s.name, about: s.about }, cards, question: state.question || '', profile: P ? { sun: P.sunSign.he, moon: P.moonSign.he, asc: P.ascSign?.he, lifePath: P.lifePath, nameNumber: P.nameNumber, personalYear: P.personalYear } : null, insights: rules.insights, couple: (() => { const P2 = loveOn() && state.partner ? profOf(personById(state.partner)) : null; if (!P || !P2) return null; const c = coupleReport(P, P2, COURSE.numerology); return { partner: { sun: P2.sunSign.he, moon: P2.moonSign.he, venus: P2.venusSign.he, mars: P2.marsSign.he, lifePath: P2.lifePath }, strengths: c.good.map(i => i.t + ': ' + i.d), challenges: c.hard.map(i => i.t + ': ' + i.d), numerology: c.num.map(i => i.t + ': ' + i.d) }; })() }) });
    const j = await res.json(); if (!res.ok) throw new Error(j.error || res.status);
    box.innerHTML = `<div class="panel fadein" style="margin-top:16px"><h3>פיענוח עמוק</h3><div class="ai text">${para(j.text)}</div><p class="note">נכתב על ידי AI על בסיס חומרי השיעורים. כדאי לקרוא אותו כהצעה להתבוננות.</p></div>`;
  } catch (e) { box.innerHTML = `<div class="panel" style="margin-top:16px"><p>לא הצלחתי להתחבר לשירות הפיענוח (${esc(e.message)}).</p></div>`; }
}



/* ---------------- question checker ---------------- */
function checkQuestion(q) {
  q = (q || '').trim();
  const tips = []; let rec = null;
  const w = q.replace(/[?؟.!,]/g, ' ').split(/\s+/).filter(Boolean);
  if (!q) return { tips: [{ k: 'ok', t: 'בלי שאלה זו בחירה לגיטימית: הפתיחה תתאר את המצב הנוכחי. אם אתה לא מבין את מצבך, מתאימה פתיחת כוכב. לתמונה רחבה, פתיחה צוענית.' }], rec: 'star' };
  const first = w[0] || '';
  const self = /(^|\s)(אני|מקומי|מקומך|אעשה|אצליח|אוכל|עליי לעשות|אני צריך|אני צריכה)(\s|$|[?.,])/.test(' ' + q + ' ');
  const other = /(^|\s)(הוא|היא|הם|הן|שלו|שלה|אותו|אותה|חושב|חושבת|ירגיש|תרגיש)(\s|$|[?.,])/.test(' ' + q + ' ');
  if (first === 'האם' || first === 'האים') { tips.push({ k: 'info', t: 'שאלה סגורה (כן/לא). מתאימה לה פתיחת מילים, עם קלף לכל מילה וקלף "תשובה סופית". אפשר לשקול גם גרסה פתוחה: "מה אני צריך/ה לדעת על…".' }); rec = 'words'; }
  else if (first === 'מתי') { tips.push({ k: 'warn', t: 'שאלות "מתי" הן החלשות בטארוט. נסה/י: "מה עליי לעשות כדי ש…".' }); rec = 'shem'; }
  else if (first === 'למה' || first === 'מדוע') { tips.push({ k: 'info', t: 'שאלת "למה" מחפשת שורש. פתיחת כוכב, עם עמדת "לב העניין", מתאימה לה.' }); rec = 'star'; }
  else if (first === 'איך' || first === 'כיצד') { tips.push({ k: 'ok', t: 'שאלה פתוחה על דרך. פריסת פרסה (עם "דרך פעולה") או השם המפורש מתאימות לה.' }); rec = 'horseshoe'; }
  else if (first === 'מה') { tips.push({ k: 'ok', t: 'שאלה פתוחה, והקלפים יכולים לפתוח בה כיוון. מתאימה לה פתיחת השם המפורש.' }); rec = 'shem'; }
  if (other && !self) tips.push({ k: 'warn', t: 'השאלה עוסקת באדם אחר. הקלפים משקפים את השואל. נסה/י לנסח אותה עליך: "מה מקומי בקשר עם…", "מה אני צריך/ה לראות ב…".' });
  if (/\sוגם\s|\sאו\s/.test(' ' + q + ' ') || (q.match(/\?/g) || []).length > 1) tips.push({ k: 'warn', t: 'יש כאן יותר מנושא אחד. לפצל: שאלה אחת לכל פתיחה.' });
  if (w.length > 12) tips.push({ k: 'warn', t: `השאלה ארוכה (${w.length} מילים). מוריד/ה מילים שלא משנות את המשמעות. בפתיחת מילים יש מקסימום 6 מילים ועוד תשובה סופית.` });
  if (w.length && w.length < 3) tips.push({ k: 'info', t: 'השאלה קצרה מאוד, ועלולה לקבל תשובה כללית. מה בדיוק רוצים לדעת? אפשר להוסיף נושא ומסגרת זמן.' });
  if (/(יקרה|יהיה|תהיה|יגיע|תגיע)/.test(q) && !/(כדי|איך|מה עליי)/.test(q)) tips.push({ k: 'info', t: 'הקלפים מספרים את העתיד רק עד הרמה שתת-המודע מחובר אליה. שאלה על דרך ("מה יעזור ל…") נותנת יותר משאלה על גורל.' });
  if (/(בריאות|חולה|מחלה|רופא|ניתוח|הריון|כסף|הלוואה|משכנתא|תביעה)/.test(q)) tips.push({ k: 'warn', t: 'בנושאי בריאות, כסף וחוק הטארוט הוא כלי להתבוננות, לא תחליף לאיש מקצוע. מנסחים: "מה יעזור לי לטפל ב…".' });
  if (!tips.some(t => t.k === 'warn') && q.length) tips.push({ k: 'ok', t: 'נשמע כמו שאלה טובה. לפני שפורסים, קרא/י אותה בקול: האם זו באמת השאלה שמעסיקה אותך?' });
  return { tips, rec };
}
function qcheckHTML(q) {
  const r = checkQuestion(q);
  const sp = r.rec && SPREADS.find(x => x.id === r.rec);
  const rw = rewrites(q);
  return r.tips.map(t => `<div class="qtip ${t.k}">${t.k === 'warn' ? '⚠' : t.k === 'ok' ? '✓' : 'ℹ'} ${esc(t.t)}</div>`).join('') + (rw.length ? `<div class="rw"><small class="mute">ניסוח אחר:</small>${rw.map(x => `<button class="chipbtn" data-useq="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : '') + `<div class="row" style="margin-top:8px">${sp && sp.id !== state.spread ? `<button class="btn" data-spread="${sp.id}">מומלץ: ${esc(sp.name)}</button>` : ''}<button class="btn ghost" id="coachbtn">✎ עזרה בניסוח</button></div>`;
}

/* ---------------- journal ---------------- */
const journalList = () => store.get('journal', []);
function saveJournal() {
  const s = currentSpread(), P = getProfile();
  const placed = s.positions.map(p => ({ pos: p, id: state.placed[p.n] }));
  const r = interpret(s, placed, { profile: P, question: state.question });
  const e = { id: 'j' + Date.now().toString(36), ts: Date.now(), spread: s.id, spreadName: s.name, question: state.question || '', words: state.words, placed: { ...state.placed }, rev: { ...(state.rev || {}) },
    pos: s.positions.filter(p => state.placed[p.n]).map(p => [p.n, p.name]), me: meId(), partner: loveOn() ? state.partner : null, summary: r.summary, note: '', outcome: '' };
  const j = journalList(); j.unshift(e); store.set('journal', j); state.savedJ = e.id; return e.id;
}
function journal() {
  const j = journalList(), MONTH = 30 * 864e5;
  const strip = e => e.pos.slice(0, 8).map(([n]) => `<img src="${byId[e.placed[n]]?.img}" alt="" loading="lazy">`).join('');
  return `<h1>יומן פריסות</h1><p class="mute text">כל פריסה שנשמרת נכנסת לכאן עם התאריך והשאלה. אחרי חודש כדאי לחזור ולכתוב מה התממש: ככה לומדים לקרוא.</p>
  ${j.length ? `<div class="jlist">${j.map(e => { const p = personById(e.me); const old = !e.outcome && Date.now() - e.ts > MONTH;
    return `<a class="jitem ${old ? 'due' : ''}" href="#journal-${e.id}"><div class="jstrip">${strip(e)}</div><div><b>${esc(e.question || 'פתיחה ללא שאלה')}</b><small>${new Date(e.ts).toLocaleDateString('he-IL')} · ${esc(e.spreadName)}${p ? ' · ' + esc(personLabel(p)) : ''}</small>${old ? '<span class="chip sup">הגיע הזמן לבדוק מה התממש</span>' : e.outcome ? '<span class="chip src">✓ נכתב מה התממש</span>' : ''}</div></a>`; }).join('')}</div>`
    : `<div class="panel"><p>היומן ריק. אחרי פענוח של פריסה, הכפתור "שמירה ליומן" שומר אותה כאן.</p><a class="btn solid" href="#reading">לפרוס קלפים</a></div>`}`;
}
function journalEntry(id) {
  const e = journalList().find(x => x.id === id); if (!e) return notFound();
  const p = personById(e.me), q = e.partner && personById(e.partner);
  return `<p class="mute"><a href="#journal">היומן</a> · ${new Date(e.ts).toLocaleDateString('he-IL', { dateStyle: 'full' })}</p><h1>${esc(e.question || 'פתיחה ללא שאלה')}</h1>
  <p class="mute">${esc(e.spreadName)}${p ? ' · ' + esc(personLabel(p)) : ''}${q ? ' ♡ ' + esc(personLabel(q)) : ''}</p>
  <div class="cardrow">${e.pos.map(([n, name]) => { const c = byId[e.placed[n]]; return c ? `<a class="mini" href="#card-${c.id}"><div class="frame"><img src="${c.img}" alt=""></div><span><b>${n}. ${esc(name)}</b><br>${esc(c.name)}</span></a>` : ''; }).join('')}</div>
  <p class="ins" style="margin-top:18px"><b>תמונה כללית</b>${esc(e.summary)}</p>
  <div class="panel form" style="margin-top:16px"><label for="jnote">מה הרגשתי / מה קראתי בפריסה</label><textarea id="jnote" data-jid="${e.id}" rows="3">${esc(e.note)}</textarea>
   <label for="jout" style="margin-top:12px">מה התממש? (לכתוב אחרי כמה שבועות)</label><textarea id="jout" data-jid="${e.id}" rows="3">${esc(e.outcome)}</textarea><p class="note" id="jsaved">נשמר אוטומטית</p></div>
  <div class="row" style="margin-top:16px"><button class="btn solid" data-jopen="${e.id}">לפתוח שוב בפריסה</button><button class="btn red" data-jdel="${e.id}">מחיקה</button></div>`;
}
function updateJournal(id, field, val) { const j = journalList(); const e = j.find(x => x.id === id); if (e) { e[field] = val; store.set('journal', j); } }

/* ---------------- share image ---------------- */
async function shareReading() {
  const s = currentSpread(), P = getProfile(), msg = $('#sharemsg');
  if (msg) msg.textContent = 'מכין תמונה…';
  const items = s.positions.filter(p => state.placed[p.n]).map(p => { const c = byId[state.placed[p.n]]; return { img: c.img, name: c.name, pos: p.name }; });
  const r = interpret(s, s.positions.map(p => ({ pos: p, id: state.placed[p.n] })), { profile: P });
  try {
    const blob = await renderShare({ spread: s.name, question: state.question, items, asker: P?.name || '', summary: r.summary });
    const res = await shareBlob(blob, `tarot-${new Date().toISOString().slice(0, 10)}.png`);
    if (msg) msg.textContent = res === 'downloaded' ? 'התמונה ירדה למכשיר' : res === 'shared' ? 'נשלח' : '';
  } catch (err) { if (msg) msg.textContent = 'לא הצלחתי ליצור תמונה'; }
}

/* ---------------- question coach ---------------- */
const TOPICS = [['love', 'זוגיות', 'הקשר שלי'], ['work', 'עבודה', 'העבודה שלי'], ['money', 'כסף', 'המצב הכלכלי שלי'], ['family', 'משפחה', 'היחסים במשפחה שלי'], ['self', 'אני עצמי', 'הדרך שלי כרגע'], ['spirit', 'רוחניות', 'הדרך הרוחנית שלי'], ['choice', 'החלטה', 'ההחלטה שעומדת בפניי']];
const INTENTS = [['know', 'להבין מה קורה', x => `מה אני צריך/ה לדעת על ${x}?`, 'star'], ['why', 'להבין למה', x => `מה עומד בלב העניין של ${x}?`, 'star'], ['act', 'לדעת איך לפעול', x => `איך כדאי לי לפעול ב${x.startsWith('ה') ? x.slice(1) : x}?`, 'horseshoe'], ['decide', 'לקבל החלטה', x => `מה יעזור לי לבחור נכון לגבי ${x}?`, 'horseshoe'], ['grow', 'לראות לאן זה הולך', x => `לאן מוביל התהליך ב${x.startsWith('ה') ? x.slice(1) : x}, ומה התפקיד שלי בו?`, 'shem']];
const coach = { topic: 'self', intent: 'know', x: '' };
function coachQ() { const t = TOPICS.find(x => x[0] === coach.topic), i = INTENTS.find(x => x[0] === coach.intent); return { q: i[2](coach.x.trim() || t[2]), sp: i[3] }; }
function coachHTML() {
  const r = coachQ(), sp = SPREADS.find(x => x.id === r.sp);
  return `<div class="row" style="justify-content:space-between"><h3 style="margin:0">עזרה בניסוח השאלה</h3><button class="btn ghost" data-close>סגור</button></div>
   <p class="note">שלושה צעדים: על מה, מה רוצים לדעת, ובמילים שלך.</p>
   <p><b>1. על מה השאלה?</b></p><div class="chips">${TOPICS.map(([k, t]) => `<button class="chipbtn ${k === coach.topic ? 'on' : ''}" data-ctopic="${k}">${t}</button>`).join('')}</div>
   <p><b>2. מה רוצים לדעת?</b></p><div class="chips">${INTENTS.map(([k, t]) => `<button class="chipbtn ${k === coach.intent ? 'on' : ''}" data-cintent="${k}">${t}</button>`).join('')}</div>
   <label class="fld"><b>3. במילים שלך (לא חובה)</b><input id="cx" value="${esc(coach.x)}" placeholder="למשל: המעבר לתל אביב, הקשר עם דנה, הפרויקט החדש"></label>
   <div class="ins" id="cprev"><b>השאלה המוצעת</b><span style="font-size:20px">${esc(r.q)}</span><br><small class="mute">פריסה מתאימה: ${esc(sp.name)}</small></div>
   <div class="row" style="margin-top:12px"><button class="btn solid" id="usecoach">להשתמש בשאלה</button></div>`;
}
function rewrites(q) {
  q = (q || '').trim().replace(/[?؟]+$/, ''); if (!q) return [];
  const w = q.split(/\s+/), first = w[0], rest = w.slice(1).join(' ');
  const out = [];
  const other = /(^|\s)(הוא|היא|חושב|חושבת|ירגיש|תרגיש|אוהב אותי|אוהבת אותי)(\s|$)/.test(q);
  if (other) return ['מה מקומי בקשר הזה, ומה אני צריך/ה לראות בו?', 'מה אני מביא/ה לקשר הזה?', 'מה יעזור לי להרגיש בטוח/ה בקשר?'];
  if ((first === 'האם' || first === 'האים') && rest) out.push(`מה אני צריך/ה לדעת על ${rest}?`, `מה יעזור לי בעניין של ${rest}?`);
  if (first === 'מתי' && rest) out.push(`מה עליי לעשות כדי ש${rest}?`, `מה מעכב את ${rest}?`);
  if ((first === 'למה' || first === 'מדוע') && rest) out.push(`מה עומד בלב העניין של ${rest}?`);
  if (/(^|\s)(הוא|היא|חושב|חושבת|ירגיש|תרגיש|אוהב אותי|אוהבת אותי)(\s|$)/.test(q)) out.push('מה מקומי בקשר הזה, ומה אני צריך/ה לראות בו?', 'מה אני מביא/ה לקשר הזה?');
  return [...new Set(out)].slice(0, 3);
}

/* ---------------- personal chart ---------------- */
function chart() {
  const I = profileInput(), P = getProfile();
  const wheel = P ? (() => {
    const R = 150, cx = 170, cy = 170, pt = (lon, r) => { const a = (180 - lon + (P.asc ?? 0)) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    const segs = A.SIGNS.map((s, i) => { const [x1, y1] = pt(i * 30, R), [x2, y2] = pt(i * 30, R - 34), [tx, ty] = pt(i * 30 + 15, R - 17); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#f1dcc8"/><text x="${tx}" y="${ty}" text-anchor="middle" dominant-baseline="central" fill="${`var(--${s.el})`}" font-size="18">${s.glyph}\uFE0E</text>`; }).join('');
    const body = [['☉', P.sun, '#d9581c'], ['☽', P.moon, '#7c5fd0'], ['☿', P.mercury, '#2f8f83'], ['♀', P.venus, '#c2417a'], ['♂', P.mars, '#b8401c']].concat(P.asc != null ? [['AC', P.asc, '#e2456e']] : []).map(([g, lon, col]) => { const [x, y] = pt(lon, R - 62), [lx, ly] = pt(lon, R - 36); return `<line x1="${cx}" y1="${cy}" x2="${lx}" y2="${ly}" stroke="${col}" stroke-opacity=".35"/><circle cx="${x}" cy="${y}" r="15" fill="#fff" stroke="${col}"/><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="${col}" font-size="${g === 'AC' ? 11 : 16}">${g}</text>`; }).join('');
    return `<svg viewBox="0 0 340 340" role="img" aria-label="מפת לידה"><circle cx="170" cy="170" r="150" fill="none" stroke="#d9581c" stroke-opacity=".6"/><circle cx="170" cy="170" r="116" fill="none" stroke="#f1dcc8"/>${segs}${body}</svg>`;
  })() : '';
  const card = id => `<a class="mini" href="#card-${id}" style="max-width:110px"><div class="frame"><img src="${byId[id].img}" alt=""></div><span>${esc(byId[id].name)}</span></a>`;
  const ppl = people(), me = meId();
  return `<h1>מפה אישית</h1><p class="mute text">מזל השמש, הירח והאופק, "שלושת המרכיבים הדומיננטיים אצל אדם" (שיעור המלוכה), ומספר הגורל מתאריך הלידה. כל אחד מהם מתחבר לקלף.</p>
  <div class="people">${ppl.map(x => `<span class="pchip ${x.id === me ? 'on' : ''}"><button data-me="${x.id}">${esc(personLabel(x))}</button><button class="x" data-delp="${x.id}" title="מחיקה" aria-label="מחיקת ${esc(personLabel(x))}">✕</button></span>`).join('')}<button class="btn" id="addp">+ אדם חדש</button></div>
  <div class="grid2"><div class="panel form">
    <label for="cn">שם בעברית</label><input id="cn" value="${esc(I.name)}">
    <div class="grid2" style="gap:10px"><div><label for="cd">תאריך לידה</label><input id="cd" type="date" value="${esc(I.date)}"></div><div><label for="ct">שעת לידה</label><input id="ct" type="time" value="${esc(I.time)}"></div></div>
    <label for="cc">מקום לידה</label><select id="cc">${A.CITIES.map(c => `<option ${c[0] === I.city ? 'selected' : ''}>${c[0]}</option>`).join('')}</select>
    <p class="note" style="margin-top:10px">החישוב נעשה בדפדפן בלבד, והנתונים נשמרים רק אצלך. בלי שעת לידה אין אופק, ומזל הירח עלול לסטות ביום שבו הירח עובר מזל.</p>
  </div><div class="wheel">${wheel || '<p class="mute" style="text-align:center;padding-top:40%">הכנס/י תאריך לידה</p>'}</div></div>
  ${P ? `<div class="stat">
    <div><small>שמש</small><b>${P.sunSign.glyph} ${P.sunSign.he}</b><small>${A.degIn(P.sun)}° · יסוד ${A.EL_HE[P.sunSign.el]} · ${P.sunSign.q}</small></div>
    <div><small>ירח</small><b>${P.moonSign.glyph} ${P.moonSign.he}</b><small>${A.degIn(P.moon)}° · הרובד הרגשי</small></div>
    ${P.ascSign ? `<div><small>אופק (צומח)</small><b>${P.ascSign.glyph} ${P.ascSign.he}</b><small>${A.degIn(P.asc)}° · איך אני נפגש/ת בעולם</small></div>` : ''}
    <div><small>מספר הגורל</small><b>${P.lifePath}</b><small>סכום תאריך הלידה</small></div>
    ${P.nameNumber ? `<div><small>מספר השם (גימטריה)</small><b>${P.nameNumber}</b><small>${P.gematria} → ${P.nameNumber}</small></div>` : ''}
    <div><small>שנה אישית ${new Date().getFullYear()}</small><b>${P.personalYear}</b></div>
  </div>
  <h2>הקלפים שלך</h2><div class="row" style="align-items:flex-start;gap:18px">${card(P.sunSign.royal)}${card(P.moonSign.royal)}${P.ascSign ? card(P.ascSign.royal) : ''}${card('m' + String(P.birthCard).padStart(2, '0'))}</div>
  <p class="note">מימין לשמאל: קלף המלוכה של מזל השמש, של מזל הירח${P.ascSign ? ', של האופק' : ''}, וקלף הלידה מהארקנה הגבוהה (סכום יום, חודש ושנה עד 22).</p>
  <div class="stat" style="margin-top:14px">
    <div><small>מרקורי · מחשבה ודיבור</small><b>${P.mercurySign.glyph} ${P.mercurySign.he}</b></div>
    <div><small>נוגה · אהבה ויופי</small><b>${P.venusSign.glyph} ${P.venusSign.he}</b></div>
    <div><small>מאדים · רצון ותשוקה</small><b>${P.marsSign.glyph} ${P.marsSign.he}</b></div>
  </div>
  <div class="panel" style="margin-top:16px"><h3>מספר הגורל ${P.lifePath} בנומרולוגיה של הקורס</h3><div class="text">${para(COURSE.numerology[P.lifePath > 10 ? A.reduce(P.lifePath, false) : P.lifePath] || '')}</div>${P.lifePath === 11 || P.lifePath === 22 ? '<p class="note">11 ו-22 נחשבים "מספרי מאסטר" בנומרולוגיה המודרנית. בקורס הם מצטמצמים ל-2 ול-4.</p>' : ''}</div>
  <section class="panel" style="margin-top:22px"><h2 style="margin-top:0">♡ זוגיות</h2><p class="mute">לבחור בן/בת זוג מהאנשים השמורים, ולראות מה זורם ומה מאתגר לפי האסטרולוגיה והנומרולוגיה של שניכם.</p>
   <div class="form" style="max-width:340px"><label for="cp">בן/בת הזוג</label>${whoSelect('cp', state.partner, { exclude: me, empty: 'לבחור…' })}</div>
   ${state.partner && profOf(personById(state.partner)) ? `<div style="margin-top:14px">${coupleHTML(P, profOf(personById(state.partner)))}</div>` : ''}</section>` : ''}`;
}

function about() {
  return `<h1>אודות הקורס</h1><div class="grid2"><div class="text">
  <p>האתר בנוי מתוך שיעורי קורס הטארוט, כפי שנשלחו במיילים בשנים 2007–2009. סדר הלימוד הוא הסדר המקורי: 40 קלפי היסודות, 12 קלפי המלוכה דרך המזלות, ארבעת האבירים, 22 קלפי הארקנה הגבוהה, ולבסוף הפתיחות.</p>
  <p>כל קלף מסומן: <span class="chip src">מהשיעורים</span> כשהטקסט לקוח מהשיעור, ו<span class="chip sup">תוכן משלים</span> כשהשיעור לא נמצא במיילים והטקסט נכתב מחדש ברוח הלימוד. לכל 78 הקלפים יש היום שיעור.</p>
  <p>לכל קלף נוספה שכבת העשרה: הארכיטיפ לפי קרל גוסטב יונג (בעקבות "Jung and Tarot" של סאלי ניקולס), השיוך האסטרולוגי לפי מסדר השחר המוזהב, והנומרולוגיה כפי שנלמדה בשיעור הראשון.</p>
  <h3>התקנה בטלפון</h3><p>אפשר להתקין את האתר כמו אפליקציה, והוא עובד גם בלי אינטרנט. באנדרואיד: בתפריט של כרום, "התקנת אפליקציה" (או הכפתור בדף הבית). באייפון: בספארי, כפתור השיתוף ואז "הוספה למסך הבית".</p>
  <h3>הנתונים שלך</h3><p>האנשים השמורים, יומן הפריסות וההתקדמות בקורס נשמרים רק בדפדפן הזה, ולא נשלחים לשום מקום.</p>
  <h3>איך עובד הפיענוח</h3><p>הפיענוח "לפי הלימוד" רץ בדפדפן ומיישם את כללי הקריאה מהשיעורים: כמה ארקנה גבוהה יש, איזה יסוד דומיננטי או חסר, מספרים חוזרים, קלפי מלוכה, אס במקום של "ממה להיזהר", קלף המזל של השואל ועוד. הפיענוח העמוק (AI) וזיהוי הקלפים מצילום עובדים דרך Worker קטן שמחזיק את מפתח ה-API.</p>
  </div><div class="panel"><h3>מקורות וקרדיט</h3><ul>
   <li>חומרי השיעורים: הקורס של ענבר גור אריה, <a href="http://www.mercazinbar.co.il/" target="_blank" rel="noopener">מרכז ענבר</a> (2007–2009), מתוך סיכומי השיעורים שנשלחו לקבוצה. תודה לענבר על הלימוד.</li>
   <li>איורי הקלפים: Rider־Waite־Smith, פמלה קולמן סמית' וא"א וייט, 1909. נחלת הכלל.</li>
   <li>Sallie Nichols, Jung and Tarot: An Archetypal Journey (1980).</li>
   <li>שיוכים אסטרולוגיים: Hermetic Order of the Golden Dawn, Book T.</li>
   <li>חישובי שמש, ירח ואופק: אלגוריתמים של ז'אן מאוס (Astronomical Algorithms).</li></ul>
   <p class="note">הכלי נועד ללמידה ולהתבוננות עצמית. הוא אינו תחליף לייעוץ מקצועי.</p></div></div>`;
}

function quiz(id) {
  const l = LESSONS.find(x => x.id === id); if (!l) return notFound();
  const pool = l.cards.map(c => byId[c]);
  const c = pool[Math.floor(Math.random() * pool.length)];
  const others = CARDS.filter(x => x.id !== c.id).sort(() => Math.random() - .5).slice(0, 3);
  const opts = [c, ...others].sort(() => Math.random() - .5);
  state.quiz = { ans: c.id, score: state.quiz?.l === id ? state.quiz.score : 0, n: state.quiz?.l === id ? state.quiz.n : 0, l: id };
  return `<p class="mute"><a href="#lesson-${id}">${esc(l.title)}</a> · תרגול</p><h1>איזה קלף זה?</h1><p class="mute">ניקוד: ${state.quiz.score}/${state.quiz.n}</p>
  <div class="quiz"><div class="tcard" style="animation:none"><img src="${c.img}" alt="קלף לזיהוי"></div>
  <div><p>בחר/י את מילות המפתח שמתאימות לקלף:</p><div class="opts">${opts.map(o => `<button data-ans="${o.id}">${esc(o.kw)}</button>`).join('')}</div><div id="qres" style="margin-top:14px"></div></div></div>`;
}

const notFound = () => `<h1>לא נמצא</h1><p><a href="#home">חזרה לדף הבית</a></p>`;

/* ---------------- modal ---------------- */
// two-step delete without browser dialogs
function confirmDel(btn) { if (btn.dataset.armed) return true; const orig = btn.textContent; btn.dataset.armed = '1'; btn.textContent = 'בטוח? ללחוץ שוב'; setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = orig; } }, 3000); return false; }
function openModal(html) { const m = $('#modal'); m.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; }
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }
function pickCard(posN) {
  const s = currentSpread(), p = s.positions.find(x => x.n === posN);
  const used = new Set(Object.values(state.placed));
  openModal(`<div class="row" style="justify-content:space-between"><h3 style="margin:0">${p.n}. ${esc(p.name)}</h3><button class="btn" data-close>סגור</button></div><p class="note">${esc(p.desc || '')}</p>
   <input id="pq" type="search" placeholder="חיפוש קלף" style="width:100%;min-height:44px;padding:8px 12px;border-radius:10px;border:1px solid var(--line);background:var(--soft);font-size:16px">
   <div class="pick" id="pk">${CARDS.filter(c => !used.has(c.id) || state.placed[posN] === c.id).map(c => `<button data-pick="${c.id}" data-n="${esc(c.name)}"><img src="${c.img}" alt="" loading="lazy">${esc(c.name)}</button>`).join('')}</div>
   ${state.placed[posN] ? `<button class="btn red" data-unpick="${posN}" style="margin-top:12px">הסר קלף</button>` : ''}`);
  state.pickPos = posN;
  $('#pq').addEventListener('input', e => { const v = e.target.value.trim(); document.querySelectorAll('#pk [data-pick]').forEach(b => { b.hidden = v && !b.dataset.n.includes(v); }); });
}


/* ---------------- guided look ---------------- */
let lookT = null;
function lookStep(id, i, auto) {
  clearTimeout(lookT);
  const steps = LOOK[id], st = steps[i], tc = $('#tc'), sp = $('#spot'), bar = $('#lookbar');
  if (!tc || !sp || !bar) return;
  state.look = { id, i };
  tc.classList.add('looking'); tc.style.transform = ''; void tc.offsetWidth;
  const end = st.x == null;
  sp.classList.toggle('on', !end); tc.classList.toggle('lookend', end);
  if (!end) { sp.style.setProperty('--x', st.x + '%'); sp.style.setProperty('--y', st.y + '%'); sp.style.setProperty('--rp', (tc.clientWidth * (st.r || 18) / 100) + 'px'); }
  const n = steps.length;
  bar.innerHTML = `<div class="lookcap ${end ? 'end' : ''}" key="${i}"><small>${end ? 'המסר של הקלף' : `פרט ${i + 1} מתוך ${n - 1}`}</small><p>${esc(st.t)}</p></div>
    <div class="lookdots">${steps.map((_, k) => `<i class="${k === i ? 'on' : k < i ? 'past' : ''}"></i>`).join('')}</div>
    <div class="row">${i > 0 ? `<button class="btn" data-lookstep="${i - 1}">→ הקודם</button>` : ''}${end ? `<button class="btn" data-lookstep="0">שוב מההתחלה</button><button class="btn solid" data-lookoff>לקרוא את השיעור ↓</button>` : `<button class="btn solid" data-lookstep="${i + 1}">הבא ←</button><button class="btn ghost" data-lookoff>סגירה</button>`}</div>`;
  if (auto && !end && !matchMedia('(prefers-reduced-motion: reduce)').matches) lookT = setTimeout(() => lookStep(id, i + 1, true), 6500);
}
function lookOff(scroll) {
  clearTimeout(lookT); const id = state.look?.id; state.look = null;
  const tc = $('#tc'); tc?.classList.remove('looking', 'lookend'); $('#spot')?.classList.remove('on');
  const bar = $('#lookbar'); if (bar && id) bar.innerHTML = `<button class="btn solid lookgo" id="lookgo" data-look="${id}">👁 מסתכלים על הקלף</button>`;
  if (scroll) $('#tabc')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------------- router ---------------- */
let stopFx = null;
function route() {
  const h = (location.hash || '#home').slice(1);
  const [view, ...rest] = h.split('-'), arg = rest.join('-');
  stopFx?.(); stopFx = null; clearTimeout(lookT); state.look = null; TTS.stop();
  let html;
  if (view === 'course') html = course();
  else if (view === 'lesson') html = lesson(arg);
  else if (view === 'card') html = cardPage(arg, state.tab || 'lesson');
  else if (view === 'cards') html = gallery();
  else if (view === 'reading') { if (arg && SPREADS.some(s => s.id === arg) && state.spread !== arg) { state.spread = arg; state.placed = {}; } html = reading(); }
  else if (view === 'chart') html = chart();
  else if (view === 'about') html = about();
  else if (view === 'quiz') html = quiz(arg);
  else if (view === 'study') html = LR.study();
  else if (view === 'journal') html = arg ? journalEntry(arg) : journal();
  else if (view === 'pairs') html = LR.pairs();
  else if (view === 'search') html = LR.search(LR.searchState.q || decodeURIComponent(arg || ''));
  else html = home();
  $('#app').innerHTML = html;
  if (view === 'lesson' || view === 'card') store.set('last', '#' + h);
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.t === (view === 'lesson' || view === 'quiz' ? 'course' : view === 'card' ? 'cards' : view === 'pairs' ? 'study' : view)));
  const cid = view === 'card' ? arg : view === 'lesson' ? LESSONS.find(l => l.id === arg)?.single : null;
  if (cid && byId[cid]) {
    const cv = $('#fx'); if (cv) stopFx = particles(cv, byId[cid].el);
    const tc = $('#tc'); if (tc) tilt(tc);
  }
  document.title = ($('#app h1')?.textContent || 'טארוט') + ' · קורס טארוט';
}

document.addEventListener('click', e => {
  const aq = e.target.closest('[data-askq]'); if (aq) { state.question = aq.dataset.askq; return; }
  const ask = e.target.closest('#askme,#askme2,[data-send]'); if (ask) { if (ask.dataset.send) sendEtgar(ask.dataset.send); else askEtgar(); return; }
  if (e.target.closest('#modal') && photoClick(e)) return;
  if (e.target.closest('#photobtn')) { openPhoto(); return; }
  const rb = e.target.closest('[data-read]'); if (rb) { const el = $(rb.dataset.read); const res = TTS.toggle(el ? el.innerText : '', rb); if (res === 'novoice' && !rb.nextElementSibling) rb.insertAdjacentHTML('afterend', '<span class="note">לא נמצא קול בעברית במכשיר הזה. בטלפון (אנדרואיד/אייפון) ובאדג\' בדרך כלל יש.</span>'); return; }
  const ib = e.target.closest('#installbtn'); if (ib) { installEvt?.prompt(); installEvt?.userChoice.then(() => { installEvt = null; route(); }); return; }
  const lt = e.target.closest(LR.LEARN_SEL); if (lt && LR.onClick(lt, route)) return;
  const dn = e.target.closest('[data-done]'); if (dn) { toggleDone(dn.dataset.done); const y = scrollY; route(); scrollTo(0, y); return; }
  const lk = e.target.closest('[data-look],[data-lookstep],[data-lookoff]');
  if (lk) { if (lk.dataset.look) lookStep(lk.dataset.look, 0, true); else if (lk.dataset.lookstep) lookStep(state.look.id, +lk.dataset.lookstep, false); else lookOff(lk.textContent.includes('שיעור')); return; }
  const t = e.target.closest('[data-tab],[data-filter],[data-spread],[data-pos],[data-pick],[data-unpick],[data-close],[data-ans],[data-delp],[data-me],[data-jopen],[data-jdel],[data-useq],[data-ctopic],[data-cintent],#addp,#savej,#sharei,#coachbtn,#usecoach,#nextq,#draw,#clear,#go,#ai,#mkwords,#savep');
  if (!t) { if (e.target.id === 'modal') closeModal(); return; }
  if (t.dataset.tab) { state.tab = t.dataset.tab; const y = scrollY; route(); scrollTo(0, y); return; }
  if (t.dataset.filter) { state.filter = t.dataset.filter; route(); return; }
  if (t.dataset.spread) { state.spread = t.dataset.spread; state.placed = {}; state.rev = {}; history.replaceState(null, '', '#reading-' + t.dataset.spread); route(); return; }
  if (t.dataset.pos) { pickCard(+t.dataset.pos); return; }
  if (t.dataset.pick) { state.savedJ = null; if (state.rev) delete state.rev[state.pickPos]; state.placed[state.pickPos] = t.dataset.pick; closeModal(); route(); return; }
  if (t.dataset.unpick) { delete state.placed[+t.dataset.unpick]; closeModal(); route(); return; }
  if ('close' in t.dataset) { closeModal(); return; }
  if (t.dataset.ans) {
    const ok = t.dataset.ans === state.quiz.ans; state.quiz.n++; if (ok) state.quiz.score++;
    document.querySelectorAll('[data-ans]').forEach(b => { b.disabled = true; if (b.dataset.ans === state.quiz.ans) b.classList.add('ok'); else if (b === t) b.classList.add('no'); });
    const c = byId[state.quiz.ans]; markSeen(c.id);
    $('#qres').innerHTML = `<p><b>${ok ? 'נכון!' : 'לא בדיוק.'}</b> זה ${esc(c.name)}.</p><div class="row"><button class="btn solid" id="nextq">קלף הבא</button><a class="btn" href="#card-${c.id}">ללמוד על הקלף</a></div>`;
    return;
  }
  if (t.id === 'draw') {
    const s = currentSpread(), used = new Set(Object.values(state.placed));
    const sigId = s.significator ? getProfile()?.sunSign?.royal : null; if (sigId) used.add(sigId);
    const deck = CARDS.map(c => c.id).filter(i => !used.has(i)).sort(() => Math.random() - .5);
    const empty = s.positions.filter(p => !state.placed[p.n]);
    state.savedJ = null; state.question = $('#qq')?.value || state.question;
    route();
    const board = $('#board'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const deal = () => empty.forEach((p, i) => setTimeout(() => {
      state.placed[p.n] = deck[i];
      const el = document.querySelector(`[data-pos="${p.n}"]`); if (!el) return;
      if (board && !still) { const b = board.getBoundingClientRect(), r = el.getBoundingClientRect(); el.style.setProperty('--dx', (b.left + b.width / 2 - r.left - r.width / 2) + 'px'); el.style.setProperty('--dy', (b.top + b.height / 2 - r.top - r.height / 2) + 'px'); el.classList.add('dealt'); }
      const c = byId[deck[i]]; el.querySelector('.face').innerHTML = `<img src="${c.img}" alt="${esc(c.name)}">`; el.querySelector('.num').textContent = '';
      setTimeout(() => el.classList.add('filled'), still ? 0 : 380);
      if (i === empty.length - 1) setTimeout(route, 1300);
    }, (still ? 60 : 150) * i));
    if (still || !board || !empty.length) { deal(); return; }
    const ov = document.createElement('div'); ov.className = 'shuffle'; ov.setAttribute('aria-hidden', 'true');
    ov.innerHTML = Array.from({ length: 9 }, (_, i) => `<i style="--i:${i}"></i>`).join('');
    board.appendChild(ov);
    setTimeout(() => ov.classList.add('spreadfan'), 1150);
    setTimeout(() => { ov.classList.add('out'); deal(); setTimeout(() => ov.remove(), 600); }, 2000);
    return;
  }
  if (t.id === 'nextq') { route(); return; }
  if (t.id === 'savej') { if (!state.savedJ) saveJournal(); t.textContent = '✓ נשמר ביומן'; t.insertAdjacentHTML('afterend', ' <a class="btn ghost" href="#journal">ליומן</a>'); return; }
  if (t.id === 'sharei') { shareReading(); return; }
  if (t.dataset.jopen) { const e = journalList().find(x => x.id === t.dataset.jopen); if (e) { state.spread = e.spread; state.placed = { ...e.placed }; state.rev = { ...(e.rev || {}) }; state.question = e.question; state.words = e.words || []; if (e.me) store.set('me', e.me); state.partner = e.partner; state.love = !!e.partner; state.savedJ = e.id; location.hash = '#reading-' + e.spread; setTimeout(() => { route(); renderInterpretation(); }, 50); } return; }
  if (t.dataset.jdel) { if (confirmDel(t)) { store.set('journal', journalList().filter(x => x.id !== t.dataset.jdel)); location.hash = '#journal'; } return; }
  if (t.dataset.useq) { state.question = t.dataset.useq; const y = scrollY; route(); scrollTo(0, y); return; }
  if (t.id === 'coachbtn') { state.question = $('#qq')?.value || state.question; openModal(coachHTML()); return; }
  if (t.dataset.ctopic || t.dataset.cintent) { if (t.dataset.ctopic) coach.topic = t.dataset.ctopic; else coach.intent = t.dataset.cintent; $('#modal .box').innerHTML = coachHTML(); return; }
  if (t.id === 'usecoach') { const r = coachQ(); state.question = r.q; state.spread = r.sp; state.placed = {}; closeModal(); history.replaceState(null, '', '#reading-' + r.sp); route(); return; }
  if (t.id === 'savep') {
    const o = { name: $('#nn').value.trim(), date: $('#nd').value, time: $('#nt').value, city: $('#nc').value };
    if (!o.date) { $('#nd').focus(); return; }
    const nid = savePerson(o), f = state.newFor;
    if (f === 'who' || f === 'cwho') store.set('me', nid); else state.partner = nid;
    closeModal(); route(); return;
  }
  if (t.dataset.me) { store.set('me', t.dataset.me); if (state.partner === t.dataset.me) state.partner = null; route(); return; }
  if (t.id === 'addp') { personModal('cwho'); return; }
  if (t.dataset.delp) { if (confirmDel(t)) { removePerson(t.dataset.delp); route(); } return; }
  if (t.id === 'clear') { state.placed = {}; state.rev = {}; state.savedJ = null; route(); return; }
  if (t.id === 'go') { state.question = $('#qq')?.value || ''; renderInterpretation(); return; }
  if (t.id === 'ai') { state.question = $('#qq')?.value || ''; aiReading(); return; }
  if (t.id === 'mkwords') { state.wq = $('#wq').value; state.words = state.wq.split(/\s+/).filter(Boolean).slice(0, 6); state.placed = {}; route(); return; }
});
document.addEventListener('change', e => {
  const id = e.target.id;
  if (LR.onChange(e.target, route)) return;
  if (e.target.closest('#modal') && photoChange(e.target)) return;
  if (['pn', 'pd', 'pt', 'pc', 'cn', 'cd', 'ct', 'cc'].includes(id)) {
    const map = { pn: 'name', cn: 'name', pd: 'date', cd: 'date', pt: 'time', ct: 'time', pc: 'city', cc: 'city' };
    updateMe(map[id], e.target.value);
    state.question = $('#qq')?.value || state.question; route();
  }
  if (id === 'who' || id === 'partner' || id === 'cp' || id === 'cwho') {
    state.question = $('#qq')?.value || state.question;
    if (e.target.value === '__new') { personModal(id); return; }
    if (id === 'who' || id === 'cwho') store.set('me', e.target.value); else state.partner = e.target.value || null;
    route();
  }
  if (id === 'lovechk') { state.love = e.target.checked; state.question = $('#qq')?.value || state.question; route(); }
});
document.addEventListener('input', e => { if (e.target.id === 'cx') { coach.x = e.target.value; const r = coachQ(), sp = SPREADS.find(x => x.id === r.sp); $('#cprev').innerHTML = `<b>השאלה המוצעת</b><span style="font-size:20px">${esc(r.q)}</span><br><small class="mute">פריסה מתאימה: ${esc(sp.name)}</small>`; return; } if (e.target.dataset.jid) { updateJournal(e.target.dataset.jid, e.target.id === 'jnote' ? 'note' : 'outcome', e.target.value); return; } if (e.target.id === 'askt' || e.target.id === 'askn') { const p = $('#askpre'); if (p) p.textContent = spreadText($('#askt').value.trim(), $('#askn').value.trim()); return; } if (e.target.id === 'qq') { const was = loveOn(); state.question = e.target.value; if (was !== loveOn()) { const pos = e.target.selectionStart, y = scrollY; route(); scrollTo(0, y); const q = $('#qq'); q.focus(); q.setSelectionRange(pos, pos); return; } const c = $('#qcheck'); if (c) c.innerHTML = qcheckHTML(state.question); return; } if (e.target.id === 'sq') { LR.searchState.q = e.target.value; const pos = e.target.selectionStart; route(); const q = $('#sq'); q.focus(); q.setSelectionRange(pos, pos); return; } if (e.target.id === 'q') { state.q = e.target.value; const pos = e.target.selectionStart; route(); const q = $('#q'); q.focus(); q.setSelectionRange(pos, pos); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
addEventListener('hashchange', () => { state.tab = 'lesson'; route(); scrollTo(0, 0); $('#app').focus({ preventScroll: true }); });
initPhoto({ CARDS, byId, SPREADS, WORKER_URL, openModal, closeModal, state,
  positionsFor(id, n) {
    if (id === 'words') { if (n < 2 || n > 7) return null; return Array.from({ length: n }, (_, i) => ({ n: i + 1, name: i === n - 1 ? 'תשובה סופית' : `מילה ${i + 1}`, x: n === 1 ? 50 : 92 - i * (84 / (n - 1)), y: 48 })); }
    if (id === 'bday') return bdayPositions();
    return SPREADS.find(s => s.id === id)?.positions || null;
  },
  apply(id, placed, rev) {
    state.spread = id; state.placed = placed; state.rev = rev; state.savedJ = null;
    if (id === 'words') { const n = Object.keys(placed).length; state.words = (state.words?.length === n - 1 ? state.words : Array.from({ length: n - 1 }, (_, i) => `מילה ${i + 1}`)); }
    closeModal(); history.replaceState(null, '', '#reading-' + id); route();
    $('#board')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } });
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if ((location.hash || '#home').startsWith('#home')) route(); });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
sky($('#sky'));
route();
