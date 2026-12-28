const camera = $('camera'),
  sponge = camera.getContext('2d');
const gaze = [],
  eyes = [
    [160, 57],
    [166, 84],
    [157, 89],
    [465, 205],
    [1750, 480],
    [2807, 287],
    [2665, -304],
    [2570, 991],
  ];
function awake(i) {
  if (net.rear?.banked.includes(i)) return false;
  if (i === 0) return net.unlocked[1] && group[0].complete();
  if (i === 1) return net.unlocked[2];
  if (i === 2) return net.autonomous;
  if (i === 3) return net.h.ready;
  if (i === 4) return net.forge?.bones > 0;
  if (i > 5) return grown() && limbs().done[7 - i] && limbs().level[7 - i] > 0.96;
  return !!net.forge?.nerve?.alive;
}
function nearEye(i, a, b) {
  let [u, v] = eyes[i];
  return awake(i) && Math.hypot(a - u, b - v) < (i < 3 ? 22 : 39);
}
function iris(ctx, i, r, t) {
  if (net.rear?.banked.includes(i)) {
    ctx.fillStyle = '#100c12';
    for (let j = -r; j <= r; j++) {
      const h = Math.round(r * 0.7 * (1 - (j / r) ** 2));
      ctx.fillRect(eyes[i][0] + j, eyes[i][1] - h, 1, h * 2 + 1);
    }
    return;
  }
  let [a, b] = eyes[i],
    g = gaze[i] || [a + 22 * Math.sin(t * 0.84), b + 9 * Math.sin(t * 0.57)];
  let dx = g[0] - a,
    dy = g[1] - b,
    d = Math.max(22, Math.hypot(dx, dy));
  let blink = Math.min(1, Math.abs(((t + i * 0.86) % 4.5) - 2.25) * 8),
    h = Math.round(r * 0.62 * blink);
  let cx = Math.round((dx / d) * r * 0.36),
    cy = Math.round((dy / d) * h * 0.24);
  function pixel(x, y, w, l, c) {
    ctx.fillStyle = c;
    ctx.fillRect(a + x, b + y, w, l);
  }
  for (let j = -r; j <= r; j++) {
    let arc = 1 - (j / r) ** 2,
      y = Math.round(h * arc),
      rim = Math.round(r * 0.81 * arc);
    pixel(j, -rim - 1, 1, rim * 2 + 3, '#100d13');
    if (y > 0) {
      pixel(j, -y, 1, 2 * y + 1, '#ffdea4');
      let q = (j - cx) / (r * 0.29);
      if (Math.abs(q) < 1) {
        let span = Math.round(Math.sqrt(1 - q * q) * h * 0.77);
        pixel(j, cy - span, 1, span * 2 + 1, Math.abs(q) < 0.54 ? '#150d13' : '#9e3026');
      }
    }
  }
  if (h > 3) pixel(cx - 2, cy - 3, 2, 2, '#fffada');
  let offset = r + 2 + Math.round(1.5 * Math.sin(t * 4));
  for (let side of [-1, 1]) {
    let x = side * offset;
    pixel(x, -3, 1, 7, '#ffcc6d');
    pixel(x + (side < 0 ? 0 : -2), -4, 3, 1, '#ffcc6d');
    pixel(x + (side < 0 ? 0 : -2), 4, 3, 1, '#ffcc6d');
  }
}
function eyeEvents(o, i) {
  let cv = o.cv;
  function coord(e) {
    let r = cv.getBoundingClientRect();
    return [((e.clientX - r.left) * cv.width) / r.width, ((e.clientY - r.top) * 198) / r.height];
  }
  cv.addEventListener('pointermove', (e) => {
    let p = (gaze[i] = coord(e));
    if (!o.dragging && nearEye(i, ...p) && !o.covered) cv.style.cursor = 'pointer';
    if (o.overTap(...p))
      cv.style.cursor = o.tapLink(p[0]) ? 'pointer' : 'grab';
  });
  cv.addEventListener('pointerleave', () => (gaze[i] = null));
  let down = cv.onpointerdown,
    armed = false,
    move = cv.onpointermove,
    up = cv.onpointerup;
  cv.onpointermove = (e) => {
    if (!o.tapMove(e)) move(e);
  };
  cv.onpointerup = (e) => {
    if (!o.feedEnd(e)) up(e);
  };
  cv.onpointerdown = (e) => {
    if (!o.dragging && o.tapStart(e, ...coord(e))) {
      armed = false;
      return;
    }
    armed = !o.covered && !o.dragging && nearEye(i, ...coord(e));
    if (armed) return;
    down(e);
  };
  cv.addEventListener('click', (e) => {
    if (
      !armed ||
      wide ||
      fly ||
      paused ||
      devMode ||
      active !== i ||
      o.covered ||
      o.dragging ||
      !nearEye(i, ...coord(e))
    )
      return;
    armed = false;
    followEye(i);
  });
}
function hallEye(e) {
  let [x, y] = pointerHall(e);
  for (let i = 3; i < 8; i++) if (nearEye(i, x, y)) return i;
  return -1;
}
const trails = [
  [
    [350, 77],
    [610, 77],
  ],
  [
    [788, 244],
    [788, 476],
    [638, 476],
  ],
  [
    [322, 476],
    [171, 476],
    [171, 300],
    [448, 300],
    [448, 247],
  ],
  [
    [544, 232],
    [571, 232],
    [571, 343],
    [1055, 343],
    [1055, 206],
    [1136, 206],
  ],
  [
    [1750, 507],
    [1750, 541],
    [1982, 541],
    [1982, 292],
    [2026, 292],
  ],
];
const easeEye = (u) => u * u * (3 - 2 * u),
  blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
