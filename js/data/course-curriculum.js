(function (root) {
  'use strict';

  const NS = (root.SoundMath = root.SoundMath || {});

  const COURSE_UNITS = [
    {
      id: 'unitA',
      title: 'יחידה א׳ · יסודות השמיעה',
      grade: 'כיתה ז׳',
      color: '#22c55e'
    },
    {
      id: 'unitB',
      title: 'יחידה ב׳ · פונקציה קווית ומערכות',
      grade: 'כיתה ח׳',
      color: '#38bdf8'
    },
    {
      id: 'unitC',
      title: 'יחידה ג׳ · קצב משתנה, פרבולה ושפיץ',
      grade: 'כיתה ט׳',
      color: '#facc15'
    },
    {
      id: 'unitD',
      title: 'יחידה ד׳ · משפחות מתקדמות וגמר',
      grade: 'העשרה + MathMotion',
      color: '#c084fc'
    }
  ];

  const COURSE_LESSONS = [
    // ==================== LESSON 1 ====================
    {
      id: 1,
      unitId: 'unitA',
      track: 'core',
      trackLabel: 'מסלול חט״ב (ז׳–ט׳)',
      title: 'גובה הצליל וקו האפס',
      subtitle: 'גלו איך הפונקציה הקבועה y = b ומיקומה ביחס לציר האפס משפיעים על הצליל.',
      badge: 'y = b',
      objectives: [
        'להבחין באוזן בין פונקציה חיובית לשלילית לפי גוון הצליל',
        'לזהות פונקציה קבועה \u2066y = b\u2069 המקבילה לציר \u2066x\u2069 עם שיפוע \u2066m = 0\u2069',
        'לדעת שלישר \u2066y = b\u2069 יש חיתוך יחיד עם ציר \u2066y\u2069 ב־\u2066(0, b)\u2069, ואין חיתוך עם ציר \u2066x\u2069 כש־\u2066b ≠ 0\u2069'
      ],
      keyPoints: [
        'פונקציה קבועה <bdi dir="ltr">y = b</bdi> מקבילה לציר <bdi dir="ltr">x</bdi>, ושיפועה <bdi dir="ltr">m = 0</bdi> (תו אחד יציב)',
        'נקודת חיתוך <strong>אחת בלבד</strong> עם ציר <bdi dir="ltr">y</bdi> ב־<bdi dir="ltr">(0, b)</bdi> — ואין חיתוך עם ציר <bdi dir="ltr">x</bdi> כש־<bdi dir="ltr">b ≠ 0</bdi>',
        'גובה הצליל מייצג את ערך <bdi dir="ltr">y</bdi>, וגוון חם מסמן ערך שלילי (מתחת לציר <bdi dir="ltr">x</bdi>)'
      ],
      steps: [
        {
          type: 'listen',
          label: '🎧 האזנה',
          title: 'פונקציה קבועה',
          instruction: 'הביטו בגרף ובחרו תחזית. אחר כך נגנו והשוו בין הצליל של הקו לצליל הייחוס.',
          tip: 'צליל הייחוס מייצג את ציר האפס. פונקציה קבועה <bdi dir="ltr">y = b</bdi> מקבילה לציר <bdi dir="ltr">x</bdi>, שיפועה <bdi dir="ltr">m = 0</bdi>, ונקודת החיתוך היחידה עם ציר <bdi dir="ltr">y</bdi> היא <bdi dir="ltr">(0, b)</bdi>.',
          predict: {
            question: 'איך יישמע הקו שבגרף כשננגן אותו משמאל לימין?',
            options: ['צליל קבוע ויציב', 'צליל שהולך ועולה', 'צליל שהולך ויורד'],
            correctIndex: 0,
            reveal: 'הישר <bdi dir="ltr">y = b</bdi> מקביל לציר <bdi dir="ltr">x</bdi> ולכן שיפועו <bdi dir="ltr">m = 0</bdi>: הגובה אינו משתנה ושומעים תו אחד יציב. נקודת החיתוך עם ציר <bdi dir="ltr">y</bdi> היא <bdi dir="ltr">(0, 2)</bdi>, וכש־<bdi dir="ltr">b ≠ 0</bdi> אין חיתוך עם ציר <bdi dir="ltr">x</bdi>.'
          },
          presetId: 'constant',
          params: { c: 2 },
          config: {
            scaleMode: 'continuous',
            playMode: 'continuous',
            anchor: true,
            signTimbre: true,
            earcons: true,
            metronome: false,
            layers: { showKeyPoints: true, showSteps: false, showSignZones: true, showTangent: false, showPianoAxis: false }
          }
        },
        {
          type: 'explore',
          label: '🎛️ חקר מונחה',
          title: 'שנו את הגובה \u2066c\u2069 (\u2066b\u2069 במשוואה \u2066y = b\u2069) וחצו את קו האפס',
          instruction: 'הורידו את המחוון \u2066c\u2069 (כלומר \u2066b\u2069 במשוואה \u2066y = b\u2069) אל מתחת לאפס (\u2066c < 0\u2069), עקבו בטבלה אחרי הערך הקבוע וההפרש \u2066Δy = 0\u2069, ולחצו על התווים הצבעוניים להשוואה.',
          missionText: 'הורידו את \u2066c\u2069 (הקבוע \u2066b\u2069 ב־\u2066y = b\u2069) אל מתחת לציר \u2066x\u2069 (\u2066c < 0\u2069) כדי לשמוע את הגוון החם',
          missionType: 'param_lt',
          missionParam: 'c',
          missionTarget: 0,
          presetId: 'constant',
          params: { c: 2 },
          sliders: ['c'],
          showMiniTable: true,
          config: {
            scaleMode: 'continuous',
            playMode: 'continuous',
            anchor: true,
            signTimbre: true,
            earcons: true,
            metronome: false,
            layers: { showKeyPoints: true, showSteps: false, showSignZones: true, showTangent: false, showPianoAxis: true }
          }
        },
        {
          type: 'quiz',
          label: '🎯 בדיקת הבנה',
          title: 'זיהוי עיוור: מעל או מתחת לציר x?',
          instruction: 'הקשיבו לצליל מאחורי הווילון הקולי ובחרו את התיאור המתאים לו.',
          presetId: 'constant',
          params: { c: -2.5 },
          config: { scaleMode: 'continuous', signTimbre: true, earcons: true, anchor: true },
          prompt: 'מה שמעתם עכשיו?',
          options: [
            'פונקציה קבועה שלילית (מתחת לציר x — צליל חם ונמוך)',
            'פונקציה קבועה חיובית (מעל לציר x — צליל בהיר וגבוה)',
            'פונקציה עולה בקצב קבוע',
            'פונקציה יורדת בקצב קבוע'
          ],
          correctIndex: 0,
          explanation: 'הגובה נותר קבוע לכל אורך המסע, והגוון החם עם הסאב-אוקטבה סימן שהוא מתחת לציר <bdi dir="ltr">x</bdi>: <bdi dir="ltr">f(x) = −2.5</bdi>.',
          concept: 'sign',
          optionFeedback: [
            null,
            'הגובה אכן נשאר קבוע, אבל הגוון היה חם ועמום עם צליל בס, סימן שהפונקציה מתחת לציר <bdi dir="ltr">x</bdi>. גוון בהיר שייך לערכים חיוביים.',
            'בפונקציה עולה הצליל מטפס בהדרגה. כאן גובה הצליל לא השתנה בכלל לאורך כל המסע.',
            'בפונקציה יורדת הצליל צונח בהדרגה. כאן הגובה נשאר יציב, ולכן קצב ההשתנות הוא אפס.'
          ],
          selfExplain: {
            options: [
              'כאן הגוון החם והגובה שמתחת לצליל הייחוס מתאימים לערך שלילי',
              'כל פונקציה קבועה מקבלת רק ערכים חיוביים',
              'עוצמת הצליל מגלה את השיפוע של הפונקציה'
            ],
            correctIndex: 0
          }
        }
      ]
    },

    // ==================== LESSON 2 ====================
    {
      id: 2,
      unitId: 'unitA',
      track: 'core',
      trackLabel: 'מסלול חט״ב (ז׳–ט׳)',
      title: 'כיוון השינוי, סימן הפונקציה ורביעיית הקווים',
      subtitle: 'איך נבדיל בין פונקציה יורדת לפונקציה שלילית, ובין ישר לקו אנכי?',
      badge: 'כיוון ≠ סימן',
      objectives: [
        'להבחין בין חיוביות ושליליות (ביחס לציר \u2066x\u2069) לבין תחומי עלייה וירידה (ביחס לציר \u2066y\u2069)',
        'למצוא חיתוך יחיד עם ציר \u2066y\u2069 ב־\u2066(0, b)\u2069 (הצבת \u2066x = 0\u2069), וחיתוך יחיד עם ציר \u2066x\u2069 ב־\u2066(x, 0)\u2069 כש־\u2066m ≠ 0\u2069 (הצבת \u2066y = 0\u2069)',
        'להבדיל בין \u2066y = mx\u2069 (עוברת בראשית \u2066(0, 0)\u2069) לבין \u2066y = mx + b\u2069 כש־\u2066b ≠ 0\u2069 (אינה עוברת בראשית)'
      ],
      keyPoints: [
        '<strong>חיוביות ושליליות</strong> נמדדות ביחס לציר <bdi dir="ltr">x</bdi> (גוון בהיר מול חם), ואילו <strong>תחומי עלייה וירידה</strong> נמדדים ביחס לציר <bdi dir="ltr">y</bdi> (גובה עולה מול יורד)',
        'חיתוך יחיד עם ציר <bdi dir="ltr">y</bdi> ב־<bdi dir="ltr">(0, b)</bdi> (מציבים <bdi dir="ltr">x = 0</bdi>), וחיתוך יחיד עם ציר <bdi dir="ltr">x</bdi> ב־<bdi dir="ltr">(x, 0)</bdi> כש־<bdi dir="ltr">m ≠ 0</bdi> (מציבים <bdi dir="ltr">y = 0</bdi>)',
        'ישר <bdi dir="ltr">y = mx</bdi> עובר תמיד בראשית <bdi dir="ltr">(0, 0)</bdi>; לעומתו, <bdi dir="ltr">y = mx + b</bdi> כש־<bdi dir="ltr">b ≠ 0</bdi> אינו עובר בראשית'
      ],
      steps: [
        {
          type: 'listen',
          label: '🎧 האזנה',
          title: 'מתי משתנה גוון הצליל?',
          instruction: 'עקבו בעיניים אחרי הקו משמאל לימין. בחרו תחזית והקשיבו לשינוי בגוון.',
          tip: '<strong>תחומי עלייה וירידה</strong> (ביחס לציר <bdi dir="ltr">y</bdi>) = כיוון הצליל · <strong>חיוביות ושליליות</strong> (ביחס לציר <bdi dir="ltr">x</bdi>) = גוון הצליל.',
          predict: {
            question: 'הקו בגרף יורד. מתי לדעתכם הגוון יתחלף מבהיר לחם?',
            options: [
              'כבר מההתחלה, כי הפונקציה יורדת',
              'רק כשהקו חוצה את ציר x (ב-x = 2)',
              'הגוון לא יתחלף בכלל'
            ],
            correctIndex: 1,
            reveal: 'הגוון תלוי ב<strong>חיוביות ושליליות</strong> (ביחס לציר <bdi dir="ltr">x</bdi>), ולא בכיוון (<strong>תחומי עלייה וירידה</strong> ביחס לציר <bdi dir="ltr">y</bdi>). לכן הצליל יורד כל הזמן, אך הגוון מתחלף רק בחיתוך עם ציר <bdi dir="ltr">x</bdi> ב־<bdi dir="ltr">(2, 0)</bdi>.'
          },
          presetId: 'linear_dec',
          params: { m: -1, b: 2 },
          config: {
            scaleMode: 'continuous',
            playMode: 'continuous',
            anchor: false,
            signTimbre: true,
            earcons: true,
            metronome: false,
            layers: { showKeyPoints: true, showSteps: false, showSignZones: true, showTangent: false, showPianoAxis: false }
          }
        },
        {
          type: 'explore',
          label: '🎛️ חקר מונחה',
          title: 'תפסו את נקודת האפס בגרירה ידנית',
          instruction: 'גררו עם העכבר/אצבע על הגרף ועצרו בדיוק ברגע המעבר מחיובית לשלילית — חיתוך יחיד עם ציר \u2066x\u2069 ב־\u2066(2, 0)\u2069, שם נשמע ה״פינג״ (הצבת \u2066y = 0\u2069).',
          missionText: 'גררו עם העכבר ועצרו ליד נקודת האפס (\u2066x ≈ 2\u2069)',
          missionType: 'scrub_near_x',
          missionTarget: 2,
          missionTolerance: 0.45,
          presetId: 'linear_dec',
          params: { m: -1, b: 2 },
          sliders: [],
          config: {
            scaleMode: 'continuous',
            playMode: 'continuous',
            anchor: false,
            signTimbre: true,
            earcons: true,
            metronome: false,
            layers: { showKeyPoints: true, showSteps: false, showSignZones: true, showTangent: false, showPianoAxis: false }
          }
        },
        {
          type: 'explore_gallery',
          label: '📐 רביעיית הקווים',
          title: 'ארבעת הקווים שעל הלוח',
          instruction: 'האזינו לכל ארבעת הקווים ושימו לב להבדל שבין ישרים עולים, יורדים, קבועים והקו האנכי \u2066x = 5\u2069.',
          items: [
            { presetId: 'linear_inc', params: { m: 1, b: 1 }, label: 'y = x + 1 (m > 0)', desc: 'שיפוע חיובי: פונקציה עולה, אינה עוברת בראשית (<bdi dir="ltr">b ≠ 0</bdi>).' },
            { presetId: 'linear_dec', params: { m: -1, b: 2 }, label: 'y = −x + 2 (m < 0)', desc: 'שיפוע שלילי: יורדת, חיובית משמאל ל־<bdi dir="ltr">x = 2</bdi> ושלילית מימין.' },
            { presetId: 'constant', params: { c: 4 }, label: 'y = 4 (m = 0)', desc: 'פונקציה קבועה: מקבילה לציר <bdi dir="ltr">x</bdi>, חיתוך יחיד עם ציר <bdi dir="ltr">y</bdi> <span style="white-space:nowrap">ב־<bdi dir="ltr">(0,&nbsp;4)</bdi>.</span>' },
            { verticalLineX: 5, label: 'x = 5 · אינו פונקציה', desc: 'קו אנכי אינו פונקציה: לאותו קלט <bdi dir="ltr">x = 5</bdi> יש אינסוף ערכי <bdi dir="ltr">y</bdi>, ולכן כל הצלילים מתנגשים ברגע אחד!' }
          ],
          config: {
            scaleMode: 'continuous',
            playMode: 'continuous',
            anchor: false,
            signTimbre: true,
            earcons: true,
            metronome: false,
            layers: { showKeyPoints: true, showSteps: false, showSignZones: true, showTangent: false, showPianoAxis: false }
          }
        },
        {
          type: 'pairs',
          label: '⚖️ השוואה',
          title: 'הבחנה מהירה: עולה מול יורדת',
          instruction: 'האזינו לשני הצלילים A ו-B, ובחרו איזה מהם מייצג שיפוע שלילי (יורדת).',
          fnA: { presetId: 'linear_inc', params: { m: 0.75, b: -1 } },
          fnB: { presetId: 'linear_dec', params: { m: -0.75, b: 1 } },
          question: 'איזה צליל (A או B) מייצג פונקציה קווית יורדת?',
          correct: 'B',
          explanation: 'בישר היורד ערך הפונקציה קטן ככל שמתקדמים ימינה. סימן השיפוע שלילי גם כשהישר מעל ציר האפס.',
          concept: 'direction',
          wrongFeedback: 'בצליל שבחרתם הגובה טיפס משמאל לימין, ולכן השיפוע שלו חיובי. חפשו את הצליל שצונח בגובהו.',
          selfExplain: {
            options: [
              'שיפוע שלילי = הצליל יורד בגובהו משמאל לימין',
              'שיפוע שלילי = הגוון של הצליל חם',
              'שיפוע שלילי = הצליל שקט יותר'
            ],
            correctIndex: 0
          }
        },
        {
          type: 'quiz',
          label: '🎯 בדיקת הבנה',
          title: 'בדיקת המלכודת הנפוצה בחטיבה',
          instruction: 'האזינו לצליל המסתורי ובדקו מה קורה לו בחלקו השמאלי.',
          presetId: 'linear_dec',
          params: { m: -0.8, b: 1.5 },
          config: { scaleMode: 'continuous', signTimbre: true, earcons: true, anchor: false },
          prompt: 'איזה משפט מתאר נכון את הפונקציה לפני הפינג (חציית ציר x)?',
          options: [
            'היא יורדת בגובה — אבל עדיין חיובית (בהירה)',
            'היא עולה בגובה והופכת שלילית',
            'פונקציה יורדת היא תמיד שלילית',
            'אין לה נקודת חיתוך עם ציר x'
          ],
          correctIndex: 0,
          explanation: 'פונקציה יכולה לרדת (שיפוע שלילי) ועדיין להיות חיובית (מעל ציר <bdi dir="ltr">x</bdi>) — שומעים גם ירידה בגובה וגם צליל בהיר עד <bdi dir="ltr">x ≈ 1.88</bdi>.',
          concept: 'direction',
          optionFeedback: [
            null,
            'הצליל ירד בגובהו, לא עלה. כיוון התנועה של הצליל מראה את כיוון הפונקציה.',
            'זו התפיסה השגויה הנפוצה ביותר! ״יורדת״ מתארת כיוון, ו״שלילית״ מתארת מיקום מתחת לציר <bdi dir="ltr">x</bdi>. בחלק השמאלי הצליל ירד אבל נשאר בהיר, כלומר חיובי.',
            'שמעתם ״פינג״ באמצע המסע וגוון שהתחלף מבהיר לחם. זו בדיוק נקודת החיתוך עם ציר <bdi dir="ltr">x</bdi>.'
          ],
          selfExplain: {
            options: [
              'כיוון הצליל מראה עלייה או ירידה, והגוון מראה חיובי או שלילי. אלה שני מאפיינים נפרדים',
              'פונקציה יורדת תמיד מתחילה מעל ציר x',
              'ה״פינג״ נשמע רק כשהפונקציה משנה כיוון'
            ],
            correctIndex: 0
          }
        }
      ]
    },

    // ==================== LESSON 3 ====================
    {
      id: 3,
      unitId: 'unitB',
      track: 'core',
      trackLabel: 'מסלול חט״ב (ז׳–ט׳)',
      title: 'השיפוע m ומציאת הייצוג האלגברי',
      subtitle: 'משווים את השינוי בגובה הצליל להפרשים בטבלה, ובונים משוואת ישר מנקודות ומשיפוע.',
      badge: 'y = mx + b',
      objectives: [
        'לקשר בין השיפוע m לבין המרווח המוזיקלי הקבוע Δy בצעדים שווים של Δx = 1',
        'לחשב את השיפוע בעזרת m = (y₂ − y₁) / (x₂ − x₁) ולהציב כדי למצוא את b',
        'להבדיל בין y = mx לבין y = mx + b כש־b ≠ 0 ולכוונן ישר לפי שמיעה'
      ],
      keyPoints: [
        '<bdi dir="ltr">m = (y₂ − y₁) / (x₂ − x₁)</bdi> הוא השינוי החתום בערך הפונקציה בכל צעד <bdi dir="ltr">Δx = 1</bdi> — בפונקציה קווית <bdi dir="ltr">Δy</bdi> קבוע',
        'למציאת <bdi dir="ltr">b</bdi> מציבים נקודה ואת <bdi dir="ltr">m</bdi> בנוסחה <bdi dir="ltr">b = y₁ − m · x₁</bdi>, ונקודת החיתוך עם ציר <bdi dir="ltr">y</bdi> היא <bdi dir="ltr">(0, b)</bdi>',
        'הישר <bdi dir="ltr">y = mx</bdi> עובר בראשית <bdi dir="ltr">(0, 0)</bdi>; לעומתו, <bdi dir="ltr">y = mx + b</bdi> כש־<bdi dir="ltr">b ≠ 0</bdi> אינו עובר בראשית'
      ],
      steps: [
        {
          type: 'listen',
          label: '🎧 האזנה',
          title: 'צעד אחד בכל פעימה',
          instruction: 'בכל פעימה מתקדמים יחידה אחת ימינה. חזו מה תשמעו ובדקו אחר כך את ההפרשים בטבלה.',
          tip: 'במיפוי הרציף של השיעור, עלייה ביחידה אחת ב־y מעלה את הצליל בשני חצאי טון. אפשר להשוות במעבדה לסולם דו מז׳ור, שבו המרווחים שונים.',
          predict: {
            question: 'בכל פעימה x גדל ב־1. מה יקרה למרווח בין תו לתו?',
            options: ['המרווח יהיה זהה בכל צעד', 'המרווחים ילכו ויגדלו', 'המרווחים ילכו ויקטנו'],
            correctIndex: 0,
            reveal: 'בישר הקצב קבוע: בכל צעד y גדל באותו שיעור (Δy = m), ולכן הצליל מטפס במדרגות שוות.'
          },
          presetId: 'linear_inc',
          params: { m: 1, b: -1 },
          showMiniTable: true,
          config: {
            scaleMode: 'continuous',
            playMode: 'steps',
            anchor: false,
            signTimbre: true,
            earcons: false,
            metronome: true,
            layers: { showKeyPoints: true, showSteps: true, showSignZones: false, showTangent: false, showPianoAxis: false }
          }
        },
        {
          type: 'explore',
          label: '🎛️ חקר מונחה',
          title: 'מה קורה כשמכפילים את השיפוע?',
          instruction: 'השאירו את b קבוע. נגנו עם m = 1 ושוב עם m = 2. השוו את שני הערכים הראשונים של Δy בכל טבלה.',
          missionText: 'העלו את השיפוע ל-m = 2 (או יותר) והאזינו למרווחים',
          missionType: 'param_gte',
          missionParam: 'm',
          missionTarget: 2,
          presetId: 'linear_inc',
          params: { m: 1, b: 0 },
          sliders: ['m', 'b'],
          showMiniTable: true,
          config: {
            scaleMode: 'continuous',
            playMode: 'steps',
            anchor: false,
            signTimbre: true,
            earcons: false,
            metronome: true,
            layers: { showKeyPoints: true, showSteps: true, showSignZones: false, showTangent: false, showPianoAxis: false }
          }
        },
        {
          type: 'build_linear',
          label: '🧮 משוואה',
          title: 'מציאת הייצוג האלגברי של ישר',
          instruction: 'בחרו מסלול (2 נקודות או נקודה ושיפוע), מצאו את m ואת b, ובנו את הישר המלא כדי לשמוע אותו פוגע בנקודות!',
          concept: 'slope',
          challenges: [
            { id: 'two_pts_1', mode: 'two_points', label: '2 נקודות · עולה', p1: { x: -2, y: -1 }, p2: { x: 2, y: 3 } },
            { id: 'two_pts_2', mode: 'two_points', label: '2 נקודות · יורד', p1: { x: -1, y: 4 }, p2: { x: 1, y: 0 } },
            { id: 'pt_slope_1', mode: 'point_slope', label: 'נקודה ושיפוע', p1: { x: 2, y: 1 }, m: -1 }
          ]
        },
        {
          type: 'tune',
          label: '🎯 כיוון באוזן',
          title: 'מכווני הצלילים: בנו ישר זהה למטרה',
          instruction: 'האזינו ליעד המוסתר, כוונו את m (קצב העלייה) ואת b (ערך הפונקציה באפס), ולחצו ״בדוק התאמה״. האחוזים לא נחשפים בזמן הגרירה!',
          presetId: 'linear_inc',
          targetParams: { m: 0.75, b: -1 },
          startParams: { m: 0.25, b: 2 },
          hint: 'האם צליל המטרה עולה מהר יותר או לאט יותר מהצליל שלכם?',
          concept: 'slope'
        }
      ]
    },

    // ==================== LESSON 4 ====================
    {
      id: 4,
      unitId: 'unitB',
      track: 'core',
      trackLabel: 'מסלול חט״ב (ז׳–ט׳)',
      title: 'שני קולות, שני ישרים',
      subtitle: 'בדקו מה אפשר ללמוד מהמרווח בין שני צלילים.',
      badge: 'f(x) = g(x)',
      objectives: [
        'לזהות באוזן ישרים מקבילים לפי מרווח קבוע',
        'לזהות נקודת חיתוך כרגע של אוניסון',
        'לקבוע לפי השמיעה כמה פתרונות יש למערכת'
      ],
      keyPoints: [
        'אוניסון = <bdi dir="ltr">f(x) = g(x)</bdi> = פתרון המערכת',
        'שיפועים שווים וחיתוכים שונים עם ציר y נותנים ישרים מקבילים ללא פתרון.',
        'ישרים בעלי שיפועים שונים נפגשים פעם אחת. שני ישרים זהים חולקים את כל הנקודות.'
      ],
      steps: [
        {
          type: 'duet_listen',
          label: '🎧 דואט א׳',
          title: 'ישרים מקבילים: מרווח קבוע לעד',
          instruction: 'לשני הישרים שיפוע שווה וחיתוכים שונים עם ציר y. נגנו ובדקו אם המרווח נשמר כאשר שני הצלילים בטווח.',
          fnA: { presetId: 'linear_inc', params: { m: 0.75, b: 1.75 } },
          fnB: { presetId: 'linear_inc', params: { m: 0.75, b: -1.75 } },
          config: { scaleMode: 'continuous' }
        },
        {
          type: 'duet_listen',
          label: '🎧 דואט ב׳',
          title: 'שני קולות בשיפועים שונים',
          instruction: 'השוו את המשוואות וחזו כמה פעמים תשמעו את שני הקולות באותו גובה. בדקו בהאזנה.',
          predict: {
            question: 'לשני הישרים בגרף יש שיפועים שונים. מה תשמעו בדואט?',
            options: [
              'שני הקולות ייפגשו בתו אחד (אוניסון) פעם אחת',
              'הקולות לא ייפגשו לעולם',
              'הקולות ייפגשו פעמיים'
            ],
            correctIndex: 0,
            reveal: 'שיפועים שונים פירושם שהמרווח בין הקולות משתנה, ולכן בנקודה אחת הוא נסגר לאוניסון. זהו הפתרון היחיד של המערכת.'
          },
          fnA: { presetId: 'linear_inc', params: { m: 0.5, b: 1 } },
          fnB: { presetId: 'linear_inc', params: { m: 1.5, b: -1 } },
          config: { scaleMode: 'continuous' }
        },
        {
          type: 'quiz',
          label: '🎯 בדיקת הבנה',
          title: 'פתרון מערכת משוואות באוזניים בלבד',
          instruction: 'האזינו לדואט המסתורי (שני קולות במקביל). האם הם נפגשו?',
          duetQuiz: true,
          fnA: { presetId: 'linear_inc', params: { m: 0.5, b: 1.5 } },
          fnB: { presetId: 'linear_inc', params: { m: 0.5, b: -2 } },
          config: { scaleMode: 'continuous' },
          prompt: 'מה שמעתם בדואט המסתורי?',
          options: [
            'מרווח הרמוני קבוע ללא אוניסון — ישרים מקבילים (0 פתרונות)',
            'אוניסון יחיד בנקודה אחת — ישרים נחתכים',
            'שני אוניסונים — פרבולה וישר',
            'אחד הקולות שתק בחצי השמאלי'
          ],
          correctIndex: 0,
          explanation: 'שני הקולות טיפסו בדיוק באותו קצב ושמרו על אותו מרווח לכל אורך הדרך — לכן אין להם נקודת חיתוך.',
          concept: 'system',
          optionFeedback: [
            null,
            'באוניסון שני הקולות מתלכדים לתו אחד ונשמע פעמון. כאן המרווח בין הקולות נשאר קבוע כל הזמן ולא נסגר.',
            'שני אוניסונים אפשריים רק כשאחת הפונקציות מתעקלת, כמו פרבולה. שני ישרים שונים נפגשים לכל היותר פעם אחת.',
            'שני הקולות נשמעו לאורך כל הציר. במערכת הזאת גם ערכים מחוץ לטווח השמע עשויים לגרום לשקט.'
          ],
          selfExplain: {
            options: [
              'לישרים האלה שיפועים שווים וחיתוכים שונים עם ציר y, ולכן אין להם נקודה משותפת',
              'כל שני ישרים נחתכים בדיוק פעם אחת',
              'ישרים מקבילים נפגשים בקצה הגרף'
            ],
            correctIndex: 0
          }
        }
      ]
    },

    // ==================== LESSON 5 ====================
    {
      id: 5,
      unitId: 'unitC',
      track: 'core',
      trackLabel: 'מסלול חט״ב (ז׳–ט׳)',
      title: 'הפרבולה, נקודת הקיצון וההזזה האופקית',
      subtitle: 'גלו את נקודת הקיצון, הזוגות הסימטריים והסיבה ש־(x + 3)² מזיזה שמאלה.',
      badge: 'a(x−p)² + k',
      objectives: [
        'להבחין בין נקודת קיצון מינימלית (פרבולה ״מחייכת״, \u2066a > 0\u2069) לבין נקודת קיצון מקסימלית (״בוכה״, \u2066a < 0\u2069)',
        'להבין שהמעבר בין תחומי העלייה והירידה מתרחש בדיוק בנקודת הקיצון',
        'לזהות זוגות סימטריים \u2066f(p − d) = f(p + d)\u2069 ולדעת ש־\u20660.5(x + 3)²\u2069 מזיזה את הגרף שמאלה ל־\u2066x = −3\u2069'
      ],
      keyPoints: [
        '<strong>נקודת קיצון מינימלית</strong> מתקבלת בפרבולה ״מחייכת״ (<bdi dir="ltr">a &gt; 0</bdi>) ו<strong>נקודת קיצון מקסימלית</strong> בפרבולה ״בוכה״ (<bdi dir="ltr">a &lt; 0</bdi>)',
        '<strong>המעבר בין תחומי העלייה והירידה מתרחש בדיוק בנקודת הקיצון</strong> — שם <bdi dir="ltr">|Δy|</bdi> מינימלי והצליל מאט לפני ההיפוך',
        '<strong>זוגות סימטריים:</strong> <bdi dir="ltr">f(p − d) = f(p + d)</bdi> — עבור <bdi dir="ltr">y</bdi> שמעל המינימום או מתחת למקסימום יש שני ערכי <bdi dir="ltr">x</bdi>, ובקודקוד ערך <bdi dir="ltr">x</bdi> יחיד',
        '<strong>הזזה אופקית:</strong> <bdi dir="ltr">0.5(x + 3)²</bdi> מזיזה את הגרף <strong>שמאלה</strong> ל־<bdi dir="ltr">x = −3</bdi>'
      ],
      steps: [
        {
          type: 'listen',
          label: '🎧 האזנה',
          title: 'מדרגות Δx = 1 בפרבולה',
          instruction: 'בכל צעד x גדל ביחידה אחת. חזו איך ישתנה גודל הקפיצה בגובה הצליל סביב נקודת הקיצון.',
          tip: 'השוו בין העמודות בטבלה. Δy כולל סימן. גודל הקפיצה הוא הערך המוחלט שלו — ושימו לב לזוגות הסימטריים משני צדי הקודקוד!',
          predict: {
            question: 'מה יקרה לגודל הקפיצות בין תווים סמוכים, כלומר לערך המוחלט של Δy?',
            options: [
              'גודל הקפיצות יישאר קבוע, כמו בישר',
              'הקפיצות יקטנו לקראת הקודקוד ויגדלו אחריו',
              'הקפיצות ילכו ויגדלו לאורך כל הדרך'
            ],
            correctIndex: 1,
            reveal: 'ההפרשים החתומים גדלים בכל צעד ב־<bdi dir="ltr">0.8</bdi>. השינוי בין תחום הירידה לעלייה מתרחש בדיוק בנקודת הקיצון (<bdi dir="ltr">x = 0</bdi>), וזוגות סימטריים <bdi dir="ltr">f(−d) = f(+d)</bdi> משמיעים אותו תו בדיוק.'
          },
          presetId: 'quadratic',
          params: { a: 0.4, p: 0, k: -1 },
          showMiniTable: true,
          showSymmetryPairs: true,
          config: {
            scaleMode: 'continuous',
            playMode: 'steps',
            anchor: false,
            signTimbre: true,
            earcons: true,
            metronome: true,
            layers: { showKeyPoints: true, showSteps: true, showSignZones: false, showTangent: false, showPianoAxis: false }
          }
        },
        {
          type: 'explore',
          label: '🎛️ חקר מונחה',
          title: 'הפכו נקודת קיצון מינימלית למקסימלית',
          instruction: 'הזיזו את הפרמטר \u2066a\u2069 אל מתחת לאפס (\u2066a < 0\u2069) והקשיבו איך פרבולה ״מחייכת״ הופכת ל״בוכה״ — ועקבו בטבלה אחרי הזוגות הסימטריים!',
          missionText: 'שנו את \u2066a\u2069 לערך שלילי (\u2066a < 0\u2069) וצרו פרבולה עם מקסימום',
          missionType: 'param_lt',
          missionParam: 'a',
          fadeLayers: ['showKeyPoints', 'showSignZones'],
          missionTarget: 0,
          presetId: 'quadratic',
          params: { a: 0.4, p: 0, k: -1 },
          sliders: ['a', 'p', 'k'],
          showMiniTable: true,
          showSymmetryPairs: true,
          config: {
            scaleMode: 'continuous',
            playMode: 'continuous',
            anchor: false,
            signTimbre: true,
            earcons: true,
            metronome: false,
            layers: { showKeyPoints: true, showSteps: false, showSignZones: true, showTangent: false, showPianoAxis: false }
          }
        },
        {
          type: 'duet_listen',
          label: '🎧 הזזה אופקית',
          title: 'הזזה אופקית: \u2066x²\u2069 מול \u2066(x + 3)²\u2069',
          instruction: 'האזינו לשתי פרבולות זהות בצורתן: האחת סביב \u2066x = 0\u2069 והשנייה עם \u2066+3\u2069 בתוך הסוגריים. חזו מה יקרה לקודקוד.',
          predict: {
            question: 'איזו פרבולה תגיע לנקודת הקיצון (הצליל הנמוך ביותר) מוקדם יותר?',
            options: [
              '\u20660.5(x + 3)²\u2069 — מוקדם יותר, ב־\u2066x = −3\u2069 (הזזה שמאלה)',
              '\u20660.5(x + 3)²\u2069 — מאוחר יותר, ב־\u2066x = +3\u2069 (הזזה ימינה)',
              'שתיהן יגיעו לקודקוד באותו רגע (\u2066x = 0\u2069)'
            ],
            correctIndex: 0,
            reveal: 'הביטוי <bdi dir="ltr">(x + 3)²</bdi> שווה <bdi dir="ltr">0</bdi> כאשר <bdi dir="ltr">x + 3 = 0</bdi>, כלומר ב־<bdi dir="ltr">x = −3</bdi>. לכן <bdi dir="ltr">0.5(x + 3)²</bdi> מזיזה את הגרף 3 יחידות <strong>שמאלה</strong> ומגיעה לנקודת הקיצון 3 יחידות מוקדם יותר!'
          },
          fnA: { presetId: 'quadratic', params: { a: 0.5, p: 0, k: 0 } },
          fnB: { presetId: 'quadratic', params: { a: 0.5, p: -3, k: 0 } },
          config: { scaleMode: 'continuous' }
        },
        {
          type: 'sketch_quiz',
          label: '✏️ שרבוט + חידה',
          title: 'ציירו את המנגינה באצבע ואז זהו את הקודקוד',
          instruction: 'האזינו לצליל הסטריאו, ציירו על הווילון הקולי את תנועת הצליל (שיטת קודאי), ובחרו היכן נמצא הקודקוד!',
          presetId: 'quadratic',
          params: { a: 0.35, p: 2, k: -2 },
          config: { scaleMode: 'continuous', signTimbre: true, earcons: true, anchor: false },
          prompt: 'היכן נמצאת נקודת הקודקוד (ההיפוך) של הפרבולה?',
          options: [
            'מימין לציר y (x = +2)',
            'משמאל לציר y (x = −2)',
            'בדיוק במרכז (x = 0)',
            'אין נקודת היפוך'
          ],
          correctIndex: 0,
          explanation: 'חלפה למעלה ממחצית הדרך לפני רגע ההאטה וההיפוך בצד ימין של הסטריאו — הקודקוד ב־<bdi dir="ltr">(2, −2)</bdi>.',
          concept: 'vertex',
          optionFeedback: [
            null,
            'הסטריאו מגלה את המיקום: רגע ההאטה וההיפוך נשמע באוזן ימין, ולכן x חיובי.',
            'אם הקודקוד היה במרכז, ההיפוך היה נשמע באמצע המסע, בדיוק בין שתי האוזניים. כאן הוא הגיע מאוחר יותר, מימין.',
            'לכל פרבולה יש קודקוד אחד. שמעתם את הצליל יורד, מאט, ואז עולה שוב: זה ההיפוך.'
          ],
          selfExplain: {
            options: [
              'בקודקוד קצב השינוי מתאפס, ולכן הצליל מאט לפני שהוא מתהפך',
              'הקודקוד הוא תמיד הנקודה הגבוהה ביותר בגרף',
              'הקודקוד נמצא תמיד על ציר y'
            ],
            correctIndex: 0
          }
        }
      ]
    },

    // ==================== LESSON 6 ====================
    {
      id: 6,
      unitId: 'unitC',
      track: 'enrichment',
      trackLabel: 'העשרה לתיכון',
      title: 'בין פנייה חלקה לפינה חדה',
      subtitle: 'השוו בין הפרבולה לגרף הערך המוחלט בעזרת צליל.',
      badge: 'x² מול |x|',
      objectives: [
        'להבחין באוזן בין עיקול חלק (x²) לבין שפיץ חד (|x|)',
        'להסביר למה ל-|x| אין משיק יחיד בנקודה x = 0',
        'לקשר בין שינוי פתאומי בשיפוע לבין שינוי פתאומי בצליל'
      ],
      keyPoints: [
        'בפרבולה השיפוע משתנה בהדרגה ומגיע ל-0 בקודקוד',
        'בערך מוחלט השיפוע קופץ מ-<bdi dir="ltr">−1</bdi> ל-<bdi dir="ltr">+1</bdi> בבת אחת',
        'שפיץ = אין משיק יחיד'
      ],
      steps: [
        {
          type: 'duet_listen',
          label: '🎧 דואט השוואה',
          title: 'כיצד משתנה הכיוון ליד נקודת המינימום?',
          instruction: 'השוו בין שתי הפונקציות ליד מרכז הגרף. חזו מה יקרה לגובה של כל צליל לקראת שינוי הכיוון.',
          predict: {
            question: 'הביטו בשני הגרפים סביב x = 0. מה ההבדל שתשמעו?',
            options: [
              'הפרבולה תאט בהדרגה, והערך המוחלט יתהפך בבת אחת',
              'שני הצלילים יתהפכו בדיוק באותה צורה',
              'הערך המוחלט יאט בהדרגה, והפרבולה תתהפך בחדות'
            ],
            correctIndex: 0,
            reveal: 'בפרבולה גודל השיפוע קטן בהדרגה עד 0, ולכן הצליל מאט. בערך המוחלט השיפוע קופץ מ-−1 ל-+1, ולכן ההיפוך חד ומיידי.'
          },
          fnA: { presetId: 'quadratic', params: { a: 0.35, p: 0, k: -1 } },
          fnB: { presetId: 'abs', params: { a: 1.0, p: 0, k: -1 } },
          config: { scaleMode: 'continuous' }
        },
        {
          type: 'explore',
          label: '🎛️ חקר מונחה',
          title: 'בדקו את השיפוע בנקודת השפיץ x = 0',
          instruction: 'גררו את הסמן אל x = 0 (או פתחו רמז חזותי ולחצו על השורה x = 0 בטבלה). ראו איך המערכת מזהה שאין שם משיק יחיד!',
          missionText: 'עצרו על נקודת השפיץ (x ≈ 0) וצפו בחיווי ⚡ שפיץ חד',
          missionType: 'scrub_near_x',
          missionTarget: 0,
          missionTolerance: 0.14,
          fadeLayers: ['showKeyPoints', 'showSignZones'],
          fadeTable: true,
          presetId: 'abs',
          params: { a: 1, p: 0, k: 0 },
          sliders: [],
          showMiniTable: true,
          config: {
            scaleMode: 'continuous',
            playMode: 'continuous',
            anchor: false,
            signTimbre: true,
            earcons: true,
            metronome: false,
            layers: { showKeyPoints: true, showSteps: false, showSignZones: true, showTangent: true, showPianoAxis: false }
          }
        },
        {
          type: 'pairs',
          label: '⚖️ השוואה',
          title: 'מבחן אוזניים: מי הפרבולה ומי הערך המוחלט?',
          instruction: 'האזינו ל-A ול-B בזהירות סביב נקודת המינימום.',
          fnA: { presetId: 'abs', params: { a: 0.9, p: 0, k: -1 } },
          fnB: { presetId: 'quadratic', params: { a: 0.35, p: 0, k: -1 } },
          question: 'איזה צליל הוא פרבולה חלקה (x²) עם האטה ברורה בקודקוד?',
          correct: 'B',
          explanation: 'בפרבולה קצב השינוי מתקרב לאפס לפני העלייה. בגרף הערך המוחלט הפנייה חדה.',
          concept: 'corner',
          wrongFeedback: 'בצליל שבחרתם ההיפוך היה חד ומיידי, בלי רגע של האטה. זה הסימן של ערך מוחלט ושל שפיץ.',
          selfExplain: {
            options: [
              'בפרבולה השיפוע משתנה ברציפות ומגיע לאפס. בגרף הערך המוחלט שבשאלה הוא משתנה בבת אחת ממינוס 0.9 לפלוס 0.9.',
              'לערך מוחלט אין נקודת מינימום',
              'פרבולה עולה מהר יותר מערך מוחלט בכל נקודה'
            ],
            correctIndex: 0
          }
        }
      ]
    },

    // ==================== LESSON 7 ====================
    {
      id: 7,
      unitId: 'unitD',
      track: 'enrichment',
      trackLabel: 'העשרה לתיכון',
      title: 'גבולות, קטיעות וגלים',
      subtitle: 'חקרו את הקשר בין צליל, תחום הגדרה ומחזוריות.',
      badge: '2ln(x) · 2/x · sin · 1.5ˣ',
      objectives: [
        'להבחין בין נקודה מחוץ לתחום ההגדרה לבין ערך מחוץ לטווח השמע',
        'לקשר את התנהגות הגרף ליד אסימפטוטה אנכית לקטיעה בצליל',
        'להבחין בין מחזוריות רכה (sin) לבין ״שיגורים״ (tan)'
      ],
      keyPoints: [
        'כשאין צליל בודקים את הנוסחה ואת ערך הפונקציה. ייתכן שערך מוגדר יצא מטווח השמע.',
        'למשל, הפונקציה <bdi dir="ltr">2/x</bdi> אינה מוגדרת באפס, אך ב־<bdi dir="ltr">x = 0.1</bdi> ערכה 20 והיא מושתקת.',
        '<bdi dir="ltr">sin</bdi> עולה ויורדת ברכות, <bdi dir="ltr">tan</bdi> משגרת שוב ושוב'
      ],
      steps: [
        {
          type: 'explore_gallery',
          label: '🎛️ גלריית האזנה',
          title: '4 התנהגויות קוליות מיוחדות',
          instruction: 'נגנו כל אחת מארבע הפונקציות עד הסוף. נסו את הלוגריתם בנקודה שלילית ואת הפונקציה המעריכית בקצה הימני. מה מראה הערך של y בכל מקרה?',
          fadeLayers: ['showKeyPoints', 'showSignZones'],
          items: [
            { presetId: 'ln', params: { a: 2, k: 0 }, label: '2ln(x)', desc: 'תחום הגדרה x > 0: שקט מוחלט בכל החצי השמאלי!' },
            { presetId: 'reciprocal', params: { a: 2, k: 0 }, label: '2/x', desc: 'אסימפטוטה אנכית ב-x = 0: הפסקת צליל וקפיצה ממעמקים לגובה.' },
            { presetId: 'sine', params: { A: 2.5, w: 1.2, k: 0 }, label: '2.5sin(1.2x)', desc: 'מחזוריות רכה: המנגינה חוזרת על עצמה בקצב קבוע.' },
            { presetId: 'exp', params: { a: 1, b: 1.5, k: 0 }, label: '1.5ˣ', desc: 'הגובה עולה בקצב גובר. הצליל דועך מחוץ לטווח, והפונקציה עדיין מוגדרת.' }
          ],
          config: {
            scaleMode: 'continuous',
            playMode: 'continuous',
            anchor: false,
            signTimbre: true,
            earcons: true,
            metronome: false,
            layers: { showKeyPoints: true, showSteps: false, showSignZones: true, showTangent: false, showPianoAxis: false }
          }
        },
        {
          type: 'pairs',
          label: '⚖️ השוואה',
          title: 'לאיזה גרף יש ענף משמאל לאפס?',
          instruction: 'האזינו ל-A ול-B וגלו איזו מהן אינה מוגדרת כלל עבור x ≤ 0.',
          fnA: { presetId: 'reciprocal', params: { a: 2, k: 0 } },
          fnB: { presetId: 'ln', params: { a: 2, k: 0 } },
          question: 'איזה צליל מייצג את הפונקציה הלוגריתמית?',
          correct: 'B',
          explanation: 'הלוגריתם אינו מוגדר עבור x קטן מאפס או שווה לו. בפונקציה ההופכית רק האפס מחוץ לתחום, אבל גם ערכים קרובים לאפס חורגים מטווח השמע.',
          concept: 'domain',
          wrongFeedback: 'למספרים שליליים יש הופכי. לעומת זאת, הלוגריתם הממשי מוגדר רק למספרים חיוביים. בדקו את שתי הנוסחאות במינוס אחת.',
          selfExplain: {
            options: [
              'תחום ההגדרה של ln הוא x > 0, ולכן משמאל ל-0 אין צליל בכלל',
              'הפונקציה 2/x לא מוגדרת בכל החצי השמאלי',
              'ln תמיד שלילית ולכן שקטה'
            ],
            correctIndex: 0
          }
        },
        {
          type: 'quiz',
          label: '🎯 בדיקת הבנה',
          title: 'זיהוי עיוור: מי ״משגרת״ שוב ושוב?',
          instruction: 'הקשיבו לפונקציה המסתורית ונסו לזהות את סוג ההתנהגות שלה.',
          presetId: 'tan',
          params: { a: 0.9, w: 0.6 },
          config: { scaleMode: 'continuous', signTimbre: true, earcons: false, anchor: false },
          prompt: 'איזו פונקציה יוצרת סדרה של ״שיגורים״ עולים עם אסימפטוטות אנכיות?',
          options: [
            'פונקציית טנגנס a·tan(ωx)',
            'גל סינוס מחזורי A·sin(ωx)',
            'פונקציה מעריכית eˣ',
            'פרבולה x²'
          ],
          correctIndex: 0,
          explanation: 'טנגנס היא מחזורית אך כוללת אסימפטוטות בכל מקום שבו cos(ωx) = 0.',
          concept: 'domain',
          optionFeedback: [
            null,
            'גם סינוס מחזורי, אבל הוא עולה ויורד ברכות בין שני גבהים קבועים. כאן הצליל המריא ונקטע שוב ושוב: אלה האסימפטוטות.',
            'פונקציה מעריכית ממריאה פעם אחת בלבד, בצד ימין. כאן ההמראה חזרה על עצמה כמה פעמים.',
            'לפרבולה יש שינוי כיוון אחד בלבד. כאן היו קטיעות חוזרות.'
          ],
          selfExplain: {
            options: [
              'טנגנס לא מוגדרת בכל נקודה שבה cos(ωx) = 0, ולכן הצליל נקטע ומתחיל מחדש',
              'טנגנס עולה פעם אחת בלבד לאורך כל הציר',
              'אסימפטוטה אנכית נשמעת כתו קבוע וארוך'
            ],
            correctIndex: 0
          }
        }
      ]
    },

    // ==================== LESSON 8 ====================
    {
      id: 8,
      unitId: 'unitD',
      track: 'enrichment',
      trackLabel: 'העשרה לתיכון',
      title: 'תנודות ומבחן סיום',
      subtitle: 'חקרו את התנהגות הפונקציה ליד האפס ובדקו מה למדתם.',
      badge: 'x·sin(ω/x)',
      objectives: [
        'לחקור את גובה הצליל בסביבת האפס ולקשר אותו לגבולות של ערכי הפונקציה',
        'לזהות משפחות של פונקציות בשאלות שמיעה',
        'לבחור נושא לחזרה בעזרת תוצאות התרגול'
      ],
      steps: [
        {
          type: 'explore',
          label: '🎧 אפקט הוואו',
          title: 'מה קורה לתנודות סמוך לאפס?',
          instruction: 'חזו מה תשמעו ליד מרכז הגרף. האזינו, ואז שנו את הפרמטר ובדקו מה השתנה.',
          missionText: 'העלו את דחיסות התנודות ל-ω ≥ 8 והאזינו שוב',
          missionType: 'param_gte',
          missionParam: 'w',
          missionTarget: 8,
          predict: {
            question: 'מה יקרה לגובה הצליל ככל שמתקרבים ל-x = 0?',
            options: [
              'התנודות יתגברו והצליל יקפוץ לגבהים',
              'התנודות יתכווצו והצליל יתקרב לתו של y = 0',
              'הצליל ייעלם לגמרי'
            ],
            correctIndex: 1,
            reveal: 'מחוץ לאפס מתקיים <bdi dir="ltr">|x·sin(ω/x)| ≤ |x|</bdi>. לכן הגבול הוא אפס והגובה מתקרב לתו הייחוס. הביטוי המקורי אינו מוגדר באפס. במעבדה הגדרנו שם ערך אפס כהמשך רציף.'
          },
          presetId: 'wiggle',
          params: { a: 1, w: 6 },
          sliders: ['w'],
          config: {
            scaleMode: 'continuous',
            playMode: 'continuous',
            anchor: false,
            signTimbre: true,
            earcons: false,
            metronome: false,
            layers: { showKeyPoints: false, showSteps: false, showSignZones: false, showTangent: false, showPianoAxis: false }
          }
        },
        {
          type: 'final_exam',
          label: '🏆 מבחן סיום',
          title: 'מבחן שמיעה דינמי (4 שאלות)',
          instruction: 'ארבע שאלות שמיעה הן מדגם קצר של נושאים. אפשר להאזין שוב לפני הבחירה.'
        },
        {
          type: 'graduation',
          label: '📊 סיכום אישי',
          title: 'התקדמות והמלצות לתרגול',
          instruction: 'בדקו אילו שלבים כבר ביצעתם ולאילו נושאים תרצו לחזור.'
        }
      ]
    }
  ];

  const CONCEPT_META = [
    { id: 'sign', title: 'סימן וגוון (מעל/מתחת לציר x)', lessonId: 1 },
    { id: 'direction', title: 'כיוון מול סימן (עלייה/ירידה ≠ חיוביות)', lessonId: 2 },
    { id: 'slope', title: 'שיפוע כמרווח קבוע (<bdi dir="ltr">m</bdi> ו-<bdi dir="ltr">Δy</bdi>)', lessonId: 3 },
    { id: 'system', title: 'מערכות משוואות ואוניסון (f = g)', lessonId: 4 },
    { id: 'vertex', title: 'קצב משתנה וקודקוד פרבולה', lessonId: 5 },
    { id: 'corner', title: 'עיקול חלק מול שפיץ חד (|x|)', lessonId: 6 },
    { id: 'domain', title: 'תחום הגדרה, אסימפטוטות ומחזוריות', lessonId: 7 }
  ];

  // Spaced & interleaved retrieval warm-up questions for Lessons 3–8
  const WARMUP_BANK = {
    3: [
      {
        sourceLesson: 1,
        concept: 'sign',
        presetId: 'constant',
        params: { c: 3 },
        config: { scaleMode: 'continuous', signTimbre: true, earcons: true, anchor: true },
        prompt: 'חזרה מהירה: מה מאפיין את הצליל הקבוע ששמעתם?',
        options: [
          'פונקציה קבועה חיובית (מעל ציר x — גוון בהיר)',
          'פונקציה קבועה שלילית (מתחת לציר x — גוון חם)',
          'פונקציה עולה בקצב קבוע',
          'פונקציית מדרגה בדידה'
        ],
        correctIndex: 0,
        optionFeedback: [
          null,
          'הגובה אכן היה קבוע, אך הגוון היה בהיר וצלול מעל צליל העוגן דו4 — סימן ש-y חיובי.',
          'בפונקציה עולה הגובה מטפס בהדרגה. כאן התו נשאר יציב לחלוטין.',
          'בפונקציית מדרגה יש קפיצות בדידות כל יחידה; כאן הצליל רציף וקבוע.'
        ],
        explanation: 'התו נשאר קבוע ומעל ציר x עם גוון בהיר: f(x) = 3.'
      },
      {
        sourceLesson: 2,
        concept: 'direction',
        presetId: 'linear_dec',
        params: { m: -1, b: 2.5 },
        config: { scaleMode: 'continuous', signTimbre: true, earcons: true, anchor: false },
        prompt: 'חזרה מהירה: מה נכון לגבי הפונקציה לפני הפינג (חציית ציר x)?',
        options: [
          'יורדת בגובה ועדיין חיובית (בהירה)',
          'עולה בגובה ושלילית (חמה)',
          'יורדת ותמיד שלילית מההתחלה',
          'קבועה וחיובית'
        ],
        correctIndex: 0,
        optionFeedback: [
          null,
          'הצליל ירד בגובהו ולא עלה, והגוון שלו לפני הפינג היה בהיר (חיובי).',
          'זכרו: ירידה מתארת כיוון, ושליליות מתארת מיקום מתחת לציר x. עד הפינג ב-x = 2.5 הצליל בהיר!',
          'כאן הגובה השתנה באופן עקבי כלפי מטה, לא נשאר קבוע.'
        ],
        explanation: 'ירידה וחיוביות הן תכונות נפרדות — עד x = 2.5 הפונקציה יורדת ובכל זאת חיובית!'
      }
    ],
    4: [
      {
        sourceLesson: 1,
        concept: 'sign',
        presetId: 'constant',
        params: { c: -2 },
        config: { scaleMode: 'continuous', signTimbre: true, earcons: true, anchor: true },
        prompt: 'חזרה מהירה: איזה סוג פונקציה מתנגנת מאחורי הווילון?',
        options: [
          'פונקציה קבועה שלילית (מתחת לציר x — גוון חם)',
          'פונקציה קבועה חיובית (מעל לציר x)',
          'פונקציה יורדת בקצב קבוע',
          'פונקציית שפיץ |x|'
        ],
        correctIndex: 0,
        optionFeedback: [
          null,
          'שימו לב לגוון החם והנמוך עם הסאב-אוקטבה: הוא מסמן ערכים מתחת לציר x (שליליים).',
          'הגובה כאן לא ירד לאורך המסע — הוא נותר קבוע לחלוטין על y = −2.',
          'ב-|x| שומעים ירידה, שפיץ ואז עלייה. כאן הגובה קבוע לכל אורך הדרך.'
        ],
        explanation: 'גובה קבוע עם גוון חם (מתחת לעוגן C4): זוהי f(x) = −2.'
      },
      {
        sourceLesson: 3,
        concept: 'slope',
        presetId: 'linear_inc',
        params: { m: 2, b: -2 },
        config: { scaleMode: 'continuous', playMode: 'steps', signTimbre: true, earcons: false, anchor: false, metronome: true },
        prompt: 'חזרה מהירה · בכל פעימה x גדל ביחידה. עלייה של יחידה ב־y שווה לשני חצאי טון. מה השיפוע?',
        options: [
          'm = 2 (ארבעה חצאי טון בכל צעד)',
          'm = 1 (שני חצאי טון בכל צעד)',
          'm = 0 (אותו תו כל הזמן)',
          'קצב משתנה (פרבולה)'
        ],
        correctIndex: 0,
        optionFeedback: [
          null,
          'בשיפוע 1 שומעים שני חצאי טון בכל צעד. כאן שומעים מרווח כפול.',
          'ב-m = 0 התו אינו משתנה כלל בין פעימה לפעימה.',
          'בפרבולה המרווחים גדלים וקטנים בעצמם; כאן כל הדילוגים זהים זה לזה.'
        ],
        explanation: 'בכל צעד של יחידה אחת ימינה שומעים עלייה של ארבעה חצאי טון, כלומר שתי יחידות ב־y. מכאן שהשיפוע הוא 2.'
      }
    ],
    5: [
      {
        sourceLesson: 2,
        concept: 'direction',
        presetId: 'linear_inc',
        params: { m: 0.8, b: -2 },
        config: { scaleMode: 'continuous', signTimbre: true, earcons: true, anchor: false },
        prompt: 'חזרה מהירה: מה נכון על הפונקציה בחלקו השמאלי של המסע (לפני הפינג)?',
        options: [
          'עולה בגובה ועדיין שלילית (גוון חם)',
          'יורדת בגובה ועדיין חיובית (גוון בהיר)',
          'עולה בגובה ותמיד חיובית',
          'קבועה מתחת לציר x'
        ],
        correctIndex: 0,
        optionFeedback: [
          null,
          'הצליל כאן מטפס כלפי מעלה (עולה), לא יורד.',
          'זכרו: עלייה ≠ חיוביות! לפני הפינג ב-x = 2.5 הגוון חם (מתחת לציר x) למרות שהצליל מטפס.',
          'הגובה מטפס בהתמדה — לא מדובר בפונקציה קבועה.'
        ],
        explanation: 'כמו שיורדת יכולה להיות חיובית, כך עולה יכולה להיות שלילית עד החצייה של ציר x!'
      },
      {
        sourceLesson: 4,
        concept: 'system',
        duetQuiz: true,
        fnA: { presetId: 'linear_inc', params: { m: 0.4, b: 1 } },
        fnB: { presetId: 'linear_inc', params: { m: 1.4, b: -1 } },
        config: { scaleMode: 'continuous', signTimbre: true, earcons: true, anchor: false },
        prompt: 'חזרה מהירה: כמה נקודות אוניסון (חיתוך) נשמעו בדואט שני הישרים?',
        options: [
          'אוניסון אחד (פתרון יחיד למערכת)',
          'אפס אוניסונים (ישרים מקבילים)',
          'שני אוניסונים (פרבולה וישר)',
          'התלכדות לכל אורך הדרך'
        ],
        correctIndex: 0,
        optionFeedback: [
          null,
          'שמעו את רגע ההתלכדות והפעמון: המרווח בין הקולות הצטמצם, נסגר ונפתח שוב.',
          'שני ישרים שונים יכולים להיפגש לכל היותר פעם אחת. שני מפגשים דורשים עיקול.',
          'אם הם היו מתלכדים תמיד, לא היה נשמע מרווח לפני ואחרי הפעמון.'
        ],
        explanation: 'לשני הישרים שיפועים שונים (0.4 מול 1.4), ולכן הם נפגשים באוניסון יחיד ב-(2, 1.8).'
      }
    ],
    6: [
      {
        sourceLesson: 3,
        concept: 'slope',
        presetId: 'linear_inc',
        params: { m: 1, b: 0 },
        config: { scaleMode: 'continuous', playMode: 'steps', signTimbre: true, earcons: false, anchor: false, metronome: true },
        prompt: 'חזרה מהירה: איזו התנהגות של Δy מתאימה לצעדים השווים ששמעתם?',
        options: [
          'Δy קבוע ושווה ל-+1 (פונקציה קווית)',
          'Δy גדל בכל צעד (פרבולה)',
          'Δy = 0 (פונקציה קבועה)',
          'Δy מתחלף בין חיובי לשלילי (סינוס)'
        ],
        correctIndex: 0,
        optionFeedback: [
          null,
          'בפרבולה שומעים האטה והאצה של המרווחים. כאן כל צעד היה זהה לחברו.',
          'ב-Δy = 0 חוזרים שוב ושוב על אותו תו בדיוק.',
          'כאן הכיוון היה כל הזמן כלפי מעלה ללא היפוכים.'
        ],
        explanation: 'בכל צעד ימינה ערך הפונקציה גדל ביחידה אחת, כלומר בשני חצאי טון במיפוי הרציף.'
      },
      {
        sourceLesson: 5,
        concept: 'vertex',
        presetId: 'quadratic',
        params: { a: -0.35, p: -1.5, k: 2.5 },
        config: { scaleMode: 'continuous', signTimbre: true, earcons: true, anchor: false },
        prompt: 'חזרה מהירה: היכן נשמע קודקוד הפרבולה ומה סוגו?',
        options: [
          'מקסימום (פסגה) משמאל לציר y',
          'מינימום (שקע) משמאל לציר y',
          'מקסימום (פסגה) מימין לציר y',
          'אין קודקוד — עלייה רציפה'
        ],
        correctIndex: 0,
        optionFeedback: [
          null,
          'הפונקציה עלתה לפסגה וירדה ממנה — זו נקודת מקסימום, לא מינימום.',
          'שימו לב לסטריאו: רגע ההאטה וההיפוך הופיע מוקדם, באוזן שמאל (x = −1.5).',
          'לכל פרבולה יש נקודת היפוך (קודקוד) אחת.'
        ],
        explanation: 'זוהי פרבולה הפוכה (a < 0) שקודקוד המקסימום שלה נמצא משמאל לציר y ב-(−1.5, 2.5).'
      }
    ],
    7: [
      {
        sourceLesson: 4,
        concept: 'system',
        duetQuiz: true,
        fnA: { presetId: 'linear_dec', params: { m: -0.6, b: 2 } },
        fnB: { presetId: 'linear_dec', params: { m: -0.6, b: -1.5 } },
        config: { scaleMode: 'continuous', signTimbre: true, earcons: true, anchor: false },
        prompt: 'חזרה מהירה: מה מתאר את הדואט ששמעתם?',
        options: [
          'ישרים מקבילים יורדים (מרווח קבוע, 0 פתרונות)',
          'ישרים נחתכים (אוניסון יחיד)',
          'פרבולה וערך מוחלט הנפגשים פעמיים',
          'ישרים מקבילים עולים'
        ],
        correctIndex: 0,
        optionFeedback: [
          null,
          'המרווח בין שני הקולות לא נסגר ולא נשמע פעמון אוניסון.',
          'אין כאן היפוך כיוון — שני הקולות ירדו ברציפות באותו שיפוע.',
          'כיוון התנועה היה למטה (שיפוע שלילי m = −0.6), לא למעלה.'
        ],
        explanation: 'לשני הקולות אותו שיפוע שלילי (m = −0.6), ולכן הם מקבילים ואינם נפגשים לעולם.'
      },
      {
        sourceLesson: 6,
        concept: 'corner',
        presetId: 'abs',
        params: { a: 0.9, p: 0, k: -1.5 },
        config: { scaleMode: 'continuous', signTimbre: true, earcons: true, anchor: false },
        prompt: 'חזרה מהירה: שימו לב להיפוך ב-x = 0 — איזו פונקציה זו?',
        options: [
          'ערך מוחלט |x| (שפיץ חד ללא האטה)',
          'פרבולה x² (האטה חלקה בקודקוד)',
          'פונקציית מדרגה ⌊x⌋',
          'פונקציה קווית יורדת בלבד'
        ],
        correctIndex: 0,
        optionFeedback: [
          null,
          'בפרבולה גודל השיפוע קטן בהדרגה עד 0 ומרגישים רגע של רגיעה; כאן ההיפוך מיידי וחד.',
          'במדרגה שומעים קטעים שטוחים וקפיצות, לא ירידה ועלייה רציפות.',
          'כאן הכיוון התהפך ב-x = 0 לעלייה.'
        ],
        explanation: 'שינוי הכיוון המיידי ללא האטה (מ-−0.9 ל-+0.9) הוא סימן ההיכר של ערך מוחלט.'
      }
    ],
    8: [
      {
        sourceLesson: 5,
        concept: 'vertex',
        presetId: 'quadratic',
        params: { a: 0.35, p: 0, k: -2 },
        config: { scaleMode: 'continuous', signTimbre: true, earcons: true, anchor: false },
        prompt: 'חזרה מהירה: שמעתם ירידה, האטה רכה והיפוך לעלייה במרכז. מה זו?',
        options: [
          'פרבולה חלקה עם מינימום במרכז',
          'ערך מוחלט עם שפיץ חד במרכז',
          'פרבולה הפוכה (מקסימום)',
          'לוגריתם ln(x)'
        ],
        correctIndex: 0,
        optionFeedback: [
          null,
          'ב-|x| ההיפוך חד ומיידי; כאן הורגשה האטה חלקה לקראת התחתית.',
          'בפרבולה הפוכה הצליל עולה לפסגה ואז יורד; כאן הוא ירד לעמק ואז עלה.',
          'ב-ln(x) יש שתיקה מוחלטת בכל החצי השמאלי.'
        ],
        explanation: 'האטה רכה לקראת המינימום במרכז והאצה החוצה הן חותמה של פרבולה (0.35x² − 2).'
      },
      {
        sourceLesson: 7,
        concept: 'domain',
        presetId: 'ln',
        params: { a: 2, k: 0 },
        config: { scaleMode: 'continuous', signTimbre: true, earcons: true, anchor: false },
        prompt: 'חזרה מהירה: מדוע הייתה דממה מוחלטת בחצי השמאלי של הציר?',
        options: [
          'זוהי ln(x) שאינה מוגדרת עבור x ≤ 0',
          'זוהי 2/x שיש לה חור רק ב-x = 0',
          'המערכת השתתקה כי ה-y היה גבוה מדי',
          'זוהי פונקציה קבועה y = 0'
        ],
        correctIndex: 0,
        optionFeedback: [
          null,
          'לפונקציה 2/x יש צליל בחצי השמאלי, וההפסקה מתרחשת רק לרגע קט סביב x = 0.',
          'ב-x < 0 התדר לא יצא מהגרף — הפונקציה פשוט לא קיימת בתחום זה.',
          'בפונקציה קבועה שומעים צליל רציף; כאן היה שקט בחצי שמאל ואז עלייה הולכת ומאטה.'
        ],
        explanation: 'תחום ההגדרה של הלוגריתם הטבעי ln(x) הוא x > 0 בלבד — ולכן משמאל לאפס יש דממה.'
      }
    ]
  };

  function getWarmupForLesson(lessonId) {
    return WARMUP_BANK[lessonId] ? WARMUP_BANK[lessonId] : [];
  }

  function getLessonById(id) {
    for (let i = 0; i < COURSE_LESSONS.length; i++) {
      if (COURSE_LESSONS[i].id === id) return COURSE_LESSONS[i];
    }
    return COURSE_LESSONS[0];
  }

  function getUnitById(id) {
    for (let i = 0; i < COURSE_UNITS.length; i++) {
      if (COURSE_UNITS[i].id === id) return COURSE_UNITS[i];
    }
    return COURSE_UNITS[0];
  }

  function getTotalSteps() {
    let sum = 0;
    for (let i = 0; i < COURSE_LESSONS.length; i++) sum += COURSE_LESSONS[i].steps.length;
    return sum;
  }

  NS.COURSE_UNITS = COURSE_UNITS;
  NS.COURSE_LESSONS = COURSE_LESSONS;
  NS.CONCEPT_META = CONCEPT_META;
  NS.WARMUP_BANK = WARMUP_BANK;
  NS.getWarmupForLesson = getWarmupForLesson;
  NS.getLessonById = getLessonById;
  NS.getUnitById = getUnitById;
  NS.getTotalSteps = getTotalSteps;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = NS;
  }
})(typeof window !== 'undefined' ? window : globalThis);
