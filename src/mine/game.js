// III · Les Entrailles. Only excavated cells and inventory need saving.
const pitW = 76,
  pitH = 107,
  pitFloor = 103;
const oreNames = ['Bois', 'Fibre', 'Pierre', 'Résine', 'Cristal', 'Cuivre'];
const oreColors = ['#cb844d', '#b2d470', '#adb0bb', '#ffad3d', '#59eee2', '#f4774c'];
const toolsIII = [
  [
    'Pioche',
    'Brise la roche',
    [
      [0, 3],
      [2, 4],
    ],
  ],
  [
    'Corde',
    'Maintenir saut pour remonter',
    [
      [1, 4],
      [0, 2],
    ],
  ],
  [
    'Lanterne',
    'Éclaire les profondeurs',
    [
      [3, 3],
      [4, 3],
    ],
  ],
  [
    'Foreuse',
    'Traverse les os et le métal',
    [
      [5, 5],
      [4, 2],
      [3, 2],
    ],
  ],
];
let digHand = null,
  bench = false,
  sparksIII = [],
  pitCam = [0, 0],
  mineCache;
const underground = () => !!net?.mine?.inside;
function pitHash(x, y) {
  let a = Math.imul(x + 783, 354637) + Math.imul(y + 384, 785369);
  a = Math.imul(a ^ (a >>> 13), 19349663);
  return (a ^ (a >>> 16)) >>> 0;
}
function geology(x, y) {
  if (x < 1 || x >= pitW - 1 || y >= pitFloor) return 12;
  if (y < 7 || y >= 69) return 0;
  if (y === 68) return 11;
  if (y >= 61) return y % 5 === 1 ? 10 : 11;
  if (y === 41 || y === 42 || y === 57) return y < 50 ? 13 : 10;
  if (y === 21 || y === 22) return 9;
  // Galleries cut across the strata. Veins are independent of frame rate and mining order.
  if (
    [
      [16, 15, 7, 3],
      [52, 13, 9, 3],
      [30, 30, 10, 4],
      [57, 36, 9, 4],
      [19, 49, 10, 4],
      [47, 51, 13, 5],
    ].some(([u, v, a, b]) => ((x - u) / a) ** 2 + ((y - v) / b) ** 2 < 1)
  )
    return 0;
  let q = pitHash(x, y),
    k = pitHash(Math.floor(x / 3), Math.floor(y / 2)) % 13;
  if (y < 21) {
    if (y === 7) return 7;
    if (x % 15 === 4 || x % 15 === 5) return 1;
    if (x % 15 === 10 || x % 15 === 11) return 2;
    if (y >= 13 && y < 16) return 3;
    return k < 3 ? k + 1 : q % 11 === 1 ? 4 : 7;
  }
  if (y < 41) {
    if (x % 19 === 7 || x % 19 === 8) return 5;
    if (x % 19 === 13 || x % 19 === 14) return 4;
    return k < 3 ? 4 : k < 6 ? 5 : q % 12 === 1 ? 6 : 9;
  }
  if (x % 16 === 4 || x % 16 === 5) return 6;
  return k < 4 ? 6 : k === 7 ? 4 : k === 8 ? 5 : 8;
}
function cellIII(x, y) {
  if (x < 1 || x >= pitW - 1 || y >= pitFloor) return 12;
  if (y < 0) return 0;
  return net.mine.holes[y * pitW + x] ? 0 : mineCache[y * pitW + x];
}
function enterMine() {
  net.mine ??= { holes: {}, bag: [0, 0, 0, 0, 0, 0], gear: 0, x: 304, y: 56 };
  delete ending().walker;
  net.mine.inside = true;
  clearHands();
  hero = null;
  bench = false;
  sparksIII = [];
  clank(77, 0.56);
  write();
}
function toForest() {
  net.mine.inside = false;
  clearHands();
  hero = null;
  bench = false;
  Object.assign(ending(), { x: 1350, y: 171 });
  write();
}
function mineTip(txt) {
  if (hero) {
    hero.note = txt;
    hero.until = worldClock + 2;
  }
}
function mineRecipe(i) {
  let m = net.mine,
    recipe = toolsIII[i];
  if (m.gear & (1 << i)) return;
  if (i === 3 && (m.gear & 7) !== 7) {
    mineTip('Pioche + corde + lanterne');
    clank(63);
    return;
  }
  if (!recipe[2].every(([id, n]) => m.bag[id] >= n)) {
    mineTip('Matériaux manquants');
    clank(70);
    return;
  }
  for (let [id, n] of recipe[2]) m.bag[id] -= n;
  m.gear |= 1 << i;
  clank(380 + i * 104, 0.68);
  clank(780 + i * 106, 0.47);
  mineTip(recipe[1]);
  write();
}
function toggleBench() {
  bench = !bench;
  clearHands();
  clank(173, 0.22);
  if (hero) hero.until = 0;
}
function mineInput(e, x, y) {
  let id = e.pointerId;
  if (e.type === 'pointerup' || e.type === 'pointercancel') {
    pads.delete(id);
    if (digHand?.id === id) digHand = null;
    return;
  }
  if (e.type === 'pointermove') {
    if (digHand?.id === id) Object.assign(digHand, { x, y });
    return;
  }
  if (e.type !== 'pointerdown') return;
  world.setPointerCapture(id);
  showPads = e.pointerType !== 'mouse';
  if (y < 29 && x >= 240) {
    toggleBench();
    return;
  }
  if (bench) {
    if (y >= 43 && y < 163 && x > 18 && x < 302) mineRecipe(Math.floor((y - 43) / 30));
    else toggleBench();
    return;
  }
  if (y < 29 && x < 66) {
    toForest();
    return;
  }
  if (showPads && y >= 150 && (x < 103 || x > 217)) {
    pads.set(id, x < 51 ? 'left' : x < 103 ? 'right' : x < 270 ? 'dig' : 'jump');
    return;
  }
  // A second finger can turn a hold into a pinch before the first block breaks.
  digHand = { id, x, y, start: worldClock + (e.pointerType === 'touch' ? 0.12 : 0) };
}
function mineKey(e, down) {
  const k = {
    KeyA: 'left',
    KeyQ: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
    KeyW: 'jump',
    KeyZ: 'jump',
    ArrowUp: 'jump',
    Space: 'jump',
    KeyE: 'dig',
    ArrowDown: 'dig',
    KeyC: 'bench',
    Escape: 'esc',
    Digit1: '1',
    Digit2: '2',
    Digit3: '3',
    Digit4: '4',
  }[e.code];
  if (!k) return false;
  e.preventDefault();
  if (!down) {
    forestKeys.delete(k);
    return true;
  }
  if (e.repeat) return true;
  showPads = false;
  if (k === 'bench' || (k === 'esc' && bench)) toggleBench();
  else if (k === 'esc') toForest();
  else if (bench) {
    if (+k) mineRecipe(+k - 1);
  } else forestKeys.add(k);
  return true;
}
function digIII(h, m, dx, dy) {
  let l = Math.hypot(dx, dy) || 1,
    ux = dx / l,
    uy = dy / l;
  let horizontal = Math.abs(dx) > Math.abs(dy) * 1.3;
  if (!dx && !dy) {
    ux = 0;
    uy = 1;
  }
  let target,
    lock = '';
  for (let d = 3; d < 47 && !target; d += 2) {
    let x = Math.floor((h.x + d * ux) / 8),
      y = Math.floor((h.y - 10 + d * uy) / 8);
    let rows = horizontal
      ? [Math.floor((h.y - 1) / 8), Math.floor((h.y - 9) / 8), Math.floor((h.y - 17) / 8)]
      : [y];
    let cols = horizontal
      ? [x]
      : [Math.floor((h.x - 4 + d * ux) / 8), Math.floor((h.x + 4 + d * ux) / 8)];
    for (let Y of rows)
      for (let X of cols) {
        let k = cellIII(X, Y);
        if (!k) continue;
        target = [X, Y, k];
        break;
      }
  }
  if (!target) return;
  let [x, y, k] = target;
  if (k === 12) lock = 'Paroi scellée';
  else if (k === 9 && !(m.gear & 1)) lock = 'Roche · pioche';
  else if (k === 13) lock = m.gear & 4 ? '' : 'Obscurité · lanterne';
  else if (k >= 10 && !(m.gear & 8)) lock = 'Paroi · foreuse';

  h.hit = [x, y, worldClock, !!lock];
  if (lock) {
    mineTip(lock);
    h.delay = 0.35;
    clank(66, 0.14);
    return;
  }
  h.delay = m.gear & 8 ? 0.062 : m.gear & 1 ? 0.095 : 0.135;
  m.holes[y * pitW + x] = 1;
  if (k <= 6) {
    m.bag[k - 1]++;
    h.found = k;
    h.foundAt = worldClock;
  }
  clank(k <= 6 ? 282 + k * 55 : 128, 0.085);
  for (let j = 0; j < 5; j++)
    sparksIII.push([
      x * 8 + 4,
      y * 8,
      Math.random() * 65 - 32,
      -Math.random() * 60 - 8,
      worldClock,
      oreColors[k - 1] || '#b8947d',
    ]);
}
// Pressure holds the bulkhead shut. It vents when the collector stops.
function bulkhead(h, dt) {
  let stopped = group[0].state.off;
  if (!stopped) {
    h.vent = 0;
    h.door = 0;
    if (h.x > 524 && h.y > 704) {
      h.x = 524;
      h.vx = 0;
    }
    return;
  }
  if (h.y < 560) return;
  h.vent = Math.min(2.4, (h.vent || 0) + dt);
  let gap = smoothHull((h.vent - 0.56) / 1.56);
  if (!h.door && gap > 0) clank(152, 0.68);
  if (h.door < 1 && gap === 1) clank(62, 1.14);
  h.door = gap;
}
function prepareTerrain() {
  if (!mineCache)
    mineCache = Array.from({ length: pitW * pitH }, (_, i) => geology(i % pitW, Math.floor(i / pitW)));
}
function mineStep(dt) {
  let m = net.mine;
  prepareTerrain();
  let h = (hero ??= {
    x: m.x,
    y: m.y,
    vx: 0,
    vy: 0,
    face: 1,
    ground: false,
    delay: 0,
    buffer: 0,
    ledge: 0,
  });
  if (bench) return;
  bulkhead(h, dt);
  let down = (k) => forestKeys.has(k) || [...pads.values()].includes(k);
  let dir = Number(down('right')) - Number(down('left'));
  if (dir) h.face = dir;
  if (down('jump') && !h.jump) h.buffer = 0.14;
  h.jump = down('jump');
  h.buffer -= dt;
  h.ledge -= dt;
  h.delay -= dt;
  if (h.buffer > 0 && h.ledge > 0) {
    h.vy = -157;
    h.buffer = h.ledge = 0;
    clank(318, 0.12);
  }
  h.climb = h.jump && !!(m.gear & 2);
  if (h.climb) h.vy = -93;
  else h.vy = Math.min(170, h.vy + dt * 462);
  h.vx += (dir * 81 - h.vx) * Math.min(1, dt * 22);
  if (h.delay <= 0) {
    if (digHand && worldClock >= digHand.start)
      digIII(h, m, digHand.x + pitCam[0] - h.x, digHand.y + pitCam[1] - h.y + 10);
    else if (down('dig')) digIII(h, m, dir, dir ? 0 : 1);
  }
  function solid(x, y) {
    for (let X = Math.floor((x - 4) / 8); X <= Math.floor((x + 3.99) / 8); X++)
      for (let Y = Math.floor((y - 20) / 8); Y <= Math.floor((y - 0.01) / 8); Y++)
        if (cellIII(X, Y)) return true;
    return false;
  }
  let nx = h.x + h.vx * dt;
  if (nx > 524 && h.y > 704 && h.y - 20 < 824 - 80 * h.door) {
    if (h.x <= 524 && h.vx > 0 && (!h.knock || worldClock - h.knock > 0.8)) {
      h.knock = worldClock;
      clank(97, 0.38);
      clank(246, 0.2);
    }
    nx = 524;
    h.vx = 0;
  }
  if (!solid(nx, h.y)) h.x = nx;
  else if (h.ground && !solid(nx, h.y - 8)) {
    h.x = nx;
    h.y -= 8;
  } else h.vx = 0;
  let ny = Math.max(22, h.y + h.vy * dt);
  h.ground = false;
  if (h.x > 524 && h.y >= 764 && ny < 764) {
    h.y = 764;
    h.vy = 0;
  } else if (h.x > 524 && h.y <= 704 && ny >= 704) {
    h.y = 704;
    h.vy = 0;
    h.ground = true;
    h.ledge = 0.1;
  } else if (!solid(h.x, ny)) h.y = ny;
  else {
    if (h.vy > 0) {
      h.ground = true;
      h.ledge = 0.1;
      h.y = Math.floor((ny - 0.01) / 8) * 8;
    }
    h.vy = 0;
  }
  m.x = h.x;
  m.y = h.y;
  if (h.x > 568 && h.y >= 816 && h.door === 1 && !m.crossed) {
    m.crossed = true;
    clank(313, 1.3);
    clank(469, 1.9);
    write();
  }
  if (h.y >= 579 && !m.reached) {
    m.reached = true;
    clank(47, 1.8);
    write();
  }
  if (h.y > 560 && !group[0].state.off) {
    group[0].run(dt);
    let beat = Math.floor(group[0].state.phase / 3);
    if (h.beat !== beat) {
      h.beat = beat;
      clank(72, 0.43);
    }
  }
}
