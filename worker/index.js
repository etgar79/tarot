// Cloudflare Worker: AI reading + card recognition for tarot.1979.co.il
// Secrets/vars: ANTHROPIC_API_KEY (secret), ALLOWED_ORIGIN, MODEL (optional)
const SYSTEM = `את/ה קורא/ת טארוט לפי קורס שבו נלמד:
- תפקיד הקורא הוא להיות מתורגמן: לתרגם לאדם השואל את הלא מודע שלו לשפה מודעת. הטארוט הוא "חלומות מצוירים של הנפש".
- הקלפים מספרים את העתיד רק עד הרמה שתת-המודע מחובר אליה. אין גזרות גורל. מדברים על דרכים, תהליכים ובחירות.
- קוראים מהכלל אל הפרט: מסתכלים קודם על כל הפתיחה, מחפשים "יתד", ובודקים כמה ארקנה גבוהה יש, איזה יסוד דומיננטי או חסר, אילו מספרים חוזרים וכמה קלפי מלוכה יש.
- היסודות: אש/מוטות = אינטואיציה, יצירה ורצון. מים/גביעים = רגש ולא מודע. אוויר/חרבות = מחשבה, ובה הסכנה בניתוק מהרגש. אדמה/מטבעות = עבודה, כסף, בריאות, בית, מימוש.
- קלפי מלוכה = מבנה אישיות לפי המזלות (מלך = יוזם, מלכה = קבוע, נסיך = משתנה). הם יכולים לייצג גם אדם קרוב במזל הזה.
- ארקנה גבוהה = מסע הנשמה (מסע השוטה). לפי יונג אלה ארכיטיפים בתהליך האינדיבידואציה: הצל, האנימה, הזקן החכם, העצמי.
כתוב/כתבי בעברית חמה, ברורה ולא מליצית. אל תמציא/י עובדות על השואל. השתמש/י בטקסט השיעורים שמצורף לכל קלף כבסיס, ובנה/בני סיפור אחד שמחבר בין הקלפים.
מבנה: פסקת פתיחה (התמונה הכללית והיתד), קריאה לפי המיקומים (בקצרה, קלף-קלף, וגם הקשרים ביניהם), ופסקת סיכום עם שאלה אחת להתבוננות. עד כ-450 מילים. בלי כותרות markdown ובלי כוכביות.`;

const cors = (env, origin) => {
  const allowed = (env.ALLOWED_ORIGIN || 'https://tarot.1979.co.il').split(',').map(s => s.trim());
  const ok = allowed.includes(origin) || allowed.includes('*');
  return { 'Access-Control-Allow-Origin': ok ? origin : allowed[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Vary': 'Origin' };
};
const json = (obj, status, h) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...h } });

