let lens = { x: 480, z: 1, target: 0 };
function forge() {
  return (net.forge ??= {
    packets: [],
    power: 0,
    turn: 0,
    locks: 0,
    molds: [],
    selection: [0, 0, 0],
    pressure: 0,
    bones: 0,
    hit: 0,
    lit: 0,
    spin: 0,
    steps: 0,
  });
}
function rooms() {
  return net.forge?.bones ? 3 : net.h.ready ? 2 : 1;
}
function look(i, slow = false) {
  if (orbit) {
    closeHull(i);
    return;
  }
  if (!net.h.ready || !wide || grip || paused || fly) return;
  if (i === 1 && lens.target === -1 && !net.matrixZoomLearned) {
    net.matrixZoomLearned = true;
    write();
  }
  let n = rooms();
  fitGame();
  delete lens.spongeFollow;
  lens.target = i;
  lens.anim = {
    t: 0,
    d: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.01 : slow ? 2.8 : 0.54,
    x: lens.x,
    z: lens.z,
    y: lens.y ?? 297,
    endY: i === 3 ? -297 : i === 4 ? 891 : 297,
    end: i < 0 ? 480 * n : 480 + Math.min(i, 2) * 960,
    scale: i < 0 ? 1 / n : 1,
  };
  focus = -1;
  hotPart = '';
}
function grown() {
  return !!net.forge?.nerve?.alive;
}
function opticalTargets(start) {
  const available = [0, 1, 2, 3, 4, 5];
  return start.map(position => {
    const choices = available.filter(value => value !== position);
    const target = choices[Math.floor(Math.random() * choices.length)];
    available.splice(available.indexOf(target), 1);
    return target;
  });
}
function limbs() {
  const o = (net.forge.organs ??= {
    feed: [false, false],
    power: [0, 0],
    level: [0, 0],
    focus: [0, 5, 1],
    mirror: [1, 4, 0],
    cord: [0, 0, 0, 0, 0],
    radius: nextRadius(),
    test: 0,
    crack: 0,
    done: [false, false],
    lift: 0,
  });
  o.gripBias ??= grasp.map(() => (Math.random() - .5) * .8);
  o.liftShift ??= handLiftShift();
  o.focal ??= opticalTargets(o.focus);
  o.aim ??= opticalTargets(o.mirror);
  o.tensionTarget ??= Array.from({length: 3}, () => .39 + Math.random() * .28);
  o.tension ??= o.tensionTarget.map(target => Math.random() < .5
    ? target - .2 - Math.random() * .12 : target + .16 + Math.random() * .13);
  return o;
}
const grasp = [3, 5, 2, 4, 3];
// A shared monochrome image projected by the three optical paths.
let negatives;
function develop() {
  const side = 128,
    raw = new Float32Array(side * side);
  function ink(x, y, value) {
    x = Math.round(x) + 64;
    y = Math.round(y) + 64;
    if (x >= 0 && x < side && y >= 0 && y < side) raw[y * side + x] = value;
  }
  for (let sign of [-1, 1]) {
    for (let y = -42; y <= 39; y++)
      for (let x = 0; x <= 53; x++) {
        let v = 0;
        if (x < 4 && y >= -22 && y <= 26) v = y % 4 === 0 ? 94 : 212;
        if (x >= 4) {
          let top = -10 - 0.96 * x + 0.005 * x * x,
            bottom = 12 - 0.3 * x;
          if (y >= top && y <= bottom && x < 49 - 0.013 * (y + 31) ** 2) {
            let d = (y - top) / (bottom - top);
            v = 62;
            if (d < 0.09 || d > 0.91 || x > 46 - 0.013 * (y + 31) ** 2) v = 226;
            if (Math.abs(Math.sin(d * 13 + x * 0.038)) < 0.15) v = 152;
            let r = Math.hypot(x - 30, (y + 15) * 1.13);
            if (r < 10) v = r > 8 ? 243 : r > 5 ? 58 : r > 2 ? 226 : 0;
          }
          let h = Math.hypot((x - 18) * 0.9, (y - 16) * 1.2);
          if (h < 15 && y > bottom + 1)
            v = h > 12 ? 203 : h < 4 ? 247 : Math.sin(x * 0.71 + y * 0.5) > 0.74 ? 116 : 43;
          if (y > 21 && y < 38 && Math.abs(x - 21 - (y - 21) * 0.48) < 1.9) v = 200;
        }
        if (v) ink(x * sign, y, v);
      }
    for (let k = 0; k < 23; k++) {
      let x = 2 + k * 0.69,
        y = -21 - k + Math.pow(k / 8, 2);
      ink(sign * x, y, 238);
      ink(sign * x, y + 1, 158);
    }
    for (let j = 0; j <= 14; j++)
      for (let y = -8; y <= 8; y++) {
        let h = 8 - (j * j) / 26;
        if (Math.abs(y) <= h) ink(j * sign, y, Math.abs(y) > h - 2 ? 242 : j < 3 ? 0 : 204);
      }
  }
  let scans = [];
  for (let rad = 0; rad <= 10; rad++) {
    let image = raw.slice();
    for (let pass = 0; pass < 4 && rad; pass++) {
      let output = new Float32Array(image.length),
        r = pass < 2 ? rad : Math.ceil(rad * 0.5);
      for (let y = 0; y < side; y++)
        for (let x = 0; x < side; x++) {
          let sum = 0;
          for (let k = -r; k <= r; k++) {
            let a = pass % 2 ? x : x + k,
              b = pass % 2 ? y + k : y;
            if (a >= 0 && b >= 0 && a < side && b < side) sum += image[b * side + a];
          }
          output[y * side + x] = sum / (2 * r + 1);
        }
      image = output;
    }
    scans.push(image);
  }
  let c = document.createElement('canvas');
  c.width = c.height = 128;
  let ctx = c.getContext('2d');
  return { scans, c, ctx, map: ctx.createImageData(128, 128) };
}
const focusTolerance = .34, mirrorTolerance = .35, eyeExposureTime = .65;
function rayError(o, j) {
  let d = o.focus[j] - o.focal[j],
    e = o.mirror[j] - o.aim[j];
  return {
    d,
    e,
    spread: Math.min(10, Math.abs(d) * 4.5),
    shift: e * 18,
    scale: 1 + d * .12,
  };
}
function expose(ctx, o) {
  let cache = (negatives ??= develop()),
    key = o.focus.concat(o.mirror, o.focal, o.aim).join(',');
  if (cache.key !== key) {
    let colours = [
        [1, 0.12, 0.08],
        [0.05, 0.74, 1],
        [0.58, 0.48, 0.06],
      ],
      rgba = cache.map.data;
    rgba.fill(0);
    for (let j = 0; j < 3; j++) {
      let { spread, shift, scale } = rayError(o, j);
      let a = Math.floor(spread),
        k = spread - a,
        lo = cache.scans[a],
        hi = cache.scans[Math.min(10, a + 1)];
      for (let y = -64; y < 64; y++)
        for (let x = -64; x < 64; x++) {
          if (x * x + y * y > 62 * 62) continue;
          let dst = ((y + 64) * 128 + x + 64) * 4;
          if (!j) {
            rgba[dst] = 12;
            rgba[dst + 1] = 12;
            rgba[dst + 2] = 18;
            rgba[dst + 3] = 255;
          }
          let u = 64 + Math.round(x / scale),
            v = 64 + Math.round((y - shift) / scale);
          if (u < 0 || u >= 128 || v < 0 || v >= 128) continue;
          let idx = v * 128 + u,
            amount = (lo[idx] * (1 - k) + hi[idx] * k) * 0.88;
          for (let c = 0; c < 3; c++) rgba[dst + c] += amount * colours[j][c];
        }
    }
    cache.ctx.putImageData(cache.map, 0, 0);
    cache.key = key;
  }
  ctx.drawImage(cache.c, 617, 162, 256, 256);
}

