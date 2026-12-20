// Saved item IDs are indexes. Keep existing entries in place when adding more.
const skins = [
  'Classic', 'Berry', 'Lagoon', 'Sunset', 'Orchard', 'Cosmic', 'Candy',
  'Galaxy', 'Camouflage', 'Rainbow Flow', 'Tiger', 'Candy Cane', 'Aurora',
  'Lava', 'Crystal', 'Pixel Land', 'Neon Grid', 'Dragon Scales', 'Melon',
  'Honeycomb', 'Ocean Wave', 'Race Day', 'Gold Rush', 'Hologram',
  'Solar Eclipse', 'Neon City', 'Jelly Jam', 'Dragon Fire', 'Lava Lamp',
  'Disco Fever', 'Meteor Rush', 'Frost Bloom', 'Thunder Pop', 'Sky Candy',
  'Prism Pulse', 'Star Portal',
  'Moon Garden', 'Bubblegum', 'Cyber Circuit', 'Citrus Twist', 'Peacock',
  'Rocket Ride', 'Ruby Crown', 'Koi Pond', 'Jungle Cat', 'Rainbow Road',
  'Haunted Sky', 'Clockwork', 'Phoenix Wings', 'Cosmic Whirl'
];
const dots = [
  'Dots', 'Stars', 'Hearts', 'Diamonds', 'Flowers', 'Bolts', 'Moons',
  'Cherry', 'Mint', 'Blue Ice', 'Onyx', 'Golden Stars', 'Ruby Hearts',
  'Amethyst', 'Lime Bolts', 'Peach Rings', 'Disco Dots', 'Rainbow',
  'Fireflies', 'Bubbles', 'Pink Bloom', 'Sunbursts', 'Neon Pulse', 'Comets',
  'Pinwheels', 'Lava Hearts', 'Power Gems', 'Black Holes', 'Nova Stars', 'Plasma Orbs'
];

const partyPalette = ['#ff435b','#ffbf13','#139bff','#9240ff','#06cc89'];
const showers = [
  ['Paper',['paper']], ['Stars',['star']], ['Hearts',['heart']],
  ['Diamonds',['diamond']], ['Flowers',['flower']], ['Bolts',['bolt']], ['Moons',['moon']],
  ['Galaxy',['star','moon','spark'],['#c266ff','#fff7c0','#36ceff'],'glow'],
  ['Gold Rush',['coin','spark'],['#ffba04','#fff186','#ff8b02'],'shine'],
  ['Cherry Pop',['heart','heart','spark'],['#ff1645','#ff69b4','#d5006c']],
  ['Snow Day',['snow','spark'],['#b8f4ff','#378fff','#eefaff'],'glow'],
  ['Jungle',['leaf'],['#66cf20','#0ab563','#fcce12']],
  ['Rainbow',['ribbon'],partyPalette,'rainbow'],
  ['Embers',['flame','spark'],['#ff4900','#ffae00','#ffda05'],'glow'],
  ['Ocean Foam',['bubble'],['#079fff','#03dcd8','#8d83ff']],
  ['Star Power',['star'],partyPalette,'shift'],
  ['Orchids',['flower','leaf'],['#ff66de','#59d589','#b42af8']],
  ['Neon Night',['bolt','ring','triangle'],['#13ffda','#ff33ee','#8b65ff'],'glow'],
  ['Peppermint',['candy'],['#fc2544','#1cb173','#e91276']],
  ['Treasure',['gem','coin','diamond'],['#24baff','#ffb923','#ff3263'],'shine'],
  ['Sunshine',['sun','spark'],['#ffcb10','#ffa100','#ffe848']],
  ['Fireworks',['spark','star','ring'],partyPalette,'glow'],
  ['Pixel Party',['pixel','plus','square'],['#00ddca','#ff58bc','#ffcb08'],'shift'],
  ['Prism Rain',['gem','diamond','spark'],partyPalette,'rainbow'],
  ['Solar Flares',['sun','flame','spark'],['#ff621a','#ffad09','#ffff62'],'glow','nova'],
  ['Moon Dance',['moon','star','spark'],['#f9dbff','#ac82ff','#27ffed'],'glow','spiral'],
  ['Love Beams',['heart','spark','heart'],['#f92593','#ffb3ea','#ff434d'],'shine','nova'],
  ['Laser Dash',['bolt','triangle','spark'],['#ff20b2','#00ffd9','#fbe823'],'shift','rush'],
  ['Butterflies',['wing','flower','wing'],partyPalette,'rainbow','spiral'],
  ['Supernova',['nova','ring','nova'],partyPalette,'rainbow','nova']
];
const CHEST_PRICE=20;
const catalog={colors:skins,marks:dots,burst:showers.map(item=>item[0])};
const categories={colors:'Dice styles',marks:'Dice dots',burst:'Confetti'};