async function claude(env, body) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.MODEL || 'claude-sonnet-5-5', ...body }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || `API ${r.status}`);
  return j.content.filter(c => c.type === 'text').map(c => c.text).join('\n');
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('origin') || '';
    const h = cors(env, origin);
    if (req.method === 'OPTIONS') return new Response(null, { headers: h });
    if (req.method !== 'POST') return json({ error: 'POST only' }, 405, h);
    const allowed = (env.ALLOWED_ORIGIN || 'https://tarot.1979.co.il').split(',').map(s => s.trim());
    if (!allowed.includes('*') && !allowed.includes(origin)) return json({ error: 'origin not allowed' }, 403, h);
    const path = new URL(req.url).pathname;
    try {
      const b = await req.json();
      if (path.endsWith('/read')) {
        if (!Array.isArray(b.cards) || !b.cards.length || b.cards.length > 23) return json({ error: 'bad cards' }, 400, h);
        const user = `פריסה: ${b.spread?.name}\n${b.spread?.about || ''}\n\nשאלה/נושא: ${b.question || '(ללא שאלה – תמונת מצב)'}\n\n` +
          (b.profile ? `השואל/ת: שמש ב${b.profile.sun}, ירח ב${b.profile.moon}${b.profile.asc ? `, אופק ${b.profile.asc}` : ''}, מספר גורל ${b.profile.lifePath}${b.profile.nameNumber ? `, מספר השם ${b.profile.nameNumber}` : ''}, שנה אישית ${b.profile.personalYear}.\n\n` : '') +
          (b.couple ? `שאלה על זוגיות. בן/בת הזוג: שמש ב${b.couple.partner.sun}, ירח ב${b.couple.partner.moon}, נוגה ב${b.couple.partner.venus}, מאדים ב${b.couple.partner.mars}, מספר גורל ${b.couple.partner.lifePath}.\nמה זורם בין המפות:\n${(b.couple.strengths || []).map(x => '- ' + x).join('\n')}\nהאתגרים:\n${(b.couple.challenges || []).map(x => '- ' + x).join('\n')}\nנומרולוגיה של הזוג:\n${(b.couple.numerology || []).map(x => '- ' + x).join('\n')}\nשלב/י את האתגרים של הזוג בקריאה, בעדינות ובלי גזרות.\n\n` : '') +
          `תובנות שהופקו לפי כללי הלימוד:\n${(b.insights || []).map(i => `- ${i.t}: ${i.d}`).join('\n')}\n\nהקלפים:\n` +
          b.cards.map((c, i) => `${i + 1}. מיקום "${c.position}" (${c.positionMeaning}) — ${c.card} / ${c.en}\n   מילות מפתח: ${c.keywords} | צל: ${c.shadow} | אסטרולוגיה: ${c.astro}\n   יונג: ${c.jung}\n   מהשיעור: ${String(c.lesson || '').slice(0, 1600)}`).join('\n\n');
        const text = await claude(env, { max_tokens: 1800, system: SYSTEM, messages: [{ role: 'user', content: user }] });
        return json({ text }, 200, h);
      }
      if (path.endsWith('/recognize')) {
        if (!b.image || b.image.length > 7_000_000) return json({ error: 'image missing or too large' }, 400, h);
        const list = (b.cards || []).map(([id, en, he]) => `${id} = ${en} (${he})`).join('\n');
        const spreads = (b.spreads || []).map(s => `${s.id}: ${s.name} (${s.count} קלפים)`).join('\n');
        const prompt = `בתמונה קלפי טארוט מחפיסת Rider-Waite-Smith מונחים על משטח.
זהה/י כל קלף שפניו גלויים. לכל קלף החזר/י:
- id: המזהה מהרשימה למטה
- reversed: true אם הקלף הפוך (הכותרת/המספר בצד התחתון, הדמות הפוכה) ביחס לצופה
- x, y: מרכז הקלף בתמונה, כשבר בין 0 ל-1 (x=0 שמאל, y=0 למעלה)
- w, h: רוחב וגובה הקלף כשבר מהתמונה
- lying: true אם הקלף מונח לרוחב (מסובב 90 מעלות, כמו קלף חוצה)
- conf: ביטחון בין 0 ל-1
קלפים הפוכים על הגב (רואים רק את הגב) לא מחזירים.
נחש/י גם איזו פריסה זו מהרשימה, לפי מספר הקלפים והצורה:
${spreads}
החזר/י JSON בלבד: {"spread":"star","cards":[{"id":"m00","reversed":false,"x":0.5,"y":0.3,"w":0.1,"h":0.17,"lying":false,"conf":0.9}]}
מזהי הקלפים:
${list}`;
        const text = await claude(env, { max_tokens: 2500, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: b.mediaType || 'image/jpeg', data: b.image } }, { type: 'text', text: prompt }] }] });
        const m = text.match(/\{[\s\S]*\}/);
        let out = { spread: null, cards: [] };
        try { out = JSON.parse(m[0]); } catch { }
        const valid = new Set((b.cards || []).map(c => c[0]));
        const cards = (out.cards || []).filter(c => valid.has(c.id)).map(c => ({ id: c.id, reversed: !!c.reversed, lying: !!c.lying, x: +c.x || 0, y: +c.y || 0, w: +c.w || 0.1, h: +c.h || 0.17, conf: +c.conf || 0.5 }));
        return json({ spread: out.spread || null, cards, ids: cards.map(c => c.id) }, 200, h);
      }
      return json({ error: 'not found' }, 404, h);
    } catch (e) {
      return json({ error: String(e.message || e) }, 500, h);
    }
  },
};