function aligned(o, j) {
  let { d, e } = rayError(o, j);
  return Math.abs(d) < focusTolerance && Math.abs(e) < mirrorTolerance;
}
function columnOutput(f) {
  let amount = (f.nerve?.alive ? 6 : 3) * f.bones * 2 ** net.moult;
  if (grown()) for (let i = 0; i < 2; i++) if (limbs().done[i] && limbs().power[i] > 0) amount *= 2;
  return amount;
}
let limbsShell = null;
const knuckles = [Math.PI - 0.17, Math.PI + 0.69, Math.PI * 1.5, Math.PI * 2 - 0.69, Math.PI * 2 + 0.17];
// The pads have 14 pixels of give. Consecutive grip ranges must never overlap.
function nextRadius(previous) {
  const options = [];
  for (let r = 44; r <= 76; r++) if (previous == null || Math.abs(r - previous) > 14) options.push(r);
  return options[Math.floor(Math.random() * options.length)];
}
const padTravel = [18, 22, 17, 20, 19];
function handLiftShift() {
  const phase = Math.random() * Math.PI * 2;
  return grasp.map((_, j) => 9 * Math.cos(phase + j * 2 * Math.PI / 5));
}
function targetGrip(o, j) {
  const target = grasp[j] + (o.gripBias?.[j] ?? 0) + (62 - (o.radius ?? 62)) / padTravel[j];
  return Math.max(.65, Math.min(5.35, target));
}
function contact(o, j) {
  const shift = (o.liftShift?.[j] ?? 0) * o.test;
  const load = (o.cord[j] - targetGrip(o, j)) * padTravel[j] + 7 + shift;
  return { gap: Math.max(0, -load), squeeze: Math.max(0, load - 14), load };
}
let handSlip = null;
function holdState(o) {
  let loose = false;
  for (let j = 0; j < 5; j++) {
    let q = contact(o, j);
    if (q.squeeze > 0) return 'crush';
    if (q.gap > 0) loose = true;
  }
  return loose ? 'slip' : 'held';
}

