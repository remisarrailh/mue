// Four service doors. The same local axes drive the mesh and touch coordinates.
const doors = [
  [
    [972, 275, 430],
    [0, 0, 1],
    [0, 1, 0],
  ],
  [
    [150, 275, 430],
    [0, 0, -1],
    [0, 1, 0],
  ],
  [
    [624, 14, 430],
    [-1, 0, 0],
    [0, 0, 1],
  ],
  [
    [624, 556, 430],
    [-1, 0, 0],
    [0, 0, -1],
  ],
];
function retina() {
  return (net.retina ??= { locks: [false, false, false, false], entered: false });
}
const searchSwitches = [
  {at:[-2,338,219], u:[0,0,1], v:[0,1,0], n:[-1,0,0]},
  {at:[172,49,225], u:[1,0,0], v:[0,0,1], n:[0,-1,0]},
  {at:[167,539,155], u:[-1,0,0], v:[0,0,1], n:[0,1,0]},
  {at:[962,462,124], u:[0,0,-1], v:[0,1,0], n:[1,0,0]},
  {at:[367,220,436], u:[-1,0,0], v:[0,1,0], n:[0,0,1]},
];
// Each face has several tested positions on the same exposed panel.
const searchOffsets = [
  [[0,0],[-45,-34],[13,-51]],
  [[0,0],[-24,22],[22,-21]],
  [[0,0],[-24,15],[24,-18]],
  [[0,0],[-46,-31],[44,-22]],
  [[0,0],[-24,33],[14,38]],
];
function searchPositions() {
  const state = retina();
  state.switchSlots ??= searchOffsets.map(slots => Math.floor(Math.random()*slots.length));
  return searchSwitches.map((part,i) => {
    const [u,v] = searchOffsets[i][state.switchSlots[i]] ?? [0,0];
    return {...part, at:switchPoint(part,u,v)};
  });
}
function searchState() {
  return retina().switches ??= searchSwitches.map(() => false);
}
function searchReady() {
  return retina().entered || searchState().every(Boolean);
}
function switchPoint(part, u, v, rise = 0) {
  return part.at.map((x,i) => x + part.u[i]*u + part.v[i]*v + part.n[i]*rise);
}
function switchUV(o,part,x,y) {
  const c=Math.cos(o.a), s=Math.sin(o.a), h=Math.cos(o.b), v=Math.sin(o.b);
  const u=(x-480)/o.z, w=(y-297)/o.z;
  const camera=[480+1490*s*h,297-1490*v,224-1490*c*h];
  const ray=[c*u+s*v*w-1490*s*h,h*w+1490*v,s*u-c*v*w+1490*c*h];
  const dot=(a,b)=>a.reduce((sum,n,i)=>sum+n*b[i],0);
  const offset=camera.map((n,i)=>n-part.at[i]);
  if(dot(offset,part.n)<140)return null;
  const t=-dot(offset,part.n)/dot(ray,part.n);
  if(!Number.isFinite(t)||t<=0)return null;
  const hit=offset.map((n,i)=>n+t*ray[i]);
  return [dot(hit,part.u),dot(hit,part.v)];
}
function catchSearchSwitch(o,x,y) {
  if(searchReady() || o.searchReject != null)return false;
  const done=searchState();
  for(const [i,part] of searchPositions().entries()){
    if(done[i])continue;
    const uv=switchUV(o,part,x,y);
    if(!uv||Math.abs(uv[0]+7)>16||Math.abs(uv[1])>13)continue;
    o.tool={switchIndex:i,start:uv[0],travel:0};
    return true;
  }
  return false;
}
function slideSearchSwitch(o,x,y) {
  const handle=o.tool, i=handle.switchIndex;
  if(searchState()[i])return;
  const uv=switchUV(o,searchPositions()[i],x,y);
  if(!uv)return;
  handle.travel=hullUnit((uv[0]-handle.start)/16)*16;
  if(handle.travel<16)return;
  activateSearchSwitch(o,i);
}
function activateSearchSwitch(o,i) {
  if (searchState()[i] || o.searchReject != null) return;
  searchState()[i]=true;
  haptic(searchReady() ? [50,65,50,65,140] : 48);
  if(sound && fxAudio)workshopVoice(soundOutput(fxAudio),'latch',.82+i*.08,.16);
  if (searchReady()) {
    o.searchComplete = roomTime;
    if (sound && fxAudio?.state === 'running') {
      const t = fxAudio.currentTime, bus = soundOutput(fxAudio);
      for (const [step, semitones] of [0,5,9,12].entries()) {
        workshopVoice(bus, 'tine', 2**(semitones/12), step===3 ? .23 : .18, false, t+.10+step*.15);
      }
    }
  }
  write();
}
function resetSearchLocks(o) {
  if(o.searchReject == null || roomTime-o.searchReject<.30)return;
  retina().locks.fill(false);
  o.searchReject=null;
  o.searchFlash=roomTime;
  const pulledBack = Math.max(.36, Math.min(.60, o.z * .72));
  if (o.reduced) o.z = pulledBack;
  else o.searchRecoil = { from: o.z, to: pulledBack };
  haptic([130,50,175,40,90]);
  playLatchCollapse();
  write();
}

