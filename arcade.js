// Timed races and hands-on word problems share an interruptible question loop.
const arcade=$('#arcade');
const isArcade=()=>mode==='puzzles'||mode==='flash';
const FLASH_LIMIT=8000, FINISH_GOAL=10, PUZZLE_LIMIT=10;
let frameId,lastTick,drag,rollingFaces=[];

function freshArcade(){
  return {done:false,strikes:0,elapsed:0,stage:'roll',remaining:0,speed:60,lane:1,
    records:state.records||[],goal:FINISH_GOAL,runBest:0,last:null};
}
function upgradeArcadeSaves(runs){
  const puzzle=runs.puzzles;
  if(puzzle && !puzzle.done && puzzle.question?.sides.length>PUZZLE_LIMIT){
    // Replace just the oversized story, keeping strikes, streaks and earned coins.
    puzzle.question=null;
  }
  const race=runs.flash;
  if(!race || race.goal===FINISH_GOAL) return;
  race.legacyRecords=race.records||[];
  race.records=[];
  race.goal=FINISH_GOAL;
  if(race.score>=FINISH_GOAL){
    // An older run may already have passed ten. Its ten-answer split wasn't timed.
    race.done=true;
    race.stage='results';
  }else if(race.stage==='go'){
    race.remaining+=FLASH_LIMIT-5000;
  }
}
function enterArcade(){
  phase='arcade';
  $('#course').hidden=$('.stage').hidden=$('#backToMap').hidden=$('#route').hidden=true;
  $('#settings').disabled=$('#shop').disabled=$('#collection').disabled=false;
  game.dataset.scene=mode==='flash'?'5':'6';
  band.change(mode==='flash'?5:6);
  arcade.hidden=false;
  scores();
  if(!state.question) newTask();
  else renderArcade();
  lastTick=performance.now();
  frameId=requestAnimationFrame(tickArcade);
}
function leaveArcade(){
  cancelAnimationFrame(frameId);
  clearDrag();
  rollingFaces=[];
  arcade.replaceChildren();
  arcade.hidden=true;
}
function pauseArcade(){
  if(phase!=='arcade') return;
  lastTick=performance.now();
  arcade.classList.toggle('paused',popup.open||document.hidden);
}
new MutationObserver(pauseArcade).observe(popup,{attributes:true,attributeFilter:['open']});
document.addEventListener('visibilitychange',()=>{
  pauseArcade();
  if(phase==='arcade' && document.hidden) save();
});
window.addEventListener('pagehide',()=>{if(phase==='arcade') save()});