let glassBus, glassNoise;
function glassSound(kind, finger = 2) {
  if (!sound || !wide || lens.target !== 4 || !window.AudioContext) return;
  const a = (fxAudio ??= new AudioContext()),
    t = a.currentTime;
  if (a.state === 'suspended') a.resume();
  if (!glassBus) {
    glassBus = a.createGain();
    glassBus.connect(soundOutput(a));
    glassNoise = a.createBuffer(1, a.sampleRate * 0.24, a.sampleRate);
    let data = glassNoise.getChannelData(0);
    for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1;
  }
  function play(src, delay, gain, len, pan) {
    let v = a.createGain(),
      p = a.createStereoPanner();
    p.pan.value = pan;
    src.connect(v);
    v.connect(p);
    p.connect(glassBus);
    let at = t + delay;
    v.gain.setValueAtTime(0, at);
    v.gain.linearRampToValueAtTime(gain, at + 0.002);
    v.gain.exponentialRampToValueAtTime(0.00005, at + len);
    src.start(at);
    src.stop(at + len);
  }
  function ping(hz, delay, gain, len, pan = 0) {
    let src = a.createOscillator();
    src.frequency.value = hz;
    play(src, delay, gain, len, pan);
  }
  function snap(delay, gain, len) {
    let src = a.createBufferSource();
    src.buffer = glassNoise;
    src.playbackRate.value = .87 + Math.random() * .28;
    const edge = a.createBiquadFilter();
    edge.type = 'bandpass';
    edge.frequency.value = 3400 + Math.random() * 2100;
    edge.Q.value = .82;
    src.connect(edge);
    play({
      connect: node => edge.connect(node),
      start: at => src.start(at, Math.random() * .11),
      stop: at => src.stop(at),
    }, delay, gain, len, 0);
  }
  if (kind === 'touch') {
    let f = 690 + finger * 48;
    ping(f, 0, 0.097, 0.38, finger * 0.22 - 0.44);
    ping(f * 2.68, 0.003, 0.035, 0.15);
  } else if (kind === 'strain') {
    const pan = finger * .16 - .32;
    for (const [delay, level, pitch] of [[0, .22, 2340], [.019, .096, 3710], [.052, .037, 2980]]) {
      const onset = delay + (delay ? Math.random() * .014 : 0);
      snap(onset, level, .013);
      ping(pitch, onset + .001, level * .14, .025, pan);
      ping(pitch * 1.77, onset + .001, level * .055, .019, pan);
    }
  } else if (kind === 'break') {
    // Impact de la sphère, puis éclats qui rebondissent de plus en plus vite.
    const impact = a.createBiquadFilter();
    impact.type = 'lowpass';
    impact.frequency.value = 980;
    impact.connect(glassBus);
    workshopVoice(impact, 'shatter', .72, .29, false, t);
    workshopVoice(glassBus, 'shatter', .94 + Math.random() * .11, .56, false, t + .012);
    for (let j = 0; j < 19; j++) {
      const travel = j / 18;
      const delay = .07 + .73 * (1 - (1 - travel) ** 1.65) + Math.random() * .025;
      const pitch = 1450 + 3300 * Math.random();
      const level = .037 * (1 - .84 * travel) * (.55 + .45 * Math.random());
      const pan = (Math.random() * 2 - 1) * .75;
      ping(pitch, delay, level, .045 + .11 * (1 - travel), pan);
      ping(pitch * 1.64, delay + .001, level * .33, .037, pan);
    }
    setTimeout(() => impact.disconnect(), 1500);
  } else {
    ping(275, 0, 0.08, 0.28);
    ping(550, 0.065, 0.09, 0.43);
    ping(1100, 0.11, 0.047, 0.55);
  }
}
function fracture(o) {
  if (o.broken || o.done[0]) return;
  o.broken = 0.001;
  o.test = 0;
  o.crack = 0;
  o.recoil = o.cord.slice();
  o.oldRadius = o.radius ?? 62;
  o.radius = nextRadius(o.oldRadius);
  o.liftShift = handLiftShift();
  if (grip?.part.startsWith('cord') || grip?.part === 'pull') grip = null;
  glassSound('break');
  dirty = true;
}
function replaceGlass(o, dt) {
  if (!o.broken) return;
  let last = o.broken;
  o.broken += dt;
  let k = Math.min(1, o.broken / 0.38);
  o.cord = o.recoil.map((v, j) => {
    const limit = targetGrip(o, j);
    return v > limit + 7 / padTravel[j] ? v - (v - Math.max(0, limit - 1.6)) * k * (2 - k) : v;
  });
  if (last < 0.95 && o.broken >= 0.95 && wide && lens.target === 4) clank(96, 0.56);
  if (o.broken >= 2.35) {
    o.broken = 0;
    delete o.recoil;
    delete o.oldRadius;
    glassSound('seat');
    dirty = true;
    write();
  }
}

