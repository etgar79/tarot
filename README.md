# קורס טארוט

קורס אינטראקטיבי בדפדפן, שנבנה מתוך שיעורי הקורס המקוריים (2007–2009), עם העשרה לפי יונג, אסטרולוגיה ונומרולוגיה, וחדר פריסות שמפענח.
אתר: https://tarot.1979.co.il

## מבנה
```
index.html          מעטפת האתר (עברית, RTL)
css/style.css       עיצוב ואנימציות
js/app.js           ניתוב (#course, #lesson-…, #card-…, #reading, #chart) ותצוגות
js/data.js          78 קלפים + טקסטי השיעורים (נוצר מהמיילים)
js/spreads.js       הפריסות כפי שנלמדו: השם המפורש, מילים, כוכב, פרסה, צוענית, פתיחה ה-21
js/engine.js        פיענוח לפי כללי הלימוד (רץ בדפדפן)
js/astro.js         שמש/ירח/אופק, מספר גורל, גימטריה, קלף לידה
js/fx.js            שמי לילה, חלקיקי יסודות, הטיית קלף
js/config.js        כתובת ה-Worker (AI)
cards/*.webp        איורי Rider-Waite-Smith (1909, נחלת הכלל)
worker/             Cloudflare Worker לפיענוח AI ולזיהוי קלפים מצילום
```

## פריסה ל-GitHub Pages
1. Settings → Pages → Source: `Deploy from a branch`, ענף `main`, תיקייה `/ (root)`.
2. ב-DNS של 1979.co.il: רשומת `CNAME` בשם `tarot` שמצביעה ל-`etgar79.github.io`.
3. בחזרה ב-Pages: Custom domain `tarot.1979.co.il`, ולסמן Enforce HTTPS.

## הפעלת ה-AI
ראה `worker/README.md`. אחרי `wrangler deploy` מכניסים את הכתובת ל-`js/config.js`.

## עדכון תוכן
הטקסטים של הקלפים נמצאים ב-`js/data.js` (שדה `lessons` לטקסט מהשיעור, `extra` לתוכן משלים, `jung`, `astro`, `kw`, `shadow`).
קלפים שאין להם שיעור במיילים מסומנים באתר "תוכן משלים". אפשר להחליף אותם בטקסט מהשיעור כשהוא יימצא.

## קרדיט
חומרי השיעורים: קורס הטארוט (2007–2009). איורים: פמלה קולמן סמית' וא"א וייט (1909).
