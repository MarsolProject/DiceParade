const lobby=$('#lobby'), course=$('#course');
const saveKey='dice-parade.modes.v1';
const profileDefaults={
  coins:0,collection:{marks:[0],burst:[0]},equipped:{marks:0,burst:0},owned:[0],skin:0,gallery:null,
  settings:{sound:true,effects:true,music:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches}
};
const library={profile:{...profileDefaults},runs:{}};

// Split the original Trails save once. Keep the original storage entry as a backup.
function snapshot(){
  const run={...state};
  for(const field of Object.keys(profileDefaults)){
    library.profile[field]=state[field];
    delete run[field];
  }
  library.runs[mode]=run;
}
function save(){
  if(mode) snapshot();
  else refreshLobbyRewards();
  try{localStorage.setItem(saveKey,JSON.stringify(library))}
  catch{ $('#saveWarning').hidden=false; }
}
function loadLibrary(){
  try{
    const saved=JSON.parse(localStorage.getItem(saveKey));
    if(saved?.runs){
      library.runs=saved.runs;
      upgradeArcadeSaves(library.runs);
      Object.assign(library.profile,saved.profile);
    }else{
      const original=JSON.parse(localStorage.getItem('dice-parade.v1'));
      if(original?.route?.length){
        state={...profileDefaults,...original};
        mode='trails';
        save();
        mode=null;
      }
    }
  }catch{ $('#saveWarning').hidden=false; }
}
function home(){
  if(phase==='rolling'||phase==='won') return;
  if(isArcade()) leaveArcade();
  if(mode) save();
  mode=null;
  phase='home';
  state=library.profile;
  game.hidden=true;
  $('#effects').replaceChildren();
  course.replaceChildren();
  $('#arcade').hidden=true;
  $('#showCar').innerHTML=raceCar();
  refreshLobbyRewards();
  lobby.hidden=false;
  settings();
  document.title='Dice Parade';
  for(const panel of lobby.querySelectorAll('.mode')){
    const adventure=panel.dataset.mode==='adventure';
    const run=library.runs[panel.dataset.mode];
    panel.querySelector('[data-continue]').disabled=!run;
    const summary=panel.querySelector('small');
    if(!run){summary.textContent='No saved game yet';continue}
    if(panel.dataset.mode==='puzzles'){
      summary.textContent=`${run.score} right · ${run.done?'Finished':run.strikes+' / 3 strikes'}`;
      continue;
    }
    if(panel.dataset.mode==='flash'){
      summary.textContent=`${run.done?'Finished':run.score+' / '+FINISH_GOAL} · Best streak ${run.maxStreak}`;
      continue;
    }
    const progress=run.turn===12?(run.prize===null?'Chest ready':'Finished'):
      adventure?'Tile '+(Math.floor(run.turn/2)+1)+' of 6':'Game '+(Math.floor(run.turn/4)+1)+' of 3';
    summary.textContent=progress+' · '+run.score+(run.score===1?' star':' stars');
  }
}
function refreshLobbyRewards(){
  $('#showCar').dataset.skin=state.skin;
  $('#homeBalance').textContent=state.coins;
  $('#homeChest').ariaLabel=`Mystery chest, ${state.coins} coins`;
}
function startMode(name,newGame){
  if(!newGame && !library.runs[name]) return;
  if(isArcade()) leaveArcade();
  mode=name;
  const previous=library.runs[name];
  state={...fresh(),route:[],bag:[],review:[],maxStreak:0,best:0,parties:0,...previous,...library.profile};
  const adventure=mode==='adventure';
  if(newGame){
    Object.assign(state,fresh(),isArcade()?freshArcade():adventure?generateCourse():{route:nextRoute()});
  }
  // Keep an in-progress six-game save, but replace an untouched legacy route.
  if ('mixed' in state) {
    delete state.mixed;
    if(!state.turn && !state.question) state.route=[];
    else state.bag=shuffled(pool.filter(id=>!state.route.includes(id)));
  }
  
  // An older save with all seven original styles could offer favorites.
  // Refresh those choices if the expanded catalog now has unclaimed styles.
  if(state.turn===12 && state.prize===null && state.offers && state.owned.length<skins.length) {
    const valid=state.offers.filter(id=>!state.owned.includes(id));
    const remaining=unowned('colors').filter(id=>!valid.includes(id));
    state.offers=valid.concat(shuffled(remaining)).slice(0,3);
  }
  if(!isArcade() && !state.route.length) state.route=nextRoute();
  $('#modeName').textContent=name[0].toUpperCase()+name.slice(1);
  document.title='Dice '+$('#modeName').textContent;
  game.dataset.mode=mode;
  game.hidden=false;
  lobby.hidden=true;
  window.scrollTo(0,0);
  save(); settings(); band.start();
  if(isArcade()) return enterArcade();
  enter();
  if(adventure && state.onMap) band.play('rev');
}
lobby.onclick=e=>{
  const button=e.target.closest('button');
  if(!button || button.disabled) return;
  if(button.id==='homeAlbum') return collection();
  if(button.id==='homeGallery') return galleryRoom();
  if(button.id==='homeChest') return shop();
  const panel=button.closest('.mode'), name=panel.dataset.mode;
  const run=library.runs[name];
  const freshStart=button.hasAttribute('data-new');
  if(freshStart && run && !run.done && run.prize===null && (run.turn || run.question || run.track)){
    $('#content').innerHTML=`<h2 id="dialogTitle">New ${panel.querySelector('h2').textContent} game?</h2>
      <p>This replaces your saved game in this mode. Your coins, collection and records stay safe.</p>
      <div class="reward-actions"><button id="resume">Cancel</button><button class="primary" id="replace">New Game</button></div>`;
    $('#replace').onclick=()=>{popup.close();startMode(name,true)};
    popup.showModal();
    $('#resume').focus();
  }else startMode(name,freshStart);
};
$('#home').onclick=home;

