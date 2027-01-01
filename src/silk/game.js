function onSilkRoad() {
  return behind() && crossing(net.rear) && net.rear.crossingTime >= 41 && location.hash !== '#envol';
}

const silkClamp = (v, min, max) => Math.max(min, Math.min(max, v));
const silkMaxLives = 3;
let silkPointer = null;
function silkState() {
  if (net.silk?.version !== 5) {
    const gifts=net.hollows?.trip?net.hollows.clans.map(c=>c.gear&&hollowActive(c)):[];
    net.silk = {
      version: 5, x: 0, y: 58, aimX: 0, aimY: 58, time: 0, wave: 0,
      lives:silkMaxLives,armor:gifts[1],veil:gifts[0],magnet:gifts[2],extended:gifts[3],score: 0, shield: 0, cooldown: 0, running: false, end: '',
      enemies: [], bolts: [], sparks: [],
      trail: Array.from({length: 10}, () => ({x: 0, y: 58})),
    };
  }
  return net.silk;
}
function silkStart() {
  if (silkState().end === 'CHUTE' || silkEscaping(silkState())) return;
  if (sound && window.AudioContext) {
    fxAudio ??= new AudioContext();
    if (fxAudio.state === 'suspended') fxAudio.resume();
  }
  if (silkState().end) net.silk = null;
  if (!silkState().running && rearTracks.has('ruee')) rearTracks.get('ruee').media.currentTime = 0;
  silkState().running = true;
}
function silkInput(e, x, y) {
  if (inHollows()) {
    if(net.hollows.page==='beacons'&&!net.hollows.report)return nightInput(e,x,y);
    if (e.type === 'pointerdown') hollowSelect(x,y);
    return;
  }
  if (net.hollows?.trip && e.type === 'pointerdown' && !silkState().running && x < 166 && y > 320) {
    hollowRetreat();
    return;
  }
  if (e.type === 'pointerdown') {
    silkStart();
    silkPointer = e.pointerId;
  }
  if (e.pointerId !== silkPointer) return;
  if (e.type === 'pointerup' || e.type === 'pointercancel') {
    silkPointer = null;
    return;
  }
  const s = silkState();
  s.aimX = silkClamp(x / 2 - 160, -124, 124);
  s.aimY = silkClamp(y / 2 - 89 - (e.pointerType === 'touch' ? 23 : 0), -59, 63);
}
function silkKey(e, down) {
  if (inHollows()) return true;
  const key = e.key.toLowerCase();
  if (!['arrowleft','arrowright','arrowup','arrowdown','q','a','d','w','z','s',' ','enter'].includes(key)) return false;
  e.preventDefault();
  if (down && !e.repeat) {
    if (!silkState().end || key === ' ' || key === 'enter') silkStart();
    forestKeys.add(key);
  } else if (!down) forestKeys.delete(key);
  return true;
}
function silkFormation(s,ambush=false) {
  const wave = ambush?0:s.wave++;
  const road = net.hollows?.trip;
  const pattern = road ? wave + road.id : wave;
  const kind = ambush?'wing':wave === silkLastWave() ? 'queen' : road&&wave%4===1 ? roadPatrols[road.id] : ['wing','drone','horn','wing','drone'][pattern % 5];
  const count = kind === 'queen' ? 1 : kind==='ribbon'?10:kind==='auger'||kind==='spore'?4:6 + Math.floor(wave / 5);
  const side = wave % 2 ? 1 : -1;
  for (let j = 0; j < count; j++) {
    const hp = {wing: 1, drone: 1, horn: 2, ribbon:1,auger:2,spore:1,wisp:1,queen: silkQueenHealth()}[kind];
    const x = (j - (count - 1) / 2) * (count > 1 ? 220 / (count - 1) : 0);
    const region=kind==='queen'&&road&&road.mode!=='hunt'?road.id:null;
    s.enemies.push({kind, region, slot:j,hp, x, y: 0, base: x, phase: wave + j * 0.6,
      z: 5 + (roadPatrols.includes(kind)?j*.46:(j%4)*.38), age: 0, side, hit: 0, fire: kind === 'queen' ? 0 : 1 + j * 0.22});
  }
}
function silkBurst(s, obj, color) {
  const scale = 1 / (1 + obj.z);
  const boss = obj.kind === 'queen';
  s.shake = Math.max(s.shake || 0, boss ? 9 : 2.8);
  (s.flashes ??= []).push({x: obj.x * scale, y: obj.y * scale, age: 0, size: (boss ? 76 : 38) * scale});
  for (let j = 0; j < (boss ? 90 : 34); j++) {
    const angle = j * 2.4, speed = (35 + Math.random() * 150) * scale;
    s.sparks.push({x: obj.x * scale, y: obj.y * scale, vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed, life: 0.25 + Math.random() * 0.38, size: j % 4 === 0 ? 4 : 2, color: j % 3 ? color : '#fffad6'});
  }
}
function silkPulse() {
  if (!sound || fxAudio?.state !== 'running') return;
  const t = fxAudio.currentTime;
  const note = fxAudio.createOscillator(), envelope = fxAudio.createGain();
  note.type = 'triangle';
  note.frequency.setValueAtTime(810, t);
  note.frequency.exponentialRampToValueAtTime(172, t + .082);
  envelope.gain.setValueAtTime(.034, t);
  envelope.gain.exponentialRampToValueAtTime(.0001, t + .09);
  note.connect(envelope).connect(soundOutput(fxAudio));
  note.start(t);
  note.stop(t + .1);
}
function silkDamage(s) {
  if (s.shield > 0 || s.respawning || s.end) return;
  if(s.veil){
    s.veil=false;
    s.shield=1.2;
    s.safe=true;
    silkBurst(s,{x:s.x,y:s.y,z:0},'#81fff6');
    rearActionSound('rearLatch',.45);
    return;
  }
  s.lives--;
  s.shield = 1.3; s.safe=false;
  silkBurst(s, {x: s.x, y: s.y, z: 0}, '#ff3850');
  s.shake = 8;
  rearActionSound('rearPlayerHit', 0.76);
  navigator.vibrate?.(65);
  if (!s.lives) s.end = 'CHUTE';
  else s.respawning = true;
}
function silkMoveSparks(s, dt) {
  s.sparks = s.sparks.filter(p => {
    p.x += dt * p.vx;
    p.y += dt * p.vy;
    p.vy += dt * (p.shard ? 330 : 120);
    return (p.life -= dt) > 0;
  });
}

