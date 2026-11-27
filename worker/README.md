# tarot-reader worker

Worker קטן שמחזיק את מפתח ה-API ומבצע שני דברים:
- `POST /read`: פיענוח עמוק של פריסה, על בסיס טקסט השיעורים
- `POST /recognize`: זיהוי קלפים מצילום של פריסה

## התקנה (5 דקות)
```bash
npm i -g wrangler
cd worker
wrangler login
wrangler secret put ANTHROPIC_API_KEY
wrangler deploy
```
את הכתובת שמתקבלת (למשל `https://tarot-reader.<account>.workers.dev`) מכניסים לקובץ `js/config.js` בשדה `WORKER_URL`.

ב-`wrangler.toml` מגדירים ב-`ALLOWED_ORIGIN` מאילו דומיינים מותר לקרוא ל-Worker. ב-`MODEL` אפשר להחליף מודל.
עלות: בערך סנט אחד עד שלושה לפיענוח. לזיהוי תמונה העלות קצת גבוהה יותר.