function particle(id,index) {
  const [,motifs,palette=partyPalette,light='plain']=showers[id];
  const piece=document.createElement('i');
  piece.dataset.shape=id;
  piece.dataset.motif=motifs[index%motifs.length];
  piece.dataset.light=light;
  piece.style.setProperty('--tone',palette[index%palette.length]);
  piece.style.animationDelay=-(index%7)*.29+'s';
  return piece;
}

// Start from a common point for expanding rings, double spirals and diagonal trails.
function burstPath(pattern,i,total,w,h) {
  const angle=i/total*Math.PI*2;
  const radius=0.52+(i%3)*.24;
  return Array.from({length:13},(_,step)=>{
    const t=step/12;
    const turn=angle+(pattern==='spiral'?t*Math.PI*(i%2?1:-1):0);
    const reach=radius*(1-(1-t)**2);
    let x=Math.cos(turn)*w*.48*reach;
    let y=Math.sin(turn)*h*.45*reach;
    if(pattern==='rush') {
      x=(i/total-.5)*w*1.4+(.5-t)*w*.55;
      y=h*(t-.5);
    }
    const scale=Math.min(1,t*6)*(1.3-.7*t);
    return {transform:`translate(${x}px,${y}px) rotate(${i*31+t*290}deg) scale(${scale})`,opacity:Math.min(1,(1-t)*3)};
  });
}

// The same particles and trajectories are used for live celebrations and previews.
function confetti(big=false,host=$('#effects'),id=state.equipped.burst) {
  const preview=host.id==='showcase';
  if(!state.settings.motion) return;
  const width=host.clientWidth,height=host.clientHeight;
  const pattern=showers[id][4];
  const total=preview?35:big?80:24;
  for(let i=0;i<total;i++){
    const piece=particle(id,i);
    if(pattern){
      piece.style.left=piece.style.top='50%';
      host.append(piece);
      const frames=burstPath(pattern,i,total,width,height);
      const delay=pattern==='rush'?rand(0,big?850:250):(i%3)*(big?210:80);
      piece.animate(frames,{duration:big?1750:940,delay,fill:'backwards'}).finished.then(()=>piece.remove());
      continue;
    }
    const drift=big?Math.min(95,width*.15):Math.min(290,width*.46);
    const dx=rand(-drift,drift);
    const dy=big?height+50:height*.32;
    const arc=big?height*.26:-height*rand(12,32)/100;
    const spin=rand(180,680)*(i%2?1:-1);
    piece.style.left=big?rand(5,95)+'%':'50%';
    piece.style.top=big?'-28px':'57%';
    host.append(piece);
    piece.animate([
      {transform:'translate(0,0)'},
      {transform:`translate(${dx*.69}px,${arc}px) rotate(${spin*.45}deg)`,offset:.4},
      {transform:`translate(${dx}px,${dy}px) rotate(${spin}deg)`,opacity:0}
    ],{duration:preview?1900:big?2450:1050,delay:rand(0,big?650:110)}).finished.then(()=>piece.remove());
  }
}
