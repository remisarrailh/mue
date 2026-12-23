const silkTint = ['#ffae54', '#74efd7', '#b69ffa', '#7ac8ff', '#ff6854'];
const silkPasses = [
  {
    name: 'La faille',
    gesture: 'Tire sur le corps. Où ses pattes prennent-elles appui ?',
    hint: 'Enfonce sa queue dans la roche, puis étire sa tête vers la rive.',
  },
  {
    name: 'Le vent de verre',
    gesture: 'Maintiens la carapace pour la faire se recroqueviller.',
    hint: 'Ses antennes se couchent avant la rafale. Relâche dès le calme.',
  },
  {
    name: 'La paroi',
    gesture: 'Déplace les pinces. Celle qui porte son poids se crispe.',
    hint: 'La pince ouverte peut saisir une prise proche de l’autre.',
  },
  {
    name: 'Le boyau',
    gesture: 'Fais glisser l’air sous sa peau. Regarde où il s’accumule.',
    hint: 'Chaque poche tient deux bulles. Évacue-les par les ouïes de la queue.',
  },
  {
    name: 'Le lac de sel',
    gesture: 'Déplace les débris sur son dos. Observe son reflet.',
    hint: 'Le gros rouage pèse deux fois le petit. Change aussi de place.',
  },
  {
    name: 'La dernière montagne',
    gesture: 'Son pouls ralentit. Touche son cœur au retour de l’onde.',
    hint: 'Attends que le cercle de lumière touche le bord du cœur.',
  },
];
const silkPointers = new Map();
let silkPinch = 0,
  silkDir = 0,
  silkWheel = 0,
  silkClock = 0,
  silkDrag = null,
  silkText = '',
  silkUntil = 0;
function onSilkRoad() {
  return behind() && crossing(net.rear) && net.rear.crossingTime >= 41 && location.hash !== '#envol';
}
function silkResetPass(s) {
  Object.assign(s, {
    version: 2,
    zoom: 1,
    rider: 5,
    target: 5,
    trail: 0,
    walk: 0,
    time: 0,
    pinned: false,
    reach: 0,
    brace: 0,
    miles: 0,
    arms: [0, 1],
    free: 0,
    flow: [],
    push: 0,
    edge: undefined,
    steam: -10,
    bump: -10,
    air: [0, 1, 2, 0, 1, 0, 2, 1],
    weights: [6, 7],
    tilt: 0,
    steady: 0,
    beats: 0,
    lastBeat: -1,
    spin: 0,
    coil: 0,
    strands: [],
  });
  silkDrag = null;
  silkDir = 0;
  silkUntil = 0;
}
function silkState() {
  const s = (net.silk ??= { stage: 0, motion: 0, inside: false });
  if (s.version !== 2) {
    silkResetPass(s);
    if (!s.inside) s.motion = 0;
  }
  return s;
}
const silkClamp = (x, a = 0, b = 1) => Math.max(a, Math.min(x, b));
function silkCamera(s) {
  const scale = [1.57, 1, 0.86, 0.69][s.zoom];
  const focus = silkBody(s, s.rider);
  return [
    scale,
    320 - scale * (s.zoom === 0 ? silkClamp(focus[0], 176, 464) : 320),
    199 - scale * (s.zoom === 0 ? silkClamp(focus[1], 143, 255) : 199),
  ];
}
function silkLocal(s, x, y) {
  if (s.motion || s.inside) return [x, y];
  const [f, a, b] = silkCamera(s);
  return [(x - a) / f, (y - b) / f];
}
const silkRocks = [
  [309, 274],
  [405, 245],
  [312, 193],
  [444, 149],
  [340, 94],
  [532, 81],
  [535, 229],
  [222, 129],
];
function silkLoad(s) {
  return (s.weights[0] - 3.5) * 2 + (s.weights[1] - 3.5) + (s.rider - 3.5) * 0.8;
}
function silkWind(s) {
  return s.time % 5.2;
}
function silkWave(s) {
  return s.time % 2.1;
}
// The logical transfer is atomic. The trailing air front drives the membrane and the hiss.
function silkPressure(s, j) {
  if (!Number.isInteger(j)) {
    const i = Math.floor(j);
    return silkPressure(s, i) * (i + 1 - j) + silkPressure(s, i + 1) * (j - i);
  }
  let n = s.air[j] || 0;
  for (const f of s.flow || []) {
    const q = silkClamp((s.time - f.start) / f.duration);
    if (f.to === j) n -= 1 - silkClamp((q - 0.62) / 0.38);
    if (f.from === j) n += 1 - silkClamp(q / 0.38);
  }
  return silkClamp(n, 0, 2);
}
function silkHiss() {
  if (!sound || !window.AudioContext) return;
  const a = (fxAudio ??= new AudioContext()),
    t = a.currentTime;
  const noise = a.createBuffer(1, Math.floor(a.sampleRate * 0.72), a.sampleRate),
    samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource(),
    filter = a.createBiquadFilter(),
    level = a.createGain();
  src.buffer = noise;
  filter.type = 'bandpass';
  filter.Q.value = 0.85;
  filter.frequency.setValueAtTime(5050, t);
  filter.frequency.exponentialRampToValueAtTime(920, t + 0.67);
  level.gain.setValueAtTime(0, t);
  level.gain.linearRampToValueAtTime(0.26, t + 0.028);
  level.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
  src.connect(filter);
  filter.connect(level);
  level.connect(a.destination);
  src.start();
}
function silkTunnel(s, dt) {
  s.flow ??= [];
  for (const f of s.flow) {
    if (s.time < f.start + f.duration || f.done) continue;
    f.done = true;
    if (f.to < 0) {
      s.steam = s.time;
      silkHiss();
    } else silkTone(1);
  }
  s.flow = s.flow.filter((f) => !f.done);
  // The foremost inflated segment stops against the lip of the tunnel.
  const stop = s.air.reduce((last, n, i) => (n ? i : last), -1);
  const phase = s.time % 3.55;
  const push = silkClamp((phase - 0.62) / 1.02) * silkClamp((2.35 - phase) / 0.61);
  s.push = stop < 0 ? 0 : push;
  const edge = stop < 0 ? 540 : 82 + 53 * stop + 69 - 34 * push;
  s.edge = (s.edge ?? edge) + (edge - (s.edge ?? edge)) * (1 - Math.exp(-dt * 12));
  if (stop >= 0 && phase >= 1.68 && phase - dt < 1.68) {
    s.bump = s.time;
    clank(73, 0.32);
  }
  if (stop < 0 && !s.flow.length && s.time - (s.steam ?? -10) > 0.82) silkWin(s);
}