function newTask(){
  const puzzle=mode==='puzzles';
  const sub=rand(0,1)===1;
  let a,b;
  do{
    if(puzzle){
      a=rand(2,sub?PUZZLE_LIMIT:PUZZLE_LIMIT-1);
      b=rand(1,sub?a:PUZZLE_LIMIT-a);
    }else{
      a=rand(2,sub?20:10);
      b=rand(1,sub?Math.min(10,a):10);
    }
  }while(state.question?.a===a && state.question.b===b);
  const answer=sub?a-b:a+b;
  state.question={a,b,sub,answer,choices:choicesFor(answer,puzzle?PUZZLE_LIMIT:20)};
  if(puzzle) Object.assign(state.question,storyData(a,b,sub));
  state.stage='roll';
  state.remaining=puzzle?650:420;
  state.last=null;
  renderArcade();
  band.play('roll');
  save();
}
function tickArcade(){
  if(phase!=='arcade'||state.stage==='results') return;
  if(!popup.open && !document.hidden) advanceClock();
  if(phase==='arcade' && state.stage!=='results') frameId=requestAnimationFrame(tickArcade);
}
function advanceClock(){
  const now=performance.now(), delta=Math.max(0,now-lastTick);
  lastTick=now;
  const flash=mode==='flash';
  if(flash && !state.done) state.elapsed+=delta;
  const lastFrame=Math.ceil(state.remaining/85);
  if(state.stage!=='go'||flash) state.remaining-=delta;
  if(state.stage==='roll' && rollingFaces.length && lastFrame!==Math.ceil(state.remaining/85)){
    const settle=state.remaining<110 || !state.settings.motion;
    for(const {el,face} of rollingFaces){
      el.innerHTML=settle?face:facePips(rand(1,6))+'<span class="foil" aria-hidden="true"></span>';
    }
    if(settle) rollingFaces=[];
  }
  if(flash) paintClock();
  if(state.remaining>0 || state.stage==='results') return;
  if(state.stage==='roll'){
    state.stage='go';
    state.remaining=flash?FLASH_LIMIT:0;
    arcade.classList.remove('rolling');
    arcade.querySelectorAll('button').forEach(btn=>btn.disabled=false);
    if(flash) paintClock();
  }else if(state.stage==='go'){
    if(flash) markAnswer(-1);
  }else if(state.done){
    state.stage='results';
    renderArcade();
    band.play('finale');confetti(true);save();
  }else newTask();
}
function pickAnswer(index){
  if(state.stage!=='go'||popup.open||document.hidden) return;
  advanceClock();
  if(state.stage==='go') markAnswer(index);
}
function markAnswer(index){
  clearDrag();
  const q=state.question, correct=q.choices[index]===q.answer, flash=mode==='flash';
  state.last={index,correct};
  state.stage='feedback';
  state.turn++;
  state.streak=correct?state.streak+1:0;
  state.runBest=Math.max(state.runBest,state.streak);
  state.maxStreak=Math.max(state.maxStreak,state.streak);
  if(correct){
    state.score++;
    const reward=state.streak%3===0?4:1;
    state.earned+=reward;
    state.coins+=reward;
    state.last.reward=reward;
    band.play(state.streak>=2?'chain':'win',state.streak);
    if(state.streak%3===0) confetti(false);
  }else{
    band.play('miss');
    if(!flash) state.strikes++;
  }
  if(flash){
    if(index!==-1) state.lane=index;
    state.speed=correct?state.speed+12:Math.max(20,state.speed-25);
    band.play(correct?'accelerate':'brake',state.speed);
  }
  state.best=Math.max(state.best,state.score);
  state.done=flash?state.score>=FINISH_GOAL:state.strikes===3;
  state.remaining=flash?(state.done?1650:correct?670:1200):2300;
  if(state.done){
    state.parties++;
    if(flash){
      state.elapsed=Math.round(state.elapsed);
      state.records.push({ms:state.elapsed,streak:state.runBest,race:state.parties});
      state.records.sort((a,b)=>a.ms-b.ms);
      state.records=state.records.slice(0,10);
      band.play('horn');
    }
  }
  scores();showFeedback();save();
}
function feedbackText(){
  const {a,b,sub,answer}=state.question;
  const {index,correct,reward}=state.last;
  const label=correct?'Great!':index===-1?'Time’s up!':'Oops!';
  return `${label} ${a} ${sub?'−':'+'} ${b} = ${answer}${correct?'  ·  +'+reward+(reward===1?' coin':' coins'):''}`;
}
function showFeedback(){
  const q=state.question;
  arcade.querySelectorAll('button').forEach(b=>b.disabled=true);
  arcade.querySelectorAll('[data-pick]').forEach((btn,i)=>{
    if(q.choices[i]===q.answer) btn.classList.add('rightPick');
    else if(i===state.last.index) btn.classList.add('wrongPick');
  });
  arcade.classList.toggle('hit',state.last.correct);
  arcade.classList.toggle('missed',!state.last.correct);
  $('#verdict').textContent=feedbackText();
  announce(feedbackText());
  if(mode==='flash'){
    $('#driver').style.setProperty('--lane',state.lane);
    arcade.classList.toggle('finishing',state.done);
    updateRace();
  }else $('#puzzleStats').innerHTML=puzzleStats();
}
function renderArcade(){
  const q=state.question;
  arcade.className=mode;
  if(state.stage==='results'){
    arcade.innerHTML=results();
    announce($('#summary').textContent);
    return;
  }
  arcade.classList.toggle('rolling',state.stage==='roll');
  if(mode==='flash'){
    if(!$('#highway')) arcade.innerHTML=highway();
    $('#flashFact').innerHTML=dice(q.a,'a')+'<strong>'+(q.sub?'−':'+')+'</strong>'+dice(q.b,'b');
    $('#lanes').innerHTML=answerButtons(true);
    $('#verdict').textContent='Pick the lane with the answer!';
    updateRace();paintClock();
    announce(q.a+(q.sub?' minus ':' plus ')+q.b);
  }else{
    arcade.innerHTML=puzzleBoard();
    const spoken=$('#story').cloneNode(true);
    for(const group of spoken.querySelectorAll('.quantity')) group.textContent=group.dataset.value;
    announce(spoken.textContent);
  }
  if(state.stage==='roll'){
    arcade.querySelectorAll('button').forEach(btn=>btn.disabled=true);
    if(state.settings.motion) rollingFaces=Array.from(arcade.querySelectorAll('.die'),el=>({el,face:el.innerHTML}));
  }
  if(state.stage==='feedback') showFeedback();
  pauseArcade();
}
function answerButtons(lanes){
  return state.question.choices.map((n,i)=>`<button data-pick="${i}" aria-label="${lanes?'Lane '+(i+1)+', ':''}${n}">${lanes?`<span>${n}</span>`:n}</button>`).join('');
}