function silkRing(s, i) {
  const point = i ? s.trail[i - 1] : s;
  const a = i / 10;
  return {
    x: point.x + Math.sin(s.time * 12 - i * .68) * a * 5,
    y: point.y * (1 - a) + 104 * a,
  };
}

function silkBreakup(s, dt) {
  s.fall = (s.fall || 0) + dt;
  s.shield = Math.max(0, s.shield - dt);
  s.broken ??= 0;
  while (s.broken <= 10 && s.fall >= s.broken * .046) {
    const i = s.broken++;
    const ring = silkRing(s, i);
    silkBurst(s, {...ring, z: 0}, '#ff9038');
    if (i % 3 === 0) rearActionSound('rearImpact', i ? .34 : .7);
    for (let j = 0; j < 52; j++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * 175;
      s.sparks.push({...ring, shard: true, vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 95, size: 1 + Math.random() * 4,
        life: .65 + Math.random() * .75, color: ['#18515d','#ffac49','#322038'][j % 3]});
    }
  }
  silkMoveSparks(s, dt);
  if (s.respawning && s.fall >= 1.1) {
    s.respawning = false;
    s.fall = s.broken = 0;
    s.safe = true;
    s.shield = s.armor ? 4 : 2;
    s.bolts = s.bolts.filter(b => b.speed >= 0 || b.z > .6);
    silkBurst(s, {x:s.x, y:s.y, z:0}, '#81fff6');
    rearActionSound('rearLatch', .45);
    return;
  }
  if (s.fall >= 1.8) {
    if (net.hollows?.trip) return hollowRetreat();
    net.silk = null;
    silkStart();
    write();
  }
}