function silkBody(s, j) {
  const q = j / 8,
    sw = Math.sin(s.time * 3 - j * 0.9) * 3;
  let x = 74 + j * 59,
    y = 219 + sw;
  if (s.stage === 0) {
    const pull = s.reach;
    x = 69 + q * 277 + pull * (s.pinned ? q : 0.46 + 0.14 * q);
    y =
      222 +
      sw -
      34 * Math.sin(q * Math.PI) +
      (!s.pinned ? pull * 0.21 : 0) * q +
      (j === 0
        ? s.pinned
          ? 17
          : silkDrag?.slot === 0
            ? silkClamp((silkDrag.v - silkDrag.y) * 0.65, 0, 17)
            : 0
        : 0);
  } else if (s.stage === 1) {
    const a = 4.2 + q * 5.4,
      v = s.brace;
    x = 45 + s.miles * 2.7 + q * 310 + (Math.cos(a) * 62 + 150 - q * 310) * v;
    y = 238 + sw - (55 + Math.sin(a) * 61) * v;
  } else if (s.stage === 2) {
    const [a, b] = silkRocks[s.arms[1 - s.free]];
    x = a - 260 * (1 - q) - 24;
    y = Math.min(288, b + 174 * (1 - q) + 21) + sw;
  } else if (s.stage === 3) {
    const n = silkPressure(s, j);
    x = 82 + 53 * j + (s.push || 0) * (6 + 5 * q);
    y = 249 + sw * 0.42 - n * 20 + (j === 8 ? 3 : 0);
  } else if (s.stage === 4) {
    y = 216 + sw + s.tilt * (q - 0.5) * 122;
  } else {
    const u = s.beats / 3;
    x += Math.sin(q * Math.PI * 2) * 36 * u;
    y -= Math.sin(q * Math.PI) * 46 * u;
  }
  return [x, y];
}
function silkNearest(s, x, y) {
  let d = 53,
    j = -1;
  for (let i = 0; i < 9; i++) {
    const a = silkBody(s, i),
      r = Math.hypot(a[0] - x, a[1] - y);
    if (r < d) {
      d = r;
      j = i;
    }
  }
  return j;
}
function silkWin(s) {
  if (s.motion) return;
  s.motion = 0.001;
  silkSetView(s, 2);
  clank(68, 1.1);
  write();
}
function silkStartDrag(s, d) {
  if (s.motion || s.inside || d.y < 52 || d.y > 348) return;
  const [x, y] = silkLocal(s, d.x, d.y);
  d.slot = silkNearest(s, x, y);
  d.start = [x, y];
  if (s.stage === 1 && d.slot >= 0) d.shield = true;
  if (s.stage === 2) {
    const [a, b] = silkRocks[s.arms[s.free]];
    d.claw = Math.hypot(x - a, y - b) < 40;
  }
  if (s.stage === 4)
    d.cargo = s.weights.findIndex((j) => {
      const [a, b] = silkBody(s, j);
      return Math.hypot(x - a, y - (b - 41)) < 34;
    });
}
function silkRelease(s, d, x, y) {
  if (!d.start) return;
  const [a, b] = silkLocal(s, x, y),
    dx = a - d.start[0],
    dy = b - d.start[1];
  const tap = Math.hypot(dx, dy) < 16,
    j = d.slot;
  if (tap && j >= 0 && j < 8) s.target = j;
  if (s.stage === 0) {
    if (j === 0 && dy > 24) {
      s.pinned = true;
      clank(93, 0.45);
    }
    if (j >= 7 && s.pinned && a > 499 && Math.abs(b - 219) < 67) {
      silkWin(s);
      return;
    }
    if (j >= 7 && dx > 50 && !s.pinned) {
      silkSay('Ses pattes arrière dérapent.');
      clank(64, 0.35);
    }
  } else if (s.stage === 2) {
    const load = s.arms[1 - s.free],
      anchor = silkRocks[load];
    const dest = silkRocks.findIndex(([u, v]) => Math.hypot(u - a, v - b) < 33);
    if (d.claw && dest >= 0 && dest !== load && dest !== s.arms[s.free]) {
      const h = silkRocks[dest];
      if (Math.hypot(h[0] - anchor[0], h[1] - anchor[1]) <= 143) {
        s.arms[s.free] = dest;
        s.free = 1 - s.free;
        silkTone(dest % 5);
        if (dest === 5) silkWin(s);
      } else {
        clank(71, 0.38);
        silkSay('Le tendon se tend puis lâche.');
      }
    } else if (!d.claw && !tap) clank(82, 0.19);
  } else if (s.stage === 3 && j >= 0 && j < 8 && s.air[j] && Math.abs(dx) > 23) {
    let k = j + Math.sign(dx);
    while (dx < 0 && k >= 0 && !s.air[k] && a < 82 + 53 * k - 23) k--;
    if (k < 0 || (k < 8 && s.air[k] < 2)) {
      s.air[j]--;
      if (k >= 0) s.air[k]++;
      s.flow ??= [];
      s.flow.push({ from: j, to: k, start: s.time, duration: 0.19 + Math.abs(k - j) * 0.064 });
      clank(185, 0.09);
    } else {
      silkSay('La peau est déjà tendue.');
      clank(98, 0.25);
    }
  } else if (s.stage === 4 && d.cargo >= 0) {
    const to = silkClamp(Math.round((a - 74) / 59), 0, 7);
    if (!s.weights.includes(to)) {
      s.weights[d.cargo] = to;
      clank(113, 0.22);
    }
  } else if (s.stage === 5 && j === 4) {
    const beat = Math.floor(s.time / 2.1);
    if (beat === s.lastBeat) return;
    s.lastBeat = beat;
    if (Math.abs(silkWave(s) - 1.54) < 0.265) {
      s.beats++;
      silkTone(s.beats);
      if (s.beats >= 3) silkWin(s);
    } else {
      s.beats = Math.max(0, s.beats - 1);
      clank(78, 0.28);
    }
  }
  write();
}
function silkTrace(s, d, x, y) {
  const dx = (x - 320) / 156,
    dy = (y - 191) / 114,
    r = Math.hypot(dx, dy);
  if (r < 0.52 || r > 1.47) {
    d.angle = null;
    return;
  }
  const angle = Math.atan2(dy, dx);
  if (d.angle != null) {
    const step = Math.atan2(Math.sin(angle - d.angle), Math.cos(angle - d.angle));
    if (Math.abs(step) < 1.1) {
      if (!s.spin && Math.abs(step) > 0.008) s.spin = Math.sign(step);
      const before = s.coil;
      s.coil = Math.max(0, s.coil + step * (s.spin || 1));
      if (!s.coil) s.spin = 0;
      if (Math.floor(s.coil * 2) !== Math.floor(before * 2)) {
        silkTone(Math.floor(s.coil * 2) % 5);
        if (s.coil > before) s.strands.push(angle);
        else s.strands.pop();
      }
      if (s.coil >= Math.PI * 4) {
        s.motion = 5.001;
        write();
      }
    }
  }
  d.angle = angle;
}