const landmarks=['Mud Splash','Turbo Tunnel','Boulder Bend','Dust Bowl','Lightning Loop','Tire Mountain','Canyon Jump','Rocket Ramp','Crush Corner','Sandstorm'];
function generateCourse(){
  const route=shuffled(pool).slice(0,6);
  const names=shuffled(landmarks).slice(0,6);
  const reverse=rand(0,1);
  // Mirror a bend, switchback or slalom, then vary the position of every gate.
  const layouts=[
    [[100,284],[350,260],[640,283],[886,186],[670,71],[390,88],[114,74]],
    [[102,285],[108,78],[363,108],[474,276],[724,284],[897,183],[715,66]],
    [[104,240],[248,67],[383,283],[508,76],[635,274],[765,70],[898,219]]
  ];
  const track=layouts[rand(0,layouts.length-1)]
    .map(([x,y],i)=>({
      x:(reverse?1000-x:x)+rand(-22,22),
      y:y+rand(-21,21),
      name:names[i] || 'Finish line'
    }));
  return {route,track,onMap:true};
}
function roadPath(track){
  // Smooth bends through each randomized checkpoint.
  let path='M'+track[0].x+' '+track[0].y;
  for(let i=1;i<track.length;i++){
    const a=track[i-1],b=track[i],prev=track[i-2]||a,next=track[i+1]||b;
    path+=' C'+[a.x+(b.x-prev.x)/6,a.y+(b.y-prev.y)/6,b.x-(next.x-a.x)/6,b.y-(next.y-a.y)/6,b.x,b.y].join(' ');
  }
  return path;
}
function position(point){
  return `left:${point.x/10}%;top:${point.y/3.6}%`;
}
function showCourse(stop,moving=false){
  const {track,route}=state;
  const finish=stop===route.length;
  const point=track[stop], from=track[moving?stop-1:stop], next=track[stop+1] || point;
  const flip=(moving?point.x-from.x:next.x-point.x)<0;
  phase='map';
  round=finish?FINISH:route[stop];
  band.change(5); scores();
  $('.stage').hidden=$('#route').hidden=$('#backToMap').hidden=true;
  $('#collection').disabled=$('#shop').disabled=$('#settings').disabled=false;
  course.hidden=false;
  const title=finish?'Finish line!':`Tile ${stop+1} · ${point.name}`;
  const resuming=state.question || state.turn%2;
  const action=finish?'Open Free Chest':resuming?'Resume trials':'Start trials';
  const tip=finish?`${state.score} of 24 stars · +${state.earned} coins!`:
    `${games[round].name} · ${2-state.turn%2} ${state.turn%2?'trial':'trials'} to move!`;
  const path=roadPath(track);
  course.innerHTML=`
    <h2>${title}</h2>
    <div class="track">
      <svg viewBox="0 0 1000 360" preserveAspectRatio="none" aria-hidden="true">
        <path stroke="#73362b" stroke-width="63" d="${path}"/>
        <path stroke="#fff6de" stroke-width="57" d="${path}"/>
        <path stroke="#f14d2b" stroke-width="57" stroke-dasharray="21 21" d="${path}"/>
        <path stroke="#413656" stroke-width="44" d="${path}"/>
        <path stroke="#ffdb6f" stroke-width="5" stroke-dasharray="18 13" d="${path}"/>
      </svg>
      ${track.map((tile,i)=>`<div class="checkpoint ${i===stop?'here':i<stop?'passed':''}" style="${position(tile)}"
        title="${tile.name}" ${i===stop?'aria-current="step"':''}>
        ${i===route.length?icon('cup'):art(games[route[i]].map)}
        <b>${i<stop?'✓':i===route.length?'★':i+1}</b></div>`).join('')}
      <div class="racer" style="${position(point)};--face:${flip?-1:1}">${art('truck')}</div>
    </div>
    <div class="pit"><p>${tip}</p><button class="primary" id="drive">${finish?icon('cup'):icon('dice')}${action}</button></div>`;
  announce(title+'. '+tip);
  const drive=$('#drive');
  drive.onclick=()=>{
    if(phase!=='map' || drive.disabled) return;
    state.onMap=false;
    save();
    if(finish){
      openChest(true);
    }else{
      band.play('rev');
      enter();
    }
  };
  $('.here').onclick=()=>drive.click();
  if(moving) driveToTile(from,point,finish,drive);
}
async function driveToTile(from,to,finish,button){
  const truck=$('.racer');
  if(state.settings.motion){
    button.disabled=true;
    band.play('rev');
    const dx=(from.x-to.x)/10,dy=(from.y-to.y)/3.6;
    const jump=truck.animate([0,.16,.36,.58,.82,.89,1].map((offset,i)=>{
      const fraction=[1,1,.75,.39,0,0,0][i];
      return {offset,left:to.x/10+dx*fraction+'%',top:to.y/3.6+dy*fraction+'%',
        transform:`translate(-50%,${[-68,-62,-107,-133,-68,-55,-68][i]}%) rotate(${[0,-12,-20,-4,8,2,0][i]*(dx>0?-1:1)}deg)`};
    }),{duration:1240,easing:'ease-in-out'});
    await delay(906);
    if(!truck.isConnected) return;
    band.play('land');
    if(state.settings.motion){
      truck.classList.add('dust');
      truck.parentElement.classList.add('impact');
    }
    await jump.finished.catch(()=>{});
    if(!truck.isConnected) return;
    button.disabled=false;
  }else band.play('land');
  if(finish){
    truck.classList.add('victory');
    band.play('horn');confetti(true);
  }
}
$('#backToMap').onclick=()=>{
  if(phase!=='ready' && phase!=='question') return;
  state.onMap=true;
  save(); enter();
};
loadLibrary();
home();

