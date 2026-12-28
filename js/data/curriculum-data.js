(function (root) {
  'use strict';

  const NS = (root.SoundMath = root.SoundMath || {});

  const TIERS = [
    { id: 'tier1', label: "שכבה 1 · ז'–ח' (קצב קבוע)" },
    { id: 'tier2', label: "שכבה 2 · ט' (קצב משתנה וקיצון)" },
    { id: 'tier3', label: 'שכבה 3 · העשרה וסרטון MathMotion' },
    { id: 'tier4', label: 'שכבה 4 · חקר חופשי' }
  ];

  const PRESETS = [
    // ---------- Tier 1: Constant rate of change (Grades 7-8) ----------
    {
      id: 'constant',
      tier: 'tier1',
      name: 'פונקציה קבועה',
      shortLabel: 'f(x) = c',
      grade: "ז'–ח'",
      badge: 'קצב השתנות 0',
      inReel: false,
      defaultParams: { c: 2 },
      sliders: [
        { key: 'c', label: 'גובה קבוע (c)', min: -5, max: 5, step: 0.5, color: 'var(--param-1)' }
      ],
      neuroNote:
        'צליל רציף בגובה אחיד משמש עבור המוח "קו ייחוס" (Anchor Pitch). ברגע שמשנים את c, המוח משווה מיד למרכז הטונאלי דו4 (y=0) וחש בפער שבין צליל חיובי בהיר (מעל ציר x) לצליל שלילי חם ועמוק (מתחת לציר x).',
      mathNote:
        'השיפוע הוא m = 0: עבור כל קפיצה של x, ערך ה-y אינו משתנה (Δy = 0). טעות נפוצה בחטיבה היא לחשוב שפונקציה קבועה "אינה פונקציה" — כאן שומעים שהיא מחזירה פלט תקני ויציב לכל קלט x.',
      inquiryQuestion:
        'הורידו את c ל-0. מדוע נשמע שהפונקציה מתיישבת בדיוק על קו הייחוס? מה יקרה לחיתוך עם ציר x כש-c ≠ 0?'
    },
    {
      id: 'linear_inc',
      tier: 'tier1',
      name: 'קווית עולה',
      shortLabel: 'mx + b (m > 0)',
      grade: "ח'",
      badge: 'קצב קבוע חיובי',
      inReel: false,
      defaultParams: { m: 1, b: -1 },
      sliders: [
        { key: 'm', label: 'שיפוע / קצב (m)', min: 0.25, max: 3, step: 0.25, color: 'var(--param-1)' },
        { key: 'b', label: 'חיתוך עם ציר y (b)', min: -4, max: 4, step: 0.5, color: 'var(--param-2)' }
      ],
      neuroNote:
        'הודות לחוק ובר-פכנר, מערכת השמיעה תופסת עלייה אחידה ב-y כעלייה שווה בחצאי-טונים. לכן הישר נשמע כסולם מושלם לחלוטין! במצב "מדרגות Δx=1" תשמעו מרווחים מוזיקליים זהים בכל צעד.',
      mathNote:
        'במשוואה y = mx + b, המקדם m הוא קצב ההשתנות (כמה y גדל כש-x גדל ב-1). החלפת b משנה את "נקודת ההתחלה" המוזיקלית אך משאירה את המרווח בין התווים זהה לחלוטין.',
      inquiryQuestion:
        'הפעילו את מצב "מדרגות Δx=1". הכפילו את m מ-1 ל-2 — כיצד משתנה המרווח המוזיקלי בין שני צעדים עוקבים?'
    },
    {
      id: 'linear_dec',
      tier: 'tier1',
      name: 'קווית יורדת',
      shortLabel: 'mx + b (m < 0)',
      grade: "ח'",
      badge: 'קצב קבוע שלילי',
      inReel: false,
      defaultParams: { m: -1, b: 2 },
      sliders: [
        { key: 'm', label: 'שיפוע שלילי (m)', min: -3, max: -0.25, step: 0.25, color: 'var(--param-1)' },
        { key: 'b', label: 'חיתוך עם ציר y (b)', min: -4, max: 4, step: 0.5, color: 'var(--param-2)' }
      ],
      neuroNote:
        'הירידה האחידה בגובה הצליל (Pitch Contour) מאפשרת הבחנה אינטואיטיבית ומהירה בין "שליליות" של השיפוע (מתי הצליל יורד) לבין "שליליות" של הערך y (מתי הצליל הופך חם וכהה מתחת לציר x).',
      mathNote:
        'אחת הטעויות הנפוצות ביותר בחטיבה היא לבלבל בין פונקציה יורדת לפונקציה שלילית. האזינו לנקודת החיתוך עם ציר x: לפני החיתוך הפונקציה יורדת אבל עדיין חיובית (בהירה)!',
      inquiryQuestion:
        'באילו ערכי x הצליל הוא גם יורד וגם בהיר (חיובי)? באיזו נקודה נשמע "פינג" המעבר משלילית לחיובית?'
    },
    {
      id: 'step',
      tier: 'tier1',
      name: 'פונקציית מדרגה (ערך שלם)',
      shortLabel: '⌊x⌋',
      grade: "ח'–ט' (העשרה)",
      badge: 'קפיצות בדידות',
      inReel: false,
      defaultParams: { a: 1, k: 0 },
      sliders: [
        { key: 'a', label: 'גובה מדרגה (a)', min: 0.5, max: 2, step: 0.5, color: 'var(--param-1)' },
        { key: 'k', label: 'הזזה אנכית (k)', min: -3, max: 3, step: 0.5, color: 'var(--param-2)' }
      ],
      neuroNote:
        'זוהי הגרסה הצלילית של ניגוד "רציף מול בדיד": האוזן שומעת קו שטוח ("מוחזק") ופתאום קפיצת תו מוגדרת בכל מספר שלם. מעבר זה מחזק את התפיסה של פונקציות מוגדרות לשיעורים (מחיר מונית, חניון, מדרגות מס).',
      mathNote:
        'לכל x, הפונקציה מחזירה את השלם הגדול ביותר הקטן או שווה לו. שימו לב לקפיצות בכל x שלם: הגרף אינו רציף, ולכן אין משמעות לשיפוע בנקודות הקפיצה.',
      inquiryQuestion:
        'האם אפשר למדל בעזרת צליל זה מחיר חניון שנגבה "לכל שעה או חלק ממנה"? מה משמעות a בסיפור הזה?'
    },

    // ---------- Tier 2: Changing rate & extrema (Grade 9) ----------
    {
      id: 'quadratic',
      tier: 'tier2',
      name: 'פרבולה (ריבועית)',
      shortLabel: 'a(x−p)² + k',
      grade: "ט'",
      badge: 'כוכבת הסרטון · קיצון',
      inReel: true,
      reelOrder: 1,
      reelDuration: 4.5,
      defaultParams: { a: 0.4, p: 0, k: -1 },
      sliders: [
        { key: 'a', label: 'פתיחה וכיוון (a)', min: -1.5, max: 1.5, step: 0.1, color: 'var(--param-1)' },
        { key: 'p', label: 'הזזה אופקית — קודקוד (p)', min: -3, max: 3, step: 0.5, color: 'var(--param-2)' },
        { key: 'k', label: 'הזזה אנכית — קודקוד (k)', min: -4, max: 4, step: 0.5, color: 'var(--param-3)' }
      ],
      neuroNote:
        'הצליל מאט ככל שמתקרבים לקודקוד, נרגע לרגע בנקודת הקיצון ("תו ההיפוך"), ואז מאיץ בחזרה לכיוון ההפוך בסימטריה מושלמת. אפקט האצת התדר מייצר תחושת "נפילה והמראה" פיזיקלית שקשה לשכוח.',
      mathNote:
        'בפונקציה ריבועית קצב ההשתנות אינו אחיד! במצב "מדרגות Δx=1" תראו ותשמעו שהפרשי ה-Δy משתנים בעצמם בצורה קבועה (הפרש שני קבוע = 2a). בדקו מה קורה כשמחליפים את סימן a מחיובי לשלילי.',
      inquiryQuestion:
        'הפעילו "מדרגות Δx=1" והביטו בעמודת ההפרשים Δy בטבלה: איזו תבנית מוזיקלית ומתמטית נוצרת?'
    },
    {
      id: 'abs',
      tier: 'tier2',
      name: 'ערך מוחלט',
      shortLabel: 'a|x−p| + k',
      grade: "ח'–ט'",
      badge: 'כוכבת הסרטון · שפיץ',
      inReel: true,
      reelOrder: 3,
      reelDuration: 4.0,
      defaultParams: { a: 1, p: 0, k: 0 },
      sliders: [
        { key: 'a', label: 'שיפוע ענפים (a)', min: -2, max: 2, step: 0.25, color: 'var(--param-1)' },
        { key: 'p', label: 'הזזה אופקית (p)', min: -3, max: 3, step: 0.5, color: 'var(--param-2)' },
        { key: 'k', label: 'הזזה אנכית (k)', min: -4, max: 4, step: 0.5, color: 'var(--param-3)' }
      ],
      neuroNote:
        'השוואה שמיעתית ישירה בין |x| ל-x² היא רגע "אהה!" נוירו-פדגוגי: שתי הפונקציות יורדות ועולות בסימטריה, אבל ב-|x| אין האטה לפני הקודקוד — היא "קופצת" בשינוי כיוון חד (שפיץ) כמו כדור שפוגע בקיר!',
      mathNote:
        'משני צידי הקודקוד (x = p) קצב ההשתנות קבוע בגודלו והפוך בסימנו (|m| = |a|). בנקודת הקודקוד עצמה השיפוע קופץ מ-−a ל-+a ללא מעבר חלק דרך 0.',
      inquiryQuestion:
        'האזינו ל-f(x) = |x| ואז ל-f(x) = 0.35x². איך תוכלו להבדיל ביניהן בעיניים עצומות?'
    },
    {
      id: 'cubic',
      tier: 'tier2',
      name: 'פולינום מעלה שלישית',
      shortLabel: 'ax³ + k',
      grade: "ט' (העשרה)",
      badge: 'נקודת פיתול',
      inReel: false,
      defaultParams: { a: 0.12, k: 0 },
      sliders: [
        { key: 'a', label: 'מתיחה וכיוון (a)', min: -0.4, max: 0.4, step: 0.04, color: 'var(--param-1)' },
        { key: 'k', label: 'הזזה אנכית (k)', min: -3, max: 3, step: 0.5, color: 'var(--param-2)' }
      ],
      neuroNote:
        'הצליל מאט וכמעט "נח" ב-x = 0 — אך במקום להסתובב אחורה כמו בפרבולה, הוא ממשיך באותו כיוון ומאיץ מחדש! זוהי דרך חושית נדירה לחוות נקודת פיתול (Inflection Point) שעליה פונקציה עולה תמיד.',
      mathNote:
        'טעות נפוצה היא להסיק שאם השיפוע מתאפס בנקודה מסוימת (f′(0) = 0), חייבת להיות שם נקודת קיצון. ב-x³ שומעים שהקצב מאט ל-0 ואז חוזר לעלות.',
      inquiryQuestion:
        'מדוע x³ נשמעת כאילו היא "עוצרת לנשימה" ב-x = 0 אך אינה יורדת חזרה כמו x²?'
    },

    // ---------- Tier 3: Enrichment & MathMotion Reel Stars ----------
    {
      id: 'sine',
      tier: 'tier3',
      name: 'גל סינוס',
      shortLabel: 'A·sin(ωx) + k',
      grade: 'העשרה',
      badge: 'כוכבת הסרטון · מחזוריות',
      inReel: true,
      reelOrder: 2,
      reelDuration: 4.5,
      defaultParams: { A: 2.5, w: 1.2, k: 0 },
      sliders: [
        { key: 'A', label: 'משרעת / גובה גל (A)', min: 0.5, max: 4.5, step: 0.25, color: 'var(--param-1)' },
        { key: 'w', label: 'תדירות / צפיפות (ω)', min: 0.4, max: 3, step: 0.2, color: 'var(--param-2)' },
        { key: 'k', label: 'קו אמצע (k)', min: -2.5, max: 2.5, step: 0.5, color: 'var(--param-3)' }
      ],
      neuroNote:
        'מנגינת "סירנה רכה" מחזורית המפעילה ציפייה קצבית (Predictive Coding) באזורי השמיעה והתנועה במוח. הגדלת ω מאיצה את קצב המחזור והופכת את האפקט לרעד מוזיקלי (Vibrato).',
      mathNote:
        'פונקציה מחזורית חוזרת על עצמה במרווחים קבועים T = 2π/ω. המשרעת A שולטת בטווח (גבולות הגובה), ו-k מזיז את קו האמצע של התנודה.',
      inquiryQuestion:
        'איך שינוי המשרעת A נשמע שונה לחלוטין משינוי התדירות ω?'
    },
    {
      id: 'exp',
      tier: 'tier3',
      name: 'מעריכית',
      shortLabel: 'a·bˣ + k',
      grade: 'העשרה',
      badge: 'כוכבת הסרטון · המראה',
      inReel: true,
      reelOrder: 4,
      reelDuration: 4.2,
      defaultParams: { a: 1, b: 1.5, k: 0 },
      sliders: [
        { key: 'a', label: 'ערך התחלתי (a)', min: 0.3, max: 2.5, step: 0.1, color: 'var(--param-1)' },
        { key: 'b', label: 'בסיס הגדילה (b)', min: 0.4, max: 2.7, step: 0.1, color: 'var(--param-2)' },
        { key: 'k', label: 'אסימפטוטה אופקית (k)', min: -3, max: 3, step: 0.5, color: 'var(--param-3)' }
      ],
      neuroNote:
        'מתחילה ב"לחישה שקטה וכמעט ישרה" בצד שמאל, ומפתיעה בהאצה אדירה לשמים בצד ימין. הדואליות של "שקט ארוך ואז זינוק" צורבת בזיכרון את המשמעות של גידול מעריכי (ריבית דריבית, מגפות, התרבות תאים).',
      mathNote:
        'כאשר b > 1 הפונקציה גדלה במהירות ההולכת וגוברת; כאשר 0 < b < 1 היא דועכת לעבר k. שימו לב שהיא לעולם אינה חוצה את קו האסימפטוטה y = k.',
      inquiryQuestion:
        'העבירו את b לערך 0.6 — כיצד משתנה סיפור הצליל לעומת b = 1.6?'
    },
    {
      id: 'ln',
      tier: 'tier3',
      name: 'לוגריתמית',
      shortLabel: 'a·ln(x) + k',
      grade: 'העשרה',
      badge: 'כוכבת הסרטון · תחום הגדרה',
      inReel: true,
      reelOrder: 5,
      reelDuration: 4.2,
      defaultParams: { a: 2, k: 0 },
      sliders: [
        { key: 'a', label: 'סקאלה אנכית (a)', min: 0.5, max: 3.5, step: 0.25, color: 'var(--param-1)' },
        { key: 'k', label: 'הזזה אנכית (k)', min: -3, max: 3, step: 0.5, color: 'var(--param-2)' }
      ],
      neuroNote:
        'השקט המוחלט בכל החצי השמאלי (x ≤ 0) הוא דרך בלתי-נשכחת ללמד "תחום הגדרה": ב-x ≤ 0 הפונקציה אינה קיימת, לכן אין צליל! וכשנכנסים ל-x > 0, הצליל "מתפרץ" ממעמקים ומאט בהדרגה.',
      mathNote:
        'פונקציית הלוגריתם הטבעי ln(x) היא הפונקציה ההופכית של eˣ. היא עולה תמיד עבור x > 0 אך קצב ההשתנות שלה הולך וקטן — ההפך הגמור מההאצה המעריכית.',
      inquiryQuestion:
        'השוו את השמיעה של ln(x) מול eˣ: איך שומעים שהאחת היא "תמונת הראי" של השנייה?'
    },
    {
      id: 'reciprocal',
      tier: 'tier3',
      name: 'הופכית (היפרבולה)',
      shortLabel: 'a / x + k',
      grade: "ח'–ט' (יחס הפוך)",
      badge: 'אסימפטוטה אנכית',
      inReel: false,
      defaultParams: { a: 2, k: 0 },
      sliders: [
        { key: 'a', label: 'קבוע יחס הפוך (a)', min: -4, max: 4, step: 0.5, color: 'var(--param-1)' },
        { key: 'k', label: 'הזזה אנכית (k)', min: -3, max: 3, step: 0.5, color: 'var(--param-2)' }
      ],
      neuroNote:
        'הצליל צולל אל הקצה התחתון, נחתך בשבריר שנייה של דממה מוחלטת ב-x = 0 (האסימפטוטה האנכית — "אסור לחלק באפס!"), ומופיע פתאום מהגבהים. זה יוצר תחושה חזקה של חוסר רציפות.',
      mathNote:
        'מדגימה יחס הפוך (x · y = a): ככל ש-x מתקרב ל-0 כך |y| גדל ללא גבול. בגלל שאסור לחלק ב-0, הגרף מתפצל לשני ענפים נפרדים.',
      inquiryQuestion:
        'מדוע יש "הפסקת צליל" חדה באמצע המסע דווקא ב-x = 0? מה קורה לשני צידי ההפסקה?'
    },
    {
      id: 'tan',
      tier: 'tier3',
      name: 'טנגנס',
      shortLabel: 'a·tan(ωx)',
      grade: 'העשרה',
      badge: 'כוכבת הסרטון · חזרתיות אנכית',
      inReel: true,
      reelOrder: 6,
      reelDuration: 4.5,
      defaultParams: { a: 0.9, w: 0.6 },
      sliders: [
        { key: 'a', label: 'גובה יחסי (a)', min: 0.4, max: 2, step: 0.1, color: 'var(--param-1)' },
        { key: 'w', label: 'צפיפות אסימפטוטות (ω)', min: 0.3, max: 1.2, step: 0.1, color: 'var(--param-2)' }
      ],
      neuroNote:
        'רצף של "שיגורי רקטה" מחזוריים: כל ענף עולה בהאצה לשמים, נקטע באסימפטוטה ומתחיל מחדש מהמעמקים. המוח לומד לזהות מחזוריות שמשולבת באי-רציפות.',
      mathNote:
        'tan(x) = sin(x)/cos(x), ולכן בכל נקודה שבה cos(ωx) = 0 נוצרת אסימפטוטה אנכית (המקבילה הקולית לקפיצה שקטה מהתקרה לרצפה).',
      inquiryQuestion:
        'בכמה "שיגורי עלייה" שונים עוברת הפונקציה בין x = −6 ל-x = 6 כשמשנים את ω ל-1?'
    },
    {
      id: 'wiggle',
      tier: 'tier3',
      name: 'הרטט האינסופי',
      shortLabel: 'a·x·sin(ω/x)',
      grade: 'העשרה · אפקט הוואו',
      badge: 'שיא הסרטון של MathMotion',
      inReel: true,
      reelOrder: 7,
      reelDuration: 5.5,
      defaultParams: { a: 1, w: 6 },
      sliders: [
        { key: 'a', label: 'מעטפת גובה (a)', min: 0.4, max: 1.5, step: 0.1, color: 'var(--param-1)' },
        { key: 'w', label: 'דחיסות תנודות (ω)', min: 2, max: 12, step: 1, color: 'var(--param-2)' }
      ],
      neuroNote:
        'פונקציית השיא שהפכה את הסרטון לוויראלי: התנודות נדחסות אינסוף פעמים ככל שמתקרבים ל-x = 0 בעוד הגובה ("מעטפת ה-|x|") דווקא נחנק לאפס! המוח שומע התכנסות גבולית: התדר מאיץ בלי הפסקה אבל המשרעת נרגעת ונסגרת.',
      mathNote:
        'הביטוי x·sin(ω/x) תחום בין y = |x| ל-y = −|x|. לכן למרות ש-sin(ω/x) מתנדנדת ללא הרף ליד 0, הגבול ב-x → 0 הוא 0 — המחשה מרהיבה ל"משפט הסנדוויץ\'".',
      inquiryQuestion:
        'הגדילו את ω ל-10 והאזינו בזהירות לאזור שסביב x = 0: מה קורה לגובה הצליל לעומת מהירות השינוי שלו?'
    },

    // ---------- Tier 4: Free expression ----------
    {
      id: 'custom',
      tier: 'tier4',
      name: 'פונקציה חופשית',
      shortLabel: 'הקלדת ביטוי',
      grade: 'הכל',
      badge: 'חקר עצמאי',
      inReel: false,
      defaultParams: { expr: '0.5*x^2 - 2' },
      sliders: [],
      neuroNote:
        'שליטה פעילה (Active Generation Effect): כשתלמידים ממציאים משוואה משלהם ומנסים "להלחין" צליל ספציפי, הקידוד בזיכרון ארוך הטווח חזק פי כמה מצפייה פסיבית.',
      mathNote:
        'תומך בכפל מרומז (למשל 2x+1), חזקות (^), סוגריים, ערך מוחלט |x|, והפונקציות: sin, cos, tan, abs, sqrt, ln, log, exp, floor. נסו: x*sin(6/x) או 3*cos(x) - 0.3*x.',
      inquiryQuestion:
        'נסו להמציא פונקציה שמייצרת בדיוק 3 חיתוכים עם ציר x ומתחילה ומסתיימת בגובה חיובי!'
    }
  ];

  const DUET_SCENARIOS = [
    {
      id: 'parallel',
      title: 'ישרים מקבילים (0 חיתוכים)',
      subtitle: 'קווינטה זכה קבועה — מרווח הרמוני שלעולם אינו נסגר',
      description:
        'שני הקולות שומרים על מרחק של 3.5 יחידות (7 חצאי-טונים = קווינטה זכה דו–סול!) לכל אורך הדרך ולעולם אינם נפגשים לאוניסון. זהו השמע של מערכת משוואות ללא פתרון!',
      fnA: { presetId: 'linear_inc', params: { m: 0.75, b: 1.75 }, label: 'f', color: 'var(--curve-1)' },
      fnB: { presetId: 'linear_inc', params: { m: 0.75, b: -1.75 }, label: 'g', color: 'var(--curve-2)' }
    },
    {
      id: 'linear_cross',
      title: 'חיתוך שני ישרים (אוניסון יחיד)',
      subtitle: 'שתי מכוניות / מסלולי תשלום — היכן הם משתווים?',
      description:
        'קול אחד מתחיל גבוה ועולה לאט, השני מתחיל נמוך ומטפס מהר. האוזן עוקבת אחר התקרבות שני הצלילים עד לרגע שבו הם מתמזגים לצליל אחד (אוניסון) — הפתרון של f(x) = g(x)!',
      fnA: { presetId: 'linear_inc', params: { m: 0.5, b: 1 }, label: 'f', color: 'var(--curve-1)' },
      fnB: { presetId: 'linear_inc', params: { m: 1.5, b: -1 }, label: 'g', color: 'var(--curve-2)' }
    },
    {
      id: 'para_line_2',
      title: 'פרבולה וישר (2 חיתוכים)',
      subtitle: 'שני רגעי אוניסון בין קו ישר לעקומה',
      description:
        'הקו הישר שומר על קצב אחיד בעוד הפרבולה צוללת ועולה. הקשיבו לפעמון האוניסון הכפול בשתי נקודות החיתוך.',
      fnA: { presetId: 'quadratic', params: { a: 0.4, p: 0, k: -2 }, label: 'f', color: 'var(--curve-1)' },
      fnB: { presetId: 'linear_inc', params: { m: 0.5, b: 0 }, label: 'g', color: 'var(--curve-2)' }
    },
    {
      id: 'para_line_tangent',
      title: 'פרבולה וישר משיק (חיתוך 1)',
      subtitle: 'מגע עדין לרגע אחד בדיוק',
      description:
        'שני הקולות מתקרבים, נושקים זה לזה לאוניסון בודד בנקודת ההשקה (0, −1) — ונפרדים שוב בלי לחצות זה את זה.',
      fnA: { presetId: 'quadratic', params: { a: 0.4, p: 0, k: -1 }, label: 'f', color: 'var(--curve-1)' },
      fnB: { presetId: 'constant', params: { c: -1 }, label: 'g', color: 'var(--curve-2)' }
    },
    {
      id: 'parabola_vs_abs',
      title: 'פרבולה מול ערך מוחלט',
      subtitle: 'האטה חלקה מול שפיץ חד!',
      description:
        'האזינו להבדל באזור x = 0: הערך המוחלט פונה בחדות בעוד הפרבולה מעגלת ומאטה, ושתיהן נפגשות בחזרה בגבהים.',
      fnA: { presetId: 'quadratic', params: { a: 0.35, p: 0, k: -1 }, label: 'f', color: 'var(--curve-1)' },
      fnB: { presetId: 'abs', params: { a: 1.0, p: 0, k: -1 }, label: 'g', color: 'var(--curve-2)' }
    },
    {
      id: 'exp_vs_ln',
      title: 'מעריכית מול לוגריתמית (הופכיות)',
      subtitle: 'מירוץ קצבים — שקט מול זינוק',
      description:
        'ב-x ≤ 0 שומעים רק את המעריכית. כש-x > 0, הלוגריתמית נכנסת מלמטה ומאטה בזמן שהמעריכית ממריאה למעלה — השוואה מושלמת של קצבי גידול.',
      fnA: { presetId: 'exp', params: { a: 1, b: 1.6, k: 0 }, label: 'f', color: 'var(--curve-1)' },
      fnB: { presetId: 'ln', params: { a: 2, k: 0 }, label: 'g', color: 'var(--curve-2)' }
    }
  ];

  // Ordered playlists for Reel Mode (tab 4)
  const REEL_PLAYLISTS = {
    juniorHigh: {
      id: 'juniorHigh',
      title: 'מסלול חטיבת הביניים (ז׳–ט׳)',
      subtitle: 'התקדמות מדורגת מקצב קבוע לקצב משתנה, שפיץ ואפקט הוואו',
      items: [
        { presetId: 'constant', params: { c: 1.5 }, duration: 3.4, caption: 'קצב השתנות 0 — צליל קבוע' },
        { presetId: 'linear_inc', params: { m: 1, b: -1 }, duration: 3.8, caption: 'שיפוע חיובי — עלייה אחידה' },
        { presetId: 'linear_dec', params: { m: -1, b: 1.5 }, duration: 3.8, caption: 'שיפוע שלילי — ירידה אחידה' },
        { presetId: 'quadratic', params: { a: 0.4, p: 0, k: -1 }, duration: 4.5, caption: 'פרבולה — האטה בקודקוד והאצה החוצה' },
        { presetId: 'abs', params: { a: 1.0, p: 0, k: -1 }, duration: 4.0, caption: 'ערך מוחלט — פנייה חדה ב-x=0' },
        { presetId: 'sine', params: { A: 2.5, w: 1.2, k: 0 }, duration: 4.4, caption: 'סינוס — גל מחזורי רך' },
        { presetId: 'wiggle', params: { a: 1, w: 6 }, duration: 5.5, caption: 'הרטט האינסופי — אפקט הוואו!' }
      ]
    },
    mathMotion: {
      id: 'mathMotion',
      title: 'המסע המקורי מסרטון MathMotion',
      subtitle: '7 הפונקציות שבסרטון ההשראה, עם מיפוי חצאי-טונים משודרג',
      items: [
        { presetId: 'quadratic', params: { a: 0.4, p: 0, k: 0 }, duration: 4.2, caption: 'Parabola — פרבולה' },
        { presetId: 'sine', params: { A: 2.5, w: 1.1, k: 0 }, duration: 4.2, caption: 'Sine Wave — גל סינוס' },
        { presetId: 'abs', params: { a: 1, p: 0, k: 0 }, duration: 3.8, caption: 'Absolute Value — ערך מוחלט' },
        { presetId: 'exp', params: { a: 1, b: Math.E, k: 0 }, duration: 4.0, caption: 'Exponential — מעריכית (eˣ)' },
        { presetId: 'ln', params: { a: 2, k: 0 }, duration: 4.0, caption: 'Logarithm — לוגריתמית (ln x)' },
        { presetId: 'tan', params: { a: 0.85, w: 0.65 }, duration: 4.5, caption: 'Tangent — טנגנס ואסימפטוטות' },
        { presetId: 'wiggle', params: { a: 1, w: 6 }, duration: 5.6, caption: 'The Infinite Wiggle — הרטט האינסופי' }
      ]
    }
  };

  function getPresetById(id) {
    for (let i = 0; i < PRESETS.length; i++) {
      if (PRESETS[i].id === id) return PRESETS[i];
    }
    return PRESETS[0];
  }

  NS.TIERS = TIERS;
  NS.PRESETS = PRESETS;
  NS.DUET_SCENARIOS = DUET_SCENARIOS;
  NS.REEL_PLAYLISTS = REEL_PLAYLISTS;
  NS.getPresetById = getPresetById;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = NS;
  }
})(typeof window !== 'undefined' ? window : globalThis);