function silkSay(text, seconds = 3) {
  silkText = text;
  silkUntil = silkClock + seconds;
}
function silkSetView(s, z) {
  silkOldView = s.zoom;
  silkChange = silkClock;
  if (silkCanvas) {
    silkPrev ??= document.createElement('canvas');
    silkPrev.width = 640;
    silkPrev.height = 396;
    silkPrev.getContext('2d').drawImage(silkCanvas, 0, 0);
  }
  s.zoom = Math.max(0, Math.min(3, z));
  silkUntil = 0;
  silkDrag = null;

  silkDir = 0;

  write();
}
function silkTone(k) {
  if (!sound || !window.AudioContext) return;
  const a = (fxAudio ??= new AudioContext());
  if (a.state === 'suspended') a.resume();
  const t = a.currentTime,
    f = [220, 277.18, 329.63, 415.3, 493.88][k];
  for (const h of [1, 2, 3]) {
    const o = a.createOscillator(),
      v = a.createGain();
    o.type = h === 1 ? 'triangle' : 'sine';
    o.frequency.value = f * h;
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(0.108 / (h * h), t + 0.02);
    v.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);
    o.connect(v);
    v.connect(a.destination);
    o.start();
    o.stop(t + 1.4);
  }
}
function silkFinish(s) {
  s.inside = true;
  s.walk = 0;
  s.motion = 0;
  silkDrag = null;
  silkUntil = 0;
  write();
}
function silkStep(s, dt) {
  silkClock += dt;
  if (s.inside) {
    if (Math.floor(silkClock / 1.26) !== Math.floor((silkClock - dt) / 1.26)) clank(49, 0.6);
    s.walk = Math.max(-120, Math.min(120, s.walk + silkDir * dt * 100));
    return;
  }
  if (s.motion) {
    const before = s.motion;
    s.motion += dt;
    if (s.stage < 5 && before < 4.64 && s.motion >= 4.64) {
      clank(73, 0.65);
      silkTone(s.stage);
    }
    if (s.stage === 5 && before < 7.7 && s.motion >= 7.7) clank(50, 1);
    if (s.stage === 5 && s.motion >= 5) {
      if (s.coil >= Math.PI * 4) {
        if (s.motion > 9) silkFinish(s);
      } else s.motion = 5;
    } else if (s.motion >= 6) {
      s.stage++;
      s.motion = 0;

      silkResetPass(s);
      clank(158, 0.6);
      write();
    }
    return;
  }
  s.time += dt;
  if (s.stage === 3) silkTunnel(s, dt);
  s.trail = Math.min(1, s.trail + dt * 0.3);
  if (silkDir) s.target = silkClamp(s.rider + silkDir, 0, 7);
  s.rider += Math.sign(s.target - s.rider) * Math.min(Math.abs(s.target - s.rider), dt * 3);
  const d = silkDrag;
  if (s.stage === 0) {
    const wanted =
      d?.slot >= 7
        ? silkClamp((d.u - d.x) / [1.57, 1, 0.86, 0.69][s.zoom] + (d.slot === 7 ? -35 : 0), 0, 227)
        : 0;
    s.reach += (wanted - s.reach) * (1 - Math.exp(-dt * 17));
  }
  if (s.stage === 1) {
    const wind = silkWind(s);
    s.brace += silkClamp((d?.shield ? 1 : 0) - s.brace, -dt * 3.4, dt * 3.4);
    if (wind > 3.32 && wind - dt <= 3.32) clank(97, 0.7);
    if (wind > 3.32 && s.brace < 0.76) s.miles = Math.max(0, s.miles - dt * 43 * (1 - s.brace));
    if (wind < 3.32) s.miles += dt * 13 * (1 - s.brace);
    if (s.miles >= 100) silkWin(s);
  }
  if (s.stage === 4) {
    s.tilt += (silkClamp(silkLoad(s) / 6, -1, 1) - s.tilt) * (1 - Math.exp(-dt * 2.7));
    s.steady = Math.abs(s.tilt) < 0.105 && Math.abs(silkLoad(s)) < 0.64 && !d ? s.steady + dt : 0;
    if (s.steady > 2.3) silkWin(s);
  }
  if (s.stage === 5 && silkWave(s) >= 1.54 && silkWave(s) - dt < 1.54) clank(63, 0.48);
}
function silkAction(s, d, x, y) {
  if (s.inside) {
    s.walk = silkClamp(x - 320, -120, 120);
    write();
    return;
  }
  if (s.motion) {
    if (s.stage === 5 && s.motion === 5) write();
    return;
  }
  if (d.y < 52 && y < 55) {
    if (x >= 348) silkSetView(s, Math.min(3, Math.floor((x - 348) / 73)));
    else if (x > 262) silkSay(silkPasses[s.stage].hint, 6);
    return;
  }
  silkRelease(s, d, x, y);
}