function playLatchCollapse() {
  const a = fxAudio;
  if (!sound || a?.state !== 'running') return;
  const t = a.currentTime, bus = soundOutput(a);
  const buffer = a.createBuffer(1, Math.ceil(a.sampleRate*1.35), a.sampleRate);
  const rubble = buffer.getChannelData(0);
  let low = 0;
  for (let i=0; i<rubble.length; i++) {
    const elapsed = i/a.sampleRate;
    const grain = Math.random()*2-1;
    low = .93*low + .07*grain;
    rubble[i] = (low*2.7 + grain*.14) * Math.exp(-elapsed*2.65) *
      (.58+.42*Math.abs(Math.sin(elapsed*53)));
  }
  const impact = a.createBufferSource(), gain = a.createGain(), tone = a.createBiquadFilter();
  impact.buffer = buffer;
  tone.type = 'lowpass';
  tone.frequency.setValueAtTime(1650,t);
  tone.frequency.exponentialRampToValueAtTime(235,t+1.25);
  gain.gain.value = .67;
  impact.connect(tone).connect(gain).connect(bus);
  impact.onended = () => gain.disconnect();
  impact.start(t);
  for (const [delay, rate, level] of [[0,.52,.86],[.13,.62,.48],[.31,.48,.55],[.55,.71,.30],[.79,.65,.19]]) {
    workshopVoice(bus, 'press', rate, level, false, t+delay);
    workshopVoice(bus, 'lock', rate*1.35, level*.34, false, t+delay+.04);
  }
  workshopVoice(bus, 'air', .73, .45, false, t+.055);
}
function switchSpot(o, part) {
  if (o.mode !== 'free' || !o.lightPointer) return 0;
  const center = hullProject(o, part.at);
  if (!switchUV(o, part, ...center)) return 0;
  const distance = Math.hypot(center[0]-o.lightPointer[0], center[1]-o.lightPointer[1]);
  return 1 - smoothHull((distance - 21)/102);
}
function soundSearchBeacon(o) {
  if (!sound || fxAudio?.state !== 'running' || searchReady()) return;
  let strength = 0, index = -1;
  for (const [i, part] of searchPositions().entries()) {
    if (searchState()[i]) continue;
    const light = switchSpot(o, part);
    if (light > strength) { strength = light; index = i; }
  }
  if (strength < .12) {
    o.searchPing = -1;
    return;
  }
  if (strength < .32 || o.searchPing === index || roomTime < (o.nextSearchPing ?? 0)) return;
  o.searchPing = index;
  o.nextSearchPing = roomTime + 1.15;
  const bus = soundOutput(fxAudio), t = fxAudio.currentTime;
  const hiss = workshopVoice(bus, 'air', 1.14, .036+strength*.034);
  hiss.volume.setTargetAtTime(0,t+.21,.13);
  workshopVoice(bus, 'tine', 1.65+index*.09, .021+strength*.027);
}
function eyePose(o) {
  let s = Math.sin(o.a),
    c = Math.cos(o.a),
    h = Math.cos(o.b),
    v = Math.sin(o.b);
  let dx = s * h - 144 / 1490,
    dy = v - 22 / 1490,
    back = -c * h;
  const locks = retina().locks;
  let pull = [dx, -dx, dy, -dy].map((n, i) =>
    locks[i]
      ? 0
      : smoothHull((n - 0.27 - 0.055 * locks.filter(Boolean).length) / 0.45) *
        smoothHull((back + 0.11) / 0.34),
  );
  return { pull, dx, dy, back, locks, open: locks.every(Boolean) && searchReady() };
}
function doorPoint(i, u, v) {
  let [center, right, down] = doors[i];
  return center.map((x, j) => x + (u - 64) * 1.5 * right[j] + (v - 64) * 1.5 * down[j]);
}
function hullProject(o, [x, y, z]) {
  x -= 480;
  y -= 297;
  z -= 224;
  let c = Math.cos(o.a),
    s = Math.sin(o.a),
    h = Math.cos(o.b),
    v = Math.sin(o.b),
    d = c * z - s * x;
  let scale = o.z / (1 + (d * h + y * v) / 1490);
  return [480 + (c * x + s * z) * scale, 297 + (h * y - v * d) * scale];
}
function doorUV(o, i, x, y) {
  // Inverse perspective using a ray from the camera to the selected door.
  let c = Math.cos(o.a),
    s = Math.sin(o.a),
    h = Math.cos(o.b),
    v = Math.sin(o.b);
  let cam = [480 + 1490 * s * h, 297 - 1490 * v, 224 - 1490 * c * h];
  let X = (x - 480) / o.z,
    Y = (y - 297) / o.z;
  let ray = [c * X + s * v * Y - 1490 * s * h, h * Y + 1490 * v, s * X - c * v * Y + 1490 * c * h];
  let [center, right, down] = doors[i],
    axis = i < 2 ? 0 : 1;
  let gap = center[axis] - cam[axis];
  if (gap * [-1, 1, 1, -1][i] < 120) return null;
  let r = gap / ray[axis];
  if (r <= 0) return null;
  let delta = center.map((a, j) => cam[j] + r * ray[j] - a);
  return [right, down].map((axis) => 64 + axis.reduce((sum, n, j) => sum + n * delta[j], 0) / 1.5);
}
function catchTendon(o, x, y) {
  let pose = eyePose(o);
  for (let i = 0; i < 4; i++) {
    let uv = doorUV(o, i, x, y);
    if (!uv || pose.locks[i]) continue;
    let [u, v] = uv;
    if (u < 0 || u > 128 || v < 0 || v > 128) continue;
    let radius = Math.hypot(u - 64, v - 64);
    if (
      !(i === 0
        ? radius > 15 && radius < 62
        : i === 1
          ? Math.abs(u - 64) < 47 && v < 65
          : i === 2
            ? Math.abs(u - 64) < 46 && v > 62
            : Math.abs(u - 64) > 8 && Math.abs(v - 64) < 42)
    )
      continue;
    if (pose.pull[i] < 0.62) {
      clank(63, 0.36);
      o.strain = { i, t: roomTime };
      o.drag = true;
      return;
    }
    o.tool = { i, u, v, angle: Math.atan2(v - 64, u - 64), travel: 0, q: 0 };
    clank(164, 0.14);
    return;
  }
}
function pullTendon(o, x, y) {
  let m = o.tool,
    uv = doorUV(o, m.i, x, y);
  if (!uv || m.q === 1) return;
  let [u, v] = uv,
    last = m.q;
  if (m.i === 0) {
    let a = Math.atan2(v - 64, u - 64),
      d = a - m.angle;
    if (Math.hypot(u - 64, v - 64) > 11) m.travel += Math.atan2(Math.sin(d), Math.cos(d));
    m.angle = a;
    m.q = hullUnit(Math.abs(m.travel) / 3.7);
  } else
    m.q = hullUnit(
      m.i === 1 ? (v - m.v) / 61 : m.i === 2 ? (m.v - v) / 60 : ((u - m.u) * Math.sign(m.u - 64)) / 30,
    );
  if (Math.abs(m.q-last) > .001) {
    o.latchMotion = roomTime;
    if (sound && fxAudio?.state === 'running' && roomTime >= (m.nextGrind ?? -1) && m.q < 1) {
      const t = fxAudio.currentTime, bus = soundOutput(fxAudio);
      const grind = workshopVoice(bus, 'motor', .67 + .07*m.i, .34);
      grind.volume.setTargetAtTime(0,t+.09,.048);
      workshopVoice(bus, 'lock', .51+.06*m.i, .25);
      m.nextGrind = roomTime + .155;
    }
  }
  if (m.q === 1) {
    o.latchImpact = roomTime;
    haptic(70);
    retina().locks[m.i] = true;
    if (sound && fxAudio?.state === 'running') {
      const t = fxAudio.currentTime, bus = soundOutput(fxAudio);
      workshopVoice(bus, 'press', .64, .69);
      workshopVoice(bus, 'lock', .81, .54, false, t+.04);
    }
    write();
    if (retina().locks.every(Boolean)) {
      if (!searchReady()) {
        o.searchReject = roomTime;
        return;
      }
      o.unseal = roomTime;
      clank(48, 2.4);
    }
  }
}
const mirrorRadii = [73, 52, 31];
function pupilOptics() {
  const state = retina();
  if (!state.optics) {
    const sockets = mirrorRadii.map(() => Math.random() * Math.PI * 2);
    state.optics = {
      sockets,
      angles: sockets.map(a => a + .8 + Math.random() * 4.6),
      yaw: (Math.random() < .5 ? -1 : 1) * (.17 + Math.random() * .15),
      pitch: Math.random() * .38 - .19,
      solved: false,
    };
  }
  return state.optics;
}
function mirrorError(a, b) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}
function pupilPoint(o, x, y) {
  // Intersection du rayon de visée avec la vitre arrière.
  const c = Math.cos(o.a), s = Math.sin(o.a), h = Math.cos(o.b), v = Math.sin(o.b);
  const u = (x - 480) / o.z, w = (y - 297) / o.z;
  const depth = (304 - s*u + c*v*w) / (c*h + (s*u - c*v*w)/1490);
  const scale = 1 + depth/1490;
  return [144 - (c*u + s*v*w)*scale + s*h*depth, 22 + h*w*scale + v*depth];
}
function catchMirror(o, x, y) {
  if (!eyePose(o).open || eyePose(o).back < .72 || retina().entered) return false;
  const lens = pupilOptics();
  if (lens.solved || lens.angles.every((a,i) => a === lens.sockets[i])) return false;
  const [u,v] = pupilPoint(o,x,y);
  const r = Math.hypot(u,v);
  if (r < 19 || r > (o.touch ? 106 : 88)) return false;
  const i = o.touch ? lens.angles.findIndex((a,j)=>a!==lens.sockets[j])
    : mirrorRadii.findIndex(radius => r >= radius - 10.5);
  if (i < 0 || lens.angles[i] === lens.sockets[i]) return false;
  o.tool = {ring:i, angle:Math.atan2(v,u)};
  return true;
}
function turnMirror(o,x,y) {
  const lens = pupilOptics(), i = o.tool.ring;
  if (lens.angles[i] === lens.sockets[i]) return;
  const [u,v] = pupilPoint(o,x,y);
  if (Math.hypot(u,v) < 10) return;
  const angle = Math.atan2(v,u);
  lens.angles[i] += mirrorError(angle,o.tool.angle);
  o.tool.angle = angle;
  const powered = lens.angles.slice(0,i).every((a,j) => a === lens.sockets[j]) && opticalPath(o).light > .1;
  if (Math.abs(mirrorError(lens.angles[i],lens.sockets[i])) < (o.touch ? .23 : .14)) {
    if (!powered) {
      lens.angles[i] = lens.sockets[i] + .38;
      return;
    }
    lens.angles[i] = lens.sockets[i];
    haptic(32);
    if (lens.angles.every((a,j) => a === lens.sockets[j])) o.pupilReveal = roomTime;
    if (sound && fxAudio) workshopVoice(soundOutput(fxAudio),'latch',.82+i*.16,.13);
    write();
  }
}
function opticalPath(o) {
  const lens = pupilOptics(), pose = eyePose(o);
  const ray = o.pupilGrip || o.tool?.ring != null && o.touch ? hullProject(o,[624,275,528]) :
    o.lightPointer || (roomTime < o.afterglow ? o.lastLight : null);
  const [u,v] = ray ? pupilPoint(o,...ray) : [999,999];
  const dx = pose.dx-lens.yaw, dy = pose.dy-lens.pitch;
  const aligned = lens.angles.every((a,i) => a === lens.sockets[i]);
  return {ray,dx,dy,aligned,light:hullUnit((145-Math.hypot(u,v))/65),
    focused:!!(o.pupilGrip || o.lightPointer) && Math.hypot(u,v)<52 && Math.hypot(dx,dy)<(o.touch ? .135 : .10)};
}
function drawMirrors(o,p,project) {
  const lens = pupilOptics(), beam = opticalPath(o);
  const scale = o.z*1.22;
  const polar = (r,a) => project(r*Math.cos(a),r*Math.sin(a),0);
  function stroke(points,color,width) {
    p.beginPath();
    for (const pt of points) p.lineTo(...pt);
    p.strokeStyle=color;
    p.lineWidth=Math.max(1,width*scale);
    p.stroke();
  }
  function dot(pt,r,color) {
    p.beginPath();
    p.arc(...pt,r*scale,0,Math.PI*2);
    p.fillStyle=color;
    p.fill();
  }
  let incoming = beam.aligned ? 0 : beam.light;
  const center=project(0,0,0);
  const proximity = 1 - smoothHull((Math.hypot(beam.dx,beam.dy) - .035) / .64);
  const reaction = beam.aligned ? proximity * beam.light : 0;
  dot(center,18,'#451d19');
  dot(center,14,'#dc8046');
  dot(center,10-6*reaction-2*(o.align||0),'#0a080c');
  for (const [i,r] of mirrorRadii.entries()) {
    const a=lens.angles[i], target=lens.sockets[i], locked=a===target;
    const ring=Array.from({length:65},(_,j)=>polar(r,j*Math.PI/32));
    stroke(ring,'#100d12',21);
    stroke(ring,'#845438',18);
    stroke(ring,'#34252a',15);
    stroke(ring,'#604339',9);
    const next = !locked && lens.angles.slice(0,i).every((a,j)=>a===lens.sockets[j]);
    if (next) stroke(ring,'rgba(255,195,99,'+(.35+.22*Math.sin(roomTime*5))+')',4);
    for(let j=0;j<24;j++){
      const b=a+j*Math.PI/12;
      stroke([polar(r-6,b),polar(r+6,b)],j%3?'#261c22':'#b38b60',2);
    }
    const mirror=polar(r,a), socket=polar(r,target);
    if (next) dot(socket,10+2*Math.sin(roomTime*5),'#ffdf95');
    dot(socket,9,'#171015');
    dot(socket,6,'#eb9d45');
    dot(socket,4,'#291618');
    if(incoming && !beam.aligned){
      p.save();
      p.globalAlpha*=incoming;
      p.shadowColor='#ffad43';
      p.shadowBlur=10;
      const miss=mirrorError(a,target);
      const end=polar(r-12,target+miss*.54);
      stroke([mirror,end], '#ffbb54',5);
      stroke([mirror,end], '#fff0bd',2);
      dot(end,3,'#fffada');
      if(locked) stroke([mirror,i===2?center:polar(r-21,lens.angles[i+1])],'#fff4ab',2);
      p.restore();
    }
    dot(mirror,9,'#120e17');
    dot(mirror,7,locked?'#41dfbd':'#78939c');
    stroke([polar(r-4,a+.06),polar(r+4,a-.06)],incoming?'#ffffff':'#cfe8df',3);
    if(!locked) incoming=0;
  }
  // Le dessin est déjà masqué par l'iris. Le spot reprend son rayon WebGL.
  if (beam.ray) {
    const shadow = p.createRadialGradient(...beam.ray, 28, ...beam.ray, 146);
    shadow.addColorStop(0, 'rgba(0,0,0,.03)');
    shadow.addColorStop(.58, 'rgba(0,0,0,.48)');
    shadow.addColorStop(1, 'rgba(0,0,0,.86)');
    p.fillStyle = shadow;
  } else p.fillStyle = o.touch || mobileScreen.matches ? 'rgba(0,0,0,.38)' : 'rgba(0,0,0,.78)';
  p.fillRect(0,0,960,594);

  if (beam.aligned) {
    p.fillStyle = 'rgba(0,0,0,.60)';
    p.fillRect(480-world.width/2,297-world.height/2,world.width,world.height);
    // Une fois les miroirs verrouillés, la vitre centrale prend le relais.
    const pulse = .74 + .26*Math.sin(roomTime*(5+reaction*16));
    const rim = Array.from({length:49},(_,j)=>polar(17,j*Math.PI/24));
    const reveal = Math.max(0, 1 - (roomTime - (o.pupilReveal ?? -10)) / 1.15);
    stroke(rim,'rgba(255,181,96,'+(.57 + .22*reaction*pulse + .21*reveal)+')',4);
    if (reveal > 0) {
      const sweep = Array.from({length:49},(_,j)=>polar(17 + 53*reveal,j*Math.PI/24));
      stroke(sweep,'rgba(255,216,147,'+Math.sin(Math.PI*reveal)*.85+')',3);
    }
  }
  if (reaction > 0) {
    const pulse = .9 + .1*Math.sin(roomTime*(5+reaction*16));
    const r = (7 + reaction*24)*scale;
    const glow = p.createRadialGradient(...center,0,...center,r);
    glow.addColorStop(0,'rgba(255,244,197,'+reaction*pulse+')');
    glow.addColorStop(.42,'rgba(255,137,41,'+reaction*.8+')');
    glow.addColorStop(1,'rgba(255,100,16,0)');
    p.fillStyle = glow;
    p.fillRect(center[0]-r,center[1]-r,r*2,r*2);
  }

  if (beam.aligned) {
    // Conserver la distance au centre, avec une limite au bord de la vitre.
    const error = Math.hypot(beam.dx, beam.dy);
    const travel = 30 / Math.sqrt(.12 + error * error);
    const reflection = project(beam.dx * travel, beam.dy * travel, 0);
    const intensity = .65 + beam.light * (.1 + .25 * proximity);
    stroke([center,reflection],'rgba(255,194,88,.75)',2);
    if (o.align > 0) {
      const arc = Array.from({length:49},(_,j)=>polar(17,j*Math.PI/24*o.align-Math.PI/2));
      stroke(arc,'#89ffe1',5);
    }
    p.save();
    p.globalAlpha *= intensity;
    p.shadowColor = '#ffc66e';
    p.shadowBlur = 9 + reaction * 8;
    const handle = 1 + .14*Math.sin(roomTime*7);
    dot(reflection, (6 + reaction * 2)*handle, '#5e361f');
    dot(reflection, (4 + reaction * 2)*handle, '#f8ae55');
    dot(reflection, 3 + reaction * 2, '#fff5ce');
    p.restore();
  }
}

