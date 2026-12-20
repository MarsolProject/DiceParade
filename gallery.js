// A stand keeps its own pairing, independent of the dice equipped for play.
const standPrices=[0,60,100,160,240,360];
const tiers=[
  {name:'Bronze',price:0,feature:'Bronze pedestal'},
  {name:'Silver',price:60,feature:'Silver pedestal, spotlight and floating dice'},
  {name:'Gold',price:140,feature:'Gold pedestal, crown and sparkling rings'}
];
const roomThemes=[
  {name:'Star Hall',price:0},
  {name:'Secret Garden',price:150},
  {name:'Coral Cove',price:250},
  {name:'Moon Base',price:400}
];
function galleryData(){
  if(!state.gallery){
    state.gallery={
      theme:0,unlocked:[0],
      stands:[{skin:state.skin,mark:state.equipped.marks,tier:0}]
    };
    save();
  }
  return state.gallery;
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
function galleryRoom(focusIndex=null){
  const room=galleryData();
  const stands=standPrices.map((price,index)=>{
    const pair=room.stands[index];
    return `<button class="stand" data-stand="${index}" aria-label="Display ${index+1}, ${pair?
      tiers[pair.tier].name+', '+skins[pair.skin]+' with '+dots[pair.mark]:'locked, '+price+' coins'}">
      ${podium(pair)}
      ${pair?`<b>${skins[pair.skin]}</b><small>${dots[pair.mark]} · ${tiers[pair.tier].name}</small>`:
      `<b>Locked</b><small>Unlock ${coinPrice(price)}</small>`}
    </button>`;
  }).join('');
  roomPage('Showcase room',`
    <p>Pick a stand to display your favorite dice and dots.</p>
    <div class="standGrid">${stands}</div>
    <div class="galleryLinks">
      <button id="decorate">${icon('spark')} Room themes</button>
      <button id="browse">${icon('album')} Collection</button>
      <button id="resume">${mode?'Back to game':'Home'}</button>
    </div>`,room.theme,focusIndex===null?'#decorate':`[data-stand="${focusIndex}"]`);
  $('.standGrid').onclick=e=>{
    const stand=e.target.closest('[data-stand]');
    if(stand) editStand(+stand.dataset.stand);
  };
  $('#decorate').onclick=()=>decorateRoom(room.theme);
}
function picker(type,label,id){
  const options=ownedItems(type).map(n=>
    `<option value="${n}" ${id===n?'selected':''}>${catalog[type][n]}</option>`).join('');
  return `<label>${label}<select id="pick-${type}">${options}</select></label>`;
}
function purchaseButton(label,price){
  return `<button id="commitDisplay" ${price>state.coins?'disabled':''}>${label}${price?' · '+coinPrice(price):''}</button>
    ${price>state.coins?`<small>Earn ${price-state.coins} more coins.</small>`:''}`;
}
function editStand(index){
  const room=galleryData(),current=room.stands[index];
  const draft=current?{...current}:{skin:state.skin,mark:state.equipped.marks,tier:0};
  const next=current && tiers[current.tier+1];
  roomPage('Display '+(index+1),`
    <div class="standEditor">
      <div id="standPreview">${podium(draft)}</div>
      <div class="controls">
        ${picker('colors','Dice',draft.skin)}
        ${picker('marks','Dots',draft.mark)}
        ${next?`<button id="previewUpgrade">Preview ${next.name} · ${coinPrice(next.price)}</button>`:''}
        <p id="tierDetails"></p>
        <div id="commitArea"></div>
      </div>
    </div>
    <div class="galleryLinks"><button id="returnRoom">Back to room</button></div>`,room.theme,'#pick-colors');
  function preview(){
    draft.skin=+$('#pick-colors').value;
    draft.mark=+$('#pick-marks').value;
    const upgrade=current && draft.tier!==current.tier;
    const price=!current?standPrices[index]:upgrade?next.price:0;
    $('#standPreview').innerHTML=podium(draft);
    $('#tierDetails').textContent=tiers[draft.tier].feature;
    if(next) $('#previewUpgrade').innerHTML=upgrade?'Keep '+tiers[current.tier].name:
      'Preview '+next.name+' · '+coinPrice(next.price);
    $('#commitArea').innerHTML=purchaseButton(!current?'Unlock & display':upgrade?'Upgrade & save':'Save display',price);
    $('#commitDisplay').onclick=()=>{
      if(!state.owned.includes(draft.skin) || !state.collection.marks.includes(draft.mark)) return;
      if(!spendCoins(price)) return;
      room.stands[index]={...draft};
      save();
      galleryRoom(index);
      gallerySound(price);
    };
  }
  $('#pick-colors').onchange=$('#pick-marks').onchange=preview;
  if(next) $('#previewUpgrade').onclick=()=>{
    draft.tier=draft.tier===current.tier?current.tier+1:current.tier;
    preview();
  };
  $('#returnRoom').onclick=()=>galleryRoom(index);
  preview();
}
function decorateRoom(selected){
  const room=galleryData(),theme=roomThemes[selected];
  const price=room.unlocked.includes(selected)?0:theme.price;
  const tabs=roomThemes.map((t,i)=>`<button data-room="${i}" aria-pressed="${i===selected}">
    ${t.name}<small>${room.theme===i?'✓ Active':room.unlocked.includes(i)?'Owned':coinPrice(t.price)}</small>
    </button>`).join('');
  roomPage('Room themes',`
    <div class="themePreview">${podium(room.stands[0])}</div>
    <div class="themeOptions">${tabs}</div>
    <div class="galleryLinks"><button id="returnRoom">Back to room</button>
      ${room.theme!==selected?purchaseButton(price?'Unlock & use':'Use theme',price):''}
    </div>`,selected,`[data-room="${selected}"]`);
  $('.themeOptions').onclick=e=>{
    const btn=e.target.closest('[data-room]');
    if(btn) decorateRoom(+btn.dataset.room);
  };
  $('#returnRoom').onclick=()=>galleryRoom();
  if($('#commitDisplay')) $('#commitDisplay').onclick=()=>{
    if(!spendCoins(price)) return;
    if(price) room.unlocked.push(selected);
    room.theme=selected;
    save();
    galleryRoom();
    gallerySound(price);
  };
}
function gallerySound(price){
  band.start();
  band.apply({...state.settings,music:false},document.hidden);
  band.play(price?'open':'key',4);
}

