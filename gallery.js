// A stand keeps its own pairing, independent of the dice equipped for play.
const standPrices=[0,60,100,160,240,360];
const tiers=[
  {name:'Bronze',price:0,feature:'Bronze pedestal'},
  {name:'Silver',price:60,feature:'Silver pedestal, spotlight and floating dice'},
  {name:'Gold',price:140,feature:'Gold pedestal, crown and sparkling rings'}
];
// Store positions as percentages so a room survives resizing and rotation.
const defaultPlaces=[[50,88],[23,57],[77,57],[20,90],[80,90],[50,57]];
function galleryData(){
  const room=state.gallery??={
    theme:0,unlocked:[0],stands:[{skin:state.skin,mark:state.equipped.marks,tier:0}]
  };
  if(!room.positions){
    Object.assign(room,{positions:defaultPlaces.slice(),purchases:[],decor:[],light:'day',effect:'off'});
    save();
  }
  return room;
}
function roomScene(room,preview=false){
  const stands=room.stands.map((pair,index)=>{
    if(!pair) return '';
    const [x,y]=room.positions[index];
    const label=`Display ${index+1}, ${tiers[pair.tier].name}, ${skins[pair.skin]} with ${dots[pair.mark]}`;
    return `<button class="roomStand" data-display="${index}" aria-label="${label}" title="${label}"
      ${preview?'disabled':''} style="${placeStyle(x,y)}">${podium(pair)}</button>`;
  }).join('');
  return `<div class="roomScene" data-theme="${room.theme}" data-light="${room.light}" data-effect="${room.effect}">
    ${roomDetails(room)}${stands}</div>`;
}
function placeStyle(x,y){
  return `left:${x}%;top:${y}%;z-index:${Math.round(y)};--depth:${.84+(y-55)/210}`;
}
function canPlace(room,index,x,y){
  return room.positions.every(([px,py],i)=>i===index || !room.stands[i] ||
    Math.abs(px-x)>=25 || Math.abs(py-y)>=28);
}
function newStandPosition(room,index){
  const choices=[defaultPlaces[index],...defaultPlaces];
  for(const y of [55,93]) for(let x=14;x<=86;x++) choices.push([x,y]);
  const open=choices.find(([x,y])=>canPlace(room,index,x,y));
  if(open) return open;
  // A stand in the middle can block both rows. Keep each display near its
  // old spot when making room, starting with the ones already on a spot.
  const free=defaultPlaces.slice();
  const distance=([x,y],[a,b])=>Math.hypot(x-a,y-b);
  const nearest=p=>Math.min(...free.map(q=>distance(p,q)));
  const placed=room.positions.map((_,i)=>i).filter(i=>room.stands[i]);
  placed.sort((a,b)=>nearest(room.positions[a])-nearest(room.positions[b]));
  for(const i of placed){
    const p=room.positions[i];
    free.sort((a,b)=>distance(p,a)-distance(p,b));
    room.positions[i]=free.shift();
  }
  return free[0];
}
function galleryRoom(focusIndex=null,moving=false){
  const room=galleryData();
  const count=room.stands.filter(Boolean).length;
  roomPage('Showcase room',`
    ${roomScene(room)}
    <p class="roomHint" role="status">${moving?'Tap the floor to place it or another display to swap.':'Drag a display to move it. Tap it to change the dice.'}</p>
    <div class="galleryLinks">
      ${moving?'<button id="stopMove">Cancel move</button>':`
      <button id="decorate">${icon('spark')} Decorate</button>
      <button id="allDisplays">${icon('cup')} Displays ${count}/6</button>
      <button id="browse">${icon('album')} Collection</button>
      <button id="resume">${mode?'Back to game':'Home'}</button>`}
    </div>`,room.theme,focusIndex===null?'#decorate':`[data-display="${focusIndex}"]`);
  const scene=$('.roomScene');
  if(moving){
    scene.classList.add('placing');
    $(`[data-display="${focusIndex}"]`).classList.add('lifted');
    $('#stopMove').onclick=()=>galleryRoom(focusIndex);
  }else{
    $('#decorate').onclick=()=>decorateRoom();
    $('#allDisplays').onclick=()=>displayList();
  }
  arrangeRoom(scene,room,moving?focusIndex:null);
}
function arrangeRoom(scene,room,placing){
  let drag=null;
  const hint=$('.roomHint');
  const standAt=i=>scene.querySelector(`[data-display="${i}"]`);
  function move(index,x,y,commit,swapWith=-1){
    const stand=standAt(index);
    x=Math.min(86,Math.max(14,Math.round(x)));
    y=Math.min(93,Math.max(55,Math.round(y)));
    const swap=swapWith>=0 && swapWith!==index;
    const valid=swap || canPlace(room,index,x,y);
    scene.querySelector('.swapTarget')?.classList.remove('swapTarget');
    if(swap && !commit) standAt(swapWith).classList.add('swapTarget');
    stand.classList.toggle('blocked',!valid && !commit);
    stand.style.cssText=!valid && commit?placeStyle(...room.positions[index]):placeStyle(x,y);
    if(!commit){
      hint.textContent=swap?'Let go to swap displays.':valid?'Let go to place your display.':'Find an open spot or drag onto another display.';
      return;
    }
    if(!valid){
      hint.textContent='Too close! Try an open spot.';
      return;
    }
    if(swap){
      const old=room.positions[index];
      room.positions[index]=room.positions[swapWith];
      room.positions[swapWith]=old;
      standAt(swapWith).style.cssText=placeStyle(...old);
      stand.style.cssText=placeStyle(...room.positions[index]);
    }else room.positions[index]=[x,y];
    save();
    if(placing!==null) galleryRoom(index);
    else hint.textContent=swap?'Displays swapped!':'Display moved! Tap it to change your dice.';
    gallerySound(0);
  }
  scene.onkeydown=e=>{
    const stand=e.target.closest('[data-display]');
    const arrows={ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowUp:[0,-4],ArrowDown:[0,4]};
    if(!stand || !arrows[e.key]) return;
    e.preventDefault();
    const i=+stand.dataset.display,[x,y]=room.positions[i],[dx,dy]=arrows[e.key];
    move(i,x+dx,y+dy,true);
  };
  scene.onpointerdown=e=>{
    const stand=e.target.closest('[data-display]');
    if(!stand || placing!==null || drag || e.button!==0) return;
    const index=+stand.dataset.display;
    stand.setPointerCapture(e.pointerId);
    drag={stand,index,id:e.pointerId,startX:e.clientX,startY:e.clientY,active:false};
  };
  function track(e,finish){
    if(!drag || e.pointerId!==drag.id) return;
    const {stand,index,startX,startY}=drag;
    const dx=e.clientX-startX,dy=e.clientY-startY;
    if(!drag.active && Math.hypot(dx,dy)>5){
      drag.active=true;
      stand.classList.add('lifted');
    }
    if(drag.active){
      const [x,y]=room.positions[index],rect=scene.getBoundingClientRect();
      const target=room.positions.findIndex(([px,py],i)=>i!==index && room.stands[i] &&
        Math.abs(x+dx/rect.width*100-px)<12 && Math.abs(y+dy/rect.height*100-py)<14);
      move(index,x+dx/rect.width*100,y+dy/rect.height*100,finish,target);
    }
    if(finish){
      const tap=!drag.active;
      drag=null;
      stand.classList.remove('lifted');
      if(tap) editStand(index);
    }
  }
  scene.onpointermove=e=>track(e,false);
  scene.onpointerup=e=>track(e,true);
  scene.onlostpointercapture=scene.onpointercancel=e=>{
    if(drag?.id!==e.pointerId) return;
    drag.stand.style.cssText=placeStyle(...room.positions[drag.index]);
    drag.stand.classList.remove('lifted','blocked');
    scene.querySelector('.swapTarget')?.classList.remove('swapTarget');
    drag=null;
  };
  scene.onclick=e=>{
    const stand=e.target.closest('[data-display]');
    if(placing!==null){
      const rect=scene.getBoundingClientRect();
      if(stand) move(placing,...room.positions[placing],true,+stand.dataset.display);
      else if(e.detail) move(placing,100*(e.clientX-rect.left)/rect.width,100*(e.clientY-rect.top)/rect.height,true);
    }else if(stand && !e.detail) editStand(+stand.dataset.display);
  };
}
function displayList(){
  const room=galleryData();
  const stands=standPrices.map((price,index)=>{
    const pair=room.stands[index];
    return `<button class="stand" data-stand="${index}">
      ${podium(pair)}
      ${pair?`<b>${skins[pair.skin]}</b><small>${dots[pair.mark]} · ${tiers[pair.tier].name}</small>`:
      `<b>Locked</b><small>Unlock ${coinPrice(price)}</small>`}
    </button>`;
  }).join('');
  roomPage('Displays',`
    <p>Pick a display to change it or unlock a new one.</p>
    <div class="standGrid">${stands}</div>
    <div class="galleryLinks"><button id="returnRoom">Back to room</button></div>`,room.theme,'[data-stand="0"]');
  $('.standGrid').onclick=e=>{
    const stand=e.target.closest('[data-stand]');
    if(stand) editStand(+stand.dataset.stand);
  };
  $('#returnRoom').onclick=()=>galleryRoom();
}
function coinPrice(price){
  return `${icon('coin')} ${price}`;
}
function roomPage(title,body,theme,focus){
  $('#content').innerHTML=`<section class="gallery" data-theme="${theme}">
    <h2 id="dialogTitle">${title}</h2>
    <div class="vault">${coinPrice(state.coins)}</div>
    ${body}</section>`;
  if(!popup.open) popup.showModal();
  settings();
  popup.scrollTop=0;
  $(focus)?.focus({preventScroll:true});
}
function podium(pair){
  return `<span class="podium" data-tier="${pair?.tier??-1}">
    ${pair?`<span class="exhibit" data-skin="${pair.skin}" data-mark="${pair.mark}">
       ${die(5,'a')}${die(4,'b')}
     </span>`:icon('lock')}
    <span class="plinth"></span></span>`;
}
function purchaseButton(label,price){
  return `<button id="commitDisplay" ${price>state.coins?'disabled':''}>${label}${price?' · '+coinPrice(price):''}</button>
    ${price>state.coins?`<small>Earn ${price-state.coins} more coins.</small>`:''}`;
}
function editStand(index){
  const room=galleryData(),current=room.stands[index];
  const draft=current?{...current}:{skin:state.skin,mark:state.equipped.marks,tier:0};
  const next=current && tiers[current.tier+1];
  let tab='colors';
  roomPage('Display '+(index+1),`
    <div class="standEditor">
      <div class="displayModel">
        <div id="standPreview"></div>
        <div id="comboName" aria-live="polite"></div>
        <p id="tierDetails"></p>
        ${next?'<button id="previewUpgrade"></button>':''}
      </div>
      <div class="controls">
        <div class="galleryTabs"><button data-picker="colors">Dice</button><button data-picker="marks">Dots</button></div>
        <div id="swatches"></div>
        <small>Choose from your collection.</small>
      </div>
    </div>
    <div class="galleryLinks">
      <button id="returnRoom">Back to room</button>
      ${current?'<button id="moveDisplay">Move</button>':''}
      <div id="commitArea"></div>
    </div>`,room.theme,'[data-picker="colors"]');
  function renderPicker(){
    const diceTab=tab==='colors';
    const selected=diceTab?draft.skin:draft.mark;
    for(const button of document.querySelectorAll('[data-picker]')){
      button.setAttribute('aria-pressed',button.dataset.picker===tab);
    }
    const list=$('#swatches');
    list.innerHTML=ownedItems(tab).map(id=>`
      <button data-choice="${id}" aria-pressed="${id===selected}">
        <span class="swatchPair" data-skin="${diceTab?id:draft.skin}" data-mark="${diceTab?draft.mark:id}">
          ${die(5,'a')}${diceTab?die(4,'b'):''}
        </span>
        ${catalog[tab][id]}
      </button>`).join('');
    const choice=list.querySelector('[aria-pressed=true]');
    if(choice) list.scrollTop=choice.offsetTop-list.clientHeight/2+choice.offsetHeight/2;
  }
  function preview(){
    const upgrade=current && draft.tier!==current.tier;
    const price=!current?standPrices[index]:upgrade?next.price:0;
    // Switching to placement leaves this editor. Keep unsaved choices here.
    if(current) $('#moveDisplay').hidden=upgrade || draft.skin!==current.skin || draft.mark!==current.mark;
    $('#standPreview').innerHTML=podium(draft);
    $('#comboName').textContent=skins[draft.skin]+' + '+dots[draft.mark];
    $('#tierDetails').textContent=tiers[draft.tier].feature;
    if(next) $('#previewUpgrade').innerHTML=upgrade?'Keep '+tiers[current.tier].name:
      'Preview '+next.name+' · '+coinPrice(next.price);
    $('#commitArea').innerHTML=purchaseButton(!current?'Unlock & display':upgrade?'Upgrade & save':'Save display',price);
    $('#commitDisplay').onclick=()=>{
      if(!state.owned.includes(draft.skin) || !state.collection.marks.includes(draft.mark)) return;
      if(!spendCoins(price)) return;
      if(!current) room.positions[index]=newStandPosition(room,index);
      room.stands[index]={...draft};
      save();
      galleryRoom(index);
      gallerySound(price);
    };
  }
  $('.galleryTabs').onclick=e=>{
    const button=e.target.closest('[data-picker]');
    if(!button) return;
    tab=button.dataset.picker;
    renderPicker();
  };
  $('#swatches').onclick=e=>{
    const button=e.target.closest('[data-choice]');
    if(!button) return;
    draft[tab==='colors'?'skin':'mark']=+button.dataset.choice;
    $('#swatches [aria-pressed=true]')?.setAttribute('aria-pressed',false);
    button.setAttribute('aria-pressed',true);
    preview();
  };
  if(next) $('#previewUpgrade').onclick=()=>{
    draft.tier=draft.tier===current.tier?current.tier+1:current.tier;
    preview();
  };
  if(current) $('#moveDisplay').onclick=()=>galleryRoom(index,true);
  $('#returnRoom').onclick=()=>current?galleryRoom(index):displayList();
  renderPicker();
  preview();
}
function roomSample(category,id){
  if(category==='decor') return roomOrnament(id);
  if(category==='theme') return art(roomViews[id]);
  if(category==='light') return `<span class="lightSample" data-light="${id}"></span>`;
  if(id==='off') return icon('spark');
  if(id==='twinkle') return icon('star');
  if(id==='snow') return '<span class="flake">❄</span>';
  return '<span class="bubbleSample"></span>';
}
function decorateRoom(category='decor',selected=null){
  const room=galleryData(),section=roomCatalog[category];
  const active=id=>category==='decor'?room.decor.includes(id):room[category]===id;
  const owned=item=>!item.price || (category==='theme'?room.unlocked.includes(item.id):room.purchases.includes(item.id));
  const item=section.items.find(option=>option.id===selected);
  const draft={...room};
  if(item){
    if(category==='decor') draft.decor=active(selected)?room.decor.filter(id=>id!==selected):[...room.decor,selected];
    else draft[category]=selected;
  }
  const price=item && !owned(item)?item.price:0;
  const action=price?'Buy & use':active(selected)?'Remove':'Use';
  const canApply=item && (category==='decor' || !active(selected));
  const tabs=Object.entries(roomCatalog).map(([key,group])=>`
    <button data-part="${key}" aria-pressed="${key===category}">${group.label}</button>`).join('');
  const options=section.items.map((option,i)=>`
    <button data-option="${i}" aria-pressed="${option===item}">
      <span class="roomSample">${roomSample(category,option.id)}</span>
      ${option.name}
      <small>${active(option.id)?'✓ In use':owned(option)?'Owned':coinPrice(option.price)}</small>
    </button>`).join('');
  roomPage('Decorate',`
    <div class="decorEditor">
      ${roomScene(draft,true)}
      <div class="furnishings">
        <div class="galleryTabs">${tabs}</div>
        <div class="roomOptions">${options}</div>
        <div class="galleryLinks"><button id="returnRoom">Back to room</button>
          ${canApply?`<div id="commitArea">${purchaseButton(action,price)}</div>`:
            `<small>${item?'Already in use':'Tap an item to preview it.'}</small>`}
        </div>
      </div>
    </div>`,draft.theme,item?`[data-option="${section.items.indexOf(item)}"]`:`[data-part="${category}"]`);
  $('.galleryTabs').onclick=e=>{
    const button=e.target.closest('[data-part]');
    if(button) decorateRoom(button.dataset.part);
  };
  $('.roomOptions').onclick=e=>{
    const button=e.target.closest('[data-option]');
    if(button) decorateRoom(category,section.items[+button.dataset.option].id);
  };
  $('#returnRoom').onclick=()=>galleryRoom();
  if(canApply) $('#commitDisplay').onclick=()=>{
    if(!spendCoins(price)) return;
    if(price) (category==='theme'?room.unlocked:room.purchases).push(selected);
    room[category]=draft[category];
    save();
    decorateRoom(category);
    gallerySound(price);
  };
}
function gallerySound(price){
  band.start();
  band.apply({...state.settings,music:false},document.hidden);
  band.play(price?'open':'key',4);
}

