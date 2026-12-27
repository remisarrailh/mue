function scene(p, dt) {
  p.save();
  let a = lens.anim;
  if (a && !paused) {
    a.t += dt;
    let u = Math.min(1, a.t / a.d);
    u = u * u * (3 - 2 * u);
    lens.x = a.x + (a.end - a.x) * u;
    lens.y = a.y + (a.endY - a.y) * u;
    lens.z = a.z + (a.scale - a.z) * u;
    if (u === 1) lens.anim = null;
  }
  if (lens.z < 1) {
    p.fillStyle = '#08090c';
    p.fillRect(0, 0, 960, 594);
    for (let i = 0; i < 18; i++) {
      let x = i * 59;
      p.fillStyle = '#111218';
      p.fillRect(x, 0, 9, 594);
      for (let j = 0; j < 93; j++) {
        let y = Math.round(Math.sin((j * Math.PI) / 92) * (18 + ((i * 13) % 65)));
        p.fillStyle = i % 2 ? '#19171b' : '#242024';
        p.fillRect(x + j, 297 - 297 * lens.z - y - 10, 2, 4);
        p.fillRect(x + j, 297 + 297 * lens.z + y + 4, 2, 5);
      }
    }
    for (let y of [297 - 297 * lens.z - 7, 297 + 297 * lens.z]) {
      p.fillStyle = '#382f2b';
      p.fillRect(0, y, 960, 6);
      p.fillStyle = '#766354';
      p.fillRect(0, y, 960, 1);
      for (let i = 0; i < 960; i += 16) {
        p.fillStyle = '#141419';
        p.fillRect(i, y + 2, 9, 3);
      }
    }
  }
  p.translate(480, 297);
  p.scale(lens.z, lens.z);
  p.translate(-lens.x, -(lens.y ?? 297));
}
function matrixMold(f) {
  if (!f.molds.length) {
    function shuffleThree() {
      const values = [0, 1, 2];
      for (let i = 2; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [values[i], values[j]] = [values[j], values[i]];
      }
      return values;
    }
    const tops = shuffleThree();
    const colors = shuffleThree();
    const pressures = shuffleThree();
    const offset = 1 + Math.floor(Math.random() * 2);
    f.molds = tops.map((top, i) => [top, tops[(i + offset) % 3], colors[i], pressures[i] + 1]);
  }
  return f.molds[f.locks < 3 ? f.locks : f.steps % 3];
}
const spineX = (i) => 140 + 60 * i;
function nerves() {
  const n = (forge().nerve ??= {
    nodes: [0, 1, 2, 3, 1, 0, 2, 1, 3, 0, 1, 2].map((turn, i) => ({
      turn,
      target: (turn + 1 + Math.floor(Math.random() * 3)) % 4,
      legOffset: (Math.random() < 0.5 ? -1 : 1) * (18 + Math.floor(Math.random() * 15)),
      pin: false,
      open: i === 0,
      gap: i === 0 ? 1 : 0,
      lock: 0,
      rot: turn,
      hit: 0,
      fault: 0,
    })),
    signals: [],
    alive: false,
    wake: 0,
    time: 0,
  });
  if (!n.legLocks) {
    const screw = Math.floor(Math.random() * n.nodes.length);
    const other = Math.floor(Math.random() * (n.nodes.length - 1));
    n.legLocks = { driver: screw, poker: other >= screw ? other + 1 : other };
  }
  if (n.legLocks.tape == null) {
    const choices = n.nodes.map((_, i) => i)
      .filter((i) => i !== n.legLocks.driver && i !== n.legLocks.poker);
    n.legLocks.tape = choices[Math.floor(Math.random() * choices.length)];
  }
  return n;
}
function spineY(n, i) {
  let node = n.nodes[i],
    q = n.wake;
  return (
    295 -
    Math.round(q * 32 * Math.sin(((i + 1) * Math.PI) / 13)) +
    Math.round(
      (2 + node.hit * 7 + q * 7) * Math.sin(n.time * 3 - i * 0.66) +
        node.fault * 6 * Math.sin(n.time * 44),
    )
  );
}
function spineLegBase(i) {
  return 105 + Math.round(Math.sin((i + 1) * 0.233) * 62);
}
function spineLegOffset(v) {
  return v.legOffset || 0;
}
function spineLegLock(n, i) {
  if (n.legLocks.driver === i) return 'driver';
  if (n.legLocks.poker === i) return 'poker';
  if (n.legLocks.tape === i) return 'tape';
  return null;
}
function releaseSpineLeg(e, tool) {
  if (!wide || lens.target !== 2 || lens.anim || paused || net.forge?.bones !== 12 || !net.tools[tool]) return;
  const n = nerves(), i = n.legLocks[tool], v = n.nodes[i];
  const [a, b] = pointerHall(e);
  const y = spineY(n, i) - spineLegBase(i) - 32 * v.gap + spineLegOffset(v);
  if (n.alive || !v.open || v.legReleasedAt != null || Math.hypot(a - 1920 - spineX(i), b - y) > 30) return;
  v.legReleasedAt = n.time;
  if (tool === 'tape') {
    delete v.legSlipAt;
    clank(210, .17);
  } else clank(tool === 'driver' ? 328 : 94, tool === 'driver' ? .25 : .42);
  dirty = true;
  write();
}
function spineAligned(v) {
  return ((v.turn % 4) + 4) % 4 === v.target;
}
function spineOK(v) {
  return v.open && spineAligned(v) && v.pin && spineLegOffset(v) === 0 && v.legSlipAt == null;
}
function nerveTick(dt) {
  let n = nerves(),
    audible = wide && lens.target === 2 && !fly;
  n.time += dt;
  if (n.clothFallAt != null && !n.clothZoomed && n.time - n.clothFallAt >= 1.65) {
    if (wide && lens.target === 2) look(-1);
    if (lens.target !== 2) n.clothZoomed = true;
  }
  if (n.alive) n.wake = Math.min(1, n.wake + dt * 0.72);
  for (let v of n.nodes) {
    if (v.legSlipAt != null && n.time >= v.legSlipAt) {
      const progress = Math.min(1, (n.time - v.legSlipAt) / .48);
      if (!v.legOffset && audible) clank(86, .32);
      v.legOffset = 30 * progress ** 2 + 2 * Math.sin(progress * Math.PI * 5);
      if (progress === 1) {
        v.legOffset = 30;
        delete v.legSlipAt;
        if (audible) clank(154, .16);
      }
    }
    v.gap += (+v.open - v.gap) * (1 - Math.exp(-dt * 13));
    v.lock += (+v.pin - v.lock) * (1 - Math.exp(-dt * 20));
    v.rot += (v.turn - v.rot) * (1 - Math.exp(-dt * 18));
    v.hit = Math.max(0, v.hit - dt * 1.6);
    v.fault = Math.max(0, v.fault - dt * 1.35);
  }
  for (let w of n.signals) {
    w.x += dt * 6.2;
    while (w.next < 12 && w.x >= w.next) {
      let i = w.next++,
        v = n.nodes[i];
      if (!spineOK(v)) {
        v.fault = 1;
        w.dead = true;
        if (audible) clank(64, 0.27);
        break;
      }
      v.hit = 1;
      if (audible) score(4, i);
    }
    if (!w.dead && w.x >= 12) {
      w.dead = true;
      if (!n.alive && n.nodes.every(spineOK)) {
        n.alive = true;
        n.clothFallAt = n.time;
        for (let v of n.nodes) {
          v.hit = 1;
          v.pin = true;
        }
        if (audible) {
          clank(88, 1.3);
          score(3, 0);
        }
        dirty = true;
        write();
      }
    }
  }
  n.signals = n.signals.filter((w) => !w.dead);
}
function spineHit(a, b, touch = false) {
  if (net.forge?.bones !== 12) return '';
  let n = nerves(),
    i = Math.round((a - 2060) / 60);
  if (n.alive || i < 0 || i > 11) return '';
  let v = n.nodes[i],
    y = b - spineY(n, i);
  if (!v.open && Math.abs(y) < (touch ? 155 : 125)) return (y < 0 ? 'ribU' : 'ribD') + i;
  if (!v.open) return '';
  const side = y < 0 ? -1 : 1;
  const tip = side * (spineLegBase(i) + 32 * v.gap + side * spineLegOffset(v));
  const guide = side * (spineLegBase(i) + 32 * v.gap);
  const reach = touch ? 39 : 22;
  const lock = spineLegLock(n, i);
  if (Math.abs(y) >= 104 && (Math.abs(y - tip) <= reach ||
      (touch && Math.abs(y - guide) <= 23))) {
    if (lock === 'driver' && v.legReleasedAt == null) return '';
    if (lock === 'poker' && v.legReleasedAt == null) return 'jamU' + i;
    if (v.legSlipAt != null) return '';
    return (side < 0 ? 'legU' : 'legD') + i;
  }
  if (y > (touch ? 26 : 34) && y < (touch ? 146 : 118)) return 'stop' + i;
  if (Math.abs(y) < (touch ? 49 : 34)) return 'gear' + i;
  return '';
}
function spineGrip(d) {
  let i = Number(d.part.slice(4)),
    x = 1920 + spineX(i),
    y = spineY(nerves(), i);
  if (d.part.startsWith('jam')) {
    nerves().nodes[i].jamAt = nerves().time;
    clank(102, .26);
  }
  d.j = i;
  d.cx = x;
  d.cy = y;
  d.angle = Math.atan2(d.b - y, d.a - x);
  d.spin = 0;
  d.legStart = spineLegOffset(nerves().nodes[i]);
  d.center = Math.hypot(d.a - x, d.b - y) < (d.touch ? 21 : 12);
}
function spineMove(d) {
  if (d.part.startsWith('leg')) {
    const offset = Math.max(-34, Math.min(34, d.legStart + d.y - d.b));
    d.legOffset = Math.abs(offset) <= (d.touch ? 11 : 7) ? 0 : offset;
    return;
  }
  if (!d.part.startsWith('gear')) return;
  if (d.center) {
    d.spin = (d.x - d.a) / (d.touch ? 22 : 27);
    return;
  }
  let a = Math.atan2(d.y - d.cy, d.x - d.cx),
    da = a - d.angle;
  d.angle = a;
  if (Math.hypot(d.x - d.cx, d.y - d.cy) > 8)
    d.spin += Math.atan2(Math.sin(da), Math.cos(da)) / (Math.PI / 2);
}
function spineRelease(d, a, b) {
  let n = nerves(),
    i = d.j,
    v = n.nodes[i];
  if (n.alive) return;
  d.x = a;
  d.y = b;
  spineMove(d);
  if (d.part.startsWith('jam')) return;
  if (d.part.startsWith('leg')) {
    v.legOffset = d.legOffset ?? d.legStart;
    if (i === n.legLocks.tape && v.legReleasedAt == null && v.legOffset === 0) {
      v.legSlipAt = n.time + .32;
      clank(205, .18);
    } else {
      delete v.legSlipAt;
      clank(v.legOffset === 0 ? 340 : 128, .22);
    }
  } else if (d.part.startsWith('rib')) {
    if ((b - d.b) * (d.part[3] === 'U' ? -1 : 1) > (d.touch ? 13 : 21)) {
      v.open = true;
      clank(178, 0.38);
    } else {
      v.fault = 0.55;
      clank(74);
    }
  } else if (d.part.startsWith('stop')) {
    if ((b - d.b) * (v.pin ? 1 : -1) > (d.touch ? 9 : 15)) {
      v.pin = !v.pin;
      clank(v.pin ? 328 : 172, 0.22);
    } else clank(82);
  } else if (!v.pin && Math.abs(d.spin) > 0.42) {
    let step = Math.sign(d.spin) * Math.min(4, Math.max(1, Math.round(Math.abs(d.spin))));
    for (let j = i - 1; j <= i + 1; j++) {
      let l = n.nodes[j];
      if (l && !l.pin) l.turn += j === i ? step : -step;
    }
    clank(spineAligned(v) ? 388 : 165, 0.17);
  } else {
    v.fault = 0.5;
    clank(79);
  }
  dirty = true;
  write();
}

