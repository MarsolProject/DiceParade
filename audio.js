// Short, locally synthesized voices. Browsers unlock audio on the first gesture.
const band = (() => {
  let ctx, master, backing, fx, preferences, beat = 0, scene = 0;
  const scale = [262, 294, 330, 349, 392, 440, 494, 523, 587, 659, 698, 784];
  const melodies = [
    [0,2,4,7,5,4,2,4,3,5,7,9,8,7,4,2],
    [7,4,2,0,3,2,0,2,4,7,9,8,7,4,2,4],
    [0,4,7,9,8,7,5,7,4,2,3,5,7,4,2,0],
    [2,4,6,9,7,6,4,2,3,5,7,10,9,7,5,3],
    [4,7,5,7,2,5,3,5,0,4,2,4,5,4,3,2],
    [0,0,4,4,2,3,4,7,5,5,9,9,8,7,5,4],
    [4,5,4,2,0,2,4,7,9,7,4,5,3,2,1,0],
    [7,9,11,9,6,7,8,7,5,4,2,4,3,5,4,2],
    [2,2,5,7,9,7,5,2,3,3,6,8,7,5,4,3],
    [0,4,0,5,0,7,9,7,4,2,4,5,3,2,1,0]
  ];
  function apply(options, stop) {
    preferences = options;
    if (!ctx) return;
    master.gain.value = options.sound && !stop ? .42 : 0;
    backing.gain.value = options.music ? .21 : 0;
    fx.gain.value = options.effects ? .7 : 0;
  }
  function start() {
    if (!window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.connect(ctx.destination);
      backing = ctx.createGain();
      backing.connect(master);
      fx = ctx.createGain();
      fx.connect(master);
      apply(preferences);
      setInterval(tick, 335);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  function tone(hz, delay, length, type = 'sine', volume = .42, bus = fx, slide = 1) {
    if (!ctx || !master.gain.value || !bus.gain.value) return;
    const osc = ctx.createOscillator(), envelope = ctx.createGain(), t = ctx.currentTime + delay;
    osc.type = type;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(hz * slide, t + length);
    envelope.gain.setValueAtTime(.001, t);
    envelope.gain.exponentialRampToValueAtTime(volume, t + .012);
    envelope.gain.exponentialRampToValueAtTime(.0001, t + length);
    osc.connect(envelope).connect(bus);
    osc.start(t);
    osc.stop(t + length);
  }
  function tick() {
    if (!master.gain.value || !backing.gain.value) return;
    const melody = melodies[scene % melodies.length], i = beat++ % 32;
    if (i % 8 !== 7) tone(scale[melody[i % 16]], 0, .45, scene === 1 ? 'sine' : 'triangle', .4, backing);
    if (i % 4 === 0) tone(scale[melody[i % 16]] / 2, 0, .72, 'sine', .54, backing);
    if (scene > 0 && i % 2 === 0) tone(170, 0, .2, 'sine', .34, backing, .3);
    if (scene > 1 && i % 4 === 1) tone(880, .14, .15, 'triangle', .16, backing);
  }
  // Layer two detuned engine harmonics with filtered noise for the tires.
  function truckSound(landing){
    if(!ctx || !master.gain.value || !fx.gain.value) return;
    const t=ctx.currentTime, length=landing ? .31 : 1.02;
    const rumble=ctx.createGain(), filter=ctx.createBiquadFilter();
    filter.type='lowpass';
    filter.frequency.setValueAtTime(landing?740:260,t);
    filter.frequency.exponentialRampToValueAtTime(landing?70:780,t+length*.68);
    rumble.gain.setValueAtTime(.001,t);
    rumble.gain.exponentialRampToValueAtTime(landing ? .39 : .22,t+.025);
    rumble.gain.setValueAtTime(.18,t+length*.62);
    rumble.gain.exponentialRampToValueAtTime(.001,t+length);
    filter.connect(rumble).connect(fx);
    const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*length),ctx.sampleRate);
    const samples=buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++) samples[i]=(Math.random()-.5)*(landing?4:1.2);
    const tires=ctx.createBufferSource();
    tires.buffer=buffer; tires.connect(filter); tires.start(t);
    for(const hz of [62,125]){
      const osc=ctx.createOscillator();
      osc.type=landing?'triangle':'sawtooth';
      osc.frequency.setValueAtTime(hz,t);
      if(!landing){
        osc.frequency.exponentialRampToValueAtTime(hz*1.8,t+.24);
        osc.frequency.exponentialRampToValueAtTime(hz*1.28,t+.35);
        osc.frequency.exponentialRampToValueAtTime(hz*2.45,t+.71);
      }
      osc.frequency.exponentialRampToValueAtTime(landing?34:hz*.8,t+length);
      osc.connect(filter); osc.start(t); osc.stop(t+length);
    }
  }
  function play(name, n = 0) {
    if(name==='accelerate'){
      tone(64+n*.32,0,.44,'triangle',.39,fx,2.1);
      tone(127+n*.64,0,.34,'triangle',.18,fx,1.9);
    }
    if(name==='brake'){
      tone(920,0,.34,'triangle',.21,fx,.38);
      tone(175,.07,.42,'triangle',.36,fx,.31);
    }
    if(name==='rev' || name==='land') truckSound(name==='land');
    if(name==='horn') for(const hz of [330,415]){
      tone(hz,.12,.2,'triangle',.47);
      tone(hz,.36,.65,'triangle',.47,fx,1.15);
    }
    if (name === 'pop') tone(430+n*45,0,.18,'sine',.6,fx,1.9);
    if (name === 'chain') {
      const start=Math.min(6,Math.floor(n/2));
      const notes=n%3===0?[0,2,4,2,4,5]:[0,2,4];
      notes.forEach((note,i)=>tone(scale[start+note],i*.09,.46,'triangle',.65));
    }
    if (name === 'key') tone(scale[n % 10], 0, .45, 'triangle', .65);
    if (name === 'roll') [0,.065,.14,.22,.33,.47].forEach((d, i) => tone(i%2 ? 580 : 400,d,.09,'triangle',.44,fx,.35));
    if (name === 'miss') tone(310,0,.36,'sine',.45,fx,.65);
    if (name === 'hop') tone(330 + n*24,0,.18,'sine',.36,fx,1.6);
    const tune = {
      win:[4,7,9], next:[2,4,5,7,9,11], open:[0,2,4,7,9,11,9,11],
      finale:[0,2,4,7,4,7,9,11,9,7,8,9,11,7]
    }[name];
    tune?.forEach((index, i) => {
      tone(scale[index], i*.105, .5, 'triangle', .65);
      tone(scale[index]*2, i*.105, .35, 'sine', .12);
    });
  }
  return {start, apply, play, change(next) { scene = next; beat = 0; }};
})();
