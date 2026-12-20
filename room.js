// The illustrated room scales with the play area. Theme colors are shared with the shop swatches.
const roomViews=['valley','garden','bay','space'];
function roomInterior(theme){
  const boards=Array.from({length:17},(_,i)=>{
    const x=500+(i-8)*75;
    return `<path d="M${x} 242L${500+(x-500)*1.9} 540"/>`;
  }).join('');
  const trim=Array.from({length:19},(_,i)=>`<use href="#rugJewel" transform="translate(500 382) scale(1 .285) rotate(${i*360/19}) translate(0 -352) scale(1 1.6)"/>`).join('');
  return `<svg class="interior" viewBox="0 0 1000 540" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="roomWall" x2="0" y2="1">
        <stop stop-color="var(--shade)"/><stop offset=".48" stop-color="var(--wall)"/><stop offset="1" stop-color="var(--shade)"/>
      </linearGradient>
      <linearGradient id="roomBrass" x2=".3" y2="1">
        <stop stop-color="#fffb9c"/><stop offset=".25" stop-color="#ffb22f"/><stop offset=".46" stop-color="#fffba0"/><stop offset=".8" stop-color="#f99428"/><stop offset="1" stop-color="#c96621"/>
      </linearGradient>
      <linearGradient id="roomWood" x2="0" y2="1">
        <stop stop-color="#773451"/><stop offset=".18" stop-color="#da7849"/><stop offset=".5" stop-color="#ffbd70"/><stop offset="1" stop-color="#cd673f"/>
      </linearGradient>
      <linearGradient id="velvet" x2="1" y2=".1">
        <stop stop-color="var(--fold)"/><stop offset=".25" stop-color="var(--fabric)"/><stop offset=".47" stop-color="var(--fold)"/>
        <stop offset=".7" stop-color="var(--fabric)"/><stop offset="1" stop-color="var(--fold)"/>
      </linearGradient>
      <radialGradient id="roomCarpet">
        <stop stop-color="var(--wall)"/><stop offset="1" stop-color="var(--shade)"/>
      </radialGradient>
      <radialGradient id="lampGlow">
        <stop stop-color="var(--bulb)" stop-opacity=".82"/><stop offset="1" stop-color="var(--bulb)" stop-opacity="0"/>
      </radialGradient>
      <pattern id="wallPrint" width="48" height="64" patternUnits="userSpaceOnUse">
        <path d="M24 0 0 32 24 64 48 32Z" fill="none" stroke="#fff" opacity=".09" stroke-width="2"/>
        <path d="M24 20Q25 31 32 32Q25 33 24 44Q23 33 16 32Q23 31 24 20" fill="#fff" opacity=".23"/>
      </pattern>
      <pattern id="panels" width="56" height="60" patternUnits="userSpaceOnUse">
        <path fill="var(--shade)" d="M0 0H56V60H0Z"/>
        <rect x="6" y="5" width="44" height="50" rx="6" fill="var(--wall)" stroke="#231448" stroke-opacity=".6" stroke-width="4"/>
      </pattern>
      <clipPath id="roomArch"><path d="M324 198V119C324 2 676 2 676 119V198Z"/></clipPath>
      <g id="rugJewel"><path fill="#ffe58a" d="M0-13 6 0 0 13-6 0Z"/></g>
      <g id="roomSide">
        <path fill="#20143c" opacity=".33" d="M0 0H128V251L0 337Z"/>
        <path fill="url(#panels)" d="M0 253 128 196V248L0 331Z"/>
        <path d="M0 251 128 196H311M0 334 128 248H500" fill="none" stroke="#381a45" stroke-width="17"/>
        <path d="M0 248 128 193H321M0 330 128 245H500" fill="none" stroke="url(#roomBrass)" stroke-width="8"/>
        <path fill="var(--shade)" stroke="#39134e" stroke-width="4" d="M101 0H146V244L101 273Z"/>
        <path fill="var(--wall)" d="M111 0H134V240L111 254Z"/>
        <path fill="url(#roomBrass)" stroke="#421e4e" stroke-width="3" d="M95 231 151 208V246L95 284ZM95 36H151V56H95Z"/>
        <g transform="translate(49 0)">
          <path d="M0 0V90" stroke="#351244" stroke-width="8"/>
          <circle cy="118" r="81" fill="url(#lampGlow)"/>
          <path fill="var(--bulb)" stroke="#522453" stroke-width="4" d="M-21 102Q-31 139 0 154Q31 139 21 102Z"/>
          <path fill="url(#roomBrass)" stroke="#522453" stroke-width="4" d="M-29 106Q-25 81 0 77Q26 81 29 106ZM-13 150H13L0 164Z"/>
          <path d="M-13 114Q-14 123-9 129" stroke="white" stroke-width="6" stroke-linecap="round"/>
        </g>
        <path d="M312 23Q281 126 311 153L286 220Q328 240 359 212L335 149Q380 120 406 23Z" fill="url(#velvet)" stroke="#341746" stroke-width="5"/>
        <path d="M350 30Q337 109 317 139M330 165 339 215" stroke="#fff" opacity=".3" fill="none" stroke-width="5"/>
        <path d="M303 142 341 134 345 151 306 161Z" fill="url(#roomBrass)" stroke="#592139" stroke-width="3"/>
        <path d="M308 153Q275 147 287 173" fill="none" stroke="#ffbe44" stroke-width="5"/>
        <path fill="url(#roomBrass)" d="M287 163 275 193H298Z"/>
      </g>
    </defs>
    <path fill="url(#roomWall)" d="M0 0H1000V338H0Z"/>
    <path fill="url(#wallPrint)" d="M0 0H1000V307H0Z"/>
    <path fill="url(#panels)" d="M128 193H872V250H128Z"/>
    <path fill="url(#roomWood)" d="M128 248H872L1000 333V540H0V333Z"/>
    <g stroke="#762d3a" opacity=".36" stroke-width="3" fill="none">
      ${boards}
      <path d="M74 287H926M0 335H1000M0 396H1000M0 471H1000"/>
    </g>
    <path d="M74 291H926M0 339H1000M0 400H1000M0 475H1000" stroke="#ffdda0" opacity=".48" stroke-width="3"/>
    <ellipse cx="500" cy="391" rx="411" ry="121" fill="#793a46" opacity=".72"/>
    <ellipse cx="500" cy="382" rx="410" ry="122" fill="url(#roomCarpet)" stroke="#44144c" stroke-width="5"/>
    <ellipse cx="500" cy="382" rx="397" ry="114" stroke="#ffe399" fill="none" stroke-width="5"/>
    <ellipse cx="500" cy="382" rx="324" ry="89" stroke="#ffca61" fill="none" stroke-width="3"/>
    ${trim}
    <path d="M500 304 558 354 753 359 600 395 655 446 500 415 343 446 400 395 247 359 441 354Z" fill="#fff" opacity=".14"/>
    <path d="M324 198V119C324 2 676 2 676 119V198Z" fill="#1d1054" stroke="#341740" stroke-width="26"/>
    <path d="M324 198V119C324 2 676 2 676 119V198Z" stroke="url(#roomBrass)" stroke-width="17" fill="none"/>
    <g clip-path="url(#roomArch)">
      <image href="assets/${roomViews[theme]}.webp" x="320" y="29" width="360" height="182" preserveAspectRatio="xMidYMid slice"/>
      <path d="M410 200V38M590 200V38M321 121H680" stroke="#40214d" stroke-width="10"/>
      <path d="M410 200V38M590 200V38M321 121H680" stroke="#ffd583" stroke-width="4"/>
      <path d="M376 198 489 24H527L416 198ZM425 198 537 24H550L438 198Z" fill="#fff" opacity=".14"/>
    </g>
    <rect x="305" y="195" width="390" height="16" rx="8" fill="url(#roomBrass)" stroke="#562749" stroke-width="4"/>
    <use href="#roomSide"/><use href="#roomSide" transform="translate(1000 0) scale(-1 1)"/>
    <path d="M0 0H1000V23H0Z" fill="#391c58"/>
    <rect y="13" width="1000" height="13" fill="url(#roomBrass)"/>
    <path d="M278 0H722Q695 96 575 30Q500 87 425 30Q305 96 278 0Z" fill="url(#velvet)" stroke="#ffcf66" stroke-width="5"/>
    <use href="#star" x="474" y="12" width="52" height="52"/>
  </svg>`;
}

