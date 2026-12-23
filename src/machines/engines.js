function build(id) {
  const lung = id === 2,
    mixing = id === 1;
  let keyDown,
    keyUp,
    help = 'Les modifications des mécanismes réinitialisent la première machine.';

  const $ = (id) => document.getElementById(id),
    copy = structuredClone,
    esc = (x) => String(x).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
  let base = {
    g: [1, 2.4, 2.45, 1.65, 1.1, 26, 18, 31, 20, 28, 21, 100, 1, 0, 9, 0.2],
    m: [
      ['Collier', 74, 2, 1, 33],
      ['Régulateur', 78, 2, 2, 38],
      ['Treuil', 74, 2, 3, 28],
    ],
    e: [
      ['Elle inspire.', 0, 18, 0],
      ['Quelque chose fond.', 17, 0, 0],
      ['Elle rejette sa peau.', 0, 0, 14],
    ],
  };
  let labels = {
      g: [
        'Impulsions /s',
        'Régime rapide ×',
        'Chauffe /s',
        'Pression /s',
        'Dépôt /s',
        'Eau : froid /s',
        'Eau : vapeur /s',
        'Purge : décharge /s',
        'Purge : boue /s',
        'Four : brûlage /s',
        'Four : chaleur /s',
        'Impulsions par palier',
        'Vitesse du temps',
        'Incident toutes les N s (0 = non)',
        'Marge de surcharge en rapide (%)',
        'Accélération par mue',
      ],
      m: [
        'Nom',
        'Seuil haut (%)',
        'Production ×',
        'Type : 1 collier, 2 plaque, 3 treuil',
        'Seuil bas (%)',
      ],
      e: ['Incident', 'Chaleur +', 'Pression +', 'Boue +'],
    },
    titles = { g: 'Circuit', m: 'Mécanismes (un par type)', e: 'Incidents' };
  let c = copy(base),
    draft,
    s,
    mode,
    held = -1,
    hover = -1,
    ac,
    master,
    drone,
    noise,
    audioOn = true,
    last = 0,
    now = 0,
    record = 0;
  const cv = $('machine' + id),
    x = cv.getContext('2d'),
    sin = Math.sin,
    cos = Math.cos,
    pi = Math.PI,
    min = Math.min,
    max = Math.max,
    clamp = (n) => min(100, max(0, n)),
    fmt = (n) => (n >= 1e6 ? n.toExponential(1) : Math.floor(n).toLocaleString('fr-FR')),
    rnd = (n) => Math.floor(Math.random() * n);
  try {
    record = +localStorage.getItem('mueBest') || 0;
  } catch {}
  function audio() {
    if (ac?.state == 'suspended') ac.resume();
    if (ac || !window.AudioContext) return;
    ac = new AudioContext();
    master = ac.createGain();
    master.connect(ac.destination);
    master.gain.value = 0;
    drone = ac.createOscillator();
    drone.type = 'triangle';
    drone.connect(master);
    drone.start();
    noise = ac.createGain();
    noise.connect(master);
    noise.gain.value = 0;
    let a = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
      d = a.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() - 0.5;
    let b = ac.createBufferSource(),
      f = ac.createBiquadFilter();
    f.frequency.value = 1450;
    b.buffer = a;
    b.loop = true;
    b.connect(f);
    f.connect(noise);
    b.start();
  }
  function thud(n = 83, t = 0.27) {
    if (!ac || id !== active) return;
    let o = ac.createOscillator(),
      g = ac.createGain();
    o.frequency.value = n;
    o.frequency.exponentialRampToValueAtTime(29, ac.currentTime + t);
    g.gain.value = 2;
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + t);
    o.connect(g);
    g.connect(master);
    o.start();
    o.stop(ac.currentTime + t);
  }

  function reset() {
    tray = false;
    unbolt = -1;
    if (lung) return lungReset();
    if (mixing) return mixReset();
    release();
    s = {
      open: [0, 0, 0],
      ring: [0, 0, 0],
      tock: [0, 0, 0],
      ping: [0, 0, 0],
      v: [12, 10, 6],
      gain: [1, 1, 1, 1],
      counts: {},
      time: 0,
      total: 0,
      bank: 0,
      fast: false,
      phase: 0,
      fail: [0, 0, 0],
      next: c.g[13],
      event: null,
      pulse: 0,
      tip: '',
      until: 0,
      stage: 0,
      parts: copy(c.m),
      installed: 0,
      pumping: [],
      found: [false, false, false],
      done: [],
      wax: 1,
      bang: -10,
      off: true,
      vent: 2.12,
      door: 1,
    };
    mode = 'ready';
    held = -1;
    $('over').hidden = true;
    ui();
  }

  function overlay(t, b) {
    $('over').innerHTML = '<h1>' + t + '</h1>' + b;
    $('over').hidden = false;
  }
  function pause() {
    pauseNet();
  }
  function lever() {
    audio();
    if (mode == 'ready') {
      s.trip = 0;
      s.off = false;
      mode = 'run';
    } else if (mode == 'run') s.fast = !s.fast;
    thud(135);
    ui();
  }
  function rate() {
    return power(0) * c.g[0] * s.gain[0] * (s.fast ? c.g[1] : 1);
  }

  function trip(i) {
    release();
    waterState = null;
    mode = 'ready';
    s.off = true;
    s.trip = i + 1;
    s.fail = [0, 0, 0];
    s.fast = false;
    s.open = [0, 0, 0];
    s.v = [12, 10, 6];
    s.pumping = [];
    s.event = null;
    s.next = s.time + c.g[13];
    s.pulse = 0;
    s.cooled = false;
    s.clutch = auto(0);
    s.hook = auto(2);
    s.vented = false;
    clank(58, 0.85);
    dirty = true;
  }
  function tick(dt) {
    let g = c.g;
    s.time += dt;
    let n = dt * rate();
    s.total += n;
    s.bank += n;
    let stage = Math.floor(Math.log2(1 + s.total / g[11]));
    if (stage > s.stage) {
      s.stage = stage;
      s.pulse = 1;
      thud(49, 1.5);
    }
    let old = s.phase,
      drive = (s.fast ? g[1] : 1) * (0.32 + 0.68 * min(1, s.time / 36) + stage * g[15]);
    s.phase += dt * min(4, 0.65 * Math.sqrt(drive * s.gain[0]));
    if (Math.floor(old) != Math.floor(s.phase)) {
      thud(77, 0.19);
      score(0, Math.floor(s.phase));
    }
    s.pulse = max(0, s.pulse - dt);
    let v = s.v,
      transfer = [0, 0, 0];
    let flux = v.map((n, i) => {
      if (!part(i) || (i === 1 && s.vented && !auto(i))) return 0;
      let ceiling = max(78, part(i)[1]);
      return min(max(0, ceiling - n), dt * g[i + 2] * s.gain[i + 1] * min(drive, s.fast ? g[1] : 1));
    });
    for (let a = 0; a < 3; a++) {
      if (!part(a)) {
        flux[a] = 0;
        continue;
      }
      if (auto(a)) continue;
      if (held != a) s.open[a] = max(0, s.open[a] - dt * 5);
      else if (!drag) s.open[a] = min(1, s.open[a] + dt * 4);
      let b = (a + 1) % 3,
        k = g[5 + a * 2],
        q = min(dt * s.open[a], (v[a] + flux[a]) / k);
      flux[a] -= q * k;
      transfer[b] = q * g[6 + a * 2];
    }
    sounds();
    if (g[13] && c.e.length) {
      if (!s.event && s.time >= s.next - 4) s.event = c.e[rnd(c.e.length)];
      if (s.time >= s.next) {
        flux = flux.map((n, i) => n + s.event[i + 1]);
        s.next = s.time + g[13];
        s.event = null;
        s.pulse = 1;
        thud(51, 0.8);
      }
    }
    s.v = v.map((n, i) => {
      if (!part(i)) return 12;
      if (auto(i))
        return max(
          12,
          n +
            (n > 31 || (s.pumping[i] && n > 13)
              ? ((s.pumping[i] = true), -14 * dt)
              : ((s.pumping[i] = false), flux[i])),
        );
      let level = clamp(n + flux[i]);
      if (i === 0 && s.cooled) return min(level, part(0)[4]);
      if (i === 1 && s.vented) return min(level, part(1)[4]);
      return min(max(level, part(i)[1], 78), level + transfer[i]);
    });
    for (let i = 0; i < 3; i++) {
      if (
        !part(i) ||
        auto(i) ||
        !s.fast ||
        !transfer[i] ||
        (i === 0 && s.cooled) ||
        (i === 1 && s.vented)
      ) {
        s.fail[i] = 0;
        continue;
      }
      s.fail[i] = max(0, s.fail[i] + v[i] + flux[i] + transfer[i] - s.v[i]);
      if (s.fail[i] >= 100 - max(78, part(i)[1]) + g[14]) {
        trip(i);
        return;
      }
    }
    mechanics(dt);
    waterStep(dt);
  }

  const mint = '#86efbd';
  function part(i) {
    return c.m.find((m) => m[3] == i + 1);
  }
  function auto(i) {
    return !!s.done[i];
  }
  function complete() {
    return mode == 'run' && c.m.every((m) => auto(m[3] - 1));
  }
  function ratio(i) {
    return s.v[i] / (part(i)?.[1] || 100);
  }
  function floatY() {
    return 128 - Math.round(s.v[2] * 0.225);
  }
  function install(i) {
    let m = part(i);
    if (!m || auto(i)) return;
    s.done[i] = true;
    s.found[i] = true;
    s.installed++;
    chime(i);
    s.gain[0] *= m[2];
    s.pulse = 1;
    s.pumping[i] = true;
    thud(350, 0.7);
  }
  function mechanics(dt) {
    if (part(1) && !s.blown && ratio(1) >= 1) {
      s.blown = true;
      s.bang = s.time;
      s.v[1] *= 0.83;
      thud(270, 0.85);
    }
    if (part(0) && s.wax > 0) {
      s.wax = max(0, s.wax - dt * max(0, ratio(0) - 0.66) * 1.3);
      if (!s.wax) {
        thud(180);
      }
    }
    if (s.blown && !s.vented && s.v[1] <= part(1)[4]) {
      s.vented = true;
      thud(175);
    }
    if (part(0) && s.found[0] && !auto(0) && !s.wax && !s.cooled && s.v[0] <= part(0)[4]) {
      s.cooled = true;
      clank(312, 0.27);
    }
    if (part(2) && s.found[2] && s.hook && s.v[2] <= part(2)[4]) install(2);
  }
  function freeLink(i) {
    return (
      s.found[i] &&
      !auto(i) &&
      (i === 0 ? !s.wax && s.cooled : i === 1 ? s.blown && s.vented : !s.hook && ratio(2) >= 1)
    );
  }
  function linkStart(e, i, a, b) {
    if (
      !freeLink(i) ||
      (i === 0 && Math.abs(a - 57) < 5) ||
      (i === 1 && Math.abs(a - 264) > 14) ||
      (i === 2 && b > 109)
    ) {
      s.ping[i] = s.time + 1.4;
      clank(88);
      return;
    }
    cv.setPointerCapture(e.pointerId);
    drag = { k: 10 + i, id: e.pointerId, a, b, sign: a <= 57 ? 1 : -1, progress: 0 };
    clank(132, 0.12);
  }
  function linkMove(d, a, b) {
    let i = d.k - 10;
    if (!freeLink(i)) return;
    let dist = i === 0 ? (a - d.a) * d.sign : i === 1 ? d.a - a : b - d.b;
    let p = max(0, min(1, dist / [13, 20, 14][i]));
    if (Math.floor(p * 4) !== Math.floor(d.progress * 4)) clank(160 + p * 100, 0.09);
    d.progress = p;
    if (p < 0.94) return;
    release();
    clank(364, 0.38);
    if (i === 2) {
      s.hook = true;
      thud(126);
    } else {
      if (!i) s.clutch = true;
      install(i);
    }
    dirty = true;
    write();
  }
  function engage(i) {
    return auto(i) ? 1 : drag?.k === 10 + i ? drag.progress : 0;
  }
  function chevron(a, b, dir, col) {
    for (let j = 0; j <= 4; j++) R(a - dir * j, b - j, 2, 2 * j + 1, j === 4 ? black : col);
  }
  function machine(t) {
    if (part(1)) {
      let p = ratio(1),
        y = 114,
        k = auto(1) ? mint : gold,
        age = s.time - s.bang;
      B(221, 99, 75, 34, shadow);
      R(225, 103, 67, 25, black);
      let dx = Math.round(20 * (1 - engage(1)));
      R(228, 105, 60, 20, black);
      B(230, 107, 14, 16, auto(1) ? mint : steel);
      R(238, 111, 36, 7, shadow);
      R(239, 113, 36, 3, rim);
      B(238 + dx, 104, 13, 22, auto(1) ? mint : freeLink(1) ? gold : rust);
      for (let j = 0; j < 3; j++) R(241 + dx + j * 3, 109, 1, 11, black);
      let bar = Math.round(17 * min(1, max(0, (s.v[1] - part(1)[4]) / (100 - part(1)[4]))));
      if (!auto(1) && bar) B(252, 103, 5, bar + 3, blood);
      if (freeLink(1) && !drag) chevron(247 - (Math.floor(t * 8) % 5), 115, -1, ivory);
      if (s.ping[1] > s.time && s.blown) mark(258 + dx, 115, gold);
      if (!s.blown || age < 0.8) {
        let lift = s.blown ? age * 105 : Math.round(5 * max(0, p - 0.5) * 2),
          j = s.blown ? age * 60 : Math.round(sin(t * 37) * max(0, p - 0.45) * 4);
        if (s.blown) {
          x.save();
          x.translate(258 + j, 115 + lift);
          x.rotate(age * 5);
          x.translate(-258, -115);
          j = 0;
          lift = 0;
        }
        B(221 + j, 99 + lift, 75, 34, steel);
        for (let a of [227, 289]) for (let b of [105, 126]) bolt(a + j, b + lift);
        for (let l = 0; l < 5; l++) R(245 + 6 * l + j, 108 + lift, 3, 14, black);
        if (s.blown) x.restore();
      }
      if ((!s.blown && p > 0.48) || (s.blown && age < 1.2) || (s.blown && dx > 0)) {
        for (let j = 0; j < (s.blown && age < 1 ? 68 : 16 * p); j++) {
          let z = (t * 31 + j * 19) % 28;
          R(235 + sin(j * 3) * 12 + z * 0.4, 102 - z, 2, 2, z < 10 ? ivory : rim);
        }
      }

      let angle = pi * (0.82 + (1.36 * (s.blown ? part(1)[4] : part(1)[1])) / 100);
      O(261 + 24 * cos(angle), 56 + 24 * sin(angle), 2, s.blown ? mint : blood);
    }
    if (part(0)) {
      let a = 57,
        b = 58;
      O(a, b, 13, black);
      O(a, b, 11, auto(0) ? mint : rust);
      O(a, b, 8, shadow);
      for (let i = 0; i < 6; i++) {
        let u = (pi * i) / 3 + s.phase * pi;
        R(a + 9 * cos(u) - 1, b + 9 * sin(u) - 1, 3, 3, ivory);
      }
      let ready = freeLink(0),
        gap = Math.round(13 * (1 - engage(0)));
      let heat = max(0, min(1, (s.v[0] - part(0)[4]) / (100 - part(0)[4])));
      R(36, 55, 43, 7, black);
      R(37, 57, 41, 2, rim);
      if (!auto(0)) {
        let height = Math.ceil(heat * 22);
        B(53, 45, 9, 26, shadow);
        R(56, 47, 3, 22, '#1c3645');
        if (height) R(56, 69 - height, 3, height, heat > 0.38 ? '#ff5926' : gold);
        else R(56, 47, 3, 22, lightBlue);
        if (!ready && s.wax === 0) {
          O(57, 58, 8, black);
          icon(57, 58, 0, heat > 0 ? lightBlue : ivory);
        }
      }
      for (let dir of [-1, 1]) {
        let u = a + dir * (gap + 4);
        B(u - 4, b - 7, 9, 15, auto(0) ? mint : ready ? gold : rust);
        R(u - 1, b - 4, 2, 9, shadow);
        if (ready && !drag) chevron(a + dir * (10 - (Math.floor(t * 9) % 5)), b, -dir, ivory);
      }
      if (auto(0)) {
        O(a, b, 8, black);
        O(a, b, 6, mint);
        bolt(a + 4 * cos(s.phase * pi), b + 4 * sin(s.phase * pi));
      }
      if (s.wax > 0) {
        for (let j = -13; j <= 13; j++) {
          let h = Math.floor(s.wax * (23 + 4 * sin(2 * j)));
          R(a + j, b - 12, 1, h, '#98734a');
          if (h > 4) R(a + j, b - 11, 1, 3, '#cfb37a');
          if (ratio(0) > 0.66 && j % 6 == 0) R(a + j, b - 12 + h + ((t * 22 + j + 60) % 22), 2, 3, gold);
        }
      }
    }
    if (part(2)) {
      let y = floatY(),
        end = s.hook ? y - 3 : 99 + Math.round(engage(2) * (y - 102));
      B(184, 87, 18, 10, steel);
      O(193, 92, 4, auto(2) ? mint : rim);
      for (let j = 96; j < end; j += 4) {
        R(192, j, 3, 4, black);
        R(193, j, 1, 3, ivory);
      }
      B(181, y - 1, 22, 7, s.hook ? mint : rust, gold);
      O(193, y, 4, black);
      O(193, y, 3, rim);
      O(193, y, 2, black);
      B(187, end - 5, 13, 6, s.hook ? mint : freeLink(2) ? gold : steel);
      L(192, end, 192, end + 4, ivory, 2);
      L(192, end + 4, 196, end + 4, ivory, 2);
      if (freeLink(2) && !drag) T(181, 104 + (Math.floor(t * 9) % 6), '↓', gold);
      if (s.hook && !auto(2)) icon(172, 113, 2, '#ff8142');
    }
  }
  function icon(a, b, i, col) {
    if (!i) {
      O(a, b + 2, 4, col);
      for (let j = 0; j < 6; j++) R(a - Math.floor(j / 2), b - 6 + j, 1 + 2 * Math.floor(j / 2), 1, col);
    }
    if (i == 1) {
      for (let j = -1; j < 2; j++)
        for (let k = 0; k < 10; k++) R(a + 4 * j + Math.round(sin(k * 0.7)), b - 5 + k, 1, 2, col);
    }
    if (i == 2) {
      O(a, b + 2, 5, col);
      L(a - 4, b + 1, a - 3, b - 4, col, 2);
      L(a, b + 2, a + 2, b - 6, col, 2);
      O(a, b + 4, 2, black);
    }
  }
  function mark(a, b, col) {
    for (let j of [-1, 1])
      for (let k of [-1, 1]) {
        R(a + 9 * j - (j > 0 ? 4 : 0), b + 9 * k, 5, 1, col);
        R(a + 9 * j, b + 9 * k - (k > 0 ? 4 : 0), 1, 5, col);
      }
  }
  const spots = [
    [96, 47],
    [261, 56],
    [160, 114],
  ];
  const centers = [58, 260, 160],
    widths = [36, 35, 50];
  let drag = null;
  function soundAt(i, n, len = 0.16, vol = 0.6, type = 'sine') {
    if (!ac || !audioOn || id !== active) return;
    let o = ac.createOscillator(),
      g = ac.createGain(),
      pan = ac.createStereoPanner();
    pan.pan.value = [-0.65, 0.65, 0, 0][i] || 0;
    o.type = type;
    o.frequency.value = n;
    o.frequency.exponentialRampToValueAtTime(n * 0.84, ac.currentTime + len);
    g.gain.value = vol;
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + len);
    o.connect(g);
    g.connect(pan);
    pan.connect(master);
    o.start();
    o.stop(ac.currentTime + len);
  }
  function chime(i) {
    soundAt(i, 415, 0.5);
    soundAt(i, 622, 0.8);
    soundAt(i, 830, 0.34);
  }
  function sounds() {
    for (let i = 0; i < 3; i++) {
      let v = s.v[i];
      if (auto(i)) continue;
      if (s.fail[i] > 0 && s.time > s.ring[i]) {
        s.ring[i] = s.time + max(0.29, 1.3 - (v - 79) * 0.05);
        soundAt(i, [920, 330, 92][i], 0.26, 0.68, 'triangle');
      }
      if (part(i) && s.time > s.tock[i]) {
        let r = ratio(i);
        if (i == 1 && !s.blown && r > 0.48) {
          soundAt(1, 370 + 80 * r, 0.1, r);
          soundAt(1, 812, 0.13, 0.35);
          s.tock[i] = s.time + max(0.12, 1.3 - r * 1.22);
        }
        if (i == 0 && s.wax > 0 && r > 0.67) {
          soundAt(0, 125 + rnd(112), 0.09, 0.6);
          s.tock[i] = s.time + 0.19 + Math.random() * 0.25;
        }
        if (i == 2 && !s.hook && r >= 1) {
          soundAt(2, 1150, 0.32);
          soundAt(2, 1670, 0.25, 0.25);
          s.tock[i] = s.time + 1.6;
        }
      }
    }
  }
  function pos(i) {
    return auto(i) ? (s.pumping[i] ? 0.82 : 0) : s.open[i];
  }
  let tray = false,
    toolX = 62,
    toolY = 157,
    clickAt = -500,
    knock = -500,
    unbolt = -1,
    dropAt = -500,
    drawerAt = -500;
  const screws = [
      [29, 145],
      [87, 145],
      [29, 183],
      [87, 183],
    ],
    sprites = [];
  function junk() {
    return (s.junk ??= {
      tool: false,
      mask: 0,
      items: [
        [0, 161, 88],
        [1, 51, 48],
        [2, 104, 51],
        [3, 265, 117],
        [4, 87, 123],
        [5, 216, 54],
        [6, 169, 131],
        [7, 267, 51],
        [8, 58, 87],
        [9, 148, 45],
        [10, 230, 128],
        [11, 191, 89],
        [12, 138, 88],
        [13, 47, 130],
        [14, 96, 79],
        [1, 246, 64],
        [14, 75, 127],
        [13, 151, 115],
        [4, 209, 46],
        [9, 110, 141],
        [14, 277, 88],
      ],
    });
  }
  function sprite(i) {
    if (sprites[i]) return sprites[i];
    let canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 64;
    let ctx = canvas.getContext('2d');
    ctx.translate(48, 32);
    const r = (a, b, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(a), Math.round(b), w, h);
    };
    const o = (a, b, n, c) => {
      for (let j = -n; j <= n; j++) {
        let w = Math.floor(Math.sqrt(n * n - j * j));
        r(a - w, b + j, 1 + 2 * w, 1, c);
      }
    };
    const box = (a, b, w, h, c, l) => {
      r(a, b, w, h, black);
      r(a + 2, b + 2, w - 4, h - 4, c);
      r(a + 2, b + 2, w - 4, 2, l);
    };
    const red = '#aa4233',
      white = '#e5cfa5',
      blue = '#538589',
      dark = '#302731',
      sun = '#efb544',
      silver = '#a7aaa0';
    switch (i) {
      case 0:
        r(-41, -3, 47, 6, black);
        r(-41, -2, 47, 3, silver);
        r(-40, -2, 43, 1, white);
        r(-42, -3, 8, 6, silver);
        r(-42, -3, 7, 1, white);
        box(-1, -6, 9, 12, rim, white);
        box(5, -9, 34, 18, red, '#ffb457');
        r(9, -7, 26, 12, '#dc5928');
        for (let j = 0; j < 3; j++) r(12, -5 + j * 4, 20, 2, j ? rust : white);
        r(3, -7, 3, 14, black);
        break;
      case 1:
      case 13:
        o(0, 0, 14, black);
        o(0, 0, 12, i === 1 ? rust : rim);
        o(0, 0, 10, i === 1 ? gold : silver);
        o(0, 0, 7, i === 1 ? rust : steel);
        r(-4, -2, 9, 4, black);
        r(-2, -4, 4, 8, black);
        r(-5, -10, 8, 1, white);
        break;
      case 2:
        box(-26, -13, 52, 26, blue, silver);
        r(-19, -8, 38, 16, white);
        r(-15, -6, 30, 3, red);
        for (let j = -14; j <= 12; j += 4) r(j, 0, 2, 6, steel);
        r(18, -10, 5, 20, steel);
        break;
      case 3:
        for (let j = 0; j < 5; j++) {
          r(-15 + j * 6, -21, 6, 42, black);
          r(-14 + j * 6, -19, 4, 38, j % 2 ? rust : rim);
          r(-14 + j * 6, -18, 1, 36, white);
        }
        for (let j of [-15, 10]) box(-20, j, 40, 7, red, sun);
        break;
      case 4:
        for (let j = 0; j < 5; j++) {
          o(-16 + j * 8, 0, 9, black);
          o(-16 + j * 8, 0, 7, rust);
          o(-16 + j * 8, 0, 4, black);
        }
        r(-18, -5, 36, 2, gold);
        break;
      case 5:
        r(-22, -7, 11, 7, rust);
        o(-8, -5, 11, black);
        o(-8, -5, 9, sun);
        r(-21, -7, 9, 4, red);
        r(-13, -9, 3, 3, black);
        r(-17, 2, 35, 10, black);
        r(-14, 4, 30, 10, black);
        r(-15, 2, 30, 8, sun);
        r(-12, 10, 25, 2, gold);
        r(-2, 3, 12, 5, gold);
        r(12, -2, 6, 10, sun);
        break;
      case 6:
        r(-30, -4, 60, 8, black);
        r(-28, -2, 55, 4, silver);
        for (let j of [-1, 1]) {
          o(26 * j, 0, 10, black);
          o(26 * j, 0, 8, silver);
          ctx.clearRect(26 * j - 5, -4, 10, 8);
          ctx.clearRect(j > 0 ? 29 : -38, -4, 9, 8);
        }
        r(-16, -1, 32, 2, steel);
        break;
      case 7:
        o(0, 0, 21, black);
        o(0, 0, 19, rust);
        o(0, 0, 16, white);
        for (let j = 0; j < 12; j++) r(13 * cos((j * pi) / 6), 13 * sin((j * pi) / 6), 2, 2, black);
        r(0, -9, 2, 11, black);
        r(-8, 0, 9, 2, black);
        o(1, 1, 2, red);
        break;
      case 8:
        box(-23, -10, 44, 21, blue, lightBlue);
        box(-18, -8, 22, 17, white, white);
        r(-10, -5, 5, 11, red);
        r(-14, -2, 13, 5, red);
        box(16, -7, 12, 15, rim, silver);
        break;
      case 9:
        o(-12, 0, 11, black);
        o(-12, 0, 9, silver);
        o(-12, 0, 6, dark);
        box(-2, -4, 28, 8, rim, white);
        r(14, 2, 5, 7, silver);
        r(21, 3, 4, 4, silver);
        break;
      case 10:
        o(0, 0, 14, black);
        o(0, 0, 12, white);
        o(-3, -2, 8, blue);
        o(-3, -2, 5, black);
        r(-7, -6, 3, 3, white);
        break;
      case 11:
        box(-23, -18, 46, 36, red, gold);
        r(-18, -12, 36, 23, white);
        r(-14, -9, 28, 17, rust);
        for (let j = -6; j <= 6; j++)
          r(-Math.floor((j + 6) / 2), j, 1 + 2 * Math.floor((j + 6) / 2), 1, sun);
        r(-2, -2, 4, 5, black);
        r(-2, 4, 4, 2, black);
        break;
      case 12:
        box(-33, -21, 66, 42, steel, silver);
        r(-28, -16, 56, 26, white);
        r(-28, -15, 56, 5, red);
        r(-24, -8, 48, 3, rust);
        for (let j of [-14, 14]) {
          o(j, 3, 7, black);
          o(j, 3, 5, rim);
          o(j, 3, 3, black);
        }
        r(-6, 0, 12, 6, black);
        r(-19, 13, 38, 5, black);
        r(-10, 14, 20, 2, rim);
        break;
      case 14:
        box(-8, -12, 16, 28, steel, silver);
        r(-6, -8, 12, 9, red);
        r(-3, -15, 6, 4, silver);
        r(-3, -5, 6, 1, white);
        r(-1, -7, 1, 5, white);
    }
    return (sprites[i] = { canvas, mask: ctx.getImageData(0, 0, 96, 64).data });
  }
  function itemAt(a, b) {
    let items = junk().items;
    for (let j = items.length - 1; j >= 0; j--) {
      let [i, u, v] = items[j],
        dx = Math.floor(a) - u + 48,
        dy = Math.floor(b) - v + 32;
      if (dx >= 0 && dx < 96 && dy >= 0 && dy < 64 && sprite(i).mask[(dy * 96 + dx) * 4 + 3]) return j;
    }
    return -1;
  }
  function drawBench(t) {
    let d = junk(),
      lit = hover === 40;
    B(34, 101, 70, 31, black);
    B(36, 103, 66, 27, lit ? '#72604c' : '#493932');
    for (let j of [40, 97]) bolt(j, 109);
    R(47, 112, 44, 10, black);
    B(49, 113, 40, 6, lit ? gold : rim, ivory);
    R(52, 119, 3, 3, rim);
    R(83, 119, 3, 3, rim);
    if (!s.found[0]) {
      let off = drag?.k === 44 ? drag.off : 0;
      if (off) {
        B(21, 138, 74, 53, shadow);
        O(58, 164, 22, gold);
        O(58, 164, 18, black);
        icon(58, 164, 0, lightBlue);
      }
      x.save();
      x.translate(0, off);
      B(21, 138, 74, 53, steel);
      B(25, 142, 66, 45, shadow);
      O(58, 164, 14, black);
      O(58, 164, 11, steel);
      icon(58, 164, 0, lightBlue);
      for (let j = 0; j < 4; j++) {
        let [a, b] = screws[j],
          z = now - clickAt;
        O(a, b, 6, black);
        if (d.mask & (1 << j) && !(unbolt === j && z < 240)) {
          O(a, b, 3, rim);
          O(a, b, 2, black);
          continue;
        }
        let u = unbolt === j && z < 240 ? z * 0.028 : 0;
        O(a, b, 5, hover === 41 + j + 10 || now - knock < 370 ? gold : rim);
        O(a, b, 4, ivory);
        L(a - 4 * cos(u), b - 4 * sin(u), a + 3 * cos(u), b + 3 * sin(u), black, 2);
      }
      if (d.mask === 15) {
        R(33, 185, 50, 2, black);
        R(36, 185, 44, 1, gold);
        mark(58, 189, flashColor(t));
      }
      x.restore();
      if (d.tool && d.mask !== 15 && !tray) {
        let j = hover - 51,
          [a, b] = j >= 0 && j < 4 ? screws[j] : hover === 43 ? [toolX, toolY] : [36, 126];
        x.save();
        x.translate(a, b);
        x.rotate(-0.64 + 0.1 * sin(t * 24) * (now - clickAt < 240));
        x.drawImage(sprite(0).canvas, -6, -32);
        x.restore();
      }
    }
    if (!tray) return;
    R(0, 0, 320, 198, '#05050bc4');
    x.save();
    x.translate(0, Math.round(-180 * Math.max(0, 1 - (now - drawerAt) / 200) ** 3));
    B(14, 11, 292, 169, '#614939');
    B(19, 16, 282, 145, shadow);
    R(23, 21, 274, 135, '#211b1d');
    for (let j = 0; j < 65; j++)
      R(24 + ((j * 71) % 246), 23 + ((j * 31) % 130), 3 + (j % 19), 1, j % 2 ? '#302729' : '#171419');
    for (let i of [25, 291]) for (let j of [23, 150]) bolt(i, j);
    for (let item of d.items) {
      let [i, u, v] = item,
        lift = drag?.item === item;
      x.globalAlpha = 0.48;
      x.filter = 'brightness(0)';
      x.drawImage(sprite(i).canvas, u - 46, v - 29);
      x.filter = 'none';
      x.globalAlpha = 1;
      x.drawImage(sprite(i).canvas, u - 48, v - 32 - (lift ? 2 : 0));
    }
    B(14, 157, 292, 28, '#584235');
    B(116, 164, 88, 11, hover === 42 ? gold : rim, ivory);
    for (let i of [24, 296, 123, 196]) bolt(i, 169);
    x.restore();
  }

  function drawerHit(a, b) {
    let d = junk();
    if (tray) return b >= 157 || b < 11 || a < 14 || a > 306 ? 42 : itemAt(a, b) >= 0 ? 45 : 46;
    if (a >= 34 && a <= 104 && b >= 101 && b <= 132) return 40;
    if (s.found[0]) return -1;
    if (a >= 18 && a <= 98 && b >= 135 && b <= 194) {
      if (d.mask === 15) return 44;
      let j = screws.findIndex(([u, v], i) => !(d.mask & (1 << i)) && Math.hypot(u - a, v - b) <= 11);
      return j < 0 ? 43 : 51 + j;
    }
    return -1;
  }
  function closeTray() {
    tray = false;
    hover = -1;
    clank(96, 0.3);
    dirty = true;
  }
  function benchDown(e, k, a, b) {
    let d = junk();
    if (k === 40) {
      tray = true;
      drawerAt = now;
      clank(116, 0.35);
      return;
    }
    if (k === 42) {
      closeTray();
      return;
    }
    if (k === 46) return;
    if (k === 45) {
      let j = itemAt(a, b),
        item = d.items[j];
      if (!item[0]) {
        d.items.splice(j, 1);
        d.tool = true;
        closeTray();
        clank(650, 0.32);
        write();
        return;
      }
      d.items.push(...d.items.splice(j, 1));
      drag = { k, item, id: e.pointerId, a, b, u: item[1], v: item[2] };
      cv.setPointerCapture(e.pointerId);
      clank(128 + item[0] * 15, 0.1);
      return;
    }
    if (k === 44) {
      drag = { k, id: e.pointerId, a, b, off: 0 };
      cv.setPointerCapture(e.pointerId);
      clank(145, 0.13);
      return;
    }
    if (k >= 51 && d.tool) {
      unbolt = k - 51;
      clickAt = now;
      d.mask |= 1 << unbolt;
      clank(445, 0.24);
      if (d.mask === 15) clank(95, 0.42);
      write();
    } else {
      knock = now;
      clank(88);
    }
  }
  function benchMove(d, a, b) {
    if (d.k === 44) {
      d.off = Math.round(max(-55, min(55, b - d.b)));
      return;
    }
    let it = d.item;
    it[1] = Math.round(max(61, min(259, d.u + a - d.a)));
    it[2] = Math.round(max(43, min(132, d.v + b - d.b)));
  }
  function benchUp(e) {
    let d = drag;
    if (d.k === 44 && e.type === 'pointerup') {
      let [a, b] = point(e);
      if (Math.hypot(a - d.a, b - d.b) > 12) {
        s.found[0] = true;
        clank(97, 0.55);
        hover = -1;
      }
    }
    release();
    clank(182, 0.12);
    write();
  }

  // Mechanical covers on the steam chain and ash damper
  function liftHeight() {
    return s.blown ? 16 : Math.round(11 * min(1, ratio(1)));
  }
  function heatSeal() {
    return part(0) ? s.wax : 0;
  }
  function coverHit(a, b) {
    if (!s.found[1] && a >= 225 && a <= 306 && b >= 138 && b <= 193) return 60;
    if (!s.found[2] && Math.hypot(a - 190, b - 164) < 24) return 61;
    return -1;
  }
  function grabCover(e, k, a, b) {
    if ((k === 60 && !s.blown) || (k === 61 && heatSeal() > 0)) {
      s.jolt = now;
      s.blocked = k;
      clank(73, 0.24);
      return;
    }
    cv.setPointerCapture(e.pointerId);
    drag = { k, id: e.pointerId, a, b, f: Math.atan2(b - 164, a - 190), pin: 0 };
    clank(160, 0.11);
  }
  function moveCover(d, a, b) {
    if (d.k === 60) {
      let n = max(0, min(26, Math.round(a - d.a)));
      if (Math.floor(n / 6) !== Math.floor(d.pin / 6)) clank(274, 0.09);
      d.pin = n;
      if (n >= 24) {
        s.found[1] = true;
        s.steamAt = s.time;
        release();
        clank(315, 0.46);
        soundAt(1, 1100, 0.59, 0.63);
        write();
      }
      return;
    }
    let r = Math.hypot(a - 190, b - 164),
      angle = Math.atan2(b - 164, a - 190);
    let delta = Math.atan2(sin(angle - d.f), cos(angle - d.f));
    d.f = angle;
    if (r < 5 || delta <= 0) return;
    let old = s.wind || 0;
    s.wind = min(2 * pi, old + delta);
    if (Math.floor(old * 2) !== Math.floor(s.wind * 2)) clank(128 + s.wind * 24, 0.08);
    if (s.wind >= 2 * pi - 0.08) {
      s.found[2] = true;
      release();
      clank(95, 0.62);
      write();
    }
  }
  function cover(t, i) {
    let j = s.blocked === 59 + i && now - s.jolt < 280 ? Math.round(sin(t * 69) * 2) : 0;
    if (i === 1) {
      let lift = liftHeight(),
        pin = drag?.k === 60 ? drag.pin : 0;
      let y = 139 - lift + j;
      B(225, 137, 72, 55, shadow);
      R(232, 141, 58, 47, black);
      for (let n = 0; n < 6; n++) B(257, 143 + n * 7, 7, 9, rim);
      for (let side of [-1, 1]) {
        let a = 260 + side * 28;
        B(a - 4, 139, 9, 47);
        R(a - 1, 143, 3, 40, black);
        R(a - 1, 181 - lift, 3, lift + 2, ivory);
      }
      // Slot for the transverse retaining pin
      R(239, 174, 55, 12, '#23191a');
      B(241, 175, 9, 14, rim);
      R(241 + pin, 179, 35, 5, black);
      R(241 + pin, 179, 32, 3, ivory);
      O(269 + pin, 180, 8, black);
      O(269 + pin, 180, 6, hover === 60 ? ivory : gold);
      O(269 + pin, 180, 3, black);
      if (s.blown) {
        for (let q = 0; q < 2; q++) {
          let a = 279 + q * 7;
          L(a, 177, a + 3, 180, flashColor(t));
          L(a, 183, a + 3, 180, flashColor(t));
        }
      }
      x.save();
      x.beginPath();
      x.rect(225, 137, 72, 53);
      x.clip();
      B(228, y, 64, 50, steel);
      B(235, y + 6, 50, 37, shadow);
      for (let a of [232, 286]) for (let b of [y + 5, y + 43]) bolt(a, b);
      for (let a of [239, 244, 275, 280]) R(a, y + 12, 2, 25, black);
      O(260, y + 26, 13, black);
      O(260, y + 26, 10, steel);
      icon(260, y + 26, 1, ivory);
      R(233, y + 45, 54, 2, s.blown ? gold : rim);
      if (lift > 4)
        for (let k = 0; k < 8; k++) {
          let v = (t * 28 + k * 4) % 18;
          R(236 + k * 7 + sin(v) * 2, y + 50 - v, 1, 3, k % 2 ? rim : ivory);
        }
      x.restore();
      return;
    }
    let f = s.wind || 0,
      slide = Math.round((58 * f) / (2 * pi)),
      wax = heatSeal();
    B(110, 137, 100, 55, shadow);
    R(114, 143, 63, 43, black);
    for (let n = 0; n < 23; n++) {
      let h = Math.round(3 + (1 + sin(n + t * 6)) * min(9, s.v[0] / 8));
      R(115 + n * 2, 182 - h, 2, h, n % 2 ? rust : blood);
    }
    B(124, 147, 23, 30, rust);
    icon(136, 162, 2, gold);
    x.save();
    x.beginPath();
    x.rect(113, 139, 64, 51);
    x.clip();
    for (let n = 0; n < 8; n++) {
      let a = 114 + slide + n * 8;
      B(a, 140, 7, 47, steel);
      R(a + 2, 144, 1, 38, rim);
    }
    for (let b of [144, 176]) {
      B(113 + slide, b, 65, 8, rim);
      for (let n = 0; n < 9; n++) R(119 + n * 7 + slide, b + 2, 3, 3, black);
    }
    x.restore();
    B(170, 139, 40, 50, steel);
    let a = 190 + j,
      b = 164;
    O(a, b, 19, black);
    O(a, b, 17, rust);
    O(a, b, 14, shadow);
    for (let n = 0; n < 8; n++) {
      let u = f + (n * pi) / 4;
      L(a, b, a + 14 * cos(u), b + 14 * sin(u), rim, 2);
    }
    let u = f - pi / 2;
    L(a - 1, b - 1, a - 1 + 13 * cos(u), b - 1 + 13 * sin(u), ivory, 3);
    O(a, b, 5, black);
    bolt(a, b);
    let p = a + 13 * cos(u),
      q = b + 13 * sin(u);
    O(p, q, 5, black);
    O(p, q, 4, hover === 61 ? ivory : gold);
    O(p - 1, q - 1, 1, ivory);
    if (wax > 0) {
      for (let n = -12; n <= 12; n++) {
        let h = Math.ceil(wax * (25 + sin(n * 0.66) * 5));
        R(a + n, 151, 1, h, '#975a31');
        R(a + n, 151, 1, 2, '#e1a057');
        if (wax < 1 && n % 6 === 0) R(a + n, 151 + h + ((t * 22 + n + 24) % 13), 2, 3, gold);
      }
      icon(a, 159, 2, ivory);
    } else {
      for (let k = 0; k < 13; k++) {
        let z = -0.87 + k * 0.11;
        R(a + 16 * cos(z), b + 16 * sin(z), 2, 2, gold);
      }
      L(a + 10, b + 9, a + 16, b + 7, gold, 2);
      L(a + 10, b + 9, a + 10, b + 3, gold, 2);
    }
  }

  // Water follows the valve along the sight glass, then falls onto the flywheel.
  let waterState = null;
  function waterStep(dt) {
    if (!waterState || waterState.owner !== s)
      waterState = { owner: s, samples: new Float32Array(160), at: 0, fraction: 0, flow: 0, clock: 0 };
    const w = waterState;
    w.fraction += dt * 100;
    while (w.fraction >= 1) {
      w.fraction--;
      w.clock++;
      w.flow += (pos(0) - w.flow) * 0.18;
      w.at = (w.at + 1) % 160;
      w.samples[w.at] = w.flow;
    }
  }
  function coolant() {
    if (!s.found[0]) return;
    const w = waterState,
      live = w?.owner === s && mode === 'run';
    const flow = (n) => (live ? w.samples[(w.at + 160 - Math.floor(n)) % 160] : 0);
    const t = live ? w.clock : 0,
      deep = '#144169',
      sea = '#197fa8',
      sky = '#57cbe9',
      foam = '#ceffff';
    const pipe = [
      [80, 164],
      [105, 164],
      [105, 92],
      [96, 92],
      [96, 15],
      [81, 15],
    ];
    for (let [r, c] of [
      [5, black],
      [4, rim],
      [3, '#182431'],
    ]) {
      for (let j = 1; j < pipe.length; j++) {
        let [a, b] = pipe[j - 1],
          [u, v] = pipe[j];
        R(min(a, u) - r, min(b, v) - r, Math.abs(a - u) + 2 * r + 1, Math.abs(b - v) + 2 * r + 1, c);
      }
    }
    let n = 0;
    for (let j = 1; j < pipe.length; j++) {
      let [a, b] = pipe[j - 1],
        [u, v] = pipe[j],
        dx = Math.sign(u - a),
        dy = Math.sign(v - b);
      while (a !== u || b !== v) {
        let f = flow(n * 0.21),
          width = Math.round(5 * Math.sqrt(f)),
          k = (n - t * 4.76 + 1e6) % 27;
        if (width) {
          let X = a + (dy ? 2 - width : 0),
            Y = b + (dx ? 2 - width : 0);
          R(X, Y, dy ? width : 1, dx ? width : 1, k < 4 ? sky : k < 18 ? sea : deep);
          R(X, Y, 1, 1, k < 3 ? foam : sky);
          if (k > 9 && k < 11 && width >= 3) R(X + 2 * Math.abs(dy), Y + 2 * Math.abs(dx), 1, 1, foam);
        }
        n++;
        a += dx;
        b += dy;
      }
    }
    for (let y of [26, 67, 113, 145]) B(y < 90 ? 89 : 98, y, 15, 5, steel);
    for (let [a, b] of pipe.slice(1, -1)) {
      O(a, b, 6, black);
      O(a, b, 5, rim);
      O(a, b, 4, steel);
      bolt(a, b);
    }
    B(77, 8, 11, 15, steel);
    B(74, 9, 6, 14, rim, ivory);
    R(74, 13, 3, 7, black);
    // Successive parcels retain their launch velocity as the valve closes.
    for (let i = 0; i < 18; i++) {
      let f = flow(42 + i);
      if (f < 0.025) continue;
      let a = 75 - i * (0.69 + f * 0.54),
        b = 16 + i * 0.18 + 0.053 * i * i;
      let h = Math.round(1 + f * 3 + 0.6 * sin((t - i) * 0.45));
      R(a - 1, b - h, 3, 2 * h + 1, deep);
      R(a - 1, b - h, 2, h + 2, sky);
      R(a - 1, b - h, 2, 1, (t - i) % 8 < 4 ? foam : sky);
    }
    let q = flow(59),
      wet = max(q, flow(72) * 0.85, flow(88) * 0.62, flow(101) * 0.34);
    // Films split along the rim, leaving the central clutch visible.
    for (let side of [-1, 1])
      for (let i = 0; i < 82; i++) {
        let f = flow(59 + i * 0.63);
        if (f < 0.04) continue;
        let angle = -pi / 2 + (side * i) / 27,
          k = (i - t * 1.58 + 1e6) % 21;
        let a = 57 + 27 * cos(angle),
          b = 58 + 27 * sin(angle);
        let r =
          1 +
          Math.round(
            f * (0.65 + 0.54 * sin(i * 0.38 - t * 0.37 + side) + 0.3 * cos(i * 0.7 - t * 0.63)),
          );
        R(a - r, b - r, 2 * r, 2 * r, k < 4 ? sky : sea);
        R(a, b, 1, 2, k < 5 ? foam : sky);
        if (k < 3) R(a + 2 * cos(angle), b + 2 * sin(angle), 2, 1, foam);
      }
    for (let i = 0; i < 14; i++) {
      let age = (t + i * 11) % 34,
        side = i % 2 ? 1 : -1,
        f = flow(85 + age);
      if (f < 0.08 || i > 4 + 10 * f) continue;
      let a = 57 + side * (26 + age * (0.07 + 0.13 * cos(i))),
        b = 55 + age * 0.42 + 0.058 * age * age;
      if (b < 93 && a > 31) {
        R(a, b, 1, 2 + Math.floor(age * 0.17), sea);
        R(a, b + 1, 1, 2, foam);
      }
    }
    for (let i = 0; i < 26; i++) {
      let age = (t + i * 17) % 36,
        f = flow(59 + age);
      if (f < 0.06 || i > 6 + f * 20) continue;
      let a = 63 - 9 * f + age * (sin(i * 13.4) * 0.79 - 0.19) * (0.38 + f);
      let b = 29 - age * (0.4 + f * (0.65 + 0.65 * cos(i * 7))) + 0.062 * age * age;
      if (b < 35) R(a, b, 1 + (i % 2), 2, i % 3 ? sky : foam);
    }
    // Steam puffs disperse as the block cools.
    for (let i = 0; i < 9; i++) {
      let age = (t + i * 13) % 49,
        f = flow(59 + age) * min(1, s.v[0] / 48);
      if (f < 0.09) continue;
      let a = 54 + sin(i * 37) * 11 + sin(age * 0.13 + i) * 4 - age * 0.22,
        b = 28 - age * 0.62;
      x.globalAlpha = f * (1 - age / 49) * 0.63;
      O(a, b, 2 + Math.floor(age * 0.12), i % 2 ? '#b5cad4' : '#e5e9d8');
      x.globalAlpha = 1;
    }
    B(32, 88, 58, 10, steel);
    R(35, 90, 52, 5, black);
    if (wet > 0.03 || flow(119) > 0.03) {
      for (let j = 0; j < 52; j++) {
        let h = Math.round(flow(110) * 3 + sin(t * 0.25 + j * 0.52) * wet);
        if (h > 0) {
          R(35 + j, 95 - h, 1, h, sea);
          R(35 + j, 95 - h, 1, 1, sky);
        }
      }
      for (let j = 0; j < 10; j++) {
        let age = (t + j * 9) % 21;
        if (flow(106 + age) < 0.1) continue;
        let y = 89 - age * 0.86 + age * age * 0.049;
        if (y < 91) R(57 + sin(j * 3.9) * age, y, 1, 2, foam);
      }
    }
  }

  function controls(t) {
    B(0, 134, 320, 63, shadow);
    R(3, 137, 313, 55, '#151417');
    for (let a of [7, 98, 216, 311]) {
      B(a, 136, 6, 56);
      bolt(a + 3, 141);
      bolt(a + 3, 186);
    }
    for (let i = 0; i < 3; i++) {
      let a = centers[i],
        w = widths[i],
        v = pos(i),
        [u, y] = spots[i],
        col = [lightBlue, ivory, '#ff8150'][i],
        bright = sin(7 * t) > 0,
        link = hover === i || hover === i + 4 || s.ping[i] > s.time,
        active = held === i || link;
      if (!s.found[i]) {
        if (i) cover(t, i);
        continue;
      }
      let k = auto(i) ? mint : active ? ivory : gold;
      if (i == 0) {
        B(16, 158, 81, 12);
        coolant();
        O(a, 164, 23, black);
        O(a, 164, 21, k);
        O(a, 164, 18, rust);
        O(a, 164, 16, black);
        for (let j = 0; j < 4; j++) {
          let f = (j * pi) / 2 + v * 2.7;
          L(a - 1, 163, a - 1 + 17 * cos(f), 163 + 17 * sin(f), rust, 3);
        }
        O(a, 164, 8, steel);
        icon(a, 164, 0, lightBlue);
        O(a + 19 * cos(v * 2.7 - pi / 2), 164 + 19 * sin(v * 2.7 - pi / 2), 4, black);
        O(a + 19 * cos(v * 2.7 - pi / 2), 164 + 19 * sin(v * 2.7 - pi / 2), 3, ivory);
        if (!auto(i) && !v) {
          for (let j = 0; j < 15; j++)
            R(a + 26 * cos(j / 14 - 1.2), 164 + 26 * sin(j / 14 - 1.2), 2, 2, k);
          L(83, 159, 78, 156, k);
          L(83, 159, 85, 153, k);
        }
      }
      if (i == 1) {
        B(a - 23, 136, 46, 54, shadow);
        let b = 159 + 21 * v;
        for (let j = 0; j < 9; j++) {
          let yy = b - 13 - j * 5;
          if (yy < 131) continue;
          R(a - 2, yy, 5, 7, rim);
          R(a - 1, yy + 1, 3, 5, black);
          R(a, yy - 2, 1, 5, ivory);
        }
        O(a, b, 11, black);
        O(a, b, 10, k);
        O(a, b, 7, black);
        icon(a, b, 1, ivory);
        for (let side of [-1, 1]) {
          let xx = a + side * 16;
          R(xx, 148, 1, 30, rim);
          L(xx - 3, 174, xx, 178, k);
          L(xx + 3, 174, xx, 178, k);
        }
      }
      if (i === 1 && s.time - s.steamAt < 0.6) {
        let age = s.time - s.steamAt;
        for (let n = 0; n < 30; n++) {
          let u = n * 7 + age * 55;
          R(
            237 + ((n * 13) % 51) + sin(u) * 3,
            181 - (n % 14) - age * 59,
            2,
            4,
            age < 0.28 ? ivory : rim,
          );
        }
      }
      if (i == 2) {
        B(a - 48, 142, 96, 44, steel);
        R(a - 44, 147, 87, 32, black);
        for (let j = 0; j < 45; j++) {
          let h =
            2 +
            Math.floor((4 + v * 22) * (0.5 + 0.43 * sin(j * 6 + t * 12) + 0.12 * sin(j * 4 + t * 19)));
          R(117 + j, 177 - h, 1, h, j % 3 ? blood : rust);
          if (h > 4) R(117 + j, 179 - h / 2, 1, Math.floor(h / 2), pickColor());
        }
        let xx = a - 44 + 40 * v;
        B(xx, 146, 47, 35, steel);
        for (let j = 0; j < 5; j++) R(xx + 6 + j * 7, 152, 3, 21, shadow);
        B(xx + 13, 148, 20, 30, k);
        B(xx + 16, 151, 14, 24, shadow);
        icon(xx + 23, 163, 2, '#ff8b4e');
        if (v < 0.5 && !auto(i)) {
          L(171, 162, 193, 162, k, 2);
          L(187, 157, 193, 163, k, 2);
          L(187, 169, 193, 163, k, 2);
        }
      }
      if (auto(i)) {
        let u = a - w + 6;
        B(u - 5, 138, 26, 11, shadow);
        T(u + 8, 147, 'AUTO', mint);
        let f = s.phase * pi;
        O(u, 155, 6, black);
        for (let n = 0; n < 6; n++)
          R(u + 4 * cos(f + (n * pi) / 3) - 1, 154 + 4 * sin(f + (n * pi) / 3), 2, 2, mint);
        O(u, 155, 2, v ? ivory : mint);
      } else if ((s.ping[i] > s.time && bright) || (i === 2 && s.hook && bright)) {
        R(a - w, 136, 2 * w, 2, col);
        R(a - w, 190, 2 * w, 2, col);
      }
      if ((s.fail[i] > 0 || s.trip === i + 1) && bright && !auto(i)) {
        R(a - w, 136, 2 * w, 2, '#ff5631');
        R(a - w, 190, 2 * w, 2, '#ff5631');
      }
    }
  }
  function parts(t) {
    controls(t);
    machine(t);
  }
  function point(e) {
    let r = cv.getBoundingClientRect();
    return [((e.clientX - r.left) * cv.width) / r.width, ((e.clientY - r.top) * 198) / r.height];
  }
  function release() {
    drag = null;
    held = -1;
  }
  function move(e) {
    let [a, b] = point(e);
    toolX = a;
    toolY = b;
    hover = hit(e);
    cv.style.cursor =
      (hover >= 10 && hover <= 12) || hover >= 60 || hover === 45 || hover === 44
        ? drag
          ? 'grabbing'
          : 'grab'
        : drag
          ? 'grabbing'
          : hover < 0
            ? 'default'
            : hover < 4
              ? 'grab'
              : 'pointer';
    if (!drag || drag.id != e.pointerId) return;
    let d = drag,
      i = d.k;
    if (i >= 10 && i <= 12) return linkMove(d, a, b);
    if (i >= 60) return moveCover(d, a, b);
    if (i >= 40) return benchMove(d, a, b);
    if (i == 3) {
      d.y = min(109, max(39, d.start + b - d.b));
      if (mode == 'ready' && d.y >= 65) lever();
      if (mode == 'run' && (s.fast ? d.y < 87 : d.y > 99)) lever();
      return;
    }
    let n;
    if (i == 0) {
      let f = Math.atan2(b - 164, a - 58);
      if (d.center) n = d.start + (a - d.a + b - d.b) / 38;
      else {
        let diff = f - d.f;
        d.f = f;
        d.spin += Math.atan2(sin(diff), cos(diff));
        n = d.start + d.spin / 2.7;
      }
    } else n = d.start + (i == 1 ? (b - d.b) / 21 : (a - d.a) / 40);
    n = max(0, min(1, n));
    if (Math.floor(n * 6) != Math.floor(s.open[i] * 6))
      soundAt(i, [260, 790, 114][i], 0.105, 0.62, 'triangle');
    s.open[i] = n;
  }
  cv.onpointermove = move;
  cv.onpointerleave = () => (hover = -1);
  cv.onpointerdown = (e) => {
    if (e.button || drag || !['ready', 'run'].includes(mode)) return;
    let k = hit(e),
      [a, b] = point(e);
    audio();
    if (k >= 60) return grabCover(e, k, a, b);
    if (k >= 40) return benchDown(e, k, a, b);
    if (k < 0) return;
    if (k == 3 || (k <= 2 && s.found[k] && !auto(k))) {
      cv.setPointerCapture(e.pointerId);
      let start = k == 3 ? (mode == 'ready' ? 39 : s.fast ? 109 : 75) : s.open[k];
      drag = {
        k,
        a,
        b,
        start,
        y: start,
        id: e.pointerId,
        center: Math.hypot(a - 58, b - 164) < 9,
        f: Math.atan2(b - 164, a - 58),
        spin: 0,
      };
      if (k < 3) held = k;
      soundAt(k, 160, 0.12);
      return;
    }
    if (mode != 'run') return;
    if (k >= 10) linkStart(e, k - 10, a, b);
    else if (k < 3) {
      s.ping[k] = s.time + 2;
      soundAt(k, 104, 0.23);
    }
    ui();
  };
  cv.onpointerup =
    cv.onpointercancel =
    cv.onlostpointercapture =
      (e) => {
        if (drag?.id == e.pointerId) {
          if (
            drag.k === 3 &&
            mode === 'run' &&
            drag.y <= 51 &&
            drag.start >= 75 &&
            Math.abs(drag.b - drag.start) < 19 &&
            e.type === 'pointerup'
          ) {
            release();
            s.off = true;
            s.fast = false;
            s.pumping = [];
            s.open = [0, 0, 0];
            s.pulse = 0;
            mode = 'ready';
            if (net.mine?.reached) net.mine.finished = true;
            net.input = 0;
            net.serum = 0;
            clank(68, 1.8);
            dirty = true;
            write();
            return;
          }
          if (drag.k >= 40) return benchUp(e);
          if (drag.k >= 10) {
            release();
            clank(98);
            return;
          }
          soundAt(drag.k, 138, 0.12);
          release();
        }
      };
  function flashColor(t) {
    return sin(t * 5) > 0 ? gold : ivory;
  }
  const lightBlue = '#99daff';
  function ui() {}

  const black = '#09090b',
    shadow = '#201e21',
    steel = '#454143',
    rim = '#817663',
    ivory = '#e2d4ab',
    rust = '#76402a',
    gold = '#e5a450',
    blood = '#882f26';
  function R(a, b, w, h, k) {
    x.fillStyle = k;
    x.fillRect(Math.round(a), Math.round(b), w, h);
  }
  function L(a, b, u, v, k, w = 1) {
    let n = max(1, Math.ceil(Math.hypot(u - a, v - b)));
    for (let i = 0; i <= n; i++) R(a + ((u - a) * i) / n, b + ((v - b) * i) / n, w, w, k);
  }
  function O(a, b, r, k, h = r) {
    for (let j = -h; j <= h; j++) {
      let w = Math.floor(r * Math.sqrt(1 - (j * j) / (h * h)));
      R(a - w, b + j, 2 * w + 1, 1, k);
    }
  }
  function B(a, b, w, h, k = steel, hi = rim) {
    R(a, b, w, h, black);
    R(a + 1, b + 1, w - 2, h - 2, shadow);
    R(a + 1, b + 1, w - 3, h - 4, k);
    R(a + 2, b + 1, w - 5, 1, hi);
    R(a + 1, b + 2, 1, h - 5, hi);
  }
  const glyph = {
    '.': '00002',
    '/': '11244',
    '+': '02720',
    0: '75557',
    4: '55711',
    5: '74717',
    6: '34757',
    7: '71122',
    8: '75757',
    9: '75716',
    A: '25755',
    B: '65656',
    C: '34443',
    D: '65556',
    E: '74647',
    F: '74644',
    G: '34553',
    H: '55755',
    I: '72227',
    J: '11152',
    K: '55655',
    L: '44447',
    M: '57755',
    N: '57775',
    O: '25552',
    P: '65644',
    Q: '25573',
    R: '65655',
    S: '34216',
    T: '72222',
    U: '55557',
    V: '55552',
    X: '55255',
    Y: '55222',
    1: '26227',
    2: '61247',
    3: '61216',
    '↓': '22252',
  };
  function T(a, b, t, k = ivory) {
    [...t].forEach((ch, i) => {
      let g = glyph[ch];
      if (g)
        for (let y = 0; y < 5; y++)
          for (let j = 0; j < 3; j++)
            if (g[y] & (4 >> j)) R(a - t.length * 2 + 4 * i + j, b - 6 + y, 1, 1, k);
    });
  }
  function bolt(a, b) {
    O(a, b, 2, black);
    R(a - 1, b - 1, 3, 2, rim);
    R(a, b, 2, 1, steel);
  }
  function draw() {
    let t = now / 1000,
      p = s.v[1] / 100,
      h = s.v[0] / 100,
      m = s.v[2] / 100,
      q = s.phase * 2 * pi,
      shake = () => (s.off ? 0 : Math.round((Math.random() - 0.5) * max(0, p - 0.34) * 10)),
      hot = h > 0.83 ? '#fe5925' : h > 0.6 ? '#bb3620' : h > 0.38 ? '#7d3425' : '#453534',
      light = h > 0.8 ? '#ffd478' : h > 0.52 ? '#ef7134' : '#95644a',
      flash = sin(t * 12) > 0;
    R(0, 0, 320, 162, '#100f11');
    for (let a = 0; a < 320; a += 32) {
      B(a, 0, 32, 142, '#181719', '#302a29');
      for (let j = 0; j < 4; j++) R(a + 4 + j * 7, 4, 2, 95, shadow);
    }
    for (let i = 0; i < 24; i++) {
      let a = i * 13 + 3;
      L(a, 0, a + 8, 12 + ((i * 7) % 25), black, 2);
      L(a + 8, 12 + ((i * 7) % 25), a + 19, 0, black);
    }
    for (let side of [0, 1]) {
      x.save();
      if (side) {
        x.translate(320, 0);
        x.scale(-1, 1);
      }
      for (let j = 0; j < 3; j++) {
        let a = 74 + j * 12,
          b = 18 - j * 5 + shake(),
          k = side ? steel : hot;
        B(a, b, 12, 105, k, side ? rim : light);
        B(a, b, 48, 11, k, side ? rim : light);
        B(a - 2, b + 13, 16, 6);
        B(a - 2, 93, 16, 6);
        R(a + 3, b + 20, 2, 53, side ? '#625d57' : light);
      }
      B(0, 86, 127, 13, side ? steel : hot, side ? rim : light);
      for (let i = 0; i < 5; i++) {
        let a = 38 + i * 14,
          b = 108 + (i < 1 + Math.ceil((s.installed - side) / 2) ? Math.round(sin(q + i) * 6) : 5);
        B(a, 99, 10, 31);
        if (i < 1 + Math.ceil((s.installed - side) / 2)) {
          R(a + 3, 99, 3, 25, rim);
          B(a - 1, b, 12, 12, rust, gold);
        }
      }
      if (!side && h > 0.48 && pos(0) < 0.1)
        for (let i = 0; i < (h - 0.48) * 65; i++) R(71 + rnd(41), rnd(90), 1, 2, pickColor());
      if ((side && p > 0.42) || (side && pos(1) > 0.05))
        for (let i = 0; i < 30; i++) {
          let u = (t * 28 + i * 7) % 29;
          R(85 + sin(i * 4 + u * 0.2) * u * 0.6, 29 - u, 2, 2, u < 13 ? '#aba696' : '#555459');
        }
      x.restore();
    }
    let a = 57,
      b = 58;
    for (let [r, k] of [
      [30, black],
      [28, rim],
      [27, steel],
      [23, black],
    ])
      O(a, b, r, k);
    for (let i = 0; i < 8; i++) {
      let u = q / 2 + (i * pi) / 4;
      L(a - 1, b - 1, a - 1 + 24 * cos(u), b - 1 + 24 * sin(u), steel, 3);
      bolt(a + 26 * cos(u), b + 26 * sin(u));
    }
    O(a, b, 9, rust);
    O(a, b, 5, black);
    L(a + cos(q / 2) * 15, b + sin(q / 2) * 15, 103, 63 + 9 * sin(q / 2), black, 6);
    L(a + cos(q / 2) * 15, b + sin(q / 2) * 15, 103, 63 + 9 * sin(q / 2), rim, 3);
    B(6, 29, 25, 97);
    R(15, 35, 6, 78, black);
    let y = drag?.k == 3 ? drag.y : mode == 'ready' ? 39 : s.fast ? 109 : 75;
    L(17, 77, 13, y, rim, 4);
    B(2, y - 5, 30, 13, hover == 3 || (mode == 'ready' && flash) ? gold : rust, ivory);
    T(18, 23, mode == 'ready' ? '↓' : s.fast ? 'III' : 'I', gold);
    if (mode === 'ready') {
      T(17, 43, 'OFF', ivory);
    } else {
      B(4, 33, 25, 13, shadow);
      T(17, 43, 'OFF', gold);
    }
    if (mode === 'ready') {
      let b = 54 + (Math.floor(net.age * 13) % 14);
      L(13, b, 18, b + 5, gold, 2);
      L(23, b, 18, b + 5, gold, 2);
    }
    let u = 261 + shake(),
      v = 56 + shake();
    for (let [r, k] of [
      [34, black],
      [32, rim],
      [31, steel],
      [28, black],
      [26, '#c4b38d'],
    ])
      O(u, v, r, k);
    for (let i = 0; i <= 24; i++) {
      let f = pi * (0.82 + (1.36 * i) / 24);
      L(
        u + 23 * cos(f),
        v + 23 * sin(f),
        u + (i % 3 ? 20 : 17) * cos(f),
        v + (i % 3 ? 20 : 17) * sin(f),
        i > 17 ? blood : black,
        i > 17 ? 2 : 1,
      );
    }
    let f = pi * (0.82 + 1.36 * p) + shake() * 0.05;
    L(u, v, u + 22 * cos(f), v + 22 * sin(f), blood, 2);
    O(u, v, 3, black);
    T(u, v + 14, 'VAPEUR', black);
    for (let i = 0; i < 3; i++) {
      let a = 300 + i * 6,
        b = 23 + shake() * 2;
      B(a, b, 6, 101);
      R(a + 1, 114 - Math.floor(76 * p), 3, Math.floor(76 * p), p > 0.75 ? '#f35731' : ivory);
    }
    B(109, 7, 102, 125);
    B(114, 12, 92, 116, shadow);
    R(119, 17, 82, 89, '#180f14');
    for (let i = 0; i < 17; i++) {
      let l = (i * 17) % 77;
      R(121 + l, 20, 1, 83, '#25151a');
    }
    let size = min(30, 7 + s.stage * 3 + s.installed),
      cy = 57 + Math.round(2 * sin(q / 3)),
      beat = Math.round(sin(q) * 2 + s.pulse * 3);
    for (let i = 0; i < 18; i++) {
      let sign = i % 2 ? 1 : -1,
        j = 20 + ((i * 23) % 81),
        py = cy;
      for (let k = 0; k < 39; k++) {
        let yy = cy + ((j - cy) * k) / 39 + sin(k * 0.27 + t + i) * 3;
        L(160 + sign * k, py, 160 + sign * (k + 1), yy, i % 3 ? '#5e2824' : '#9d4c37', i % 3 ? 2 : 1);
        py = yy;
      }
    }
    O(160, cy, size + 3, black, size + 5);
    O(160, cy, size, blood, size + beat);
    for (let i = -size + 2; i < size; i += 4) {
      let w = Math.floor(Math.sqrt(size * size - i * i));
      R(160 - w, cy + i, w * 2, 2, '#542122');
      R(161 - w, cy + i, w, 1, '#c8674d');
    }
    let open = 0;
    O(160, cy, size - 1, black, open + 2);
    if (open > 1) {
      O(160, cy, size - 3, ivory, open);
      let xx = 160 + (s.stage ? (hover == 0 ? -3 : hover == 1 ? 3 : 0) : 0);
      O(xx, cy, Math.ceil(open * 0.64), rust, open);
      O(xx, cy, 2, black, open);
      R(xx - 2, cy - 2, 2, 2, '#fff');
    }
    for (let a of [109, 202]) {
      B(a, 13, 10, 100);
      for (let j = 0; j < 5; j++) bolt(a + 5, 19 + 19 * j);
    }
    B(105, 5, 110, 11);
    B(104, 100, 112, 35, shadow);
    R(109, 104, 102, 25, black);
    for (let i = 0; i < 100; i++) {
      let n = Math.round(m * (21 + 3 * sin(i * 0.14) + sin(i * 23)));
      R(110 + i, 129 - n, 1, n, '#684638');
      R(110 + i, 128 - n, 1, 1, '#c18a56');
      if (n > 3) R(110 + i, 130 - n + ((i * 13) % (n - 2)), 1, 1, '#342426');
    }
    if (pos(1) > 0.05) for (let i = 0; i < 19; i++) R(175 + rnd(33), 103 + rnd(22), 3, 3, '#9b6946');
    if (pos(2) > 0.05) for (let i = 0; i < 98; i++) R(111 + rnd(97), 126 - rnd(13), 2, 3, pickColor());
    T(160, 120, 'FOSSE', m > 0.75 && flash ? '#ff5926' : ivory);

    // The same exposed feed and gate are visible here and behind the mine glass.
    B(320, 0, 72, 198, '#211d26');
    for (let a = 324; a < 390; a += 17) {
      B(a, 2, 12, 193, '#37292b');
      for (let j = 0; j < 5; j++) B(a - 1, 8 + j * 41, 14, 4);
    }
    for (let j = 0; j < 7; j++) B(330, 10 + j * 6, 52, 5, shadow);
    x.save();
    x.scale(320 / 420, 198 / 260);
    drawGate(x, s, 94, 564, t);
    x.restore();
    parts(t);
    drawBench(t);
    if (s.trip && !tray) {
      B(138, 45, 44, 21, shadow);
      T(160, 59, 'H.S.', flash ? gold : ivory);
      R(12, 117, 11, 4, blood);
    }
    if (s.fail[0] > 0 && flash) {
      R(0, 0, 320, 2, '#aa311a');
      R(0, 160, 320, 2, '#aa311a');
    }
  }
  function pickColor() {
    return ['#ffda88', '#dd4723', '#9e3122'][rnd(3)];
  }
  function hit(e) {
    let r = cv.getBoundingClientRect(),
      a = ((e.clientX - r.left) * cv.width) / r.width,
      b = ((e.clientY - r.top) * 198) / r.height;
    if (a >= 320) return -1;
    let extra = drawerHit(a, b);
    if (extra >= 0) return extra;
    let lid = coverHit(a, b);
    if (lid >= 0) return lid;
    if (mode == 'run') {
      if (part(1) && !auto(1) && a >= 221 && a <= 296 && b >= 99 && b <= 133) return 11;
      if (part(0) && !auto(0) && Math.abs(a - 57) < 25 && Math.abs(b - 58) < 16) return 10;
      if (part(2) && !auto(2) && a >= 181 && a <= 205 && b >= 90 && b <= 134) return 12;
    }
    if (a < 34 && b < 134) return 3;
    if (mode == 'run' && b >= 134)
      for (let i = 0; i < 3; i++) if (Math.abs(a - centers[i]) < widths[i] + 3 && !auto(i)) return i;
    return -1;
  }
  keyDown = (e) => {
    if (drag || e.repeat || e.ctrlKey || e.altKey) return;
    if ($('dev').style.display == 'block') {
      if (e.key == 'Escape') closeDev();
      return;
    }
    if (tray) return;
    if (e.code == 'Space') {
      e.preventDefault();
      lever();
    }
    if (e.key == 'p' || e.key == 'Escape') pause();
    if (e.key == 'd') edit();
    if (mode == 'run' && /^(Digit|Numpad)[123]$/.test(e.code)) {
      let j = +e.code.slice(-1) - 1;
      if (s.found[j] && !auto(j)) held = j;
    }
  };
  keyUp = (e) => {
    if (/^(Digit|Numpad)[123]$/.test(e.code) && held == +e.code.slice(-1) - 1) held = -1;
  };

  function edit() {
    openDev();
  }
  function startDev() {
    draft = copy(c);
    $('dev').style.display = 'block';
    $('note').textContent = '';
    $('dev').querySelector('p').textContent = help;
    list();
    renderEditor();
  }
  function closeDev() {
    hideDev();
  }
  function apply(fresh) {
    if (!valid(draft)) return;
    if (lung) {
      c = copy(draft);
      closeDev();
      if (fresh) reset();
      else lungUI();
      return;
    }
    if (mixing) {
      let diff = c.g[0] != draft.g[0];
      c = copy(draft);
      closeDev();
      if (diff || fresh || s.flush) reset();
      else mixUI();
      return;
    }
    c = copy(draft);
    closeDev();
    if (fresh || JSON.stringify(s.parts) != JSON.stringify(c.m)) reset();
    else {
      s.event = null;
      s.next = s.time + c.g[13];
      ui();
    }
  }
  function addPart() {
    draft.m.push(copy(base.m.find((m) => !draft.m.some((r) => r[3] == m[3]))));
    renderEditor();
  }
  function renderEditor() {
    let html = '';
    for (let k in labels) {
      html += '<h3>' + titles[k] + '</h3>';
      let rows = k == 'g' ? [draft.g] : draft[k];
      rows.forEach((row, i) => {
        html +=
          '<details ' +
          (k == 'g' ? 'open' : '') +
          '><summary>' +
          (k == 'g' ? 'Paramètres' : esc(row[0])) +
          '</summary>' +
          row
            .map(
              (v, j) =>
                '<label>' +
                labels[k][j] +
                '<input ' +
                (typeof v == 'number' ? 'type=number step=any' : '') +
                ' value="' +
                esc(v) +
                '" oninput="draft.' +
                k +
                (k == 'g' ? '' : '[' + i + ']') +
                '[' +
                j +
                "]=this.type==='number'?this.valueAsNumber:this.value\"></label>",
            )
            .join('') +
          (k == 'g'
            ? ''
            : '<button onclick="draft.' +
              k +
              '.splice(' +
              i +
              ',1);renderEditor()">Supprimer</button>') +
          '</details>';
      });
      if (k == 'm') {
        if (draft.m.length < 3) html += '<button onclick="addPart()">+ Ajouter</button>';
      } else if (k != 'g')
        html +=
          '<button onclick="draft.' +
          k +
          ".push(['Nouveau',...Array(" +
          (labels[k].length - 1) +
          ').fill(' +
          (k == 'm' ? 1 : 0) +
          ')]);renderEditor()">+ Ajouter</button>';
    }
    $('form').innerHTML = html;
  }
  function valid(d) {
    if (lung) return lungValid(d);
    if (mixing) {
      let a = d?.g;
      if (
        !Array.isArray(a) ||
        a.length !== 12 ||
        !a.every((v) => Number.isFinite(v) && v > 0) ||
        !a.slice(0, 8).every(Number.isInteger) ||
        a[0] > 36 ||
        a[1] > 8 ||
        a[1] <= a[2] ||
        a[6] > 8 ||
        a[6] <= 3 * a[7] ||
        a[3] + a[4] + a[5] > 8 ||
        a[8] < 0.1 ||
        a[9] > 4 ||
        a[10] > 18 ||
        a[11] > 10 ||
        ![0, 1, 2, 3, 4].some((j) => {
          let v = a[1] - (j * (a[1] - a[2])) / 4;
          return (
            [0, 1, 2, 3].some((k) => a[6] - k * a[7] == v) &&
            [1, 2, 3, 4, 5, 6, 7].some(
              (k) => a.slice(3, 6).reduce((n, x, i) => n + ((k >> i) & 1) * x, 0) == v,
            )
          );
        })
      ) {
        $('note').textContent =
          'Vérifie les débits entiers de 1 à 8, leur valeur commune et la capacité (36 par tiers maximum).';
        return false;
      }
      return true;
    }
    try {
      for (let k in labels) {
        if (!Array.isArray(d[k])) throw 0;
        for (let row of k == 'g' ? [d.g] : d[k])
          if (
            row.length !== labels[k].length ||
            !row.every((v, i) =>
              !i && k != 'g' ? typeof v == 'string' && v.trim() : Number.isFinite(v),
            )
          )
            throw 0;
      }
      if (
        d.m.length > 3 ||
        new Set(d.m.map((m) => m[3])).size != d.m.length ||
        d.m.some((m) => m[1] > 100 || m[4] >= m[1]) ||
        !d.g[11] ||
        !d.g[0] ||
        d.m.some((m) => ![1, 2, 3].includes(m[3]) || !m[2]) ||
        d.g.some((v) => v < 0) ||
        [5, 7, 9, 12, 14].some((i) => !d.g[i]) ||
        d.g[12] > 20 ||
        d.m.some((m) => m.slice(1).some((v) => v < 0))
      )
        throw 0;
      return true;
    } catch {
      $('note').textContent =
        'Profil invalide. Vérifie les champs (un mécanisme par type, seuil bas inférieur au haut, maximum 100).';
      return false;
    }
  }
  function list() {
    try {
      $('profiles').innerHTML = Object.keys(localStorage)
        .filter((k) => k.startsWith(lung ? 'air003:' : mixing ? 'mix005:' : 'mue005:'))
        .map((k) => '<option value="' + esc(k.slice(7)) + '">' + esc(k.slice(7)) + '</option>')
        .join('');
    } catch {}
  }
  function save() {
    if (!valid(draft)) return;
    $('nameP').value = $('nameP').value.trim() || 'Essai 1';
    try {
      localStorage.setItem(
        (lung ? 'air003:' : mixing ? 'mix005:' : 'mue005:') + $('nameP').value,
        JSON.stringify(draft),
      );
      list();
      $('profiles').value = $('nameP').value;
      $('note').textContent = 'Profil enregistré localement.';
    } catch {
      $('note').textContent = 'Stockage bloqué. Exporte en JSON.';
    }
  }
  function load(raw) {
    try {
      let d = JSON.parse(raw);
      if (valid(d)) {
        draft = d;
        renderEditor();
        $('note').textContent = 'Profil chargé dans le brouillon.';
      }
    } catch {
      $('note').textContent = 'JSON illisible';
    }
  }
  function restore() {
    $('nameP').value = $('profiles').value;
    load(
      localStorage.getItem((lung ? 'air003:' : mixing ? 'mix005:' : 'mue005:') + $('profiles').value),
    );
  }
  let importFile = async (e) => {
    if (e.target.files.length) load(await e.target.files[0].text());
    e.target.value = '';
  };
  function download() {
    if (!valid(draft)) return;
    let a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)]));
    a.download = lung ? 'souffle.json' : mixing ? 'goupille.json' : 'pression.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  const palette = ['#ed644f', '#64ccc2', '#edb955'],
    glints = ['#ffaf8a', '#c2fff0', '#fff3b1'],
    depth = ['#8c3333', '#266968', '#956133'];
  const rows = [36, 89, 142],
    sx = 82;
  function volume() {
    return s.q.reduce((a, b) => a + b, 0);
  }
  function cap() {
    return 3 * c.g[0];
  }
  // II · La Goupille
  function mixReset() {
    release();
    mode = 'run';
    s = {
      q: [0, 0, 0],
      slugs: [],
      rpm: 0,
      crank: 0,
      sync: 0,
      lastBeat: -1,
      pumped: 0,
      time: 0,
      turn: 0,
      pin: 0,
      route: [true, true, true],
      gate: [0, 0, 0],
      loose: false,
      fall: 0,
      track: 0,
      kick: 0,
      splash: 0,
      lift: 0,
      weight: 0,
      drain: 0,
      flush: 0,
      win: 0,
      level: 0,
      bell: 0,
      aim: null,
    };
    $('over').hidden = true;
    mixUI();
  }
  function flows() {
    let a = c.g;
    return [
      a[1] - (Math.round(s.turn) * (a[1] - a[2])) / 4,
      s.route.reduce((n, x, i) => n + (x ? a[3 + i] : 0), 0),
      a[6] - s.weight * a[7],
    ];
  }
  function full() {
    return volume() + 1e-7 >= cap();
  }
  function dump() {
    if (s.flush || !volume() || s.win) return;
    s.slugs = [];
    s.sync = 0;
    s.pure = false;
    s.flush = c.g[8];
    s.before = s.q.slice();
    thud(85, 0.8);
    soundAt(1, 270, 0.52);
    if (s.loose && !s.lift && !s.track) {
      s.flushedPin = true;
      if (s.fall >= 1) s.track = 0.001;
    }
  }
  function mixUI() {}
  function closeTo(a, b, u, v, r) {
    return Math.hypot(a - u, b - v) < r;
  }
  function scaleY(j) {
    return 144 + (j - 1) * Math.round(s.weight * 1.6);
  }
  function massPoint() {
    return s.weight ? [51 + 15 * s.weight, scaleY(s.weight) + 12] : [49, 180];
  }
  function locate(a, b) {
    if (mode != 'run') return null;
    if (closeTo(a, b, 241, 172, 21)) return { type: 'crank' };
    if (s.flush) return null;
    if (a > 261 && b > 137) return { type: 'drain' };
    if (s.pin < 1 && a >= 65 && a < 104 && b > 10 && b < 42) return { type: 'pin' };
    if (closeTo(a, b, 42, 30, 26)) return { type: 'wheel' };
    if (b >= 76 && b < 118 && a > 3 && a < 101)
      return { type: 'branch', i: min(2, max(0, Math.round((a - 21) / 30))) };
    if (s.loose && !s.lift && !s.track && closeTo(a, b, 162, 130, 16)) return { type: 'glass' };
    if (s.lift && closeTo(a, b, ...massPoint(), 16)) return { type: 'weight' };
    return null;
  }
  function mixBind() {
    cv.onpointerdown = (e) => {
      if (e.button || drag) return;
      let [a, b] = point(e),
        hit = locate(a, b);
      audio();
      if (!hit) return;
      cv.setPointerCapture(e.pointerId);
      drag = {
        ...hit,
        id: e.pointerId,
        x: a,
        y: b,
        a,
        b,
        start: s.turn,
        angle: Math.atan2(b - 30, a - 42),
        spin: 0,
      };
      if (hit.type == 'crank') {
        drag.angle = Math.atan2(b - 172, a - 241);
        drag.center = Math.hypot(a - 241, b - 172) < 5;
      }
      if (hit.type == 'branch') {
        s.route[hit.i] = !s.route[hit.i];
        soundAt(0, 210 + hit.i * 160, 0.27);
        thud(110);
      }
      if (hit.type == 'wheel' && s.pin < 1) {
        s.bell = 0.7;
        thud(82);
      }
      if (hit.type == 'glass') {
        s.kick = 1.5;
        soundAt(2, 118, 0.34);
      }
      if (hit.type == 'pin' && s.gate.some((n) => n < 1)) {
        s.bell = 1.5;
        thud(90);
      }
      if (hit.type == 'weight') soundAt(2, 740);
    };
    cv.onpointermove = (e) => {
      let [a, b] = point(e);
      hover = locate(a, b);
      cv.style.cursor = drag ? 'grabbing' : hover ? 'grab' : 'default';
      if (!drag || drag.id != e.pointerId) return;
      let d = drag;
      d.x = a;
      d.y = b;
      if (d.type == 'crank') {
        let f = Math.atan2(b - 172, a - 241),
          del = f - d.angle;
        d.angle = f;
        if (Math.hypot(a - 241, b - 172) <= 4) {
          d.center = true;
          return;
        }
        if (d.center) {
          d.center = false;
          return;
        }
        {
          let angle = Math.atan2(sin(del), cos(del)),
            old = s.crank;
          s.crank += angle;
          s.rpm = min(1, s.rpm + Math.abs(angle) * 0.34);
          if (Math.floor(old * 2) !== Math.floor(s.crank * 2)) clank(124 + 23 * s.rpm, 0.08);
          if (s.track >= 0.35 && s.track < 1 && !s.lift) {
            s.track = max(0.35, min(1, s.track + (angle * c.g[10] * 0.65) / 95));
            if (s.track === 1) {
              s.drop = 0;
              clank(261, 0.16);
            }
          }
        }
      }
      if (d.type == 'pin') {
        if (!s.gate.every((n) => n >= 0.999)) {
          s.pin = min(0.13, max(0, (a - d.a) / 60));
          if (!d.warn) {
            s.bell = 1.6;
            thud(103);
            d.warn = true;
          }
          return;
        }
        s.pin = max(0, min(1, (a - d.a) / 21));
        if (s.pin > 0.94) {
          s.pin = 1;
          s.loose = true;
          d.type = 'free';
          thud(155);
          soundAt(0, 680, 0.25);
        }
      }
      if (d.type == 'wheel' && s.pin == 1) {
        let f = Math.atan2(b - 30, a - 42),
          del = f - d.angle;
        d.angle = f;
        d.spin += Math.atan2(sin(del), cos(del));
        let n = max(0, min(4, d.start + d.spin / 0.82));
        if (Math.round(s.turn) != Math.round(n)) soundAt(0, 440 + n * 54);
        s.turn = n;
      }
      if (d.type == 'drain') {
        s.drain = min(1, max(0, (b - d.b) / 23));
        if (s.drain > 0.92) dump();
      }
    };
    cv.onpointerup = (e) => {
      if (!drag || e.pointerId != drag.id) return;
      if (drag.type == 'weight') {
        let [a, b] = point(e);
        for (let j = 1; j <= 3; j++)
          if (Math.abs(a - (51 + j * 15)) <= 8 && Math.abs(b - scaleY(j)) < 24) {
            s.weight = j;
            thud(185);
            soundAt(2, 285 + j * 100);
            break;
          }
        if (closeTo(a, b, 49, 180, 13)) s.weight = 0;
      }
      s.turn = Math.round(s.turn);
      release();
    };
    cv.onpointercancel = cv.onlostpointercapture = () => release();
    keyDown = (e) => {
      if ($('dev').style.display == 'block') {
        if (e.key == 'Escape') closeDev();
        return;
      }
      if (e.repeat) return;
      if (e.key == 'p' || e.key == 'Escape') pause();
      if (e.key == 'd') edit();
    };
  }
  // La cuve contient une file de volumes successifs. Le trop-plein évacue le plus ancien.
  function throughput() {
    return min(limit(1), (flows().reduce((a, b) => a + b) * c.g[9] * net.input) / 8);
  }
  function circulation(dt) {
    let r = flows(),
      sum = r.reduce((a, b) => a + b),
      amount = dt * throughput(),
      key = r.join('/'),
      last = s.slugs.at(-1),
      wasFull = full();
    if (!last || last.key !== key) {
      last = { key, v: 0, ratio: r.map((x) => x / sum) };
      s.slugs.push(last);
    }
    last.v += amount;
    let excess = volume() + amount - cap();
    for (let i = 0; i < 3; i++) s.q[i] += amount * last.ratio[i];
    while (excess > 1e-10 && s.slugs.length) {
      let old = s.slugs[0],
        n = min(excess, old.v);
      old.v -= n;
      excess -= n;
      for (let i = 0; i < 3; i++) s.q[i] = max(0, s.q[i] - n * old.ratio[i]);
      if (old.v < 1e-9) s.slugs.shift();
    }
    let matched = r.every((v) => v === r[0]);
    if (matched && !s.sync) chime(1);
    s.sync = matched ? min(1, s.sync + amount / cap()) : 0;
    s.pumped += amount;
    if (!wasFull && full()) thud(74, 0.4);
    if (full() && matched && s.q.every((n) => Math.abs(n - c.g[0]) < 1e-6)) {
      s.q.fill(c.g[0]);
      if (!s.pure) chime(1);
      s.pure = true;
    } else {
      s.pure = false;
    }
  }
  function mechanism(dt) {
    s.kick = max(0, s.kick - dt);
    s.splash = max(0, s.splash - dt);
    for (let j = 0; j < 3; j++) {
      let old = s.gate[j],
        n = max(0, min(1, old + ((s.route[j] ? -1 : 1) * dt) / c.g[11]));
      s.gate[j] = n;
      if (!s.loose && n === 1 && old < 1) {
        soundAt(0, 320 + j * 99, 0.32);
        if (s.gate.every((g) => g == 1)) {
          chime(0);
          s.bell = 1.3;
        }
      }
    }
    if (s.loose && s.fall < 1) {
      let old = s.fall;
      s.fall = min(1, s.fall + dt * 1.1);
      let surface = 141 - (108 * volume()) / cap(),
        touch = 0.36 + 0.64 * max(0, (surface - 30) / 100) ** 0.8;
      if (!s.wet && s.fall >= touch) {
        soundAt(2, 163, 0.38);
        s.splash = 0.6;
        s.surface = surface;
        s.wet = true;
      }
      if (s.fall == 1) {
        thud(138);
        if (s.flush > 0 || s.flushedPin) s.track = 0.001;
      }
    }
    s.land = max(0, (s.land || 0) - dt * 2);
    if (s.track > 0 && !s.lift) {
      if (s.track < 0.35) {
        s.track = min(0.35, s.track + (dt * 0.35) / 0.66);
        if (s.track === 0.35) {
          s.land = 1;
          thud(167, 0.23);
          clank(338, 0.21);
        }
      } else if (s.track >= 1) {
        s.drop = (s.drop || 0) + dt;
        if (s.drop >= 0.48) {
          s.lift = 1;
          thud(128);
          chime(0);
        }
      }
    }
  }
  function NetFeed(dt) {
    net.serum = serumRoute(dt, s.pure && !s.flush ? throughput() : 0);
    if (net.serum > 0) {
      net.unlocked[2] = true;
      net.stock += dt * net.serum;
      s.iris = min(1, (s.iris || 0) + dt);
    } else s.iris = max(0, (s.iris || 0) - dt * 2);
  }
  function mixTick(dt) {
    s.time += dt;
    s.bell = max(0, s.bell - dt);
    mechanism(dt);
    if (drag?.type != 'drain') s.drain = max(0, s.drain - dt * 4);
    if (s.pin < 1 && drag?.type != 'pin') s.pin = max(0, s.pin - dt * 5);
    if (s.flush) {
      s.flush = max(0, s.flush - dt);
      s.q = s.before.map((n) => (n * s.flush) / c.g[8]);
      if (!s.flush) {
        soundAt(0, 880, 0.4);
        thud(122);
      }
    } else if (!s.win) circulation(dt);
    s.rpm = max(0, s.rpm - dt * 3);
    let beat = Math.floor(s.pumped / 18);
    if (beat !== s.lastBeat) {
      s.lastBeat = beat;
      if (!s.flush && throughput() > 0) score(1, beat, s.pure);
    }
    NetFeed(dt);
    mixUI();
  }

  function symbol(i, a, b, col) {
    if (i == 1) O(a, b, 4, col);
    else
      for (let j = -4; j <= 4; j++) {
        let w = i == 0 ? Math.floor((j + 4) / 2) : 4 - Math.abs(j);
        R(a - w, b + j, w * 2 + 1, 1, col);
      }
  }
  function arrow(a, b, col) {
    R(a, b, 11, 2, col);
    L(a + 7, b - 3, a + 11, b + 1, col);
    L(a + 7, b + 4, a + 11, b, col);
  }
  function shaft(a, b, l, col) {
    R(a, b, l, 7, black);
    R(a, b + 1, l, 4, col);
    R(a, b + 1, l, 1, rim);
  }
  function pipes(t, rates) {
    for (let i = 0; i < 3; i++) {
      let b = [30, 69, 137][i];
      shaft(87, b, 29, depth[i]);
      if (rates[i])
        for (let n = 0; n < 3; n++) R(90 + ((t * 9 * rates[i] + n * 9) % 25), b + 2, 3, 2, palette[i]);
    }
    B(3, 3, 100, 55);
    R(6, 6, 94, 48, shadow);
    shaft(7, 27, 93, depth[0]);
    symbol(0, 12, 12, palette[0]);
    let f = pi + s.turn * 0.82 + (s.bell ? sin(t * 60) * 0.08 : 0);
    O(42, 30, 22, black);
    O(42, 30, 20, glints[0]);
    O(42, 30, 18, depth[0]);
    O(42, 30, 14, black);
    for (let j = 0; j < 4; j++) {
      let g = f + (j * pi) / 2;
      L(41, 29, 41 + cos(g) * 16, 29 + sin(g) * 16, palette[0], 3);
    }
    for (let j = 0; j < 5; j++) {
      let g = pi + j * 0.82;
      O(42 + 23 * cos(g), 30 + 23 * sin(g), 1, ivory);
    }
    O(42, 30, 6, steel);
    bolt(42, 30);
    O(42 + 17 * cos(f), 30 + 17 * sin(f), 4, ivory);
    let u = Math.round(s.pin * 21);
    B(64, 7, 32, 49, shadow);
    for (let j = 0; j < 3; j++) {
      let a = 69 + j * 10,
        xp = s.gate[j],
        offset = 12 * xp;
      B(a - 4, 9, 9, 44, steel);
      R(a - 2, 12, 4, 36, black);
      R(a - 2, 47 - 15 * xp, 4, 15 * xp, depth[1]);
      R(a - 2, 46 - 15 * xp, 4, 2, glints[1]);
      R(a - 2, 23 - offset, 4, 12, xp == 1 ? mint : palette[0]);
      R(a - 3, 23 - offset, 6, 3, rim);
      if (s.bell && !s.loose && xp < 1) R(a - 3, 50, 6, 2, sin(t * 16) > 0 ? ivory : rust);
    }
    if (!s.loose) {
      R(57 + u, 28, 30, 5, black);
      R(58 + u, 29, 30, 2, gold);
      O(87 + u, 30, 6, gold);
      O(87 + u, 30, 3, black);
      if (s.gate.every((n) => n >= 1)) {
        arrow(89, 17, ivory);
        mark(87, 30, flashColor(t));
      } else if (s.bell || hover?.type == 'pin') mark(87 + u, 30, rim);
    } else {
      R(57, 28, 8, 5, black);
      for (let n = 0; n < 6; n++) R(69 + n * 4, 29, 2, 2, rim);
    }
    B(3, 59, 100, 58);
    R(6, 62, 94, 51, '#101e22');
    symbol(1, 11, 68, palette[1]);
    shaft(17, 63, 80, depth[1]);
    shaft(12, 104, 86, steel);
    for (let j = 0; j < 3; j++) {
      let a = 21 + 30 * j,
        on = s.route[j],
        k = on ? glints[1] : rim,
        d = on ? 1 : -1;
      B(a - 5, 64, 11, 12);
      for (let n = 0; n < c.g[3 + j]; n++) R(a - 2 + 2 * n, 67, 1, 6, palette[1]);
      R(a - 2, 76, c.g[3 + j] + 1, 12, depth[1]);
      for (let m = 0; m < 3; m++) R(a, 76 + ((m * 4 + t * 26) % 12), 1, 2, glints[1]);
      L(a, 88, a + d * 9, 99, palette[1], 2);
      L(a - 7, 88 - d * 5, a + 7, 88 + d * 5, k, 3);
      O(a, 89, 4, black);
      O(a, 89, 2, gold);
      B(a - 12, 99, 9, 10);
      B(a + 6, 99, 9, 10, depth[1]);
      if (on) R(a + 8, 101, 4, 6, palette[1]);
      else R(a - 10, 101, 4, 6, rim);
      if (!on) {
        R(a - 10, 101, 4, 6, palette[1]);
        R(a - 9, 107, 2, 6, glints[1]);
      }
      if ((hover?.type == 'branch' && hover.i == j) || (s.bell && !s.loose && on && sin(13 * t) > 0))
        mark(a, 89, ivory);
    }
    let routed = s.route.filter((x) => !x).length;
    R(11, 111, 89, 3, depth[1]);
    R(97, 46, 3, 67, depth[1]);
    R(69, 53, 30, 2, depth[1]);
    if (routed) {
      for (let j = 0; j < routed * 7; j++) {
        let off = (j * 19 + t * 62) % 156;
        if (off < 87) R(11 + off, 112, 3, 1, glints[1]);
        else R(98, 112 - (off - 87), 1, 3, glints[1]);
      }
    }
    for (let j = 0; j < 3; j++) {
      let a = 69 + j * 10;
      R(a, 51, 2, 4, s.route[j] ? rim : palette[1]);
    }
    B(3, 119, 100, 77);
    R(6, 122, 94, 70, shadow);
    symbol(2, 12, 129, palette[2]);
    B(14, 123, 18, 42);
    let yy = 144 - 3 * s.weight * 2;
    B(17, yy - 5, 12, 31, depth[2]);
    R(20, yy, 5, 19, palette[2]);
    shaft(31, 130, 68, depth[2]);
    L(20, yy, 96, scaleY(3), black, 5);
    L(20, yy, 96, scaleY(3), rim, 3);
    L(52, 142, 40, 161, steel, 4);
    L(52, 142, 61, 161, steel, 4);
    bolt(52, 144);
    for (let j = 1; j <= 3; j++) {
      let a = 51 + 15 * j,
        b = scaleY(j);
      O(a, b, 4, black);
      O(a, b, 2, gold);
      if (drag?.type == 'weight') mark(a, b, mint);
    }
    B(11, 165, 83, 27, black);
    shaft(14, 176, 81, steel);
    if (!s.lift) {
      O(49, 180, 11, shadow);
      O(49, 180, 8, black);
    } else {
      O(49, 180, 11, shadow);
      if (s.weight == 0 && s.flush)
        for (let j = 0; j < 10; j++) R(17 + rnd(71), 175 + rnd(9), 2, 2, palette[j % 3]);
    }
  }
  function brass(a, b, angle = 0) {
    O(a, b, 9, black);
    O(a, b, 8, gold);
    O(a, b, 6, rust);
    O(a, b, 4, black);
    R(a - 4, b - 7, 6, 1, ivory);
    for (let j = 0; j < 3; j++) {
      let f = angle + (j * pi * 2) / 3;
      O(a + cos(f) * 6, b + sin(f) * 6, 1, j ? gold : ivory);
    }
  }
  function conveyor(t, rates) {
    let belt = s.crank * c.g[10],
      loaded = s.track >= 0.35 && s.track < 1 && !s.lift;
    B(106, 155, 117, 41, shadow);
    for (let j = 0; j < 3; j++) {
      let a = [126, 186, 207][j];
      O(a, 164, 10, black);
      O(a, 164, 9, rim);
      O(a, 164, 8, black);
      for (let n = 0; n <= 8; n++) {
        let f = pi * (0.91 + (1.18 * n) / 8);
        R(a + 7 * cos(f), 164 + 7 * sin(f), 1, 1, rim);
      }
      let f = pi * (0.91 + (1.18 * rates[j]) / 8);
      L(a, 164, a + 6 * cos(f), 164 + 6 * sin(f), glints[j]);
      O(a, 164, 2, palette[j]);
      R(a - 4, 170, 9, 2, palette[j]);
    }
    // Glass chute and sliding shutter
    B(150, 140, 25, 34, steel);
    R(152, 141, 21, 32, '#10232c');
    for (let i = 0; i < 2; i++) R(153 + i * 17, 141, 1, 31, '#749eac');
    let gate = s.flush ? min(1, s.flush * 6) : s.track > 0 && s.track < 0.35 ? 1 : 0;
    for (let j = 0; j < 6; j++)
      if (gate) {
        let b = 142 + ((t * 78 + j * 6) % 30);
        R(155 + j * 3, b, 2, 4, glints[j % 3]);
      }
    let gap = Math.round(gate * 10);
    B(150 - gap, 140, 13, 6);
    B(162 + gap, 140, 13, 6);
    for (let b of [146, 170]) for (let a of [149, 171]) B(a, b, 5, 4, rim);
    B(224, 147, 36, 49, shadow);
    // Chain driven by the small gear meshing with the flywheel
    R(64, 186, 154, 11, black);
    for (let j = 0; j < 2; j++) {
      let y = 186 + 9 * j;
      R(67, y, 149, 2, rim);
      for (let n = 0; n < 19; n++) {
        let a = 67 + ((((n * 8 + (j ? belt : -belt)) % 152) + 152) % 152);
        R(a, y - 1, 6, 3, steel);
        R(a, y - 1, 5, 1, j ? rim : ivory);
        R(a + 2, y, 1, 1, black);
      }
    }
    for (let a of [68, 91, 114, 137, 160, 183, 206, 216]) {
      O(a, 191, 6, black);
      O(a, 191, 5, rim);
      O(a, 191, 4, steel);
      let f = -belt / 4;
      L(a - 3 * cos(f), 191 - 3 * sin(f), a + 3 * cos(f), 191 + 3 * sin(f), ivory);
    }
    for (let [a, b, r, phase] of [
      [216, 187, 7, -belt / 6],
      [224, 179, 6, belt / 5],
      [220, 169, 6, -belt / 5],
    ]) {
      O(a, b, r, black);
      O(a, b, r - 2, rust);
      for (let j = 0; j < 8; j++) {
        let f = phase + (j * pi) / 4;
        R(a + (r - 1) * cos(f) - 1, b + (r - 1) * sin(f) - 1, 3, 3, gold);
      }
      bolt(a, b);
    }
    O(241, 172, 17, black);
    O(241, 172, 15, loaded ? gold : rim);
    O(241, 172, 13, black);
    for (let j = 0; j < 4; j++) {
      let f = s.crank + (j * pi) / 2;
      L(240, 171, 240 + cos(f) * 13, 171 + sin(f) * 13, steel, 3);
    }
    O(241, 172, 4, rust);
    bolt(241, 172);
    let knob = s.crank;
    L(240, 171, 240 + cos(knob) * 12, 171 + sin(knob) * 12, gold, 2);
    O(241 + cos(knob) * 12, 172 + sin(knob) * 12, 4, black);
    O(241 + cos(knob) * 12, 172 + sin(knob) * 12, 3, ivory);
    if (loaded) {
      for (let j = 0; j < 17; j++) {
        let f = -2.7 + j * 0.13;
        R(241 + 17 * cos(f), 172 + 17 * sin(f), 2, 2, flashColor(t));
      }
      L(250, 153, 256, 161, ivory, 2);
      L(249, 161, 256, 161, ivory, 2);
      for (let j = 0; j < 3; j++) chevron(85 + j * 16 - (Math.floor(t * 13) % 12), 178, -1, depth[2]);
    }
    for (let n = 0; n < 6; n++) R(227 + n * 5, 191, 3, 2, s.track > 0.35 + n * 0.105 ? gold : steel);
  }
  function brassPath(t, h) {
    if (!s.loose) return;
    if (s.lift) {
      let p = drag?.type == 'weight' ? [drag.x, drag.y] : massPoint();
      if (s.weight && drag?.type != 'weight') R(p[0] - 1, p[1] - 12, 3, 6, gold);
      brass(...p);
      if (!s.weight && drag?.type !== 'weight') mark(...p, flashColor(t));
      return;
    }
    let l = s.fall,
      st = s.track;
    if (s.splash > 0) {
      let u = 1 - s.splash / 0.6,
        level = s.surface || 38;
      for (let j = 0; j < 17; j++) {
        let y = level + 96 * u * u - (35 + 42 * Math.abs(sin(j * 2))) * u;
        if (y < level) R(162 + sin(j * 3.4) * 44 * u, y, 2, 2, glints[j % 3]);
      }
    }
    if (l < 1) {
      let u = min(l / 0.36, 1),
        v = max(0, (l - 0.36) / 0.64);
      let a = 106 + 56 * u + sin(v * pi * 2) * 4,
        b = 30 - 19 * sin(pi * u) + 100 * v ** 1.25;
      brass(a, b, l * 9);
      if (b > 141 - h)
        for (let j = 0; j < 7; j++) R(a + sin(j * 8) * 7, b - ((j * 5 + t * 37) % 24), 1, 2, ivory);
      return;
    }
    if (!st) {
      brass(162, 130 + sin(t * 3) * 1.3);
      if (s.kick) for (let j = 0; j < 9; j++) R(162 + j * 14, 154 + sin(t * 8 + j), 3, 2, gold);
      if (h > 18)
        for (let j = 0; j < 6; j++)
          R(155 + ((j * 13) % 16), 128 - ((t * 19 + j * 8) % min(42, h - 12)), 1, 2, ivory);
    } else if (st < 0.35) {
      let u = st / 0.35;
      brass(162, 130 + 46 * u * u, pi * u);
      R(155, 146, 1, 22, '#ffffff6b');
    } else if (st < 1) {
      let d = ((st - 0.35) / 0.65) * 95;
      brass(162 - d, 176 - 4 * Math.abs(sin((s.land || 0) * 13)) * (s.land || 0), -d / 8);
    } else {
      let u = min(1, (s.drop || 0) / 0.48);
      brass(67 - 18 * u, 176 + 4 * u - 8 * Math.abs(sin(u * 2 * pi)) * (1 - u), -12 - u * 3);
    }
  }

  function mixDraw() {
    let t = s.time,
      v = volume() / cap(),
      h = 108 * v,
      rates = flows();
    R(0, 0, 320, 198, '#0c1012');
    for (let a = 1; a < 320; a += 32) {
      B(a, 0, 31, 198, '#192024', '#313438');
      for (let j = 0; j < 3; j++) R(a + 5 + j * 8, 3, 2, 191, '#101417');
    }
    for (let a of [104, 222]) {
      B(a, 0, 9, 175, rust);
      B(a - 2, 9, 13, 9);
      B(a - 2, 144, 13, 10);
    }
    B(153, 144, 17, 42);
    B(153, 170, 146, 14);
    pipes(t, rates);
    B(114, 11, 107, 153);
    B(119, 17, 97, 142, '#19252c');
    R(123, 29, 89, 113, '#0a161c');
    for (let j = 0; j < 17; j++) {
      let a = 124 + ((j * 17) % 87);
      R(a, 31, 1, 108, '#142228');
    }
    let bottom = 141;
    for (let i = 0; i < 3; i++) {
      let y = bottom - (s.q[i] * 108) / cap(),
        height = Math.round(bottom) - Math.round(y);
      if (height > 0) {
        R(123, y, 89, height, depth[i]);
        R(127, y, 81, height, palette[i]);
        R(125, y, 85, 1, glints[i]);
        for (let n = 0; n < 13; n++) {
          let a = 128 + ((n * 31) % 79),
            b = bottom - ((t * 8 + n * 7) % height);
          R(a, b, 1, 1, glints[i]);
        }
      }
      bottom = y;
    }
    for (let i = 0; i < 3; i++) {
      let a = 135 + 26 * i;
      B(a - 5, 14, 11, 21);
      R(a - 2, 26, 4, 8, depth[i]);
      if (net.input && rates[i] && !s.win && !s.flush) {
        let y = max(38, 141 - h),
          w = max(1, Math.round(rates[i]));
        R(a - Math.floor(w / 2), 33, w, y - 33, palette[i]);
        for (let k = 0; k < 8; k++) R(a, 33 + ((s.pumped * 4 + k * 16) % (y - 33)), 1, 3, glints[i]);
        for (let n = 0; n < 6; n++) R(a + rnd(11) - 5, y - rnd(6), 2, 2, glints[i]);
      }
    }
    R(127, 36, 2, 100, '#d7f0e838');
    R(131, 36, 1, 100, '#d7f0e864');
    for (let j = 0; j <= 18; j++) {
      let b = 141 - j * 6;
      R(211 - (j % 6 ? 4 : 9), b, j % 6 ? 5 : 10, 1, j % 6 ? rim : ivory);
    }
    B(112, 6, 111, 12);
    B(111, 142, 113, 13);
    for (let a of [119, 215]) {
      bolt(a, 12);
      bolt(a, 148);
    }
    for (let j = 0; j < 3; j++) {
      let a = [127, 140, 196][j];
      O(a, 148, 4, black);
      O(a, 148, 2, Math.abs(s.q[j] - c.g[0]) < 1e-5 ? mint : s.q[j] > c.g[0] ? '#ff3e37' : steel);
    }
    if (full() && !s.win) {
      for (let j = 0; j < 3; j++) {
        R(221 + j * 3, 34, 2, 110, depth[j]);
        R(221 + j * 3, 34 + ((t * 28 * rates[j]) % 103), 2, 6, palette[j]);
      }
    }
    if (s.flush) {
      for (let i = 0; i < 3; i++) {
        R(129 + 26 * i, 29, 12, 3, steel);
        R(129 + 26 * i, 29, 12, 1, ivory);
      }
    }
    if (s.iris) {
      let r = Math.round((12 + sin(t * 3) * 2) * s.iris);
      O(166, 84, r, black, Math.ceil(r * 0.71));
      O(166, 84, Math.floor(r * 0.76), ivory, Math.floor(r * 0.45));
      O(166, 84, Math.floor(r * 0.21), blood, Math.floor(r * 0.43));
      O(166, 84, 2, black, Math.floor(r * 0.39));
    }
    B(231, 5, 85, 129, '#252629');
    for (let i = 0; i < 3; i++) {
      let a = 248 + 25 * i,
        z = s.q[i],
        ok = Math.abs(z - c.g[0]) < 0.00001,
        over = z > c.g[0] && !ok;
      symbol(i, a, 17, palette[i]);
      B(a - 9, 24, 19, 78, shadow);
      R(a - 6, 27, 12, 71, black);
      let l = min(70, Math.round((s.q[i] * 54) / c.g[0]));
      R(a - 5, 97 - l, 10, l, palette[i]);
      if (l) R(a - 4, 97 - l, 2, l, glints[i]);
      for (let j = 0; j <= c.g[0]; j++) {
        let y = 97 - (54 * j) / c.g[0];
        R(a - 6, y, 3, 1, rim);
      }
      R(a - 11, 43, 22, 1, ok ? mint : over ? '#ff4930' : ivory);
      T(
        a,
        113,
        ok ? String(c.g[0]) : String(Math.floor(z * 10) / 10),
        over ? '#ff6553' : ok ? mint : ivory,
      );
      T(a, 125, '/' + c.g[0], rim);
      if (ok) R(a - 5, 129, 10, 2, mint);
    }
    conveyor(t, rates);
    B(264, 137, 52, 60, shadow);
    R(286, 144, 7, 44, black);
    T(290, 149, 'VIDE', ivory);
    B(270, 150 + 24 * s.drain, 40, 13, blood, '#ff8366');
    for (let a of [274, 305]) bolt(a, 156 + 24 * s.drain);
    brassPath(t, h);
    if (s.drain < 0.5) T(290, 185, '↓', full() ? '#ff6745' : gold);
    if (s.flush || (full() && !s.win))
      for (let i = 0; i < 7; i++)
        R(222 + (i % 3) * 3, 35 + ((s.pumped * 3 + i * 18) % 106), 2, 3, glints[i % 3]);
    for (let n = 0; n < 18; n++) R(123 + n * 5, 10, 4, 3, s.sync * 18 > n ? mint : shadow);
  }
  const lungBase = { g: [2.15, 30, 16, 75, 3, 4, 50, 12, 42, 100, 170] };
  const lungNames = [
    'Durée du cycle (s)',
    'Air par course (%)',
    'Consommation par cycle (%)',
    'Fuite (%)',
    'Cycles pour ouvrir le carter',
    'Cycles autonomes requis',
    'Seuil de départ (%)',
    'Vitesse de retour du soufflet',
    'Grande poulie (%)',
    'Poulie moyenne (%)',
    'Petite poulie (%)',
  ];
  // III · Second souffle
  function lungValid(d) {
    let a = d?.g;
    if (
      Array.isArray(a) &&
      a.length === 11 &&
      a.every((v) => Number.isFinite(v) && v > 0) &&
      a[0] >= 0.8 &&
      a[0] <= 8 &&
      a[1] <= 60 &&
      a[2] < a[1] &&
      a[3] <= 95 &&
      Number.isInteger(a[4]) &&
      a[4] <= 8 &&
      Number.isInteger(a[5]) &&
      a[5] <= 8 &&
      a[6] <= 85 &&
      a[7] >= 3 &&
      a.slice(8).every((v) => v >= 20 && v <= 240) &&
      a.slice(8).some((v) => efficiency(v) * a[1] > a[2] + 2)
    )
      return true;
    $('note').textContent =
      'Réglages incompatibles. Garde au moins une poulie qui fournit plus d’air que la consommation. Les deux compteurs acceptent de 1 à 8 cycles.';
    return false;
  }
  function efficiency(v) {
    return (v / 100) * max(0.18, 1 - max(0, v - 100) * 0.012);
  }
  function lungReset() {
    release();
    mode = 'run';
    s = {
      kick: 0,
      time: 0,
      air: 0,
      down: 0,
      peak: 0,
      stroke: 0,
      sleeve: 0,
      seal: 0,
      phase: 0,
      fly: 0,
      gear: -1,
      crank: 0,
      speed: 0,
      delivered: 0,
      cycles: 0,
      doors: 0,
      chain: 0,
      hand: 0,
      blink: 0,
      pulse: 0,
      leak: 0,
      jet: 0,
      clack: 0,
      work: 0,
      win: 0,
      look: [157, 91],
      idle: 0,
      spark: 0,
      lastRatio: 0,
    };
    $('over').hidden = true;
    lungUI();
  }
  const shafts = [
    [231, 148, 8, 2],
    [259, 148, 11, 1],
    [293, 148, 15, 0],
  ];
  function driveRatio() {
    return s.gear < 0 ? 0 : c.g[8 + shafts[s.gear][3]];
  }
  function sealX() {
    return 51 + s.sleeve * 51;
  }
  function sealed() {
    return Math.abs(sealX() - 91) < 5;
  }
  function lungUI() {}
  function pumpY() {
    return 73 + 45 * s.down;
  }
  function beltPoint() {
    if (drag?.type == 'belt') return [drag.x, drag.y];
    return s.gear < 0 ? [261, 111] : shafts[s.gear];
  }
  function nearest(a, b) {
    return shafts.findIndex(([u, v, r]) => closeTo(a, b, u, v, r + 6));
  }
  function lungLocate(a, b) {
    if (mode != 'run' || s.win) return '';
    if (a < 92 && a > 6 && b >= pumpY() - 16 && b <= 155) return 'pump';
    if (closeTo(a, b, sealX(), 33, 15)) return 'sleeve';
    if (
      s.doors > 0.96 &&
      (closeTo(a, b, ...beltPoint().slice(0, 2), 19) ||
        (s.gear >= 0 && (nearest(a, b) >= 0 || (a > 228 && b >= 87 && b <= 145))))
    )
      return 'belt';
    if (a > 220 && a < 305 && b > 20 && b < 105) return 'rotor';
    if (a > 114 && a < 206 && b > 44 && b < 154) return 'glass';
    return '';
  }
  function disconnect() {
    s.gear = -1;
    s.chain = 0;
    s.delivered = 0;
    s.crank = 0;
    s.peak = 0;
    s.stroke = 0;
    thud(85);
  }
  function lungBind() {
    cv.onpointerdown = (e) => {
      if (e.button || drag || mode != 'run' || s.win) return;
      audio();
      let [a, b] = point(e),
        type = lungLocate(a, b);
      if (!type) return;
      if (type == 'rotor') {
        s.clack = 0.55;
        soundAt(1, 110, 0.25);
        if (s.gear < 0) return;
      }
      if (type == 'glass') {
        s.blink = 0.32;
        soundAt(2, 340, 0.25);
        return;
      }
      if (type == 'pump' && s.gear >= 0) {
        s.clack = 0.8;
        thud(95);
        return;
      }
      cv.setPointerCapture(e.pointerId);
      drag = {
        type,
        id: e.pointerId,
        x: a,
        y: b,
        a,
        b,
        start: s.down,
        initial: s.sleeve,
        angle: Math.atan2(b - 62, a - 262),
      };
      if (type == 'belt') disconnect();
      if (type == 'sleeve') soundAt(0, 285);
    };
    cv.onpointermove = (e) => {
      let [a, b] = point(e);
      s.look = [a, b];
      hover = lungLocate(a, b);
      cv.style.cursor = drag
        ? 'grabbing'
        : hover && hover != 'glass' && hover != 'rotor'
          ? 'grab'
          : 'default';
      if (!drag || drag.id != e.pointerId) return;
      let d = drag;
      d.x = a;
      d.y = b;
      if (d.type == 'rotor') {
        let angle = Math.atan2(b - 62, a - 262),
          diff = angle - d.angle;
        d.angle = angle;
        if (Math.hypot(a - 262, b - 62) > 8) {
          let step = Math.abs(Math.atan2(sin(diff), cos(diff)));
          s.fly += step;
          s.speed = min(1, s.speed + step * 0.5);
          s.kick = min(1, s.kick + step * 0.22);
          s.hand = 0.48;
          s.chain = 0;
        }
      }
      if (d.type == 'pump') compress(max(0, min(1, d.start + (b - d.b) / 44)), true);
      if (d.type == 'sleeve') {
        let before = sealed();
        s.sleeve = min(1, max(0, d.initial + (a - d.a) / 51));
        if (!before && sealed()) {
          soundAt(0, 488, 0.25);
          thud(150);
          s.spark = 0.32;
        }
        if (!sealed()) s.chain = 0;
      }
    };
    cv.onpointerup = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      let [a, b] = point(e);
      if (drag.type == 'sleeve' && sealed()) s.sleeve = 40 / 51;
      if (drag.type == 'belt') {
        s.gear = nearest(a, b);
        if (s.gear >= 0) {
          thud(152);
          soundAt(1, 237, 0.22);
          s.crank = 0;
          s.delivered = 0;
          s.chain = 0;
        } else thud(70);
      }
      release();
    };
    cv.onpointercancel = cv.onlostpointercapture = () => release();
    keyDown = (e) => {
      if ($('dev').style.display == 'block') {
        if (e.key == 'Escape') closeDev();
        return;
      }
      if (e.repeat) return;
      if (e.key == 'p' || e.key == 'Escape') pause();
      if (e.key == 'd') edit();
    };
  }
  function compress(d, hand) {
    let change = d - s.down;
    s.down = d;
    if (change <= 0) return;
    let g = c.g,
      push = (net.stock > 0 || net.serum > 0 ? 1 : 0) * change * g[1] * (sealed() ? 1 : 1 - g[3] / 100);
    s.air = min(100, s.air + push);
    s.jet = min(1, s.jet + change * 3);
    if (!sealed()) s.leak = min(1, s.leak + change * 4);
    if (hand) {
      s.hand = 0.48;
      s.chain = 0;
      s.work += change;
    } else s.delivered += push;
    if (d >= 0.9 && d - change < 0.9) thud(96, 0.25);
  }
  function lungTick(dt) {
    let g = c.g;
    s.time += dt;
    for (let k of ['hand', 'clack', 'pulse', 'leak', 'jet', 'blink', 'spark'])
      s[k] = max(0, s[k] - dt * 1.65);
    let live = s.air > 0,
      pace = live ? 1 : 0;
    s.phase += (dt * pace) / g[0];
    s.kick = max(0, s.kick - dt * 0.42);
    s.speed += min(1, dt * 4) * ((s.air > 0 || s.kick > 0 ? 1 : 0) - s.speed);
    if (s.speed < 0.001) s.speed = 0;
    s.fly += (dt * s.speed * pi * 2) / g[0];
    if (s.gear >= 0) {
      let v = driveRatio();
      s.crank += (dt * s.speed * v) / 100 / g[0];
      let span = max(0.18, 1 - max(0, v - 100) * 0.012);
      compress(1 - span + span * (1 - cos(s.crank * 2 * pi)) * 0.5, false);
    } else if (drag?.type != 'pump') s.down = max(0, s.down - (dt * g[7]) / 4);
    s.air = max(0, s.air - (dt * g[2]) / g[0]);
    if (s.air <= 0) {
      s.phase = 0;
      s.chain = 0;
    }
    if (s.phase >= 1) {
      s.phase--;
      score(2, bassNote++);
      s.pulse = 1;
      thud(62, 0.42);
      soundAt(2, 99, 0.63, 0.54);
      if (s.air >= g[6] && s.cycles < g[4]) {
        s.cycles++;
        soundAt(1, 190 + 75 * s.cycles, 0.45, 0.32);
      }
      if (s.gear >= 0 && s.air >= g[6] && s.delivered >= g[2] && sealed() && !drag && !s.hand) {
        s.chain++;
        if (s.chain <= g[5]) chime(2);
      } else s.chain = 0;
      s.delivered = 0;
      if (s.chain >= g[5]) {
        s.chain = g[5];
        if (!net.autonomous) {
          net.autonomous = true;
          thud(170, 0.8);
        }
      }
      if (s.chain > 0 && net.autonomous) {
        let payout = net.digest * 2 ** net.moult;
        net.h.sent = payout;
        net.h.waves.push({ x: 0, route: null, amount: payout });
      }
      net.digest = 0;
    }
    if (s.cycles >= g[4] && s.doors < 1) {
      if (!s.doors) thud(186, 0.6);
      s.doors = min(1, s.doors + dt);
      if (s.doors === 1) chime(1);
    }
    lungUI();
  }
  function tube(a, b, u, v, k = steel) {
    L(a - 4, b - 4, u - 4, v - 4, black, 9);
    L(a - 3, b - 3, u - 3, v - 3, shadow, 7);
    L(a - 2, b - 2, u - 2, v - 2, k, 5);
    L(a - 2, b - 2, u - 2, v - 2, rim, 1);
  }
  function cog(a, b, r, f, col = gold, teeth = 16) {
    for (let i = 0; i < teeth; i++) {
      let g = f + (i * 2 * pi) / teeth;
      R(a + (r + 1) * cos(g) - 1, b + (r + 1) * sin(g) - 1, 3, 3, col);
    }
    O(a, b, r, black);
    O(a, b, r - 1, col);
    O(a, b, max(1, r - 3), shadow);
    for (let i = 0; i < 6; i++) {
      let g = f + (i * pi) / 3;
      L(a - 1, b - 1, a - 1 + (r - 2) * cos(g), b - 1 + (r - 2) * sin(g), col, 2);
    }
    O(a, b, 3, black);
    bolt(a, b);
  }
  function lungDraw() {
    let t = s.time,
      m = s.air / 100,
      w = s.win,
      ph = s.phase * 2 * pi,
      move = sin(ph) * m,
      y = Math.round(pumpY()),
      swell = Math.round(m * 6 + move * 3 + s.pulse * 2),
      breath = '#85c2bc',
      warm = '#c36946';
    R(0, 0, 320, 198, black);
    for (let i = 0; i < 10; i++) {
      let a = 32 * i;
      B(a, 1, 32, 197, '#191b1d', '#373537');
      for (let j = 0; j < 4; j++) R(a + 4 + 7 * j, 8, 2, 179, '#111216');
      bolt(a + 5, 7);
      bolt(a + 26, 188);
    }
    for (let i = 0; i < 9; i++) {
      let a = 9 + i * 39;
      L(a, 0, a + 16, 20 + (i % 3) * 3, black, 3);
      L(a + 16, 20 + (i % 3) * 3, a + 40, 0, black, 3);
    }
    tube(28, 114, 28, 33);
    tube(28, 33, 136, 33);
    tube(190, 33, 262, 33);
    tube(262, 33, 262, 63);
    for (let a of [23, 108, 205, 252]) B(a, 26, 8, 15);
    for (let i = 0; i < 7; i++) {
      let a = 33 + ((s.work * 62 + i * 13 + s.crank * 63) % 92);
      if (s.jet > 0.04 && (a < 90 || sealed())) R(a, 32, 4, 2, breath);
    }
    if (!sealed()) {
      L(88, 30, 94, 35, black, 2);
      L(94, 35, 96, 31, black);
      for (let j = 0; j < Math.ceil((s.leak + m * 0.16) * 29); j++) {
        let z = (t * 41 + j * 7.2) % 28;
        R(91 + sin(j * 3) * z * 0.46, 30 - z, 2, 2, z > 16 ? rim : ivory);
      }
    }
    let cx = sealX();
    B(cx - 10, 23, 21, 21, sealed() ? '#34655d' : rust, gold);
    for (let i of [-6, 6]) R(cx + i, 23, 2, 19, ivory);
    bolt(cx, 33);
    if (hover == 'sleeve') mark(cx, 33, ivory);
    for (let i = 0; i < 2; i++) {
      let a = 14 + 68 * i;
      B(a, 67, 6, 93);
      R(a + 2, 71, 1, 82, rim);
    }
    let gap = (145 - y - 6) / 7;
    for (let j = 0; j < 7; j++) {
      let b = Math.round(y + 6 + gap * j),
        h = Math.ceil(gap);
      R(21, b, 60, h + 1, '#441d20');
      R(18, b, 66, 2, '#aa4e35');
      R(20, b + 2, 62, 1, '#743729');
      R(23, b + 3, 56, max(0, h - 4), '#361d1e');
      R(32, b, 3, 1, warm);
      R(52, b, 15, 1, warm);
    }
    B(8, 144, 84, 12);
    B(6, y - 3, 86, 11, rust, gold);
    B(34, y - 12, 31, 11, steel);
    B(22, y - 18, 54, 10, '#743723', gold);
    R(27, y - 16, 40, 1, '#dc9f67');
    for (let a of [14, 83]) bolt(a, y + 2);
    if (!s.work && !s.doors) {
      for (let j = 0; j < 2; j++) {
        let b = 89 + (Math.floor(t * 13) % 18) + j * 10;
        L(41, b, 48, b + 5, ivory, 2);
        L(55, b, 48, b + 5, ivory, 2);
      }
    }
    B(10, 159, 79, 31, shadow);
    R(14, 163, 70, 23, black);
    for (let j = 0; j < 16; j++)
      R(17 + 4 * j, 168, 3, 13, m * 16 > j ? (j >= c.g[6] * 0.16 ? mint : breath) : shadow);
    let cut = 17 + c.g[6] * 0.64;
    R(cut, 164, 1, 20, gold);
    tube(218, 182, 312, 182);
    for (let i = 0; i < 3; i++) {
      let [a, b, r] = shafts[i],
        ok = s.gear == i;
      tube(a, 148, a, 180);
      cog(a, b, r, ok ? s.crank * 2 * pi : 0, ok ? gold : rim, 10);
      if (drag?.type == 'belt' && nearest(drag.x, drag.y) == i) mark(a, b, mint);
      if (ok) {
        let z = 1 - s.down;
        R(a - 2, 165, 5, 16, black);
        R(a - 1, 178 - 11 * z, 3, 4, ivory);
      }
    }
    if (s.gear >= 0) {
      let a = shafts[s.gear][0];
      for (let j = 0; j < 12; j++) R(213 + ((j * 8 + s.crank * 21) % 96), 181, 4, 2, gold);
      L(84, y + 1, 96, 156, black, 6);
      L(85, y + 1, 97, 156, rim, 3);
      bolt(86, y + 1);
      bolt(98, 155);
    }
    O(262, 62, 40, black);
    O(262, 62, 38, steel);
    O(262, 62, 35, black);
    for (let i = 0; i < 12; i++) {
      let f = s.fly + (i * pi) / 6;
      for (let q = 12; q < 33; q++) {
        let g = f + 0.012 * q;
        R(260 + q * cos(g), 60 + q * sin(g), 4, 4, q < 22 ? '#476665' : '#568582');
      }
      bolt(262 + 36 * cos(f), 62 + 36 * sin(f));
    }
    cog(262, 62, 16, -s.fly, rim);
    O(262, 62, 10, black);
    O(262, 62, 8, rust);
    bolt(262, 62);
    if (s.gear >= 0 && (s.speed < 0.08 || hover == 'rotor')) {
      for (let j = 0; j < 21; j++) {
        let f = pi + 0.28 + j * 0.044;
        R(261 + 30 * cos(f), 61 + 30 * sin(f), 2, 2, ivory);
      }
      L(243, 34, 250, 34, ivory, 2);
      L(249, 34, 247, 40, ivory, 2);
    }
    if (s.doors > 0) {
      let [a, b] = beltPoint(),
        r = drag?.type == 'belt' ? 9 : s.gear < 0 ? 8 : shafts[s.gear][2],
        f = Math.atan2(b - 62, a - 262);
      for (let j of [-1, 1]) {
        let dx = sin(f) * j,
          dy = -cos(f) * j;
        L(260 + dx * 10, 60 + dy * 10, a - 2 + dx * r, b - 2 + dy * r, black, 5);
        L(261 + dx * 10, 61 + dy * 10, a - 1 + dx * r, b - 1 + dy * r, '#cb8041', 3);
      }
      for (let i = -16; i <= 16; i++) {
        let q = f + (i * pi) / 32;
        R(a + cos(q) * r - 1, b + sin(q) * r - 1, 3, 3, gold);
        R(261 - cos(q) * 10, 61 - sin(q) * 10, 3, 3, rust);
      }
      if (s.gear < 0 && drag?.type != 'belt') {
        L(256, 120, 261, 125, gold);
        L(266, 120, 261, 125, gold);
      }
      if (s.clack) mark(a, b, ivory);
    }
    if (s.doors < 1) {
      let offset = Math.round(s.doors * 82);
      B(214, 101 + offset, 100, 72, steel);
      for (let j = 0; j < 6; j++) B(222, 108 + offset + 9 * j, 84, 8, shadow);
      for (let a of [220, 306]) {
        bolt(a, 106 + offset);
        bolt(a, 167 + offset);
      }
      let n = c.g[4];
      for (let i = 0; i < n; i++) {
        let a = 264 + (i - (n - 1) / 2) * 10;
        O(a, 137 + offset, 4, black);
        O(a, 137 + offset, 2, i < s.cycles ? mint : s.pulse > 0.5 ? rust : steel);
      }
    }
    jar(t, m, swell, move);
    B(308, 13, 11, 81, shadow);
    R(311, 17, 5, 72, black);
    let height = Math.round((net.stock / buffer()) * 71);
    R(311, 89 - height, 5, height, breath);
    if (net.use > 0) R(312, 17 + ((s.fly * 14) % 69), 2, 4, ivory);
    O(313, 100, 4, black);
    O(313, 100, 2, net.use > 0 ? mint : net.stock > 0 ? gold : blood);
    if (net.flash > 0 && net.autonomous) {
      T(157, 153 - Math.floor((1 - net.flash) * 10), '+' + Math.floor(net.beat), mint);
    }
    if (w) {
      for (let i = 0; i < 9; i++) {
        let from = i * 39 + 8,
          v = min(1, w * 0.35);
        L(from, 197, from - 13, 197 - v * (13 + (i % 4) * 6), black, 6);
        L(from - 13, 197 - v * (13 + (i % 4) * 6), from + 8, 197 - v * (37 + (i % 3) * 15), black, 4);
      }
      if (w > 2.45) {
        let z = min(1, (w - 2.45) * 1.5);
        R(0, 0, 320, 198, 'rgba(4,4,7,' + z + ')');
        if (z >= 1) {
          for (let a of [128, 188]) {
            let eye = Math.round(5 * min(1, (w - 3.1) * 2));
            O(a, 92, 16, ivory, eye);
            O(a + 3, 92, 3, black, eye);
          }
        }
      }
    }
  }
  function jar(t, m, b, move) {
    B(101, 12, 112, 171, steel);
    B(106, 18, 102, 157, shadow);
    R(110, 22, 94, 149, '#0c191b');
    for (let n = 0; n < 21; n++) {
      let a = 112 + ((n * 7) % 90);
      R(a, 22, 1, 148, '#102326');
      let y = 162 - ((n * 31 + t * (3 + (n % 5))) % 135);
      R(a, y, 1, 2, '#3b5e5c');
    }
    let cy = 89 + Math.round(move * 3);
    for (let j of [-1, 1]) {
      let a = 156 + j * 21;
      for (let i = 0; i < 5; i++) {
        let y = cy + 19,
          xx = a;
        for (let k = 0; k < 57; k++) {
          let u = a + j * (i - 2) * k * 0.18 + sin(k * 0.15 + i + t) * k * 0.13;
          R(u, y + k, 2, 2, i % 2 ? blood : '#704436');
        }
      }
      tube(156, 39, 156 + j * 19, 61);
      for (let i = -32 - b; i < 33 + b; i++) {
        let wid = Math.ceil((11 + b + (i + 34) * 0.092) * Math.sqrt(max(0, 1 - (i / (33 + b)) ** 2)));
        let xx = a + j * min(5, Math.round((i + 30) / 11));
        R(xx - wid, cy + i, wid * 2, 1, '#4e2023');
        if (wid > 3) R(xx - wid + 2, cy + i, wid * 2 - 4, 1, m > 0.38 ? '#a23c33' : '#78332e');
        if (wid > 7) {
          R(xx - wid + 4, cy + i, 3, 1, '#d66847');
          if (i % 7 == 0) R(xx - wid + 3, cy + i, wid * 2 - 6, 1, '#662126');
        }
      }
      for (let i = 0; i < 5; i++) {
        let yy = cy - 24 + 11 * i;
        L(a - j * 6, yy, a + j * (8 + b), yy + 6, '#49212b', 2);
        L(a + j * 4, yy + 4, a + j * 10, yy - 3, rust);
      }
    }
    B(149, 20, 16, 45, rust);
    for (let i = 0; i < 6; i++) B(147, 23 + i * 6, 20, 6, '#776858');
    O(157, cy, 15, black, 21);
    O(157, cy, 13, blood, 19);
    let eye = 0;
    O(157, cy, 13, black, eye + 2);
    if (eye) {
      O(157, cy, 12, ivory, eye);
      let xx = 157 + Math.round(max(-5, min(5, (s.look[0] - 157) / 22)));
      O(xx, cy, 4, black, eye);
      R(xx - 1, cy - 3, 2, 2, ivory);
    }
    for (let a of [113, 117, 199]) R(a, 26, 2, 137, '#ccfffd17');
    B(96, 10, 122, 13);
    B(96, 166, 122, 17);
    for (let a of [103, 210]) {
      bolt(a, 16);
      bolt(a, 174);
    }
    for (let n = 0; n < c.g[5]; n++) {
      let xx = 157 + (n - (c.g[5] - 1) / 2) * 11;
      O(xx, 174, 5, black);
      O(xx, 174, 3, n < s.chain ? mint : s.gear >= 0 && s.pulse > 0.46 ? rust : steel);
    }
  }

  if (lung) {
    base = copy(lungBase);
    c = copy(base);
    labels = { g: lungNames };
    titles = { g: 'Soufflerie' };
    help = 'Réglages propres au troisième niveau. Appliquer et repartir remet la machine au repos.';
    lungBind();
  } else if (mixing) {
    base = { g: [12, 5, 3, 1, 2, 3, 8, 2, 1.35, 0.29, 5, 0.75] };
    c = copy(base);
    labels = {
      g: [
        'Unités par tiers',
        'Vanne ouverte',
        'Vanne réduite',
        'Dérivation A',
        'Dérivation B',
        'Dérivation C',
        'Débit du balancier',
        'Réduction par cran',
        'Vidange (s)',
        'Vitesse de remplissage',
        'Convoyeur (px/radian)',
        'Temps de retrait des verrous (s)',
      ],
    };
    titles = { g: 'Circuit continu' };
    help =
      'La capacité totale vaut trois fois la cible. Les débits doivent avoir au moins une valeur commune. Modifier la capacité relance la machine.';
    mixBind();
  }

  reset();
  function run(dt) {
    if (id === 0) advanceGate(s, dt);
    if (mode != 'run') return;
    if (id === 0) {
      let remain = dt * c.g[12];
      while (remain > 0 && mode == 'run') {
        tick(min(0.03, remain));
        remain -= 0.03;
      }
    } else if (id === 1) mixTick(dt);
    else {
      let live = s.air > 0 || s.kick > 0 || s.speed > 0.01 || s.hand > 0;
      let dose = live ? min(net.stock, limit(2) * dt) : 0;
      net.use = dose / dt;
      net.stock = max(0, net.stock - dose);
      if (dose > 0) {
        net.digest = min(limit(2) * c.g[0] * 1.05, net.digest + dose);
        lungTick(dt * min(1, dose / dt));
      } else if (!live) {
        s.time += dt;
        if (drag?.type != 'pump') s.down = max(0, s.down - dt * 3);
        s.blink = max(0, s.blink - dt);
        s.speed = 0;
        net.digest = 0;
      } else {
        s.pulse = 0;
        s.jet = 0;
        s.leak = 0;
      }
    }
  }
  function powerTap(t) {
    if (id === 2 || !grown() || tray) return;
    let o = limbs(),
      pal = id ? green : amber,
      offset = drag?.k === 80 ? drag.pos : Number(o.feed[id]);
    B(111, 102, 70, 30, shadow);
    B(113, 104, 23, 26, pal[0], pal[2]);
    T(125, 120, id ? 'VII' : 'VIII', pal[2]);
    R(138, 114, 39, 6, black);
    R(141, 116, 32 * offset, 2, pal[2]);
    for (let i = 0; i < 3; i++) R(145 + i * 10, 107, 2, 4, offset > i / 3 ? pal[2] : rim);
    B(137 + offset * 28, 108, 13, 19, pal[1], ivory);
    R(141 + offset * 28, 112, 4, 10, black);
    O(176, 106, 2, o.power[id] > 0 ? mint : sin(t * 5) > 0 ? gold : rust);
  }
  function tapStart(e, a, b) {
    if (id === 2 || !grown() || tray || a < 109 || a > 182 || b < 101 || b > 133) return false;
    cv.setPointerCapture(e.pointerId);
    let start = Number(limbs().feed[id]);
    drag = { k: 80, a, b, start, pos: start, id: e.pointerId, link: a <= 135 };
    clank(137);
    return true;
  }
  function tapEnd(e) {
    let d = drag,
      [a, b] = point(e);
    release();
    if (e.type !== 'pointerup') return;
    if (d.link && Math.hypot(a - d.a, b - d.b) < 9) {
      backToOrgan(id);
      return;
    }
    let o = limbs();
    o.feed[id] = d.start ? a - d.a >= -12 : a - d.a > 12;
    clank(o.feed[id] ? 320 : 142, 0.31);
    dirty = true;
    write();
  }

  function paint(ts, showMiner = true) {
    now = s.off ? 0 : ts;
    if (lung) lungDraw();
    else if (mixing) mixDraw();
    else draw();
    powerTap(ts / 1000);
    if (id === 0 && showMiner && !tray) drawCollectorMiner(x, ts / 1000);
    if ((awake(id) || net.rear?.banked.includes(id)) && !(id === 0 && tray))
      iris(x, id, id === 2 ? 14 : 16, ts / 1000);
    if (ac) {
      master.gain.setTargetAtTime(
        !paused && active === id && mode == 'run' && sound ? 0.115 : 0,
        ac.currentTime,
        0.045,
      );
      let amount = lung
        ? 0.055 + 0.9 * s.leak + 0.26 * s.jet
        : mixing
          ? s.flush
            ? 0.85
            : throughput() * 0.022
          : pos(0) * 0.62 +
            pos(1) * 0.92 +
            pos(2) * 0.24 +
            s.v[1] * 0.001 +
            (s.time - s.bang < 0.5 ? 0.7 : 0);
      noise.gain.setTargetAtTime(min(0.86, amount), ac.currentTime, 0.06);
      drone.frequency.value = lung
        ? 29 + s.air * 0.09 + s.pulse * 5
        : mixing
          ? 31 + 22 * s.rpm + (16 * volume()) / cap()
          : 38 + sin(now / 900) + s.stage * 2 + (s.fast ? 11 : 0);
    }
  }
  function test() {
    reset();
    if (id === 0) {
      s.off = false;
      mode = 'run';
      s.wax = 0;
      s.clutch = s.hook = s.blown = true;
      for (let i = 0; i < 3; i++) if (part(i)) install(i);
    } else if (id === 1) {
      s.loose = true;
      s.pin = s.lift = s.fall = s.track = 1;
      for (let j = 0; j <= 4; j++)
        for (let k = 0; k < 4; k++)
          for (let mask = 1; mask < 8; mask++) {
            s.turn = j;
            s.weight = k;
            s.route = [1, 2, 4].map((b) => !!(mask & b));
            if (new Set(flows()).size == 1) {
              circulation(cap() / throughput() + 0.1);
              return;
            }
          }
    }
  }
  return {
    autoTest() {
      s.off = false;
      mode = 'run';
      s.found = [true, true, true];
      s.v = [78, 78, 78];
      s.wax = 0;
      s.blown = true;
      s.wind = 2 * pi;
    },
    waterTest() {
      s.off = false;
      mode = 'run';
      s.found[0] = true;
      s.v[0] = 78;
      s.wax = 0;
    },
    dismiss() {
      if (id === 0 && tray) {
        release();
        closeTray();
        return true;
      }
      return false;
    },
    nominal() {
      return (flows().reduce((a, b) => a + b) * c.g[9] * net.input) / 8;
    },
    ding() {
      chime(id);
    },
    run,
    paint,
    cv,
    release,
    reset,
    rate,
    complete,
    test,
    keyDown,
    keyUp,
    apply,
    addPart,
    renderEditor,
    save,
    restore,
    download,
    importFile,
    edit: startDev,
    base,
    valid,
    tapStart,
    tapMove(e) {
      if (drag?.k !== 80) return false;
      drag.pos = max(0, min(1, drag.start + (point(e)[0] - drag.a) / 28));
      return true;
    },
    feedEnd(e) {
      if (drag?.k !== 80) return false;
      tapEnd(e);
      return true;
    },
    get covered() {
      return id === 0 && tray;
    },
    get config() {
      return c;
    },
    get draft() {
      return draft;
    },
    set draft(v) {
      draft = v;
    },
    get mode() {
      return mode;
    },
    get state() {
      return s;
    },
    load(data) {
      if (data && valid(data.c)) {
        c = data.c;
        s = data.s;
        mode = data.mode;
        if (id === 0) {
          s.off = mode === 'ready';
          s.vent ??= s.off ? 2.12 : 0;
          s.door ??= Number(s.off);
        }
      }
    },
    get stash() {
      return { s, c, mode };
    },
    get dragging() {
      return !!drag;
    },
    setSound(v) {
      audioOn = v;
      if (ac) master.gain.setTargetAtTime(0, ac.currentTime, 0.02);
    },
    activate() {
      audio();
      hover = -1;
    },
  };
}
