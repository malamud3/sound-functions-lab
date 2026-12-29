(function (NS) {
  'use strict';
  const $ = NS.UI.$;
  const paths = {
    moon:'M20.7 14a9.1 9.1 0 0 1-10.6-11A9.2 9.2 0 1 0 20.7 14Z',
    sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M19 5l-1.4 1.4M5 19l1.4-1.4M19 19l-1.4-1.4M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
    map:'M3 5.3 9 3l6 2.3 6-2.3v15.6l-6 2.3-6-2.3-6 2.3zM9 3v15.6M15 5.3v15.6',
    book:'M12 6Q8 3 2.5 4.5v14q5.5-1.5 9.5 1.5 4-3 9.5-1.5v-14Q16 3 12 6v14',
    pencil:'M4 15 15.8 3.2a2.4 2.4 0 0 1 3.4 0l1.6 1.6a2.4 2.4 0 0 1 0 3.4L9 20l-6 1 1-6ZM14 5l5 5M4 15l5 5',
    sliders:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
    target:'M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5m0 5 7-7m-3.1 3.1.4-3.8L20 1.8V5h3l-3 3Z',
    grid:'M8.5 3v18m7-18v18M3 8.5h18m-18 7h18',
    expand:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
    shrink:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
    replay:'M4 10a8.2 8.2 0 1 1 1.4 7M4 4v6h6',
    volume:'M3 9h4l5-4.5v15L7 15H3zM16 8.5a5.5 5.5 0 0 1 0 7M19 5.5a9.8 9.8 0 0 1 0 13',
    mute:'M3 9h4l5-4.5v15L7 15H3zM16 10l5 5m-5 0 5-5',
    play:'M6 4.9a1.1 1.1 0 0 1 1.7-.95l12 7.1a1.1 1.1 0 0 1 0 1.9l-12 7.1A1.1 1.1 0 0 1 6 19.1Z',
    pause:'M6 5h3v14H6zM15 5h3v14h-3z',
    left:'M19 12H5m6-6-6 6 6 6',right:'M5 12h14m-6-6 6 6-6 6',
    down:'m6 9 6 6 6-6',close:'M6 6l12 12M6 18 18 6',move:'M2 12h20M7 7l-5 5 5 5m10-10 5 5-5 5',
    check:'M4 12l5 5L20 6',
    films:'M4 7h16a1 1 0 0 1 1 1v12H3V8a1 1 0 0 1 1-1ZM6 4h12M10 11l5 3-5 3z',
    functions:'M3 17q5-21 9-5t9-5',
    sound:'M3 11v2m4-6v10m5-14v18m5-14v10m4-6v2',
    headset:'M3 14v-2a9 9 0 1 1 18 0v2M3 14q0-2 2-2h2a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H5q-2 0-2-2Zm18 0q0-2-2-2h-2a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2q2 0 2-2Z',
    idea:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zM9.8 21h4.4',
    lock:'M7 10V8a5 5 0 0 1 10 0v2M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM12 14v3',
    board:'M3 4h18a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm9 12v4m-5 0h10',
    eye:'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
    eyeOff:'M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C4 8.3 2 12 2 12s3.5 7 10 7a10.4 10.4 0 0 0 4.4-1'
  };
  function icon(name) {
    const fill = name === 'play' || name === 'pause' ? 'currentColor' : 'none';
    return '<svg aria-hidden="true" class="glyph" width="22" height="22" viewBox="0 0 24 24" fill="'+fill+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
  }
  function label(button, name, text, short) {
    button.innerHTML = icon(name) + (short ? '<span>'+short+'</span>' : '');
    button.title = text;
    button.setAttribute('aria-label', text);
  }

  // A stack of fine parametric strands. Draw only on resize, appearance or lesson change.
  function paintRibbon() {
    const c = $('ribbon'), box = c.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const dark = document.documentElement.dataset.theme === 'dark';
    const ctx = c.getContext('2d');
    const d = Math.max(2, Math.min(devicePixelRatio, 3));
    c.width = Math.ceil(box.width*d);
    c.height = Math.ceil(box.height*d);
    ctx.scale(c.width/840, c.height/204);
    const lesson = Number(c.dataset.lesson || 1);
    const offset = (lesson-1)*.33;
    const {sin,cos,PI,exp} = Math;
    const ramp = (colors) => {
      const g = ctx.createLinearGradient(0,0,840,0);
      colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
      return g;
    };
    const colors = [
      ['#27dce7','#00c7f3','#2764fe','#6641fb','#8b58ff','#d36aff','#fda9de'],
      ['#89edff','#56defa','#008cff','#5640ff','#9b32fa','#fb65d9','#ffbfdb'],
      ['#60eaff','#34ccff','#4059ff','#7257ff','#a744ff','#eb73e9','#ffb6eb']
    ];
    for (let k=0;k<3;k++) {
      const g = ramp(colors[k]);
      ctx.strokeStyle = g;
      ctx.lineWidth = k===0?.82:.92;
      const count = k===0?56:74;
      for (let j=0;j<count;j++) {
        const v = j/(count-1)-.5;
        ctx.globalAlpha = (dark?1.2:1)*(k===0?.19:k===1?.36:.57)*(.75+.25*cos(5*v));
        ctx.beginPath();
        for(let x=0;x<=840;x+=2){
          const u=x/840;
          const envelope = exp(-Math.pow((u-.44)*2.95,2));
          const t = 11.8*u-.35 + offset;
          let f;
          if(k===0) f=58*sin(t-.6+v*1.6) + 30*cos(15*u+v*1.8) + v*17;
          if(k===1) f=54*sin(t+2.5+v*.9) + 28*cos(16*u-1.2+v*1.5) + v*19;
          if(k===2) f=64*sin(t+v*.86)+18*sin(t*.67+2.+v*2)+v*21;
          const y=104+envelope*f+9*cos(19*u+v*2)+6*sin(u*8+k);
          if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
        }
        ctx.stroke();
      }
    }
  }

  function lesson(les,unit) {
    $('lessonEyebrow').textContent = unit.title.split(' · ')[0]+'   ·   '+unit.grade.split(' + ')[0];
    $('lessonIntro').textContent = les.subtitle;
    const guideBase = location.pathname.endsWith('/dist/sound-functions-lab-standalone.html') ? '../' : '';
    $('teacherGuide').href = guideBase + 'teacher-guide.html#l' + les.id;
    if($('ribbon').dataset.lesson !== String(les.id)){
      $('ribbon').dataset.lesson = String(les.id);
      paintRibbon();
    }
    $('btnCourseTab').setAttribute('aria-current','page');
    $('btnToggleFreeLab').removeAttribute('aria-current');
  }

  let grid = true;
  function initTeacherMode() {
    const btnTeacher = $('btnTeacherMode');
    const bar = $('teacherBar');
    const voiceRow = $('teacherVoiceRow');
    const btnReveal = $('btnTeacherReveal');
    const btnExit = $('btnExitTeacher');
    if (!btnTeacher || !bar) return;

    let boardPresetActive = false;
    let savedLessonId = 1;
    let savedStepIdx = 0;

    function clearPresetHighlights() {
      bar.querySelectorAll('.teacher-preset-btn').forEach(function (b) {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
    }

    function setRevealUI(hidden) {
      document.body.classList.toggle('teacher-hide-answers', !!hidden);
      if (!btnReveal) return;
      btnReveal.setAttribute('aria-pressed', String(!!hidden));
      btnReveal.innerHTML = icon(hidden ? 'eyeOff' : 'eye') + '<span>' + (hidden ? 'חשיפת תשובות לכיתה' : 'הסתרת תשובות לכיתה') + '</span>';
    }

    function resetTeacherBoardLayers() {
      const app = NS.CourseApp;
      if (!app) return;
      const cs = app.getState().step;
      cs.playMode = 'continuous';
      cs.layers.showSignZones = false;
      cs.layers.showSteps = false;
      cs.layers.showKeyPoints = false;
      cs.keyPoints = null;
      cs.predictionLocked = false;
    }

    function loadFourLinesVoice(voice, autoPlay) {
      const app = NS.CourseApp;
      if (!app) return;
      const lines = {
        pos: { fn: function (x) { return x + 1; }, color: '#a39aff', label: 'm > 0 · y = x + 1' },
        neg: { fn: function (x) { return -x + 2; }, color: '#38bdf8', label: 'm < 0 · y = −x + 2' },
        zero: { fn: function () { return 4; }, color: '#facc15', label: 'm = 0 · y = 4' }
      };
      const vLine = { x: 5, color: '#22c55e', label: 'x = 5 · אינו פונקציה' };

      if (voice === 'vert') {
        app.applyBoardPreset({
          lessonId: 2,
          stepIdx: 2,
          verticalLineX: 5,
          color: vLine.color,
          label: vLine.label,
          extraLines: [lines.pos, lines.neg, lines.zero]
        });
      } else {
        const presetMap = {
          pos: { presetId: 'linear_inc', params: { m: 1, b: 1 } },
          neg: { presetId: 'linear_dec', params: { m: -1, b: 2 } },
          zero: { presetId: 'constant', params: { c: 4 } }
        };
        const chosen = presetMap[voice] || presetMap.pos;
        const others = Object.keys(lines).filter(function (k) { return k !== voice; }).map(function (k) { return lines[k]; });
        app.applyBoardPreset({
          lessonId: 2,
          stepIdx: 2,
          presetId: chosen.presetId,
          params: chosen.params,
          extraLines: others,
          verticalLineX: undefined
        });
        app.getState().step.verticalLine = vLine;
      }

      resetTeacherBoardLayers();
      $('stageEqA').innerHTML = 'רביעיית הקווים על הלוח';
      $('stageEqB').style.display = 'block';
      $('stageEqB').innerHTML =
        '<span style="color:#a39aff">m &gt; 0</span> · ' +
        '<span style="color:#38bdf8">m &lt; 0</span> · ' +
        '<span style="color:#facc15">m = 0</span> · ' +
        '<span style="color:#22c55e">x = 5 (<bdi dir="rtl">אינו פונקציה</bdi>)</span>';

      if (voiceRow) {
        voiceRow.querySelectorAll('.teacher-voice-btn').forEach(function (vb) {
          const on = vb.dataset.voice === voice;
          vb.classList.toggle('active', on);
          vb.setAttribute('aria-pressed', String(on));
        });
      }
      if (autoPlay) {
        NS.audio.ensureContext();
        if (voice === 'vert') {
          NS.audio.playVerticalChord(5);
        } else {
          $('btnCoursePlay').click();
        }
      }
    }

    function applyBoard(boardId, triggerBtn) {
      const app = NS.CourseApp;
      if (!app) return;
      if (!boardPresetActive) {
        const stNow = app.getState();
        savedLessonId = stNow.lessonId;
        savedStepIdx = stNow.stepIdx;
      }
      clearPresetHighlights();
      if (triggerBtn) {
        triggerBtn.classList.add('active');
        triggerBtn.setAttribute('aria-pressed', 'true');
      }

      if (boardId === 'four_lines') {
        boardPresetActive = true;
        if (voiceRow) voiceRow.hidden = false;
        loadFourLinesVoice('pos', false);
      } else if (boardId === 'three_forms') {
        boardPresetActive = true;
        if (voiceRow) voiceRow.hidden = true;
        app.applyBoardPreset({
          lessonId: 2,
          stepIdx: 2,
          presetId: 'linear_inc',
          params: { m: 1, b: 2 },
          extraLines: [
            { fn: function (x) { return x; }, color: '#38bdf8', label: 'y = x (b = 0)', dashed: true },
            { fn: function () { return 3; }, color: '#facc15', label: 'y = 3 (m = 0)' }
          ],
          pinnedPoints: [
            { x: 0, y: 2, label: '(0, 2)', color: '#a39aff' },
            { x: 0, y: 0, label: '(0, 0)', color: '#38bdf8' },
            { x: 0, y: 3, label: '(0, 3)', color: '#facc15' }
          ]
        });
        resetTeacherBoardLayers();
        $('stageEqA').innerHTML = 'שלוש תבניות של ישר על הלוח';
        $('stageEqB').style.display = 'block';
        $('stageEqB').innerHTML =
          '<span style="color:#a39aff">y = mx + b (b ≠ 0)</span> · ' +
          '<span style="color:#38bdf8">y = mx</span> · ' +
          '<span style="color:#facc15">y = b</span>';
      } else if (boardId === 'symmetry') {
        boardPresetActive = false;
        if (voiceRow) voiceRow.hidden = true;
        app.goToLessonStep(5, 0);
      } else if (boardId === 'shift_left') {
        boardPresetActive = false;
        if (voiceRow) voiceRow.hidden = true;
        app.goToLessonStep(6, 0);
      }
      window.dispatchEvent(new Event('resize'));
    }

    function setTeacherMode(enabled) {
      document.body.classList.toggle('teacher-mode', enabled);
      btnTeacher.setAttribute('aria-pressed', String(enabled));
      bar.hidden = !enabled;
      if (enabled) {
        const courseView = $('courseView');
        if (courseView && !courseView.classList.contains('active')) {
          $('btnCourseTab').click();
        }
      } else {
        setRevealUI(false);
        clearPresetHighlights();
        if (voiceRow) voiceRow.hidden = true;
        if (boardPresetActive && NS.CourseApp) {
          boardPresetActive = false;
          NS.CourseApp.goToLessonStep(savedLessonId, savedStepIdx);
        }
      }
      setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 30);
    }

    btnTeacher.addEventListener('click', function () {
      setTeacherMode(!document.body.classList.contains('teacher-mode'));
    });
    if (btnExit) {
      btnExit.addEventListener('click', function () {
        setTeacherMode(false);
        btnTeacher.focus();
      });
    }
    if (btnReveal) {
      btnReveal.addEventListener('click', function () {
        setRevealUI(!document.body.classList.contains('teacher-hide-answers'));
      });
    }
    bar.querySelectorAll('.teacher-preset-btn').forEach(function (pb) {
      pb.addEventListener('click', function () {
        applyBoard(pb.dataset.board, pb);
      });
    });
    if (voiceRow) {
      voiceRow.querySelectorAll('.teacher-voice-btn').forEach(function (vb) {
        vb.addEventListener('click', function () {
          loadFourLinesVoice(vb.dataset.voice, true);
        });
      });
    }
    // Clear preset highlight when teacher navigates normally via step pills or map
    const stepPills = $('stepPills');
    if (stepPills) {
      stepPills.addEventListener('click', function (e) {
        if (e.target.closest('.step-node')) {
          boardPresetActive = false;
          clearPresetHighlights();
          if (voiceRow) voiceRow.hidden = true;
        }
      });
    }
    const mapGrid = $('mapUnitsGrid');
    if (mapGrid) {
      mapGrid.addEventListener('click', function (e) {
        if (e.target.closest('.map-lesson-btn')) {
          boardPresetActive = false;
          clearPresetHighlights();
          if (voiceRow) voiceRow.hidden = true;
        }
      });
    }
    ['btnPrevStep', 'btnNextStep'].forEach(function (navId) {
      const navBtn = $(navId);
      if (navBtn) {
        navBtn.addEventListener('click', function () {
          boardPresetActive = false;
          clearPresetHighlights();
          if (voiceRow) voiceRow.hidden = true;
        });
      }
    });
  }

  function init() {
    document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon));
    const screen=matchMedia('(max-width:710px)');
    const compactLab=()=>document.querySelector('.lab-options').open=!screen.matches;
    compactLab();
    screen.addEventListener('change',compactLab);
    const formula=$('stageEqA');
    new MutationObserver(()=>{
      const text=formula.textContent.trim();
      formula.dir=/^[א-ת]/.test(text)?'rtl':'ltr';
      const second=$('stageEqB');
      const combined=text+(second.style.display!=='none'?' '+second.textContent:'');
      $('courseCanvas').setAttribute('aria-label','גרף אינטראקטיבי · '+combined);
    }).observe(formula.parentElement,{childList:true,subtree:true,characterData:true});
    const ribbon = new ResizeObserver(paintRibbon);
    ribbon.observe($('ribbon'));
    const svg = $('timeWave');
    let path = '';
    for(let j=0;j<112;j++) {
      const t = j /111, env=.38+.62*Math.sin(t*Math.PI);
      const h=2+env*(5+4*Math.sin(39*t+1.3)+3*Math.cos(69*t)+3*Math.sin(213*t)+Math.cos(319*t));
      path+='M'+(j*5+2)+' '+(18-Math.abs(h)).toFixed(2)+'v'+(2*Math.abs(h)).toFixed(2);
    }
    svg.innerHTML='<defs><clipPath id="played"><rect id="timeFill" width="0" height="36"/></clipPath></defs><g stroke-width="3.1" stroke-linecap="round"><path stroke="#69728f" d="'+path+'"/><path stroke="#cec7ff" d="'+path+'" clip-path="url(#played)"/></g>';
    const volume = $('courseVolume'), audio = NS.audio;
    const pop = document.querySelector('.volume-box');
    function setOpen(yes) {
      pop.hidden = !yes;
      $('btnVolume').setAttribute('aria-expanded',String(yes));
    }
    function updateVolume(){
      const silent = audio.muted || !audio.volume;
      label($('btnVolume'),silent?'mute':'volume','עוצמת הקול');
      label($('btnMute'),silent?'mute':'volume',silent?'ביטול השתקה':'השתקה');
      volume.value = audio.muted ? 0 : audio.volume*100;
    }
    $('btnVolume').onclick=()=>{setOpen(pop.hidden); if(!pop.hidden)volume.focus()};
    $('btnMute').onclick=()=>{
      if(!audio.volume){audio.setVolume(.55);audio.setMuted(false)}else audio.setMuted(!audio.muted);
      updateVolume();
    };
    volume.oninput=()=>{audio.setMuted(false);audio.setVolume(Number(volume.value)/100);updateVolume()};
    document.addEventListener('pointerdown',e=>{if(!e.target.closest('.volume'))setOpen(false)});
    document.addEventListener('focusin',e=>{if(!e.target.closest('.volume'))setOpen(false)});
    $('btnGraphGrid').onclick=()=>{
      grid=!grid;
      label($('btnGraphGrid'),'grid',grid?'הסתרת רשת':'הצגת רשת');
      $('btnGraphGrid').setAttribute('aria-pressed',String(grid));
    };
    $('btnGraphFocus').onclick=()=>{
      const full=document.body.classList.toggle('graph-only');
      label($('btnGraphFocus'),full?'shrink':'expand',full?'חזרה לשיעור':'הגדלת הגרף');
      $('btnGraphFocus').setAttribute('aria-pressed',String(full));
      if(!full){
        const origin=document.querySelector('.iq-zoom[aria-expanded="true"]');
        if(origin) origin.removeAttribute('aria-expanded');
        (origin || $('btnGraphFocus')).focus();
      }
    };
    document.addEventListener('keydown',e=>{
      if(e.key!=='Escape')return;
      if(!pop.hidden){setOpen(false);$('btnVolume').focus()}
      else if(document.body.classList.contains('graph-only'))$('btnGraphFocus').click();
    });
    updateVolume();
    initTeacherMode();
  }

  function setTime(ratio) {
    const t=Math.max(0,Math.min(1,ratio));
    const width=(560*t).toFixed(1);
    if($('timeFill').getAttribute('width')===width)return;
    $('timeFill').setAttribute('width',width);
    $('timeNow').textContent='0:0'+Math.round(t*4.8);
  }
  NS.Studio={icon,label,init,lesson,paintRibbon,setTime,get grid(){return grid}};
})(window.SoundMath);
