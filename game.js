const $ = s => document.querySelector(s);
const game = $('#game'), play = $('#play'), popup = $('#popup');
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const art = name => `<img alt="" draggable="false" src="assets/${name}.webp">`;
const games = [
  {name:'Pancake Panic', left:'chef', right:'pancakes', map:'pancakes',
    prompt:'Roll the dice and add them up!', ask:'Tap the plate with the total!',
    help:'Add the two groups of dots. Tap the plate with the same total.'},
  {name:'Moon Boots', left:'bunny', right:'moon', map:'moon',
    prompt:'Roll to jump back on the moon!', ask:'Tap where Bunny lands!',
    help:'Start at Bunny. Count back one space for each dot after the minus sign. Tap the landing spot.'},
  {name:'Dragon Duet', left:'dragon', right:'horn', map:'dragon',
    prompt:'Roll the dice and play the sum!', ask:'Tap the note with the answer!',
    help:'Pick one of three musical notes. Add the dice first, then use the same numbers to subtract.'},
  {name:'Firefly Ferry', left:'firefly', right:'boat', map:'firefly',
    prompt:'Roll to light up the ferry!', ask:'How many more lights?',
    help:'Fill the empty lanterns. Add the missing number to your roll to make 10 or 20.'},
  {name:'Bubble Bay', left:'crab', right:'octopus', map:'octopus',
    prompt:'Roll to pop some bubbles!', ask:'How many bubbles are left?',
    help:'Tap bubbles to pop as many as you rolled. Then choose how many are left.'},
  {name:'Switch Track', left:'fox', right:'train', map:'train',
    prompt:'Roll to find your station!', ask:'Pick the sign to get there!',
    help:'Pick plus to move forward or minus to go back. The middle die tells you how many stops to travel.'},
  {name:'Honey Hunt', left:'bee', right:'honey', map:'bee',
    prompt:'Roll a number for Bee!', ask:'Pick two flowers that add up!',
    help:'Pick two flowers whose dots add up to the roll. Tap a flower again to change your pick.'},
  {name:'Ice Bridge', left:'penguin', right:'igloo', map:'penguin',
    prompt:'Roll to cross the ice!', ask:'Find the missing first number!',
    help:'The penguin lost some ice blocks. Add the blocks left to the number on the die to find how many were there at the start.'},
  {name:'Treasure Test', left:'parrot', right:'gold', map:'parrot',
    prompt:'Roll to count the treasure!', ask:'Is the sum less, equal or more?',
    help:'Add the dice. Compare your total to the dice in the gold box. Pick Less, Equal or More.'},
  {name:'Dino Dash', left:'dino', right:'egg', map:'dino',
    prompt:'Roll to race ahead!', ask:'Tap where Dino will stop!',
    help:'Start at Dino and move forward one space for each dot after the plus sign. Tap the space where Dino will land.'},
  {name:'Parade Party!', left:'drum', right:'horn', map:'chest',
    help:'Open your chest and choose a new pair of dice. Open My collection to change your dice or confetti.'}
];
const rand = (low, high) => Math.floor(Math.random() * (high-low+1)) + low;
function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length-1; i>0; i--) {
    const j = rand(0,i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
const [PANCAKE, MOON, DRAGON, FERRY, BUBBLE, TRAIN, HONEY, ICE, TREASURE, DINO, FINISH] = games.map((_,i)=>i);
const pool = games.slice(0,FINISH).map((_,i)=>i);
// Draw without replacement. At a refill, keep the rest of this party
// distinct and avoid repeating games from the party that just ended.
function nextRoute() {
  const route=[];
  while(route.length<3) {
    if(!state.bag.length) {
      const deck=shuffled(pool);
      const recent=id=>route.includes(id)||state.route.includes(id);
      state.bag=[...deck.filter(id=>!recent(id)),...deck.filter(recent)];
    }
    route.push(state.bag.shift());
  }
  return route;
}
const fresh = () => ({turn:0, score:0, streak:0, earned:0, question:null, duet:null, prize:null, offers:null, used:[]});
let mode=null, state;
const trialsPerStop = () => mode==='adventure'?2:4;
let phase, round;
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const announce = message => { $('#announce').textContent = message; };
function settings() {
  const options = state.settings;
  game.dataset.skin = state.skin;
  game.dataset.mark = state.equipped.marks;
  document.body.classList.toggle('reduce',!options.motion);
  $('#soundSwitch').innerHTML = icon(options.sound?'sound':'quiet');
  $('#soundSwitch').ariaLabel = options.sound?'Mute':'Turn sound on';
  band.apply(options, !mode || document.hidden || popup.open);
}
document.addEventListener('visibilitychange',settings);
function showChain() {
  const chain=$('#combo');
  chain.hidden=state.streak<2 || phase==='finale';
  if(!chain.hidden) {
    const bonus=state.streak%3===0 && phase==='won';
    chain.classList.toggle('bonus',bonus);
    chain.innerHTML=bonus?`${state.streak} in a row! +3 ${icon('coin')}`:`${state.streak} in a row!`;
  }
}
function scores() {
  $('#score').textContent = state.score;
  $('#best').textContent = mode==='flash'?state.maxStreak:state.best;
  $('#balance').textContent = state.coins;
  $('#shop').ariaLabel = `Mystery chest, ${state.coins} coins`;
}
function enter() {
  const adventure=mode==='adventure';
  const stop = Math.floor(state.turn/trialsPerStop());
  $('#course').hidden=!adventure || !state.onMap;
  $('#backToMap').hidden=!adventure || state.onMap || state.turn===12;
  $('.stage').hidden=!$('#course').hidden;
  $('#route').hidden=adventure;
  if(!$('#course').hidden) return showCourse(stop);
  if(adventure) $('#backToMap').innerHTML=`‹ Map · Tile ${stop+1} · Trial ${state.turn%2+1} of 2`;
  const route = [...state.route,FINISH];
  round = route[stop];
  const scene = games[round];
  band.change(round);
  game.dataset.scene = round;
  $('#title').innerHTML = icon('star') + (adventure && round===FINISH?'Race complete!':scene.name) + icon('star');
  $('.left').innerHTML = art(adventure?'truck':scene.left);
  $('.right').innerHTML = art(scene.right);
  $('#route').innerHTML = route.map(id=>games[id]).map(({name,map}, i) =>
    `<li class="${i===stop?'current':i<stop?'done':''}" aria-label="${name}${i<stop?' complete':''}" ${i===stop?'aria-current="step"':''}>${art(map)}${i<stop?'<b>✓</b>':''}</li>`).join('');
  scores();
  if (round === FINISH) return finale();
  if (state.question) showQuestion();
  else ready();
}
function progress(won=false) {
  const count=trialsPerStop(), step=state.turn%count;
  return `<div class="progress" aria-label="Turn ${step+1} of ${count}">${Array.from({length:count},(_,i)=>
    `<i class="${i<step || (i===step && won)?'filled':i===step?'active':''}"></i>`).join('')}</div>`;
}
const faces = ['','5','19','159','1379','13579','134679'];
function facePips(value) {
  return [...faces[value]].map(n=>`<span class="pip" style="grid-area:${Math.ceil(n/3)} / ${(n-1)%3+1}"><i></i></span>`).join('');
}
function die(value, color) {
  const face=value===0?'<span class="zero-face">0</span>':facePips(value);
  return `<span class="die ${color}" aria-label="${value}">${face}<span class="foil" aria-hidden="true"></span></span>`;
}
// Keep familiar faces through six. Count larger quantities in fives, up to four dice.
function dice(value,color='answerDie') {
  const parts=[];
  if(value<=6) parts.push(value);
  else {
    for(let left=value;left>0;left-=5) parts.push(Math.min(5,left));
  }
  return `<span class="quantity ${color}-group" data-value="${value}" data-count="${parts.length}"
    role="img" aria-label="${value} ${value===1?'dot':'dots'}">${parts.map(n=>die(n,color)).join('')}</span>`;
}
function math(a,b,sub,preview=false) {
  const missing='<output>?</output>';
  const plus='<span>+</span>',minus='<span>−</span>',equals='<span>=</span>';
  const first=dice(a,'a'),second=b==='?'?missing:dice(b,'b');
  let line;
  if(round===HONEY) line=missing+plus+missing+equals+dice(a+b,'target');
  else if(round===ICE) line=missing+minus+second+equals+dice(a-b,'target');
  else if(round===TREASURE) line=first+plus+second+missing+dice(preview?8:state.question.gold,'target');
  else if(round===FERRY) line=second+plus+missing+equals+dice(a,'target');
  else if(round===TRAIN) line=first+missing+second+equals+dice(sub?a-b:a+b,'target');
  else {
    line=first+(sub?minus:plus)+second;
    if(round===DRAGON && !preview) line+=equals+missing;
  }
  return `<div class="math">${line}</div>`;
}
function ready() {
  phase='ready'; showChain();
  if(mode==='adventure') $('#backToMap').textContent=`‹ Map · Tile ${Math.floor(state.turn/2)+1} · Trial ${state.turn%2+1} of 2`;
  $('#collection').disabled=$('#shop').disabled=$('#help').disabled=$('#settings').disabled=false;
  const echo = round===DRAGON && state.turn%2;
  const prompt = echo?'Now find the missing note!':games[round].prompt;
  play.className='ready';
  play.innerHTML=`<p>${prompt}</p>
    <div class="preview">${[1,2,3,4].map(()=>icon('spark')).join('')}
    ${echo?math(state.duet[0]+state.duet[1],'?',true,true):math(...[[3,4,false],[10,3,true],[3,4,false],[10,6,true],[8,3,true],[9,4,false],[2,3,false],[9,4,true],[3,4,false],[6,3,false]][round],true)}</div>
    <button class="primary" id="roll">${icon('dice')}${echo?'Next Note':'Roll Dice'}</button>${progress()}`;
  announce(games[round].name+'. '+prompt);
}
// Practice dice sample a legal fact, with a chance to revisit an earlier miss.
function sampleFact(previous) {
  const sub = [MOON,BUBBLE,FERRY,ICE].includes(round) || (round===DRAGON && state.turn%2===1) || (round===TRAIN && rand(0,1)===1);
  const step = state.turn%4;
  let a,b;
  if(round===DINO) {
    a=rand(step<2?0:7,step<2?6:14);
    b=rand(1,6);
  } else if(round===ICE) {
    a=rand(step<2?6:11,step<2?10:20);
    b=rand(1,6);
  } else if(round===HONEY) {
    a=rand(1,step<2?4:8);
    b=rand(a+1,step<2?6:10);
  } else if(round===FERRY) {
    a=step<2?10:20;
    b=rand(1,10);
    if(state.used.includes([a,b,sub].join())) b=b%10+1;
  } else if(round===TRAIN) {
    b=rand(1,6);
    a=rand(b,20-b);
  } else if(round===BUBBLE) {
    a=rand(step<2?5:11,step<2?10:20);
    b=rand(1,5);
  } else if (round===DRAGON && sub && previous) {
    b=rand(1,step<2?6:10); a=b+rand(1,step<2?6:10);
  } else if (round===DRAGON && sub) {
    const [x,y] = state.duet;
    a=x+y; b=x;
  } else {
    // Moon Boots always needs six valid spaces behind the starting number.
    const retry = state.review.find(q=>q.sub===sub && (sub ? q.a>=6 && q.b<=6 : q.a<=10 && q.b<=10) && !state.used.includes([q.a,q.b,sub].join()));
    const duetRetry = round===DRAGON && step===0 && state.review.find(q=>
      q.sub && q.b<=10 && q.a>q.b && q.a-q.b<=10 && !state.used.includes([q.a,q.b,true].join()));
    if (!previous && duetRetry) {
      a=duetRetry.b;
      b=duetRetry.a-duetRetry.b;
    } else if (!previous && retry && (step===2 || step===1)) {
      ({a,b}=retry);
    } else {
      for(let attempt=0;attempt<20;attempt++){
        if (sub) {
          a = rand(6,step<2?12:20); b = rand(1,6);
        } else {
          const max = step<2?6:10;
          a = rand(step<2?1:6,max);
          b = rand(step<2?1:4,max);
        }
        if (!state.used.includes([a,b,sub].join())) break;
      }
    }
  }
  return {a,b,sub};
}
function choicesFor(answer,maximum=20){
  const nearby=[-3,-2,-1,1,2,3].map(d=>answer+d).filter(n=>n>=0 && n<=maximum);
  return shuffled([answer,...shuffled(nearby).slice(0,2)]);
}
function chooseFact(previous=null){
  let a,b,sub;
  do {
    ({a,b,sub}=sampleFact(previous));
  } while(previous && previous.a===a && previous.b===b && previous.sub===sub);
  if(round===DRAGON && !sub) state.duet=[a,b];
  const answer=sub?a-b:a+b;
  const q=state.question={a,b,sub,answer,choices:choicesFor(answer),miss:0,practice:!!previous};
  if (round===ICE) q.choices=shuffled([a,a-1,a===20?a-2:a+1]);
  if (round===TREASURE) {
    const relation=rand(-1,1);
    q.gold=Math.min(20,answer+relation*rand(1,2));
  }
  if (round===HONEY) {
    // Exclude distractor pairs that would make another valid sum.
    const others=shuffled(Array.from({length:10},(_,i)=>i+1).filter(n=>n!==a && n!==b));
    const x=others[0], y=others.find(n=>n!==x && n+x!==answer);
    q.flowers=shuffled([a,b,x,y]);
    q.first=null;
  }
  state.used.push([a,b,sub].join());
  save();
}
async function roll() {
  phase='rolling';
  $('#collection').disabled=$('#shop').disabled=$('#help').disabled=$('#settings').disabled=true;
  chooseFact();
  band.play('roll');
  $('#roll').disabled=true;
  play.classList.add('rolling');
  if (state.settings.motion) {
    const {a,b,sub}=state.question;
    // Roll the exact groups needed for this question, including targets and totals.
    $('.preview .math').outerHTML=math(a,b,sub);
    const cubes=[...play.querySelectorAll('.preview .die')].map(cube=>({
      cube,finalFace:cube.innerHTML
    }));
    for(let frame=0;frame<4;frame++){
      for(const {cube} of cubes) cube.innerHTML=facePips(rand(1,6))+'<span class="foil" aria-hidden="true"></span>';
      await delay(83);
    }
    for(const {cube,finalFace} of cubes) cube.innerHTML=finalFace;
    await delay(265);
  } else await delay(80);
  showQuestion();
}
function controls(q) {
  if (round===PANCAKE) return `<div class="plates">${q.choices.map(n=>`<button data-answer="${n}">${n}</button>`).join('')}</div>`;
  if(round===HONEY) return `<div class="flowers">${q.flowers.map(n=>
    `<button aria-label="${n}" data-flower="${n}" aria-pressed="${q.first===n}"><b>${dice(n)}</b></button>`).join('')}</div>`;
  if(round===TREASURE) return `<div class="choices compareButtons">${['Less','Equal','More'].map((word,i)=>
    `<button data-answer="${i-1}"><b>${['&lt;','=','&gt;'][i]}</b>${word}</button>`).join('')}</div>`;
  if (round===MOON || round===DINO) return `<div class="trail">${Array.from({length:7},(_,i)=>{
    const n=round===DINO?q.a+i:q.a-6+i;
    return `<button data-answer="${n}">${n}${n===q.a?art(games[round].left):''}</button>`;
  }).join('')}</div>`;
  if(round===TRAIN) return `<div class="levers">
    <button data-answer="${q.a-q.b}" aria-label="Minus">−</button>
    <button data-answer="${q.a+q.b}" aria-label="Plus">+</button></div>`;
  const notes=round===DRAGON;
  const missingValue=round===FERRY || round===ICE;
  return `<div class="choices">${q.choices.map(n=>`<button data-answer="${n}" aria-label="${n}">${notes?'<span aria-hidden="true">♪</span>':''}${missingValue?dice(n):n}</button>`).join('')}</div>`;
}
function lights(q) {
  return `<div class="lights" aria-label="${q.b} out of ${q.a} lights on">${Array.from({length:q.a},(_,i)=>`<i class="${i<q.b?'lit':''}"></i>`).join('')}</div>`;
}
function bubbles(q) {
  const popped=q.positions || Array.from({length:q.popped||0},(_,i)=>i);
  return `<div class="bubbles">${Array.from({length:q.a},(_,i)=>
    `<button class="bubble${popped.includes(i)?' popped':''}" data-index="${i}" aria-label="Pop a bubble" ${popped.length===q.b || popped.includes(i)?'disabled':''}></button>`).join('')}</div>`;
}
function popBubble(btn) {
  const q=state.question;
  if(btn.disabled || q.popped>=q.b) return;
  q.positions??=Array.from({length:q.popped||0},(_,i)=>i);
  q.positions.push(+btn.dataset.index);
  q.popped=q.positions.length;
  btn.disabled=true;
  btn.classList.add('popped');
  band.play('pop',q.popped);
  save();
  if (q.popped===q.b) showQuestion();
  else {
    $('#play p').textContent=`Pop ${q.b-q.popped} more!`;
    announce($('#play p').textContent);
  }
}
function pickFlower(btn) {
  const q=state.question, n=+btn.dataset.flower;
  if(q.first===null || q.first===n) {
    q.first=q.first===n?null:n;
    btn.setAttribute('aria-pressed',q.first!==null);
    $('output').innerHTML=q.first===null?'?':dice(q.first,'a');
    band.play('key',n); save();
    return;
  }
  const total=q.first+n;
  if(total===q.answer) {
    btn.setAttribute('aria-pressed','true');
    play.querySelectorAll('output')[1].innerHTML=dice(n,'b');
  } else {
    q.first=null;
    $('output').textContent='?';
    play.querySelectorAll('[data-flower]').forEach(el=>el.setAttribute('aria-pressed','false'));
  }
  submit(total);
}
function correctChoice(q) {
  if(round===TREASURE) return Math.sign(q.answer-q.gold);
  if(round===ICE) return q.a;
  return q.answer;
}
function showQuestion() {
  phase='question'; showChain();
  $('#collection').disabled=$('#shop').disabled=$('#help').disabled=$('#settings').disabled=false;
  const q=state.question, scene=games[round];
  play.className='question';
  const popping=round===BUBBLE && (q.popped||0)<q.b;
  const remaining=q.b-(q.popped||0);
  const prompt=popping?`Pop ${remaining} bubble${remaining===1?'':'s'}!`:scene.ask;
  const extra=round===FERRY?lights(q):round===BUBBLE?bubbles(q):'';
  play.innerHTML=`<p>${prompt}</p>${math(q.a,q.b,q.sub)}${extra}${popping?'':controls(q)}${progress()}`;
  if(q.practice) play.insertAdjacentHTML('beforeend','<small class="practice">Extra try</small>');
  if(round===HONEY && q.first!==null) $('output').innerHTML=dice(q.first,'a');
  const spoken=round===HONEY?`Make ${q.answer}`:
    round===ICE?`What minus ${q.b} equals ${q.answer}?`:
    round===TREASURE?`Compare ${q.a} plus ${q.b} with ${q.gold}`:
    round===TRAIN?`${q.a} to ${q.answer} in ${q.b} steps`:round===FERRY?`${q.b} plus what makes ${q.a}?`:`${q.a} ${q.sub?'minus':'plus'} ${q.b}`;
  announce(prompt+' '+spoken);
  if(q.miss) hint();
}
// Each row holds five pancakes. The two colors match the two groups.
function countPancakes(q) {
  const pancakes = Array.from({length:q.answer},(_,i)=>
    `<i style="--syrup:var(--${i<q.a?'a':'b'})"></i>`).join('');
  const line = $('.math');
  line.className='math counting';
  line.innerHTML=`${dice(q.a,'a')}<span>+</span>${dice(q.b,'b')}<div class="cakes">${pancakes}</div>`;
}
function flipPancakes(q) {
  const plate=$('.plates .rightAnswer');
  const base = document.createElement('span');
  base.className='stack';
  base.ariaHidden='true';
  plate.append(base);
  const groups=play.querySelectorAll('.math .quantity');
  for(let i=0;i<q.answer;i++) {
    const cake=document.createElement('i');
    const side=i<q.a?0:1;
    cake.style.bottom=i*.56+'rem';
    cake.style.setProperty('--syrup',side?'var(--b)':'var(--a)');
    base.append(cake);
    if(!state.settings.motion) continue;
    const offset=side?i-q.a:i;
    const group=groups[side];
    const source=group.children[group.children.length===1?0:Math.floor(offset/5)];
    const origin=source.getBoundingClientRect();
    const landing=cake.getBoundingClientRect();
    const dx=origin.left+origin.width/2-landing.left-landing.width/2;
    const dy=origin.top+origin.height/2-landing.top-landing.height/2;
    cake.animate([
      {transform:`translate(${dx}px,${dy}px) scale(.3)`,opacity:0},
      {transform:`translate(${dx*.6}px,${dy*1.1}px) rotate(180deg)`,opacity:1,offset:.45},
      {transform:'rotate(360deg)'}
    ],{duration:430,delay:i*20,fill:'backwards'});
  }
}
function hint(){
  const {a,b,sub,answer,miss}=state.question;
  let text;
  if (round===HONEY) {
    text=miss>=2?`Pick ${a} and ${b} to make ${answer}!`:`Try ${a} plus how many more?`;
    play.querySelector(`[data-flower="${a}"]`).classList.add('suggest');
    if(miss>=2) play.querySelector(`[data-flower="${b}"]`).classList.add('suggest');
  } else if(round===TREASURE) {
    const gold=state.question.gold;
    text=miss===1?`${a} + ${b} = ${answer}. Compare with ${gold}.`:
      `${answer} is ${['less than','equal to','more than'][Math.sign(answer-gold)+1]} ${gold}.`;
  } else if(round===ICE) {
    text=miss===1?`Add back ${b} to ${answer}.`:`${a} − ${b} = ${answer}. Try ${a}!`;
  } else if (round===TRAIN) {
    text=sub?`Go back ${b} stops. Pick minus!`:`Go forward ${b} stops. Pick plus!`;
  } else if (round===FERRY && miss===1) {
    text='Count the dark lanterns!';
  } else if (miss>=2) {
    text=round===FERRY?`${b} + ${answer} = ${a}. Try ${answer}!`:`${a} ${sub?'−':'+'} ${b} = ${answer}. Try ${answer}!`;
  } else if (sub) {
    text = 'Count back: '+Array.from({length:b+1},(_,i)=>a-i).join(' · ');
  } else {
    const big=Math.max(a,b), small=Math.min(a,b);
    text=big<10 && answer>10 ? `Make 10! ${big} + ${10-big} = 10. Add ${answer-10} more.` : `Start at ${big}. Count up ${small} more!`;
  }
  if(miss>=2) play.querySelector(`[data-answer="${correctChoice(state.question)}"]`)?.classList.add('suggest');
  if(round===PANCAKE) countPancakes(state.question);
  $('#play p').textContent=text;
  $('#play p').className='hint';
  announce(text);
}
function solution(q){
  if(round===FERRY) return `${q.b} + ${q.answer} = ${q.a}`;
  if(round===TREASURE) return `${q.a} + ${q.b} ${['<','=','>'][correctChoice(q)+1]} ${q.gold}`;
  return `${q.a} ${q.sub?'−':'+'} ${q.b} = ${q.answer}`;
}
function fillSolution(q){
  const slots=play.querySelectorAll('output');
  if(!slots.length) return;
  if(round===HONEY){
    slots[0].innerHTML=dice(q.a,'a');
    slots[1].innerHTML=dice(q.b,'b');
  }else if(round===DRAGON) slots[0].textContent=q.answer;
  else if(round===TRAIN) slots[0].textContent=q.sub?'−':'+';
  else if(round===TREASURE) slots[0].textContent=['<','=','>'][correctChoice(q)+1];
  else slots[0].innerHTML=dice(correctChoice(q));
}
async function extraQuestion(q){
  phase='won';
  $('#collection').disabled=$('#shop').disabled=$('#help').disabled=$('#settings').disabled=true;
  const message=solution(q)+' · One extra try!';
  $('#play p').textContent=message;
  $('#play p').className='hint';
  announce(message);
  fillSolution(q);
  play.querySelectorAll('button').forEach(btn=>btn.disabled=true);
  const correct=round===HONEY?`[data-flower="${q.a}"],[data-flower="${q.b}"]`:`[data-answer="${correctChoice(q)}"]`;
  play.querySelectorAll(correct).forEach(btn=>btn.classList.add('suggest'));
  // Keep the same progress slot, including when the last turn of a stop was missed.
  state.review.push({a:q.a,b:q.b,sub:q.sub});
  chooseFact(q);
  await delay(2400);
  band.play('roll');
  showQuestion();
}
async function submit(value) {
  const q=state.question;
  if(value!==correctChoice(q)){
    q.miss++;
    state.streak=0; showChain();
    band.play('miss');
    if(state.settings.motion) play.animate([{translate:'0'},{translate:'-7px'},{translate:'7px'},{translate:'0'}],{duration:230});
    if(!q.practice) return extraQuestion(q);
    hint(); save(); return;
  }
  phase='won';
  $('#collection').disabled=$('#shop').disabled=$('#help').disabled=$('#settings').disabled=true;
  const stars=q.miss || q.practice?1:2;
  state.score+=stars;
  state.streak=q.miss?0:state.streak+1;
  state.maxStreak=Math.max(state.maxStreak,state.streak);
  const bonus=state.streak>0 && state.streak%3===0;
  const coins=bonus?4:1;
  state.coins+=coins;
  state.earned+=coins;
  showChain();
  state.review=state.review.filter(f=>f.a!==q.a || f.b!==q.b || f.sub!==q.sub);
  if(q.miss) state.review.push({a:q.a,b:q.b,sub:q.sub});
  const result=solution(q);
  announce(`Great! ${result}. ${stars} star${stars===2?'s':''}! ${coins} coin${bonus?'s':''}. ${state.streak>=2?state.streak+' in a row!':''}`);
  play.className='question won';
  $('#play p').className='';
  $('#play p').textContent=result;
  $('#play p').insertAdjacentHTML('beforeend',`<strong>+${stars}${icon('star')} +${coins}${icon('coin')}</strong>`);
  if(round!==HONEY) fillSolution(q);
  play.querySelectorAll('button').forEach(b=>b.disabled=true);
  play.querySelector(`[data-answer="${value}"]`)?.classList.add('rightAnswer');
  $('.progress').outerHTML=progress(true);
  const cleared=++state.turn%trialsPerStop()===0;
  if(cleared && mode==='adventure') state.onMap=true;
  state.question=null;
  if(state.turn===12) {
    state.best=Math.max(state.score,state.best);
    state.parties++;
  }
  scores(); save(); confetti(bonus);
  game.classList.add('cheer');
  band.play(state.streak>=2?'chain':'win',state.streak);
  if(round===PANCAKE) flipPancakes(q);
  if(round===MOON || round===DINO) {
    const runner=$('.trail img');
    const step=$('.trail').clientWidth / 7 * (round===DINO?1:-1);
    if (!state.settings.motion) runner.style.translate=step*q.b+'px';
    else {
      for(let n=1;n<=q.b;n++){
        runner.style.translate=step*n+'px';
        runner.animate([{top:'-85%'},{top:'-125%'},{top:'-85%'}],{duration:155});
        band.play('hop',n);
        await delay(160);
      }
    }
  }
  await delay(2100);
  game.classList.remove('cheer');
  if (cleared) {
    band.play('next');
    game.classList.add('swap');
    await delay(state.settings.motion?330:0);
    if(mode==='adventure') showCourse(state.turn/2,true);
    else enter();
    game.classList.remove('swap');
  } else ready();
}

function skinButtons(ids) {
  return `<div class="skins">${ids.map(id=>`<button data-skin="${id}" data-claim="${id}">
    <div>${die(3,'a')}${die(4,'b')}</div>${skins[id]}</button>`).join('')}</div>`;
}
function finale() {
  phase='finale'; showChain();
  $('#collection').disabled=$('#shop').disabled=$('#help').disabled=$('#settings').disabled=false;
  play.className='finale';
  let view;
  if(state.prize!==null) {
    view=`<p>${skins[state.skin]} dice equipped!</p><div class="march">${state.route.map(i=>art(games[i].left)).join('')}</div>
      <div class="replay"><button class="primary" id="again">Play Again</button><button id="spend">Mystery chest ${icon('coin')}${state.coins}</button></div>`;
  } else if (state.offers) {
    view=`<p>${state.owned.length===skins.length?'Pick your favorite dice!':'Choose your new dice!'}</p>${skinButtons(state.offers)}`;
  } else {
    view=`<p>${state.score} of 24 stars! +${state.earned} coins!</p>
      <button id="treasure" aria-label="Treasure chest">${art('chest')}</button>
      <button class="primary" id="open">Open Free Chest</button>`;
    band.play('finale'); confetti(true);
  }
  play.innerHTML=view;
  announce('Party complete! '+$('#play p').textContent);
}
function openChest(fromMap=false) {
  const locked=cratePool("colors");
  const remaining=locked.length?locked:unowned("colors");
  state.offers=shuffled(remaining.length?remaining:state.owned).slice(0,3);
  band.play('open'); confetti(true); save();
  if(fromMap) enter();
  else finale();
}
function claim(id) {
  if(state.prize!==null || !state.offers?.includes(id)) return;
  const unlocked=!state.owned.includes(id);
  state.prize=id;
  if(unlocked) state.owned.push(id);
  save(); finale(); confetti(true);
  if(state.skin!==id) revealReward('colors',id,true,unlocked);
  else band.play('finale');
}
function ownedItems(type) {
  return type==='colors'?state.owned:state.collection[type];
}
function activeItem(type) {
  return type==='colors'?state.skin:state.equipped[type];
}
function itemIcon(type,id) {
  if(type==='colors') return `<span class="pair" data-skin="${id}" data-mark="${state.equipped.marks}">${die(3,'a')}${die(4,'b')}</span>`;
  if(type==='marks') return `<span class="sample" data-skin="${state.skin}" data-mark="${id}">${die(5,'b')}</span>`;
  return `<span class="shower">${[0,1,2].map(i=>particle(id,i).outerHTML).join('')}</span>`;
}
function collection(type='colors',focusId=null,returnTop=null) {
  const items=catalog[type];
  const owned=ownedItems(type);
  const active=activeItem(type);
  const hint=`Open a mystery chest for ${CHEST_PRICE} coins to find a new style.`;
  const tabs=Object.entries(categories).map(([tab,name])=>
    `<button data-tab="${tab}" aria-pressed="${type===tab}">${name}</button>`).join('');
  // Show the latest designs first without changing saved item IDs.
  const tiles=items.map((name,id)=>{
    const unlocked=owned.includes(id);
    const status=!unlocked?icon('lock')+' Locked':active===id?'✓ Active':'Equip';
    return `<div class="tile"><button data-equip="${type}" data-id="${id}" aria-pressed="${active===id}" ${unlocked?'':'disabled'}>
      ${itemIcon(type,id)}<b>${name}</b><small>${status}</small></button>
      <button class="inspect" data-look="${type}" data-id="${id}" aria-label="Preview ${name}">Preview</button></div>`;
  });
  const top=returnTop??(focusId===null?0:$('.inventory')?.scrollTop??0);
  $('#content').innerHTML=`<section class="album">
    <h2 id="dialogTitle">My collection</h2>
    <div class="tabs" role="group" aria-label="Collection category">${tabs}</div>
    <h3 role="status">${items[active]} active <span>${owned.length} / ${items.length}</span></h3>
    <div class="inventory">${tiles.reverse().join('')}</div>
    ${owned.length===items.length?'<p>Collection complete!</p>':`<p>${hint}</p>`}
    <button id="goShop">Chest ${icon('coin')} ${state.coins}</button>
    <button data-gallery>${icon('cup')} Showcase</button>
    <button id="resume">${mode?'Back to game':'Home'}</button></section>`;
  if(!popup.open) popup.showModal();
  settings();
  const focus=focusId===null?`[data-tab="${type}"]`:`[data-${returnTop===null?'equip':'look'}][data-id="${focusId}"]`;
  $(focus).focus({preventScroll:true});
  $('.inventory').scrollTop=top;
  popup.scrollTop=0;
}
function previewItem(type,id) {
  const top=$('.inventory').scrollTop;
  const name=catalog[type][id];
  const unlocked=ownedItems(type).includes(id);
  const status=!unlocked?icon('lock')+' Locked':activeItem(type)===id?'✓ Active':'Collected';
  const controls=type==='burst' && state.settings.motion?'<button id="replayBurst">Replay</button>':'';
  $('#content').innerHTML=`<section class="look">
    <h2 id="dialogTitle">${name}</h2>
    <p>${categories[type]} · ${status}</p>
    ${showcase(type,id)}
    <div>${controls}<button id="returnBook">Back to collection</button></div>
    ${unlocked && activeItem(type)!==id?`<button class="primary" data-equip="${type}" data-id="${id}">Equip</button>`:''}
    </section>`;
  const replay=()=>confetti(true,$('#showcase'),id);
  if(controls) {
    replay();
    $('#replayBurst').onclick=()=>{ $('#showcase').querySelectorAll(':scope > i').forEach(p=>p.remove()); replay(); };
  }
  $('#returnBook').onclick=()=>collection(type,id,top);
  $('#returnBook').focus();
  popup.scrollTop=0;
}
function showcase(type,id) {
  if(type==='burst') return `<div id="showcase">${itemIcon(type,id)}</div>`;
  const skin=type==='colors'?id:state.skin;
  const mark=type==='marks'?id:state.equipped.marks;
  return `<div id="showcase" data-skin="${skin}" data-mark="${mark}">${die(5,'a')}${die(4,'b')}</div>`;
}
function setActive(type,id) {
  if(!ownedItems(type)?.includes(id)) return;
  if(type==='colors') state.skin=id;
  else state.equipped[type]=id;
  save();
  if(phase==='finale' && state.prize!==null) $('#play p').textContent=skins[state.skin]+' dice equipped!';
  if(phase==='question' && round===PANCAKE && state.question?.miss) countPancakes(state.question);
  return true;
}
function equip(type,id) {
  if (!setActive(type,id)) return;
  collection(type,id);
  $(`[data-equip][data-id="${id}"]`).scrollIntoView({block:'nearest'});
}
function unowned(type) {
  return catalog[type].map((_,i)=>i).filter(id=>!ownedItems(type).includes(id));
}
function cratePool(type) {
  const remaining=unowned(type);
  // Reserve styles already on offer in a free chest until a choice is made.
  if(type!=='colors') return remaining;
  // The other mode may have a free chest waiting too.
  const reserved=Object.values(library.runs).flatMap(run=>run.prize===null && run.offers || []);
  return remaining.filter(id=>!reserved.includes(id));
}
function chestPools(){
  // Draw a category first so the larger dice catalog doesn't crowd out dots or confetti.
  return Object.keys(catalog).map(type=>({type,ids:cratePool(type)})).filter(pool=>pool.ids.length);
}
function shop() {
  const available=chestPools().length>0;
  const held=!available && unowned('colors').length;
  const message=available?'Get one new dice style, dot style or confetti effect. No repeats!':
    held?'Your last dice are waiting in a free chest. Choose them there!':'Collection complete! Try a new showcase upgrade.';
  const preview=Object.entries(categories).map(([type,name])=>{
    const count=ownedItems(type).length;
    return `<button data-tab="${type}">${itemIcon(type,activeItem(type))}<b>${name}</b><small>${count} / ${catalog[type].length}</small></button>`;
  }).join('');
  $('#content').innerHTML=`<section class="shop"><h2 id="dialogTitle">Mystery chest</h2>
    <div class="purse">${icon('coin')} ${state.coins} coins</div>
    <div class="chestArt">${art('chest')}</div>
    <p>${message}</p>
    <button class="primary" id="buyChest" ${available && state.coins>=CHEST_PRICE?'':'disabled'}>
      Open · ${CHEST_PRICE} ${icon('coin')}</button>
    ${available && state.coins<CHEST_PRICE?`<p>Earn ${CHEST_PRICE-state.coins} more to open!</p>`:''}
    <div class="chestCatalog">${preview}</div>
    <button data-gallery>${icon('cup')} Showcase room</button></section>`;
  popup.scrollTop=0;
  if(!popup.open) popup.showModal();
  settings();
}
function spendCoins(price){
  if(state.coins<price) return false;
  state.coins-=price;
  if(mode) scores();
  if(phase==='finale' && $('#spend')) $('#spend').innerHTML=`Mystery chest ${icon('coin')}${state.coins}`;
  return true;
}
function buyChest() {
  const pools=chestPools();
  if(!pools.length || !spendCoins(CHEST_PRICE)) return;
  const {type,ids}=pools[rand(0,pools.length-1)];
  const id=ids[rand(0,ids.length-1)];
  ownedItems(type).push(id);
  save();
  revealReward(type,id);
}
function revealReward(type,id,free=false,unlocked=true) {
  const items=catalog[type];
  $('#content').innerHTML=`<div class="reveal">
    <div class="reward-label">${categories[type]} · ${unlocked?'Collected!':'In your collection'}</div>
    <h2 id="dialogTitle">${items[id]}</h2>${showcase(type,id)}
    <p id="currentStyle">Currently using <strong>${items[activeItem(type)]}</strong></p>
    <div class="reward-actions">
      <button id="resume" aria-describedby="currentStyle">Keep current</button>
      <button class="primary" id="equipReward">Equip</button>
    </div>
    ${free?'':`<div class="purse">${icon('coin')} ${state.coins} coins left</div>`}
    <button id="browse" data-category="${type}">My collection</button></div>`;
  $('#equipReward').onclick=()=>{
    if(setActive(type,id)) popup.close();
  };
  if(!popup.open) popup.showModal();
  popup.scrollTop=0;
  $('#resume').focus({preventScroll:true});
  if(type==='burst') confetti(true,$('#showcase'),id);
  band.start();
  band.apply({...state.settings,music:false},document.hidden);
  band.play(free?'finale':'open');
}
function modal(kind) {
  const help=kind==='help';
  const example=['3 + 4 = 7', '10 − 3 = 7', '3 + 4 = 7 · 7 − 3 = 4', '6 + 4 = 10', '8 − 3 = 5', '9 + 4 = 13', '2 + 3 = 5', '9 − 4 = 5', '3 + 4 < 8', '6 + 3 = 9', ''][round];
  const options = {sound:'Sound',music:'Music', effects:'Sound effects', motion:'Animations'};
  $('#content').innerHTML=`<h2 id="dialogTitle">${help?games[round].name:'Settings'}</h2>`+(help?
    `<div class="how">${art(games[round].left)}
      <p>${games[round].help}</p><p>Count the dots in each group of dice.</p><strong>${example}</strong>
      <p>A miss adds one extra question. Each completed turn earns a coin and up to two stars. Three first tries in a row earn three bonus coins!</p>
      <button class="primary" id="resume">Got it!</button></div>`:
    `${Object.entries(options).map(([key,label])=>`<label>${label}<input type="checkbox" data-pref="${key}" ${state.settings[key]?'checked':''}></label>`).join('')}
      <button id="browse">${icon('album')} My collection</button>
      <p>${isArcade()?'Games finished: '+state.parties:(mode==='adventure'?'Races':'Parties')+' finished: '+state.parties+' · Best: '+state.best+' / 24'}</p>
      <p>Longest combo: ${state.maxStreak}</p>
      <button id="restart">Start a new game</button>`);
  popup.showModal();
  settings();
}
popup.onclose=()=>settings();
popup.onchange=e=>{
  if(!e.target.hasAttribute('data-pref')) return;
  state.settings[e.target.dataset.pref]=e.target.checked;
  settings(); save();
};
popup.onclick=e=>{
  const btn=e.target.closest('button');
  if(!btn) return;
  if(btn.id==='resume') popup.close();
  if(btn.id==='buyChest') buyChest();
  if(btn.hasAttribute('data-gallery')) galleryRoom();
  if(btn.hasAttribute('data-look')) previewItem(btn.dataset.look,+btn.dataset.id);
  if(btn.hasAttribute('data-equip')) equip(btn.dataset.equip,+btn.dataset.id);
  if(btn.hasAttribute('data-tab')) collection(btn.dataset.tab);
  if(btn.id==='browse') collection(btn.dataset.category);
  if(btn.id==='goShop') shop();
  if(btn.id==='restart'){
    btn.id='confirm';
    btn.textContent=mode==='adventure'?'New map and clear this score?':'New game and clear this score?';
  } else if(btn.id==='confirm') {
    popup.close(); restart();
  }
};
function restart() {
  startMode(mode,true);
}
$('#collection').onclick=()=>collection();
$('#shop').onclick=()=>shop();
$('#soundSwitch').onclick=()=>{
  state.settings.sound=!state.settings.sound;
  settings(); save(); band.start(); band.play('key',4);
};
$('#settings').onclick=()=>{ if(phase!=='won' && phase!=='rolling') modal('settings'); };
$('#help').onclick=()=>{ if(phase!=='won' && phase!=='rolling') modal('help'); };
play.onclick=e=>{
  if(phase==='ready' && e.target.closest('.preview')) return $('#roll').click();
  const btn=e.target.closest('button');
  if(!btn || btn.disabled || popup.open) return;
  band.start();
  if(phase==='ready' && btn.id==='roll') roll();
  else if(phase==='question') {
    if(btn.hasAttribute('data-flower')) pickFlower(btn);
    if(btn.classList.contains('bubble')) popBubble(btn);
    if(btn.hasAttribute('data-answer')) {
      if(round===DRAGON) band.play('key',+btn.dataset.answer);
      submit(+btn.dataset.answer);
    }
  } else if(phase==='finale') {
    if(['open','treasure'].includes(btn.id)) openChest();
    if(btn.hasAttribute('data-claim')) claim(+btn.dataset.claim);
    if(btn.id==='spend') shop();
    if(btn.id==='again') restart();
  }
};
document.addEventListener('keydown',e=>{
  if(!mode || popup.open || e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
  if(phase==='ready' && [' ','Enter'].includes(e.key) && document.activeElement===document.body) {
    e.preventDefault(); $('#roll').click();
  }
  if(phase==='question' && /^[1-3]$/.test(e.key)){
    play.querySelectorAll('.choices button')[+e.key-1]?.click();
  }
});