const silkSprintStart = 28.6;
const silkSprintSpeed = 1.15;
const silkSprintDuration = 12 / silkSprintSpeed;
function silkLastWave() {
  const trip = net.hollows?.trip;
  return trip?.mode==='siege'?9:trip ? 5 + trip.id : 20;
}
function silkQueenHealth() {
  const trip = net.hollows?.trip;
  return trip?.mode==='hunt'?30:trip?.mode==='siege'?22:trip ? 10 + trip.id * 3 : 48;
}
function silkBossTime() {
  return silkLastWave() * 2.8 + .6 + (net.hollows?.trip ? 0 : silkSprintDuration);
}

function silkSprint(s, elapsed, dt) {
  if (!s.gates) {
    s.enemies.length = 0;
    s.bolts.length = 0;
    s.shake = 4;
    s.gates = [-65, 64, -24, -98, 30, 94, -40, 45].map((center, index) => ({
      center, half: 45, arrival: (1.8 + index * 1.38) / silkSprintSpeed,
    }));
  }
  for (const gate of s.gates) {
    const remaining = gate.arrival - elapsed;
    if (remaining <= 0 && remaining > -dt && Math.abs(s.x - gate.center) > gate.half - 9)
      silkDamage(s);
  }
  s.gates = s.gates.filter(gate => gate.arrival > elapsed);
  silkMoveSparks(s, dt);
}

function silkEscaping(s) {
  return s.end === 'TRAVERSEE' && s.escapeTime < 2.65;
}

function silkFinale(s, queen) {
  s.end = 'TRAVERSEE';
  s.escapeTime = 0;
  s.shield = 0;
  s.bonuses = [];
  const scale = bossScale / (1 + queen.z);
  for (let i = 0; i < 210; i++) {
    const angle = i * 2.4;
    const speed = 45 + Math.random() * 225;
    const wing = (Math.random() - .5) * 55;
    s.sparks.push({
      x: (queen.x / bossScale + wing) * scale,
      y: (queen.y / bossScale + Math.sin(angle) * 10) * scale,
      vx: Math.cos(angle) * speed + wing * 2,
      vy: Math.sin(angle) * speed - 86,
      shard: true, size: 1 + Math.random() * 7 * scale,
      life: .65 + Math.random() * 1.15,
      color: ['#ffb438', '#fff2a1', '#a33236', '#411938'][i % 4],
    });
  }
  rearActionSound('rearImpact', .5, .12);
  rearActionSound('rearImpact', .36, .29);
}