function followEye(i) {
  if (paused || devMode || fly || grip || lens.anim || !awake(i)) return;
  clank(388, 0.26);
  score(3, i);
  if (i === 2 || i >= 5) return;
  let path = trails[i];
  if (i === 0 && net.h.bolted && net.h.valves[0])
    path = [
      [350, 77],
      [427, 77],
      [427, 154],
      [498, 154],
      [498, 112],
      [555, 112],
      [555, 77],
      [610, 77],
    ];
  if (i === 2 && !net.h.valves[2])
    path = [
      [322, 476],
      [171, 476],
      [171, 300],
    ];
  let start = bounds(wide ? world : current().cv);
  let source = [lens.x, 297, 960 / lens.z];
  if (i < 3) {
    source = [boxes[i][0] + 160, boxes[i][1] + 99, 320];
    select(i + 1);
  } else {
    fitGame();
    lens.target = i - 2;
  }
  let dest =
    i < 2 ? [boxes[i + 1][0] + 160, boxes[i + 1][1] + 99, 320] : [480 + (i - 2) * 960, 297, 960];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (i >= 3) look(i - 2);
    return;
  }
  let length = 0;
  let segments = path.slice(1).map((b, j) => {
    let a = path[j],
      n = Math.hypot(b[0] - a[0], b[1] - a[1]);
    length += n;
    return { a, b, n, end: length };
  });
  fly = {
    route: i,
    start,
    end: bounds(wide ? world : current().cv),
    source,
    dest,
    time: performance.now(),
    length,
    segments,
  };
  camera.hidden = false;
  document.body.classList.add('moving');
}
function ride(time) {
  let { route: i, start, end, source, dest, length, segments } = fly;
  let u = Math.min(1, Math.max(0, (time - fly.time) / (1320 + length * 0.95)));
  let k = easeEye(Math.min(1, Math.max(0, (u - 0.21) / 0.55))),
    at = k * length;
  let seg = segments.find((v) => v.end >= at) || segments.at(-1);
  let [x, y] = blend(seg.a, seg.b, 1 - (seg.end - at) / seg.n);
  let span = i < 3 ? 536 : 1220;
  let view = [x, y, span];
  if (u < 0.28) view = blend(source, view, easeEye(u / 0.28));
  if (u > 0.7) view = blend(view, dest, easeEye((u - 0.7) / 0.3));
  let [left, top, w, h] = blend(start, end, easeEye(u));
  Object.assign(camera.style, { top: top + 'px', left: left + 'px', width: w + 'px', height: h + 'px' });
  sponge.imageSmoothingEnabled = false;
  let [a, b, width] = view;
  if (i >= 3) {
    lens.x = a;
    lens.z = 960 / width;
    drawHall(Math.min(0.1, (time - (fly.last || time)) / 1000));
    fly.last = time;
    sponge.drawImage(world, 0, 0);
  } else {
    let height = (width * 594) / 960;
    a = Math.max(0, Math.min(960 - width, a - width / 2));
    b = Math.max(0, Math.min(594 - height, b - height / 2));
    sponge.drawImage(world, a, b, width, height, 0, 0, 960, 594);
  }
  if (u > 0.16 && u < 0.82) {
    let px = i < 3 ? ((x - a) * 960) / width : 480 + (x - a) * lens.z,
      py = i < 3 ? ((y - b) * 960) / width : 297 + (y - 297) * lens.z;
    let shade = [amber, green, red, red, amber][i];
    for (let r of [9, 6, 3]) {
      sponge.fillStyle = r === 3 ? '#fff8df' : shade[r === 9 ? 1 : 2];
      sponge.fillRect(Math.round(px) - r, Math.round(py) - r, r * 2, r * 2);
    }
  }
  if (u >= 1) {
    camera.hidden = true;
    fly = null;
    document.body.classList.remove('moving');
    dirty = true;
    clank(212, 0.18);
  }
}

