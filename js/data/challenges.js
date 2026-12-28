(function (root) {
  'use strict';

  const NS = (root.SoundMath = root.SoundMath || {});

  /**
   * Minimal Contrasting Pairs ("⚖️ אימון הבחנה A מול B" — Gordon / Kodaly).
   */
  const PAIRS_BANK = {
    1: [
      {
        id: 'p1_1',
        title: 'עלייה אחידה מול ירידה אחידה',
        question: 'איזה מהצלילים (A או B) מייצג פונקציה קווית יורדת (שיפוע שלילי)?',
        fnA: { presetId: 'linear_inc', params: { m: 0.75, b: -1 } },
        fnB: { presetId: 'linear_dec', params: { m: -0.75, b: 1 } },
        correct: 'B',
        explanation: 'בצליל A הגובה עלה ברציפות; בצליל B הגובה ירד בעקביות משמאל לימין — שיפוע שלילי!'
      },
      {
        id: 'p1_2',
        title: 'רציפה מול מדרגות בדידות',
        question: 'איזה מהצלילים מייצג פונקציית מדרגה (ערך שלם ⌊x⌋)?',
        fnA: { presetId: 'step', params: { a: 1, k: 0 } },
        fnB: { presetId: 'linear_inc', params: { m: 0.75, b: 0 } },
        correct: 'A',
        explanation: 'בצליל A שומעים החזקה שטוחה ואז קפיצה בדידה בכל שלם; בצליל B הגובה משתנה ברציפות.'
      },
      {
        id: 'p1_3',
        title: 'פונקציה קבועה מול עלייה מתונה',
        question: 'איזה צליל מייצג שיפוע אפס (קצב השתנות 0)?',
        fnA: { presetId: 'linear_inc', params: { m: 0.35, b: 1.5 } },
        fnB: { presetId: 'constant', params: { c: 1.5 } },
        correct: 'B',
        explanation: 'ב-B התדר אינו משתנה כלל לכל אורך הציר — קצב השתנות m = 0.'
      }
    ],
    2: [
      {
        id: 'p2_1',
        title: 'האטה חלקה מול שפיץ חד!',
        question: 'איזה צליל הוא פרבולה חלקה (x²) ולא ערך מוחלט (|x|)?',
        fnA: { presetId: 'abs', params: { a: 0.9, p: 0, k: -1 } },
        fnB: { presetId: 'quadratic', params: { a: 0.35, p: 0, k: -1 } },
        correct: 'B',
        explanation: 'בצליל B מרגישים האטה ורגיעה רגעית בקודקוד לפני ההאצה מעלה; ב-A הפנייה חדה וללא האטה!'
      },
      {
        id: 'p2_2',
        title: 'מינימום מול מקסימום',
        question: 'איזה צליל שייך לפרבולה "בוכה" (a < 0, בעלת נקודת מקסימום)?',
        fnA: { presetId: 'quadratic', params: { a: -0.35, p: 0, k: 3 } },
        fnB: { presetId: 'quadratic', params: { a: 0.35, p: 0, k: -2 } },
        correct: 'A',
        explanation: 'בצליל A הפונקציה מטפסת לפסגה בהירה באמצע ואז צונחת; ב-B היא יורדת לבור ואז ממריאה.'
      },
      {
        id: 'p2_3',
        title: 'נקודת קיצון מול נקודת פיתול',
        question: 'איזה צליל ממשיך לעלות גם אחרי שהוא מאט לרגע ב-x = 0 (כלומר x³)?',
        fnA: { presetId: 'quadratic', params: { a: 0.3, p: 0, k: -1 } },
        fnB: { presetId: 'cubic', params: { a: 0.14, k: 0 } },
        correct: 'B',
        explanation: 'ב-B (ax³) יש "נשימה קצרה" ב-x = 0 ואז המשך טיפוס באותו כיוון — נקודת פיתול!'
      }
    ],
    3: [
      {
        id: 'p3_1',
        title: 'אסימפטוטה אנכית מול תחום הגדרה',
        question: 'איזה צליל מייצג לוגריתם ln(x) (דממה מלאה בכל החצי השמאלי x ≤ 0)?',
        fnA: { presetId: 'reciprocal', params: { a: 2, k: 0 } },
        fnB: { presetId: 'ln', params: { a: 2, k: 0 } },
        correct: 'B',
        explanation: 'ב-B הדממה נמשכת לכל אורך x ≤ 0 ורק אז הפונקציה נכנסת ומאטה. ב-A (2/x) יש צליל גם משמאל ודממה רגעית רק ב-x = 0.'
      },
      {
        id: 'p3_2',
        title: 'גל מחזורי רך מול גל עם אסימפטוטות',
        question: 'איזה צליל מייצג פונקציית טנגנס a·tan(ωx)?',
        fnA: { presetId: 'tan', params: { a: 0.9, w: 0.6 } },
        fnB: { presetId: 'sine', params: { A: 2.5, w: 1.2, k: 0 } },
        correct: 'A',
        explanation: 'ב-A שומעים סדרת "שיגורים" עולים שנקטעים באסימפטוטה ומתחילים מחדש מלמטה — טנגנס!'
      },
      {
        id: 'p3_3',
        title: 'גידול מעריכי מול קצב קבוע',
        question: 'איזה צליל ממריא בקצב הולך וגדל (פונקציה מעריכית)?',
        fnA: { presetId: 'linear_inc', params: { m: 0.75, b: 0 } },
        fnB: { presetId: 'exp', params: { a: 1, b: 1.45, k: -1 } },
        correct: 'B',
        explanation: 'ב-B ההתחלה כמעט שטוחה ושקטה, ובחצי הימני הקצב מאיץ דרמטית — חותם הגידול המעריכי.'
      }
    ]
  };

  /**
   * Blind Listening ("בלש הצלילים") curated question bank organized by 3 levels.
   */
  const DETECTIVE_BANK = {
    1: [
      {
        id: 'd1_1',
        concept: 'slope',
        prompt: 'הקשיבו לצליל המסתורי: מהו אופי קצב ההשתנות של הפונקציה?',
        presetId: 'linear_inc',
        params: { m: 0.8, b: -1 },
        options: [
          'עולה בקצב קבוע (שיפוע חיובי)',
          'יורדת בקצב קבוע (שיפוע שלילי)',
          'קבועה לחלוטין (שיפוע אפס)',
          'יורדת ואז עולה (בעלת מינימום)'
        ],
        correctIndex: 0,
        explanation:
          'גובה הצליל עלה במרווחים זהים לחלוטין משמאל לימין — ללא האטה וללא האצה. זוהי החתימה המובהקת של פונקציה קווית עולה.'
      },
      {
        id: 'd1_2',
        concept: 'direction',
        prompt: 'איזו מהמשוואות הבאות מתאימה לצליל ששמעתם?',
        presetId: 'linear_dec',
        params: { m: -0.8, b: 1 },
        options: [
          'f(x) = 0.8x + 1',
          'f(x) = −0.8x + 1',
          'f(x) = 1',
          'f(x) = |x|'
        ],
        correctIndex: 1,
        explanation:
          'הצליל התחיל גבוה ובהיר, ירד בקצב אחיד, חצה את ציר x (נשמע פינג חד!) והמשיך לרדת לצליל חם מתחת לציר x.'
      },
      {
        id: 'd1_3',
        concept: 'sign',
        prompt: 'כמה פעמים הפונקציה חתכה את ציר x (או שינתה כיוון)?',
        presetId: 'constant',
        params: { c: 2.5 },
        options: [
          'אפס חיתוכים — הגובה קבוע וחיובי תמיד',
          'חיתוך אחד בעלייה',
          'שני חיתוכים עם נקודת מינימום',
          'שלושה חיתוכים מחזוריים'
        ],
        correctIndex: 0,
        explanation:
          'שמעתם צליל בהיר ויציב בגובה אחד לכל אורך המסע — לא היו חיתוכים עם ציר x ולא שינוי כיוון. זוהי f(x) = 2.5.'
      },
      {
        id: 'd1_4',
        concept: 'corner',
        prompt: 'הקשיבו להבדל שבין שני צידי המסלול: איזו פונקציה מתנגנת?',
        presetId: 'abs',
        params: { a: 0.9, p: 0, k: -2 },
        options: [
          'ישר עולה לכל אורך הדרך',
          'פונקציה קבועה שלילית',
          'יורדת בקצב קבוע ואז עולה בקצב קבוע (ערך מוחלט)',
          'פונקציית מדרגה בדידה'
        ],
        correctIndex: 2,
        explanation:
          'הקול ירד בקצב קבוע, הגיע לנקודת שפיץ נמוכה ב-x = 0, ושינה כיוון מיד לעלייה קבועה.'
      },
      {
        id: 'd1_5',
        concept: 'slope',
        prompt: 'מה מייחד את הצליל הזה לעומת פונקציה קווית רציפה?',
        presetId: 'step',
        params: { a: 1, k: 0 },
        options: [
          'הוא קופץ ממדרגה למדרגה שטוחה (פונקציית מדרגה)',
          'הוא מתעגל בצורה רכה כמו פרבולה',
          'הוא יורד בקצב הולך וגובר',
          'הוא משתתק בחצי השמאלי'
        ],
        correctIndex: 0,
        explanation:
          'פונקציית הערך השלם ⌊x⌋ נשארת שטוחה לכל אורך קטע של יחידה שלמה, וקופצת בצעד חד בכל x שלם.'
      }
    ],
    2: [
      {
        id: 'd2_1',
        concept: 'vertex',
        prompt: 'האם זו פרבולה חלקה או ערך מוחלט חד?',
        presetId: 'quadratic',
        params: { a: 0.3, p: 0, k: -2 },
        options: [
          'פרבולה "מחייכת" (a > 0): האטה חלקה בקודקוד',
          'פרבולה "בוכה" (a < 0): נקודת מקסימום',
          'ערך מוחלט (|x|): שפיץ חד בקצב קבוע',
          'פונקציה מעריכית עולה'
        ],
        correctIndex: 0,
        explanation:
          'שמתם לב שהקול "נרגע והאט" לפני ששינה כיוון בתחתית? האטה רכה זו היא החותם המובהק של פרבולה.'
      },
      {
        id: 'd2_2',
        concept: 'vertex',
        prompt: 'הקשיבו לכיוון הפנייה באמצע המסלול: מהי נקודת הקיצון?',
        presetId: 'quadratic',
        params: { a: -0.3, p: 0, k: 3 },
        options: [
          'מינימום ב-y = −3',
          'מקסימום ב-y = 3 (פרבולה "בוכה")',
          'אין קיצון — עולה תמיד',
          'שפיץ חד למטה'
        ],
        correctIndex: 1,
        explanation:
          'הצליל עלה, האט לפסגה גבוהה ובהירה ב-(0, 3), ולאחר מכן האץ מטה — פרבולה הפוכה עם מקסימום.'
      },
      {
        id: 'd2_3',
        concept: 'vertex',
        prompt: 'האם נקודת הקודקוד (ההיפוך) נמצאת באמצע, משמאל, או מימין לציר y?',
        presetId: 'quadratic',
        params: { a: 0.35, p: 2, k: -2 },
        options: [
          'במרכז (x = 0)',
          'משמאל לציר y (x = −2)',
          'מימין לציר y (x = +2)',
          'אין כלל נקודת היפוך'
        ],
        correctIndex: 2,
        explanation:
          'חלפה למעלה ממחצית הדרך לפני שנשמע רגע ההאטה וההיפוך! הסימן הסטריאו עבר לימין — הקודקוד יושב ב-(2, −2).'
      },
      {
        id: 'd2_4',
        concept: 'corner',
        prompt: 'איזו פונקציה מתנגנת — זהו את מיקום הפנייה ואופיה:',
        presetId: 'abs',
        params: { a: -0.9, p: -1.5, k: 3 },
        options: [
          'יורדת למינימום ואז עולה',
          'עולה בקצב קבוע לשפיץ חד בשמאל ויורדת בקצב קבוע',
          'עולה בלי הפסקה',
          'גל סינוס בעל 4 קיצונים'
        ],
        correctIndex: 1,
        explanation:
          'האזינו למיקום השפיץ (מוקדם בצד שמאל) ולשינוי הכיוון החד ללא האטה — ערך מוחלט הפוך!'
      }
    ],
    3: [
      {
        id: 'd3_1',
        concept: 'domain',
        prompt: 'באיזה חלק של הגרף יש דממה מוחלטת, ומדוע?',
        presetId: 'ln',
        params: { a: 2, k: 0 },
        options: [
          'דממה ב-x ≤ 0 כי זו ln(x) — תחום ההגדרה x > 0',
          'דממה ב-x > 0 כי זו מעריכית דועכת',
          'דממה ב-x = 0 בלבד כי זו 1/x',
          'דממה בכל נקודות השלמים'
        ],
        correctIndex: 0,
        explanation:
          'פונקציית הלוגריתם הטבעי ln(x) אינה מוגדרת עבור x ≤ 0, לכן המערכת שותקת עד לחציית ציר y!'
      },
      {
        id: 'd3_2',
        concept: 'domain',
        prompt: 'מה גורם להפסקת הצליל הקצרה באמצע ולקפיצה ממעמקים לגובה?',
        presetId: 'reciprocal',
        params: { a: 2, k: 0 },
        options: [
          'נקודת קיצון חלקה ב-x = 0',
          'אסימפטוטה אנכית ב-x = 0 בפונקציה 2/x',
          'מדרגת ערך שלם ⌊x⌋',
          'הזזה של גל סינוס'
        ],
        correctIndex: 1,
        explanation:
          'ב-f(x) = 2/x הצליל צולל אל מתחת לציר x, נחתך בחלוקה ב-0, ומיד חוזר מלמעלה וצונח שוב בהדרגה.'
      },
      {
        id: 'd3_3',
        concept: 'domain',
        prompt: 'הקשיבו לגובה ולמהירות השינוי ליד x = 0: מהי הפונקציה?',
        presetId: 'wiggle',
        params: { a: 1, w: 6 },
        options: [
          'גל סינוס רגיל בתדירות קבועה',
          'הרטט האינסופי x·sin(6/x) — נדחס והולך לאפס במרכז',
          'פונקציית טנגנס מחזורית',
          'פרבולה תלולה'
        ],
        correctIndex: 1,
        explanation:
          'רק x·sin(ω/x) יוצרת רעד שנדחס מהר יותר ויותר ליד אפס, ובו-זמנית מתכווץ לתוך מעטפת הגובה |x|!'
      },
      {
        id: 'd3_4',
        concept: 'domain',
        prompt: 'שמעתם סדרה של "שיגורים" עולים שחוזרים שוב ושוב מלמטה למעלה:',
        presetId: 'tan',
        params: { a: 0.9, w: 0.6 },
        options: [
          'פונקציית טנגנס a·tan(ωx)',
          'פונקציה מעריכית eˣ',
          'פונקציה ממעלה שלישית x³',
          'גל סינוס רגיל'
        ],
        correctIndex: 0,
        explanation:
          'טנגנס היא מחזורית אך כוללת אסימפטוטות אנכיות — לכן בכל מחזור הצליל ממריא לשמים ונפתח מחדש מלמטה!'
      },
      {
        id: 'd3_5',
        concept: 'vertex',
        prompt: 'הפוגה רכה ושקטה מאוד באמצע, ואז המשך עלייה באותו כיוון — מי זו?',
        presetId: 'cubic',
        params: { a: 0.14, k: 0 },
        options: [
          'פרבולה מחייכת x²',
          'פונקציה ממעלה שלישית ax³ (נקודת פיתול)',
          'ערך מוחלט |x|',
          'קו ישר עולה'
        ],
        correctIndex: 1,
        explanation:
          'ב-ax³ השיפוע מתאפס לרגע ב-x = 0 (תחושה של נשימה קצרה), אבל במקום להסתובב למטה היא ממשיכה לטפס!'
      }
    ]
  };

  /**
   * Shuffle options deterministically-safe while keeping track of the correct index.
   */
  function shuffleQuestion(q) {
    const hasFb = Array.isArray(q.optionFeedback);
    const pairs = q.options.map(function (text, idx) {
      return {
        text: text,
        isCorrect: idx === q.correctIndex,
        feedback: hasFb ? (q.optionFeedback[idx] || null) : null
      };
    });
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pairs[i];
      pairs[i] = pairs[j];
      pairs[j] = tmp;
    }
    const out = Object.assign({}, q, {
      options: pairs.map(function (p) { return p.text; }),
      correctIndex: pairs.findIndex(function (p) { return p.isCorrect; })
    });
    if (hasFb) {
      out.optionFeedback = pairs.map(function (p) { return p.feedback; });
    }
    return out;
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  /**
   * Procedural question generator so students cannot memorize answer positions or fixed items.
   */
  function generateProceduralDetective(level) {
    const lvl = Number(level) || 1;
    if (lvl === 1) {
      const kind = pickRandom(['inc', 'dec', 'const', 'step']);
      if (kind === 'inc') {
        const m = pickRandom([0.5, 0.75, 1, 1.25]);
        const b = pickRandom([-2, -1, 0, 1]);
        return shuffleQuestion({
          id: 'gen_1_inc_' + Date.now(),
          concept: 'slope',
          prompt: 'שאלה אקראית: מהו קצב ההשתנות של הפונקציה ששמעתם?',
          presetId: 'linear_inc',
          params: { m: m, b: b },
          options: [
            'קווית עולה בקצב קבוע (m > 0)',
            'קווית יורדת בקצב קבוע (m < 0)',
            'פונקציה קבועה (m = 0)',
            'פרבולה בעלת מינימום'
          ],
          correctIndex: 0,
          explanation: 'הצליל עלה באופן אחיד ללא האטה או האצה — שיפוע m = ' + m + '.'
        });
      }
      if (kind === 'dec') {
        const m = pickRandom([-0.5, -0.75, -1]);
        const b = pickRandom([-1, 0, 1, 2]);
        return shuffleQuestion({
          id: 'gen_1_dec_' + Date.now(),
          concept: 'direction',
          prompt: 'שאלה אקראית: איזה תיאור מתאים לצליל המסתורי?',
          presetId: 'linear_dec',
          params: { m: m, b: b },
          options: [
            'יורדת בקצב קבוע (m < 0)',
            'עולה בקצב קבוע (m > 0)',
            'מדרגת ערך שלם ⌊x⌋',
            'ערך מוחלט בעל מקסימום'
          ],
          correctIndex: 0,
          explanation: 'זיהיתם ירידה אחידה משמאל לימין עם שיפוע m = ' + m + '.'
        });
      }
      if (kind === 'const') {
        const c = pickRandom([-3, -1.5, 1.5, 3]);
        return shuffleQuestion({
          id: 'gen_1_const_' + Date.now(),
          concept: 'sign',
          prompt: 'שאלה אקראית: האם הגובה השתנה לאורך ציר x?',
          presetId: 'constant',
          params: { c: c },
          options: [
            'לא — פונקציה קבועה (m = 0)',
            'כן — עלתה בקצב קבוע',
            'כן — ירדה בקצב קבוע',
            'כן — התנדנדה הלוך ושוב'
          ],
          correctIndex: 0,
          explanation: 'הגובה נותר קבוע ב-y = ' + c + ' לכל אורך הדרך.'
        });
      }
      return shuffleQuestion({
        id: 'gen_1_step_' + Date.now(),
        concept: 'slope',
        prompt: 'שאלה אקראית: איזו פונקציה יוצרת קפיצות מדרגה קבועות?',
        presetId: 'step',
        params: { a: pickRandom([0.75, 1]), k: pickRandom([-1, 0, 1]) },
        options: [
          'פונקציית מדרגה ⌊x⌋',
          'פונקציה קווית רציפה',
          'פרבולה חלקה',
          'פונקציה מעריכית'
        ],
        correctIndex: 0,
        explanation: 'שמעתם מקטעים שטוחים עם קפיצה חדה בכל מספר שלם.'
      });
    }

    if (lvl === 2) {
      const p = pickRandom([-2, 0, 2]);
      const isQuad = Math.random() > 0.4;
      const sign = Math.random() > 0.5 ? 1 : -1;
      const sideText = p < 0 ? 'משמאל לציר y (x < 0)' : p > 0 ? 'מימין לציר y (x > 0)' : 'בדיוק במרכז (x = 0)';
      if (isQuad) {
        return shuffleQuestion({
          id: 'gen_2_q_' + Date.now(),
          concept: 'vertex',
          prompt: 'שאלה אקראית: איפה נמצא קודקוד הפרבולה והאם הוא מינימום או מקסימום?',
          presetId: 'quadratic',
          params: { a: sign * 0.3, p: p, k: sign > 0 ? -2 : 2 },
          options: [
            (sign > 0 ? 'מינימום ' : 'מקסימום ') + sideText,
            (sign > 0 ? 'מקסימום ' : 'מינימום ') + sideText,
            'אין קיצון — עולה תמיד',
            'שפיץ חד במרכז'
          ],
          correctIndex: 0,
          explanation: 'רגע ההאטה וההיפוך הופיע ' + sideText + ' והכיוון תואם ל' + (sign > 0 ? 'מינימום.' : 'מקסימום.')
        });
      }
      return shuffleQuestion({
        id: 'gen_2_a_' + Date.now(),
        concept: 'corner',
        prompt: 'שאלה אקראית: האם זו פנייה חלקה (פרבולה) או שפיץ חד (ערך מוחלט)?',
        presetId: 'abs',
        params: { a: sign * 0.85, p: p, k: sign > 0 ? -2 : 2 },
        options: [
          'ערך מוחלט — שפיץ חד ' + sideText,
          'פרבולה חלקה עם האטה ברורה',
          'קו ישר ללא שינוי כיוון',
          'פונקציית סינוס מחזורית'
        ],
        correctIndex: 0,
        explanation: 'הפנייה הייתה חדה וללא האטה ' + sideText + ' — החותם של ערך מוחלט.'
      });
    }

    // Level 3 procedural
    const mode3 = pickRandom(['ln', 'exp', 'sine', 'wiggle']);
    if (mode3 === 'sine') {
      const w = pickRandom([1, 1.5, 2.2]);
      return shuffleQuestion({
        id: 'gen_3_sin_' + Date.now(),
        concept: 'domain',
        prompt: 'שאלה אקראית: איזו פונקציה מחזורית רכה מתנגנת?',
        presetId: 'sine',
        params: { A: pickRandom([2, 3]), w: w, k: 0 },
        options: [
          'גל סינוס מחזורי A·sin(ωx)',
          'פונקציית טנגנס עם אסימפטוטות',
          'לוגריתם ln(x)',
          'מעלה שלישית ax³'
        ],
        correctIndex: 0,
        explanation: 'התנודה רציפה, רכה וחוזרת במרווחים קבועים — גל סינוס.'
      });
    }
    if (mode3 === 'exp') {
      return shuffleQuestion({
        id: 'gen_3_exp_' + Date.now(),
        concept: 'domain',
        prompt: 'שאלה אקראית: התחלה שקטה ושטוחה ואז המראה מואצת — מי זו?',
        presetId: 'exp',
        params: { a: 1, b: pickRandom([1.35, 1.5]), k: -1 },
        options: [
          'פונקציה מעריכית (b > 1)',
          'פונקציה לוגריתמית ln(x)',
          'פונקציה קווית עולה',
          'ערך מוחלט'
        ],
        correctIndex: 0,
        explanation: 'בפונקציה מעריכית עולה הקצב מאיץ ללא הפסקה מימין.'
      });
    }
    if (mode3 === 'ln') {
      return shuffleQuestion({
        id: 'gen_3_ln_' + Date.now(),
        concept: 'domain',
        prompt: 'שאלה אקראית: דממה בחצי השמאלי ואז עלייה שמאטה בהדרגה:',
        presetId: 'ln',
        params: { a: pickRandom([1.8, 2.2]), k: 0 },
        options: [
          'לוגריתמית a·ln(x)',
          'מעריכית a·bˣ',
          'הופכית a/x',
          'טנגנס a·tan(ωx)'
        ],
        correctIndex: 0,
        explanation: 'תחום ההגדרה של ln(x) הוא x > 0 בלבד!'
      });
    }
    return shuffleQuestion({
      id: 'gen_3_wig_' + Date.now(),
      concept: 'domain',
      prompt: 'שאלה אקראית: תנודות שנדחסות ומתכווצות לאפס סביב x = 0:',
      presetId: 'wiggle',
      params: { a: 1, w: pickRandom([5, 7, 9]) },
      options: [
        'הרטט האינסופי x·sin(ω/x)',
        'גל סינוס פשוט',
        'פרבולה תלולה',
        'פונקציית מדרגה'
      ],
      correctIndex: 0,
      explanation: 'זוהי החתימה המיוחדת של x·sin(ω/x) — משפט הסנדוויץ\' באוזן!'
    });
  }

  function getDetectiveQuestion(level, index) {
    const bank = DETECTIVE_BANK[level] || DETECTIVE_BANK[1];
    if (index < bank.length) {
      return shuffleQuestion(bank[index]);
    }
    return generateProceduralDetective(level);
  }

  /**
   * Tuning Challenge ("מכווני הצלילים") targets by difficulty level.
   */
  const TUNING_TARGETS = {
    1: [
      {
        id: 't1_1',
        presetId: 'linear_inc',
        title: 'כוונו את השיפוע m ואת החיתוך b של הקו הישר',
        hint: 'שיפוע חיובי עולה בקצב קבוע; b קובע איפה הקול חוצה את ציר y (הנקישה באמצע).',
        targetParams: { m: 0.75, b: -1 },
        startParams: { m: 0.25, b: 2 }
      },
      {
        id: 't1_2',
        presetId: 'linear_dec',
        title: 'כוונו את הישר היורד כך שיתלכד עם צליל המטרה',
        hint: 'האזינו לקצב הירידה (m שלילי) ולגובה ההתחלה (b).',
        targetParams: { m: -0.75, b: 1.5 },
        startParams: { m: -1.5, b: -1 }
      },
      {
        id: 't1_3',
        presetId: 'linear_inc',
        title: 'אתגר שיפוע עדין',
        hint: 'האם צליל המטרה עולה מהר יותר או לאט יותר מהצליל שלכם?',
        targetParams: { m: 0.5, b: 1.5 },
        startParams: { m: 1.25, b: -1.5 }
      }
    ],
    2: [
      {
        id: 't2_1',
        presetId: 'abs',
        title: 'כוונו את פונקציית הערך המוחלט (מיקום השפיץ והפתיחה)',
        hint: 'שימו לב בצד שמאל או ימין איפה הצליל הופך כיוון (p), וכמה נמוך הוא מגיע (k).',
        targetParams: { a: 0.75, p: 1, k: -2 },
        startParams: { a: 1, p: -2, k: 1 }
      },
      {
        id: 't2_2',
        presetId: 'quadratic',
        title: 'כוונו את הפרבולה (פתיחה a, קודקוד p, k)',
        hint: 'בדקו אם צליל המטרה יורד-ועולה (a>0) או עולה-ויורד (a<0), ואיפה רגע ההאטה.',
        targetParams: { a: 0.3, p: -1, k: -2 },
        startParams: { a: 0.7, p: 2, k: 1 }
      },
      {
        id: 't2_3',
        presetId: 'quadratic',
        title: 'פרבולה הפוכה ("בוכה")',
        hint: 'קודם הפכו את סימן a כך שהצליל יגיע לפסגה, ואז הזיזו את p ו-k.',
        targetParams: { a: -0.3, p: 1, k: 3 },
        startParams: { a: 0.3, p: -1, k: -1 }
      }
    ],
    3: [
      {
        id: 't3_1',
        presetId: 'sine',
        title: 'כוונו את גל הסינוס (משרעת A, תדירות ω, קו אמצע k)',
        hint: 'כמה גלים שומעים? זה ω. כמה גבוה-נמוך הגל מגיע? זה A.',
        targetParams: { A: 2.5, w: 1.4, k: 0 },
        startParams: { A: 1.0, w: 0.6, k: 1.5 }
      },
      {
        id: 't3_2',
        presetId: 'exp',
        title: 'כוונו את הפונקציה המעריכית (a, b, k)',
        hint: 'בצד שמאל היא מתיישרת סביב k. ככל ש-b גדול יותר כך היא ממריאה מהר יותר.',
        targetParams: { a: 1, b: 1.4, k: -1 },
        startParams: { a: 1, b: 0.7, k: 1 }
      }
    ]
  };

  NS.PAIRS_BANK = PAIRS_BANK;
  NS.DETECTIVE_BANK = DETECTIVE_BANK;
  NS.TUNING_TARGETS = TUNING_TARGETS;
  NS.shuffleQuestion = shuffleQuestion;
  NS.getDetectiveQuestion = getDetectiveQuestion;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = NS;
  }
})(typeof window !== 'undefined' ? window : globalThis);
