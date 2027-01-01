(function (root) {
  'use strict';

  const NS = (root.SoundMath = root.SoundMath || {});

  function $(id) {
    return document.getElementById(id);
  }

  function announce(msg) {
    const el = $('srAnnouncer');
    if (!el) return;
    el.textContent = '';
    setTimeout(function () {
      el.textContent = msg;
    }, 20);
  }

  // Half-unit slider stops are halfway between two notes in continuous mode.
  function pitchLabel(y, mode, includeLatin) {
    const note = NS.yToNoteInfo(y, mode);
    if (Math.abs(note.cents) === 50 && mode === 'continuous') {
      const lower = NS.yToNoteInfo(Math.floor(y), mode).latin;
      const upper = NS.yToNoteInfo(Math.ceil(y), mode).latin;
      return 'בין \u2066' + lower + '\u2069 ל־\u2066' + upper + '\u2069';
    }
    const name = note.hebrew.replace(/(\d+)$/, ' $1');
    return name + (includeLatin ? ' · \u2066' + note.latin + '\u2069' : '');
  }

  function createSliderRow(presetId, slKey, paramsObj, onUpdate) {
    const preset = NS.getPresetById(presetId);
    const sl = preset.sliders.find(function (s) { return s.key === slKey; });
    if (!sl) return null;

    const row = document.createElement('div');
    row.className = 'slider-row';
    const val = paramsObj[sl.key];

    const head = document.createElement('div');
    head.className = 'slider-head';
    const lbl = document.createElement('span');
    lbl.textContent = sl.label;
    lbl.style.color = sl.color;
    lbl.style.fontWeight = '700';

    const valSpan = document.createElement('span');
    valSpan.className = 'slider-val ltr-math';
    valSpan.textContent = NS.formatSignedLTR(val, 2);
    head.appendChild(lbl);
    head.appendChild(valSpan);

    const input = document.createElement('input');
    input.type = 'range';
    input.setAttribute('aria-label', sl.label);
    input.min = sl.min;
    input.max = sl.max;
    input.step = sl.step;
    input.value = val;
    input.style.accentColor = sl.color;
    input.style.setProperty('--slider-ink', sl.color);
    const fillSlider=()=>input.style.setProperty('--amount',100*(Number(input.value)-sl.min)/(sl.max-sl.min)+'%');
    fillSlider();
    input.addEventListener('input', function () {
      fillSlider();
      const num = parseFloat(input.value);
      paramsObj[sl.key] = num;
      valSpan.textContent = NS.formatSignedLTR(num, 2);
      onUpdate(num);
    });

    row.appendChild(head);
    row.appendChild(input);
    return row;
  }

  function buildMiniTable(fn, xs, onRowClick, optsOrBool) {
    const opts = (optsOrBool && typeof optsOrBool === 'object')
      ? optsOrBool
      : { showMagnitude: !!optsOrBool };
    const showMagnitude = !!opts.showMagnitude;
    const showSymmetryPairs = !!opts.showSymmetryPairs;
    const rawCenter = Number.isFinite(opts.vertexX) ? opts.vertexX : 0;
    const center = Math.abs(rawCenter) < 1e-12 ? 0 : rawCenter;
    const normZero = function (v) { return Math.abs(v) < 1e-12 ? 0 : v; };
    const fmtX = function (v) { return NS.formatSignedLTR(normZero(v), Math.abs(v - Math.round(v)) < 1e-9 ? 0 : 1); };

    const box = document.createElement('div');
    box.className = 'sub-card';
    box.innerHTML = '<div style="font-size:0.8rem;font-weight:800;margin-bottom:6px;color:var(--text-muted)">טבלת ערכים והפרשים <bdi dir="ltr">Δy</bdi></div>';

    const tbl = document.createElement('table');
    tbl.className = 'val-table' + (showSymmetryPairs ? ' val-table-sym' : '');
    tbl.innerHTML = '<thead><tr><th><bdi dir="ltr">x</bdi></th><th><bdi dir="ltr">f(x)</bdi></th><th><bdi dir="ltr">Δy</bdi></th></tr></thead>';

    if (showMagnitude) {
      const th = document.createElement('th');
      th.innerHTML = '<bdi dir="ltr">|Δy|</bdi>';
      tbl.tHead.rows[0].appendChild(th);
    }
    if (showSymmetryPairs) {
      const thSym = document.createElement('th');
      thSym.textContent = 'זוג סימטרי';
      tbl.tHead.rows[0].appendChild(thSym);
    }
    const tbody = document.createElement('tbody');
    const values = Array.isArray(xs) && xs.length
      ? xs
      : (showSymmetryPairs
          ? [center - 3, center - 2, center - 1, center, center + 1, center + 2, center + 3].map(normZero)
          : [-2, -1, 0, 1, 2, 3]);

    for (let i = 0; i < values.length; i++) {
      const x = values[i];
      const y = fn(x);
      const prevY = i > 0 ? fn(values[i - 1]) : NaN;
      const dy = NS.isFiniteReal(y) && NS.isFiniteReal(prevY) ? y - prevY : NaN;
      const tr = document.createElement('tr');
      const dyCls = !NS.isFiniteReal(dy) ? '' : dy > 0.01 ? 'dy-pos' : dy < -0.01 ? 'dy-neg' : '';
      const dyTxt = i === 0 || !NS.isFiniteReal(dy) ? '—' : (dy > 0.005 ? '+' : '') + NS.formatSignedLTR(dy, 2);

      tr.innerHTML =
        '<td><bdi dir="ltr">' + fmtX(x) + '</bdi></td>' +
        '<td><bdi dir="ltr">' + (NS.isFiniteReal(y) ? NS.formatSignedLTR(y, 2) : '—') + '</bdi></td>' +
        '<td class="' + dyCls + '"><bdi dir="ltr">' + dyTxt + '</bdi></td>';

      if (showMagnitude) {
        const mag = tr.insertCell();
        mag.dir = 'ltr';
        mag.textContent = NS.isFiniteReal(dy) ? NS.formatSignedLTR(Math.abs(dy), 2) : '—';
      }
      if (showSymmetryPairs) {
        const d = Math.abs(x - center);
        const symCell = tr.insertCell();
        if (Math.abs(d) < 1e-9) {
          tr.classList.add('sym-vertex');
          symCell.innerHTML = '<span class="sym-badge sym-badge-vertex">קודקוד · <bdi dir="ltr">x</bdi> יחיד</span>';
        } else if (Math.abs(d - 1) < 1e-9) {
          tr.classList.add('sym-pair-1');
          symCell.innerHTML = '<span class="sym-badge sym-badge-1"><bdi dir="ltr">±1</bdi></span>';
        } else if (Math.abs(d - 2) < 1e-9) {
          tr.classList.add('sym-pair-2');
          symCell.innerHTML = '<span class="sym-badge sym-badge-2"><bdi dir="ltr">±2</bdi></span>';
        } else if (Math.abs(d - 3) < 1e-9) {
          tr.classList.add('sym-pair-3');
          symCell.innerHTML = '<span class="sym-badge sym-badge-3"><bdi dir="ltr">±3</bdi></span>';
        } else {
          symCell.textContent = '—';
        }
      }
      tr.tabIndex = 0;
      tr.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          e.stopPropagation();
          tr.click();
        }
      });
      tr.addEventListener('click', function () {
        if (onRowClick) onRowClick(x, y);
      });
      tbody.appendChild(tr);
    }

    tbl.appendChild(tbody);
    box.appendChild(tbl);

    if (showSymmetryPairs) {
      const bar = document.createElement('div');
      bar.className = 'sym-pair-bar';
      const lbl = document.createElement('span');
      lbl.className = 'sym-pair-label';
      lbl.textContent = 'השמיעו זוג סימטרי:';
      bar.appendChild(lbl);

      [1, 2, 3].forEach(function (d) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sym-pair-btn sym-pair-' + d;
        btn.setAttribute('aria-label', 'השמיעו זוג סימטרי במרחק ' + d + ' מהקודקוד');
        btn.innerHTML = '<bdi dir="ltr">±' + d + '</bdi>';
        btn.addEventListener('click', function () {
          if (typeof opts.onPlaySymmetricPair === 'function') {
            opts.onPlaySymmetricPair(d, center - d, center + d);
          }
        });
        bar.appendChild(btn);
      });

      box.appendChild(bar);
    }
    return box;
  }

  const HEBREW_LETTERS = ['א', 'ב', 'ג', 'ד', 'ה'];

  function createChoiceList(options, correctIndex, onSelect) {
    const fragment = document.createDocumentFragment();
    const buttons = [];

    options.forEach(function (text, idx) {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';

      const key = document.createElement('span');
      key.className = 'choice-key';
      key.setAttribute('aria-hidden', 'true');
      key.textContent = HEBREW_LETTERS[idx] || String(idx + 1);

      const label = document.createElement('span');
      label.textContent = text;

      btn.appendChild(key);
      btn.appendChild(label);

      btn.addEventListener('click', function () {
        const isCorrect = idx === correctIndex;
        buttons.forEach(function (el, i) {
          el.disabled = true;
          const badge = el.querySelector('.choice-key');
          if (i === correctIndex) {
            el.classList.add('correct');
            if (badge) badge.textContent = '✓';
          } else if (i === idx) {
            el.classList.add('wrong');
            if (badge) badge.textContent = '✕';
          }
        });
        onSelect(isCorrect, idx);
      });
      buttons.push(btn);
      fragment.appendChild(btn);
    });

    return fragment;
  }

  /**
   * Predict → Observe → Explain (POE) card.
   * Locks listening until the student commits to a hypothesis, then compares prediction vs outcome.
   */
  function createPredictionCard(predictCfg, callbacks) {
    const wrap = document.createElement('div');
    wrap.className = 'sub-card poe-card';
    const icon = NS.Studio.icon;
    const special = predictCfg.options[0] === 'צליל קבוע ויציב';
    wrap.innerHTML = '<div class="poe-head"><span class="idea-icon">'+icon('idea')+'</span>לפני ההאזנה</div>' +
      '<h3 class="question"></h3><div class="predictions"></div>' +
      '<div class="poe-status" role="status" hidden></div>'+
      '<button class="listen-check btn-primary" type="button">'+icon('headset')+'האזינו ובדקו</button>'+
      '<div class="insight-box" role="status" hidden></div>';
    wrap.querySelector('.question').textContent=predictCfg.question;
    const fb=wrap.querySelector('.insight-box');
    const status=wrap.querySelector('.poe-status');
    const check=wrap.querySelector('.listen-check');
    let chosen=-1, frozen=false, revealed=false;
    const buttons=predictCfg.options.map(function(text,idx) {
      const b=document.createElement('button');
      b.type='button';
      b.className='choice-btn';
      b.setAttribute('aria-pressed','false');
      b.innerHTML='<span class="choice-key" aria-hidden="true"></span><span class="choice-text"></span>';
      b.querySelector('.choice-text').textContent=text;
      if (special) {
        const line=['M3 14H50','M3 23 50 5','M3 5 50 23'][idx];
        b.insertAdjacentHTML('beforeend','<svg aria-hidden="true" class="tiny-plot" width="54" height="28" viewBox="0 0 54 28"><path d="'+line+'" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>');
      }
      b.onclick=function(){
        if(frozen||revealed)return;
        chosen=idx;
        status.hidden=true;
        buttons.forEach((other,j)=>{
          other.classList.toggle('poe-selected',idx===j);
          other.setAttribute('aria-pressed',String(idx===j));
        });
        callbacks.onPredict(idx);
        if (matchMedia('(max-width:900px)').matches && check.getBoundingClientRect().bottom > innerHeight) {
          check.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
        }
        announce('התחזית נבחרה. אפשר להאזין.');
      };
      wrap.querySelector('.predictions').append(b);
      return b;
    });
    check.onclick=function(){
      if(chosen<0){
        status.textContent='בחרו תחילה תשובה אחת כדי לבדוק את התחזית.';
        status.hidden=false;
        buttons[0].focus();
        return;
      }
      $('btnCoursePlay').click();
    };
    function markListened() {
      if (frozen || chosen<0) return;
      frozen=true;
      buttons.forEach(b=>b.disabled=true);
    }
    function reveal(){
      if (revealed || chosen<0)return;
      markListened();
      revealed=true;
      const ok=chosen===predictCfg.correctIndex;
      buttons.forEach((b,i)=>{
        b.classList.remove('poe-selected');
        if(i===predictCfg.correctIndex||i===chosen) {
          const right=i===predictCfg.correctIndex;
          b.classList.add(right?'correct':'wrong');
          b.firstElementChild.innerHTML=icon(right?'check':'close');
        }
      });
      wrap.querySelector('.poe-head').innerHTML='<span class="idea-icon">'+icon('sound')+'</span>אחרי ההאזנה';
      const actionBox=check.getBoundingClientRect();
      const actionVisible=actionBox.top>=0 && actionBox.bottom<=innerHeight;
      check.hidden=true;
      status.hidden=true;
      fb.innerHTML='<div class="insight-heading">'+(ok?'התחזית שלכם התאימה':'מה היה שונה מהתחזית?')+'</div>'+predictCfg.reveal;
      fb.hidden=false;
      callbacks.onReveal(ok);
      if(actionVisible && !document.body.classList.contains('graph-only') && matchMedia('(max-width:900px)').matches){
        fb.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
      }
    }
    return {el:wrap,markListened:markListened,reveal:reveal};
  }

  /**
   * Unified assessed question component:
   * supports optional confidence calibration (dual-order commit), option-specific distractor feedback,
   * and optional menu-based self-explanation.
   */
  function createAssessedQuestion(cfg) {
    const wrap = document.createElement('div');
    const keys = Array.isArray(cfg.optionKeys) ? cfg.optionKeys : HEBREW_LETTERS;
    const requireConf = !!cfg.requireConfidence;

    let confidenceLevel = null;
    let pendingChoice = null;
    let revealed = false;

    if (cfg.prompt) {
      const p = document.createElement('p');
      p.style.cssText = 'margin:0 0 12px;font-weight:700';
      p.textContent = cfg.prompt;
      wrap.appendChild(p);
    }

    let confBar = null;
    let confLabel = null;
    const confButtons = [];

    if (requireConf) {
      confBar = document.createElement('div');
      confBar.className = 'confidence-bar';

      confLabel = document.createElement('span');
      confLabel.className = 'conf-label';
      confLabel.textContent = 'כמה אתם בטוחים?';
      confBar.appendChild(confLabel);

      const confBtnsWrap = document.createElement('div');
      confBtnsWrap.className = 'conf-btns';

      const levels = [
        { level: 1, text: 'ניחוש' },
        { level: 2, text: 'די בטוח' },
        { level: 3, text: 'בטוח מאוד' }
      ];

      levels.forEach(function (lv) {
        const cb = document.createElement('button');
        cb.type = 'button';
        cb.className = 'conf-btn';
        cb.setAttribute('aria-pressed','false');
        cb.textContent = lv.text;
        cb.addEventListener('click', function () {
          if (revealed) return;
          confidenceLevel = lv.level;
          confButtons.forEach(function (el, i) {
            el.classList.toggle('active', levels[i].level === lv.level);
            el.setAttribute('aria-pressed', String(levels[i].level === lv.level));
          });
          confBar.classList.remove('needs-pick');
          if (pendingChoice !== null) {
            commitReveal(pendingChoice);
          } else {
            confLabel.textContent = 'ביטחון נבחר — עכשיו בחרו תשובה:';
          }
        });
        confButtons.push(cb);
        confBtnsWrap.appendChild(cb);
      });

      confBar.appendChild(confBtnsWrap);
      wrap.appendChild(confBar);
    }

    const choicesHost = document.createElement('div');
    if (cfg.isPairGrid) choicesHost.className = 'pair-btns';

    const choiceButtons = [];
    const fb = document.createElement('div');
    fb.className = 'insight-box insight-math';
    fb.style.display = 'none';

    const seHost = document.createElement('div');
    seHost.style.display = 'none';

    function renderSelfExplain() {
      if (!cfg.selfExplain || !Array.isArray(cfg.selfExplain.options) || !cfg.selfExplain.options.length) {
        if (cfg.onComplete) cfg.onComplete();
        return;
      }
      const se = NS.shuffleQuestion(cfg.selfExplain);
      seHost.innerHTML = '';
      seHost.className = 'self-explain-box';
      seHost.style.display = 'block';

      const heading = document.createElement('div');
      heading.className = 'self-explain-heading';
      heading.textContent = 'איזה נימוק מתמטי מתאים לתוצאה?';
      seHost.appendChild(heading);

      const seBtns = [];
      const seConfirm = document.createElement('div');
      seConfirm.style.cssText = 'display:none;margin-top:6px;font-size:0.83rem;font-weight:700';

      se.options.forEach(function (text, idx) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-btn choice-btn-compact';

        const key = document.createElement('span');
        key.className = 'choice-key';
        key.setAttribute('aria-hidden', 'true');
        key.textContent = String(idx + 1);

        const label = document.createElement('span');
        label.textContent = text;

        btn.appendChild(key);
        btn.appendChild(label);

        btn.addEventListener('click', function () {
          const seOk = idx === se.correctIndex;
          seBtns.forEach(function (el, i) {
            el.disabled = true;
            const badge = el.querySelector('.choice-key');
            if (i === se.correctIndex) {
              el.classList.add('correct');
              if (badge) badge.textContent = '✓';
            } else if (i === idx) {
              el.classList.add('wrong');
              if (badge) badge.textContent = '✕';
            }
          });
          fb.style.display = 'block';
          seConfirm.style.display = 'block';
          seConfirm.style.color = seOk ? 'var(--success)' : 'var(--text-secondary)';
          seConfirm.textContent = seOk
            ? 'הנימוק מתאים לתשובה.'
            : 'השוו את הנימוק שבחרתם לנימוק המסומן ב־✓.';
          if (cfg.onSelfExplain) cfg.onSelfExplain(seOk);
          if (cfg.onComplete) cfg.onComplete();
        });

        seBtns.push(btn);
        seHost.appendChild(btn);
      });

      seHost.appendChild(seConfirm);
    }

    function commitReveal(chosenIdx) {
      if (revealed) return;
      revealed = true;
      const ok = chosenIdx === cfg.correctIndex;

      confButtons.forEach(function (el) { el.disabled = true; });
      if (confBar) confBar.classList.remove('needs-pick');
      if (confLabel && requireConf) confLabel.textContent = 'רמת ביטחון שנרשמה:';

      choiceButtons.forEach(function (el, i) {
        el.disabled = true;
        el.classList.remove('selected-pending');
        const badge = el.querySelector('.choice-key');
        if (i === cfg.correctIndex) {
          el.classList.add('correct');
          if (badge) badge.textContent = '✓';
        } else if (i === chosenIdx) {
          el.classList.add('wrong');
          if (badge) badge.textContent = '✕';
        }
      });

      fb.style.display = cfg.selfExplain ? 'none' : 'block';
      const specificWrong = (!ok && Array.isArray(cfg.optionFeedback) && cfg.optionFeedback[chosenIdx])
        ? cfg.optionFeedback[chosenIdx]
        : null;

      if (ok) {
        fb.innerHTML =
          '<div class="insight-heading">מדויק!</div>' +
          '<div>' + cfg.explanation + '</div>';
      } else if (specificWrong) {
        fb.innerHTML =
          '<div class="insight-heading">למה התשובה שבחרת אינה מתאימה:</div>' +
          '<div>' + specificWrong + '</div>' +
          '<div class="feedback-part"><strong>העיקרון המדויק:</strong> ' + cfg.explanation + '</div>';
      } else {
        fb.innerHTML =
          '<div class="insight-heading">ההסבר:</div>' +
          '<div>' + cfg.explanation + '</div>';
      }

      announce(cfg.selfExplain ? 'בחרו כעת נימוק לתשובה הנכונה' : ok ? 'תשובה נכונה' : 'לא מדויק, ראו הסבר');
      if (cfg.onReveal) {
        cfg.onReveal({ ok: ok, chosenIndex: chosenIdx, confidenceLevel: confidenceLevel });
      }
      renderSelfExplain();
    }

    cfg.options.forEach(function (text, idx) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      if (cfg.isPairGrid) btn.style.marginBottom = '0';

      const key = document.createElement('span');
      key.className = 'choice-key';
      key.setAttribute('aria-hidden', 'true');
      key.textContent = keys[idx] || String(idx + 1);

      const label = document.createElement('span');
      label.textContent = text;

      btn.appendChild(key);
      btn.appendChild(label);

      btn.addEventListener('click', function () {
        if (revealed) return;
        if (!requireConf || confidenceLevel !== null) {
          commitReveal(idx);
        } else {
          pendingChoice = idx;
          choiceButtons.forEach(function (el, i) {
            el.classList.toggle('selected-pending', i === idx);
          });
          confBar.classList.add('needs-pick');
          confLabel.textContent = 'כמה אתם בטוחים בבחירה? לחצו לחשיפת התשובה:';
          announce('בחרו רמת ביטחון לחשיפת התשובה');
        }
      });

      choiceButtons.push(btn);
      choicesHost.appendChild(btn);
    });

    wrap.appendChild(choicesHost);
    wrap.appendChild(fb);
    wrap.appendChild(seHost);
    return wrap;
  }

  /**
   * Lesson summary (3 key points) + Exit Ticket takeaway saver.
   */
  function createExitTicket(lesson, savedTicket, onSave) {
    const card = document.createElement('div');
    card.className = 'sub-card exit-ticket-card';

    const kpTitle = document.createElement('div');
    kpTitle.style.cssText = 'font-size:0.88rem;font-weight:800;color:var(--text-primary)';
    kpTitle.textContent = 'מה למדנו בשיעור?';
    card.appendChild(kpTitle);

    const ul = document.createElement('ul');
    ul.className = 'exit-keypoints';
    (lesson.keyPoints || []).forEach(function (pt) {
      const li = document.createElement('li');
      li.innerHTML = pt;
      ul.appendChild(li);
    });
    card.appendChild(ul);

    const prompt = document.createElement('div');
    prompt.style.cssText = 'font-size:0.86rem;font-weight:800;color:var(--text-primary);margin-top:4px';
    prompt.textContent = 'כרטיס יציאה · ' + lesson.exit + ' כתבו תשובה קצרה ללא פרטים אישיים. התשובה נשמרת בדפדפן בלבד ואינה נבדקת אוטומטית.';
    card.appendChild(prompt);

    const inputRow = document.createElement('div');
    inputRow.className = 'exit-input-row';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'expr-input';
    input.maxLength = 280;
    input.dir = 'auto';
    input.placeholder = 'התשובה והדרך שלי…';
    input.setAttribute('aria-label', 'הסבר במילים שלכם, ללא פרטים אישיים');
    input.value = (savedTicket && savedTicket.note) ? savedTicket.note : '';

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'btn-secondary';
    saveBtn.textContent = 'שמירת כרטיס היציאה';

    const statusBadge = document.createElement('span');
    statusBadge.className = 'badge badge-success';
    statusBadge.textContent = '✓ נשמר';
    statusBadge.style.display = savedTicket ? 'inline-flex' : 'none';

    input.addEventListener('input', function () { statusBadge.style.display = 'none'; });

    saveBtn.addEventListener('click', function () {
      const note = input.value.trim();
      if (!note) {
        input.focus();
        input.placeholder = 'כתבו תשובה לפני השמירה';
        announce(input.placeholder);
        return;
      }
      if (onSave && !onSave({ note: note, savedAt: Date.now() })) {
        statusBadge.textContent = 'לא ניתן לשמור בדפדפן הזה';
        statusBadge.style.display = 'inline-flex';
        return;
      }
      statusBadge.textContent = '✓ נשמר';
      statusBadge.style.display = 'inline-flex';
      announce('כרטיס היציאה נשמר');
    });

    inputRow.appendChild(input);
    inputRow.appendChild(saveBtn);
    inputRow.appendChild(statusBadge);
    card.appendChild(inputRow);

    return card;
  }

  // A separate, optional path. Neither opening help nor solving the checkpoint
  // calls the activity's scoring, prediction or completion callbacks.
  function createLearningAid(guide, onOpen) {
    const make = (tag, text, cls) => {
      const el = document.createElement(tag);
      if (text) el.textContent = text;
      if (cls) el.className = cls;
      return el;
    };
    const panel = make('details', '', 'learning-aid');
    const summary = make('summary', 'איך מתחילים?');
    const meter = make('span','עזרה בשלבים','aid-meter');
    summary.append(meter);
    const body = make('div','','aid-body');
    const list = make('ol');
    const stages = [['שאלה מכוונת',guide.cue], ['צעד ראשון',guide.method], ['דוגמה עם מספרים אחרים',guide.example]];
    const next = make('button','','aid-next');
    next.type = 'button';
    function addCheckpoint(container, item) {
      const block = make('div','','aid-check');
      const label = make('label',item.prompt);
      const input = make('input','','build-num-input');
      input.type = 'text';
      input.maxLength = 14;
      input.inputMode = 'numeric';
      input.dir = 'ltr';
      input.autocomplete = 'off';
      input.placeholder = '?';
      label.append(input);
      const check = make('button','בדיקה','btn-secondary');
      check.type = 'button';
      const feedback = make('p','','aid-result');
      feedback.setAttribute('role','status');
      check.onclick = () => {
        const value = NS.parseCourseNumber(input.value);
        const correct = value === item.answer;
        input.setAttribute('aria-invalid',String(!correct));
        feedback.textContent = correct ? '✓ נכון. חזרו למשימה ונסו את הצעד הבא.' :
          Number.isFinite(value) ? item.retry : 'הזינו מספר כדי לבדוק את צעד הביניים.';
      };
      input.oninput = () => {
        input.removeAttribute('aria-invalid');
        feedback.textContent = '';
      };
      input.onkeydown = e => {
        if (e.key === 'Enter') { e.preventDefault(); check.click(); }
      };
      block.append(make('strong','נסו צעד קטן · ללא ציון'),label,check,feedback);
      container.append(block);
    }
    function advance() {
      const i = list.children.length;
      const [title, text] = stages[i];
      const item = make('li');
      item.append(make('strong',title),make('p',text));
      if (i === 1 && guide.checkpoint) addCheckpoint(item, guide.checkpoint);
      list.append(item);
      next.textContent = ['הראו לי צעד ראשון','לצפייה בדוגמה פתורה','חזרה למשימה'][i];
      if (i) {
        item.tabIndex = -1;
        item.focus({preventScroll:true});
        item.scrollIntoView({block:'nearest'});
      }
    }
    advance();
    next.onclick = () => {
      if (list.children.length < stages.length) advance();
      else {
        panel.open = false;
        summary.focus();
      }
    };
    panel.ontoggle = () => {
      if (panel.open && onOpen) {
        onOpen();
        onOpen = null;
      }
      meter.textContent = panel.open ? 'הסתרת העזרה' : 'עזרה בשלבים';
    };
    body.append(list,next);
    panel.append(summary,body);
    return panel;
  }

  NS.UI = {
    pitchLabel,
    createLearningAid,
    $: $,
    announce: announce,
    createSliderRow: createSliderRow,
    buildMiniTable: buildMiniTable,
    createChoiceList: createChoiceList,
    createPredictionCard: createPredictionCard,
    createAssessedQuestion: createAssessedQuestion,
    createExitTicket: createExitTicket
  };
})(typeof window !== 'undefined' ? window : globalThis);