const roomCatalog={
  theme:{label:'Themes',items:[
    {id:0,name:'Star Hall',price:0},
    {id:1,name:'Secret Garden',price:150},
    {id:2,name:'Coral Cove',price:250},
    {id:3,name:'Moon Base',price:400}
  ]},
  decor:{label:'Decorations',items:[
    {id:'plants',name:'Palms',price:40},
    {id:'flags',name:'Party flags',price:55},
    {id:'trophies',name:'Trophies',price:90},
    {id:'friends',name:'Plush pals',price:120}
  ]},
  light:{label:'Lighting',items:[
    {id:'day',name:'Daylight',price:0},
    {id:'sunset',name:'Sunset',price:70},
    {id:'neon',name:'Neon glow',price:110},
    {id:'disco',name:'Disco',price:180}
  ]},
  effect:{label:'Effects',items:[
    {id:'off',name:'Clear',price:0},
    {id:'twinkle',name:'Stardust',price:45},
    {id:'bubbles',name:'Bubbles',price:85},
    {id:'snow',name:'Snowfall',price:130}
  ]}
};
function palm(){
  return `<svg viewBox="0 0 100 142" aria-hidden="true">
    <g stroke="#135143" stroke-width="3" stroke-linejoin="round">
      <path fill="#30a24d" d="M51 103Q49 48 7 48Q14 22 40 45Q21 15 44 3Q61 11 59 42Q78 1 97 35Q65 33 51 103Z"/>
      <path fill="#8ae94f" d="M51 94Q31 62 6 82Q-7 44 39 61Q33 32 57 28Q70 38 56 68Q89 30 98 75Q69 64 51 94Z"/>
      <path fill="#19b878" d="M48 107Q53 80 21 88Q22 57 48 78Q67 47 80 83Q56 79 48 107Z"/>
    </g>
    <path fill="#e67135" stroke="#77274a" stroke-width="4" d="M21 94H79L70 133Q50 143 30 133Z"/>
    <path fill="#ffca65" stroke="#77274a" stroke-width="4" d="M14 89H86V103Q50 113 14 103Z"/>
    <path d="M30 113 38 122 49 114 61 122 71 113" stroke="#ffdf77" stroke-width="5" fill="none"/>
  </svg>`;
}
function flagString(){
  return `<svg viewBox="0 0 300 80" aria-hidden="true">
    <path d="M0 6Q150 76 300 6" fill="none" stroke="#381145" stroke-width="5"/>
    ${['#ff5065','#ffbd15','#23e5ed','#ff6ccd','#80ec3d','#ffb715','#ef426d'].map((color,i)=>{
      const x=23+i*42,y=6+x*(300-x)*140/90000;
      return `<path transform="translate(${x} ${y}) rotate(${23-i*7.7})" d="M-18 0H18L0 34Z" fill="${color}" stroke="#64305d" stroke-width="2"/>`;
    }).join('')}
  </svg>`;
}
function roomOrnament(id,side=0){
  switch(id){
    case 'plants':return palm();
    case 'flags':return flagString();
    case 'friends':return art(side?'penguin':'bunny');
    case 'trophies':return icon('cup');
  }
}
function roomDetails(room){
  const portraits=['fox','dragon'].map((name,i)=>`<span class="portrait side${i}">${art(name)}</span>`).join('');
  const props=room.decor.map(id=>[0,1].map(i=>
    `<span class="prop ${id} side${i}">${roomOrnament(id,i)}</span>`).join('')).join('');
  const particles=room.effect==='off'?'':Array.from({length:24},(_,i)=>
    `<span style="left:${(i*37)%98}%;top:${(i*73)%99}%;animation-delay:-${i*.87}s;animation-duration:${5+i%6}s;--p:${1+i%4*.4}cqw"></span>`).join('');
  return `<div class="backdrop" aria-hidden="true">${roomInterior(room.theme)}${portraits}${props}
    <span class="roomLight"><i></i><i></i><i></i></span>
    <div class="roomFX">${particles}</div></div>`;
}
