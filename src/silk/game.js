// V · La route de soie. IDs follow the rider, positions run from tail to head.
const silkNames = ['Pince', 'Souffle', 'Écaille', 'Œil', 'Cœur'];
const silkTint = ['#ffae54', '#74efd7', '#b69ffa', '#7ac8ff', '#ff6854'];
const silkKind = [0, 1, 2, 3, 4, 0, 1, 2];
const silkPasses = [
  {
    name: 'La faille',
    organ: 1,
    song: [1, 0, 1],
    hint: 'Deux prises, une sur chaque rive.',
    gesture: 'Gonfle les deux soufflets en tirant vers le haut.',
  },
  {
    name: 'Le vent de verre',
    organ: 2,
    song: [2, 4, 2],
    hint: 'Le cœur est à nu. Deux écailles peuvent l’abriter.',
    gesture: 'Rabats les écailles vers le bas.',
  },
  {
    name: 'La paroi',
    organ: 0,
    song: [0, 0, 4, 1],
    hint: 'Deux prises côte à côte, juste derrière la tête.',
    gesture: 'Déploie les deux pinces vers la droite.',
  },
  {
    name: 'Le boyau',
    organ: 3,
    song: [3, 1, 0, 3],
    hint: 'Les deux écailles alourdissent la queue. Détache-les à l’arrière.',
    gesture: 'Soulève la paupière pour sonder le tunnel.',
  },
  {
    name: 'Le lac de sel',
    organ: 1,
    song: [1, 3, 1, 4],
    hint: 'Une poche d’air au milieu de chaque moitié.',
    gesture: 'Gonfle les deux poches d’air vers le haut.',
  },
  {
    name: 'La dernière montagne',
    organ: 4,
    song: [4, 3, 2, 1, 0, 4],
    hint: 'Au centre, le cœur contre l’œil. Aux extrémités, les deux écailles.',
    gesture: 'Fais battre le cœur en tirant vers le bas.',
  },
];
const silkPointers = new Map();
let silkPinch = 0,
  silkDir = 0,
  silkWheel = 0,
  silkClock = 0,
  silkDrag = null,
  silkEcho = null,
  silkPulse = null,
  silkText = '',
  silkUntil = 0;
