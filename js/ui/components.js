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
    input.min = sl.min;
    input.max = sl.max;
    input.step = sl.step;
    input.value = val;
    input.style.accentColor = sl.color;
    input.setAttribute('aria-label', sl.label);
    input.addEventListener('input', function () {
      const num = parseFloat(input.value);
      paramsObj[sl.key] = num;
      valSpan.textContent = NS.formatSignedLTR(num, 2);
      onUpdate(num);
    });

    row.appendChild(head);
    row.appendChild(input);
    return row;
  }

  function buildMiniTable(fn, xs, onRowClick) {
    const box = document.createElement('div');
    box.className = 'sub-card';
    box.innerHTML = '<div style="font-size:0.8rem;font-weight:800;margin-bottom:6px;color:var(--text-muted)">טבלת ערכים והפרשים <bdi dir="ltr">Δy</bdi></div>';

    const tbl = document.createElement('table');
    tbl.className = 'val-table';
    tbl.innerHTML = '<thead><tr><th><bdi dir="ltr">x</bdi></th><th><bdi dir="ltr">f(x)</bdi></th><th><bdi dir="ltr">Δy</bdi></th></tr></thead>';

    const tbody = document.createElement('tbody');
    const values = xs || [-2, -1, 0, 1, 2, 3];

    for (let i = 0; i < values.length; i++) {
      const x = values[i];
      const y = fn(x);
      const prevY = i > 0 ? fn(values[i - 1]) : NaN;
      const dy = NS.isFiniteReal(y) && NS.isFiniteReal(prevY) ? y - prevY : NaN;
      const tr = document.createElement('tr');
      const dyCls = !NS.isFiniteReal(dy) ? '' : dy > 0.01 ? 'dy-pos' : dy < -0.01 ? 'dy-neg' : '';
      const dyTxt = i === 0 || !NS.isFiniteReal(dy) ? '—' : (dy > 0.005 ? '+' : '') + NS.formatSignedLTR(dy, 2);

      tr.innerHTML =
        '<td><bdi dir="ltr">' + NS.formatSignedLTR(x, 0) + '</bdi></td>' +
        '<td><bdi dir="ltr">' + (NS.isFiniteReal(y) ? NS.formatSignedLTR(y, 2) : '—') + '</bdi></td>' +
        '<td class="' + dyCls + '"><bdi dir="ltr">' + dyTxt + '</bdi></td>';

      tr.addEventListener('click', function () {
        if (onRowClick) onRowClick(x, y);
      });
      tbody.appendChild(tr);
    }

    tbl.appendChild(tbody);
    box.appendChild(tbl);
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
    const cb = callbacks || {};
    const wrap = document.createElement('div');
    wrap.className = 'sub-card poe-card';

    const head = document.createElement('div');
    head.className = 'poe-head';
    const badge = document.createElement('span');
    badge.className = 'poe-step-badge';
    badge.textContent = '🔮 חיזוי לפני האזנה (שלב 1 מתוך 3)';
    head.appendChild(badge);
    wrap.appendChild(head);

    const qText = document.createElement('p');
    qText.style.cssText = 'margin:0 0 10px;font-weight:800;font-size:0.92rem';
    qText.textContent = predictCfg.question;
    wrap.appendChild(qText);

    const buttons = [];
    let chosenIdx = null;
    let listened = false;
    let revealed = false;

    const status = document.createElement('div');
    status.className = 'poe-status';
    status.style.display = 'none';

    const compareBtn = document.createElement('button');
    compareBtn.type = 'button';
    compareBtn.className = 'btn-secondary';
    compareBtn.style.cssText = 'display:none;margin-top:8px';
    compareBtn.textContent = 'האזנתי — השוו מול החיזוי שלי';

    const fb = document.createElement('div');
    fb.className = 'insight-box insight-math';
    fb.style.cssText = 'display:none;margin-top:10px';

    function reveal() {
      if (revealed || chosenIdx === null) return;
      revealed = true;
      const isCorrect = chosenIdx === predictCfg.correctIndex;
      badge.textContent = isCorrect ? '✅ שלב 3 מתוך 3 · החיזוי התממש!' : '⚡ שלב 3 מתוך 3 · הפתעה מלמדת!';
      buttons.forEach(function (el, i) {
        const keyBadge = el.querySelector('.choice-key');
        el.classList.remove('poe-selected');
        if (i === predictCfg.correctIndex) {
          el.classList.add('correct');
          if (keyBadge) keyBadge.textContent = '✓';
        } else if (i === chosenIdx) {
          el.classList.add('wrong');
          if (keyBadge) keyBadge.textContent = '✕';
        }
      });
      status.style.display = 'none';
      compareBtn.style.display = 'none';
      fb.style.display = 'block';
      if (isCorrect) {
        fb.innerHTML =
          '<div class="insight-heading">✅ שלב 3 · החיזוי התממש!</div>' +
          '<div>' + predictCfg.reveal + '</div>';
      } else {
        fb.innerHTML =
          '<div class="insight-heading">⚡ שלב 3 · הפתעה מלמדת!</div>' +
          '<div>שיערתם: ״' + predictCfg.options[chosenIdx] + '״ — ובפועל: ' + predictCfg.reveal + '</div>';
      }
      announce(isCorrect ? 'החיזוי שלך התממש' : 'התוצאה שונה מהחיזוי — ראו הסבר');
      if (cb.onReveal) cb.onReveal(isCorrect);
    }

    function markListened() {
      listened = true;
      if (chosenIdx !== null && !revealed) {
        compareBtn.disabled = false;
        compareBtn.classList.add('active');
        status.textContent = '🎧 שלב 2 מתוך 3: האזנתם! בסיום הנגינה (או בלחיצה למטה) נשווה מול החיזוי.';
      }
    }

    compareBtn.addEventListener('click', function () {
      if (chosenIdx === null || revealed) return;
      reveal();
    });

    predictCfg.options.forEach(function (text, idx) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn choice-btn-compact';

      const key = document.createElement('span');
      key.className = 'choice-key';
      key.setAttribute('aria-hidden', 'true');
      key.textContent = HEBREW_LETTERS[idx] || String(idx + 1);

      const label = document.createElement('span');
      label.textContent = text;

      btn.appendChild(key);
      btn.appendChild(label);

      btn.addEventListener('click', function () {
        if (chosenIdx !== null) return;
        chosenIdx = idx;
        buttons.forEach(function (el, i) {
          el.disabled = true;
          if (i === idx) el.classList.add('poe-selected');
        });
        badge.textContent = '🎧 שלב 2 מתוך 3 · עכשיו האזינו!';
        status.style.display = 'block';
        status.textContent = '🎧 שלב 2 מתוך 3: לחצו על ״האזן״ למעלה והקשיבו!';
        compareBtn.style.display = 'inline-flex';
        compareBtn.disabled = !listened;
        announce('החיזוי נשמר. לחצו על כפתור ההאזנה כדי לבדוק');
        if (cb.onPredict) cb.onPredict(idx);
      });

      buttons.push(btn);
      wrap.appendChild(btn);
    });

    wrap.appendChild(status);
    wrap.appendChild(compareBtn);
    wrap.appendChild(fb);

    return {
      el: wrap,
      markListened: markListened,
      reveal: reveal
    };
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
      confLabel.textContent = '🧭 כמה אתם בטוחים?';
      confBar.appendChild(confLabel);

      const confBtnsWrap = document.createElement('div');
      confBtnsWrap.className = 'conf-btns';

      const levels = [
        { level: 1, text: '🎲 ניחוש' },
        { level: 2, text: '🙂 די בטוח' },
        { level: 3, text: '🎯 בטוח מאוד' }
      ];

      levels.forEach(function (lv) {
        const cb = document.createElement('button');
        cb.type = 'button';
        cb.className = 'conf-btn';
        cb.textContent = lv.text;
        cb.addEventListener('click', function () {
          if (revealed) return;
          confidenceLevel = lv.level;
          confButtons.forEach(function (el, i) {
            el.classList.toggle('active', levels[i].level === lv.level);
          });
          confBar.classList.remove('needs-pick');
          if (pendingChoice !== null) {
            commitReveal(pendingChoice);
          } else {
            confLabel.textContent = '🧭 ביטחון נבחר — עכשיו בחרו תשובה:';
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
      heading.textContent = '🧠 הסבר-עצמי: איזה עיקרון מתמטי מסביר את זה?';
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
          seConfirm.style.display = 'block';
          seConfirm.style.color = seOk ? 'var(--success)' : 'var(--text-secondary)';
          seConfirm.textContent = seOk
            ? '✅ נימוק מדויק! קשרתם את השמיעה לעיקרון המתמטי.'
            : '💡 העיקרון המדויק מסומן בירוק — כדאי לזכור אותו לשאלה הבאה.';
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
      if (confLabel && requireConf) confLabel.textContent = '🧭 רמת ביטחון שנרשמה:';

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

      fb.style.display = 'block';
      const specificWrong = (!ok && Array.isArray(cfg.optionFeedback) && cfg.optionFeedback[chosenIdx])
        ? cfg.optionFeedback[chosenIdx]
        : null;

      if (ok) {
        fb.innerHTML =
          '<div class="insight-heading">✅ מדויק!</div>' +
          '<div>' + cfg.explanation + '</div>';
      } else if (specificWrong) {
        fb.innerHTML =
          '<div class="insight-heading">🔍 למה התשובה שבחרת אינה מתאימה:</div>' +
          '<div>' + specificWrong + '</div>' +
          '<div class="feedback-part"><strong>💡 העיקרון המדויק:</strong> ' + cfg.explanation + '</div>';
      } else {
        fb.innerHTML =
          '<div class="insight-heading">💡 ההסבר:</div>' +
          '<div>' + cfg.explanation + '</div>';
      }

      announce(ok ? 'תשובה נכונה' : 'לא מדויק, ראו הסבר');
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
    kpTitle.textContent = '📌 סיכום השיעור ב-3 נקודות מפתח:';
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
    prompt.textContent = '🎟️ כרטיס יציאה: מה התובנה המרכזית שאתם לוקחים מהשיעור?';
    card.appendChild(prompt);

    const presets = [
      'הקשר שבין הצליל באוזן לצורה בגרף',
      'ההבדל המדויק מהתפיסה השגויה הנפוצה',
      'הקשר בין המשוואה, הטבלה והצליל'
    ];

    let selectedChip = (savedTicket && savedTicket.chip) ? savedTicket.chip : '';

    const chipsRow = document.createElement('div');
    chipsRow.className = 'exit-chips';
    const chipBtns = [];
    presets.forEach(function (text) {
      const cb = document.createElement('button');
      cb.type = 'button';
      cb.className = 'exit-chip' + (selectedChip === text ? ' active' : '');
      cb.textContent = text;
      cb.addEventListener('click', function () {
        selectedChip = selectedChip === text ? '' : text;
        chipBtns.forEach(function (el, i) {
          el.classList.toggle('active', presets[i] === selectedChip);
        });
      });
      chipBtns.push(cb);
      chipsRow.appendChild(cb);
    });
    card.appendChild(chipsRow);

    const inputRow = document.createElement('div');
    inputRow.className = 'exit-input-row';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'expr-input';
    input.maxLength = 140;
    input.placeholder = 'או כתבו במילים שלכם (אופציונלי)...';
    input.value = (savedTicket && savedTicket.note) ? savedTicket.note : '';

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'btn-secondary';
    saveBtn.textContent = '✓ שמור כרטיס יציאה';

    const statusBadge = document.createElement('span');
    statusBadge.className = 'badge badge-success';
    statusBadge.textContent = '✓ נשמר';
    statusBadge.style.display = savedTicket ? 'inline-flex' : 'none';

    saveBtn.addEventListener('click', function () {
      const note = input.value.trim();
      if (!selectedChip && !note) {
        selectedChip = presets[0];
        chipBtns[0].classList.add('active');
      }
      if (onSave) {
        onSave({ chip: selectedChip, note: note, savedAt: Date.now() });
      }
      statusBadge.style.display = 'inline-flex';
      announce('כרטיס היציאה נשמר');
    });

    inputRow.appendChild(input);
    inputRow.appendChild(saveBtn);
    inputRow.appendChild(statusBadge);
    card.appendChild(inputRow);

    return card;
  }

  NS.UI = {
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
