(function(root) {
  'use strict';
  const NS=root.SoundMath;
  const $=NS.UI.$;
  const fmt=n=>NS.formatSignedLTR(n,2);
  const math=text=>text.replace(/@([^@]+)@/g,'\u2066$1\u2069');
  function node(tag,cls,text) {
    const el=document.createElement(tag);
    if(cls) el.className=cls;
    if(text) el.textContent=math(text);
    return el;
  }
  function button(cls,text,action) {
    const el=node('button',cls,text);
    el.type='button';
    el.onclick=action;
    return el;
  }
  function reply() {
    const el=node('p','iq-feedback');
    el.setAttribute('role','status');
    return el;
  }
  function answerInput(label) {
    const field=node('input','build-num-input');
    field.type='text';
    field.autocomplete='off';
    field.dir='ltr';
    field.maxLength=16;
    field.placeholder='?';
    field.setAttribute('aria-label',math(label));
    return field;
  }

  NS.renderInquiry=function(st,ctrl,ctx) {
    const id=st.inquiryId;
    const spec=NS.Inquiries.investigations[id];
    const task=spec.application;
    const cs=ctx.step;
    const values=spec.values;
    const trial=value=>NS.Inquiries.trial(st,value);
    const [min,max,step]=spec.range;
    const inRange=v=>Number.isFinite(v) && v>=min && v<=max && Number.isInteger((v-min)/step);
    const saved=ctx.inquiryProgress[id] || {};
    const comparison=spec.comparisons && {
      collapsed:saved.comparison?.collapsed===true && saved.comparison.responses?.length===spec.comparisons.length,
      selected:Number.isInteger(saved.comparison?.selected) && spec.comparisons[saved.comparison.selected]
        ? saved.comparison.selected : 0,
      responses:spec.comparisons.map((example,index)=>{
        // Before the parallel-lines activity, only the first pair had saved answers.
        const previous=saved.comparison?.responses?.[index] ?? (index===0?saved.comparison?.answers:null);
        const restore=choices=>example.questions.map((q,i)=>{
          const choice=choices?.[i];
          return Number.isInteger(choice) && choice>=0 && choice<(q.options?.length ?? 3) ? choice : null;
        });
        if(example.transfer) {
          const draft=(s,n)=>typeof s==='string' ? s.slice(0,n) : '';
          return {
            choice:restore([previous?.choice])[0],
            fields:Array.from({length:4},(_,i)=>draft(previous?.fields?.[i],16)),
            reason:draft(previous?.reason,300),
            checked:previous?.checked===true
          };
        }
        if(!example.prediction) return restore(previous);
        const key=previous?.key==='m'?'m':'b';
        const values=example.prediction[key];
        const valid=values.includes(previous?.value);
        const guesses=restore(valid ? previous.guesses : null);
        return {key,value:valid ? previous.value : values.at(-1),guesses,
          checked:previous?.checked===true && !guesses.includes(null)};
      })
    };
    let guess=Number.isInteger(saved.guess) && spec.guesses[saved.guess] ? saved.guess : null;
    let value=inRange(saved.value) ? saved.value : values[0];
    const done=new Set([values[0]]);
    if(guess!==null && Array.isArray(saved.done)) {
      saved.done.forEach(v=>{if(inRange(v)) done.add(v);});
    }
    let explained=values.every(v=>done.has(v)) && saved.explained===true;
    let applied=explained && saved.applied===true;
    let note=typeof saved.note==='string' ? saved.note.slice(0,300) : '';
    const pending=()=>values.find(v=>!done.has(v));
    const unlocked=()=>guess===null?0:!explained?(pending()===undefined?2:1):3;
    let phase=Number.isInteger(saved.phase) && saved.phase>=0 ? Math.min(saved.phase,unlocked()) : unlocked();
    const drafts=new Map();
    const attempts=new Map();
    const finalDraft=['',''];
    const card=node('section','sub-card iq-card');
    card.setAttribute('aria-label','חקר מונחה');
    ctrl.append(card);
    $('btnCourseReset').style.display='inline-flex';
    const pitchMode=spec.key==='c' && st.presetId==='constant';
    if(pitchMode) {
      const picker=$('linePitchSelect');
      picker.replaceChildren();
      for(let v=max;v>=min;v-=step) {
        const label=NS.UI.pitchLabel(v,cs.scaleMode,true);
        const hz=NS.yToFrequency(v,cs.scaleMode).toFixed(2);
        const text=label+' · '+math('@'+hz+' Hz@');
        picker.add(new Option(text,String(v)));
      }
      $('linePitch').hidden=false;
      picker.onchange=()=>cs.selectLinePitch(Number(picker.value));
      $('linePitchHome').onclick=()=>cs.selectLinePitch(0);
      cs.selectLinePitch=v=>{
        if(!inRange(v)) return;
        if(phase===1) choose(v);
        else {
          value=v;
          if(phase===3 && applied) {
            phase=1;
            draw(false);
          } else {
            showGraph(trial(v));
            save();
          }
        }
        preview(v);
      };
    }
    function preview(v) {
      NS.audio.playStepNote(v,0,{duration:0.34,linePreview:true,forceScaleMode:cs.scaleMode});
    }

    function save() {
      ctx.inquiryProgress[id]={phase,guess,done:[...done],value,explained,note,applied,comparison};
      ctx.saveInquiry();
    }
    function showGraph(data) {
      ctx.stopAllAudio();
      const {plot,second,points}=data;
      const fn=p=>NS.makePresetFn(p.presetId,p.params);
      const equation=(p,name)=>NS.formatPresetEquationHTML(p.presetId,p.params,name);
      const x=points[0];
      Object.assign(cs,{fnA:fn(plot),fnB:second?fn(second):null,presetId:plot.presetId,params:plot.params,
        keyPoints:null,intersections:[],pinnedPoints:[],activePianoY:null,pianoHits:[],
        currentX:x,displayX:x,traced:false,revealed:true});
      $('coursePianoStatus').style.display='none';
      if(pitchMode) {
        cs.activePianoY=plot.params.c;
        $('linePitchSelect').value=String(plot.params.c);
      }
      $('stageEqA').innerHTML=equation(plot,'f');
      $('stageEqB').style.display=second?'block':'none';
      if(second) $('stageEqB').innerHTML=equation(second,'g');
      if(phase>0) {
        const mark=(x,y,color)=>cs.pinnedPoints.push({x,y,color,label:'('+fmt(x)+', '+fmt(y)+')'});
        for(const pos of points) {
          mark(pos,cs.fnA(pos),'#b8abff');
          if(cs.fnB && cs.fnB(pos)!==cs.fnA(pos)) mark(pos,cs.fnB(pos),'#5ee5ef');
        }
      }
      if(phase>=2 && cs.fnB) cs.intersections=NS.findIntersections(cs.fnA,cs.fnB,-6,6);
      if(phase>=2 && !cs.fnB && plot.presetId==='quadratic' && plot.params.a!==0) cs.keyPoints=NS.findKeyPoints(cs.fnA,-6,6);
      ctx.updateReadout(x);
      ctx.syncPlayLabels();
    }
    function go(next) {
      if(next>unlocked()) return;
      if(next===1 && phase===0 && done.has(value) && pending()!==undefined) value=pending();
      phase=next;
      save();
      draw(true);
    }
    function choices(labels,select,selected) {
      const list=node('div','iq-choices');
      const buttons=labels.map((label,i)=>{
        const b=button('choice-btn','',()=>select(i,buttons));
        b.append(node('span','choice-key',String.fromCharCode(1488+i)),node('span','',label));
        b.setAttribute('aria-pressed',String(i===selected));
        b.classList.toggle('poe-selected',i===selected);
        list.append(b);
        return b;
      });
      return list;
    }
    function highlight(buttons,i) {
      buttons.forEach((b,j)=>{
        b.setAttribute('aria-pressed',String(j===i));
        b.classList.toggle('poe-selected',j===i);
      });
    }
    function predict() {
      card.append(node('h4','question',spec.question),
        node('p','iq-muted','בחרו השערה. היא תישמר להשוואה עם התוצאות, ללא ציון.'));
      let selection=guess;
      const begin=button('btn-primary iq-begin','לניסוי ולבדיקת ההשערה',()=>{
        guess=selection;
        go(1);
      });
      begin.disabled=guess===null;
      const list=choices(spec.guesses,(i,buttons)=>{
        selection=i;
        highlight(buttons,i);
        begin.disabled=false;
      },selection);
      if(guess!==null) list.querySelectorAll('button').forEach(b=>b.disabled=true);
      card.append(list,begin);
    }

    function selectRow(v) {
      if(pitchMode) cs.selectLinePitch(v);
      else choose(v);
    }
    function journal(active) {
      const table=node('table','iq-table');
      table.dir='ltr';
      const caption=table.createCaption();
      caption.dir='rtl';
      caption.textContent=active?'בחרו שורה, או נסו ערך משלכם במחוון':'מחברת הניסוי';
      const head=table.createTHead().insertRow();
      spec.columns.forEach(text=>{
        const th=node('th','',text);
        th.scope='col';
        head.append(th);
      });
      const body=table.createTBody();
      const ordered=new Set([...values,...done]);
      if(active) ordered.add(value);
      for(const v of ordered) {
        const row=body.insertRow();
        const isSelected=active && value===v;
        const known=done.has(v);
        row.classList.toggle('iq-selected',isSelected);
        const first=node('th');
        first.scope='row';
        if(active) {
          const pick=button('iq-pick',fmt(v),()=>selectRow(v));
          pick.dataset.value=String(v);
          pick.setAttribute('aria-pressed',String(isSelected));
          pick.setAttribute('aria-label',math('@'+spec.symbol+' = '+fmt(v)+'@ · '+(known?'נרשם':'לבדיקה')));
          row.onclick=e=>{if(!pick.contains(e.target)) selectRow(v)};
          first.append(pick);
        } else first.textContent=fmt(v);
        row.append(first);
        const data=trial(v).row;
        data.forEach((n,i)=>{
          const last=i===data.length-1;
          const cell=row.insertCell();
          cell.textContent=known || (isSelected && !last) ? fmt(n) : last?'?':'·';
          if(last && known) cell.className='iq-result';
        });
      }
      return table;
    }

    // Compare only the marked points. Moving to another row cancels the pending note.
    function listen() {
      ctx.stopAllAudio();
      const [first,second]=spec.points(value);
      function sound(x,fn,voice) {
        const y=fn(x);
        cs.currentX=x;
        cs.displayX=x;
        ctx.updateReadout(x);
        if(NS.viewportGainFactor(y)>0) {
          NS.audio.playStepNote(y,x,{duration:0.4,voice});
          ctx.renderer.addRipple(x,y,voice?'#5ee5ef':'#b8abff');
        }
      }
      sound(first,cs.fnA,0);
      if(cs.fnB || second!==undefined) {
        cs.symTimer=setTimeout(()=>{
          cs.symTimer=null;
          sound(second===undefined?first:second,cs.fnB || cs.fnA,cs.fnB?1:0);
        },500);
      }
    }

    function choose(v) {
      value=v;
      save();
      const selected=trial(value);
      showGraph(selected);
      const slider=card.querySelector('input[type=range]');
      slider.value=String(value);
      slider.style.setProperty('--amount',100*(value-min)/(max-min)+'%');
      card.querySelector('output').textContent=spec.symbol+' = '+fmt(value);
      const focus=document.activeElement;
      const table=card.querySelector('.iq-table');
      const replaceFocus=table && table.contains(focus);
      table.replaceWith(journal(true));
      if(replaceFocus) card.querySelector('.iq-pick[aria-pressed=true]').focus({preventScroll:true});
      const area=card.querySelector('.iq-trial');
      area.replaceChildren();
      const outside=card.querySelector('.iq-outside');
      outside.hidden=!cs.pinnedPoints.some(p=>Math.abs(p.y)>6);
      const next=pending();
      const data=selected.row;
      if(!values.includes(value)) area.append(node('p','iq-muted','ניסוי משלכם · תוכלו להוסיף את המדידה למחברת או לחזור לשורות הנתונות.'));
      if(done.has(value)) {
        area.append(node('p','iq-confirm',value===values[0]?spec.model:
          '✓ נרשם במחברת. עבור @'+spec.symbol+' = '+fmt(value)+'@ קיבלתם @'+fmt(data.at(-1))+'@.'));
      } else {
        const form=node('form','iq-entry');
        const label=node('label','',spec.task);
        label.htmlFor='trialAnswer';
        const field=answerInput(spec.task);
        field.id='trialAnswer';
        field.value=drafts.get(value)||'';
        const check=node('button','btn-primary','בדיקה ורישום');
        check.type='submit';
        const feedback=reply();
        feedback.id='trialHint';
        field.setAttribute('aria-describedby','trialHint');
        field.oninput=()=>{
          drafts.set(value,field.value);
          field.removeAttribute('aria-invalid');
          feedback.textContent='';
        };
        form.onsubmit=e=>{
          e.preventDefault();
          const n=NS.parseCourseNumber(field.value);
          if(!Number.isFinite(n) || n!==data.at(-1)) {
            field.setAttribute('aria-invalid','true');
            if(!Number.isFinite(n)) feedback.textContent='הזינו מספר. אפשר גם לכתוב שבר כמו 1/2.';
            else {
              const count=(attempts.get(value)||0)+1;
              attempts.set(value,count);
              feedback.textContent=math(count===1?spec.hint:spec.calculation(value,data));
            }
            field.focus();
            field.select();
            return;
          }
          done.add(value);
          card.querySelector('.iq-model').open=false;
          choose(value);
          card.querySelector('.iq-continue').focus();
          NS.UI.announce('התוצאה נרשמה במחברת.');
        };
        form.append(label,field,check,feedback);
        area.append(form);
        if(values.includes(value)) return;
      }
      area.append(button('btn-primary iq-continue',next===undefined?'להשוואה ולהסקת מסקנה':'לשורה הבאה לבדיקה',()=>{
        if(next===undefined) go(2);
        else {
          choose(next);
          card.querySelector('#trialAnswer').focus({preventScroll:true});
        }
      }));
    }

    function experiment() {
      const control=node('div','iq-control slider-row');
      const label=node('label','',spec.key==='x'?'בחרו קלט לניסוי':'שנו את @'+spec.symbol+'@ וצפו בגרף');
      label.htmlFor='trialSlider';
      const output=node('output');
      output.dir='ltr';
      const slider=node('input');
      Object.assign(slider,{type:'range',min,max,step,dir:'ltr',id:'trialSlider'});
      slider.oninput=()=>selectRow(Number(slider.value));
      control.append(label,output,slider);
      const intro=node('details','iq-model');
      intro.append(node('summary','','איך חישבנו את השורה הראשונה?'),node('p','',spec.model));
      intro.open=done.size===1;
      const tools=node('div','iq-tools');
      const audioText=st.fnB?'האזנה ל־@f@ ואז ל־@g@':spec.points(value).length===1?'האזנה לנקודה':'האזנה משמאל לימין';
      const play=button('btn-secondary iq-listen',audioText,listen);
      play.insertAdjacentHTML('afterbegin',NS.Studio.icon('headset'));
      const zoom=button('btn-secondary iq-zoom','הצגת הגרף',()=>{
        zoom.setAttribute('aria-expanded','true');
        const back=$('btnGraphFocus');
        back.click();
        back.focus({preventScroll:true});
      });
      tools.append(play,zoom);
      const outside=node('p','iq-muted iq-outside','אחת הנקודות מחוץ לחלון הגרף ולטווח השמע. השתמשו בערכים שבטבלה.');
      card.append(control,tools,outside,journal(true),intro,node('div','iq-trial'));
      choose(value);
    }

    function conclude() {
      const correct=spec.rules.findIndex(pair=>!pair[1]);
      const feedback=reply();
      const list=choices(spec.rules.map(r=>r[0]),(i,buttons)=>{
        highlight(buttons,i);
        if(i!==correct) {
          feedback.textContent=math(spec.rules[i][1]);
          return;
        }
        explained=true;
        save();
        draw(false);
        card.querySelector('.iq-proof').focus();
      },explained?correct:null);
      card.append(node('p','iq-guess','ההשערה שלכם · '+spec.guesses[guess]),journal(false),
        node('h4','question',spec.ask));
      if(!explained) {
        card.append(list,feedback);
        return;
      }
      const proof=node('div','iq-proof insight-box');
      proof.tabIndex=-1;
      proof.append(node('strong','',guess===spec.expected?'הנתונים תומכים בהשערה שלכם.':'הנתונים הובילו למסקנה אחרת.'),
        node('p','',spec.rules[correct][0]),node('p','',spec.proof));
      const label=node('label','iq-note',spec.stem);
      const response=node('textarea');
      response.rows=2;
      response.maxLength=300;
      response.placeholder='נימוק במילים שלכם · רשות, נשמר בדפדפן זה בלבד';
      response.value=note;
      response.oninput=()=>{note=response.value;save()};
      label.append(response);
      card.append(proof,label,button('btn-primary iq-apply','לבדיקה על מקרה חדש',()=>go(3)));
    }

    function apply() {
      card.append(node('h4','question',task.prompt));
      if(applied) {
        const solution=node('div','iq-proof insight-box');
        solution.tabIndex=-1;
        solution.append(node('strong','','✓ החקר הושלם'),node('p','',task.solution));
        if(note) {
          const own=node('p','iq-guess');
          own.textContent='הנימוק שלכם · '+note;
          solution.append(own);
        }
        card.append(solution,button('btn-primary iq-finish','המשך לשלב הבא',ctx.nextStep),
          button('btn-secondary iq-restart','חקר חוזר',()=>{
            guess=null;explained=false;applied=false;note='';value=values[0];
            done.clear();done.add(value);attempts.clear();drafts.clear();finalDraft.fill('');
            go(0);
          }));
        return;
      }
      card.append(node('p','iq-muted','פתרו לפי הנתונים החדשים. הגרף מציג את הניסוי הקודם ויעבור למקרה החדש אחרי הפתרון.'));
      const form=node('form','iq-application');
      const feedback=reply();
      const fields=task.fields.map(([title],i)=>{
        const label=node('label','',title);
        const input=answerInput(title);
        input.value=finalDraft[i];
        input.oninput=()=>{
          input.removeAttribute('aria-invalid');
          feedback.textContent='';
          finalDraft[i]=input.value;
        };
        label.append(input);
        form.append(label);
        return input;
      });
      const submit=node('button','btn-primary','בדיקת הפתרון');
      submit.type='submit';
      form.append(submit,feedback);
      form.onsubmit=e=>{
        e.preventDefault();
        let first=-1;
        fields.forEach((field,i)=>{
          const valid=NS.parseCourseNumber(field.value)===task.fields[i][1];
          field.setAttribute('aria-invalid',String(!valid));
          if(!valid && first<0) first=i;
        });
        if(first>=0) {
          feedback.textContent=math(task.fields[first][0]+' · '+(Number.isFinite(NS.parseCourseNumber(fields[first].value))?
            task.fields[first][2]:'הזינו מספר כדי להמשיך.'));
          fields[first].focus();
          return;
        }
        applied=true;
        save();
        ctx.markStepDone();
        draw(false);
        card.querySelector('.iq-proof').focus();
      };
      card.append(form);
    }

    function draw(focus) {
      const bar=node('nav','iq-steps');
      bar.setAttribute('aria-label','שלבי החקר');
      ['השערה','ניסוי','מסקנה','יישום'].forEach((name,i)=>{
        const b=button('','',()=>go(i));
        b.append(node('span','',i<unlocked() || applied?'✓':String(i+1)),node('span','',name));
        if(phase===i) b.setAttribute('aria-current','step');
        b.disabled=i>unlocked();
        bar.append(b);
      });
      $('stepInstruction').textContent=phase===3 ? (applied?
        'הגרף מציג את הפתרון למקרה החדש. חזרו למחברת דרך ״ניסוי״ כדי להשוות לתוצאות הקודמות.':
        'השתמשו בכלל שניסחתם כדי לפתור שאלה חדשה. תוכלו לחזור למחברת בכל שלב.') : st.instruction;
      card.dataset.phase=String(phase);
      card.replaceChildren(bar);
      if(phase!==1) showGraph(phase===3 && applied?task:trial(phase===0 && !pitchMode?values[0]:value));
      [predict,experiment,conclude,apply][phase]();
      if(focus) {
        const current=bar.querySelector('[aria-current]');
        current.focus({preventScroll:true});
        const bounds=card.getBoundingClientRect();
        if(bounds.top<0 || bounds.top>window.innerHeight*0.55) card.scrollIntoView({block:'start'});
        NS.UI.announce('שלב '+(phase+1)+' מתוך 4 בחקר');
      }
    }
    draw(false);
    if(comparison) NS.mountSlopeComparison(spec.comparisons,ctx,comparison,save);
  };
})(window);