function expand(dt) {
  if (!net.h.ready) return;
  let f = forge();
  if (f.boneImpactAt != null && net.age >= f.boneImpactAt) {
    f.boneImpactAt = null;
    if (wide && lens.target !== 0) clank(116, 0.43);
  }
  if (wide && !fly && !grip && location.hash !== '#colonne-chute' && f.seen !== rooms()) {
    f.seen = rooms();
    look(-1, true);
    clank(68, 2);
    score(3, 2);
  }
  f.lit = Math.max(0, f.lit - dt * 0.42);
  f.hit = Math.max(0, f.hit - dt * 2);
  for (let q of f.packets) {
    q.x += dt * 370;
    if (q.x >= 680) {
      if (f.bones === 12) nerves().signals.push({ x: -1, next: 0 });
      f.power = Math.min(90, f.power + q.v);
      f.lit = 1;
    }
  }
  f.packets = f.packets.filter((q) => q.x < 680);
  const mold = matrixMold(f);
  if (f.locks >= 3) {
    f.selection = mold.slice(0, 3);
    f.pressure = mold[3];
  }
  if (f.bones === 12) nerveTick(dt);
  if (!f.turn && f.power >= 6) {
    f.power -= 6;
    f.turn = 0.001;
  }
  if (!f.turn) return;
  let old = f.turn;
  f.turn += dt * (f.locks < 3 ? 0.29 : 0.42);
  f.spin += dt * 2.64;
  if (old < 0.74 && f.turn >= 0.74) {
    const matches = f.selection.every((value, i) => value === mold[i]);
    const ok = matches && f.pressure === mold[3];
    f.impression = { piece: [...f.selection], result: ok ? 'clean' : !matches ? 'mismatch' :
      f.pressure < mold[3] ? 'shallow' : 'cracked' };
    f.hit = 1;
    f.ok = ok;
    clank({ clean: 176, mismatch: 74, shallow: 106, cracked: 425 }[f.impression.result], 0.48);
    if (ok) {
      score(1, f.steps, true);
      if (f.locks < 3) f.locks++;
      else {
        if (f.bones < 12) {
          (f.boneDrops ??= [])[f.bones] = net.age;
          f.boneImpactAt = net.age + 0.78;
          f.bones++;
        }
        const payout = columnOutput(f);
        net.credit += payout;
        net.sum += payout;
      }
    } else if (f.locks < 3) f.locks = 0;
  }
  if (f.turn >= 1) {
    if (f.ok) f.steps++;
    f.turn = 0;
  }
}

