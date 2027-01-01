(function (NS) {
  'use strict';

  // The plot, table and notes all use the same three samples of each line.
  const X = x => 42 + 158 * x;
  const Y = y => 178 - 30 * y;

  // Label the vertical gap at the final input and each rise over the first unit.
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
    return '';
  }

  function graph(rows, questions) {
    const grid = [0,1,2,3,4,5].map(y =>
      `<path d="M42 ${Y(y)}H358"/><text x="23" y="${Y(y)+5}">${y}</text>`).join('');
    const ticks = rows[0].map(({x}) =>
      `<path d="M${X(x)} 28V178"/><text x="${X(x)}" y="201">${x}</text>`).join('');
    const curves = rows.map((row,i) => {
      const points = row.map(p => X(p.x)+','+Y(p.y)).join(' ');
      const marks = row.map(({x,y},j) =>
        `<g transform="translate(${X(x)},${Y(y)})" data-beat="${i}-${j}">
          <circle class="sc-halo" r="12"/>
          ${i ? '<path d="M0 -7L7 0L0 7L-7 0Z"/>' : '<circle r="5.7"/>'}
        </g>`).join('');
      return `<g class="sc-line" data-line="${i}">
        <polyline points="${points}" ${i ? 'stroke-dasharray="8 6"' : ''}/>
        ${marks}
        <text x="382" y="${Y(row[2].y)+5}">${i ? 'ב׳' : 'א׳'}</text>
      </g>`;
    }).join('');
    return `<svg class="sc-graph" viewBox="0 0 424 210" dir="ltr" role="img"
      aria-label="שני ישרים בקלטים 0, 1 ו־2. כל ערכי הנקודות בטבלה.">
      <g class="sc-grid">${grid}${ticks}</g>
      <path class="sc-axes" d="M38 15L42 9L46 15M42 10V178H398M392 174L398 178L392 182"/>
      <text x="22" y="14">y</text><text x="412" y="183">x</text>
      <path class="sc-cursor" d="M0 16V184" visibility="hidden"/>
      ${questions.map(q => guide(q.guide, rows)).join('')}
      ${curves}
    </svg>`;
  }

  function renderExample(panel, spec, ctx, answers, save, next) {
    const rows = spec.lines.map(({presetId,params},i) => {
      const fn = NS.makePresetFn(presetId, params);
      return spec.inputs.map((x,j) => ({x, y:fn(x), line:i, index:j}));
    });
    const names = ['ישר א׳', 'ישר ב׳'];
    const icon = NS.Studio.icon;
    const players = spec.lines.map(({presetId,params},i) => {
      const equation = NS.formatPresetEquationHTML(presetId,params,i ? 'g' : 'f');
      return `<button type="button" class="sc-solo" data-line="${i}" aria-label="השמעת ${names[i]}">
        <span class="sc-icon">${icon('play')}</span><span>${names[i]}<bdi dir="ltr">${equation}</bdi></span>
      </button>`;
    }).join('');
    const cells = rows.map((row,i) =>
      `<tr data-line="${i}"><th scope="row" dir="rtl">${names[i]}</th>${row.map(({y},j) =>
        `<td data-beat="${i}-${j}">${y}</td>`).join('')}</tr>`).join('');
    panel.innerHTML = `
      <p class="sc-intro">${spec.intro}</p>
      <div class="activity-layout sc-layout">
        <div class="sc-player">
          <div class="sc-solos">${players}</div>
          ${graph(rows, spec.questions)}
          <div class="sc-transport">
            <button type="button" class="sc-both" aria-label="השמעת ישר א׳ ואז ישר ב׳"><span class="sc-icon">${icon('play')}</span>א׳ ואז ב׳</button>
            <span class="sc-status" role="status"></span>
          </div>
        </div>
        <section class="sc-questions sub-card" aria-label="השוואת גובה ושיפוע">
          <table dir="ltr" aria-label="ערכי הפונקציות בשלוש הפעימות">
            <thead><tr><th scope="col">x</th>${spec.inputs.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead>
            <tbody>${cells}</tbody>
          </table>
          ${spec.questions.map((q,i)=>`
            <div class="sc-question" role="group" aria-labelledby="sc-title-${i}">
              <h4 id="sc-title-${i}">${q.prompt}</h4>
              <div class="sc-answers">${(q.options || [...names, 'שווים']).map(s=>`<button type="button" aria-pressed="false">${s}</button>`).join('')}</div>
              <p role="status" class="sc-feedback"></p>
            </div>`).join('')}
          <div class="sc-end">
            <button type="button" class="btn-primary">${next.label} ${icon('left')}</button>
            <button type="button" class="sc-reset">${icon('replay')}ניסיון חוזר</button>
          </div>
        </section>
      </div>`;

    const status = panel.querySelector('.sc-status');
    const cursor = panel.querySelector('.sc-cursor');
    const buttons = [...panel.querySelectorAll('.sc-solo,.sc-both')];
    const solos = panel.querySelectorAll('.sc-solo');
    const sequences = [...rows, rows.flat()];
    let running = null;

    function clearHighlights() {
      panel.querySelectorAll('.sc-lit').forEach(el=>el.classList.remove('sc-lit'));
      cursor.setAttribute('visibility','hidden');
    }
    function markBeat({line,index,x,y}, audible) {
      clearHighlights();
      panel.querySelectorAll('[data-beat="'+line+'-'+index+'"]').forEach(el=>el.classList.add('sc-lit'));
      solos[line].classList.add('sc-lit');
      cursor.setAttribute('transform','translate('+X(x)+' 0)');
      cursor.setAttribute('visibility','visible');
      status.textContent = (audible ? names[line] : 'ללא שמע')+' · פעימה '+(index+1)+' · ⁦y = '+y+'⁩';
    }
    function resetPlayer() {
      clearHighlights();
      status.textContent = 'כל יחידה בגובה שווה לחצי טון';
      if (running) {
        running.querySelector('.sc-icon').innerHTML = icon('play');
        running.setAttribute('aria-label',running.dataset.label);
        running.classList.remove('sc-playing');
        running = null;
      }
    }
    resetPlayer();
    buttons.forEach((btn,i)=>{
      btn.dataset.label = btn.getAttribute('aria-label');
      btn.onclick = () => {
        const stop = btn === running;
        ctx.stopAllAudio();
        if (stop) return;
        running = btn;
        btn.classList.add('sc-playing');
        btn.setAttribute('aria-label','עצירת ההשמעה');
        btn.querySelector('.sc-icon').innerHTML = '<span class="sc-stop"></span>';
        NS.audio.playStepSequence(sequences[i], 0.72, markBeat, resetPlayer);
      };
    });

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
        ? {label:'לדוגמה הבאה', action:()=>select(i+1)}
        : {label:'להמשך החקר', action:finish};
      renderExample(view,examples[i],ctx,progress.responses[i],save,next);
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
