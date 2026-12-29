(function (root) {
  'use strict';

  const NS = (root.SoundMath = root.SoundMath || {});
  const UI = NS.UI;
  const $ = UI.$;
  const X_MIN = -6;
  const X_MAX = 6;

  function buildSliderPanel(presetId, keys, paramsObj, onParamChange) {
    const sCard = document.createElement('div');
    sCard.className = 'sub-card slider-list';
    keys.forEach(function (key) {
      const row = UI.createSliderRow(presetId, key, paramsObj, onParamChange);
      if (row) sCard.appendChild(row);
    });
    return sCard;
  }

  function handleTableRowClick(ctx, x, y) {
    NS.audio.ensureContext();
    ctx.step.currentX = x;
    ctx.step.displayX = x;
    ctx.step.traced = true;
    ctx.updateReadout(x);
    if (NS.isFiniteReal(y) && NS.viewportGainFactor(y) > 0) {
      NS.audio.playStepNote(y, x, { duration: 0.35 });
      ctx.renderer.addRipple(x, y, 'var(--curve-1)');
    }
  }

  function attachScaffoldFadeBar(st, ctrl, ctx, tableHost) {
    const hasFadeLayers = Array.isArray(st.fadeLayers) && st.fadeLayers.length > 0;
    const hasFadeTable = !!st.fadeTable && !!tableHost;
    if (!hasFadeLayers && !hasFadeTable) return;

    const cs = ctx.step;
    if (hasFadeTable && cs.scaffoldsFaded) {
      tableHost.style.display = 'none';
    }

    const bar = document.createElement('div');
    bar.className = 'scaffold-fade-bar';

    const txt = document.createElement('span');
    txt.textContent = 'נסו לזהות בעצמכם. אפשר לפתוח רמז בכל שלב.';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-secondary';
    btn.style.cssText = 'min-height:32px;padding:4px 12px;font-size:0.78rem';
    const syncBtn = function () {
      const faded = !!cs.scaffoldsFaded;
      btn.textContent = faded ? 'הצג רמז חזותי' : 'הסתר רמז חזותי';
      txt.textContent = faded
        ? 'נסו לזהות בעצמכם. אפשר לפתוח רמז בכל שלב.'
        : 'הרמז החזותי פעיל — נסו להסתיר אותו שוב לזיהוי עצמאי.';
      if (hasFadeTable) tableHost.style.display = faded ? 'none' : '';
    };
    syncBtn();

    btn.addEventListener('click', function () {
      ctx.toggleScaffolds();
      syncBtn();
    });

    bar.appendChild(txt);
    bar.appendChild(btn);
    ctrl.appendChild(bar);
  }

  function attachPredictionCard(st, ctrl, ctx) {
    if (!st.predict) return;
    const cs = ctx.step;
    cs.predictionLocked = true;
    cs.predictionRevealed = false;
    const card = UI.createPredictionCard(st.predict, {
      onPredict: function () {
        cs.predictionLocked = false;
        $('canvasDragHint').classList.remove('hidden');
        ctx.syncPlayLabels();
      },
      onReveal: function (isCorrect) {
        cs.predictionRevealed = true;
        $('lessonCard').classList.remove('predicting');
        $('canvasDragHint').classList.remove('hidden');
        if (ctx.recordPrediction) ctx.recordPrediction(isCorrect);
        ctx.markStepDone();
      }
    });
    cs.onAudioObserved = card.markListened;
    cs.onAudioCompleted = card.reveal;
    ctrl.appendChild(card.el);
    ctx.syncPlayLabels();
  }

  function renderListen(st, ctrl, ctx) {
    const cs = ctx.step;
    cs.presetId = st.presetId;
    cs.params = Object.assign({}, st.params);
    cs.fnA = NS.makePresetFn(cs.presetId, cs.params);
    cs.keyPoints = NS.findKeyPoints(cs.fnA, X_MIN, X_MAX);
    $('stageEqA').innerHTML = NS.formatPresetEquationHTML(cs.presetId, cs.params, 'f');
    $('btnCourseReset').style.display = 'inline-flex';
    ctx.updateReadout(X_MIN);

    attachPredictionCard(st, ctrl, ctx);

    const tableHost = st.showMiniTable ? document.createElement('div') : null;
    const clearSymTimer = function () {
      if (cs.symTimer) {
        clearTimeout(cs.symTimer);
        cs.symTimer = null;
      }
    };
    const renderMiniTable = function () {
      if (!tableHost) return;
      tableHost.innerHTML = '';
      const isQuad = st.presetId === 'quadratic';
      const aVal = typeof cs.params.a === 'number' ? cs.params.a : 0.5;
      const useSym = !!st.showSymmetryPairs && isQuad && Math.abs(aVal) >= 1e-12;
      const tableOpts = useSym
        ? {
            showMagnitude: true,
            showSymmetryPairs: true,
            vertexX: typeof cs.params.p === 'number' ? cs.params.p : 0,
            onPlaySymmetricPair: function (d, xL, xR) {
              clearSymTimer();
              NS.audio.ensureContext();
              const fnRef = cs.fnA;
              if (!fnRef) return;
              const yL = fnRef(xL);
              const yR = fnRef(xR);
              const color = d === 1 ? '#22c55e' : d === 2 ? '#f43f5e' : '#38bdf8';
              if (NS.isFiniteReal(yL) && NS.isFiniteReal(yR)) {
                cs.pinnedPoints = [
                  { x: xL, y: yL, label: '(' + NS.formatSignedLTR(xL, 2) + ', ' + NS.formatSignedLTR(yL, 2) + ')', color: color },
                  { x: xR, y: yR, label: '(' + NS.formatSignedLTR(xR, 2) + ', ' + NS.formatSignedLTR(yR, 2) + ')', color: color }
                ];
              }
              cs.currentX = xL;
              cs.displayX = xL;
              cs.traced = true;
              ctx.updateReadout(xL);
              if (NS.isFiniteReal(yL) && NS.viewportGainFactor(yL) > 0) {
                NS.audio.playStepNote(yL, xL, { duration: 0.42 });
                ctx.renderer.addRipple(xL, yL, color);
              }
              cs.symTimer = setTimeout(function () {
                cs.symTimer = null;
                if (ctx.step.fnA !== fnRef) return;
                cs.currentX = xR;
                cs.displayX = xR;
                cs.traced = true;
                ctx.updateReadout(xR);
                if (NS.isFiniteReal(yR) && NS.viewportGainFactor(yR) > 0) {
                  NS.audio.playStepNote(yR, xR, { duration: 0.42 });
                  ctx.renderer.addRipple(xR, yR, color);
                }
              }, 450);
            }
          }
        : isQuad;
      tableHost.appendChild(UI.buildMiniTable(cs.fnA, useSym ? null : [-2, -1, 0, 1, 2, 3], function (x, y) {
        handleTableRowClick(ctx, x, y);
      }, tableOpts));
    };

    attachScaffoldFadeBar(st, ctrl, ctx, tableHost);

    if(tableHost) {
      renderMiniTable();
      ctrl.appendChild(tableHost);
    }
  }

  function renderDuetListen(st, ctrl, ctx) {
    const cs = ctx.step;
    cs.fnA = NS.makePresetFn(st.fnA.presetId, st.fnA.params);
    cs.fnB = NS.makePresetFn(st.fnB.presetId, st.fnB.params);
    cs.intersections = NS.findIntersections(cs.fnA, cs.fnB, X_MIN, X_MAX);
    $('stageEqA').innerHTML = '<span style="color:var(--curve-1)">' + NS.formatPresetEquationHTML(st.fnA.presetId, st.fnA.params, 'f') + '</span>';
    $('stageEqB').style.display = 'block';
    $('stageEqB').innerHTML = '<span style="color:var(--curve-2)">' + NS.formatPresetEquationHTML(st.fnB.presetId, st.fnB.params, 'g') + '</span>';

    attachPredictionCard(st, ctrl, ctx);

    const box = document.createElement('div');
    box.className = 'insight-box insight-math';
    const hitsHtml = cs.intersections.length
      ? cs.intersections.map(function (pt) {
          return '<bdi dir="ltr">(' + NS.formatSignedLTR(pt.x, 2) + ', ' + NS.formatSignedLTR(pt.y, 2) + ')</bdi>';
        }).join(' , ')
      : 'לא נמצאה נקודת חיתוך בחלון הגרף';
    box.innerHTML = '<div class="insight-heading">נקודות חיתוך בחלון הגרף</div><div>' + hitsHtml + '</div>';
    ctrl.appendChild(box);
    ctx.updateReadout(X_MIN);
  }

  function renderExploreGallery(st, ctrl, ctx) {
    const cs = ctx.step;
    attachScaffoldFadeBar(st, ctrl, ctx, null);

    const solved=new Set();
    const task=document.createElement('section');
    task.className='sub-card gallery-check';
    function ask(idx) {
      task.replaceChildren();
      task.hidden=false;
      const question=document.createElement('h4');
      question.className='question';
      const options=document.createElement('div');
      const feedback=document.createElement('p');
      feedback.setAttribute('role','status');
      feedback.className='iq-feedback';
      task.append(question,options,feedback);
      const final=solved.size===st.items.length;
      if(solved.has(idx) && !final) {
        question.textContent='בדקתם '+solved.size+' מתוך ארבעה ישרים. בחרו ישר שעוד לא בדקתם.';
        feedback.textContent=typeof st.items[idx].verticalLineX==='number' ?
          'כל נקודה שהשיעור הראשון שלה הוא 5 שייכת לישר האנכי הזה.' :
          'בקלט 5 מתקבל פלט יחיד. הנקודה היא ⁦(5, '+NS.formatSignedLTR(cs.fnA(5),0)+')⁩.';
        return;
      }
      const vertical=typeof st.items[idx].verticalLineX==='number';
      question.textContent=final?'באיזה מקרה הגרף אינו מתאר פונקציה של הקלט?':
        'אילו ערכי פלט מתאימים לקלט 5 בישר שבחרתם?';
      const labels=final?['כשיותר מקלט אחד נותן אותו פלט','כשלאותו קלט יש כמה פלטים שונים','כשהשיפוע שלילי']:
        ['רק 4','כל מספר ממשי','רק 6','רק מינוס שלוש'];
      const correct=final?1:vertical?1:[4,null,6,-3].indexOf(cs.fnA(5));
      labels.forEach((text,i)=>{
        const b=document.createElement('button');
        b.type='button';
        b.className='choice-btn choice-btn-compact';
        b.textContent=text;
        b.onclick=()=>{
          if(i!==correct) {
            feedback.textContent=final?'בדקו את הישר האופקי ואת הישר היורד. כמה פלטים יש בהם לכל קלט בנפרד?':
              vertical?'האם גם הנקודה ⁦(5, 0)⁩ וגם הנקודה ⁦(5, 1)⁩ שייכות לישר הזה?':
              'הציבו 5 במקום המשתנה ובדקו את הגובה שבו הקו עובר.';
            return;
          }
          if(final) {
            b.classList.add('correct');
            options.querySelectorAll('button').forEach(el=>el.disabled=true);
            feedback.textContent='בישר האנכי הקלט 5 מתאים לכל פלט. בשלושת הישרים האחרים לכל קלט מתאים פלט יחיד, גם כששני קלטים מקבלים אותו פלט.';
            ctx.markStepDone();
            return;
          }
          solved.add(idx);
          grid.children[idx].classList.add('heard');
          ask(idx);
          if(!task.querySelector('button')) {
            const next=document.createElement('button');
            next.className='btn-secondary';
            next.textContent='לישר הבא';
            next.onclick=()=>selectItem(st.items.findIndex((_,j)=>!solved.has(j)));
            task.append(next);
          }
        };
        options.append(b);
      });
    }
    const grid = document.createElement('div');
    grid.className = 'gallery-grid';

    function selectItem(idx) {
      ctx.stopAllAudio();
      cs.galleryIdx = idx;
      const item = st.items[idx];
      cs.currentX = X_MIN;
      cs.displayX = X_MIN;
      cs.traced = false;
      cs.pinnedPoints = null;
      cs.extraLines = null;
      cs.verticalTriggered = false;
      if (typeof item.verticalLineX === 'number') {
        const vx = item.verticalLineX;
        cs.presetId = 'vertical';
        cs.params = { x: vx };
        cs.fnA = null;
        cs.keyPoints = null;
        cs.verticalLine = {
          x: vx,
          color: '#22c55e',
          label: 'x = ' + NS.formatSignedLTR(vx, 0)
        };
        $('stageEqA').innerHTML = '<bdi dir="ltr">x = ' + NS.formatSignedLTR(vx, 0) + '</bdi>';
      } else {
        cs.verticalLine = null;
        cs.presetId = item.presetId;
        cs.params = Object.assign({}, item.params);
        cs.fnA = NS.makePresetFn(item.presetId, item.params);
        cs.keyPoints = NS.findKeyPoints(cs.fnA, X_MIN, X_MAX);
        $('stageEqA').innerHTML = NS.formatPresetEquationHTML(item.presetId, item.params, 'f');
      }
      grid.querySelectorAll('.gallery-btn').forEach(function (b, i) { b.classList.toggle('active', i === idx); });
      cs.currentX=cs.displayX=5;
      ctx.updateReadout(5);
      ask(idx);
      if (ctx.syncPlayLabels) ctx.syncPlayLabels();
    }

    st.items.forEach(function (it, idx) {
      const btn = document.createElement('button');
      btn.className = 'gallery-btn' + (idx === 0 ? ' active' : '');
      btn.innerHTML = '<div class="gallery-btn-eq ltr-math">' + it.label + '</div><div class="gallery-btn-desc">' + it.desc + '</div>';
      btn.addEventListener('click', function () { selectItem(idx); });
      grid.appendChild(btn);
    });
    ctrl.append(grid,task);
    selectItem(0);
  }

  function sampleFirst(ctx, card, pair) {
    // Playback completion is observable. Hearing and attention are not.
    const pending = new Set(pair ? ['A', 'B'] : ['A']);
    const note = document.createElement('p');
    note.className = 'sample-first';
    note.setAttribute('role', 'status');
    const sync = function () {
      note.textContent = pair ? 'לפני הבחירה נגנו עד הסוף את ' + Array.from(pending).join(' וגם את ') : 'נגנו פעם אחת עד הסוף כדי לבחור תשובה.';
    };
    sync();
    card.prepend(note);
    const choices = card.querySelectorAll('.conf-btn, .choice-btn');
    choices.forEach(function (b) { b.disabled = true; });
    ctx.step.onSample = function (voice) {
      pending.delete(voice);
      if (pending.size) { sync(); return; }
      choices.forEach(function (b) { b.disabled = false; });
      note.remove();
      ctx.step.onSample = null;
      UI.announce('כעת אפשר לבחור תשובה');
    };
  }

  function renderCalculation(st, ctrl, ctx) {
    const cs = ctx.step;
    const first = st.fnA || st;
    cs.presetId = first.presetId;
    cs.fnA = NS.makePresetFn(first.presetId, first.params);
    $('stageEqA').innerHTML = NS.formatPresetEquationHTML(first.presetId, first.params, 'f');
    if (st.fnB) {
      cs.fnB = NS.makePresetFn(st.fnB.presetId, st.fnB.params);
      $('stageEqB').style.display = 'block';
      $('stageEqA').innerHTML = '<span style="color:var(--curve-1)">' + NS.formatPresetEquationHTML(first.presetId, first.params, 'f') + '</span>';
      $('stageEqB').innerHTML = '<span style="color:var(--curve-2)">' + NS.formatPresetEquationHTML(st.fnB.presetId, st.fnB.params, 'g') + '</span>';
    }
    ctx.updateReadout(X_MIN);
    const form = document.createElement('form');
    form.className = 'sub-card calc-card';
    const prompt = document.createElement('strong');
    prompt.textContent = st.prompt;
    form.append(prompt);
    if (st.tableXs) {
      $('stageEqA').textContent = 'מהי משוואת הישר?';
      const table = document.createElement('table');
      table.className = 'val-table';
      table.dir = 'ltr';
      table.setAttribute('aria-label', 'טבלת ערכים להשלמה');
      const xRow = table.insertRow();
      const yRow = table.insertRow();
      xRow.insertCell().textContent = 'x';
      yRow.insertCell().textContent = 'f(x)';
      st.tableXs.forEach(x => {
        xRow.insertCell().textContent = NS.formatSignedLTR(x,0);
        yRow.insertCell().textContent = st.hiddenXs.includes(x) ? '?' : NS.formatSignedLTR(cs.fnA(x),0);
      });
      form.append(table);
    }
    const rows = st.fields.map(field => {
      const group = document.createElement('div');
      const label = document.createElement('label');
      label.textContent = field.label;
      const input = document.createElement('input');
      input.className = 'build-num-input';
      input.type = 'text';
      input.autocomplete = 'off';
      input.maxLength = 20;
      input.placeholder = '?';
      const feedback = document.createElement('small');
      feedback.setAttribute('role','status');
      label.append(input);
      group.append(label,feedback);
      form.append(group);
      input.oninput = () => {
        input.removeAttribute('aria-invalid');
        feedback.textContent = '';
      };
      return {input,feedback,field};
    });
    const submit = document.createElement('button');
    submit.className = 'btn-primary';
    submit.type = 'submit';
    submit.textContent = 'בדיקת החישוב';
    const solution = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'הצגת דרך הפתרון';
    const worked = document.createElement('p');
    worked.textContent = st.solution;
    solution.append(summary,worked);
    solution.hidden = true;
    form.append(submit,solution);
    let logged = false;
    form.onsubmit = event => {
      event.preventDefault();
      if (submit.disabled) return;
      const values = rows.map(({input}) => NS.parseCourseNumber(input.value));
      let allCorrect = true;
      rows.forEach(({input, feedback, field}, i) => {
        const correct = Number.isFinite(values[i]) && Math.abs(values[i] - field.answer) < 1e-8;
        allCorrect = allCorrect && correct;
        input.setAttribute('aria-invalid', String(!correct));
        feedback.textContent = correct ? '✓ נכון' : Number.isFinite(values[i]) ? field.hint : 'הזינו מספר עשרוני או שבר עם מכנה שונה מאפס.';
      });
      if (!values.every(Number.isFinite)) return;
      if (!logged) {
        logged = true;
        ctx.recordAssessment({concept:st.concept, ok:allCorrect, confidenceLevel:null});
      }
      solution.hidden = false;
      if (allCorrect) {
        rows.forEach(row => { row.input.readOnly = true; });
        submit.disabled = true;
        submit.textContent = '✓ החישוב נכון';
        solution.open = true;
        if (st.tableXs) {
          $('stageEqA').innerHTML = NS.formatPresetEquationHTML(first.presetId, first.params, 'f');
          const cells = form.querySelector('table').rows[1].cells;
          st.tableXs.forEach((x,i) => { cells[i+1].textContent = NS.formatSignedLTR(cs.fnA(x),0); });
        }
        ctx.markStepDone();
      } else {
        submit.textContent = 'בדיקה חוזרת';
      }
    };
    ctrl.append(form);
  }

  function renderBuildLinear(st, ctrl, ctx) {
    const cs = ctx.step;
    const challenges = Array.isArray(st.challenges) && st.challenges.length ? st.challenges : [
      { id: 'two_pts_1', mode: 'two_points', label: '2 נקודות · עולה', p1: { x: -2, y: -1 }, p2: { x: 2, y: 3 } }
    ];
    const attemptedChallenges = new Set();
    const solved = new Set();
    $('btnCourseReset').style.display = 'inline-flex';

    const card = document.createElement('div');
    card.className = 'sub-card build-linear-card';

    const modeRow = document.createElement('div');
    modeRow.className = 'build-mode-row';
    card.appendChild(modeRow);

    const body = document.createElement('div');
    body.className = 'build-linear-body';
    card.appendChild(body);

    const fmtPt = function (pt) {
      return '(' + NS.formatSignedLTR(pt.x, 2) + ', ' + NS.formatSignedLTR(pt.y, 2) + ')';
    };

    function selectChallenge(idx) {
      ctx.stopAllAudio();
      const ch = challenges[idx];
      modeRow.querySelectorAll('.build-mode-btn').forEach(function (b, i) {
        b.classList.toggle('active', i === idx);
        b.setAttribute('aria-pressed', String(i === idx));
      });

      cs.fnA = null;
      cs.fnB = null;
      cs.keyPoints = null;
      cs.verticalLine = null;
      cs.extraLines = null;
      cs.revealed = false;
      cs.currentX = X_MIN;
      cs.displayX = X_MIN;
      cs.traced = false;
      cs.hitPinnedSet = new Set();

      const pts = [{ x: ch.p1.x, y: ch.p1.y, label: fmtPt(ch.p1), color: '#38bdf8' }];
      if (ch.mode === 'two_points' && ch.p2) {
        pts.push({ x: ch.p2.x, y: ch.p2.y, label: fmtPt(ch.p2), color: '#c084fc' });
      }
      cs.pinnedPoints = pts;
      $('stageEqA').innerHTML = 'בנו את <bdi dir="ltr">y = mx + b</bdi>';
      ctx.updateReadout(0);
      ctx.syncPlayLabels();

      body.innerHTML = '';

      // Given summary chip row
      const givenRow = document.createElement('div');
      givenRow.className = 'build-given-row';
      if (ch.mode === 'two_points') {
        givenRow.innerHTML =
          '<span class="build-given-title">הנתונים:</span>' +
          '<span class="build-pt-chip" style="--pt-col:#38bdf8"><bdi dir="ltr">A' + fmtPt(ch.p1) + '</bdi></span>' +
          '<span class="build-pt-chip" style="--pt-col:#c084fc"><bdi dir="ltr">B' + fmtPt(ch.p2) + '</bdi></span>';
      } else {
        givenRow.innerHTML =
          '<span class="build-given-title">הנתונים:</span>' +
          '<span class="build-pt-chip" style="--pt-col:#38bdf8"><bdi dir="ltr">A' + fmtPt(ch.p1) + '</bdi></span>' +
          '<span class="build-pt-chip" style="--pt-col:#facc15"><bdi dir="ltr">m = ' + NS.formatSignedLTR(ch.m, 2) + '</bdi></span>';
      }
      body.appendChild(givenRow);

      let inputM = null;
      let fbM = null;

      // Step 1: slope (for two_points)
      if (ch.mode === 'two_points') {
        const s1 = document.createElement('div');
        s1.className = 'build-step-box';
        s1.innerHTML =
          '<div class="build-step-head"><span class="build-step-num">1</span><span>מציאת השיפוע <bdi dir="ltr">m</bdi></span></div>' +
          '<div class="build-formula" dir="ltr">' +
          '<span class="eq-fn ltr-math">m = </span>' +
          '<span class="eq-frac ltr-math"><span class="num">y₂ − y₁</span><span class="den">x₂ − x₁</span></span>' +
          '</div>';

        const row1 = document.createElement('div');
        row1.className = 'build-input-row';
        const lblM = document.createElement('label');
        lblM.className = 'build-input-label ltr-math';
        lblM.textContent = 'm =';
        inputM = document.createElement('input');
        inputM.type = 'text';
        inputM.className = 'build-num-input ltr-math';
        inputM.setAttribute('aria-label', 'שיפוע m');
        inputM.placeholder = '?';
        lblM.appendChild(inputM);

        const checkMBtn = document.createElement('button');
        checkMBtn.type = 'button';
        checkMBtn.className = 'btn-secondary';
        checkMBtn.textContent = 'בדיקת שיפוע';

        fbM = document.createElement('div');
        fbM.className = 'build-feedback';
        fbM.setAttribute('role', 'status');
        fbM.hidden = true;

        const runCheckM = function () {
          const userM = NS.parseCourseNumber(inputM.value);
          const res = NS.evaluateLinearBuilderAttempt(ch, userM, 0);
          fbM.hidden = false;
          fbM.className = 'build-feedback ' + (res.mOk ? 'ok' : 'err');
          fbM.innerHTML = res.feedbackM;
          UI.announce(res.mOk ? 'השיפוע מדויק' : 'בדקו את השיפוע שוב');
        };
        checkMBtn.addEventListener('click', runCheckM);
        inputM.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            runCheckM();
          }
        });

        row1.appendChild(lblM);
        row1.appendChild(checkMBtn);
        s1.appendChild(row1);
        s1.appendChild(fbM);
        body.appendChild(s1);
      }

      // Step 2: substitution to find b
      const s2 = document.createElement('div');
      s2.className = 'build-step-box';
      const step2Num = ch.mode === 'two_points' ? '2' : '1';
      const mText = ch.mode === 'point_slope' ? NS.formatSignedLTR(ch.m, 2) : 'm';
      s2.innerHTML =
        '<div class="build-step-head"><span class="build-step-num">' + step2Num + '</span><span>מציאת <bdi dir="ltr">b</bdi> בהצבה</span></div>' +
        '<div class="build-formula" dir="ltr"><bdi dir="ltr">y = m · x + b  ⇒  ' + NS.formatSignedLTR(ch.p1.y, 2) + ' = ' + mText + ' · (' + NS.formatSignedLTR(ch.p1.x, 2) + ') + b</bdi></div>';

      const row2 = document.createElement('div');
      row2.className = 'build-input-row';
      const lblB = document.createElement('label');
      lblB.className = 'build-input-label ltr-math';
      lblB.textContent = 'b =';
      const inputB = document.createElement('input');
      inputB.type = 'text';
      inputB.className = 'build-num-input ltr-math';
      inputB.setAttribute('aria-label', 'מספר חופשי b');
      inputB.placeholder = '?';
      lblB.appendChild(inputB);

      const checkBBtn = document.createElement('button');
      checkBBtn.type = 'button';
      checkBBtn.className = 'btn-primary';
      checkBBtn.textContent = 'בדיקת b ובניית הישר';

      const fbB = document.createElement('div');
      fbB.className = 'build-feedback';
      fbB.setAttribute('role', 'status');
      fbB.hidden = true;

      // Step 3: result box
      const s3 = document.createElement('div');
      s3.className = 'build-step-box build-result-box';
      s3.hidden = true;

      const runBuild = function () {
        const userM = ch.mode === 'point_slope' ? ch.m : NS.parseCourseNumber(inputM.value);
        const userB = NS.parseCourseNumber(inputB.value);
        const res = NS.evaluateLinearBuilderAttempt(ch, userM, userB);

        if (fbM) {
          fbM.hidden = false;
          fbM.className = 'build-feedback ' + (res.mOk ? 'ok' : 'err');
          fbM.innerHTML = res.feedbackM;
        }
        fbB.hidden = false;
        fbB.className = 'build-feedback ' + (res.bOk ? 'ok' : 'err');
        fbB.innerHTML = res.feedbackB;

        if (Number.isFinite(userM) && Number.isFinite(userB) && !attemptedChallenges.has(ch.id)) {
          attemptedChallenges.add(ch.id);
          if (ctx.recordAssessment) {
            ctx.recordAssessment({ concept: st.concept || 'slope', ok: res.ok, confidenceLevel: null });
          }
        }

        if (res.ok) {
          const m = res.expectedM;
          const b = res.expectedB;
          cs.fnA = function (x) { return m * x + b; };
          cs.keyPoints = NS.findKeyPoints(cs.fnA, X_MIN, X_MAX);
          cs.revealed = true;
          cs.hitPinnedSet = new Set();

          const builtPts = [{ x: ch.p1.x, y: ch.p1.y, label: fmtPt(ch.p1), color: '#38bdf8' }];
          if (ch.mode === 'two_points' && ch.p2) {
            builtPts.push({ x: ch.p2.x, y: ch.p2.y, label: fmtPt(ch.p2), color: '#c084fc' });
          }
          const alreadyHasYInt = builtPts.some(function (pt) { return Math.abs(pt.x) < 1e-6 && Math.abs(pt.y - b) < 1e-6; });
          if (!alreadyHasYInt) {
            builtPts.push({ x: 0, y: b, label: '(0, ' + NS.formatSignedLTR(b, 2) + ')', color: '#facc15' });
          }
          cs.pinnedPoints = builtPts;

          const pId = Math.abs(m) < 1e-9 ? 'constant' : (m > 0 ? 'linear_inc' : 'linear_dec');
          const pParams = Math.abs(m) < 1e-9 ? { c: b } : { m: m, b: b };
          const eqHtml = NS.formatPresetEquationHTML(pId, pParams, 'f');
          $('stageEqA').innerHTML = eqHtml;

          const step3Num = ch.mode === 'two_points' ? '3' : '2';
          const originNote = res.passesOrigin
            ? 'עובר בראשית <bdi dir="ltr">(0, 0)</bdi> כי <bdi dir="ltr">b = 0</bdi>'
            : 'אינו עובר בראשית <bdi dir="ltr">(0, 0)</bdi> כי <bdi dir="ltr">b ≠ 0</bdi>';

          s3.innerHTML =
            '<div class="build-step-head"><span class="build-step-num done">' + step3Num + '</span><span>הישר שנבנה</span></div>' +
            '<div class="build-eq-final ltr-math">' + eqHtml + '</div>' +
            '<div class="build-origin-note">' + originNote + '</div>';

          const listenBtn = document.createElement('button');
          listenBtn.type = 'button';
          listenBtn.className = 'btn-primary';
          listenBtn.style.marginTop = '8px';
          listenBtn.textContent = 'האזינו לישר שבניתם';
          listenBtn.addEventListener('click', function () {
            $('btnCoursePlay').click();
          });
          s3.appendChild(listenBtn);
          s3.hidden = false;

          NS.audio.playEarcon('success', 0);
          ctx.updateReadout(0);
          ctx.syncPlayLabels();
          solved.add(ch.id);
          modeRow.children[idx].classList.add('solved');
          const next = challenges.findIndex(item => !solved.has(item.id));
          if (next < 0) ctx.markStepDone();
          else {
            const more = document.createElement('button');
            more.type = 'button';
            more.className = 'btn-secondary';
            more.textContent = 'לתרגיל הבא · ' + solved.size + ' מתוך ' + challenges.length + ' הושלמו';
            more.onclick = () => selectChallenge(next);
            s3.append(more);
          }
          UI.announce('הישר נבנה בהצלחה! אפשר להאזין לו.');
        } else {
          cs.fnA = null;
          cs.keyPoints = null;
          cs.revealed = false;
          cs.hitPinnedSet = new Set();
          s3.hidden = true;
          const resetPts = [{ x: ch.p1.x, y: ch.p1.y, label: fmtPt(ch.p1), color: '#38bdf8' }];
          if (ch.mode === 'two_points' && ch.p2) {
            resetPts.push({ x: ch.p2.x, y: ch.p2.y, label: fmtPt(ch.p2), color: '#c084fc' });
          }
          cs.pinnedPoints = resetPts;
          $('stageEqA').innerHTML = 'בנו את <bdi dir="ltr">y = mx + b</bdi>';
          ctx.syncPlayLabels();
          UI.announce('בדקו את הערכים והיעזרו במשוב');
        }
      };

      checkBBtn.addEventListener('click', runBuild);
      inputB.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          runBuild();
        }
      });

      row2.appendChild(lblB);
      row2.appendChild(checkBBtn);
      s2.appendChild(row2);
      s2.appendChild(fbB);
      body.appendChild(s2);
      body.appendChild(s3);
    }

    challenges.forEach(function (ch, idx) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'build-mode-btn' + (idx === 0 ? ' active' : '');
      btn.setAttribute('aria-pressed', String(idx === 0));
      btn.textContent = ch.label;
      btn.addEventListener('click', function () { selectChallenge(idx); });
      modeRow.appendChild(btn);
    });

    ctrl.appendChild(card);
    selectChallenge(0);
  }

  function renderPairs(st, ctrl, ctx) {
    const cs = ctx.step;
    // Counterbalance order. Explanations refer to the mathematical property, not to a fixed letter.
    if (Math.random() < 0.5) {
      st = Object.assign({}, st, { fnA: st.fnB, fnB: st.fnA, correct: st.correct === 'B' ? 'A' : 'B' });
    }
    $('btnCoursePlayB').style.display = 'inline-flex';
    cs.fnA = NS.makePresetFn(st.fnA.presetId, st.fnA.params);
    cs.fnB = NS.makePresetFn(st.fnB.presetId, st.fnB.params);
    $('stageEqA').innerHTML = 'השוואה בין <bdi dir="ltr">A</bdi> ל־<bdi dir="ltr">B</bdi>';

    const card = document.createElement('div');
    card.className = 'sub-card';
    const correctIdx = st.correct === 'A' ? 0 : 1;
    const optFeedback = st.wrongFeedback
      ? (st.correct === 'A' ? [null, st.wrongFeedback] : [st.wrongFeedback, null])
      : null;

    card.appendChild(UI.createAssessedQuestion({
      prompt: st.question,
      options: ['בחירה בצליל A', 'בחירה בצליל B'],
      optionKeys: ['A', 'B'],
      isPairGrid: true,
      correctIndex: correctIdx,
      optionFeedback: optFeedback,
      explanation: st.explanation,
      requireConfidence: true,
      selfExplain: st.selfExplain,
      onReveal: function (res) {
        if (cs.answered) return;
        cs.answered = true;
        cs.revealed = true;
        if (res.ok) NS.audio.playEarcon('success', 0);
        $('stageEqA').innerHTML = '<span style="color:var(--curve-1)">A: ' + NS.formatPresetEquationHTML(st.fnA.presetId, st.fnA.params, 'f') + '</span>';
        $('stageEqB').style.display = 'block';
        $('stageEqB').innerHTML = '<span style="color:var(--curve-2)">B: ' + NS.formatPresetEquationHTML(st.fnB.presetId, st.fnB.params, 'g') + '</span>';
        if (ctx.recordAssessment) {
          ctx.recordAssessment({ concept: st.concept, ok: res.ok, confidenceLevel: res.confidenceLevel });
        }
      },
      onSelfExplain: function (seOk) {
        if (ctx.recordSelfExplain) ctx.recordSelfExplain(seOk);
      },
      onComplete: function () {
        ctx.markStepDone();
      }
    }));

    sampleFirst(ctx, card, true);
    ctrl.appendChild(card);
  }

  function renderQuiz(st, ctrl, ctx) {
    const cs = ctx.step;
    if (st.duetQuiz) {
      cs.fnA = NS.makePresetFn(st.fnA.presetId, st.fnA.params);
      cs.fnB = NS.makePresetFn(st.fnB.presetId, st.fnB.params);
      cs.intersections = NS.findIntersections(cs.fnA, cs.fnB, X_MIN, X_MAX);
      $('stageEqA').innerHTML = 'האזינו לשני הקולות';
    } else {
      cs.fnA = NS.makePresetFn(st.presetId, st.params);
      $('stageEqA').innerHTML = 'f(x) = ?';
    }

    const q = NS.shuffleQuestion({
      options: st.options,
      correctIndex: st.correctIndex,
      explanation: st.explanation,
      optionFeedback: st.optionFeedback
    });

    const card = document.createElement('div');
    card.className = 'sub-card';
    card.appendChild(UI.createAssessedQuestion({
      prompt: st.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      optionFeedback: q.optionFeedback,
      explanation: q.explanation,
      requireConfidence: true,
      selfExplain: st.selfExplain,
      onReveal: function (res) {
        if (cs.answered) return;
        cs.answered = true;
        cs.revealed = true;
        cs.currentX = X_MAX;
        if (res.ok) NS.audio.playEarcon('success', 0);

        if (st.duetQuiz) {
          $('stageEqA').innerHTML = '<span style="color:var(--curve-1)">' + NS.formatPresetEquationHTML(st.fnA.presetId, st.fnA.params, 'f') + '</span>';
          $('stageEqB').style.display = 'block';
          $('stageEqB').innerHTML = '<span style="color:var(--curve-2)">' + NS.formatPresetEquationHTML(st.fnB.presetId, st.fnB.params, 'g') + '</span>';
        } else {
          $('stageEqA').innerHTML = NS.formatPresetEquationHTML(st.presetId, st.params, 'f');
        }
        if (ctx.recordAssessment) {
          ctx.recordAssessment({ concept: st.concept, ok: res.ok, confidenceLevel: res.confidenceLevel });
        }
      },
      onSelfExplain: function (seOk) {
        if (ctx.recordSelfExplain) ctx.recordSelfExplain(seOk);
      },
      onComplete: function () {
        ctx.markStepDone();
      }
    }));

    if (st.type === 'sketch_quiz') {
      sampleFirst(ctx, card, false);
    } else {
      cs.revealed = true;
      $('stageEqA').textContent = st.duetQuiz ? 'שני הגרפים' : 'גרף הפונקציה';
    }
    ctrl.appendChild(card);
  }

  function renderTune(st, ctrl, ctx) {
    const cs = ctx.step;
    $('btnCoursePlayB').style.display = 'inline-flex';
    $('btnCoursePlayDuet').style.display = 'inline-flex';
    cs.presetId = st.presetId;
    cs.fnA = NS.makePresetFn(st.presetId, st.targetParams);
    cs.yourParams = Object.assign({}, st.startParams);
    cs.yourFn = NS.makePresetFn(st.presetId, cs.yourParams);
    $('stageEqA').innerHTML = 'מטרה: <bdi dir="ltr">?</bdi>';
    $('stageEqB').style.display = 'block';
    $('stageEqB').innerHTML = '<span style="color:var(--curve-2)">' + NS.formatPresetEquationHTML(st.presetId, cs.yourParams, 'g') + '</span>';
    ctx.updateReadout(cs.currentX);

    const card = document.createElement('div');
    card.className = 'sub-card';
    card.innerHTML = '<p style="margin:0 0 10px;font-size:0.84rem;color:var(--text-muted)">' + st.hint + '</p>';

    const pctLabel = document.createElement('span');
    pctLabel.textContent = 'נבדק בלחיצה בלבד';
    pctLabel.style.color = 'var(--text-muted)';
    const barFill = document.createElement('div');
    barFill.className = 'accuracy-fill';

    const sliderKeys = NS.getPresetById(st.presetId).sliders.map(function (s) { return s.key; });
    const sliders = buildSliderPanel(st.presetId, sliderKeys, cs.yourParams, function () {
      cs.yourFn = NS.makePresetFn(st.presetId, cs.yourParams);
      $('stageEqB').innerHTML = '<span style="color:var(--curve-2)">' + NS.formatPresetEquationHTML(st.presetId, cs.yourParams, 'g') + '</span>';
      ctx.updateReadout(cs.currentX);
      // Sealed leak: do NOT reveal live % while dragging
      pctLabel.textContent = 'נבדק בלחיצה בלבד';
      pctLabel.style.color = 'var(--text-muted)';
      barFill.style.width = '0%';
    });
    sliders.className = 'slider-list';
    card.appendChild(sliders);

    const meterHead = document.createElement('div');
    meterHead.style.cssText = 'display:flex;justify-content:space-between;font-size:0.82rem;font-weight:700;margin-top:12px';
    meterHead.innerHTML = '<span>קרבה לישר היעד</span>';
    meterHead.appendChild(pctLabel);
    const meter = document.createElement('div');
    meter.className = 'accuracy-meter';
    meter.appendChild(barFill);
    card.appendChild(meterHead);
    card.appendChild(meter);

    const fb = document.createElement('div');
    fb.className = 'insight-box insight-math';
    fb.style.display = 'none';

    let firstCheckLogged = false;
    const checkBtn = document.createElement('button');
    checkBtn.className = 'btn-primary';
    checkBtn.style.marginTop = '10px';
    checkBtn.textContent = 'נגנו תחילה את היעד עד הסוף';
    checkBtn.disabled = true;
    cs.onSample = function (voice) {
      if (voice !== 'A') return;
      checkBtn.disabled = false;
      checkBtn.textContent = '✓ בדקו התאמה';
      cs.onSample = null;
    };
    checkBtn.addEventListener('click', function () {
      NS.audio.ensureContext();
      const rms = NS.computeRMS(cs.fnA, cs.yourFn, -4.5, 4.5, 160);
      const exact = Object.keys(st.targetParams).every(k => st.targetParams[k] === cs.yourParams[k]);
      const pct = exact ? 100 : Math.min(99, NS.rmsToAccuracyPct(rms));
      if (!firstCheckLogged) {
        firstCheckLogged = true;
        if (ctx.recordAssessment) {
          ctx.recordAssessment({ concept: st.concept || 'slope', ok: exact, confidenceLevel: null });
        }
      }
      pctLabel.textContent = pct + '%';
      pctLabel.style.color = exact ? 'var(--success)' : 'var(--text-primary)';
      barFill.style.width = pct + '%';
      fb.style.display = 'block';
      if (exact) {
        cs.revealed = true;
        $('stageEqA').innerHTML = 'מטרה <bdi dir="ltr">' + NS.formatPresetEquationHTML(st.presetId, st.targetParams, 'f') + '</bdi>';
        fb.innerHTML = '<strong>מעולה (' + pct + '%)!</strong> השיפוע הוא 3 חלקי 4 והערך באפס הוא מינוס אחת. הישרים מתלכדים.';
        NS.audio.playEarcon('success', 0);
        ctx.markStepDone();
      } else {
        fb.innerHTML = '<strong>התאמה נוכחית: ' + pct + '%.</strong> בדקו שהישר עובר בשתי הנקודות. אפשר להשוות בדואט.';
      }
    });

    card.appendChild(checkBtn);
    card.appendChild(fb);
    ctrl.appendChild(card);
  }

  function renderExamQuestion(ctrl, ctx) {
    ctx.stopAllAudio();
    ctrl.innerHTML = '';
    const cs = ctx.step;
    const item = cs.examItems[cs.examIdx];
    cs.fnA = NS.makePresetFn(item.presetId, item.params);
    cs.keyPoints = null;
    cs.traced = false;
    cs.displayX = X_MIN;
    cs.answered = false;
    cs.revealed = false;
    cs.currentX = X_MIN;
    $('stageEqA').textContent = cs.examIdx === 7 ? 'גובה לפי זמן · ציר אופקי בשניות' : 'שאלה ' + (cs.examIdx + 1) + ' מתוך ' + cs.examItems.length;

    const card = document.createElement('div');
    card.className = 'sub-card';
    card.innerHTML =
      '<div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:0.82rem;color:var(--text-muted)">' +
      '<span>מבדק מסכם · שאלה ' + (cs.examIdx + 1) + '/' + cs.examItems.length + '</span>' +
      '<span>ניקוד: <strong>' + cs.examScore + '/' + cs.examItems.length + '</strong></span></div>';

    const nextQBtn = document.createElement('button');
    nextQBtn.className = 'btn-primary';
    nextQBtn.style.cssText = 'display:none;margin-top:10px';
    nextQBtn.textContent = cs.examIdx < cs.examItems.length - 1 ? 'לשאלה הבאה במבדק ←' : 'סיום המבדק והצגת תוצאות';
    nextQBtn.addEventListener('click', function () {
      if (cs.examIdx < cs.examItems.length - 1) {
        cs.examIdx++;
        renderExamQuestion(ctrl, ctx);
      } else {
        if (ctx.setExamResult) ctx.setExamResult(cs.examScore, cs.examItems.length);
        ctx.markStepDone();
        ctx.nextStep();
      }
    });

    card.appendChild(UI.createAssessedQuestion({
      prompt: item.prompt,
      options: item.options,
      correctIndex: item.correctIndex,
      optionFeedback: item.optionFeedback,
      explanation: item.explanation,
      requireConfidence: true,
      selfExplain: null,
      onReveal: function (res) {
        if (cs.answered) return;
        cs.answered = true;
        cs.revealed = true;
        cs.currentX = X_MAX;
        if (res.ok) {
          cs.examScore++;
          NS.audio.playEarcon('success', 0);
        }
        $('stageEqA').innerHTML = item.sourceLesson === 8 ? '<bdi dir="ltr">h(t) = 5 − (t − 2)²</bdi>' : NS.formatPresetEquationHTML(item.presetId, item.params, 'f');
        if (ctx.recordAssessment) {
          ctx.recordAssessment({ concept: item.concept, ok: res.ok, confidenceLevel: res.confidenceLevel });
        }
      },
      onComplete: function () {
        nextQBtn.style.display = 'inline-flex';
      }
    }));

    card.appendChild(nextQBtn);
    cs.revealed = true;
    ctrl.appendChild(card);
    ctx.syncPlayLabels();
  }

  function renderWarmupQuestion(ctrl, ctx) {
    ctx.stopAllAudio();
    ctrl.innerHTML = '';
    const cs = ctx.step;
    const item = cs.warmupItems[cs.warmupIdx];
    const cfg = item.config || {};

    cs.scaleMode = cfg.scaleMode || 'continuous';
    cs.playMode = cfg.playMode || 'continuous';
    cs.warmupDuet = !!item.duetQuiz;
    cs.answered = false;
    cs.revealed = false;
    cs.currentX = X_MIN;
    cs.displayX = X_MIN;
    cs.traced = false;
    cs.lastStepInt = -999;
    cs.lastBeatInt = -999;
    cs.intersections = [];
    cs.fnB = null;

    NS.audio.setScaleMode(cs.scaleMode);
    NS.audio.setAnchorEnabled(!!cfg.anchor);
    NS.audio.signTimbreEnabled = cfg.signTimbre !== false;
    NS.audio.earconsEnabled = cfg.earcons !== false;
    NS.audio.metronomeEnabled = !!cfg.metronome;

    if (item.duetQuiz) {
      cs.fnA = NS.makePresetFn(item.fnA.presetId, item.fnA.params);
      cs.fnB = NS.makePresetFn(item.fnB.presetId, item.fnB.params);
      cs.intersections = NS.findIntersections(cs.fnA, cs.fnB, X_MIN, X_MAX);
    } else {
      cs.fnA = NS.makePresetFn(item.presetId, item.params);
    }

    $('stageEqA').innerHTML = 'חימום ' + (cs.warmupIdx + 1) + '/' + cs.warmupItems.length + '';
    $('stageEqB').style.display = 'none';

    const shuffled = NS.shuffleQuestion({
      options: item.options,
      correctIndex: item.correctIndex,
      explanation: item.explanation,
      optionFeedback: item.optionFeedback
    });

    const card = document.createElement('div');
    card.className = 'sub-card';

    const headRow = document.createElement('div');
    headRow.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;font-size:0.82rem;color:var(--text-muted)';

    const leftInfo = document.createElement('div');
    leftInfo.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px';
    leftInfo.innerHTML =
      '<strong>חזרה משולבת · שאלה ' + (cs.warmupIdx + 1) + ' מתוך ' + cs.warmupItems.length + '</strong>' +
      '<span class="badge">חזרה משיעור ' + item.sourceLesson + '</span>';

    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'btn-secondary';
    skipBtn.style.cssText = 'min-height:28px;padding:2px 10px;font-size:0.74rem';
    skipBtn.textContent = 'דילוג לשיעור ←';
    skipBtn.addEventListener('click', function () {
      if (ctx.finishWarmup) ctx.finishWarmup(true);
    });

    headRow.appendChild(leftInfo);
    headRow.appendChild(skipBtn);
    card.appendChild(headRow);

    const nextWBtn = document.createElement('button');
    nextWBtn.type = 'button';
    nextWBtn.className = 'btn-primary';
    nextWBtn.style.cssText = 'display:none;margin-top:10px';
    const isLastWarmup = cs.warmupIdx >= cs.warmupItems.length - 1;
    nextWBtn.textContent = isLastWarmup ? 'סיום חימום וכניסה לשיעור ←' : 'לשאלת החימום הבאה ←';
    nextWBtn.addEventListener('click', function () {
      if (!isLastWarmup) {
        cs.warmupIdx++;
        renderWarmupQuestion(ctrl, ctx);
      } else if (ctx.finishWarmup) {
        ctx.finishWarmup(false);
      }
    });

    card.appendChild(UI.createAssessedQuestion({
      prompt: item.prompt,
      options: shuffled.options,
      correctIndex: shuffled.correctIndex,
      optionFeedback: shuffled.optionFeedback,
      explanation: shuffled.explanation,
      requireConfidence: false,
      selfExplain: null,
      onReveal: function (res) {
        if (cs.answered) return;
        cs.answered = true;
        cs.revealed = true;
        cs.currentX = X_MAX;
        if (res.ok) NS.audio.playEarcon('success', 0);

        if (item.duetQuiz) {
          $('stageEqA').innerHTML = '<span style="color:var(--curve-1)">' + NS.formatPresetEquationHTML(item.fnA.presetId, item.fnA.params, 'f') + '</span>';
          $('stageEqB').style.display = 'block';
          $('stageEqB').innerHTML = '<span style="color:var(--curve-2)">' + NS.formatPresetEquationHTML(item.fnB.presetId, item.fnB.params, 'g') + '</span>';
        } else {
          $('stageEqA').innerHTML = NS.formatPresetEquationHTML(item.presetId, item.params, 'f');
        }
        if (ctx.recordAssessment) {
          ctx.recordAssessment({ concept: item.concept, ok: res.ok, confidenceLevel: null });
        }
      },
      onComplete: function () {
        nextWBtn.style.display = 'inline-flex';
      }
    }));

    card.appendChild(nextWBtn);
    ctrl.append(UI.createLearningAid(NS.Scaffolds.warmup(cs.warmupLesson, cs.warmupIdx), ctx.countAid));
    cs.revealed = true;
    ctrl.appendChild(card);
    ctx.syncPlayLabels();
  }

  function renderWarmup(st, ctrl, ctx) {
    const cs = ctx.step;
    cs.warmupIdx = 0;
    cs.warmupItems = st.items || [];
    cs.warmupLesson = st.lessonId;
    if (!cs.warmupItems.length) {
      if (ctx.finishWarmup) ctx.finishWarmup(true);
      return;
    }
    renderWarmupQuestion(ctrl, ctx);
  }

  function renderFinalExam(st, ctrl, ctx) {
    const cs = ctx.step;
    cs.examIdx = 0;
    cs.examScore = 0;
    cs.examItems = NS.FINAL_EXAM.map(NS.shuffleQuestion);
    renderExamQuestion(ctrl, ctx);
  }

  function renderGraduation(st, ctrl, ctx) {
    const finished = ctx.allActivitiesDone();
    if (finished) ctx.markStepDone();
    const wrap = document.createElement('div');
    wrap.className = 'grad-card';
    const scoreBanner = (typeof ctx.lastExamScore === 'number' && ctx.lastExamTotal > 0)
      ? '<div style="margin:14px auto 0;display:inline-flex;align-items:center;gap:8px;padding:8px 18px;border-radius:999px;background:var(--accent-soft);border:1px solid var(--accent-border);font-weight:800;font-size:0.95rem">' +
        'ציון המבדק המסכם: <span class="ltr-math">' + ctx.lastExamScore + ' / ' + ctx.lastExamTotal + '</span></div>'
      : '';

    wrap.innerHTML =
      '<h3 style="margin:0 0 6px;font-size:1.35rem">' +
      (finished ? 'השלמתם את פעילויות הקורס' : 'סיכום ביניים') + '</h3>' +
      '<p style="margin:0 auto;max-width:580px;color:var(--text-secondary)">ההתקדמות מתארת ביצוע שלבים. הנתונים כוללים ניסיונות חוזרים בדפדפן הזה. כל שאלה בודקת חלק מהנושא.</p>' +
      scoreBanner;
    if (!finished) {
      const resume = document.createElement('button');
      resume.className = 'btn-primary';
      resume.textContent = 'לשלב הראשון שעוד לא בוצע';
      resume.addEventListener('click', ctx.resumeFirstMissing);
      wrap.appendChild(resume);
    }
    NS.Transfer.addSummary(wrap);

    // Completion by grade
    const coreLessons = NS.COURSE_LESSONS.filter(function (l) { return l.track === 'grade8'; });
    const enrichLessons = NS.COURSE_LESSONS.filter(function (l) { return l.track === 'grade9'; });
    const coreDone = coreLessons.filter(function (l) { return !!ctx.completedLessons[l.id]; }).length;
    const enrichDone = enrichLessons.filter(function (l) { return !!ctx.completedLessons[l.id]; }).length;
    const corePct = coreLessons.length ? Math.round((coreDone / coreLessons.length) * 100) : 0;
    const enrichPct = enrichLessons.length ? Math.round((enrichDone / enrichLessons.length) * 100) : 0;

    const trackSummary = document.createElement('div');
    trackSummary.className = 'track-summary-grid';
    trackSummary.innerHTML =
      '<div class="track-summary-card core' + (coreDone === coreLessons.length ? ' complete' : '') + '">' +
        '<div class="track-summary-head">כיתה ח׳ · שיעורים 1–4</div>' +
        '<div class="track-summary-val"><bdi dir="ltr">' + coreDone + ' / ' + coreLessons.length + '</bdi> שיעורים הושלמו (<bdi dir="ltr">' + corePct + '%</bdi>)</div>' +
        '<div class="mastery-bar-track"><div class="mastery-bar-fill strong" style="width:' + corePct + '%"></div></div>' +
      '</div>' +
      '<div class="track-summary-card enrichment' + (enrichDone === enrichLessons.length ? ' complete' : '') + '">' +
        '<div class="track-summary-head">כיתה ט׳ · שיעורים 5–8</div>' +
        '<div class="track-summary-val"><bdi dir="ltr">' + enrichDone + ' / ' + enrichLessons.length + '</bdi> שיעורים הושלמו (<bdi dir="ltr">' + enrichPct + '%</bdi>)</div>' +
        '<div class="mastery-bar-track"><div class="mastery-bar-fill medium" style="width:' + enrichPct + '%"></div></div>' +
      '</div>';
    wrap.appendChild(trackSummary);

    // Learner Mastery & Metacognitive Calibration Dashboard
    if (ctx.analytics && Array.isArray(NS.CONCEPT_META)) {
      const dash = document.createElement('div');
      dash.className = 'mastery-dashboard';

      // 1. Mastery by mathematical concept
      const masterySec = document.createElement('div');
      masterySec.className = 'mastery-section';
      masterySec.innerHTML = '<h4 class="mastery-section-title">תשובות נכונות לפי נושא</h4>';
      const list = document.createElement('div');
      list.className = 'mastery-list';

      let weakestMeta = null;
      let weakestPct = 101;
      let firstUnattempted = null;

      NS.CONCEPT_META.forEach(function (meta) {
        const c = (ctx.analytics.concepts && ctx.analytics.concepts[meta.id]) || { correct: 0, total: 0 };
        const hasData = c.total > 0;
        const pct = hasData ? Math.round((c.correct / c.total) * 100) : 0;

        if (!hasData && !firstUnattempted) {
          firstUnattempted = meta;
        } else if (hasData && pct < 80 && pct < weakestPct) {
          weakestPct = pct;
          weakestMeta = meta;
        }

        const fillCls = c.total < 3 ? '' : pct >= 80 ? 'strong' : pct >= 55 ? 'medium' : 'weak';
        const row = document.createElement('div');
        row.className = 'mastery-row';
        row.innerHTML =
          '<span class="mastery-label">' + meta.title + '</span>' +
          '<div class="mastery-bar-track"><div class="mastery-bar-fill ' + fillCls + '" style="width:' + (hasData ? pct : 0) + '%"></div></div>' +
          '<span class="mastery-val ltr-math">' + (hasData ? (pct + '% (' + c.correct + '/' + c.total + ')') : 'טרם נבדק') + '</span>';
        list.appendChild(row);
      });

      masterySec.appendChild(list);
      dash.appendChild(masterySec);

      // 2. Confidence calibration + POE & Self-Explanation stats
      const calSec = document.createElement('div');
      calSec.className = 'mastery-section calibration-box';
      calSec.innerHTML = '<h4 class="mastery-section-title">כמה תשובות היו נכונות בכל רמת ביטחון?</h4>';

      const calMsg = document.createElement('div');
      calMsg.className = 'stat-pills-row';
      ['ניחוש', 'די בטוח', 'בטוח מאוד'].forEach(function (label, i) {
        const items = ctx.analytics.confidence.filter(function (v) { return v.level === i + 1; });
        const pill = document.createElement('span');
        pill.className = 'stat-pill';
        pill.textContent = label + ' · ' + (items.length ? items.filter(function (v) { return v.correct; }).length + ' מתוך ' + items.length : 'אין תשובות');
        calMsg.appendChild(pill);
      });
      const note = document.createElement('p');
      note.textContent = 'עד 50 התשובות האחרונות עם דירוג ביטחון. אם טעיתם כשחשתם בטוחים, נסו להסביר את הפתרון בדוגמה חדשה.';
      calMsg.appendChild(note);
      calSec.appendChild(calMsg);

      const pills = document.createElement('div');
      pills.className = 'stat-pills-row';
      const pred = ctx.analytics.predictions || { correct: 0, total: 0 };
      const se = ctx.analytics.selfExplain || { correct: 0, total: 0 };
      pills.innerHTML =
        '<span class="stat-pill">חיזויים: <bdi dir="ltr">' + pred.correct + '/' + pred.total + '</bdi></span>' +
        '<span class="stat-pill">בחירת נימוק <bdi dir="ltr">' + se.correct + '/' + se.total + '</bdi></span>' +
        '<span class="stat-pill">פתיחות עזרה בקורס · <bdi dir="ltr">' + (ctx.analytics.hintsUsed || 0) + '</bdi></span>';
      calSec.appendChild(pills);
      dash.appendChild(calSec);

      // 3. Targeted next-step recommendation ("Where to next?")
      const recTarget = weakestMeta || firstUnattempted;
      if (recTarget) {
        const recBox = document.createElement('div');
        recBox.className = 'mastery-section';
        recBox.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px';
        const recText = document.createElement('div');
        recText.style.cssText = 'font-size:0.86rem;color:var(--text-secondary)';
        recText.innerHTML = weakestMeta
          ? '<strong>המלצה לחיזוק ממוקד:</strong> כדאי לחזור על <strong>' + recTarget.title + '</strong>.'
          : '<strong>המלצה להמשך:</strong> טרם תרגלתם את <strong>' + recTarget.title + '</strong>.';
        const recBtn = document.createElement('button');
        recBtn.type = 'button';
        recBtn.className = 'btn-secondary';
        recBtn.innerHTML = 'תרגול חוזר מומלץ: שיעור ' + recTarget.lessonId + ' — ' + recTarget.title;
        recBtn.addEventListener('click', function () {
          ctx.goToLessonStep(recTarget.lessonId, 0);
        });
        recBox.appendChild(recText);
        recBox.appendChild(recBtn);
        dash.appendChild(recBox);
      } else {
        const allGood = document.createElement('div');
        allGood.className = 'insight-box insight-math';
        allGood.innerHTML = '<div class="insight-heading">הצלחתם ברוב השאלות בכל נושא</div><div>בדקו אם תוכלו לפתור גם דוגמה חדשה ללא צליל ולהסביר את הדרך.</div>';
        dash.appendChild(allGood);
      }

      wrap.appendChild(dash);
    }

    const grid = document.createElement('div');
    grid.className = 'grad-grid';
    NS.COURSE_LESSONS.forEach(function (les) {
      const done = !!ctx.completedLessons[les.id];
      const item = document.createElement('div');
      item.className = 'grad-lesson-item' + (done ? ' done' : '');
      item.innerHTML = '<span>' + (done ? '' : '○') + '</span><span><strong>שיעור ' + les.id + ':</strong> ' + les.title + '</span>';
      grid.appendChild(item);
    });
    wrap.appendChild(grid);

    const actions = document.createElement('div');
    actions.className = 'transport-group';
    actions.style.justifyContent = 'center';

    const bReel = document.createElement('button');
    bReel.className = 'btn-primary';
    bReel.textContent = 'מסע הפונקציות · העשרה';
    bReel.addEventListener('click', function () { ctx.openFreeLab('reel'); });

    const bLab = document.createElement('button');
    bLab.className = 'btn-secondary';
    bLab.textContent = 'למעבדה החופשית';
    bLab.addEventListener('click', function () { ctx.openFreeLab('lab'); });

    actions.appendChild(bReel);
    actions.appendChild(bLab);
    wrap.appendChild(actions);
    ctrl.appendChild(wrap);
  }

  /**
   * Strategy map dispatching every course step type to a focused renderer.
   */
  NS.StepRenderers = {
    listen: renderListen,
    inquiry: NS.renderInquiry,
    duet_listen: renderDuetListen,
    explore_gallery: renderExploreGallery,
    build_linear: renderBuildLinear,
    calculate: renderCalculation,
    pairs: renderPairs,
    quiz: renderQuiz,
    sketch_quiz: renderQuiz,
    tune: renderTune,
    warmup: renderWarmup,
    final_exam: renderFinalExam,
    graduation: renderGraduation
  };
})(typeof window !== 'undefined' ? window : globalThis);