let pupilResonance;
function updatePupilResonance() {
  const a = fxAudio, o = orbit;
  if (!a || a.state !== 'running') return;
  let intensity = 0;
  if (sound && !paused && !document.hidden && o?.mode === 'free' && !retina().entered) {
    const pose = eyePose(o);
    if (pose.open && pose.back >= .72 && !pupilOptics().solved) {
      const beam = opticalPath(o);
      const proximity = 1 - smoothHull((Math.hypot(beam.dx, beam.dy) - .035) / .64);
      if (beam.aligned) intensity = proximity * beam.light;
    }
  }
  if (!pupilResonance && intensity > 0) {
    const fundamental = a.createOscillator(), overtone = a.createOscillator();
    const filter = a.createBiquadFilter(), gain = a.createGain();
    fundamental.type = 'triangle';
    filter.type = 'lowpass';
    gain.gain.value = 0;
    fundamental.connect(filter);
    overtone.connect(filter);
    filter.connect(gain).connect(soundOutput(a));
    fundamental.start();
    overtone.start();
    pupilResonance = {fundamental, overtone, filter, gain, intensity: -1};
  }
  const cue = pupilResonance;
  if (!cue || Math.abs(cue.intensity - intensity) < .001) return;
  cue.intensity = intensity;
  const t = a.currentTime, pitch = 92 * 2 ** (2.65 * intensity);
  cue.gain.gain.setTargetAtTime(.11 * intensity ** 1.5, t, .055);
  cue.fundamental.frequency.setTargetAtTime(pitch, t, .07);
  cue.overtone.frequency.setTargetAtTime(pitch * 2.013, t, .07);
  cue.filter.frequency.setTargetAtTime(240 + intensity * 3100, t, .07);
}

