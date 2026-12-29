(function (root) {
  'use strict';
  const NS = root.SoundMath;
  const KEY = NS.Storage.STORAGE_KEY + '_silent';
  const DAY = 86400000;
  // Parallel classroom examples, not equated test forms. Each first response counts once.
  // Per item: mathematical evidence, question, correct answer, distractors, worked explanation.
  const topics = [
    ['פונקציה קבועה',
      ['f(x) = −4', 'מה נכון לכל ערך של x?', 'הערך שלילי וקבוע', 'הערך יורד כי יש מינוס', 'הערך שלילי רק משמאל לאפס', 'הציבו 0 ואז 3. בשני המקרים התוצאה היא מינוס ארבע. סימן הפלט שלילי והשינוי אפס.'],
      ['g(x) = 0', 'מה הסימן של הערך בכל נקודה?', 'אפס, שאינו חיובי ואינו שלילי', 'חיובי כי אין סימן מינוס', 'שלילי משמאל לאפס וחיובי מימין', 'כל קלט מחזיר אפס. הגרף מתלכד עם הציר האופקי.']],
    ['כיוון וסימן',
      ['f(x) = 3 − x     ·     0 ≤ x ≤ 2', 'מה קורה לאורך כל הקטע?', 'יורדת וחיובית', 'יורדת ושלילית', 'עולה וחיובית', 'בקצות הקטע הערכים הם 3 ואז 1. הישר יורד, ושני הערכים מעל אפס. כל הקטע ביניהם נשאר מעל הציר.'],
      ['g(x) = 2x − 7     ·     1 ≤ x ≤ 3', 'מה קורה לאורך כל הקטע?', 'עולה ושלילית', 'עולה וחיובית', 'יורדת ושלילית', 'בקצה השמאלי הערך מינוס חמש ובימני מינוס אחת. השיפוע חיובי אך גם הערך הגבוה בקטע שלילי.']],
    ['שיפוע של ישר',
      ['(1, 2)     (3, 8)', 'מה השיפוע של הישר העובר בשתי הנקודות?', '3', '6', '⅓', 'השינוי האנכי הוא 6 והשינוי האופקי הוא 2. מחלקים 6 ב־2 ומקבלים 3.'],
      ['(−2, 5)     (1, −1)', 'מה השיפוע של הישר העובר בשתי הנקודות?', '−2', '−6', '2', 'השינוי האנכי הוא מינוס שש והשינוי האופקי הוא שלוש. המנה היא מינוס שתיים.']],
    ['מספר פתרונות',
      ['f(x) = 2x + 1     ·     g(x) = 2x − 4', 'בכמה נקודות שני הגרפים נפגשים?', 'באף נקודה', 'בנקודה אחת', 'בכל נקודה', 'לכל קלט ההפרש הוא 5. לישרים אותו שיפוע וחיתוכים שונים עם הציר האנכי.'],
      ['f(x) = 3(x + 1)     ·     g(x) = 3x + 3', 'בכמה נקודות שני הגרפים נפגשים?', 'בכל נקודה', 'באף נקודה', 'רק בנקודה אחת', 'פתחו סוגריים בביטוי הראשון. מתקבלת אותה נוסחה בדיוק, ולכן כל קלט נותן ערכים שווים.']],
    ['קודקוד פרבולה',
      ['f(x) = −(x + 2)² + 3', 'איפה נמצא הקודקוד ומה סוגו?', 'מקסימום כאשר x = −2', 'מינימום כאשר x = −2', 'מקסימום כאשר x = 2', 'הריבוע מתאפס במינוס שתיים. בכל מקום אחר מחסירים מ־3 מספר חיובי, ולכן 3 הוא הערך הגדול ביותר.'],
      ['g(x) = 2(x − 3)² − 1', 'איפה נמצא הקודקוד ומה סוגו?', 'מינימום כאשר x = 3', 'מינימום כאשר x = −3', 'מקסימום כאשר x = 3', 'הריבוע אינו שלילי והוא מתאפס בשלוש. שם מתקבל הערך הקטן ביותר, מינוס אחת.']],
    ['פנייה חדה',
      ['f(x) = |x − 2|     ·     g(x) = (x − 2)²', 'לאיזה גרף פינה חדה כאשר x = 2?', 'רק לגרף של f', 'רק לגרף של g', 'לשני הגרפים', 'בגרף הערך המוחלט השיפוע משמאל הוא מינוס אחת ומימין אחת. בפרבולה השיפועים מתקרבים לאפס משני הצדדים.'],
      ['f(x) = x² + 1     ·     g(x) = 2|x| + 1', 'באיזה גרף אין שיפוע יחיד כאשר x = 0?', 'רק בגרף של g', 'רק בגרף של f', 'בשניהם יש שיפוע אפס', 'בגרף השני השיפוע משתנה ממינוס שתיים לשתיים בפינה. לגרף הראשון משיק אופקי בנקודת המינימום.']],
    ['תחום הגדרה',
      ['f(x) = 3/x     ·     x = 0.25', 'המעבדה משתיקה ערכים שגודלם מעל 6.35. מה קורה בנקודה הזאת?', 'הערך 12, מחוץ לטווח השמע', 'הפונקציה אינה מוגדרת', 'הערך אפס כי יש שקט', 'רבע אינו אפס. בחלוקה של 3 ברבע מקבלים 12. אין צליל למרות שקיים ערך.'],
      ['g(x) = 2/(x − 1)     ·     x = 1', 'מדוע אין ערך בנקודה הזאת?', 'המכנה מתאפס', 'הערך גדול מטווח השמע', 'הערך שווה לאפס', 'בהצבה מתקבל מכנה אפס. אין ערך ממשי למנה הזאת. ב־1.1 לעומת זאת מתקבל 20, ערך מוגדר מחוץ לטווח.']],
    ['תבניות הקו הישר וחיתוכים',
      ['y = −3x', 'מה נכון לגבי הישר הזה?', 'עובר בראשית \u2066(0, 0)\u2069 בלבד ואינו חותך את הצירים בנקודה אחרת', 'אינו עובר בראשית כי השיפוע שלילי', 'פונקציה קבועה המקבילה לציר \u2066x\u2069', 'במשוואה \u2066y = −3x\u2069 מתקיים \u2066b = 0\u2069, ולכן עבור \u2066x = 0\u2069 מקבלים \u2066y = 0\u2069 — הישר עובר בראשית \u2066(0, 0)\u2069. מאחר ש־\u2066m = −3 ≠ 0\u2069, הפתרון היחיד של \u2066−3x = 0\u2069 הוא \u2066x = 0\u2069.'],
      ['x = 5     ·     y = 5', 'איזו טענה מתארת נכון את שני הישרים?', '\u2066y = 5\u2069 פונקציה קבועה עם חיתוך ב־\u2066(0, 5)\u2069; \u2066x = 5\u2069 קו אנכי ואינו פונקציה', 'שניהם פונקציות קבועות המקבילות לציר \u2066x\u2069', '\u2066x = 5\u2069 פונקציה קבועה עם חיתוך ב־\u2066(0, 5)\u2069; \u2066y = 5\u2069 אינו פונקציה', 'בישר \u2066y = 5\u2069 לכל \u2066x\u2069 יש פלט יחיד \u2066y = 5\u2069 — פונקציה קבועה המקבילה לציר \u2066x\u2069 עם שיפוע \u2066m = 0\u2069 וחיתוך יחיד עם ציר \u2066y\u2069 ב־\u2066(0, 5)\u2069. בקו \u2066x = 5\u2069 לאותו קלט \u2066x = 5\u2069 מתאימים אינסוף ערכי \u2066y\u2069, ולכן אינו פונקציה.']],
    ['מציאת ייצוג אלגברי',
      ['(1, 3)     ·     (3, 7)', 'מה הייצוג האלגברי של הישר העובר בשתי הנקודות?', '\u2066y = 2x + 1\u2069', '\u2066y = 2x + 3\u2069', '\u2066y = 0.5x + 2.5\u2069', 'שלב 1: \u2066m = (7 − 3) / (3 − 1) = 4 / 2 = 2\u2069. שלב 2: מציבים \u2066(1, 3)\u2069 בנוסחה \u2066b = y₁ − m · x₁\u2069 ומקבלים \u2066b = 3 − 2 · 1 = 1\u2069. לכן \u2066y = 2x + 1\u2069.'],
      ['m = −2     ·     (2, 5)', 'מה משוואת הישר ששיפועו הנתון ועובר בנקודה?', '\u2066y = −2x + 9\u2069', '\u2066y = −2x + 5\u2069', '\u2066y = −2x − 9\u2069', 'מציבים \u2066m = −2\u2069 ואת הנקודה \u2066(2, 5)\u2069 בנוסחה \u2066b = y₁ − m · x₁\u2069: מקבלים \u2066b = 5 − (−2) · 2 = 5 + 4 = 9\u2069. לכן \u2066y = −2x + 9\u2069.']],
    ['סימטריה והזזה אופקית בפרבולה',
      ['f(x) = (x + 3)²', 'מהו קודקוד הפרבולה וכיצד היא מוזזת ביחס ל־x²?', 'קודקוד מינימלי ב־\u2066(−3, 0)\u2069 — הזזה 3 יחידות שמאלה', 'קודקוד מינימלי ב־\u2066(3, 0)\u2069 — הזזה 3 יחידות ימינה', 'קודקוד מינימלי ב־\u2066(0, 3)\u2069 — הזזה 3 יחידות למעלה', 'הריבוע \u2066(x + 3)²\u2069 מתאפס כאשר \u2066x + 3 = 0\u2069, כלומר ב־\u2066x = −3\u2069. שם מתקבל הערך המינימלי \u20660\u2069, ולכן הגרף מוזז 3 יחידות שמאלה ביחס ל־\u2066x²\u2069.'],
      ['f(x) = x²', 'כמה ערכי x מחזירים y = 9 וכמה מחזירים y = 0 (הקודקוד)?', 'עבור \u2066y = 9\u2069 יש שניים (\u2066x = −3, x = 3\u2069); עבור \u2066y = 0\u2069 יש אחד (\u2066x = 0\u2069)', 'עבור \u2066y = 9\u2069 יש רק \u2066x = 3\u2069; עבור \u2066y = 0\u2069 יש אחד (\u2066x = 0\u2069)', 'עבור \u2066y = 9\u2069 וגם עבור \u2066y = 0\u2069 יש שני ערכי \u2066x\u2069', 'מעל המינימום מתקבלים זוגות סימטריים: \u2066(−3)² = 9\u2069 וגם \u20663² = 9\u2069. בנקודת הקיצון עצמה (\u2066y = 0\u2069) יש פתרון יחיד \u2066x = 0\u2069.']]
  ];

  let log = {}, temporary = false, stop, current, modal, body, title;
  const make = function (tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  function button(label, action, cls) {
    const b = make('button', cls || 'btn-secondary', label);
    b.type = 'button';
    b.addEventListener('click', action);
    return b;
  }
  function stage(id, now) {
    const item = log[id];
    if (!item) return 'new';
    if (typeof item.later === 'boolean') return 'done';
    return now >= item.at + DAY ? 'due' : 'waiting';
  }
  function due() {
    return topics.map((t, i) => i + 1).filter(id => stage(id, Date.now()) === 'due');
  }
  function refresh() {
    const n = due().length;
    NS.UI.$('transferLabel').textContent = 'תרגול ללא שמע' + (n ? ' · ' + n + ' לחזרה' : '');
    document.querySelectorAll('[data-silent-summary]').forEach(node => {
      const all = Object.values(log);
      const later = all.filter(v => typeof v.later === 'boolean');
      const score = (a, key) => a.length ? (a.filter(v => v[key]).length + ' מתוך ' + a.length) : 'טרם נבדק';
      node.textContent = 'תשובות נכונות בניסיון הראשון · ' + score(all, 'first') +
        '   |   בחזרה כעבור יממה לפחות · ' + score(later, 'later');
    });
  }
  function save(id, later, ok) {
    if (!log[id]) log[id] = { first: ok, at: Date.now() };
    else if (later && stage(id, Date.now()) === 'due') {
      log[id].later = ok;
      log[id].laterAt = Date.now();
    }
    try { localStorage.setItem(KEY, JSON.stringify(log)); }
    catch (_) { temporary = true; }
    refresh();
  }
  function setTitle(label) {
    title.textContent = label;
    body.replaceChildren();
    modal.scrollTop = 0;
    title.focus();
  }
  function menu() {
    setTitle('תרגול ללא שמע');
    body.append(make('p', 'transfer-info', 'בחרו נושא. נסו להסביר את הדרך במילים שלכם לפני בדיקת התשובה. כעבור יממה תיפתח שאלה חדשה באותו נושא בדפדפן הזה.'));
    const groups = [
      { title: 'ליבת חט״ב (כיתות ז׳–ט׳)', ids: [1, 2, 3, 4, 5, 8, 9, 10] },
      { title: 'העשרה לתיכון', ids: [6, 7] }
    ];
    groups.forEach(group => {
      body.append(make('div', 'transfer-group-head', group.title));
      const list = make('div', 'silent-list');
      group.ids.forEach(id => {
        const t = topics[id - 1];
        if (!t) return;
        const phase = stage(id, Date.now());
        const row = button(id + ' · ' + t[0], () => question(id), 'choice-btn');
        const saved = log[id];
        const marker = ok => ok ? 'נכון' : 'כדאי לתרגל';
        const tag = !saved ? 'התחלה' : phase === 'due' ? 'חזרה חדשה' :
          phase === 'done' ? 'ראשונה · ' + marker(saved.first) + ' | חזרה · ' + marker(saved.later) : 'ראשונה · ' + marker(saved.first);
        row.append(make('span', 'silent-tag ' + phase, tag));
        list.append(row);
      });
      body.append(list);
    });
    const summary = make('p', 'transfer-info');
    summary.dataset.silentSummary = '';
    body.append(summary);
    refresh();
  }
  function question(id) {
    const topic = topics[id - 1];
    const phase = stage(id, Date.now());
    const later = phase === 'due' || phase === 'done';
    const again = phase === 'waiting' || phase === 'done';
    const [evidence, prompt, correct, wrong1, wrong2, reasoning] = topic[later ? 2 : 1];
    const q = NS.shuffleQuestion({options:[correct, wrong1, wrong2],correctIndex:0});
    setTitle(topic[0]);
    const banner = make('div', 'silent-meta', again ? 'תרגול חוזר · התוצאה השמורה לא תשתנה' : later ? 'חזרה לאחר יממה לפחות · דוגמה חדשה' : 'שאלה ראשונה · ללא שמע');
    const eq = make('div', 'silent-eq', evidence);
    eq.dir = 'ltr';
    body.append(banner, eq, make('h3', '', prompt));
    const choices = make('div','silent-list');
    const fb = make('div','silent-feedback');
    fb.setAttribute('role','status');
    const reason = make('textarea','silent-reason');
    reason.maxLength = 280;
    reason.id = 'silent-reason';
    reason.placeholder = 'בחרתי כך כי…';
    const label = make('label','silent-label','הסבירו בעל פה או בכתב. הטקסט כאן אינו נשמר או נבדק.');
    label.htmlFor = reason.id;
    let selected = -1;
    const check = button('בדיקת התשובה', () => {
      if (selected < 0 || check.disabled) return;
      check.disabled = true;
      reason.readOnly = true;
      const ok = selected === q.correctIndex;
      if (!again) save(id, later, ok);
      [...choices.children].forEach((c, i) => {
        c.disabled = true;
        if (i === q.correctIndex) c.classList.add('correct');
        else if (selected === i) c.classList.add('wrong');
      });
      fb.append(make('strong','', (ok ? 'נכון. ' : 'נבדוק שוב. ') + correct), make('p','',reasoning));
      fb.append(make('small','', temporary ? 'השמירה בדפדפן אינה זמינה. הנתונים יישמרו בעמוד הפתוח בלבד.' :
        (later ? 'השוו את ההסבר שלכם לפתרון. באיזה צעד השתמשתם באותו עיקרון?' : 'השוו את ההסבר שלכם לפתרון. השאלה הבאה בנושא תיפתח כעבור 24 שעות מהניסיון הראשון.')));
      check.hidden = true;
      fb.tabIndex = -1;
      fb.focus();
    }, 'btn-primary');
    check.disabled = true;
    q.options.forEach((opt,i) => {
      const choice = button(opt, () => {
        selected = i;
        [...choices.children].forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
        check.disabled = false;
      }, 'choice-btn');
      choice.setAttribute('aria-pressed', 'false');
      choices.append(choice);
    });
    const actions = make('div','silent-actions');
    actions.append(check, button('לכל הנושאים',menu));
    body.append(choices,label,reason,fb,actions);
  }
  function open(id) {
    stop();
    modal.showModal();
    if (id >= 1 && id <= topics.length) question(id);
    else menu();
  }
  function init(stopAudio, getLesson) {
    stop = stopAudio;
    current = getLesson;
    try {
      const data = JSON.parse(localStorage.getItem(KEY) || '{}');
      topics.forEach((t,i) => {
        const v = data && data[i+1];
        if (v && typeof v.first === 'boolean' && Number.isFinite(v.at)) log[i+1] = v;
      });
    } catch (_) { temporary = true; }
    modal = make('dialog', 'silent-dialog');
    modal.setAttribute('aria-labelledby','silent-title');
    const head = make('div','silent-head');
    title = make('h2');
    title.id = 'silent-title';
    title.tabIndex = -1;
    head.append(title, button('סגירה ×', () => modal.close()));
    body = make('div','silent-body');
    modal.append(head,body);
    modal.addEventListener('close', () => body.replaceChildren());
    document.body.append(modal);
    NS.UI.$('btnTransfer').addEventListener('click', () => open(due()[0] || current()));
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    refresh();
  }
  function addInvitation(host,id) {
    const panel = make('div','silent-invite');
    panel.append(make('strong','','האם תוכלו לפתור דוגמה חדשה גם בלי להאזין?'), button('נסו ללא שמע',() => open(id)));
    host.append(panel);
  }
  function addSummary(host) {
    const panel = make('div','mastery-section');
    const result = make('p','transfer-info');
    result.dataset.silentSummary = '';
    panel.append(make('h4','mastery-section-title','פתרון דוגמאות ללא שמע'), result, button('לכל הנושאים',() => open()));
    host.append(panel);
    queueMicrotask(refresh);
  }
  function reset() {
    log = {};
    try { localStorage.removeItem(KEY); } catch (_) { temporary = true; }
    refresh();
  }
  NS.Transfer = { init, reset, addSummary, addInvitation };
})(window);