function silkInput(e, x, y) {
  const s = silkState(),
    id = e.pointerId;
  if (e.type === 'wheel') {
    if (!s.motion && !s.inside && performance.now() > silkWheel) {
      silkSetView(s, s.zoom + Math.sign(e.deltaY));
      silkWheel = performance.now() + 230;
    }
    return;
  }
  if (e.type === 'pointerdown') {
    if (sound && window.AudioContext) {
      fxAudio ??= new AudioContext();
      if (fxAudio.state === 'suspended') fxAudio.resume();
    }
    silkPointers.set(id, [x, y]);
    if (silkPointers.size === 1) {
      silkDrag = { id, x, y, u: x, v: y, slot: -1 };
      silkStartDrag(s, silkDrag);
      if (s.stage === 5 && s.motion === 5) silkTrace(s, silkDrag, x, y);
    } else {
      silkDrag = null;
      const [a, b] = silkPointers.values();
      silkPinch = Math.hypot(a[0] - b[0], a[1] - b[1]);
    }
  } else if (e.type === 'pointermove' && silkPointers.has(id)) {
    silkPointers.set(id, [x, y]);
    if (silkPointers.size === 2 && !s.motion && !s.inside) {
      const [a, b] = silkPointers.values(),
        span = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (Math.abs(span - silkPinch) > 78) {
        silkSetView(s, s.zoom + (span < silkPinch ? 1 : -1));
        silkPinch = NaN;
      }
    } else if (silkDrag) {
      silkDrag.u = x;
      silkDrag.v = y;
      if (s.stage === 5 && s.motion === 5) silkTrace(s, silkDrag, x, y);
    }
  } else if (e.type === 'pointerup' || e.type === 'pointercancel') {
    silkPointers.delete(id);
    if (silkDrag?.id === id) {
      const d = silkDrag;
      silkDrag = null;
      if (e.type === 'pointerup') silkAction(s, d, x, y);
    }
  }
}
function silkKey(e, down) {
  const s = silkState();
  if (e.key === 'p') return false;
  const k = e.key.toLowerCase();
  if (['arrowleft', 'arrowright', 'a', 'q', 'd'].includes(k)) {
    silkDir = down ? (['arrowright', 'd'].includes(k) ? 1 : -1) : 0;
    if (!down && !s.inside) s.target = Math.round(s.rider);
  }
  if (down && !e.repeat && !s.motion && !s.inside) {
    if (['+', '=', '-'].includes(k)) silkSetView(s, s.zoom + (k === '-' ? 1 : -1));
    if (/^[1-4]$/.test(k)) silkSetView(s, +k - 1);
  }
  return true;
}