const players=['Marsol','Dante','Nora','Kai','Mia','Sam','Omar','Ava','Zoe','Leo'];
const treasures=[
  ['apple','apples','🍎'],['cookie','cookies','🍪'],['orange','oranges','🍊'],
  ['strawberry','strawberries','🍓'],['cupcake','cupcakes','🧁'],['pear','pears','🍐'],
  ['shell','shells','🐚'],['flower','flowers','🌼'],['star','stars','⭐']
];
function storyData(a,b,sub){
  const [owner,friend]=shuffled(players);
  return {owner,friend,kind:rand(0,treasures.length-1),
    sides:Array.from({length:sub?a:a+b},(_,i)=>Number(i>=a))};
}
function story(q){
  const {a,b,sub,owner,friend,kind}=q;
  const start=`${owner} has ${dice(a,'a')} ${treasures[kind][1]}.`;
  const change=sub?`${friend} takes ${dice(b,'b')}.`:`${friend} gives ${owner} ${dice(b,'b')} more.`;
  return `${start} ${change} <strong>How many does ${owner} have ${sub?'left':'now'}?</strong>`;
}
function puzzleStats(){
  return `<span>Streak <b>${state.streak}</b></span><span>Best <b>${state.maxStreak}</b></span>
    <span>Strikes <b class="strikes" aria-label="${state.strikes} of 3">${[0,1,2].map(i=>i<state.strikes?'✕':'○').join(' ')}</b></span>`;
}
function pieces(side){
  const {sides,kind,owner,friend}=state.question;
  const [one,,image]=treasures[kind];
  return sides.map((s,i)=>s===side?`<button data-piece="${i}" aria-label="Move ${one} to ${side?owner:friend}">${image}</button>`:'').join('');
}
function puzzleBoard(){
  const q=state.question;
  return `<div class="storyBoard">
    <div id="puzzleStats">${puzzleStats()}</div>
    <div id="story">${story(q)}</div>
    <div class="workHint">Tap or drag to move the ${treasures[q.kind][1]}. <button data-reset>Reset</button></div>
    <div class="baskets">${[q.owner,q.friend].map((name,side)=>`
      <section data-side="${side}"><h3>${name}</h3><div>${pieces(side)}</div></section>`).join('')}</div>
    <div id="verdict">Choose your answer</div>
    <div class="storyChoices">${answerButtons(false)}</div>
  </div>`;
}
function movePiece(id){
  const q=state.question;
  if(id===null) q.sides=q.sides.map((_,i)=>Number(i>=q.a));
  else q.sides[id]=1-q.sides[id];
  for(let side=0;side<2;side++) $(`[data-side="${side}"]>div`).innerHTML=pieces(side);
  band.play('pop',q.sides.filter(s=>s===0).length);
  save();
}
function clearDrag(){
  if(!drag) return;
  drag.ghost.remove();
  drag.button.classList.remove('dragging');
  drag=null;
}
arcade.onpointerdown=e=>{
  const button=e.target.closest('[data-piece]');
  if(!button||button.disabled||drag||e.button!==0) return;
  const ghost=document.createElement('div');
  ghost.className='heldPiece';ghost.textContent=button.textContent;
  ghost.hidden=true;arcade.append(ghost);
  drag={button,ghost,x:e.clientX,y:e.clientY,id:e.pointerId};
  arcade.setPointerCapture(e.pointerId);
};
arcade.onpointermove=e=>{
  if(drag?.id!==e.pointerId) return;
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6){
    drag.button.classList.add('dragging');drag.ghost.hidden=false;
  }
  drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
};
arcade.onpointerup=e=>{
  if(drag?.id!==e.pointerId) return;
  const {button,ghost}=drag;
  const side=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-side]');
  const move=ghost.hidden || (side && !side.contains(button));
  clearDrag();
  if(move) movePiece(+button.dataset.piece);
};
arcade.onpointercancel=clearDrag;
arcade.onclick=e=>{
  const btn=e.target.closest('button');
  if(!btn || btn.disabled) return;
  if(btn.hasAttribute('data-again')) restart();
  else if(btn.hasAttribute('data-home')) home();
  else if(btn.hasAttribute('data-reset')) movePiece(null);
  else if(btn.hasAttribute('data-pick')) pickAnswer(+btn.dataset.pick);
  else if(btn.hasAttribute('data-piece') && e.detail===0){
    movePiece(+btn.dataset.piece);
    $(`[data-piece="${btn.dataset.piece}"]`).focus();
  }
};
document.addEventListener('keydown',e=>{
  if(phase==='arcade'&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&/^[123]$/.test(e.key)) pickAnswer(+e.key-1);
});