function pupilPath(o, dt) {
  let pose = eyePose(o);
  if (!pose.open || o.mode !== 'free') return;
  if (pose.back < .72) {
    o.align = 0;
    return;
  }
  if (o.touch && !o.opticsClose && !o.points.size && pose.back > .93 && !retina().entered) {
    if (o.z < 1.15 && !o.reduced) o.z += Math.min(1.15-o.z,dt*.8);
    else o.opticsClose = true;
  }
  if (!retina().entered && !pupilOptics().solved) {
    const beam = opticalPath(o);
    o.align = hullUnit((o.align || 0) + dt*(beam.aligned && beam.focused && !o.tool ? 1.65 : -3));
    if (o.align < 1) return;
    haptic([60,60,130]);
    o.points.clear();
    o.pupilGrip = false;
    pupilOptics().solved = true;
    if (sound && fxAudio) workshopVoice(soundOutput(fxAudio),'press',.73,.23);
    write();
  }
  let error = pupilOptics().solved ? 0 : Math.hypot(pose.dx, pose.dy),
    a = o.align || 0;
  if (error < 0.068 && (!o.points.size || pupilOptics().solved)) {
    o.align = Math.min(1, a + dt * 1.12);
    const targetB = Math.asin(22 / 1490),
      targetA = Math.PI - Math.asin(144 / 1490 / Math.cos(targetB));
    o.a += Math.atan2(Math.sin(targetA - o.a), Math.cos(targetA - o.a)) * Math.min(1, dt * 4);
    o.b += (targetB - o.b) * Math.min(1, dt * 4);
  } else o.align = Math.max(0, a - dt * 3);
  if (a < 0.3 && o.align >= 0.3) clank(336, 0.7);
  if (o.align === 1) {
    o.mode = 'pass';
    o.t = 0;
    o.entry = [...hullProject(o, [624, 275, 528]), o.z];
    o.hatchBurst = roomTime;
    if (sound && fxAudio?.state === 'running') {
      const t = fxAudio.currentTime, bus = soundOutput(fxAudio);
      workshopVoice(bus,'press',.51,.79);
      workshopVoice(bus,'lock',.92,.47,false,t+.055);
      workshopVoice(bus,'air',.64,.52,false,t+.075);
    }
  }
}
function drawHatchBurst(o,p) {
  const age = roomTime - (o.hatchBurst ?? -10);
  if (age < 0 || age > .95 || !o.entry) return;
  const [x,y,z] = o.entry;
  p.save();
  p.globalAlpha *= 1-smoothHull(age/.95);
  for (let i=0; i<24; i++) {
    const angle=i*2.39996, speed=89+(i*61)%226;
    const distance=28*z+speed*age;
    const X=x+Math.cos(angle)*distance, Y=y+Math.sin(angle)*distance+140*age*age;
    p.save();
    p.translate(X,Y);
    p.rotate(angle+age*((i%5)-2)*7);
    p.fillStyle=['#a45e44','#504047','#ffc675','#37262d'][i%4];
    p.fillRect(-6,-3,9+i%9,4+i%5);
    p.restore();
  }
  p.globalAlpha *= 1-smoothHull(age/.35);
  p.fillStyle='#ffcb85';
  p.beginPath();
  p.arc(x,y,18+106*age,0,Math.PI*2);
  p.fill();
  p.restore();
}
function drawPupil(o, p = pen, aperture = null) {
  let pose = eyePose(o);
  const opticsVisible = o.mode === 'free' && !retina().entered && !pupilOptics().solved;
  if (!pose.open || pose.back < (opticsVisible ? .72 : .31) || o.f < .99) return;
  let t = roomTime,
    returning = o.mode === 'enterScreen' || o.mode === 'leaveScreen',
    going = returning || o.mode === 'pass' || o.mode === 'inside';
  let u = returning ? o.travel : going ? (o.reduced ? 1 : hullUnit(o.t / 4.6)) : 0;
  let q = smoothHull(u * 2.7),
    dolly = going ? Math.max(0, (u - 0.32) / 0.68) : 0;
  let [cx, cy] = hullProject(o, [624, 275, 528]);
  let zoom = 1 + q * 1.8;
  let X = cx + (480 - cx) * q,
    Y = cy + (297 - cy) * q;
  let distance = 1186 - 1700 * smoothHull(dolly),
    focal = o.z * 1490 * zoom;
  // Project the same coaxial rings through the aperture, then fly along their axis.
  function project(x, y, depth) {
    if (aperture) return aperture(x, y, depth);
    if (!going) return hullProject(o, [624 - x, 275 + y, 528 - depth]);
    let [rx, ry] = hullProject(o, [624 - x, 275 + y, 528 - depth]);
    let scale = focal / Math.max(1, distance + depth);
    return [
      X + (rx - cx) * zoom * (1 - q) + x * scale * q,
      Y + (ry - cy) * zoom * (1 - q) + y * scale * q,
    ];
  }
  function path(depth, r) {
    p.beginPath();
    for (let j = 0; j < 64; j++) {
      let a = (j * Math.PI) / 32;
      let [x, y] = project(r * Math.cos(a), r * Math.sin(a), depth);
      p.lineTo(Math.round(x), Math.round(y));
    }
    p.closePath();
  }
  p.save();
  if (going && distance > 0) {
    let frameScale = (zoom * 1186) / Math.max(100, distance);
    p.translate(X, Y);
    p.scale(frameScale, frameScale);
    p.translate(-cx, -cy);
    p.drawImage(world,480-world.width/2,297-world.height/2);
    p.restore();
    p.save();
  }
  if (distance > 0) {
    let iris = o.reduced ? 1 : smoothHull((roomTime - (o.unseal ?? -1)) / 0.7);
    path(0, 6 + 78 * iris);
    p.clip();
  }
  p.fillStyle = '#07060b';
  p.fillRect(480-world.width/2,297-world.height/2,world.width,world.height);
  if (opticsVisible) {
    drawMirrors(o,p,project);
    p.restore();
    return;
  }
  for (let j = 0; j <= 4; j++) {
    let depth = j * 106;
    if (distance + depth <= 0) continue;
    let r = 76 - j * 7;

    for (let k = 0; k < 24; k++) {
      let a = (k * Math.PI) / 12;
      p.beginPath();
      p.moveTo(...project((r + 9) * Math.cos(a), (r + 9) * Math.sin(a), depth));
      p.lineTo(...project((r + 9) * Math.cos(a), (r + 9) * Math.sin(a), depth + 106));
      p.lineWidth = Math.max(1, (3 * focal) / (distance + depth));
      p.strokeStyle = k % 3 ? '#3c2226' : '#754136';
      p.stroke();
    }
    for (let [w, color] of [
      [11, '#211922'],
      [7, '#85513a'],
      [3, j % 2 ? '#ffb056' : '#ba5741'],
    ]) {
      path(depth, r + w);
      pathInner(depth, r);
      p.fillStyle = color;
      p.fill('evenodd');
    }
    for (let k = 0; k < 12; k++) {
      let a = (k * Math.PI) / 6 + t * (j % 2 ? -0.08 : 0.08);
      let [x, y] = project((r + 4) * Math.cos(a), (r + 4) * Math.sin(a), depth);
      let w = Math.max(2, Math.round((4 * focal) / (distance + depth)));
      p.fillStyle = o.align > 0.1 ? '#fff5ce' : k % 3 ? '#3e2525' : '#ffd797';
      p.fillRect(Math.round(x - w / 2), Math.round(y - w / 2), w, w);
    }
    path(depth, r);
    p.clip();
  }
  let [ix, iy] = project(0, 0, 424);
  let size = Math.min(1, Math.max(0.05, (52 * focal) / Math.max(1, distance + 424) / 297));
  p.save();
  p.translate(ix, iy);
  p.scale(size, size);
  p.translate(-480, -297);
  if (net.awakening?.walk) platformWindow(p, t, size);
  else innerRoom(p, t, o);
  p.restore();
  function pathInner(depth, r) {
    for (let j = 0; j < 64; j++) {
      let a = (j * Math.PI) / 32,
        pt = project(r * Math.cos(a), r * Math.sin(a), depth);
      if (!j) p.moveTo(...pt);
      else p.lineTo(...pt);
    }
    p.closePath();
  }
  p.restore();
  if (going && u === 1 && o.mode === 'pass') {
    o.mode = 'inside';
    retina().entered = true;
    ending().here = true;
    write();
    clank(45, 2);
  }
}
// Only the last aperture changes after the interface puzzle. Keep all five
// clipping rings and reuse their projection for both directions of travel.
const landscape = document.createElement('canvas');
landscape.width = 320;
landscape.height = 198;
const landscapePen = landscape.getContext('2d');
function platformWindow(p, t, size) {
  if (underground()) prepareTerrain();
  const draw = behind() ? drawRear : underground() ? drawPit : drawForest;
  const focus = draw(landscapePen, t, true);
  // Follow the character through the peephole, then reveal the full viewport.
  const crop = 1 - smoothHull((size - 0.48) / 0.52);
  const scale = 3 + 1.6 * crop;
  const left = Math.min(0, Math.max(960 - 320 * scale, 480 - focus.x * scale));
  const top = Math.min(0, Math.max(594 - 198 * scale, 297 - focus.y * scale));
  p.imageSmoothingEnabled = false;
  p.drawImage(landscape, left, top, 320 * scale, 198 * scale);
}
let innerCanvas;
// Une voix par commande détachable. Le bourdon reste sous le battement.
const innerPadNotes = [
  [26,26,26,26],
  [33,33,32,33],
  [38,36,38,35],
  [41,40,41,43],
];
let innerPads;
function updateInnerPads() {
  const a = fxAudio;
  if (a?.state !== 'running') return;
  const active = inEye() && !ending().walk && sound && musicLevel > 0 && !paused && !document.hidden;
  if (active && !innerPads && innerPadNotes.some((_,i) => !loose(i))) {
    innerPads = innerPadNotes.map((_,i) => {
      const voices = [a.createOscillator(),a.createOscillator()];
      const filter = a.createBiquadFilter(), gain = a.createGain(), pan = a.createStereoPanner();
      filter.type = 'lowpass';
      filter.frequency.value = 230 + i*68;
      gain.gain.value = 0;
      pan.pan.value = [-.33,.33,-.57,.57][i];
      filter.connect(gain).connect(pan).connect(soundOutput(a));
      for (const [j,voice] of voices.entries()) {
        voice.type = j ? 'sine' : 'triangle';
        voice.detune.value = j ? 8+i : -5;
        voice.connect(filter);
        voice.start();
      }
      return {voices,gain,level:0,phrase:-1};
    });
  }
  if (!innerPads) return;
  const t = a.currentTime, phrase = Math.floor(worldClock/3.6)%4;
  for (const [i,pad] of innerPads.entries()) {
    const level = active && !loose(i) ? [.054,.040,.032,.027][i] * musicLevel/2 : 0;
    if (level !== pad.level) {
      pad.gain.gain.setTargetAtTime(level,t,level ? .55 : .19);
      pad.level = level;
    }
    if (!level || pad.phrase === phrase) continue;
    const hz = 440 * 2 ** ((innerPadNotes[i][phrase]-69)/12);
    for (const [j,voice] of pad.voices.entries()) {
      if (pad.phrase < 0) voice.frequency.setValueAtTime(hz*(j ? 2 : 1),t);
      else voice.frequency.setTargetAtTime(hz*(j ? 2 : 1),t,.42);
    }
    pad.phrase = phrase;
  }
}
const innerBeatPeriod = 1.34;
const innerBeatPeriods = [3.8, 2.85, 2.15, 1.68, innerBeatPeriod];
const innerBeatGap = .19;
let innerRhythm;
function innerBeatPosition() {
  const period = innerBeatPeriods[Math.round(innerHeartStrength()*4)];
  if (!innerRhythm || innerRhythm.orbit !== orbit) innerRhythm = {orbit, time:worldClock, cycles:0, period};
  const r = innerRhythm;
  const cycles = r.cycles + (worldClock-r.time)/r.period;
  if (r.period !== period) Object.assign(r,{time:worldClock,cycles,period});
  return {cycle:Math.floor(cycles), phase:(cycles%1)*period};
}
function innerEyePulse(time) {
  if (inEye() && !innerHeartStrength()) return 0;
  const phase = inEye() ? innerBeatPosition().phase : time % innerBeatPeriod;
  const pulse = (x) => x < 0 ? 0 : (1-Math.exp(-x/.021))*Math.exp(-x/.085);
  return Math.min(1,1.65*pulse(phase)+1.08*pulse(phase-innerBeatGap));
}
function innerHeartStrength() {
  let remaining = 0;
  for (let i=4; i<8; i++) if (!loose(i)) remaining++;
  return remaining/4;
}
let lastInnerThump = -1;
function updateInnerHeartbeat() {
  if (!inEye() || ending().walk) {
    lastInnerThump = -1;
    return;
  }
  const a = fxAudio;
  if (!sound || paused || document.hidden || a?.state !== 'running') return;
  const strength = innerHeartStrength();
  if (!strength) return;
  const {cycle,phase} = innerBeatPosition();
  const number = cycle*2 + Number(phase >= innerBeatGap);
  if (number === lastInnerThump) return;
  lastInnerThump = number;
  const t = a.currentTime, second = number % 2;
  const beat = a.createOscillator(), envelope = a.createGain();
  beat.frequency.setValueAtTime(second ? 61 : 78,t);
  beat.frequency.exponentialRampToValueAtTime(second ? 42 : 46,t+.13);
  envelope.gain.setValueAtTime(0,t);
  envelope.gain.linearRampToValueAtTime(second ? .19 : .31,t+.021);
  envelope.gain.exponentialRampToValueAtTime(.001,t+.22);
  beat.connect(envelope).connect(soundOutput(a));
  beat.start(t);
  beat.stop(t+.23);
  beat.onended = () => envelope.disconnect();
}
function innerRoom(p, t, o) {
  if (!innerCanvas) {
    innerCanvas = document.createElement('canvas');
    innerCanvas.width = 320;
    innerCanvas.height = 198;
  }
  let g = innerCanvas.getContext('2d');
  function rect(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function line(x, y, a, b, w, c) {
    let n = Math.max(Math.abs(a - x), Math.abs(y - b), 1);
    for (let j = 0; j <= n; j++)
      rect(x + ((a - x) * j) / n - w / 2, y + ((b - y) * j) / n - w / 2, w, w, c);
  }
  function disc(x, y, r, c) {
    for (let j = -r; j <= r; j++) {
      let w = Math.floor(Math.sqrt(r * r - j * j));
      rect(x - w, y + j, w * 2 + 1, 1, c);
    }
  }
  let pulse = innerEyePulse(t),
    dx = o.peekX || 0,
    dy = o.peekY || 0;
  let x = 160 + dx,
    y = 99 + dy + Math.round(2 * Math.sin(t * 2)),
    ink = '#0b080f';
  rect(0, 0, 320, 198, ink);
  for (let j = 0; j < 36; j++) {
    let a = (j * Math.PI) / 18;
    line(
      160,
      99,
      160 + 211 * Math.cos(a),
      99 + 211 * Math.sin(a),
      j % 2 ? 4 : 9,
      j % 2 ? '#211620' : '#341e25',
    );
  }
  for (let r of [90, 78, 59]) {
    disc(160 + dx * 0.32, 99 + dy * 0.32, r, '#674135');
    disc(160 + dx * 0.32, 99 + dy * 0.32, r - 2, ink);
    for (let j = 0; j < 36; j++) {
      let a = (j * Math.PI) / 18 + t * (r % 2 ? -0.07 : 0.05);
      rect(
        158 + dx * 0.32 + r * Math.cos(a),
        97 + dy * 0.32 + r * Math.sin(a),
        4,
        4,
        j % 3 ? '#41242a' : '#ffc775',
      );
    }
  }
  for (let side of [-1, 1]) {
    for (let j = 0; j < (inEye() ? 0 : 7); j++) {
      let end = 160 + side * (45 + 18 * j) + dx * 1.5,
        top = j % 2 ? 199 : 0;
      for (let k = 0; k < 92; k++) {
        let u = k / 91,
          X = x + (end - x) * u,
          Y = y + (top - y) * u * u + (j - 3) * 9 * Math.sin(Math.PI * u);
        rect(X - 3, Y - 3, 7, 7, j % 2 ? '#702b2c' : '#2d4b4c');
        rect(
          X - 2,
          Y - 3,
          4,
          2,
          (k + Math.floor(t * 23)) % 34 < 3 ? '#ffdd9b' : j % 2 ? '#c65237' : '#59807a',
        );
      }
    }
    for (let j = 0; j < 3; j++) {
      let a = side < 0 ? j * 14 - 3 : 307 - j * 14;
      rect(a, 0, 14, 198, ink);
      rect(a + 1, 0, 10, 198, '#34272a');
      rect(a + 2, 0, 2, 198, '#947155');
      for (let k = 0; k < 5; k++) rect(a, 7 + j * 8 + k * 41, 13, 5, '#61463b');
    }
  }
  // Lumière rasante dans la pénombre, derrière l'iris et les prises.
  const rays = innerCanvas.getContext('2d');
  rays.save();
  rays.globalCompositeOperation = 'screen';
  for (const [origin, fall, width, phase] of [[48,95,24,0],[107,69,32,1.8],[231,-52,36,3.8],[287,-80,23,5.1]]) {
    const drift = Math.sin(t*.44+phase)*7;
    const alpha = (.12 + .035*Math.sin(t*.77+phase) + pulse*.045) *
      (inEye() ? .35+.65*innerHeartStrength() : 1);
    const gradient = rays.createLinearGradient(origin,6,origin+fall+drift,164);
    gradient.addColorStop(0,'rgba(255,191,113,0)');
    gradient.addColorStop(.24,'rgba(255,184,106,'+alpha+')');
    gradient.addColorStop(.65,'rgba(255,127,66,'+alpha*.58+')');
    gradient.addColorStop(1,'rgba(255,127,66,0)');
    rays.fillStyle = gradient;
    rays.beginPath();
    rays.moveTo(origin-2,-4);
    rays.lineTo(origin+4,-4);
    rays.lineTo(origin+fall+drift+width,178);
    rays.lineTo(origin+fall+drift-width,178);
    rays.closePath();
    rays.fill();
  }
  rays.restore();
  let r = 32 + Math.round(pulse * 4);
  disc(x, y, r + 6, ink);
  disc(x, y, r + 3, '#da7346');
  disc(x, y, r + 1, '#481c25');
  for (let j = -r; j <= r; j++) {
    let w = Math.round(Math.sqrt(r * r - j * j));
    rect(x - w, y + j, w * 2, 1, j % 5 ? '#902d2c' : '#531d24');
    rect(x - w + 2, y + j, Math.round(w * 0.36), 1, j % 5 ? '#e65935' : '#962528');
  }
  for (let j = -22; j <= 22; j++) {
    let h = Math.round(Math.sqrt(1 - (j / 22) ** 2) * (10 + pulse * 5));
    rect(x + j, y - h, 1, 2 * h + 1, '#ffdb85');
  }
  disc(x, y, 9, ink);
  disc(x - 3, y - 3, 2, '#fff7dd');

  p.imageSmoothingEnabled = false;
  p.drawImage(innerCanvas, 0, 0, 960, 594);
}