function pointerHall(e) {
  let r = world.getBoundingClientRect();
  return [
    (((e.clientX - r.left) * 960) / r.width - 480) / lens.z + lens.x,
    (((e.clientY - r.top) * 594) / r.height - 297) / lens.z + (lens.y ?? 297),
  ];
}
function matrixPressure(y) {
  return Math.max(0, Math.min(3, Math.round((310 - y) / 52)));
}
function roomHit(e) {
  let [a, b] = pointerHall(e);
  if (lens.target < 0 || lens.anim) return '';
  if (lens.target >= 3) return branchHit(a, b);
  if (grown() && lens.target === 2 && Math.abs(a - 2390) < 120 && (b < 56 || b > 561))
    return b < 56 ? 'upBay' : 'downBay';
  if (lens.target === 2) return spineHit(a, b, e.pointerType === 'touch');
  if (lens.target === 1 && forge().locks < 3) {
    if (a >= 1110 && a <= 1530 && b >= 387 && b < 516) return 'mold-key';
    if (a >= 1540 && a <= 1615 && b >= 128 && b <= 338) return 'pressure';
  }
  for (let i = 0; i < 3; i++) if (Math.hypot(a - taps[i][0], b - taps[i][1]) <= 35) return 'v' + i;
  if (net.h.ready && a >= 588 && a <= 743 && b >= 258 && b <= 285) return 'split';
  if (a >= 510 && a < 593 && b >= 116 && b <= 165 && !net.h.bolted) return 'bolt';
  return '';
}
function operate(e) {
  let part = roomHit(e);
  if (!part || paused || devMode || fly || e.button || grip || !wide) return;
  let [a, b] = pointerHall(e);
  grip = { part, a, b, touch: e.pointerType === 'touch', id: e.pointerId, x: a, y: b };
  if (lens.target >= 3) organStart(grip);
  else if (lens.target === 2 && !part.endsWith('Bay')) spineGrip(grip);
  world.setPointerCapture(e.pointerId);
  focus = -1;
  hotPart = part;
  clank(135, 0.09);
}
function releaseValve(e) {
  if (!grip || e.pointerId !== grip.id) return;
  let d = grip,
    h = net.h;
  grip = null;
  clickBlock = performance.now() + 240;
  if (!wide || paused || e.type === 'pointercancel') return;
  let [a, b] = pointerHall(e),
    dx = a - d.a,
    dy = b - d.b;
  if (d.organ) {
    organRelease(d, a, b);
    return;
  }
  if (d.part.endsWith('Bay')) {
    look(d.part === 'upBay' ? 3 : 4);
    return;
  }
  if (d.j != null) {
    spineRelease(d, a, b);
    return;
  }
  if (d.part === 'mold-key') {
    const row = Math.floor((b - 387) / 43);
    const column = Math.floor((a - 1110) / 140);
    if (row >= 0 && row < 3 && column >= 0 && column < 3) {
      forge().selection[row] = column;
      clank(195 + row * 50, 0.18);
    }
  } else if (d.part === 'pressure') {
    forge().pressure = matrixPressure(b);
    clank(240 + forge().pressure * 45, 0.2);
  } else if (d.part === 'split') {
    h.split = Math.max(0, Math.min(1, Math.round((a - 604) / 15) / 8));
    clank(240);
  } else if (d.part === 'bolt') {
    if (h.lift >= 0.98 && (dx < -19 || Math.hypot(dx, dy) < 6)) {
      h.bolted = true;
      h.lift = 1;
      clank(410, 0.56);
      dirty = true;
    } else {
      h.rattle = 0.7;
      clank(70);
    }
  } else {
    let i = +d.part[1],
      v = h.valves[i];
    if (Math.hypot(dx, dy) < 7) v = !v;
    else {
      let [x, y] = taps[i],
        u = a - x,
        z = b - y;
      if (i === 0) v = z > u;
      if (i === 1) v = -u > z;
      if (i === 2) v = u > -z;
    }
    h.valves[i] = v;
    clank(v ? 310 : 175, 0.25);
  }
  dirty = true;
  write();
}
