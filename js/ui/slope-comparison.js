(function (NS) {
  'use strict';

  // The plot, table and notes all use the same three samples of each line.
  const X = x => 42 + 158 * x;
  const Y = y => 178 - 30 * y;

  const signed = value => NS.formatSignedLTR(value, 0);

  // Overlay the relevant comparison only after a correct response.
  function guide(type, rows) {
    if (type === 'gap') {
      const [a,b] = rows.map(row => row.at(-1));
      const x = X(a.x) + 13;
      const top = Y(b.y), bottom = Y(a.y);
      return `<g class="sc-guide" data-guide="gap" visibility="hidden">
        <path d="M${x-5} ${top}h5V${bottom}h-5"/>
        <text x="${x+14}" y="${(top+bottom)/2+5}">${b.y-a.y}</text>
      </g>`;
    }
    if (type === 'rise') {
      return `<g class="sc-guide" data-guide="rise" visibility="hidden">
        ${rows.map(([a,b]) => `<path stroke-dasharray="4 3" d="M${X(a.x)} ${Y(a.y)}H${X(b.x)}V${Y(b.y)}"/>
          <text x="${X(b.x)+22}" y="${Y(a.y)-5}">+${b.y-a.y}</text>`).join('')}
      </g>`;
    }
    if (type === 'drop') {
      // Use opposite corners of the two slope triangles at their shared starting point.
      return `<g class="sc-guide" data-guide="drop" visibility="hidden">
        ${rows.map(([a,b],i) => {
          const corner = i ? X(b.x) : X(a.x);
          return `<path stroke-dasharray="4 3" d="M${X(a.x)} ${Y(a.y)}H${corner}V${Y(b.y)}H${X(b.x)}"/>
            <text x="${corner+22}" y="${(Y(a.y)+Y(b.y))/2+5}">${signed(b.y-a.y)}</text>`;
        }).join('')}
      </g>`;
    }
    return '';
  }

  function numberLine(lines) {
    const slopes = lines.map(line => line.params.m);
    const ticks = [-4,-3,-2,-1,0].map((m,i) => {
      const line = slopes.indexOf(m);
      const marker = line < 0 ? '<path d="M0 -4V4" stroke="currentColor"/>' :
        line === 0 ? '<circle r="5"/>' : '<path d="M0 -6L6 0L0 6L-6 0Z"/>';
      return `<g data-line="${line}" transform="translate(${24+i*59},12)">
        ${marker}<text y="25">${signed(m)}</text>
      </g>`;
    }).join('');
    return `<svg class="sc-number-line" dir="ltr" viewBox="0 0 292 44" role="img"
      aria-label="ציר המספרים משמאל לימין. מינוס ארבע, מינוס שלוש, מינוס שתיים, מינוס אחת, אפס.">
      <path d="M6 12H285M279 7L285 12L279 17" fill="none" stroke="currentColor" stroke-width="1.5"/>
      ${ticks}
    </svg>`;
  }

  function graph(rows, questions) {
    const minY = Math.min(0, ...rows.flat().map(point => point.y));
    const bottom = Y(minY);
    const grid = Array.from({length:6-minY}, (_,i) => minY+i).map(y =>
      `<path d="M42 ${Y(y)}H358"/><text x="20" y="${Y(y)+5}">${signed(y)}</text>`).join('');
    const ticks = rows[0].map(({x}) =>
      `<path d="M${X(x)} 28V${bottom}"/><text x="${X(x)}" y="${bottom+23}">${x}</text>`).join('');
    const sharedStart = rows[0][0].y === rows[1]?.[0].y;
    const curves = rows.map((row,i) => {
      const points = row.map(p => X(p.x)+','+Y(p.y)).join(' ');
      const marks = row.map(({x,y},j) =>
        `<g transform="translate(${X(x)},${Y(y)})" data-beat="${i}-${j}">
          <circle class="sc-halo" r="12"/>
          ${i ? '<path d="M0 -7L7 0L0 7L-7 0Z"/>' : '<circle r="'+(sharedStart && j===0 ? 9 : 5.7)+'"/>'}
        </g>`).join('');
      return `<g class="sc-line" data-line="${i}">
        <polyline points="${points}" ${i ? 'stroke-dasharray="8 6"' : ''}/>
        ${marks}
        <text x="382" y="${Y(row[2].y)+(row[2].y===0 ? -9 : 5)}">${i ? 'ב׳' : 'א׳'}</text>
      </g>`;
    }).join('');
    return `<svg class="sc-graph${minY < 0 ? ' sc-signed' : ''}" viewBox="0 0 424 ${bottom+32}" dir="ltr" role="img"
      aria-label="${rows.length===1 ? 'ישר א׳ בלבד' : 'שני ישרים'} בקלטים 0, 1 ו־2. ערכי הנקודות בטבלה.">
      <g class="sc-grid">${grid}${ticks}</g>
      <path class="sc-axes" d="M38 15L42 9L46 15M42 10V${bottom}M42 178H398M392 174L398 178L392 182"/>
      <text x="22" y="14">y</text><text x="412" y="183">x</text>
      <path class="sc-cursor" d="M0 16V${bottom+6}" visibility="hidden"/>
      ${questions.map(q => guide(q.guide, rows)).join('')}
      ${curves}
    </svg>`;
  }

  function samples(lines, inputs) {
    return lines.map(({presetId,params},i) => {
      const fn = NS.makePresetFn(presetId, params);
      return inputs.map((x,j) => ({x, y:fn(x), line:i, index:j}));
    });
  }

  const names = ['ישר א׳', 'ישר ב׳'];
  const icon = name=>NS.Studio.icon(name);

  function soloButtons(lines) {
    return lines.map(({presetId,params},i) => {
      const equation = NS.formatPresetEquationHTML(presetId,params,i ? 'g' : 'f');
      return `<button type="button" class="sc-solo" data-line="${i}" aria-describedby="sc-equation-${i}" aria-label="השמעת ${names[i]}">
        <span class="sc-icon">${icon('play')}</span><span>${names[i]}<bdi id="sc-equation-${i}" dir="ltr">${equation}</bdi></span>
      </button>`;
    }).join('');
  }

  function sampleTable(inputs,rows,reveal=true) {
    const cells = rows.map((row,i) =>
      `<tr data-line="${i}"><th scope="row" dir="rtl">${names[i]}</th>${row.map(({y},j) =>
        `<td data-beat="${i}-${j}">${i===1 && !reveal ? '?' : signed(y)}</td>`).join('')}</tr>`).join('');
    return `<table dir="ltr" aria-label="ערכי הפונקציות בשלוש הפעימות">
      <thead><tr><th scope="col">x</th>${inputs.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead>
      <tbody>${cells}</tbody>
    </table>`;
  }

  function questionMarkup(spec) {
    return spec.questions.map((q,i)=>`
      <div class="sc-question" role="group" aria-labelledby="sc-title-${i}">
        <h4 id="sc-title-${i}">${q.prompt}</h4>
        ${q.clarify ? '<p class="sc-clarify">'+q.clarify+'</p>' : ''}
        <div class="sc-answers">${(q.options || [...names, 'שווים']).map(s=>`<button type="button" aria-pressed="false">${s}</button>`).join('')}</div>
        <p role="status" class="sc-feedback"></p>
        ${q.numberLine ? numberLine(spec.lines) : ''}
      </div>`).join('');
  }

  function bindPlayer(panel, ctx, rows, onPlayback) {
    const status = panel.querySelector('.sc-status');
    const buttons = [...panel.querySelectorAll('.sc-solo,.sc-both')];
    const idleMessage = status.textContent || 'כל יחידה בגובה שווה לחצי טון';
    const solos = panel.querySelectorAll('.sc-solo');
    const sequences = [...rows, rows.flat()];
    let running = null;

    function clearHighlights() {
      panel.querySelectorAll('.sc-lit').forEach(el=>el.classList.remove('sc-lit'));
      panel.querySelector('.sc-cursor').setAttribute('visibility','hidden');
    }
    function markBeat({line,index,x,y}, audible) {
      clearHighlights();
      panel.querySelectorAll('[data-beat="'+line+'-'+index+'"]').forEach(el=>el.classList.add('sc-lit'));
      solos[line].classList.add('sc-lit');
      const cursor = panel.querySelector('.sc-cursor');
      cursor.setAttribute('transform','translate('+X(x)+' 0)');
      cursor.setAttribute('visibility','visible');
      status.textContent = (audible ? names[line] : 'ללא שמע')+' · פעימה '+(index+1)+' · ⁦y = '+signed(y)+'⁩';
    }
    function resetPlayer(completed) {
      clearHighlights();
      status.textContent = idleMessage;
      if (running) {
        const caption = running.querySelector('.sc-caption');
        if (caption) caption.textContent = running.dataset.label;
        running.querySelector('.sc-icon').innerHTML = icon('play');
        running.setAttribute('aria-label',running.dataset.label);
        running.classList.remove('sc-playing');
        running = null;
        onPlayback?.(false,completed);
      }
    }
    resetPlayer();
    buttons.forEach((btn,i)=>{
      btn.dataset.label = btn.getAttribute('aria-label');
      btn.onclick = () => {
        if (btn.disabled) return;
        const stop = btn === running;
        ctx.stopAllAudio();
        if (stop) return;
        running = btn;
        onPlayback?.(true,false);
        btn.classList.add('sc-playing');
        const caption = btn.querySelector('.sc-caption');
        if (caption) caption.textContent = 'עצירת ההשמעה';
        btn.setAttribute('aria-label','עצירת ההשמעה');
        btn.querySelector('.sc-icon').innerHTML = '<span class="sc-stop"></span>';
        NS.audio.playStepSequence(sequences[i], 0.72, markBeat, resetPlayer);
      };
    });
    return buttons;
  }

  function renderExample(panel, spec, ctx, answers, save, next) {
    const rows = samples(spec.lines,spec.inputs);
    panel.innerHTML = `
      <p class="sc-intro">${spec.intro}</p>
      <div class="activity-layout sc-layout">
        <div class="sc-player">
          <div class="sc-solos">${soloButtons(spec.lines)}</div>
          ${graph(rows, spec.questions)}
          <div class="sc-transport">
            <button type="button" class="sc-both" aria-label="השמעת ישר א׳ ואז ישר ב׳"><span class="sc-icon">${icon('play')}</span>א׳ ואז ב׳</button>
            <span class="sc-status" role="status"></span>
          </div>
        </div>
        <section class="sc-questions sub-card" aria-label="השוואת גובה ושיפוע">
          ${sampleTable(spec.inputs,rows)}
          ${questionMarkup(spec)}
          <div class="sc-end">
            <button type="button" class="btn-primary">${next.label} ${icon('left')}</button>
            <button type="button" class="sc-reset">${icon('replay')}ניסיון חוזר</button>
          </div>
        </section>
      </div>`;

    const buttons = bindPlayer(panel,ctx,rows);

    const questions = [...panel.querySelectorAll('.sc-question')];
    function showAnswer(index, choice) {
      const question = questions[index];
      const q = spec.questions[index];
      const feedback = question.querySelector('.sc-feedback');
      const correct = choice === q.correct;
      if (q.guide) {
        panel.querySelector('[data-guide="'+q.guide+'"]').setAttribute('visibility',correct ? 'visible' : 'hidden');
      }
      question.querySelectorAll('button').forEach((btn,j)=>{
        btn.setAttribute('aria-pressed', String(j===choice));
      });
      feedback.classList.toggle('sc-correct',correct);
      feedback.textContent = choice===null ? '' : correct ? 'נכון. '+q.explanation : q.hint;
    }
    questions.forEach((question,i)=>{
      showAnswer(i,answers[i]);
      question.querySelectorAll('button').forEach((btn,j)=>{
        btn.onclick = () => {
          answers[i] = j;
          showAnswer(i,j);
          save();
        };
      });
    });
    panel.querySelector('.sc-reset').onclick = () => {
      ctx.stopAllAudio();
      answers.fill(null);
      questions.forEach((_,i)=>showAnswer(i,null));
      save();
      buttons[0].focus();
    };
    panel.querySelector('.sc-end .btn-primary').onclick = next.action;
  }

  function renderPrediction(panel, spec, ctx, state, save, next) {
    const {key,value,guesses} = state;
    const other = key==='b' ? 'm' : 'b';
    const {original} = spec.prediction;
    // Each trial starts from the same reference, including when switching parameters.
    const changed = {...original,[key]:value};
    const lines = [original,changed].map(params=>({presetId:'linear',params}));
    const rows = samples(lines,spec.inputs);
    panel.innerHTML = `
      <p class="sc-intro">${spec.intro}</p>
      <div class="activity-layout sc-layout sc-prediction">
        <div class="sc-player">
          <div class="sc-solos">${soloButtons(lines)}</div>
          <div class="sc-plot"></div>
          <div class="sc-readings"></div>
          <div class="sc-status" role="status">בכל פעימה מתקדמים יחידה אחת ימינה. כל יחידת גובה היא חצי טון.</div>
        </div>
        <section class="sc-questions sub-card" aria-label="חיזוי לפני ההאזנה">
          <div class="sc-settings">
            <div class="sc-modes" role="group" aria-label="מה משנים בישר ב׳?">
              <button type="button" data-key="b" aria-pressed="${key==='b'}">שינוי <bdi>b</bdi> בלבד</button>
              <button type="button" data-key="m" aria-pressed="${key==='m'}">שינוי <bdi>m</bdi> בלבד</button>
            </div>
            <div class="sc-change">
              <span>בחרו ערך חדש ל־<bdi>${key}</bdi></span>
              <span>${icon('lock')}<bdi dir="ltr">${other} = ${signed(original[other])}</bdi> קבוע</span>
            </div>
            <div class="sc-values" dir="ltr" role="group" aria-label="בחירת ערך ל־${key}">
              ${spec.prediction[key].map(n=>`<button type="button" data-value="${n}" aria-pressed="${value===n}" aria-label="${key} = ${signed(n)}">${signed(n)}</button>`).join('')}
            </div>
            <p class="sc-transition" role="status">בישר ב׳ <bdi dir="ltr">${key}</bdi> השתנה מ־<bdi dir="ltr">${signed(original[key])}</bdi> ל־<bdi dir="ltr">${signed(value)}</bdi>.</p>
          </div>
          ${questionMarkup(spec)}
          <div class="sc-submit">
            <p class="sc-instruction" role="status" id="sc-instruction"></p>
            <button type="button" class="sc-both btn-primary" aria-describedby="sc-instruction">
              <span class="sc-icon"></span><span class="sc-caption"></span>
            </button>
          </div>
          <div class="sc-end">
            <button type="button" class="sc-reset">${icon('replay')}ניסיון חוזר</button>
            <button type="button" class="sc-another">נסו לשנות את <bdi>${other}</bdi></button>
            <button type="button" class="sc-next">${next.label} ${icon('left')}</button>
          </div>
        </section>
      </div>`;

    const find = selector=>panel.querySelector(selector);
    const both = find('.sc-both');
    const questions = [...panel.querySelectorAll('.sc-question')];
    const solos = panel.querySelectorAll('.sc-solo');
    function changeTrial(param, n) {
      ctx.stopAllAudio();
      Object.assign(state,{key:param,value:n,guesses:[null,null],checked:false});
      save();
      renderPrediction(panel,spec,ctx,state,save,next);
      find(param===key ? '[data-value="'+n+'"]' : '[data-key="'+param+'"]').focus();
    }
    panel.querySelectorAll('[data-key]').forEach(btn=>{
      const param = btn.dataset.key;
      btn.onclick = ()=>{if (param!==key) changeTrial(param,spec.prediction[param].at(-1));};
    });
    panel.querySelectorAll('[data-value]').forEach(btn=>{
      const n = Number(btn.dataset.value);
      btn.onclick = ()=>{if (n!==value) changeTrial(key,n);};
    });
    find('.sc-another').onclick = ()=>changeTrial(other,spec.prediction[other].at(-1));
    find('.sc-reset').onclick = ()=>changeTrial(key,value);
    find('.sc-next').onclick = next.action;

    questions.forEach((question,i)=>{
      question.querySelectorAll('button').forEach((btn,j)=>{
        btn.onclick = ()=>{
          guesses[i] = j;
          update(false);
          save();
        };
      });
    });

    function drawPlot(reveal) {
      find('.sc-plot').innerHTML = graph(reveal ? rows : rows.slice(0,1),[]);
      find('.sc-readings').innerHTML = sampleTable(spec.inputs,rows,reveal);
    }
    function update(playing) {
      const missing = guesses.filter(choice=>choice===null).length;
      const locked = playing || state.checked;
      questions.forEach((question,i)=>{
        question.querySelectorAll('button').forEach((btn,j)=>{
          btn.setAttribute('aria-pressed',String(guesses[i]===j));
          btn.disabled = locked;
        });
      });
      solos.forEach(btn=>{
        btn.disabled = !state.checked;
        btn.querySelector('.sc-icon').innerHTML = icon(state.checked?'play':'lock');
      });
      both.disabled = missing>0;
      const label = state.checked ? 'השמעה חוזרת' : 'האזינו ובדקו';
      both.dataset.label = label;
      both.setAttribute('aria-label',label);
      both.querySelector('.sc-caption').textContent = label;
      both.querySelector('.sc-icon').innerHTML = icon(missing?'lock':'play');
      find('.sc-reset').hidden = !state.checked;
      find('.sc-another').hidden = !state.checked;
      find('.sc-instruction').textContent = state.checked ? 'אפשר להאזין לכל ישר בנפרד או לבחור ערך חדש.' :
        missing===2 ? 'בחרו תשובה לכל שאלה כדי לפתוח את ההשמעה.' :
        missing===1 ? 'נותרה עוד השערה אחת לפני ההאזנה.' : 'האזינו לישר א׳ ואחריו לישר ב׳.';
    }
    function showFeedback() {
      spec.prediction.feedback(changed,original).forEach(({correct,text},i)=>{
        const feedback = questions[i].querySelector('.sc-feedback');
        const matched = guesses[i]===correct;
        feedback.classList.toggle('sc-correct',matched);
        feedback.textContent = (matched?'חזיתם נכון. ':'בדקו שוב. ')+text;
      });
    }
    drawPlot(state.checked);
    update(false);
    if (state.checked) showFeedback();
    bindPlayer(panel,ctx,rows,(playing,completed)=>{
      if (state.checked) return;
      if (completed) {
        state.checked = true;
        showFeedback();
        save();
      }
      if (!completed) drawPlot(playing);
      update(playing);
    });
  }

  NS.mountSlopeComparison = function (examples, ctx, progress, save) {
    const panel = document.createElement('details');
    const query = new URLSearchParams(location.hash.slice(1));
    const linked = Number(query.get('compare')) - 1;
    if (examples[linked]) progress.selected = linked;
    panel.open = !progress.collapsed || !!examples[linked];
    panel.className = 'slope-compare';
    panel.innerHTML = `
      <summary>${NS.Studio.icon('headset')}<span>שני ישרים, שלוש פעימות</span>${NS.Studio.icon('down')}</summary>
      <div class="sc-switch" role="group" aria-label="בחירת דוגמה">
        ${examples.map((spec,i)=>`<button type="button" aria-controls="sc-example">
          <span>${i+1}</span>${spec.label}
        </button>`).join('')}
      </div>
      <div id="sc-example"></div>`;
    NS.UI.$('inquiryIntro').append(panel);
    const controls = [...panel.querySelectorAll('.sc-switch button')];
    const view = panel.querySelector('#sc-example');
    function finish() {
      ctx.stopAllAudio();
      panel.open = false;
      const title = NS.UI.$('stepHeading');
      title.tabIndex = -1;
      title.focus({preventScroll:true});
      title.scrollIntoView({block:'start'});
    }
    function show(i) {
      controls.forEach((btn,j) => btn.setAttribute('aria-pressed',String(j === i)));
      const next = examples[i+1]
        ? {label:examples[i+1].prediction?'לשלב החיזוי':'לדוגמה הבאה', action:()=>select(i+1)}
        : {label:'להמשך החקר', action:finish};
      const render = examples[i].prediction ? renderPrediction : renderExample;
      render(view,examples[i],ctx,progress.responses[i],save,next);
    }
    function select(i) {
      if (i === progress.selected) return;
      ctx.stopAllAudio();
      progress.selected = i;
      save();
      if (query.has('compare')) {
        query.set('compare',String(i+1));
        history.replaceState(history.state, '', '#'+query);
      }
      show(i);
      controls[i].focus({preventScroll:true});
      if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView({block:'start'});
    }
    controls.forEach((btn,i)=>{btn.onclick=()=>select(i);});
    panel.ontoggle = () => {
      if (!panel.isConnected) return;
      if (!panel.open && panel.querySelector('.sc-playing')) ctx.stopAllAudio();
      if (progress.collapsed === !panel.open) return;
      progress.collapsed = !panel.open;
      save();
    };
    show(progress.selected);
  };
})(window.SoundMath);