const eyeGlass = { x: 2665, y: -304 };
let cleanGlassGlint = null;
// Une couche par passage. Les cellules gardent leur usure entre deux gestes.
const dustCells = [];
const dustTexture = document.createElement('canvas');
dustTexture.width = dustTexture.height = 300;
const dustPen = dustTexture.getContext('2d');
let dustOwner;
const looseDust = [];
for (let y = -147; y < 150; y += 6) {
  for (let x = -147; x < 150; x += 6) {
    if (x*x + y*y < 147*147) dustCells.push({x, y});
  }
}
function paintDustCell(i, layers) {
  const {x, y} = dustCells[i];
  const a = x + 147, b = y + 147;
  dustPen.clearRect(a, b, 6, 6);
  if (!layers) return;
  const density = .61 + .15*Math.sin(x*.06 + y*.04) + .13*Math.cos(y*.11 - x*.03);
  dustPen.globalAlpha = density * layers / 3;
  dustPen.fillStyle = '#877561';
  dustPen.fillRect(a, b, 6, 6);
  let seed = (i + 1) * 15731;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let k = 0; k < layers * 4; k++) {
    dustPen.globalAlpha = .24 + noise() * .52;
    dustPen.fillStyle = noise() < .47 ? '#483b35' : '#ddc6a1';
    const size = noise() < .18 ? 2 : 1;
    dustPen.fillRect(a + Math.floor(noise()*5), b + Math.floor(noise()*5), size, size);
  }
}
function prepareDust(o) {
  if (dustOwner === o) return;
  dustOwner = o;
  looseDust.length = 0;
  o.dust ??= Array(dustCells.length).fill(3);
  o.dust.forEach((layers, i) => paintDustCell(i, layers));
}
function drawEyeDust(p, o, x, y) {
  prepareDust(o);
  if (!o.glassClean) p.drawImage(dustTexture, x - 150, y - 150);
  const now = performance.now();
  p.save();
  for (let i = looseDust.length - 1; i >= 0; i--) {
    const grain = looseDust[i], age = (now - grain.start) / 1000;
    if (age > .55) {
      looseDust.splice(i, 1);
      continue;
    }
    p.globalAlpha = .83 * (1 - age / .55);
    p.fillStyle = '#ecd5ae';
    p.fillRect(Math.round(x + grain.x + grain.vx * age),
      Math.round(y + grain.y + grain.vy * age + 95 * age * age), 2, 2);
  }
  p.restore();
}
function wipeEyeGlass(e, stroke) {
  if (!wide || lens.target !== 3 || lens.anim || paused) return;
  const o = limbs();
  if (o.done[1] || o.glassClean) return;
  prepareDust(o);
  const [a, b] = pointerHall(e);
  const x = a - eyeGlass.x, y = b - eyeGlass.y;
  if (!stroke.lastWipe) {
    stroke.lastWipe = {x, y, time: e.timeStamp};
    stroke.covered = new Set();
    return;
  }
  const old = stroke.lastWipe;
  const dx = x - old.x, dy = y - old.y, length = Math.hypot(dx, dy);
  if (length < 2) return;
  stroke.lastWipe = {x, y, time: e.timeStamp};
  if (Math.hypot(x, y) <= 165) {
    const seconds = Math.max(.004, (e.timeStamp - old.time) / 1000);
    spongeRub(stroke, length / seconds);
  } else stopSpongeRub(stroke);
  let changed = false;
  for (let i = 0; i < dustCells.length; i++) {
    if (!o.dust[i]) continue;
    const cell = dustCells[i];
    const u = cell.x - old.x, v = cell.y - old.y;
    const t = Math.max(0, Math.min(1, (u*dx + v*dy)/(length*length)));
    if (Math.hypot(u - t*dx, v - t*dy) <= 39 && !stroke.covered.has(i)) {
      stroke.covered.add(i);
      paintDustCell(i, --o.dust[i]);
      changed = true;
      if (Math.random() < .13 && looseDust.length < 110) {
        looseDust.push({x: cell.x, y: cell.y, start: performance.now(),
          vx: dx/length*53 + Math.random()*58 - 29, vy: dy/length*42 - Math.random()*55});
      }
    }
    if (Math.hypot(cell.x - x, cell.y - y) > 46) stroke.covered.delete(i);
  }
  if (!changed) return;
  if (o.dust.reduce((total, layers) => total + layers, 0) < dustCells.length * .22) {
    stopSpongeRub(stroke);
    o.glassClean = true;
    cleanGlassGlint = { glass: o, start: performance.now() };
    clank(640, .25);
    write();
  }
  dirty = true;
}
const eyeScrewX = 424;
const eyeScrewY = j => 92 + 155 * j;
const eyeGaugeX = 274;
let eyeStrain = null;
const eyeGaugeWidth = 112;
let eyeGauge = -1;
function eyeTight(o, j) {
  return o.tension[j] > o.tensionTarget[j] + .12;
}
function eyeLoose(o, j) {
  return o.tension[j] < o.tensionTarget[j] - .10;
}
function turnEyeScrew(e) {
  if (!wide || lens.target !== 3 || lens.anim || paused) return;
  const [a, b] = pointerHall(e);
  const x = a - 1920, y = b + 594;
  const j = Math.round((y - 135) / 155);
  if (limbs().done[1] || j < 0 || j > 2 || Math.hypot(x - eyeScrewX, y - eyeScrewY(j)) > 25) return;
  eyeGauge = j;
  clank(188, .18);
  dirty = true;
  return true;
}