function bounds(e) {
  let r = e.getBoundingClientRect();
  return [r.left, r.top, r.width, r.height];
}
function exteriorReady() {
  return unlockedHull() && !unavailable;
}
function stepOut() {
  if (orbit || paused || devMode || fly || grip) return;
  if (!wide) {
    zoom(true);
    return;
  }
  if (lens.target !== -1) look(-1);
  else if (exteriorReady()) openHull();
  else look(0);
}
function canLeaveMachine() {
  if (active === 0) return group[0].solved() && !!net.unlocked[1];
  if (active === 1) return !!net.unlocked[2];
  return net.autonomous || (demo && location.hash !== '#machine3');
}
function canLeaveSolvedPuzzle() {
  if (!wide) {
    if (!canLeaveMachine() || (active === 2 && !net.autonomous)) return false;
    return !grown() || active === 2 || limbs().feed[active];
  }
  if (!net.h.ready) return false;
  if (lens.target === 0) return !!net.h.controlsSolved;
  if (lens.target === -1) return exteriorReady() && !net.exterior;
  if (lens.target === 1) return net.forge?.locks === 3 && net.forge?.boneImpactAt == null;
  if (lens.target === 2) {
    const n = net.forge?.nerve;
    return !!n?.clothTaken && n.clothFallAt != null;
  }
  if (lens.target === 3) {
    const o = limbs();
    return o.done[1] && (!o.done[0] || o.projected);
  }
  if (lens.target === 4) return limbs().done[0];
  return false;
}
function zoom(out, i = active) {
  if (orbit || (out && !wide && !canLeaveMachine())) return;
  if (out && !group[0].solved()) return;
  if (wide && net.h.ready && !paused && !fly && !grip) {
    if (out || i === -1) {
      stepOut();
      return;
    }
    if (lens.target !== 0 || lens.anim) {
      look(0);
      return;
    }
  }
  if (grip || paused || devMode || group.some((m) => m.dragging) || fly) return;
  if (!out && !net.unlocked[i]) {
    message('Cette machine attend son alimentation.', 2);
    return;
  }
  if (!wide && out) lens = { x: 480, z: 1, target: 0 };
  if (wide === out) return;
  fitGame();
  current().dismiss();
  let start = bounds(wide ? world : current().cv);
  if (!out) {
    wide = false;
    select(i);
  }
  current().release();
  wide = out;
  if (out && active === 2 && net.revealHall) {
    net.revealHall = false;
    net.centralReveal = true;
    $('zoomGesture').hidden = true;
    write();
  }
  focus = -1;
  document.body.classList.toggle('wide', wide);
  world.hidden = !wide;
  group.forEach((g, k) => (g.cv.hidden = wide || k !== active));
  $('zoom').textContent = wide ? '＋ Machine' : '− Salle';
  $('station').textContent = wide ? 'SALLE DES MACHINES' : names[active].toUpperCase();
  dirty = true;
  rail();
  drawHall(0);
  let end = bounds(wide ? world : current().cv);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    fly = { start, end, i, out, time: performance.now() };
    camera.hidden = false;
    document.body.classList.add('moving');
    moveCamera(fly.time);
  }
}
function moveCamera(time) {
  if (fly.route !== undefined) return ride(time);
  let { start, end, i, out } = fly;
  let u = Math.min(1, Math.max(0, (time - fly.time) / 490));
  u = u * u * (3 - 2 * u);
  let [left, top, w, h] = start.map((n, j) => n + u * (end[j] - n)),
    z = out ? 1 - u : u,
    [a, b] = boxes[i];
  Object.assign(camera.style, { top: top + 'px', left: left + 'px', width: w + 'px', height: h + 'px' });
  sponge.imageSmoothingEnabled = false;
  sponge.drawImage(world, a * z, b * z, 960 - 640 * z, 594 - 396 * z, 0, 0, 960, 594);
  if (u >= 1) {
    camera.hidden = true;
    fly = null;
    document.body.classList.remove('moving');
  }
}
function which(e) {
  let [a, b] = pointerHall(e);
  return boxes.findIndex(([x, y]) => a >= x - 9 && a <= x + 329 && b >= y - 30 && b <= y + 209);
}
world.onpointerdown = operate;
world.onpointercancel = releaseValve;
world.onpointerup = (e) => {
  if (!grip && e.pointerType === 'touch' && hallEye(e) >= 5 && lens.target >= 2) {
    blockTap = performance.now() + 450;
    followEye(hallEye(e));
    return;
  }
  releaseValve(e);
};
world.onlostpointercapture = () => {
  grip = null;
};
world.onpointermove = (e) => {
  if (grip) {
    [grip.x, grip.y] = pointerHall(e);
    if (grip.organ) organMove(grip);
    if (!grip) return;
    if (grip.j != null) spineMove(grip);
    if (grip.part === 'pressure') forge().pressure = matrixPressure(grip.y);
  }
  hotPart = roomHit(e);
  focus = which(e);
  world.style.cursor =
    lens.target === -1
      ? 'zoom-in'
      : grip
        ? 'grabbing'
        : hotPart
          ? 'grab'
          : focus < 0
            ? 'default'
            : net.unlocked[focus]
              ? 'zoom-in'
              : 'not-allowed';
};
world.addEventListener('pointermove', (e) => {
  let p = pointerHall(e);
  for (let i = 3; i < 8; i++) gaze[i] = p;
  if (hallEye(e) >= 0 && !grip) world.style.cursor = 'pointer';
});
world.onpointerleave = () => {
  gaze.fill(null, 3);
  focus = -1;
  hotPart = '';
};
world.onclick = (e) => {
  if (paused || fly || lens.anim || lens.spongeFollow) return;
  const n = net.forge?.nerve;
  if (n?.clothFallAt != null && !n.clothTaken && n.time - n.clothFallAt >= columnSponge.duration) {
    const [x, y] = pointerHall(e);
    if (Math.abs(x - columnSponge.x) < 52 && Math.abs(y - columnSponge.floor) < 32) {
      n.clothTaken = true;
      selectedTool = null;
      updateCarriedBag();
      const px = 480 + (columnSponge.x - lens.x) * lens.z;
      const py = 297 + (columnSponge.floor - (lens.y ?? 297)) * lens.z;
      collectIcon('sponge', world, px, py, 594);
      clank(160, .17);
      dirty = true;
      write();
      return;
    }
  }
  if (selectedTool && lens.target !== -1) return;
  let eye = hallEye(e);
  if (eye >= 0) {
    followEye(eye);
    return;
  }
  if (lens.target === -1) {
    let [x, y] = pointerHall(e);
    let z = zoneAt(x, y);
    if (z >= 0) look(z);
    return;
  }
  if (roomHit(e) || performance.now() < clickBlock) return;
  let i = which(e);
  if (i >= 0) zoom(false, i);
};
$('game').addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || e.metaKey || !e.deltaY || devMode || paused) return;
    e.preventDefault();
    if (performance.now() < wheelDelay || fly) return;
    if (wide && net.h.ready) {
      if (e.deltaY > 0 || lens.target === -1) {
        let [x, y] = pointerHall(e);
        if (e.deltaY > 0) {
          if (lens.target !== -1 || exteriorReady()) stepOut();
        } else look(zoneAt(x, y));
        wheelDelay = performance.now() + 600;
        return;
      }
    }
    if (!wide && e.deltaY > 0) {
      zoom(true);
      wheelDelay = performance.now() + 640;
    } else if (wide && e.deltaY < 0) {
      let i = which(e);
      if (i >= 0) zoom(false, i);
      wheelDelay = performance.now() + 640;
    }
  },
  { passive: false },
);
