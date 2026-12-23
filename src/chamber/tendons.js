// Four service doors. The same local axes drive the mesh and touch coordinates.
const doors = [
  [
    [972, 275, 430],
    [0, 0, 1],
    [0, 1, 0],
  ],
  [
    [276, 275, 430],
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
  return { pull, dx, dy, back, locks, open: locks.every(Boolean) };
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
  if (m.q === 1) {
    retina().locks[m.i] = true;
    clank(94, 0.8);
    clank(356, 0.45);
    write();
    if (retina().locks.every(Boolean)) {
      o.unseal = roomTime;
      clank(48, 2.4);
    }
  } else if (Math.floor(m.q * 7) !== Math.floor(last * 7)) clank(110 + m.i * 35 + m.q * 85, 0.1);
}
function pupilPath(o, dt) {
  let pose = eyePose(o);
  if (!pose.open || pose.back < 0.32 || o.mode !== 'free') return;
  let error = Math.hypot(pose.dx, pose.dy),
    a = o.align || 0;
  if (error < 0.068 && !o.points.size) {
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
    hullRumble();
    clank(76, 2);
  }
}
function drawPupil(o, p = pen, aperture = null) {
  let pose = eyePose(o);
  if (!pose.open || pose.back < 0.31 || o.f < 0.99) return;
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
    p.drawImage(world, 0, 0);
    p.restore();
    p.save();
  }
  if (distance > 0) {
    let iris = o.reduced ? 1 : smoothHull((roomTime - (o.unseal ?? -1)) / 0.7);
    path(0, 6 + 78 * iris);
    p.clip();
  }
  p.fillStyle = '#07060b';
  p.fillRect(0, 0, 960, 594);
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
  let pulse = Math.pow(Math.max(0, Math.sin(t * 4.7)), 6),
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
  for (let j = 0; j < 40; j++)
    rect((j * 79 + Math.sin(t + j) * 8) % 320, 198 - ((t * 8 + j * 37) % 199), 1, 1, '#efa65d');
  p.imageSmoothingEnabled = false;
  p.drawImage(innerCanvas, 0, 0, 960, 594);
}
