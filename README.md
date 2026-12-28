# צלילי הפונקציות — SoundFunctions Lab

קורס אינטראקטיבי מקצה לקצה ומעבדה נוירו-פדגוגית ומוזיקלית להוראת פונקציות בחטיבת הביניים (כיתות ז׳–ט׳ + העשרה), ללא שרת וללא תלויות חיצוניות (פועל ישירות ב-`file://` או דרך HTTP).

## 🌐 גרסה חיה ברשת (GitHub Pages)

- **האתר החי (הקורס והמעבדה):** https://malamud3.github.io/sound-functions-lab/
- **קובץ HTML יחיד להורדה/פתיחה אופליין:** https://malamud3.github.io/sound-functions-lab/dist/sound-functions-lab-standalone.html

## מבנה הפרויקט

```text
sound-functions-lab/
├── index.html                  # נקודת הכניסה הראשית לקורס
├── PEDAGOGICAL_GUIDE.md        # המדריך הנוירו-פדגוגי והדידקטי למורה
├── README.md                   # תיעוד ארכיטקטורה ופיתוח
├── css/
│   ├── theme.css               # משתני ערכות נושא (אולפן כהה / מקרן בהיר), reset ובידוד RTL/LTR
│   ├── components.css          # רכיבי UI משותפים (כפתורים, משוואות, מחוונים, טבלאות, בחנים)
│   └── course.css              # פריסת הקורס, מפת הקורס והמעבדה החופשית
├── js/
│   ├── core/
│   │   ├── math-engine.js      # מנוע מתמטי טהור, סולמות מוזיקליים, זיהוי שפיץ ו-formatSignedLTR
│   │   ├── audio-engine.js     # Web Audio API, מטרונום דלקרוז, פיצוי באס והשתקה מחוץ לגרף
│   │   └── canvas-renderer.js  # ציור High-DPI, קלידי תווים בציר y, וילון קולי ושרבוט אצבע
│   ├── data/
│   │   ├── curriculum-data.js  # 14 פונקציות, תרחישי דואט ומסלולי Reel
│   │   ├── challenges.js       # זוגות ניגודיים, שאלות בלש הצלילים ומחולל דינמי
│   │   └── course-curriculum.js# 4 יחידות, 8 שיעורים ו-25 שלבים מודרכים
│   └── ui/
│       ├── storage.js          # שמירת התקדמות ב-localStorage וקישורי URL Hash
│       ├── components.js       # בוני DOM משותפים (מחוונים, טבלאות, רשימות בחירה)
│       ├── step-renderers.js   # תבנית Strategy לכל 10 סוגי שלבי הקורס
│       ├── free-lab.js         # בקר עצמאי למעבדה החופשית ומסע הסרטון
│       └── course-app.js       # מתזמר ראשי רזה (RAF, מפת קורס, קיצורי מקלדת, visibilitychange)
├── scripts/
│   └── build.py                # בניית קובץ HTML עצמאי וארכיון ZIP לתיקיית dist/
├── tests/
│   └── run-tests.js            # בדיקות תחביר, קישוריות נכסים (אפס יתומים), מתמטיקה וקורס
└── dist/                       # תוצרי הפצה מוכנים לשליחה
    ├── sound-functions-lab-standalone.html
    └── sound-functions-lab-course.zip
```

## פקודות פיתוח

```bash
# הרצת כל בדיקות האיכות והיחידה
node tests/run-tests.js

# בניית קובץ HTML בודד וארכיון ZIP מוכן לשליחה בתיקיית dist/
python3 scripts/build.py

# שרת מקומי לפיתוח
python3 -m http.server 8765 --bind 127.0.0.1
```

## עיקרון תאימות חשוב
המערכת טוענת סקריפטים קלאסיים תחת מרחב השמות `window.SoundMath` (ללא `type="module"`), כדי שפתיחה ישירה בלחיצה כפולה (`file://`) תעבוד בכל דפדפן ללא שגיאות CORS.
