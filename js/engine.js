// Rule-based interpretation grounded in the course's reading principles.
import { CARDS, COURSE } from './data.js';
import { SIGNS, EL_HE } from './astro.js';

export const byId = Object.fromEntries(CARDS.map(c => [c.id, c]));

// pull the "core meaning" sentence out of the lesson text
export function coreMeaning(card) {
  const txt = (card.lessons[0]?.text || '');
  const sents = txt.replace(/\n/g, ' ').split(/(?<=[.!?])\s+/);
  const hit = sents.find(s => /הקלף (מדבר|אומר|מסמל|מצביע)|משמעות הקלף|זהו קלף|קלף של/.test(s));
  return (hit || '').trim();
}

const POS_HINT = {
  now: 'כרגע', past: 'מהעבר', process: 'הדרך', end: 'לאן זה מוביל', warn: 'אזהרה', inner: 'בלא מודע',
  outer: 'במודע', heart: 'בעומק', future: 'בהמשך', hopes: 'ציפייה או פחד', world: 'מבחוץ', topic: 'הנושא', word: 'מילה', final: 'תשובה', month: 'החודש',
};

function numberWord(n) { return n === 1 ? 'אסים' : `${n}`; }

export function interpret(spread, placed, opts = {}) {
  // placed: [{pos, id}] ; opts.profile from astro.profile ; opts.question
  const items = placed.filter(p => p.id).map(p => ({ ...p, card: byId[p.id] }));
  const per = items.map(({ pos, card, rev }) => {
    let main = card.kw;
    let note = '';
    if (rev) { main = `${card.shadow} (הקלף יצא הפוך)`; note = 'קלף הפוך: האנרגיה שלו חסומה, פנימית או מתעכבת. קוראים קודם את הצל, ושואלים מה מונע מהאור שלו לצאת.'; }
    if (pos.kind === 'warn') {
      main = card.shadow;
      if (card.num === 1 && card.arc === 'minor') note = 'אס במקום של "ממה להיזהר" אומר שזה לא הזמן להתחיל משהו חדש בתחום הזה (מהשיעור).';
    }
    if (pos.kind === 'final' || pos.kind === 'end') {
      note = card.pol > 0 ? 'סיום שתומך ומעודד.' : card.pol < 0 ? 'הסיום מגיע כאזהרה: כדאי לשים לב לדרך.' : 'סיום פתוח, שתלוי בבחירות בדרך.';
    }
    return { pos, card, main, core: coreMeaning(card), note };
  });

  const insights = [];
  const n = items.length || 1;
  const majors = items.filter(i => i.card.arc === 'major');
  const royals = items.filter(i => i.card.arc === 'minor' && i.card.num >= 11);
  const els = {}; items.forEach(i => { els[i.card.el] = (els[i.card.el] || 0) + 1; });

  // 1. major arcana weight
  if (majors.length / n >= 0.4) insights.push({ t: 'הרבה ארקנה גבוהה', d: `${majors.length} מתוך ${n} קלפים הם מהארקנה הגבוהה. לפי השיעור, הרבה ארקנה גבוהה מופיעה במצבים קיצוניים, או ברגעי הארה שמגיעים עם מסר. זה לא עניין של יום-יום: זה שלב במסע הנשמה.` });
  else if (majors.length) insights.push({ t: 'קלפי המסע', d: `${majors.map(m => m.card.name).join(', ')}: קלפים מהארקנה הגבוהה שמסמנים את השיעור הרוחני שמאחורי המצב.` });
  else insights.push({ t: 'יום-יום', d: 'אין בפתיחה ארקנה גבוהה. העניין נמצא בתחום היום-יום, בסיטואציות ובהתמודדויות מעשיות שבידיים שלך.' });

  // 2. elements
  const sortedEl = Object.entries(els).filter(([e]) => e !== 'spirit').sort((a, b) => b[1] - a[1]);
  if (sortedEl.length && sortedEl[0][1] >= Math.max(2, Math.ceil(n / 3))) {
    const [e, c] = sortedEl[0];
    const s = Object.values(COURSE.suits).find(x => x.elkey === e);
    insights.push({ t: `יסוד ה${EL_HE[e]} דומיננטי`, d: `${c} קלפי ${s.he}. הסדרה מדברת על ${s.theme}. ${s.jungnote}` });
  }
  const missing = ['fire', 'water', 'air', 'earth'].filter(e => !els[e]);
  if (n >= 5 && missing.length && missing.length < 4) insights.push({ t: 'יסוד חסר', d: `אין בפתיחה ${missing.map(e => EL_HE[e]).join(' ו')}. כדאי לשאול מה חסר בתחום הזה: ${missing.map(e => ({ fire: 'יוזמה ותשוקה', water: 'רגש וחיבור', air: 'מחשבה ובהירות', earth: 'מעשה וקרקוע' })[e]).join(', ')}.` });

  // 3. repeated numbers (numerology)
  const nums = {}; items.forEach(i => { const k = i.card.arc === 'major' ? null : (i.card.num <= 10 ? i.card.num : null); if (k) nums[k] = (nums[k] || 0) + 1; });
  Object.entries(nums).filter(([, c]) => c >= 2).forEach(([k, c]) => {
    const txt = (COURSE.numerology[k] || '').split('\n')[0];
    insights.push({ t: `מספר ${k} חוזר (${c} פעמים)`, d: `מספר שחוזר בפתיחה הוא מסר. בנומרולוגיה של הקורס: ${txt}${k == 7 ? ' כמו שאמרו בשיעור, כמה שביעיות בפתיחה מרמזות שיש כאן שיעור ללמוד.' : ''}` });
  });

  // 4. royals
  if (royals.length >= 2) insights.push({ t: 'משפחת המלוכה', d: `${royals.length} קלפי מלוכה. הפתיחה עוסקת יותר בפנימיות ובמבנה האישיות מאשר ביום-יום. קלפי מלוכה יכולים לייצג גם אנשים קרובים במזל המתאים: ${royals.map(r => `${r.card.name}: ${r.card.astro.split('·')[0].trim()}`).join('; ')}.` });

  // 5. astrology link with the querent
  const P = opts.profile;
  if (P && P.sunSign) {
    const sigRoyal = P.sunSign.royal;
    const hit = items.find(i => i.id === sigRoyal);
    if (hit) insights.push({ t: 'קלף המזל שלך הופיע', d: `${hit.card.name} הוא קלף המלוכה של מזל ${P.sunSign.he}, מזל השמש שלך. הקלף מדבר עליך עצמך בעמדה "${hit.pos.name}".` });
    const moonHit = P.moonSign && items.find(i => i.id === P.moonSign.royal);
    if (moonHit && moonHit !== hit) insights.push({ t: 'קלף הירח', d: `${moonHit.card.name} תואם למזל הירח שלך (${P.moonSign.he}), הרובד הרגשי והלא מודע.` });
    const lp = P.lifePath > 10 ? null : P.lifePath;
    const lpHits = items.filter(i => i.card.arc === 'minor' && i.card.num === lp);
    if (lp && lpHits.length) insights.push({ t: `מספר הגורל ${lp} מופיע`, d: `${lpHits.map(i => i.card.name).join(', ')}: מספר הגורל שלך (מחושב מתאריך הלידה) מופיע בפתיחה, ולכן הנושא נוגע בליבת האישיות.` });
    const elSign = P.sunSign.el;
    if (els[elSign] >= 2) insights.push({ t: 'היסוד שלך', d: `יסוד ה${EL_HE[elSign]} של מזל ${P.sunSign.he} חזק בפתיחה. הנושא מדבר בשפה שלך.` });
  }

  // 6. spread-specific relations (star spread)
  const at = k => per.find(p => p.pos.n === k);
  if (spread.id === 'star' && at(2) && at(3)) {
    const a = at(2).card.pol, b = at(3).card.pol;
    insights.push({ t: 'שני צדי המוח', d: a === b ? 'הלא מודע והמודע מושכים לאותו כיוון ותומכים זה בזה.' : 'יש מתח בין מה שהאינטואיציה אומרת לבין מה שהשכל אומר. לב העניין (קלף 4) מסביר את הפער.' });
    if (at(5) && at(6)) insights.push({ t: 'עתיד קרוב מול ציפיות', d: at(5).card.pol === at(6).card.pol ? 'מה שהולך לקרות קרוב למה שמקווים, או למה שחוששים ממנו.' : 'יש פער בין הציפיות או הפחדים לבין מה שבאמת מתקרב.' });
  }
  if (spread.id === 'words' && per.length) {
    const last = per[per.length - 1];
    insights.push({ t: 'תשובה סופית', d: `${last.card.name}: ${last.card.pol > 0 ? 'נוטה ל"כן" (כשהתנאים שעלו בפתיחה מתקיימים).' : last.card.pol < 0 ? 'נוטה ל"לא" כרגע, או "לא בדרך הזו".' : 'לא חד משמעי. התשובה תלויה בדרך ובבחירות.'}` });
    insights.push({ t: 'מילת השאלה', d: `הקלף הראשון (${per[0].card.name}) מראה מאיזה מקום נשאלת השאלה, וזה שופך אור על כל הסוגיה.` });
  }
  if (spread.id === 'bday') {
    const th = per.find(p => p.pos.n === 13), wr = per.find(p => p.pos.n === 14);
    if (th) insights.unshift({ t: 'נושא השנה', d: `${th.card.name}: ${th.card.kw}. זה הקלף שקוראים ראשון, והוא צובע את כל החודשים.` });
    if (wr) insights.splice(th ? 1 : 0, 0, { t: 'ממה להיזהר השנה', d: `${wr.card.name}: ${wr.card.shadow}.` });
    const months = per.filter(p => p.pos.kind === 'month');
    const strong = months.filter(p => p.card.arc === 'major');
    if (strong.length) insights.push({ t: 'חודשים משמעותיים', d: `${strong.map(p => `${p.pos.name} (${p.card.name})`).join(', ')}: חודשים עם קלף מהארקנה הגבוהה, שבהם קורה משהו מהותי.` });
  }
  if (spread.id === 'p21') {
    const topic = per.find(p => p.pos.kind === 'topic');
    if (topic && topic.card.id === 'm02') insights.unshift({ t: 'הכוהנת הגדולה בנושא הפתיחה', d: 'לפי השיעור, כשהכוהנת עולה כנושא הפתיחה בודקים אם אפשר להמשיך. ייתכן שהתוכן עוד לא בשל להיחשף.' });
  }

  // summary
  const pos = items.reduce((a, i) => a + i.card.pol, 0);
  const tone = pos > n / 3 ? 'הפתיחה בגדול פתוחה ומעודדת' : pos < -n / 3 ? 'הפתיחה מצביעה על התמודדות ועל שיעור שצריך לעבור' : 'הפתיחה מעורבת: יש בה גם כוחות תומכים וגם אתגרים';
  const domEl = sortedEl[0] && sortedEl[0][1] >= 2 ? ` היסוד הבולט הוא ${EL_HE[sortedEl[0][0]]}.` : '';
  const summary = `${tone}. ${majors.length} קלפי ארקנה גבוהה, ${royals.length} קלפי מלוכה ו-${n - majors.length - royals.length} קלפי יום-יום.${domEl}`;
  return { per, insights, summary };
}

export function pickSignificator(profile) { return profile?.sunSign ? profile.sunSign.royal : null; }
export { SIGNS };
