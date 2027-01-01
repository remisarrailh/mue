// The four trails meet at the nursery. Each leg takes one day, including on an open trail.
const hollowClans = [
  {
    name: 'Les Tisseuses', chief: 'Néa', music: 'tisseuses', color: '#70dfd5', resource: 1, rival: 1,
  },
  {
    name: 'Les Carriers', chief: 'Orso', music: 'carriers', color: '#ffa968', resource: 0, rival: 0,
  },
  {
    name: 'Les Glaneurs', chief: 'Silo', music: 'glaneurs', color: '#ffda67', resource: 2, rival: 3,
  },
  {
    name: 'Les Veilleurs', chief: 'Iri', music: 'veilleurs', color: '#db9df8', resource: 1, rival: 2,
  },
];
const hollowResources = ['résine', 'soie', 'pollen'];
const hollowCocoon = [32, 30, 18];
const hollowCost = cost => cost.map((n,i) => n ? n + ' ' + hollowResources[i] : '').filter(Boolean).join(' · ');
const hollowHome = 'La Nurserie';
function newHollows() {
  return {
    wilt: 0, night: null, day: 1, here: -1, page: 'camp', trip: null, stores: [6,0,0],
    clans: hollowClans.map(() => ({open:false, allied:false, guards:0, tower:false, angry:false})),
    threat: null, raids: 0, note: '', born: false,
  };
}
function inHollows() {
  return net.hollows && (!net.hollows.trip||!!net.hollows.stop);
}
function hollowActive(c) {
  return c.open && c.allied && !c.angry;
}
function hollowWatch(h){
  if(!hollowActive(h.clans[3])||h.night==='blackout')return 0;
  return h.night==='annex'?2:1;
}
function hollowForce(h,i){
  if(h.clans[i].owner!=null)return 4;
  return Math.min(3,1+Math.floor(h.raids/2))+Number(h.night==='blackout');
}
function hollowProduction(h,i){
  let amount=3-h.clans[i].guards;
  if(i>=2&&h.night==='mirrors')amount++;
  if(i===2){
    if(h.night==='annex')amount=Math.ceil(amount/2);
    amount=Math.max(0,amount-Math.ceil(h.wilt/3));
  }
  return amount;
}
function hollowDefense(h,i) {
  const c = h.clans[i];
  const r=h.reinforcement;
  const bonus=r?Number(r.ally===i)-Number(r.loser===i):0;
  const fatigue=h.day<c.woundedUntil?1:0;
  const goodwill=h.day<c.mercyUntil?1:0;
  return Math.max(0,bonus-fatigue+goodwill+Number(i<2&&h.pact==='tribute') + (hollowActive(c) ? c.guards : 0) + Number(c.tower) + hollowWatch(h));
}
function hollowYield(h) {
  const income = [h.pact==='tribute'?0:1,caravanRelief(h)?2:0,0];
  h.clans.forEach((c,i) => {
    if (hollowActive(c)) income[hollowClans[i].resource] += hollowProduction(h,i);
  });
  return income;
}
function hollowPay(h,cost) {
  if (cost.some((n,i) => n > h.stores[i])) {
    h.note = 'Il manque ' + hollowCost(cost.map((n,i) => Math.max(0,n-h.stores[i]))) + '.';
    return false;
  }
  cost.forEach((n,i) => h.stores[i] -= n);
  return true;
}
function hollowSchedule(h) {
  if (h.threat || h.born) return;
  const roads = h.clans.map((c,i) => i).filter(i => h.clans[i].open);
  if (!roads.length) return;
  const id = roads[h.raids % roads.length];
  h.threat = {id, day:h.day + 4, force:hollowForce(h,id)};
}
function hollowDay(h) {
  h.day++;
  trailDawn(h);
  if(h.night)h.wilt=Math.max(0,h.wilt-1);
  else if(h.clans[2].heard||h.clans[3].heard)h.wilt=Math.min(6,h.wilt+1);
  const raid = h.threat;
  if (raid && raid.day <= h.day) {
    const c = h.clans[raid.id];
    const defense = hollowDefense(h,raid.id);
    const held = defense >= raid.force;
    const before = hollowYield(h);
    c.open = held;
    if(!held && c.owner!=null) {
      raid.revolt=true;
      delete c.owner;
      c.guards=0;
      c.allied=false;
      if(raid.id<2)h.pact=null;
      else h.night=null;
    }
    const after = hollowYield(h);
    h.report = {...raid, defense, held, lost:before.map((n,i)=>n-after[i]),
      lostWatch: !held && raid.id===3 && c.allied && !c.angry && !raid.revolt};
    h.threat = null;
    h.raids++;
    if (!held && h.here === raid.id) h.page = 'camp';
  }
  const income = hollowYield(h);
  income.forEach((n,i) => h.stores[i] += n);
  h.note = h.report ? '' : 'Récolte  + ' + hollowCost(income);
  hollowSchedule(h);
}
function hollowDistance(h,id) {
  if (id===h.here) return 0;
  return id<0 || h.here<0 ? 1 : 2;
}
function hollowPlan(h,id) {
  if (h.here === id) {
    h.page = 'camp';
    return;
  }
  if (h.here >= 0 && !h.clans[h.here].open && id >= 0) {
    h.note = 'Reprends la route de la Nurserie avant de poursuivre.';
    return;
  }
  h.destination = id;
  h.page = 'travel';
}
function hollowJourney(h,to,days) {
  for (let j=0;j<days;j++) hollowDay(h);
  // A siege can cut off the destination while the caravan is en route.
  h.here = to>=0 && !h.clans[to].open ? -1 : to;
  h.page = 'camp';
  h.note = '';
}
function hollowTravel(h,id) {
  const days = hollowDistance(h,id);
  const blocked = [h.here,id].find(i => i >= 0 && !h.clans[i].open);
  if (blocked !== undefined) {
    h.trip = {id:blocked, to:id, days};
    if(location.hash==='#pistes')h.trip.event=trailDraw(h,blocked,['painting','archive','nest','echo'][blocked]);
    net.silk = null;
    silkPointer = null;
    forestKeys.clear();
    return;
  }
  const event=trailDraw(h,id<0?h.here:id);
  if(event)return trailStop(h,{...event,to:id,days});
  hollowJourney(h,id,days);
}
function nurseryArrival(){
  return {...newHollows(),page:'intro',introStep:0,introAge:0};
}
function hollowArrive() {
  const h = net.hollows ??= nurseryArrival();
  if (h.trip) {
    const {id,to,days} = h.trip;
    hollowJourney(h,to,days ?? hollowDistance(h,to));
    if(h.trip.mode==='supply'){
      hollowResolve(h,id,'delivered');
      if(h.report?.id===id&&!h.report.revolt)h.report=null;
    }else if(h.trip.mode==='hunt'||h.trip.mode==='annex'){
      nightSettle(h,h.trip.mode);
      if(h.report?.id>=2)h.report=null;
    }else if(h.trip.mode) {
      caravanSettle(h,h.trip.mode,h.trip.leader);
      if(h.report?.id<2)h.report=null;
    }
    h.clans[id].open = true;
    h.here = to;
    h.trip = null;
    hollowSchedule(h);
  }
  net.silk = null;
  silkPointer = null;
  forestKeys.clear();
  write();
}
function hollowRetreat() {
  const h = net.hollows;
  if (net.silk?.running) hollowDay(h);
  const mission=h.trip.mode;
  h.trip = null;
  h.page = 'map';
  h.note = mission==='supply'?'Ravitaillement interrompu. Le conflit demeure.':mission ? 'Expédition interrompue. Aucun traité signé.' : 'Retour au camp. La route reste aux mains des ombres.';
  net.silk = null;
  forestKeys.clear();
  silkPointer = null;
  write();
}
function hollowWeave(h) {
  if (hollowSecured(h)<2) {
    h.note = 'Protège au moins deux régions alliées avec une défense chacune.';
    return;
  }
  if (!hollowPay(h,hollowCocoon)) return;
  h.born = true;
  h.threat = null;
  h.page = 'birth';
  h.birthTime = 0;
}
function hollowChime() {
  if (!sound || !window.AudioContext) return;
  fxAudio ??= new AudioContext();
  if (fxAudio.state === 'suspended') fxAudio.resume();
  const t = fxAudio.currentTime;
  for (const hz of [440,660]) {
    const note = fxAudio.createOscillator(), gain = fxAudio.createGain();
    note.frequency.value = hz;
    gain.gain.setValueAtTime(.043,t);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.32);
    note.connect(gain).connect(soundOutput(fxAudio));
    note.start(t);
    note.stop(t+.33);
  }
}
// A short pitched pulse through two vowel resonances per syllable.
const hollowVoices = [
  { pitch:228, wave:'triangle', formant:1.2, pace:.030, bend:1.18 }, // Néa
  { pitch:91, wave:'sawtooth', formant:.72, pace:.044, bend:.78 }, // Orso
  { pitch:310, wave:'square', formant:1.32, pace:.024, bend:1.27 }, // Silo
  { pitch:149, wave:'sawtooth', formant:.96, pace:.036, bend:.92 }, // Iri
];
let hollowSpeech = null;
function hollowSyllable(voice, letter, index) {
  if (!sound || fxAudio?.state !== 'running' || document.hidden) return;
  const audio = fxAudio, start = audio.currentTime;
  const duration = voice.pace * 2.45;
  const vowel = letter.toLowerCase().normalize('NFD')[0];
  const bands = ({a:[780,1180],e:[510,1760],i:[320,2210],o:[480,870],u:[360,1390]})[vowel] || [580,1150];
  const pitch = voice.pitch * (1 + .11*Math.sin(index*1.7));
  const source = audio.createOscillator(), gain = audio.createGain();
  source.type = voice.wave;
  source.frequency.setValueAtTime(pitch,start);
  source.frequency.exponentialRampToValueAtTime(pitch*voice.bend,start+duration);
  source.connect(gain);
  for (const hz of bands) {
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = hz * voice.formant;
    filter.Q.value = 3;
    source.connect(filter).connect(gain);
  }
  gain.gain.setValueAtTime(0,start);
  gain.gain.linearRampToValueAtTime(voice.wave==='square' ? .036 : .072,start+.007);
  gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
  gain.connect(soundOutputs.get(audio) || soundOutput(audio));
  source.start(start);
  source.stop(start+duration);
}
function hollowRead(msg, speaker, dt) {
  if (hollowSpeech?.msg !== msg || hollowSpeech.speaker !== speaker)
    hollowSpeech = {msg,speaker,count:0,delay:0,rest:0};
  const line = hollowSpeech, voice = hollowVoices[speaker];
  line.delay -= dt;
  line.rest -= dt;
  while (line.count < msg.length && line.delay <= 0) {
    const ch = msg[line.count++];
    if (voice && line.rest <= 0 && /[a-zÀ-ÿ]/i.test(ch)) {
      hollowSyllable(voice,ch,line.count);
      line.rest = voice.pace * 2.6;
    }
    line.delay += (voice?.pace ?? .026) + ('.?!'.includes(ch) ? .21 : ch===',' ? .11 : 0);
  }
  return line.count;
}
let hollowButtons = [];
let hollowChoiceDelay = 0;
function hollowSelect(x,y) {
  if (hollowSpeech && hollowSpeech.count < hollowSpeech.msg.length) {
    hollowSpeech.count = hollowSpeech.msg.length;
    hollowChoiceDelay = .28;
    return;
  }
  if (hollowChoiceDelay > 0) return;
  const button = hollowButtons.find(b => x>=b.x && x<b.x+b.w && y>=b.y && y<b.y+b.h);
  if (!button) return;
  hollowButtons = [];
  net.hollows.note = '';
  hollowChime();
  button.action();
  hollowSpeech = null;
  write();
}
