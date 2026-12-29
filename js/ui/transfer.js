(function (root) {
  'use strict';
  const NS = root.SoundMath;
  const KEY = NS.Storage.STORAGE_KEY + '_silent';
  const DAY = 86400000;
  // Parallel classroom examples, not equated test forms. Each first response counts once.
  // Per item: mathematical evidence, question, correct answer, distractors, worked explanation.
  // Topic IDs 1–8 also serve as the lesson-to-practice links.
  const topics = [
    ['קריאת נקודה וערך קבוע',
      ['f(x) = −4', 'מה הערך בקלט 6?', '\u2066−4\u2069', '6', '\u2066−24\u2069', 'בנוסחה אין משתנה. כל קלט, כולל 6, נותן את הערך מינוס ארבע.'],
      ['g(x) = 0', 'אילו נקודות שייכות לגרף?', 'כל הנקודות על ציר \u2066x\u2069', 'רק ראשית הצירים', 'כל הנקודות על ציר \u2066y\u2069', 'לכל קלט הפלט אפס. כל נקודה מהצורה \u2066(x, 0)\u2069 שייכת לגרף.']],
    ['כיוון וסימן',
      ['f(x) = 5 − x     ·     1 ≤ x ≤ 3', 'מה נכון בכל הקטע?', 'יורדת וחיובית', 'יורדת ושלילית', 'עולה וחיובית', 'בקצות הקטע הערכים הם 4 ואז 2. הישר יורד וגם הערך הקטן ביותר בקטע חיובי.'],
      ['g(x) = 2x − 7     ·     1 ≤ x ≤ 3', 'מה נכון בכל הקטע?', 'עולה ושלילית', 'עולה וחיובית', 'יורדת ושלילית', 'הערכים עולים ממינוס חמש למינוס אחת. השיפוע חיובי אך גם הערך הגבוה בקטע שלילי.']],
    ['שיפוע של ישר',
      ['(1, 2)     (3, 8)', 'מה שיפוע הישר העובר בשתי הנקודות?', '3', '6', '⅓', 'השינוי האנכי הוא 6 והשינוי האופקי הוא 2. מחלקים 6 ב־2 ומקבלים 3.'],
      ['(−2, 5)     (1, −1)', 'מה שיפוע הישר העובר בשתי הנקודות?', '\u2066−2\u2069', '\u2066−6\u2069', '2', 'השינוי האנכי הוא מינוס שש והשינוי האופקי הוא שלוש. המנה היא מינוס שתיים.']],
    ['מספר פתרונות למערכת',
      ['f(x) = 2x + 1     ·     g(x) = 2x − 4', 'בכמה נקודות הגרפים נפגשים?', 'באף נקודה', 'בנקודה אחת', 'באינסוף נקודות', 'לכל קלט ההפרש הוא 5. לישרים אותו שיפוע וחיתוכים שונים עם הציר האנכי.'],
      ['f(x) = 3(x + 1)     ·     g(x) = 3x + 3', 'בכמה נקודות הגרפים נפגשים?', 'באינסוף נקודות', 'באף נקודה', 'בנקודה אחת', 'אחרי פתיחת סוגריים מתקבלת אותה נוסחה בדיוק, ולכן כל קלט נותן ערכים שווים.']],
    ['סימטריה ופתיחה',
      ['f(x) = 2x²', 'לאילו קלטים מתאים הערך 8?', '\u2066−2, 2\u2069', 'רק 2', '\u2066−4, 4\u2069', 'מחלקים ב־2 ומקבלים \u2066x² = 4\u2069. שני מספרים מנוגדים מקיימים זאת.'],
      ['g(x) = −2x²', 'איזה סוג קיצון יש לפונקציה ומה ערכו?', 'מקסימום שערכו 0', 'מינימום שערכו 0', 'מקסימום שערכו 2', 'הפרבולה פתוחה כלפי מטה. הערך אפס בראשית ובכל נקודה אחרת הוא שלילי.']],
    ['קודקוד והזזות',
      ['f(x) = −(x + 2)² + 3', 'איפה נמצא הקודקוד ומה סוגו?', 'מקסימום ב־\u2066(−2, 3)\u2069', 'מינימום ב־\u2066(−2, 3)\u2069', 'מקסימום ב־\u2066(2, 3)\u2069', 'הריבוע מתאפס במינוס שתיים. בכל מקום אחר מחסירים מ־3 מספר חיובי.'],
      ['g(x) = 2(x − 3)² − 1', 'איפה נמצא הקודקוד ומה סוגו?', 'מינימום ב־\u2066(3, −1)\u2069', 'מינימום ב־\u2066(−3, −1)\u2069', 'מקסימום ב־\u2066(3, −1)\u2069', 'הריבוע אינו שלילי ומתאפס בקלט 3. שם מתקבל הערך הקטן ביותר, מינוס אחת.']],
    ['אפסים ותחומי סימן',
      ['f(x) = (x − 2)(x + 4)', 'מתי הפונקציה שלילית?', '\u2066−4 < x < 2\u2069', '\u2066−2 < x < 4\u2069', '\u2066x < −4\u2069 או \u2066x > 2\u2069', 'האפסים הם מינוס ארבע ושתיים. ביניהם גורם אחד שלילי והאחר חיובי.'],
      ['g(x) = 9 − x²', 'מתי הפונקציה חיובית?', '\u2066−3 < x < 3\u2069', '\u2066−3 ≤ x ≤ 3\u2069', '\u2066x < −3\u2069 או \u2066x > 3\u2069', 'נדרש \u2066x² < 9\u2069. הפתרונות נמצאים בין מינוס שלוש לשלוש ללא הקצוות.']],
    ['מודל ריבועי',
      ['h(t) = 9 − (t − 3)²   ·   0 ≤ t ≤ 6', 'הזמן נמדד בשניות והגובה במטרים. מתי מתקבל הגובה המרבי?', 'אחרי 3 שניות', 'אחרי 9 שניות', 'אחרי 6 שניות', 'הגובה המרבי הוא 9 מטרים. הוא מתקבל כאשר הריבוע מתאפס, אחרי 3 שניות.'],
      ['A(x) = x(6 − x)   ·   0 < x < 6', 'אורכי הצלעות במטרים. מה השטח המרבי של המלבן במ״ר?', '9', '3', '6', 'נכתוב \u2066A(x) = 9 − (x − 3)²\u2069. הרוחב 3 מטרים נותן את השטח המרבי, 9 מ״ר.']],
    ['משוואת ישר',
      ['(1, 3)     ·     (3, 7)', 'איזה ישר עובר בשתי הנקודות?', '\u2066y = 2x + 1\u2069', '\u2066y = 2x + 3\u2069', '\u2066y = 0.5x + 2.5\u2069', 'השיפוע הוא \u20664 / 2 = 2\u2069. נציב את הנקודה הראשונה ונקבל \u2066b = 3 − 2 = 1\u2069.'],
      ['m = −2     ·     (2, 5)', 'איזה ישר בעל השיפוע הנתון עובר בנקודה?', '\u2066y = −2x + 9\u2069', '\u2066y = −2x + 5\u2069', '\u2066y = −2x − 9\u2069', 'בהצבה מקבלים \u2066b = 5 − (−2)·2 = 9\u2069.']],
    ['חיתוך ישר ופרבולה',
      ['y = x²    ·    y = 4', 'כמה נקודות משותפות יש לשני הגרפים?', 'שתיים', 'אחת', 'אפס', 'מתקיים \u2066x² = 4\u2069 ולכן נקודות החיתוך הן \u2066(−2, 4)\u2069 ו־\u2066(2, 4)\u2069.'],
      ['y = x²    ·    y = 2x − 1', 'כמה נקודות משותפות יש לשני הגרפים?', 'אחת', 'שתיים', 'אפס', 'אחרי העברת אגפים מתקבל \u2066(x − 1)² = 0\u2069. יש פתרון יחיד ונקודת המפגש היא \u2066(1, 1)\u2069.']]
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
      { title: 'כיתה ח׳ · ישרים', ids: [1, 2, 3, 9, 4] },
      { title: 'כיתה ט׳ · פרבולות', ids: [5, 6, 7, 10, 8] }
    ];
    groups.forEach(group => {
      body.append(make('div', 'transfer-group-head', group.title));
      const list = make('div', 'silent-list');
      group.ids.forEach(id => {
        const t = topics[id - 1];
        if (!t) return;
        const phase = stage(id, Date.now());
        const row = button(t[0], () => question(id), 'choice-btn');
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
    const aid = NS.UI.createLearningAid(NS.Scaffolds.practice(id,later));
    body.append(aid,choices,label,reason,fb,actions);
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