function raceCar(){
  return `<div class="racerBody" aria-hidden="true">
    <div class="axle"></div><div class="cab paint"><span class="foil"></span><div class="glass"></div></div>
    <div class="chassis paint"><span class="foil"></span><div class="vents"></div>
    <div class="lightsBar"></div><div class="plate">★</div></div>
    <div class="spoiler paint"><span class="foil"></span></div><div class="pipes"></div>
  </div>`;
}
function highway(){
  return `<div id="highway">
    <div class="raceHUD">
      <div id="raceStats"></div>
      <div id="flashFact"></div>
      <div id="timing"><span id="clockBar"></span><span id="seconds"></span></div>
      <div id="verdict"></div>
    </div>
    <div class="roadway">
      <div class="road"><div id="markings"></div><div class="checkers"></div></div>
      <div id="lanes"></div>
      <div id="driver" style="--lane:${state.lane}">${raceCar()}</div>
    </div>
  </div>`;
}
function updateRace(){
  $('#raceStats').innerHTML=`<span>${icon('cup')} ${state.score} / ${FINISH_GOAL}</span>
    <span>Streak ${state.streak}</span><span>Best ${state.maxStreak}</span>
    <span>${state.speed} km/h</span><span id="lapTime"></span>`;
  paintClock();
}
function raceTime(ms){
  const cs=Math.floor(ms/10);
  return Math.floor(cs/6000)+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+'.'+String(cs%100).padStart(2,'0');
}
function paintClock(){
  const time=state.stage==='roll'?FLASH_LIMIT:Math.max(0,state.remaining);
  $('#lapTime').textContent=raceTime(state.elapsed);
  if(state.stage!=='feedback'){
    $('#seconds').textContent=(time/1000).toFixed(1)+'s';
    $('#clockBar').style.transform='scaleX('+time/FLASH_LIMIT+')';
    $('#clockBar').classList.toggle('urgent',time<1500);
  }
  for(const anim of $('#markings').getAnimations()){
    if(anim.playbackRate!==state.speed/90) anim.playbackRate=state.speed/90;
  }
}
function timeList(entries){
  return `<ol class="records">${entries.map((entry,i)=>
    `<li class="${entry.race===state.parties?'latest':''}"><b>#${i+1}</b> <span>${raceTime(entry.ms)}</span> <span>${entry.streak} in a row</span></li>`).join('')}</ol>`;
}
function results(){
  const flash=mode==='flash';
  const records=flash && state.records.length?`<h3>Top 10 times</h3>${timeList(state.records)}`:'';
  const legacy=flash && state.legacyRecords?.length?`<details><summary>Previous 15-win times</summary>${timeList(state.legacyRecords)}</details>`:'';
  return `<section class="results">
    ${icon('cup')}
    <h2>${flash?'Finish line!':'Three strikes!'}</h2>
    <p id="summary">${flash?state.score+' correct in '+raceTime(state.elapsed):state.score+' correct answers'} · +${state.earned} ${icon('coin')}</p>
    <p>Top streak ${state.runBest} · All-time best ${state.maxStreak}</p>
    ${records}${legacy}
    <div><button data-home>Game modes</button><button data-again>${flash?'Race again':'Play again'}</button></div>
  </section>`;
}