function projector(o) {
  return o.projector ??= {
    x: 745, y: 510,
    targetX: 745 + (Math.random() < .5 ? -1 : 1) * (46 + Math.random() * 63),
    targetY: 510 + (Math.random() < .5 ? -1 : 1) * (18 + Math.random() * 19),
    reveal: 0, exposure: 0,
  };
}
function projectionSpot(o) {
  const lamp = projector(o);
  return [650 + (lamp.x - lamp.targetX) * 1.65,
    446 - o.radius - 76 + (lamp.y - lamp.targetY) * 3];
}
function projectionTick(o, dt) {
  const lamp = projector(o);
  lamp.reveal = Math.min(1, lamp.reveal + dt);
  if (!o.done[1] || o.projected || !wide || lens.anim || grip ||
      (lens.target !== -1 && lens.target !== 4)) return;
  const [x, y] = projectionSpot(o);
  const centered = Math.hypot(x - 650, y - (446 - o.radius - 76)) < o.radius * .49;
  lamp.exposure = centered ? lamp.exposure + dt : 0;
  if (lamp.exposure >= .65) {
    o.projected = true;
    clank(318, .55);
    score(4, 3);
    if (!net.exterior) openHull();
    else if (lens.target === -1) look(4);
    dirty = true;
    write();
  }
}
function organTick(dt) {
  let o = limbs();
  if (o.done.every(Boolean)) projectionTick(o, dt);
  for (let i = 0; i < 2; i++)
    o.level[i] = Math.max(0, Math.min(1, o.level[i] + dt * (o.power[i] > 0 ? 0.86 : -1.6)));
  replaceGlass(o, dt);
  o.crack = Math.max(0, o.crack - dt);
  if (grip?.part === 'pull' && !o.done[0]) {
    const held = o.test >= .82 && holdState(o) === 'held';
    o.holdTime = held ? (o.holdTime || 0) + dt : 0;
    if (o.holdTime >= .85) {
      o.lift = o.test * 36 / 76;
      finishOrgan(0);
    }
  } else if (!o.done[0]) {
    o.holdTime = 0;
    o.test = Math.max(0, o.test - dt * 1.7);
  }
  o.lift += (Number(o.done[0] && o.power[0] > 0) - o.lift) * Math.min(1, dt * 3);
  if (!o.done[1]) {
    if (o.power[1] > 0) for (let j = 0; j < 3; j++) {
      if (!eyeLoose(o, j) || (grip?.organ && grip.index === j)) continue;
      const speed = (1.4 + (o.tensionTarget[j] - o.tension[j]) * 2.8) * dt;
      const end = o.aim[j] <= 2 ? 5 : 0;
      o.mirror[j] += Math.sign(end - o.mirror[j]) * Math.min(speed, Math.abs(end - o.mirror[j]));
    }
    let clear = o.glassClean && o.power[1] > 0 && o.level[1] >= 1 && o.focal.every((_, j) => !eyeLoose(o, j) && aligned(o, j));
    o.exposure = clear && !grip ? (o.exposure || 0) + dt : 0;
    if (o.exposure >= eyeExposureTime) {
      finishOrgan(1);
    }
  }
}
function finishOrgan(i) {
  let o = limbs();
  if (o.done[i]) return;
  o.done[i] = true;
  if (i === 0 && grip?.part === 'pull') grip = null;
  if (i === 1) eyeGauge = -1;
  clank(244, 0.68);
  score(3, i + 2);
  dirty = true;
  write();
}
function zoneAt(x, y) {
  if (x < 0 || x >= 2880) return -1;
  if (y >= 0 && y < 594) return Math.floor(x / 960);
  if (grown() && x >= 1920 && y >= -594 && y < 1188) return y < 0 ? 3 : 4;
  return -1;
}
function branchHit(x, y) {
  let id = lens.target === 3 ? 1 : 0,
    o = limbs();
  x -= 1920;
  y += id ? 594 : -594;
  if (x < 145 && y > 65 && y < 195) return 'source';
  if (o.done[id] && x > 810 && y < 100) return 'return';
  if (id && o.done[0] && o.done[1] && !o.projected) {
    const lamp = projector(o);
    if (Math.abs(x - lamp.x) < 48 && Math.abs(y - lamp.y) < 40) return 'projector';
  }
  if (id && !o.done[1]) {
    const row = eyeScrewY(eyeGauge);
    if (eyeGauge >= 0 && x >= eyeGaugeX - 10 && x <= eyeGaugeX + eyeGaugeWidth + 10 &&
        Math.abs(y - row) <= 20) return 'torque' + eyeGauge;
    const j = Math.round((y - 135) / 155);
    if (j >= 0 && j < 3 && Math.hypot(x - eyeScrewX, y - eyeScrewY(j)) < 22) return 'screw' + j;
  }
  if (o.level[id] < 0.97 || o.power[id] <= 0 || o.done[id]) return '';
  if (id) {
    let j = Math.round((y - 135) / 155);
    if (j < 0 || j > 2 || Math.abs(y - 135 - 155 * j) > 68) return '';
    if (x >= 133 && x <= 425) return 'lens' + j;
    if (x > 425 && x < 551) return 'glass' + j;
  } else {
    if (o.broken) return '';
    if (x > 808 && y > 330 && y < 543) return 'pull';
    let j = Math.round((x - 78) / 82);
    if (j >= 0 && j < 5 && y > 213 && y < 534) return 'cord' + j;
  }
  return '';
}
function organStart(d) {
  let o = limbs(),
    j = +d.part.slice(-1);
  d.organ = true;
  d.index = j;
  if (d.part === 'projector') {
    d.lampX = projector(o).x;
    d.lampY = projector(o).y;
  }
  if (d.part.startsWith('torque')) organMove(d);
  else if (lens.target === 3) eyeGauge = -1;
  if ((d.part.startsWith('glass') || d.part.startsWith('lens')) && eyeTight(o, j)) {
    eyeStrain = {drag: d, start: roomTime};
    clank(92, .17);
    return;
  }
  if (d.part.startsWith('lens')) d.base = o.focus[j];
  if (d.part.startsWith('glass')) d.base = o.mirror[j];
  if (d.part.startsWith('cord')) d.base = o.cord[j];
}
function organMove(d) {
  let o = limbs(),
    j = d.index,
    dx = d.x - d.a,
    dy = d.y - d.b;
  if (d.part === 'projector') {
    const lamp = projector(o);
    lamp.x = Math.max(620, Math.min(870, d.lampX + dx));
    lamp.y = Math.max(468, Math.min(552, d.lampY + dy));
    lamp.exposure = 0;
    return;
  }
  if (d.part === 'pull') {
    const previous = holdState(o);
    const previousLift = o.test;
    o.test = Math.max(0, Math.min(1, dy / 98));
    const condition = holdState(o);
    if (previous === 'held' && condition === 'slip' && o.test > previousLift) {
      handSlip = {hand: o, at: net.age, height: Math.max(5, previousLift * 36)};
    } else if (condition !== 'slip') handSlip = null;
    if (condition !== previous && o.test > .15) {
      if (condition === 'crush') glassSound('strain');
      else clank(condition === 'held' ? 182 : 88, .18);
    }
    return;
  }
  if (d.part.startsWith('torque')) {
    const value = Math.max(0, Math.min(1, (d.x - 1920 - eyeGaugeX) / eyeGaugeWidth));
    if (Math.floor(value * 14) !== Math.floor(o.tension[j] * 14)) clank(178, .09);
    o.tension[j] = value;
    return;
  }
  if (d.base == null) return;
  let rail = d.part.startsWith('lens'),
    mirror = d.part.startsWith('glass');
  let a = rail ? o.focus : mirror ? o.mirror : o.cord;
  if (!rail && !mirror) {
    let next = Math.max(0, Math.min(6, d.base + dy / 43));
    if (o.broken) return;
    let before = contact(o, j);
    a[j] = next;
    let after = contact(o, j);
    if (after.squeeze >= 9) {
      fracture(o);
      return;
    }
    if (after.squeeze > 0 && before.squeeze === 0) glassSound('strain', j);
    else if (before.gap > 0 && after.gap === 0) glassSound('touch', j);
    else if (Math.floor(before.load / 18) !== Math.floor(after.load / 18)) clank(114, 0.06);
    return;
  }
  let next = Math.max(0, Math.min(5, d.base + (rail ? dx / 44 : dy / 20)));
  if (Math.floor(next) !== Math.floor(a[j])) clank(153, 0.075);
  a[j] = next;
}
function organRelease(d, x, y) {
  let o = limbs();
  d.x = x;
  d.y = y;
  organMove(d);
  if (d.part === 'source' && Math.hypot(x - d.a, y - d.b) < 30) {
    look(-1);
    return;
  }
  if (d.part === 'return') {
    look(-1);
    return;
  }
  if (d.part === 'pull' && o.power[0] > 0 && o.test > 0.8 && !o.done[0]) {
    if (holdState(o) === 'crush') fracture(o);
    else clank(74, 0.4);
  }
  dirty = true;
  write();
}
function backToOrgan(i) {
  zoom(true);
  if (!wide) return;
  if (fly) {
    fly = null;
    camera.hidden = true;
    document.body.classList.remove('moving');
  }
  look(i ? 3 : 4);
}