function silkStep(s, dt) {
  s.shake = Math.max(0, (s.shake || 0) - dt * 24);
  s.flashes = (s.flashes || []).filter(f => (f.age += dt) < .42);
  if (silkEscaping(s)) {
    s.escapeTime += dt;
    silkMoveSparks(s, dt);
    return;
  }
  if (s.respawning || s.end === 'CHUTE') return silkBreakup(s, dt);
  if (!s.running || s.end) return;
  const held = (...keys) => Number(keys.some(k => forestKeys.has(k)));
  const dx = held('arrowright','d') - held('arrowleft','a','q');
  const dy = held('arrowdown','s') - held('arrowup','w','z');
  s.aimX = silkClamp(s.aimX + dx * dt * 205, -124, 124);
  s.aimY = silkClamp(s.aimY + dy * dt * 156, -59, 63);
  s.x += (s.aimX - s.x) * dt * 15;
  s.y += (s.aimY - s.y) * dt * 15;
  let previous = s;
  for (const point of s.trail) {
    point.x += (previous.x - point.x) * dt * 20;
    point.y += (previous.y - point.y) * dt * 20;
    // Keep the rings joined even on a tap across the entire screen.
    point.x = silkClamp(point.x, previous.x - 10, previous.x + 10);
    point.y = silkClamp(point.y, previous.y - 5, previous.y + 5);
    previous = point;
  }
  // Allow steering, but keep the track, projectiles and protection timers frozen.
  if (s.resumeCountdown > 0) {
    const digit = Math.ceil(s.resumeCountdown);
    s.resumeCountdown = Math.max(0, s.resumeCountdown - dt);
    if (Math.ceil(s.resumeCountdown) < digit) trailCountdownBeep(s.resumeCountdown === 0);
    return;
  }
  s.time += dt;
  const road=net.hollows?.trip;
  if(road){
    if(road.event===undefined)road.event=trailDraw(net.hollows,road.id);
    if(road.event && !road.event.announced && s.time >= Math.max(silkBossTime()/2, road.event.at-1.6)){
      road.event.announced=s.time;
      trailCue();
    }
    if(road.event&&s.time>=road.event.at){
      const event=road.event;
      road.event=null;
      return trailStop(net.hollows,event);
    }
    if(!s.called&&s.time>1){s.called=true;trailCall();}
    s.dust=Math.max(0,(s.dust||0)-dt);
    roadBarrier(s,dt,road);
    if(s.end)return;
  }
  const elapsed = net.hollows?.trip ? -1 : s.time - silkSprintStart;
  s.shield = Math.max(0, s.shield - dt);
  if (elapsed >= 0 && elapsed < silkSprintDuration) {
    silkSprint(s, elapsed, dt);
    if (!s.lives) forestKeys.clear();
    return;
  }
  s.gates = null;
  const combatTime = s.time - (elapsed >= silkSprintDuration ? silkSprintDuration : 0);
  s.triple = Math.max(0, (s.triple || 0) - dt);
  s.bonuses ??= [];
  s.nextBonus ??= 7;
  if (combatTime >= s.nextBonus) {
    const life = s.lives < silkMaxLives && (s.lastBonus !== 'life' || !s.triple);
    const weapons=['triple','seeker','rapid','burst'];
    s.lastBonus=life?'life':road?weapons[((s.drop??0)+road.id)%4]:'triple';
    s.drop=(s.drop??0)+1;
    s.bonuses.push({kind: s.lastBonus, x: (Math.random() - .5) * 184,
      y: -37 + Math.random() * 81, z: 4.6});
    s.nextBonus += 8;
  }
  s.bonuses = s.bonuses.filter(b => {
    b.z = Math.max(0, b.z - dt * 1.65);
    b.age = (b.age || 0) + dt;
    if(s.magnet&&b.z<1.6&&Math.hypot(s.x-b.x,s.y-b.y)<76){
      const f=1-Math.exp(-7*dt);
      b.x+=(s.x-b.x)*f;b.y+=(s.y-b.y)*f;
    }
    if (b.z < .25 && Math.hypot(s.x - b.x, s.y - b.y) < 23) {
      if (b.kind === 'life') s.lives = Math.min(silkMaxLives, s.lives + 1);
      else if(b.kind==='triple')s.triple=s.extended?18:9;
      else {s.weapon=b.kind;s.power=s.extended?18:9;}
      rearActionSound('rearLatch', .27);
      return false;
    }
    return b.age < 5.2;
  });
  if (s.wave <= silkLastWave() && combatTime >= s.wave * 2.8 + 0.6) silkFormation(s);
  s.power=Math.max(0,(s.power||0)-dt);
  if(!s.power)s.weapon=null;
  s.cooldown -= dt;
  if (s.cooldown <= 0) {
    s.cooldown += s.weapon==='rapid' ? .045 : .115;
    silkPulse();
    for (const spread of s.triple > 0 ? [-36, 0, 36] : [0]) {
      s.bolts.push({x: s.x, y: s.y, z: 0, speed: 8, vx: spread, weapon:s.weapon});
    }
  }
  for (const e of s.enemies) {
    e.age += dt;
    e.hit -= dt;
    if(e.kind==='queen'){
      roadBossStep(s,e,dt);
      continue;
    }
    if (e.retreating) {
      e.z = Math.min(4.6, e.z + dt * 2.8);
      if (e.z >= 4.6) e.retreating = false;
    } else {
      e.z -= dt * (2 + Math.min(0.8, combatTime / 65));
      if (e.z <= 0.18) {
        e.z = 0.18;
        e.retreating = true;
        if (Math.hypot(e.x - s.x, e.y - s.y) < 23) silkDamage(s);
      }
    }
    const phase = e.age * 2 + e.phase;
    e.x = e.base + e.side * 27 * Math.sin(phase);
    e.y = e.kind === 'horn' ? 55 : 44 * Math.cos(phase * 0.72);
    if(roadPatrols.includes(e.kind))patrolFlight(s,e,dt);
    e.fire -= dt;
    if (e.fire <= 0 && !e.retreating && e.kind === 'drone' && e.z > .75 && e.z < 3.5) {
      e.fire = .85;
      s.bolts.push({x:e.x,y:e.y,z:e.z,speed:-e.z/.48,vx:(s.x-e.x)/.48,vy:(s.y-e.y)/.48});
    }
  }
  s.bolts = s.bolts.filter(b => {
    if (s.end) return false;
    if (s.respawning) return true;
    b.z += dt * b.speed;
    if (b.speed < 0) {
      b.x += dt * b.vx;
      b.y += dt * b.vy;
      if(b.z<=0){
        if(Math.hypot(b.x-s.x,b.y-s.y)<18) silkDamage(s);
      }
      return b.z > 0;
    }
    b.x += dt * (b.vx || 0);
    if(b.weapon==='seeker'){
      let target=null,dist=Infinity;
      for(const v of s.enemies){
        const p=v.arms?bossSocket(v,v.weak):v;
        const d=Math.hypot(p.x-b.x,p.y-b.y);
        if(v.hp&&v.z>b.z&&d<dist){target=p;dist=d;}
      }
      if(target){
        const f=Math.min(1,dt*260/Math.max(1,dist));
        b.x+=(target.x-b.x)*f;b.y+=(target.y-b.y)*f;
      }
    }
    if(s.block&&Math.abs(s.block.z-b.z)<.17&&Math.hypot(s.block.x-b.x,s.block.y-b.y)<31){
      if(--s.block.hp===0){
        silkBurst(s,s.block,'#ffb74a');
        rearActionSound('rearImpact',.35);
        s.block=null;
        s.score+=300;
      }
      return false;
    }
    const e = s.enemies.find(v => v.hp && v.z > 0 && Math.abs(v.z - b.z) < 0.16 &&
      roadTarget(v,b));
    if (!e) return b.z < 6;
    if(roadArmor(s,e,b))return false;
    if(b.weapon==='burst'){
      silkBurst(s,b,'#ff7737');
      for(const v of s.enemies){
        if(v===e||!v.hp||v.kind==='queen'||Math.abs(v.z-e.z)>.9||Math.hypot(v.x-e.x,v.y-e.y)>64)continue;
        if(--v.hp===0){silkBurst(s,v,'#ff6624');s.score+=150;}
      }
    }
    e.hit = 0.1;
    if (--e.hp === 0) {
      silkBurst(s,e,'#ff9944');
      s.score += e.kind === 'queen' ? 5000 : 150;
      rearActionSound('rearImpact', e.kind === 'queen' ? 0.63 : 0.29);
      if (e.kind === 'queen' && s.lives) silkFinale(s, e);
    }
    return false;
  });
  if (s.escapeTime === 0) {
    s.bolts = [];
    s.enemies = [];
  } else s.enemies = s.enemies.filter(e => e.hp > 0);
  silkMoveSparks(s, dt);
  if (s.end) {
    forestKeys.clear();
    if (s.lives) rearVictory('fusil');
    write();
  }
}