function onSilkRoad() {
  return behind() && crossing(net.rear) && net.rear.crossingTime >= 41 && location.hash !== '#envol';
}
function silkState() {
  return (net.silk ??= {
    stage: 0,
    order: [2, 0, 1, 4, 6, 5, 3, 7],
    rider: 5,
    target: 5,
    zoom: 1,
    charged: [],
    shed: 0,
    notes: [],
    motion: 0,
    trail: 0,
    thread: 0,
    inside: false,
    walk: 0,
  });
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
  silkEcho = null;
  silkDir = 0;
  if (s.zoom === 3) silkEcho = { next: silkClock + 0.28, index: 0 };
  write();
}
function silkTone(k, id = -1) {
  silkPulse = { k, id, time: silkClock };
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
function silkReady(s) {
  const a = s.order.map((i) => silkKind[i]);
  switch (s.stage) {
    case 0:
      return a[0] === 0 && a[7] === 0;
    case 1:
      return a[a.indexOf(4) - 1] === 2 && a[a.indexOf(4) + 1] === 2;
    case 2:
      return a[6] === 0 && a[7] === 0;
    case 3:
      return s.shed === 2;
    case 4:
      return [1, 2].some((i) => a[i] === 1) && [5, 6].some((i) => a[i] === 1);
    case 5:
      return a[0] === 2 && a[7] === 2 && a[3] + a[4] === 7;
  }
}
function silkAwake(s) {
  return silkKind.every((k, id) => k !== silkPasses[s.stage].organ || s.charged.includes(id));
}
function silkPlay(s, id) {
  const k = silkKind[id],
    pass = silkPasses[s.stage];
  silkTone(k, id);
  if (!silkAwake(s)) {
    silkSay('À pied · ' + pass.gesture);
    return;
  }
  const a = [...s.notes, k];
  const len = a.length;
  while (a.length && !a.every((n, i) => n === pass.song[i])) a.shift();
  if (a.length < len) {
    silkSay('Un écho dissonant…', 0.85);
    clank(68, 0.22);
  } else silkUntil = 0;
  s.notes = a;
  if (a.length === pass.song.length) {
    if (silkReady(s)) {
      s.motion = 0.001;
      s.zoom = 2;
      silkUntil = 0;
      silkDrag = null;
      silkEcho = null;
      clank(68, 1.1);
    } else {
      silkSay('Le chant est juste. Observe les ruines dans le désert.', 4);
      s.notes = [];
      clank(66, 0.45);
    }
  }
  write();
}
function silkPoint(s, j) {
  const x = s.zoom === 0 ? 320 + (j - s.rider) * 145 : 62 + 61 * j;
  const y = s.zoom === 0 ? 213 : 212;
  return [x, y + Math.sin(silkClock * 2 - j * 0.68) * 5];
}
const silkPins = [
  [192, 259],
  [417, 118],
  [246, 99],
  [464, 232],
  [166, 176],
  [371, 278],
  [323, 83],
  [283, 282],
  [441, 152],
  [192, 259],
];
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
      if (s.thread >= silkPins.length - 1) {
        if (s.motion > 9) silkFinish(s);
      } else s.motion = 5;
    } else if (s.motion >= 6) {
      s.stage++;
      s.motion = 0;
      s.shed = 0;
      s.notes = [];
      s.charged = [];
      s.trail = 0;
      silkSetView(s, 2);
      clank(158, 0.6);
    }
    return;
  }
  if (s.trail < 1) s.trail = Math.min(1, s.trail + dt * (0.31 - 0.018 * s.stage));
  if (s.zoom === 0) {
    if (silkDir) s.target = Math.max(s.shed, Math.min(7, s.rider + silkDir));
    s.rider += Math.sign(s.target - s.rider) * Math.min(Math.abs(s.target - s.rider), dt * 2.7);
  }
  if (silkEcho && silkClock >= silkEcho.next) {
    const song = silkPasses[s.stage].song;
    silkTone(song[silkEcho.index++]);
    silkEcho.next += 0.64;
    if (silkEcho.index === song.length) silkEcho = null;
  }
}
function silkNearest(s, x, y) {
  let best = -1,
    dist = s.zoom === 0 ? 70 : 33;
  for (let j = s.shed; j < 8; j++) {
    const [px, py] = silkPoint(s, j),
      d = Math.hypot(x - px, y - py);
    if (d < dist) {
      best = j;
      dist = d;
    }
  }
  return best;
}
function silkAction(s, d, x, y) {
  const dx = x - d.x,
    dy = y - d.y,
    tap = Math.hypot(dx, dy) < 17;
  if (s.inside) {
    s.walk = Math.max(-120, Math.min(120, x - 320));
    write();
    return;
  }
  if (s.motion) {
    if (s.stage === 5 && s.motion === 5) {
      const a = silkPins[s.thread],
        b = silkPins[s.thread + 1];
      if (Math.hypot(d.x - a[0], d.y - a[1]) < 38 && Math.hypot(x - b[0], y - b[1]) < 38) {
        silkTone(s.thread % 5);
        s.thread++;
        if (s.thread === silkPins.length - 1) s.motion = 5.001;
        write();
      }
    }
    return;
  }
  if (tap && y < 63 && x >= 348) {
    silkSetView(s, Math.min(3, Math.floor((x - 348) / 73)));
    return;
  }
  const p = silkPasses[s.stage];
  if (s.zoom === 3) {
    silkSetView(s, 3);
    return;
  }
  if (s.zoom === 2) {
    silkSay(p.hint, 5);
    return;
  }
  const j = d.slot;
  if (s.zoom === 0) {
    if (j === -1 || Math.abs(j - s.rider) > 0.24) {
      s.target = j >= 0 ? j : Math.max(s.shed, Math.min(7, Math.round(s.rider + (x - 320) / 145)));
      return;
    }
    const id = s.order[j],
      k = silkKind[id];
    if (k !== p.organ || s.charged.includes(id)) {
      silkTone(k, id);
      return;
    }
    if ((k === 0 && dx > 40) || ([1, 3].includes(k) && dy < -40) || ([2, 4].includes(k) && dy > 40)) {
      s.charged.push(id);
      silkTone(k, id);
      clank(108, 0.3);
      if (silkAwake(s)) silkSay('Elle écoute. Les dunes chantent au loin…', 4);
      write();
    } else silkSay(p.gesture);
    return;
  }
  if (j < 0) return;
  const id = s.order[j];
  if (tap) {
    silkPlay(s, id);
    return;
  }
  if (s.stage === 3 && j === s.shed && silkKind[id] === 2 && dy > 48 && s.shed < 2) {
    s.shed++;
    s.rider = Math.max(s.shed, s.rider);
    s.target = s.rider;
    clank(96, 0.3);
    write();
    return;
  }
  const dest = silkNearest(s, x, y);
  if (dest >= 0 && dest !== j) {
    const ride = Math.round(s.rider);
    [s.order[j], s.order[dest]] = [s.order[dest], s.order[j]];
    s.rider = s.target = ride === j ? dest : ride === dest ? j : ride;
    silkUntil = 0;
    s.notes = [];
    clank(174, 0.21);
    write();
  }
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
    if (silkPointers.size === 1) silkDrag = { id, x, y, u: x, v: y, slot: silkNearest(s, x, y) };
    else {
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
