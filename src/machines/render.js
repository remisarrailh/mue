const boxes = [
    [32, 48],
    [608, 48],
    [320, 365],
  ],
  world = $('world'),
  pen = world.getContext('2d', { alpha: false });
let wide = false,
  fly = null,
  focus = -1,
  phase = [0, 0, 0, 0, 0, 0],
  wheelDelay = 0,
  roomTime = 0;
const amber = ['#6e391c', '#da8133', '#ffda7c'],
  green = ['#154548', '#318d85', '#9ff9d9'],
  red = ['#53202b', '#b93647', '#ff9c81'];
// Capture de la salle avant la pose de la sphère, puis réflexion sur ses normales.
const mirrorRoom = document.createElement('canvas');
mirrorRoom.width = 480;
mirrorRoom.height = 297;
const mirrorContext = mirrorRoom.getContext('2d', { willReadFrequently: true });
const mirrorBall = document.createElement('canvas');
const mirrorPixels = mirrorBall.getContext('2d');
let mirrorMap;
function sphereMap(radius) {
  const size = radius * 2;
  const frame = mirrorPixels.createImageData(size, size);
  const samples = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x + .5 - radius) / radius, ny = (y + .5 - radius) / radius;
      const r2 = nx * nx + ny * ny;
      if (r2 >= 1) continue;
      const nz = Math.sqrt(1 - r2);
      // Direction réfléchie de la caméra orthographique, projection stéréographique.
      const rz = 2 * nz * nz - 1;
      const scale = 216 * nz / (1.04 + rz);
      const rim = (1 - nz) ** 3;
      const highlight = Math.max(0, -.42 * nx - .62 * ny + .66 * nz) ** 58;
      const light = 195 * highlight + 140 * rim + 11 * (1 - ny);
      samples.push({offset: 4 * (y * size + x), dx: -nx * scale, dy: ny * scale,
        light, gain: 1.22 - .28 * ny - .23 * r2});
    }
  }
  return {radius, frame, samples};
}
function mirrorCoord(value, size) {
  const period = 2 * size;
  const index = Math.floor(Math.abs(value)) % period;
  return index < size ? index : period - index - 1;
}
function reflectHand(p, x, y, radius) {
  const view = p.getTransform();
  if (view.a < .6) return;
  if (mirrorMap?.radius !== radius) {
    mirrorBall.width = mirrorBall.height = radius * 2;
    mirrorMap = sphereMap(radius);
  }
  mirrorContext.clearRect(0, 0, 480, 297);
  mirrorContext.drawImage(p.canvas, view.e, view.f, 960 * view.a, 594 * view.d, 0, 0, 480, 297);
  const room = mirrorContext.getImageData(0, 0, 480, 297).data;
  const {frame, samples} = mirrorMap;
  const pixels = frame.data;
  for (const sample of samples) {
    const {offset, dx, dy, light, gain} = sample;
    const sx = mirrorCoord(x / 2 + dx, 480);
    const sy = mirrorCoord(y / 2 + dy, 297);
    const source = 4 * (sy * 480 + sx);
    pixels[offset] = room[source] * gain + light * .84;
    pixels[offset + 1] = room[source + 1] * gain + light + 8;
    pixels[offset + 2] = room[source + 2] * gain + light * 1.12 + 11;
    pixels[offset + 3] = 248;
  }
  mirrorPixels.putImageData(frame, 0, 0);
}

// Les mêmes veines se prolongent sous la pression, sans changer de tracé.
function glassFracture(ctx, x, y, angle, radius, stress, finger) {
  const scale = radius / 62;
  const reach = Math.min(53, 12 + stress * 4.7);
  const seed = finger * 791 + radius * 31;
  function grain(k) {
    const value = Math.sin(seed + k * 83.71) * 43758.54;
    return value - Math.floor(value);
  }
  function vein(px, py, heading, remaining, key, depth) {
    for (let k = 0; remaining > 0; k++) {
      const id = key + k * 7;
      const span = Math.min(remaining, 3 + grain(id) * 6);
      const direction = heading + (grain(id + 1) - .5) * .84;
      const nx = px + Math.cos(direction) * span * scale;
      const ny = py + Math.sin(direction) * span * scale;
      const weight = Math.min(1, remaining / 12) / (1 + depth * .62);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(nx, ny);
      ctx.strokeStyle = '#08181ccc';
      ctx.lineWidth = .85 + weight * 2.4;
      ctx.stroke();
      ctx.strokeStyle = grain(id + 2) > .36 ? '#efffff' : '#9cdedb';
      ctx.lineWidth = .45 + weight * 1.15;
      ctx.stroke();
      remaining -= span;
      if (depth < 2 && remaining > 3 && k % 3 === 1) {
        const side = grain(id + 3) < .5 ? -1 : 1;
        vein(nx, ny, direction + side * (.55 + grain(id + 4) * .64),
          remaining * .58, id + 201, depth + 1);
      }
      px = nx;
      py = ny;
    }
  }
  ctx.save();
  ctx.lineCap = 'round';
  vein(x, y, angle, reach, 1, 0);
  for (const sign of [-1, 1]) {
    const key = sign > 0 ? 53 : 97;
    vein(x, y, angle + sign * (.63 + grain(key) * .45), reach * .66, key, 1);
  }
  ctx.restore();
}

function paintSponge(p, x, y, angle = 0, scale = 1) {
  p.save();
  p.translate(Math.round(x), Math.round(y));
  p.rotate(angle - .21);
  p.scale(scale, scale);
  const px = (x, y, w, h, color) => {
    p.fillStyle = color;
    p.fillRect(x, y, w, h);
  };
  // Éponge poreuse, bords arrondis et épaisseur visible sous la face éclairée.
  px(-14, -10, 28, 22, '#35201c');
  px(-17, -7, 34, 16, '#35201c');
  px(-15, -7, 30, 15, '#bc792e');
  px(-13, 8, 26, 2, '#915024');
  px(-13, -9, 26, 15, '#eda94d');
  px(-15, -6, 30, 10, '#ffc65e');
  px(-12, -8, 21, 3, '#ffe49a');
  px(-14, -5, 3, 5, '#fff0b7');
  for (const [a, b, w, h] of [
    [-9,-3,3,2], [-3,-6,2,2], [4,-4,4,3], [10,-6,2,2],
    [-12,2,2,1], [-5,1,3,3], [0,4,2,2], [9,1,3,2], [12,6,2,1],
  ]) {
    px(a, b, w, h, '#a8692b');
    px(a, b + h, w, 1, '#ffe18a');
  }
  p.restore();
}

function drawHall(dt, p = pen, view = lens) {
  const rim = '#8d795f',
    ink = '#090b10',
    steel = '#454045',
    edge = '#7d7262',
    paper = '#e0ceb0';
  p.imageSmoothingEnabled = false;
  const rect = (x, y, w, h, c) => {
    p.fillStyle = c;
    p.fillRect(Math.round(x), Math.round(y), w, h);
  };
  function dot(a, b, r, c) {
    for (let j = -r; j <= r; j++) {
      let w = Math.floor(Math.sqrt(r * r - j * j));
      rect(a - w, b + j, w * 2 + 1, 1, c);
    }
  }
  function beam(x, y, r, f, w, c) {
    for (let i = 0; i < r; i++) rect(x + i * Math.cos(f) - w / 2, y + i * Math.sin(f) - w / 2, w, w, c);
  }
  function panel(x, y, w, h, c = steel) {
    rect(x, y, w, h, ink);
    rect(x + 2, y + 2, w - 4, h - 4, '#27252b');
    rect(x + 2, y + 2, w - 5, h - 6, c);
    rect(x + 3, y + 2, w - 7, 1, edge);
    rect(x + 2, y + 3, 1, h - 8, '#685d53');
  }
  function screwHead(x, cy, angle) {
    dot(x, cy + 2, 21, ink);
    dot(x, cy + 1, 18, '#47515e');
    dot(x, cy - 1, 17, '#eefbff');
    dot(x, cy, 15, '#738492');
    dot(x - 1, cy - 2, 14, '#b7c8ce');
    rect(x - 10, cy - 10, 9, 3, '#ffffff');
    rect(x - 12, cy - 7, 6, 3, '#ffffff');
    rect(x + 2, cy + 10, 6, 2, '#8294a1');
    const dx = Math.cos(angle), dy = Math.sin(angle);
    for (const [offset, color] of [[2, '#fffdeb'], [-2, '#52606a'], [0, ink]])
      beam(x - dx * 14 - dy * offset, cy - dy * 14 + dx * offset, 29, angle, 5, color);
  }
  function bolt(a, b) {
    dot(a, b, 3, ink);
    rect(a - 2, b - 2, 4, 4, steel);
    rect(a - 2, b - 2, 4, 1, edge);
    rect(a - 1, b, 3, 1, ink);
  }
  function textAt(a, b, t, c = paper, size = 12, align = 'center') {
    p.fillStyle = c;
    p.font = 'bold ' + size + 'px Consolas, monospace';
    p.textAlign = align;
    p.fillText(t, a, b);
  }
  if (!paused) {
    roomTime += dt;
    let rates = [net.input, net.serum, net.use, net.h.raw, net.h.filtered, net.h.shunt];
    for (let j = 0; j < 6; j++)
      if (rates[j] > 0) phase[j] += dt * (24 + Math.min(140, 32 * Math.log2(1 + rates[j] / 4)));
  }
  let t = roomTime;
  if (p === pen) scene(p, dt);
  else {
    p.save();
    p.translate(480, 297);
    p.scale(view.z, view.z);
    p.translate(-view.x, -297);
  }
  const column = net.forge?.nerve;
  const fallAge = column?.clothFallAt == null ? Infinity : column.time - column.clothFallAt;
  if (p === pen && fallAge < 1.55 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const shake = 9 * (1 - fallAge / 1.55);
    p.translate(Math.sin(fallAge * 79) * shake, Math.sin(fallAge * 113) * shake * .66);
  }
  const impactAge = net.age - (net.forge?.boneDrops?.[11] ?? -Infinity) - .78;
  if (p === pen && impactAge >= 0 && impactAge < .95 &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const strength = (1 - impactAge / .95) ** 2;
    const dx = (Math.cos(impactAge * 68) * 18 + Math.sin(impactAge * 132) * 7) * strength;
    const dy = (Math.cos(impactAge * 94) * 24 + Math.sin(impactAge * 153) * 6) * strength;
    p.translate(Math.round(dx / view.z), Math.round(dy / view.z));
  }
  const background = document.getElementById('hall-background');
  if (background.naturalWidth) p.drawImage(background, 0, 0);
  const litPipes = [];
  let centralPipes = true;
  function pipe(points, pal, clock, on, echo = 0) {
    const lightFlow = centralPipes && net.autonomous && p === pen && view.target === 0 && !net.h.controlsSolved;
    let beats = echo
      ? net.h.waves
          .filter((w) => echo === 1 || w.route === (echo === 3))
          .map((w) => w.x - (echo === 1 ? 0 : 328))
      : [];
    let len = 0,
      path = [];
    for (let j = 1; j < points.length; j++) {
      let [x, y] = points[j - 1],
        [u, v] = points[j],
        dx = Math.sign(u - x),
        dy = Math.sign(v - y),
        n = Math.abs(x - u) + Math.abs(y - v);
      path.push({ x, y, dx, dy, n, at: len });
      len += n;
    }
    for (let [r, c] of [
      [15, ink],
      [12, edge],
      [10, steel],
      [8, ink],
      [6, on ? pal[0] : '#191b20'],
    ])
      for (let q of path) {
        let { x, y, dx, dy, n } = q;
        rect(
          x + Math.min(dx * n, 0) - r,
          y + Math.min(dy * n, 0) - r,
          Math.abs(dx * n) + r * 2 + 1,
          Math.abs(dy * n) + r * 2 + 1,
          c,
        );
      }
    for (let { x, y, dx, dy, n, at } of path) {
      if (on && !echo) {
        fluidRun(rect,x,y,dx,dy,n,5,clock-at+len*2,pal);
      }
      for (let i = 0; i < n; i++) {
        let a = x + dx * i,
          b = y + dy * i,
          head = echo ? beats.find((v) => v >= at + i && v < at + i + 54) : undefined;
        let color = echo
          ? head != null
            ? head - at - i < 12
              ? pal[2]
              : pal[1]
            : pal[0]
          : on ? pal[1] : '#222428';
        if (echo || !on) rect(a - 4 * Math.abs(dy), b - 4 * Math.abs(dx), dy ? 9 : 1, dx ? 9 : 1, color);
        const joint = i >= 19 && i < n - 14 && (i - 19) % 78 < 11 && i - (i - 19) % 78 + 5 < n - 20;
        if (lightFlow && !joint && (echo ? head != null && on : on))
          litPipes.push([a - 3*Math.abs(dy), b - 3*Math.abs(dx), dy ? 7 : 1, dx ? 7 : 1,
            color === pal[2] ? pal[2] : pal[1]]);
        rect(a - 5 * Math.abs(dy), b - 5 * Math.abs(dx), 1, 1, on ? pal[2] : '#404247');
      }
      for (let i = 24; i < n - 20; i += 78) {
        let a = x + dx * i,
          b = y + dy * i;
        panel(a - (dx ? 5 : 17), b - (dy ? 5 : 17), dx ? 11 : 35, dy ? 11 : 35);
        bolt(a, b);
      }
    }
    for (let j = 1; j < points.length - 1; j++) {
      let [a, b] = points[j];
      dot(a, b, 17, ink);
      dot(a, b, 14, edge);
      dot(a, b, 12, steel);
      dot(a, b, 9, ink);
      dot(a, b, 7, !echo && on ? pal[1] : pal[0]);
      if (on && !echo) {
        let f = clock / 9;
        dot(a + 4 * Math.cos(f), b + 4 * Math.sin(f), 2, pal[2]);
      } else if (echo && beats.some((z) => Math.abs(z - path[j].at) < 22)) dot(a, b, 6, pal[2]);
      rect(a - 5, b - 5, 3, 1, paper);
    }
  }
  const h = net.h;
  function plate(a, b, w, msg, col = paper) {
    panel(a - w / 2, b - 12, w, 24);
    rect(a - w / 2 + 6, b - 8, w - 12, 15, ink);
    textAt(a, b + 5, msg, col, 13);
  }
  function shaft(a, b, r, f, k) {
    dot(a, b, r + 3, ink);
    dot(a, b, r + 1, edge);
    dot(a, b, r, steel);
    dot(a, b, r - 4, ink);
    for (let n = 0; n < 8; n++) {
      let u = (n * Math.PI) / 4;
      beam(a, b, r - 4, u + f, 4, k);
      bolt(a + Math.cos(u) * (r - 1), b + Math.sin(u) * (r - 1));
    }
    dot(a, b, 8, k);
    bolt(a, b);
  }
  function valve(i, pal, src, main, alt) {
    let [a, b] = taps[i],
      dragging = grip?.part === 'v' + i,
      lit = hotPart === 'v' + i,
      angle = h.valves[i] ? alt : main;
    if (dragging && Math.hypot(grip.x - grip.a, grip.y - grip.b) > 4)
      angle = Math.atan2(grip.y - b, grip.x - a);
    let change = Math.atan2(Math.sin(angle - angles[i]), Math.cos(angle - angles[i]));
    angles[i] += change * (dragging || Math.abs(change) < 0.01 ? 1 : 1 - Math.exp(-dt * 17));
    angle = angles[i];
    dot(a, b, 30, ink);
    dot(a, b, 28, lit ? paper : edge);
    dot(a, b, 25, steel);
    dot(a, b, 21, ink);
    for (let n = 0; n < 8; n++) {
      let u = (n * Math.PI) / 4;
      bolt(a + 25 * Math.cos(u), b + 25 * Math.sin(u));
    }
    for (let u of [src, main, alt]) beam(a, b, 24, u, 10, pal[0]);
    beam(a, b, 24, src, 7, pal[1]);
    beam(a, b, 24, angle, 7, pal[2]);
    beam(a, b, 21, angle, 10, ink);
    beam(a, b, 21, angle, 6, lit ? paper : pal[1]);
    dot(a + 17 * Math.cos(angle), b + 17 * Math.sin(angle), 6, ink);
    dot(a + 17 * Math.cos(angle), b + 17 * Math.sin(angle), 4, pal[2]);
    dot(a, b, 9, edge);
    bolt(a, b);
    for (let u of [main, alt])
      dot(a + 32 * Math.cos(u), b + 32 * Math.sin(u), 3, Math.cos(angle - u) > 0.97 ? pal[2] : edge);
  }
  const P = Math.PI;
  pipe(
    [
      [348, 77],
      [427, 77],
    ],
    amber,
    phase[3],
    h.raw > 0,
  );
  pipe(
    [
      [427, 77],
      [555, 77],
    ],
    amber,
    phase[3],
    h.raw > 0 && !h.valves[0],
  );
  pipe(
    [
      [555, 77],
      [613, 77],
    ],
    amber,
    phase[0],
    net.input > 0,
  );
  pipe(
    [
      [427, 77],
      [427, 166],
    ],
    amber,
    phase[3],
    h.valves[0] && h.raw > 0,
  );
  if (h.bolted)
    pipe(
      [
        [427, 154],
        [498, 154],
        [498, 112],
        [555, 112],
        [555, 77],
      ],
      amber,
      phase[0],
      h.valves[0] && net.input > 0,
    );
  shaft(556, 77, 21, phase[0] / 27, net.input ? amber[1] : steel);
  plate(487, 28, 147, dec(net.input) + ' imp/s', amber[2]);
  pipe(
    [
      [788, 240],
      [788, 300],
    ],
    green,
    phase[4],
    h.filtered > 0,
  );
  pipe(
    [
      [788, 300],
      [788, 397],
    ],
    green,
    phase[1],
    net.serum > 0,
  );
  pipe(
    [
      [788, 300],
      [514, 300],
      [514, 255],
    ],
    green,
    phase[5],
    h.shunt > 0,
  );
  pipe(
    [
      [788, 428],
      [788, 476],
      [638, 476],
    ],
    green,
    phase[2],
    net.use > 0,
  );
  panel(735, 364, 106, 82, steel);
  rect(742, 371, 92, 68, ink);
  let nh = Math.min(65, Math.round((65 * net.stock) / buffer()));
  for (let j = 0; j < 88; j++) {
    let w = nh ? Math.min(65, nh + Math.round(Math.sin(j * 0.22 + t * 3) * Math.min(1, nh - 1))) : 0;
    if (w) {
      rect(744 + j, 437 - w, 1, w, green[1]);
      rect(744 + j, 437 - w, 1, 1, green[2]);
    }
  }
  if (net.serum > 0) {
    // The lung can consume the whole incoming stream before a reserve builds.
    const bottom = 437 - nh;
    const length = Math.max(1, bottom - 372);
    fluidRun(rect,788,372,0,1,length,4,t*88,green);
    if (nh < 55) {
      const surface = Math.min(436, bottom);
      const spread = 4 + Math.round(3 * Math.sin(t * 14));
      rect(788 - spread, surface, 2 * spread + 1, 2, green[1]);
      rect(787, surface, 4, 1, green[2]);
    }
  }
  for (let j = 0; j < 9; j++) rect(817, 377 + 7 * j, j % 2 ? 7 : 13, 1, paper);
  rect(749, 373, 3, 61, '#ffffff27');
  for (let b of [359, 437]) {
    panel(728, b, 120, 14);
    bolt(735, b + 7);
    bolt(839, b + 7);
  }
  plate(879, 300, 92, dec(h.filtered) + ' ml/s', green[2]);
  pipe(
    [
      [323, 476],
      [171, 476],
      [171, 300],
    ],
    red,
    0,
    net.autonomous,
    1,
  );
  pipe(
    [
      [171, 300],
      [171, 241],
    ],
    red,
    0,
    net.autonomous && !h.valves[2],
    2,
  );
  pipe(
    [
      [171, 300],
      [448, 300],
      [448, 247],
    ],
    red,
    0,
    net.autonomous && h.valves[2],
    3,
  );
  centralPipes = false;
  panel(96, 367, 151, 80);
  rect(103, 373, 137, 67, '#170f16');
  for (let j = 0; j < 14; j++) rect(105 + j * 10, 375, 1, 63, '#352025');
  for (let j = 0; j < 7; j++) rect(105, 376 + 10 * j, 132, 1, '#352025');
  let prev = 0;
  for (let i = 0; i < 130; i++) {
    let y = 0;
    for (let w of h.waves) {
      let a = i - w.x + 153;
      y +=
        -6 * Math.exp(-((a + 7) ** 2) / 7) +
        21 * Math.exp(-(a * a) / 5) -
        12 * Math.exp(-((a - 5) ** 2) / 6) +
        4 * Math.exp(-((a - 13) ** 2) / 20);
    }
    y = Math.round(y);
    rect(
      106 + i,
      407 - Math.max(prev, y),
      1,
      1 + Math.abs(prev - y),
      net.autonomous ? red[2] : '#73424a',
    );
    prev = y;
  }
  plate(82, 300, 97, net.autonomous ? '+' + dec(net.beat) : 'ECHOS', red[2]);
  valve(0, amber, P, 0, P / 2);
  valve(1, green, -P / 2, P / 2, P);
  if (h.ready && h.valves[1] && h.filtered > 0) {
    // Animate the two outlets from the same junction, in their flow direction.
    dot(788, 300, 6, '#409b8f');
    dot(788, 300, 3, green[2]);
    for (const [flow, length, point] of [
      [h.shunt, 270, (distance) => [788 - distance, 300]],
      [net.serum, 91, (distance) => [788, 300 + distance]],
    ]) {
      if (flow <= 0) continue;
      const speed = 64 + Math.min(7, flow) * 15;
      for (let j = 0; j < Math.ceil(length / 24); j++) {
        const d = (t * speed + j * 24) % length;
        if (d < 7) continue;
        const [u, v] = point(d);
        dot(u, v, 4, '#aaffd266');
        dot(u, v, 2, '#c9ffe5');
      }
    }
  }
  valve(2, red, P / 2, -P / 2, 0);
  // Double-acting shutter, check bolt and serum cylinder
  let rise = h.lift,
    jam = h.rattle > 0 ? Math.round(Math.sin(t * 56) * 2) : 0;
  panel(388, 145, 184, 122, '#393337');
  rect(398, 153, 164, 103, ink);
  for (let a of [395, 563]) for (let b of [153, 209, 255]) bolt(a, b);
  for (let j = 0; j < 9; j++) rect(403 + j * 18, 160, 1, 88, '#302c30');
  let pulse = h.stroke;
  for (let n = 0; n < 10; n++) {
    let angle = (P * n) / 5;
    beam(465, 205, 51, angle + 0.04 * Math.sin(t * 2 + n), 4, '#59252a');
  }
  let sz = 26 + Math.round(pulse * 5);
  dot(465, 205, sz + 4, ink);
  dot(465, 205, sz + 2, h.ready ? red[2] : edge);
  dot(465, 205, sz, '#601e28');
  for (let n = 0; n < 9; n++) {
    let angle = (P * n) / 4.5 + t * 0.2;
    beam(465, 205, sz - 1, angle, 3, '#932e31');
  }
  dot(465, 205, 18, ink);
  let opening = h.ready ? 10 + Math.round(pulse * 4) : Math.floor((6 * h.teeth) / net.params[12]);
  for (let j = -opening; j <= opening; j++) {
    let w = 16 - Math.abs(j);
    rect(465 - w, 205 + j, 2 * w, 1, h.ready ? paper : rim);
  }
  if (opening > 0) {
    rect(463, 205 - opening, 4, opening * 2 + 1, ink);
    rect(461, 203, 2, 2, paper);
  }
  for (let i = 0; i < net.params[12]; i++) {
    let a = 465 + 13 * (i - (net.params[12] - 1) / 2);
    dot(a, 244, 6, ink);
    dot(a, 244, 4, h.teeth > i ? red[2] : '#54282b');
  }
  panel(511, 157, 39, 96);
  rect(517, 163, 26, 82, ink);
  let amount = Math.round((78 * h.cell) / net.params[10]);
  rect(519, 243 - amount, 22, amount, green[1]);
  if (amount) rect(519, 243 - amount, 22, 2, green[2]);
  for (let i = 0; i < Math.min(14, 1 + net.params[10] / net.params[11]); i++)
    rect(534, 243 - (78 * i * net.params[11]) / net.params[10], 8, 1, paper);
  rect(521, 169, 2, 71, '#ffffff33');
  if (!h.bolted) {
    p.save();
    p.beginPath();
    p.rect(397, 152, 164, 106);
    p.clip();
    let y = 152 - 105 * rise;
    panel(397, y, 165, 106, steel);
    for (let j = 0; j < 7; j++) panel(401, y + 5 + j * 13, 157, 12, shadowTone());
    for (let i = 0; i < 6; i++) rect(415 + i * 22, y + 96, 11, 4, i < rise * 6 ? amber[1] : ink);
    for (let n = 0; n < 3; n++) {
      beam(478, y + 38 + n * 9, 13, 2.5, 3, amber[2]);
      beam(478, y + 38 + n * 9, 13, 0.64, 3, amber[2]);
    }
    p.restore();
  } else shaft(427, 155, 17, h.valves[0] ? phase[0] / 18 : 0, h.valves[0] ? amber[2] : rim);
  function shadowTone() {
    return '#242125';
  }
  let pin = h.bolted ? 32 : grip?.part === 'bolt' ? Math.min(32, Math.max(0, grip.a - grip.x)) : 0;
  panel(512, 125, 72, 22);
  rect(517, 131, 62, 9, ink);
  rect(540 - pin + jam, 132, 36, 6, h.bolted ? green[2] : amber[1]);
  dot(574 - pin + jam, 135, 10, ink);
  dot(574 - pin + jam, 135, 7, h.bolted ? green[1] : amber[2]);
  bolt(574 - pin + jam, 135);
  if (!h.bolted) {
    for (let j = 0; j < 6; j++) rect(522 + j, 135 - j, 2, 2 * j + 1, rise >= 0.98 ? paper : rim);
    rect(510, 132, 8, 6, rise >= 0.98 ? green[2] : '#783634');
  }
  if (h.shunt > 0 && (!h.bolted || h.cell >= net.params[10]))
    for (let j = 0; j < 20; j++) {
      let v = (t * 50 + j * 7) % 29;
      rect(530 + Math.sin(j) * v * 0.42, 264 + v, 2, 3, green[j % 3]);
    }
  if (h.rattle && h.bolted) {
    for (let j = 0; j < 14; j++) {
      let v = (t * 90 + j * 6) % 20;
      rect(449 + Math.sin(j) * v, 225 + v, 2, 2, red[1 + (j % 2)]);
    }
  }
  if (h.ready) {
    iris(p, 3, 18, t);
    textAt(479, 281, h.stroke > 0 ? '+' + dec(h.delivered) : '×' + dec(net.params[13]), red[2], 14);
  }
  for (let i = 0; i < 3; i++) {
    let [a, b] = boxes[i],
      on = net.unlocked[i],
      lit = focus == i && on,
      k = [amber, green, red][i];
    if (i === 2 && h.stallTime > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      a += Math.round(Math.sin(t*91)*h.stallTime*6);
      b += Math.round(Math.cos(t*63)*h.stallTime*3);
    }
    panel(a - 9, b - 8, 338, 217, lit ? k[2] : '#544b43');
    rect(a - 2, b - 2, 324, 202, ink);
    p.drawImage(group[i].cv, 0, 0, 320, 198, a, b, 320, 198);
    if (i === 0) {
      // The service bay fits between the collector and the central piston.
      p.drawImage(group[i].cv, 320, 62, 72, 136, a + 327, b + 130, 28, 68);
    }
    if (i === 2 && h.starved) {
      rect(a,b,320,198,'#0e0716a8');
      rect(a+302,b+9,17,100,'#e134233d');
      dot(a+313,b+100,6,Math.sin(t*8)>0 ? '#ff4a24' : '#872c1c');
    }
    if (!on) {
      rect(a, b, 320, 198, '#08091299');
      panel(a + 110, b + 86, 100, 26, shadowColor());
      textAt(a + 160, b + 103, 'HORS LIGNE', '#c0b49a');
    }
    for (let x of [a - 5, a + 324]) for (let y of [b - 4, b + 203]) bolt(x, y);
    let top = b - 19;
    rect(a, top - 10, 320, 20, ink);
    dot(a + 10, top, 4, on ? k[2] : steel);
    textAt(a + 21, top + 4, names[i].toUpperCase(), lit ? '#fff' : paper, 13, 'left');
    textAt(
      a + 310,
      top + 4,
      on
        ? lit
          ? '[ + ]'
          : i == 0
            ? group[0].state.trip
              ? 'H.S.'
              : group[0].state.installed + '/' + group[0].config.m.length
            : i == 1
              ? group[1].state.pure
                ? '1:1:1'
                : '~'
              : group[2].state.chain + '/' + group[2].config.g[5]
        : '—',
      k[2],
      13,
      'right',
    );
  }
  if (h.ready) {
    const f = forge(),
      ruby = '#c14c43',
      bone = '#ead5a9',
      iron = '#61504a';
    function bay(x, title) {
      rect(x, 0, 960, 594, '#101016');
      for (let j = 0; j < 24; j++)
        for (let i = 0; i < 14; i++) {
          let a = x + i * 69,
            b = j * 25;
          rect(a, b, 67, 23, ['#211d21', '#19181d', '#242025'][(i * 7 + j) % 3]);
        }
      for (let i = 0; i < 9; i++) {
        let a = x + 8 + i * 116;
        panel(a, 0, 18, 570, '#332e32');
        for (let y = 8; y < 564; y += 55) bolt(a + 9, y);
        for (let k = 0; k < 116; k++)
          rect(a + k, 14 + Math.sin((k * Math.PI) / 116) * (25 + i * 7), 2, 5, ink);
      }
      for (let y of [0, 562, 576]) panel(x, y, 960, 16);
      plate(x + 480, 34, 330, title, bone);
    }
    // Feed passes behind the reservoir and through the partition
    if (view.x < 1440) {
      for (let [r, c] of [
        [8, ink],
        [6, edge],
        [4, red[0]],
      ]) {
        rect(544, 232 - r, 27, 2 * r, c);
        rect(571 - r, 232 - r, 2 * r, 111 + r, c);
        rect(571 - r, 343 - r, 394 + r, 2 * r, c);
      }
    }
    if (view.x + 480 / view.z > 960) {
      p.save();
      p.translate(960, 0);
      bay(0, 'V    ·    LA MATRICE');
      pipe(
        [
          [0, 343],
          [95, 343],
          [95, 206],
          [176, 206],
        ],
        red,
        f.spin * 30,
        f.lit > 0,
      );
      for (let x of [180, 505]) {
        panel(x, 84, 38, 426, iron);
        for (let y = 110; y < 499; y += 24) panel(x + 4, y, 30, 11);
      }
      panel(150, 60, 420, 58, iron);
      for (let x of [168, 552]) bolt(x, 87);
      panel(146, 459, 428, 65, iron);
      panel(130, 514, 460, 26);
      for (let x = 162; x <= 560; x += 28) bolt(x, 504);
      shaft(109, 203, 69, f.spin, ruby);
      shaft(211, 140, 43, -f.spin * 1.6, amber[1]);
      shaft(509, 140, 43, f.spin * 1.6, amber[1]);
      panel(41, 276, 110, 98);
      rect(54, 281, 84, 85, ink);
      for (let i = 0; i < 15; i++) rect(62, 357 - i * 5, 68, 4, f.power > i * 6 ? red[2] : steel);
      dot(96, 286, 5, f.lit ? bone : red[0]);
      plate(77, 486, 110, dec(f.power) + ' / 90', red[2]);
      let drop =
        f.turn < 0.57
          ? 0
          : f.turn < 0.74
            ? ((f.turn - 0.57) / 0.17) ** 2
            : Math.max(0, 1 - (f.turn - 0.74) / 0.26);
      let y = Math.round(204 + drop * (93 + (f.pressPiece?.[3] ?? f.pressure) * 9));
      for (let x of [291, 405]) {
        panel(x, 105, 24, y - 94, edge);
        rect(x + 5, 110, 3, y - 109, bone);
        panel(x - 10, 100, 44, 55, iron);
      }
      panel(255, y - 23, 210, 82, iron);
      for (let x of [270, 450]) for (let dy of [-9, 40]) bolt(x, y + dy);
      panel(316, y + 50, 88, 16, amber[1]);
      for (let i = 0; i < 11; i++) rect(317 + i * 8, y + 53, 4, 8, ink);
      const colors = ['#da8352', '#75cab9', '#deb75c'];
      function halfShape(x, y, shape, upper, color, size) {
        for (let j = 0; j < size; j++) {
          const fraction = j / size;
          const width = Math.round(size * (shape === 0 ? 1 - fraction :
            shape === 1 ? Math.sqrt(1 - fraction ** 2) : 1 - fraction * 0.42));
          rect(x - width, y + (upper ? -j - 1 : j), 2 * width + 1, 1, color);
        }
      }
      function piece(x, y, values, size = 17) {
        halfShape(x, y, values[0], true, colors[values[2]], size);
        halfShape(x, y, values[1], false, colors[values[2]], size);
        rect(x - size, y, size * 2 + 1, 1, ink);
      }
      const mold = matrixMold(f);
      piece(360, y + 12, mold);
      for (let i = 0; i < mold[3]; i++) {
        rect(344, y - 10 - 6 * i, 32, 4, '#a37b58');
        rect(345, y - 10 - 6 * i, 30, 1, bone);
      }
      const controlsReady = f.locks < 3 && !f.turn;
      const controlEdge = '#d59b57';
      panel(580, 128, 75, 210, controlsReady ? '#574332' : iron);
      if (controlsReady) {
        rect(583,132,68,2,controlEdge);
        rect(583,333,68,2,controlEdge);
      }
      rect(608, 147, 8, 168, ink);
      for (let i = 0; i < 4; i++) {
        const yy = 310 - i * 52;
        bolt(622, yy);
        for (let j = 0; j < i; j++) rect(627, yy - 5 + j * 4, 12, 2, amber[2]);
      }
      const leverY = 310 - f.pressure * 52;
      beam(608, leverY, 29, -0.29, 6, steel);
      dot(633, leverY - 7, 9, ink);
      dot(633, leverY - 7, controlsReady ? 8 : 6, hotPart === 'pressure' ? bone : controlsReady ? '#ffbd68' : amber[1]);
      if (controlsReady) rect(629,leverY-10,7,2,'#fff0c8');
      for (let i = 0; i < 3; i++) {
        dot(316 + 44 * i, 87, 12, ink);
        dot(316 + 44 * i, 87, 8, i < f.locks ? green[2] : red[0]);
      }
      panel(143, 380, 434, 143, controlsReady ? '#574332' : iron);
      if (controlsReady) {
        rect(147,383,426,2,controlEdge);
        rect(147,518,426,2,controlEdge);
      }
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 3; i++) {
          const u = 220 + i * 140, v = 408 + row * 43;
          const selected = f.selection[row] === i;
          panel(u - 42, v - 18, 84, 36, selected ? (controlsReady ? '#ac8050' : '#88714f') : controlsReady ? '#53423b' : '#373036');
          if (row === 2) rect(u - 18, v - 8, 36, 16, colors[i]);
          else halfShape(u, v + (row === 0 ? 7 : -7), i, row === 0, bone, 13);
          if (controlsReady) rect(u-36,v-15,72,2,selected ? '#ffe3a3' : '#927552');
          if (selected) dot(u + 31, v, 4, controlsReady ? '#ffdf91' : bone);
        }
      }
      if (f.hit && f.impression) {
        const result = f.impression.result;
        if (result === 'shallow') {
          rect(340, 365, 40, 4, '#9c745b');
          rect(346, 364, 28, 1, '#e1c49b');
        } else piece(360, 365, f.impression.piece, 13);
        if (result === 'cracked' || result === 'mismatch') {
          beam(354, 352, 18, 1.1, 3, ink);
          beam(362, 368, 12, 2.4, 2, ink);
        }
        for (let i = 0; i < (result === 'clean' ? 7 : 22); i++) {
          const d = (1 - f.hit) * 55;
          rect(360 + d * Math.cos(i * 13), 379 - d * Math.sin(i * 3) + d * d * 0.011,
            3, 2, result === 'clean' ? bone : ruby);
        }
      }
      panel(663, 89, 254, 440, iron);
      rect(674, 99, 232, 418, ink);
      for (let i = 0; i < 3; i++) {
        let y = 165 + i * 114;
        panel(688, y - 52, 204, 107, '#2e292d');
        shaft(735, y, 41, f.locks > i ? f.spin * (i % 2 ? 1 : -1) : 0, f.locks > i ? green[1] : steel);
        panel(772, y - 15, 92, 32);
        rect(786, y - 5, 64, 9, ink);
        let x = f.locks > i ? 790 : 847;
        dot(x, y, 13, ink);
        dot(x, y, 9, f.locks > i ? green[2] : ruby);
      }
      if (f.bones) {
        p.save();
        p.translate(-960, 0);
        iris(p, 4, 26, t);
        p.restore();
      }
      if (f.bones)
        pipe(
          [
            [790, 507],
            [790, 541],
            [960, 541],
          ],
          amber,
          f.spin * 38,
          !!f.turn,
        );
      if (p === pen && view.target === -1 && f.locks < 3 && !net.matrixZoomLearned) {
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const touch = matchMedia('(hover: none), (pointer: coarse)').matches;
        const pulse = reduced ? .65 : .5 + .5*Math.sin(t*4);
        panel(412, 106, 136, 108, '#201a20');
        if (touch) {
          for (const dir of [-1,1]) {
            const finger = 480 + dir*(16 + Math.round(30*pulse));
            dot(finger,174,13,'#523d2e');
            dot(finger,174,10,'#ffe3a2');
            dot(finger,174,6,'#a26e3f');
            const tip = 480 + dir*46;
            beam(480+dir*16,139,30,dir<0 ? Math.PI : 0,4,'#ffcf77');
            beam(tip,139,14,dir<0 ? -Math.PI/4 : -3*Math.PI/4,4,'#ffcf77');
            beam(tip,139,14,dir<0 ? Math.PI/4 : 3*Math.PI/4,4,'#ffcf77');
          }
        } else {
          const lift = Math.round(7*pulse);
          p.save();
          p.strokeStyle = '#ffe3a2';
          p.lineWidth = 6;
          p.beginPath();
          p.roundRect(433, 122, 49, 74, 22);
          p.stroke();
          p.restore();
          rect(454, 140-lift, 8, 21, '#ffe3a2');
          rect(513, 146-lift, 5, 37, '#ffcf77');
          beam(493, 164-lift, 29, -Math.PI/4, 5, '#ffcf77');
          beam(515, 145-lift, 26, Math.PI/4, 5, '#ffcf77');
        }
      }
      p.restore();
    }
    for (let q of f.packets) {
      let x = q.x < 27 ? 544 + q.x : q.x < 138 ? 571 : 571 + q.x - 138;
      let y = q.x < 27 ? 232 : q.x < 138 ? 205 + q.x : 343;
      if (x > 1055) {
        y -= x - 1055;
        x = 1055;
      }
      dot(x, y, 5, red[1]);
      dot(x, y, 3, bone);
    }
    function cable(path, pal, on) {
      for (let j = 1; j < path.length; j++) {
        let [a, b] = path[j - 1],
          [u, v] = path[j],
          w = Math.abs(u - a),
          h = Math.abs(v - b);
        for (let [r, c] of [
          [14, ink],
          [11, edge],
          [9, steel],
          [7, '#211c21'],
          [5, pal[0]],
        ])
          rect(Math.min(a, u) - r, Math.min(b, v) - r, w + r * 2, h + r * 2, c);
        const length = w + h;
        if (on) fluidRun(rect,a,b,Math.sign(u-a),Math.sign(v-b),length,4,t*116,pal);
        for (let k = 36; k < length - 18; k += 90) {
          const x = a + Math.sign(u - a) * k, y = b + Math.sign(v - b) * k;
          panel(x - (w ? 5 : 17), y - (w ? 17 : 5), w ? 11 : 35, w ? 35 : 11, steel);
        }
        if (j < path.length - 1) {
          dot(u, v, 13, ink);
          dot(u, v, 10, iron);
          bolt(u, v);
        }
      }
    }
    if (grown()) {
      const o = limbs();
      cable(
        [
          [881, 48],
          [881, -530],
          [1920, -530],
        ],
        green,
        o.power[1] > 0,
      );
      cable(
        [
          [32, 53],
          [12, 53],
          [12, 658],
          [1920, 658],
        ],
        amber,
        o.power[0] > 0,
      );
    }
    if ((f.bones || location.hash === '#colonne-chute') && view.x + 480 / view.z > 1920) {
      p.save();
      p.translate(1920, 0);
      bay(0, 'VI    ·    LA COLONNE');
      pipe(
        [
          [0, 541],
          [62, 541],
          [62, 292],
          [106, 292],
        ],
        amber,
        f.spin * 38,
        !!f.turn,
      );
      shaft(91, 287, 61, f.spin, amber[1]);
      const n = nerves(),
        activeSpine = f.bones === 12,
        hot = grip?.j != null ? grip : null;
      const clamp01 = (u) => Math.min(1, Math.max(0, u));
      const levels = n.nodes.map((v, i) => spineY(n, i));
      let prefix = 0;
      while (prefix < 12 && spineOK(n.nodes[prefix])) prefix++;
      for (let j = 0; j < f.bones; j++) {
        let v = n.nodes[j],
          x = spineX(j),
          y = levels[j],
          d = hot?.j === j ? hot : null;
        const age = net.age - (f.boneDrops?.[j] ?? -10);
        const fall = clamp01(age / 0.78);
        const impact = age - 0.78;
        if (fall < 1) {
          y -= 188 * (1 - fall * fall);
          for (let k = 0; k < 8; k++) {
            const offset = Math.sin(k * 23.8) * (12 + fall * 18);
            rect(x + offset, y - 10 - k * 7, 2, 4 + k % 4, '#d7bd8955');
          }
        } else if (impact < 0.23) {
          y -= 11 * Math.sin(Math.PI * impact / 0.23);
        }
        let slide = d ? d.y - d.b : 0,
          gap = activeSpine ? v.gap : 0;
        if (d?.part.startsWith('rib')) gap = clamp01((slide * (d.part[3] === 'U' ? -1 : 1)) / 55);
        let fault = v.fault > 0,
          lit = v.hit > 0,
          colour = fault ? '#ff6047' : lit ? '#e1fff0' : spineAligned(v) ? green[2] : amber[1];
        let radius = spineLegBase(j);
        let breath = Math.sin(n.time * 3 - j * 0.65) * n.wake * 12;
        let stretch = Math.round(
          radius +
            32 * gap -
            19 * n.wake +
            breath -
            26 * v.hit -
            39 * v.fault * Math.abs(Math.sin(n.time * 24)),
        );
        if (n.alive && n.wake < 0.52) stretch -= Math.round(54 * Math.sin(n.wake * 6));
        for (let side of [-1, 1]) {
          const adjustment = d?.part.startsWith('leg') ? d.legOffset ?? spineLegOffset(v) : spineLegOffset(v);
          const guide = y + side * (radius + 32 * gap);
          if (activeSpine && v.open && !n.alive) {
            const seated = adjustment === 0;
            const bracket = seated ? green[2] : '#f0ce8b';
            rect(x - 26, guide - 10, 52, 21, ink);
            rect(x - 25, guide - 8, 8, 17, '#6d573f');
            rect(x + 17, guide - 8, 8, 17, '#6d573f');
            for (const edge of [-24, 17]) {
              rect(x + edge, guide - 8, 7, 3, bracket);
              rect(x + edge, guide + 6, 7, 3, bracket);
            }
            rect(x - 26, guide - 1, 12, 3, bracket);
            rect(x + 14, guide - 1, 12, 3, bracket);
          }
          let len = Math.max(105, (activeSpine && v.open && !n.alive ? radius + 32 * gap : stretch) + side * adjustment);
          for (let k = 27; k < len; k++) {
            let a = x + Math.sin((k / len) * 3.14) * (15 + 6 * v.hit),
              b = y + side * k;
            rect(a - 9, b, 19, 1, ink);
            rect(a - 6, b, 13, 1, iron);
            rect(a - 5, b, 5, 1, bone);
            rect(a + 2, b, 2, 1, lit && Math.abs(k / len - (1 - v.hit) * 2) < 0.18 ? green[2] : red[0]);
          }
          let tip = y + side * len;
          const handle = activeSpine && v.open && !n.alive;
          const fastener = handle && side < 0 && spineLegLock(n, j);
          const seated = v.open && adjustment === 0;
          const radiusTip = handle ? 18 : 13;
          // Collet nervuré et portée en laiton, commune aux deux extrémités.
          for (const distance of [radiusTip + 5, radiusTip]) {
            const cy = tip - side * distance;
            rect(x - 10, cy - 3, 25, 6, ink);
            rect(x - 8, cy - 2, 21, 3, '#866044');
            rect(x - 7, cy - 2, 16, 1, '#e2bb88');
            rect(x - 4, cy - 2, 5, 3, '#ffe4ae');
          }
          dot(x, tip + 1, radiusTip, ink);
          dot(x, tip, radiusTip - 2, '#52362f');
          dot(x, tip - 1, radiusTip - 3, '#e2ae6c');
          dot(x + 1, tip, radiusTip - 4, '#a1704b');
          dot(x, tip, radiusTip - 6, ink);
          const glass = seated || lit ? green : fault ? red : ['#542720','#a64828','#ffb651'];
          const r = radiusTip - 8;
          dot(x, tip, r, glass[0]);
          dot(x, tip - 1, r - 1, glass[1]);
          dot(x, tip + 1, r - 3, glass[2]);
          rect(x - r + 3, tip - r + 3, handle ? 5 : 3, 2, seated ? '#efffff' : '#fff1be');
          if (handle) {
            rect(x - 10, tip - 12, 6, 2, '#ffeaba');
            for (const dx of [-14, 14]) {
              rect(x + dx - 2, tip - 2, 5, 5, '#53362a');
              rect(x + dx - 1, tip - 1, 3, 3, seated ? green[2] : '#ffe0a2');
            }
          }
          const released = v.legReleasedAt != null;
          const age = n.time - (v.legReleasedAt ?? n.time);
          if (fastener === 'driver' && (!released || age < .38)) {
            // Rondelle sombre, tête en acier bombée et fente creusée à travers le métal.
            const cy = tip - age * 54, angle = -.68 + age * 25;
            screwHead(x, cy, angle);
          }
          if (fastener === 'tape') {
            // Les deux lèvres de la cassure suivent le même profil, même pendant le glissement.
            const fall = v.legSlipAt == null ? 0 : n.time - v.legSlipAt + .32;
            const split = 4 + Math.round(7 * Math.min(1, fall * 5));
            const profile = [-4,-3,-1,2,5,2,-1,-6,-4,-2,2,6,4,3,0,-1,-2];
            if (!released) {
              dot(x, tip, 15, '#976a51');
              dot(x, tip - 1, 14, '#e7cea3');
              dot(x - 3, tip - 4, 9, '#fff3ce');
              beam(x - 4, tip - 2, 11, -2.12, 2, ink);
              beam(x + 6, tip + 5, 9, 1.05, 2, ink);
              for (let k = 0; k < profile.length; k++) {
                const u = x - 16 + k * 2, seam = tip + profile[k] - Math.floor(split / 2);
                rect(u, seam - 2, 2, 2, '#8e5944');
                rect(u, seam, 2, split, ink);
                rect(u, seam + split, 2, 2, '#fffce1');
              }
            } else {
              // Le ruban épouse la courbure du même embout et laisse le voyant visible.
              for (let dx = -16; dx <= 16; dx++) {
                const h = Math.floor(Math.sqrt(17 ** 2 - dx ** 2));
                for (const band of [-1, 1]) {
                  const y0 = Math.round(band * 7 - dx * .26 + dx ** 2 * .009);
                  const top = Math.max(-h, y0 - 3), bottom = Math.min(h, y0 + 3);
                  if (bottom < top) continue;
                  const shade = Math.abs(dx) > 13 ? '#ac6c36' : dx < -3 && dx > -10 ? '#ffdf91' : '#e8ab57';
                  rect(x + dx, tip + top, 1, bottom - top + 1, shade);
                  rect(x + dx, tip + top, 1, 1, '#fff2b1');
                  rect(x + dx, tip + bottom, 1, 1, '#804627');
                }
              }
            }
            if (!released && fall) {
              for (let k = 0; k < 8; k++) {
                const dx = (k % 2 ? 1 : -1) * (8 + fall * (14 + k * 3));
                rect(x + dx, tip + 90 * fall ** 2 - k * 6 * fall, 3, 3, '#ffce91');
              }
            }
          }
          if (fastener === 'poker' && age < .55) {
            const strain = n.time - (v.jamAt ?? -10);
            const cx = x + (strain < .48 ? Math.sin(strain * 72) * 3 : 0);
            // Les bavures dépassent du guide. La lime les arase de haut en bas.
            const cut = released ? Math.floor(age * 100) : 0;
            const teeth = [9,13,22,18,14,24,21,17,14,22,19,15,12,10];
            for (let k = 0; k < teeth.length; k++) {
              if (k * 3 < cut) continue;
              const width = teeth[k] + teeth[teeth.length - 1 - k];
              rect(cx - teeth[k] - 2, tip - 20 + k * 3, width + 4, 7, ink);
            }
            for (let k = 0; k < teeth.length; k++) {
              if (k * 3 < cut) continue;
              const l = cx - teeth[k], r = cx + teeth[teeth.length - 1 - k], y0 = tip - 18 + k * 3;
              rect(l, y0, r - l, 4, '#92351e');
              rect(l, y0, 5, 3, '#ffac50');
              rect(l + 5, y0, (k * 7) % 12 + 3, 3, '#db561d');
              rect(r - 8, y0, 8, 3, '#c74918');
              rect(cx - 6, y0, 12, 3, '#603023');
              rect(cx - 5, y0, 4, 3, k % 5 ? '#b5c2c3' : '#f5ffff');
              rect(cx, y0, 4, 3, '#687784');
              if (k % 3 === 2) {
                rect(l, y0, 10, 2, '#ffda87');
                rect(l + 4, y0 + 3, 7, 2, '#652515');
                rect(r - 7, y0, 7, 2, '#ffac50');
              }
            }
            if (released) {
              const u = x + Math.sin(age * 32) * 9, h = tip - 18 + cut;
              rect(u - 23, h - 4, 46, 9, ink);
              rect(u - 22, h - 3, 32, 6, '#bacdd1');
              for (let i = -20; i < 9; i += 4) beam(u + i, h + 2, 6, -1, 2, '#405362');
              rect(u + 12, h - 3, 13, 6, '#bd5725');
            }
            const dust = released ? age : strain;
            if (dust < .55) for (let k = 0; k < 14; k++) {
              const dx = (k % 2 ? 1 : -1) * (12 + dust * (12 + k * 3));
              rect(x + dx, tip - 9 + k * 2 + dust * dust * 160, 3, 3, k % 3 ? '#df6727' : '#ffc776');
            }
          }
          if (n.alive) {
            for (let k = 0; k < 23 * n.wake; k++) {
              rect(
                x + Math.sin(k * 0.17 + j) * 3 - 2,
                tip + side * (k + 7),
                4,
                2,
                k < 17 ? red[1] : red[2],
              );
            }
          }
        }
        panel(x - 30, y - 34, 61, 69, iron);
        let rot = v.rot;
        if (hot?.part.startsWith('gear') && !n.nodes[hot.j].pin && !v.pin && Math.abs(hot.j - j) <= 1)
          rot += hot.spin * (j === hot.j ? 1 : -1);
        let ang = (rot * Math.PI) / 2;
        dot(x, y, 30, ink);
        for (let q = 0; q < 12; q++) {
          let r = ang + (q * Math.PI) / 6;
          rect(x + Math.cos(r) * 26 - 3, y + Math.sin(r) * 26 - 3, 7, 7, v.pin ? edge : amber[1]);
        }
        dot(x, y, 24, v.pin ? edge : amber[1]);
        dot(x, y, 21, ink);
        dot(x, y, 18, steel);
        for (let side of [-1, 1]) {
          beam(x, y, 27, ang + (side < 0 ? Math.PI : 0), 10, ink);
          beam(x, y, 27, ang + (side < 0 ? Math.PI : 0), 5, colour);
          rect(x + 28 * side - 2, y - 4, 5, 9, spineOK(v) ? green[2] : edge);
        }
        const socket = (v.target * Math.PI) / 2;
        const socketX = x + 24 * Math.cos(socket), socketY = y + 24 * Math.sin(socket);
        dot(socketX, socketY, 8, ink);
        dot(socketX, socketY, 6, spineAligned(v) ? green[2] : '#ded29e');
        dot(socketX, socketY, 3, spineAligned(v) ? '#eafff2' : ink);
        let ax = x + Math.cos(ang) * 15,
          ay = y + Math.sin(ang) * 15;
        dot(ax, ay, 5, ink);
        dot(ax, ay, 3, paper);
        dot(x, y, 6, ink);
        dot(x, y, 3, lit ? paper : colour);
        if (v.open) {
          let lock = d?.part.startsWith('stop') ? clamp01(+v.pin - slide / 40) : v.lock;
          let py = y + 94 - Math.round(lock * 44);
          panel(x - 10, y + 32, 21, 76, steel);
          rect(x - 5, y + 35, 11, 67, ink);
          rect(x - 3, py - 22, 7, 25, bone);
          panel(x - 16, py - 8, 33, 17, v.pin ? green[1] : amber[0]);
          rect(x - 10, py - 2, 20, 3, v.pin ? green[2] : amber[2]);
          if (v.pin) rect(x - 4, y + 24, 9, 7, green[2]);
          if (!v.pin && spineAligned(v)) {
            let yy = y + 76 - (Math.floor(t * 13) % 12);
            for (let k = 0; k < 5; k++) rect(x - k, yy + k, 1 + k * 2, 1, green[2]);
          }
        }
        if (gap < 0.99) {
          for (let side of [-1, 1]) {
            let cy = y + side * Math.round(19 + gap * 54);
            panel(x - 23, cy - 16, 47, 33, fault ? ruby : iron);
            for (let k = -1; k <= 1; k++) rect(x + 9 * k - 2, cy - 10, 4, 21, ink);
            panel(x - 20, cy - side * 9 - 4, 40, 9, bone);
            if (
              activeSpine &&
              (fault || j === prefix || hotPart === 'rib' + (side < 0 ? 'U' : 'D') + j)
            ) {
              let yy = cy + side * (24 + (Math.floor(t * 20) % 14));
              for (let k = 0; k < 7; k++) rect(x - k, yy - side * k, 2 * k + 1, 2, amber[2]);
            }
          }
        }
        if (fault)
          for (let k = 0; k < 9; k++) {
            let a = k * 2.4,
              r = 24 + (1 - v.fault) * 31;
            rect(x + r * Math.cos(a), y + r * Math.sin(a), 3, 3, k % 2 ? ruby : amber[2]);
          }
      }
      const dustAge = net.age - (f.boneDrops?.[11] ?? -Infinity) - .78;
      if (dustAge >= 0 && dustAge < 2.45) {
        p.save();
        p.beginPath();
        p.rect(0, 360, 960, 181);
        p.clip();
        for (let k=0; k<155; k++) {
          const age = dustAge - (k%9)*.025;
          if (age <= 0) continue;
          const seed = j => ((j*163+17)%251)/251;
          const source = 140 + (k%12)*60;
          const drift = (seed(k*7)-.5) * (90+90*age) * (1-Math.exp(-5*age));
          const u = source + drift;
          const v = 535 - (9+seed(k*19)*54)*Math.sqrt(age) + Math.sin(k*8+age*7)*4;
          const radius = Math.round(4 + (10+seed(k*11)*24)*Math.min(1.35,Math.sqrt(age)));
          p.globalAlpha = .38 * Math.min(1,age*10) * Math.max(0,1-age/2.2)**1.5;
          dot(u,v,radius,k%4 ? '#b49776' : '#f1d7ae');
          if (k%6 === 0 && age < .9) {
            p.globalAlpha = .82*(1-age/.9);
            rect(u,531-(40+seed(k*13)*114)*age+85*age*age,2+k%3,2,'#d7c09d');
          }
        }
        p.restore();
      }
      if (activeSpine) {
        for (let w of n.signals) {
          let u = w.x,
            j = Math.floor(u),
            a = spineX(0) + u * 60,
            b = (levels[j] ?? 295) * (1 - u + j) + (levels[j + 1] ?? 295) * (u - j);
          dot(a, b, 10, green[1]);
          dot(a, b, 6, green[2]);
          dot(a, b, 3, '#ffffff');
        }
        let ey = 287 - Math.round(n.wake * 14);
        panel(830, ey - 9, 58, 18, iron);
        rect(830, ey - 2, 52, 5, n.alive ? green[2] : red[0]);
        dot(887, ey, 47, ink);
        dot(887, ey, 42, ruby);
        dot(887, ey, 36, red[0]);
        eyes[5][1] = ey;
        if (n.alive) {
          p.save();
          p.translate(-1920, 0);
          iris(p, 5, Math.min(29, Math.round(4 + n.wake * 32)), t);
          p.restore();
        } else {
          rect(861, ey - 2, 53, 5, ink);
          rect(866, ey - 1, 43, 1, bone);
        }
      }
      panel(288, 528, 384, 32, iron);
      for (let i = 0; i < 12; i++) {
        let v = n.nodes[i];
        rect(302 + i * 30, 536, 24, 14, ink);
        rect(
          305 + i * 30,
          539,
          18,
          8,
          !activeSpine
            ? i < f.bones
              ? amber[1]
              : steel
            : v.fault
              ? ruby
              : v.hit
                ? paper
                : i < prefix
                  ? green[2]
                  : steel,
        );
      }

      p.restore();
      if (grown()) {
        const o = limbs(),
          cold = '#273138',
          glass = '#77ccdb',
          pale = '#fff4bc';
        function rod(a, b, u, v, w, c) {
          let steps = Math.ceil(Math.hypot(u - a, v - b));
          for (let i = 0; i <= steps; i++) {
            let k = i / (steps || 1);
            rect(a + (u - a) * k - w / 2, b + (v - b) * k - w / 2, w, w, c);
          }
        }
        function socket(i) {
          let pal = i ? green : amber,
            on = o.power[i] > 0,
            live = on ? pal[2] : '#ff9380';
          if (!on) {
            rect(0, 0, 960, 594, '#18080bb3');
            const lamp = p.createRadialGradient(75, 109, 12, 75, 109, 152);
            lamp.addColorStop(0, '#9e382dc9');
            lamp.addColorStop(.5, '#69201c78');
            lamp.addColorStop(1, '#69201c00');
            rect(0, 0, 227, 261, lamp);
          }
          panel(23, 74, 104, 111, iron);
          panel(59, 65, 33, 13, steel);
          rect(65, 67, 21, 3, on ? pal[2] : pal[0]);
          dot(75, 109, 33, ink);
          dot(75, 109, 29, live);
          dot(75, 109, 26, cold);
          textAt(75, 116, i ? 'II' : 'I', live, 26);
          plate(75, i ? 172 : 153, 92, dec(o.power[i]) + (i ? ' ml/s' : ' imp/s'), live);
          if (o.done[i]) {
            plate(875, 52, 124, on ? 'AUTO   ×2' : '×2   —', on ? green[2] : edge);
          }
        }
        function optics() {
          bay(0, 'VII    ·    L’ŒIL');
          let on = o.level[1] >= 0.97;
          cable(
            [
              [0, 64],
              [74, 64],
              [74, 445],
            ],
            green,
            o.power[1] > 0,
          );
          cable(
            [
              [440, 594],
              [440, 550],
              [748, 550],
              [748, 461],
            ],
            red,
            on,
          );
          let center = 745,
            cy = 290;
          for (let r = 184; r > 0; r -= 7) dot(center, cy, r, r > 170 ? steel : r > 156 ? iron : ink);
          for (let j = 0; j < 20; j++) {
            let a = (j * Math.PI) / 10;
            bolt(center + 173 * Math.cos(a), cy + 173 * Math.sin(a));
            beam(center, cy, 150, a + t * 0.035, 2, '#2c1e26');
          }
          for (let r of [126, 88, 48])
            for (let n = 0; n < 100; n++) {
              let a = n * 0.06283;
              rect(center + r * Math.cos(a), cy + r * Math.sin(a), 2, 2, edge);
            }
          const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
          if (eyeStrain && eyeStrain.drag !== grip) {
            eyeStrain.released ??= t;
            if (t - eyeStrain.released > .32) eyeStrain = null;
          }
          let rays = ['#ff6756', '#61e8dc', '#ffcd57'];
          for (let j = 0; j < 3; j++) {
            let col = on ? rays[j] : edge,
              b = 135 + 155 * j,
              l = 168 + 44 * o.focus[j],
              m = b - 50 + 20 * o.mirror[j],
              { d: dr, e: dy } = rayError(o, j);
            const blocked = eyeStrain?.drag.index === j && eyeTight(o, j);
            const force = blocked ? 1 - (t - (eyeStrain.released ?? t)) / .32 : 0;
            if (blocked && !reduced) {
              const d = eyeStrain.drag;
              const horizontal = d.part.startsWith('lens');
              const travel = horizontal ? d.x - d.a : d.y - d.b;
              const strain = Math.tanh(travel / 25) * 5 + Math.sin((t - eyeStrain.start) * 77) * 3;
              if (horizontal) l += Math.round(strain * force);
              else m += Math.round(strain * force);
            }
            let x0 = center,
              y0 = cy + dy * 27;
            // Un seul bâti pour les deux axes, avec des glissières en acier bleui.
            const steelLight = '#a4b2b6', steelMid = '#58616c', steelDark = '#30333d';
            panel(132, b - 67, 398, 135, steelDark);
            rect(136, b - 63, 390, 2, '#73777b');
            rect(136, b + 61, 390, 3, '#20232b');
            rect(142, b - 55, 267, 109, ink);
            rect(144, b - 53, 263, 4, '#181921');
            rect(443, b - 55, 73, 110, ink);
            for (const x of [140, 521]) {
              bolt(x, b - 59);
              bolt(x, b + 59);
            }
            // La bride s'élargit autour de la vis puis rejoint le rail du bas.
            const sy = eyeScrewY(j);
            rect(411, b - 61, 30, 122, '#22232c');
            rect(415, b - 58, 21, 112, steelMid);
            rect(416, b - 58, 2, 112, steelLight);
            rect(422, b - 28, 8, 77, steelDark);
            rect(424, b - 23, 3, 68, '#171922');
            for (let k = 0; k < 8; k++) {
              rect(406 + k, sy + 11 + k, 37 - k * 2, 1, steelMid);
            }
            rect(406, b - 61, 37, 30, steelMid);
            rect(407, b - 61, 35, 2, steelLight);
            dot(eyeScrewX, sy + 1, 16, steelLight);
            dot(eyeScrewX, sy, 16, '#191a21');
            dot(eyeScrewX, sy, 14, '#39353a');
            rect(145, b + 26, 291, 14, ink);
            rect(146, b + 28, 288, 9, steelMid);
            rect(146, b + 29, 288, 2, steelLight);
            rect(146, b + 34, 288, 2, steelDark);
            rect(146, b + 39, 261, 2, '#96704b');
            for (let k = 0; k <= 20; k++) {
              rect(167 + k * 11, b + 41, k % 4 ? 1 : 3, k % 4 ? 3 : 7, k % 4 ? edge : bone);
              rect(501, b - 50 + k * 5, k % 4 ? 4 : 10, k % 4 ? 1 : 2, k % 4 ? edge : bone);
            }
            panel(412, b + 23, 27, 21, steelMid);
            bolt(425, b + 33);
            rect(469, b - 58, 16, 117, steelDark);
            rect(471, b - 58, 11, 117, steelMid);
            rect(472, b - 58, 3, 117, steelLight);
            rect(479, b - 58, 2, 117, '#383e48');
            for (const y of [b - 62, b + 55]) panel(464, y, 26, 9, steelMid);
            panel(132, b - 16, 24, 33, steelMid);
            dot(149, b, 11, ink);
            dot(149, b, 9, '#ac8251');
            dot(149, b, 7, col);
            rect(146, b - 5, 5, 2, pale);
            if (on) {
              for (let k of [-1, 0, 1]) {
                rod(153, b + k * 8, l, b + k * 15, 2, col);
                rod(l, b + k * 15, 477, m + dr * k * 3, 2, col);
                rod(477, m + dr * k * 3, x0, y0 + dr * k * 13, 2, col);
              }
              for (let k = 0; k < 4; k++) {
                let q = (t * 1.35 + k * 0.25) % 1;
                rect(476 + q * (x0 - 477), m + q * (y0 - m), 4, 4, pale);
              }
            }
            for (let k = -26; k <= 26; k++) {
              const w = 2 + Math.round(9 * (1 - (k * k) / 676));
              rect(l - w - 1, b + k, w * 2 + 3, 1, '#13262d');
              rect(l - w, b + k, w * 2, 1, on ? '#22535a' : cold);
              rect(l - w + 1, b + k, w, 1, on ? green[1] : steelMid);
              rect(l - w + 2, b + k, 2, 1, on ? glass : edge);
              if (k > -19 && k < -5) rect(l - w + 5, b + k, 2, 1, '#e1fffa');
              if (w > 7) rect(l + w - 3, b + k, 1, 1, '#7dbdb8');
            }
            for (const y of [b - 29, b + 20]) {
              panel(l - 9, y, 19, 9, '#90613c');
              rect(l - 6, y + 2, 11, 2, '#f2cc89');
            }
            panel(l - 20, b + 24, 41, 22, steelMid);
            rect(l - 17, b + 26, 35, 2, steelLight);
            rect(l - 17, b + 40, 35, 3, steelDark);
            for (let n = -2; n <= 2; n++) {
              rect(l + n * 6 - 1, b + 29, 4, 11, '#22252c');
              rect(l + n * 6 - 1, b + 29, 2, 9, '#dfc296');
            }
            const angle = dy * 5 + 10 * (j - 1);
            rod(456, m + angle, 497, m - angle, 12, ink);
            rod(456, m + angle, 497, m - angle, 8, steelMid);
            rod(456, m + angle - 2, 497, m - angle - 2, 4, on ? glass : edge);
            dot(477, m, 10, ink);
            dot(477, m, 8, '#b78855');
            dot(477, m - 1, 6, steelDark);
            dot(477, m - 1, 4, col);
            rect(474, m - 4, 3, 2, pale);
            if (blocked) {
              p.save();
              p.globalAlpha *= force;
              const glow = p.createRadialGradient(eyeScrewX, sy, 10, eyeScrewX, sy, 39);
              glow.addColorStop(0, '#ff3518ed');
              glow.addColorStop(1, '#ff321000');
              rect(eyeScrewX - 39, sy - 39, 78, 78, glow);
              const horizontal = eyeStrain.drag.part.startsWith('lens');
              for (const side of [-1, 1]) {
                if (horizontal) rect(l + side * 24 - 2, b + 23, 4, 23, '#ff6942');
                else rect(462, m + side * 21 - 2, 30, 4, '#ff6942');
              }
              p.restore();
            }
            p.save();
            p.translate(eyeScrewX, sy);
            p.scale(.64, .64);
            screwHead(0, 0, o.tension[j] * 5);
            p.restore();
          }
          if (on) {
            expose(p, o);
            if (!o.done[1] && o.exposure > 0) {
              p.beginPath();
              p.arc(center, cy, 132, -Math.PI / 2,
                -Math.PI / 2 + 2 * Math.PI * Math.min(1, o.exposure / eyeExposureTime));
              p.strokeStyle = '#ffdf9a';
              p.lineWidth = 5;
              p.stroke();
            }
            for (let side of [-1, 1]) {
              rect(center + side * 123 - 6, cy - 1, 13, 2, bone);
              if (!o.done[1]) {
                // Le filet sombre détache la mire des ailes, même en pleine lumière.
                for (const outline of [1, 0]) {
                  const color = outline ? ink : '#fff1be';
                  for (let k = 0; k < 7; k++) {
                    const x = center + side * (46 + 10 * k);
                    rect(x - 3 - outline, cy - 1 - outline, 6 + 2 * outline, 3 + 2 * outline, color);
                  }
                  for (let k = -13; k <= 13; k++) {
                    const x = center + side * (30 - Math.round(k * k * .085));
                    rect(x - 2 - outline, cy + k - 1 - outline, 5 + 2 * outline, 3 + 2 * outline, color);
                  }
                  rect(center + side * 31 - 5 - outline, cy - 2 - outline, 11 + 2 * outline, 5 + 2 * outline, color);
                }
              }
              rect(center - 1, cy + side * 123 - 6, 2, 13, bone);
            }
          }
          for (let j = 0; j < 12; j++) {
            let a = (j * Math.PI) / 6,
              s = (o.done[1] ? 0.55 : 0.12) * o.level[1];
            let x = center + Math.cos(a) * 153,
              y = cy + Math.sin(a) * 153;
            rod(x, y, center + Math.cos(a + s) * 126, cy + Math.sin(a + s) * 126, 12, iron);
            bolt(x, y);
          }
          if (o.done[1] && on) {
            p.save();
            p.translate(-1920, 594);
            iris(p, 6, 27, t);
            p.restore();
          } else if (!on) {
            rect(center - 105, cy - 5, 210, 10, iron);
            rect(center - 93, cy, 186, 3, bone);
          }
          if (!o.done[1]) drawEyeDust(p, o, center, cy);
          if (cleanGlassGlint?.glass === o) {
            const progress = (performance.now() - cleanGlassGlint.start) / 870;
            if (progress >= 1) cleanGlassGlint = null;
            else {
              const sweep = reduced ? 0 : (progress * 2 - 1) * 182;
              const alpha = Math.sin(progress * Math.PI);
              p.save();
              p.beginPath();
              p.arc(center, cy, 132, 0, Math.PI * 2);
              p.clip();
              p.globalAlpha *= alpha;
              p.translate(center + sweep, cy);
              p.rotate(.43);
              const shine = p.createLinearGradient(-53, 0, 53, 0);
              shine.addColorStop(0, '#d4fcff00');
              shine.addColorStop(.4, '#a3f4ff66');
              shine.addColorStop(.52, '#fff9ddda');
              shine.addColorStop(.64, '#cdfcff55');
              shine.addColorStop(1, '#d4fcff00');
              rect(-53, -205, 106, 410, shine);
              p.restore();
            }
          }
          if (!o.done[1] && eyeGauge >= 0) {
            const j = eyeGauge, y = eyeScrewY(j);
            panel(eyeGaugeX - 13, y - 18, eyeGaugeWidth + 26, 36, steel);
            rect(eyeGaugeX, y - 4, eyeGaugeWidth + 1, 8, ink);
            for (let i = 0; i <= 8; i++) rect(eyeGaugeX + i * 14, y - 9, 1, 4, edge);
            const knob = eyeGaugeX + eyeGaugeWidth * o.tension[j];
            rect(knob - 5, y - 10, 11, 20, ink);
            rect(knob - 3, y - 8, 7, 16, bone);
          }
          if (o.done.every(Boolean)) {
            const lamp = projector(o);
            const x = lamp.x, y = lamp.y;
            panel(578, 443, 337, 140, iron);
            rect(588, 453, 317, 120, ink);
            for (let k = 0; k < 12; k++) rect(604 + k * 26, 457, 2, 112, steel);
            rod(592, y, 897, y, 12, edge);
            rod(592, y, 897, y, 5, steel);
            panel(x - 34, y - 25, 68, 49, steel);
            dot(x, y, 21, ink);
            dot(x, y, 17, '#927248');
            dot(x, y, 13, o.done[1] ? '#ffeac0' : iron);
            dot(x - 4, y - 5, 5, paper);
            for (const side of [-1, 1]) bolt(x + side * 27, y);
            const cover = Math.round(164 * (1 - lamp.reveal));
            if (cover) for (const side of [-1, 1]) panel(side < 0 ? 582 : 910 - cover, 446, cover, 132, steel);
          }
          socket(1);
        }
        function hand() {
          bay(0, 'VIII    ·    LA MAIN');
          let live = o.level[0] > 0.96,
            condition = holdState(o);
          let age = o.broken || 0,
            rise = age ? easeEye(clamp01((age - 1.08) / 0.91)) : 1;
          let recoil = age ? clamp01(Math.min(age * 6, (2.35 - age) * 2.6)) : 0;
          let tryLift = live && !o.done[0] ? o.test : 0;
          if (tryLift > .08) {
            for (let j = 0; j < 5; j++) {
              const contactLoad = contact(o, j);
              const x = 78 + 82 * j;
              const color = contactLoad.squeeze ? '#ff7755' : contactLoad.gap ? '#d9ab66' : '#9ee1c2';
              const tug = Math.sin(t * (contactLoad.squeeze ? 43 : 15) + j) * (contactLoad.squeeze ? 4 : 2);
              rect(x - 9 + tug, 202, 18, 3, color);
            }
          }
          let lift = Math.round(
            o.lift * 76 + tryLift * (condition === 'held' ? 36 : condition === 'slip' ? 24 : 5),
          );
          let slip = condition === 'slip' ? tryLift : 0;
          const radius = o.radius ?? 62;
          let x0 = 650,
            y0 = 446 - radius - lift,
            ballY = y0 + Math.round(24 * slip + 264 * (1 - rise));
          const slipAge = handSlip?.hand === o ? net.age - handSlip.at : Infinity;
          if (slip && slipAge >= 0 && slipAge < .31 &&
              !matchMedia('(prefers-reduced-motion: reduce)').matches) {
            const fall = Math.min(1, slipAge / .19);
            const bounce = Math.max(0, (slipAge - .19) / .12);
            ballY -= Math.round(handSlip.height * (1 - fall ** 2) + 3 * Math.sin(Math.PI * bounce));
          }
          let looseSide = knuckles.reduce(
            (v, angle, j) => v + Math.cos(angle) * Math.min(1, contact(o, j).gap / 16),
            0,
          );
          let ballX = x0 + Math.round(slip * (looseSide * 6 + Math.sin(t * 21) * 3));
          let selected = grip?.part.startsWith('cord') ? grip.index : -1;
          cable(
            [
              [0, 64],
              [75, 64],
              [75, 119],
              [169, 119],
              [169, 183],
              [399, 183],
            ],
            amber,
            o.power[0] > 0,
          );
          cable(
            [
              [500, 0],
              [500, 70],
              [650, 70],
              [650, 139],
            ],
            red,
            live,
          );
          plate(480, 34, 330, 'VIII    ·    LA MAIN', bone);
          panel(24, 206, 426, 345, iron);
          rect(33, 215, 407, 323, ink);
          // Split cradle, with a second sphere fed from the lift below.
          let gap = Math.round(78 * clamp01(Math.min((age - 0.72) / 0.35, (2.21 - age) / 0.26)));
          panel(521, 470, 262, 74, iron);
          rect(566, 446, 168, 95, ink);
          if (!age) for (let k = 0; k < 8; k++) rect(580 + k * 19, 490, 7, 40, steel);
          for (let side of [-1, 1]) {
            let a = 650 + side * gap - (side < 0 ? 102 : 0);
            panel(a, 446, 102, 35, steel);
            for (let k = 0; k < 4; k++) rect(a + 12 + 21 * k, 456, 8, 14, ink);
          }
          if (age) {
            for (let side of [-1, 1]) {
              let a = 650 + side * 83;
              rect(a, 481, 5, 73, rim);
            }
            let base = ballY + radius;
            if (base < 552) panel(635, base, 30, 556 - base, iron);
            if (base < 552) panel(597, base, 106, 14, edge);
          }

          let tips = [];
          for (let j = 0; j < 5; j++) {
            let a = 78 + 82 * j,
              b = 244 + o.cord[j] * 43,
              q = contact(o, j);
            let col = !live ? rim : selected === j ? bone : amber[1];
            panel(a - 28, 220, 56, 310, cold);
            rect(a - 8, 231, 16, 283, ink);
            for (let k = 0; k <= 24; k++) rect(a + 11, 243 + k * 10.75, 7, 2, rim);
            rect(a - 3, 198, 6, b - 198, col);
            let tx = 542 + 53 * j,
              ty = 166 - lift;
            rod(a, 193, tx, ty, 7, ink);
            rod(a, 193, tx, ty, 3, col);
            shaft(a, 191, 19, o.cord[j] * 0.85, col);
            panel(a - 26, b - 14, 52, 28, iron);
            rect(a - 20, b - 6, 40, 11, col);
            for (let k = -1; k <= 1; k++) rect(a + k * 9, b - 5, 3, 9, steel);
            let angle = knuckles[j];
            let flex = q.squeeze > 0 ? Math.min(16, 3 + q.squeeze * 0.54) : 0;
            let dist = live
              ? radius +
                17 +
                Math.min(63, q.gap * 0.83) +
                (q.gap > 0 ? 3 : 0) -
                Math.min(4, Math.max(0, q.load) * 0.29) -
                flex
              : 142;
            dist += recoil * (152 - dist);
            let u = x0 + Math.cos(angle) * dist,
              v = y0 + Math.sin(angle) * dist;
            tips.push([tx, ty, u, v, col]);
          }
          panel(518, 113 - lift, 264, 103, iron);
          panel(534, 125 - lift, 230, 78, steel);
          for (let j = 0; j < 5; j++) {
            let a = 542 + j * 53;
            panel(a - 13, 135 - lift, 26, 72, iron);
            rect(a - 5, 144 - lift, 10, 48, tips[j][4]);
          }
          shaft(650, 162 - lift, 39, t * o.level[0], amber[1]);
          for (let j = 0; j < 5; j++) {
            let [a, b, u, v, c] = tips[j],
              mid = a + (j - 2) * 24,
              yy = (b + v) * 0.5 + 22;
            for (let [xx, zz, X, Y] of [
              [a, b + 38, mid, yy],
              [mid, yy, u, v],
            ]) {
              rod(xx, zz, X, Y, 34, ink);
              rod(xx, zz, X, Y, 26, iron);
              rod(xx - 5, zz, X - 5, Y, 7, bone);
              rod(xx + 7, zz, X + 7, Y, 3, c);
              dot(xx, zz, 17, ink);
              dot(xx, zz, 13, edge);
              bolt(xx, zz);
            }
            dot(u, v, 17, ink);
            dot(u, v, 14, c);
            dot(u, v, 8, iron);
            bolt(u, v);
          }
          if (!age || rise > 0) {
            p.save();
            p.beginPath();
            p.rect(450, 192, 361, 365);
            p.clip();
            // Draw the shell in radial strips. Each stressed pad dents only its contact patch.
            const stress = knuckles.map((_, j) => (live ? contact(o, j).squeeze : 0));
            const dent = stress.map((v) => (v > 0 ? Math.min(16, 3 + v * 0.54) : 0));
            let shell = limbsShell;
            let sig = radius + '|' + dent.map((v) => v.toFixed(2)).join(',');
            if (!shell || shell.sig !== sig) {
              let image = document.createElement('canvas');
              let center = radius + 3,
                core = radius - 20;
              image.width = image.height = center * 2;
              let ctx = image.getContext('2d');
              function spot(a, b, c) {
                ctx.fillStyle = c;
                ctx.fillRect(center - 1 + Math.round(a), center - 1 + Math.round(b), 2, 2);
              }
              for (let j = -core; j <= core; j++) {
                let a = Math.floor(Math.sqrt(core ** 2 - j * j));
                ctx.fillStyle = '#103434';
                ctx.fillRect(center - a, center + j, 2 * a + 1, 1);
              }
              for (let k = 0; k < 440; k++) {
                let a = (k * Math.PI) / 220,
                  dx = Math.cos(a),
                  dy = Math.sin(a),
                  deform = 0;
                for (let j = 0; j < 5; j++)
                  if (dent[j]) {
                    let align = dx * Math.cos(knuckles[j]) + dy * Math.sin(knuckles[j]);
                    if (align > 0.91) deform += dent[j] * ((align - 0.91) / 0.09) ** 2;
                  }
                let r = radius - deform;
                let light = dx + dy < -0.65;
                for (let d = core - 2; d <= r; d++) {
                  let c =
                    d > r - 3
                      ? light
                        ? paper
                        : green[2]
                      : d > r - 8
                        ? green[1]
                        : d > r - 13
                          ? '#1e565a'
                          : '#103434';
                  spot(dx * d, dy * d, c);
                }
              }
              shell = limbsShell = { sig, image };
            }
            const inner = radius - 5;
            if (!o.projected) reflectHand(p, ballX, ballY, inner);
            p.drawImage(shell.image, Math.round(ballX) - radius - 3, Math.round(ballY) - radius - 3);
            if (o.projected) {
              const glow = p.createRadialGradient(ballX, ballY, 0, ballX, ballY, radius * 1.65);
              glow.addColorStop(0, '#463929');
              glow.addColorStop(.58, '#ffcb6677');
              glow.addColorStop(1, '#ffc35c00');
              rect(ballX - radius * 2, ballY - radius * 2, radius * 4, radius * 4, glow);
              p.save();
              p.translate(ballX, ballY);
              p.scale(inner / 128, inner / 128);
              p.translate(-745, -290);
              p.globalCompositeOperation = 'screen';
              expose(p, o);
              p.restore();
            } else if (p.getTransform().a >= .6) {
              p.save();
              if (dent.some(Boolean)) {
                p.beginPath();
                for (let k = 0; k <= 96; k++) {
                  const angle = k * Math.PI / 48;
                  let r = inner;
                  for (let j = 0; j < 5; j++) {
                    const overlap = Math.max(0, (Math.cos(angle - knuckles[j]) - .91) / .09);
                    r -= dent[j] * overlap ** 2;
                  }
                  p.lineTo(ballX + r * Math.cos(angle), ballY + r * Math.sin(angle));
                }
                p.clip();
              }
              p.drawImage(mirrorBall, ballX - inner, ballY - inner);
              p.restore();
            }
            if (slip && tryLift > .08) {
              for (let j = 0; j < 5; j++) {
                const gap = contact(o, j).gap;
                if (gap <= 0) continue;
                const angle = knuckles[j], dx = Math.cos(angle), dy = Math.sin(angle);
                const x = ballX + (radius + 4) * dx, y = ballY + (radius + 4) * dy;
                rod(x - dy * 6, y + dx * 6, x + dy * 6, y - dx * 6, 3, amber[2]);
              }
            }
            for (let j = 0; j < 5; j++) {
              let a = knuckles[j],
                dx = Math.cos(a),
                dy = Math.sin(a),
                q = contact(o, j);
              if (!live || age || q.gap > 0) continue;
              let r = radius - dent[j],
                u = ballX + r * dx,
                v = ballY + r * dy;
              let width = 5 + Math.round(Math.min(14, q.load) * 0.44);
              rod(u - dy * width, v + dx * width, u + dy * width, v - dx * width, 4, bone);
              if (stress[j] <= 0) continue;
              glassFracture(p, u, v, a + Math.PI, radius, stress[j], j);
            }
            p.restore();
          }
          if (age && age < 1.53) {
            // Each shard follows its own ballistic arc, then bounces on the steel worktop.
            let rand = (j) => {
              let z = Math.sin(j * 73.42 + 8.8) * 6381;
              return z - Math.floor(z);
            };
            p.save();
            p.beginPath();
            p.rect(446, 65, 363, 494);
            p.clip();
            let oldR = o.oldRadius ?? 62;
            if (age < 0.08) dot(650, 446 - oldR, Math.floor(oldR - 1 + age * 140), pale);
            for (let j = 0; j < 83; j++) {
              let angle = j * 2.39996,
                r = oldR * 0.9 * Math.sqrt(rand(j)),
                vx = Math.cos(angle) * (60 + rand(j + 1) * 320),
                vy = Math.sin(angle) * (95 + rand(j + 8) * 259) - 158;
              let x = 650 + Math.cos(angle) * r + vx * age,
                y = 446 - oldR + Math.sin(angle) * r;
              let floor = x > 554 && x < 747 && age < 0.8 ? 445 : 552;
              let hit = (-vy + Math.sqrt(vy * vy + 1340 * (floor - y))) / 670;
              let u = age - hit;
              if (u < 0) y += vy * age + 335 * age * age;
              else {
                let bounce = (vy + 670 * hit) * (0.25 + 0.26 * rand(j + 12));
                y = floor + Math.min(0, -bounce * u + 335 * u * u);
              }
              let q = angle + age * (rand(j + 4) - 0.5) * 29;
              let size = (3 + rand(j + 5) * 12) * clamp01((1.53 - age) * 2.5);
              let X = Math.cos(q),
                Y = Math.sin(q);
              let sheen = Math.sin(3 * q) > 0.65;
              for (let k = 0; k < size; k++) {
                let width = (1 - k / size) * size * 0.6;
                let a = x + X * k,
                  b = y + Y * k;
                rod(a, b, a - Y * width, b + X * width, 2, sheen ? paper : j % 5 ? green[1] : green[2]);
                rect(a, b, 2, 2, sheen ? pale : green[2]);
              }
            }
            p.restore();
          }

          panel(812, 315, 120, 222, iron);
          rect(861, 342, 17, 162, ink);
          let y = 357 + Math.round(o.test * 98);
          panel(823, y - 16, 98, 36, live ? ruby : steel);
          rect(835, y - 6, 72, 9, red[0]);
          if (!o.done[0]) {
            for (let j = 0; j < 14; j++) rect(851 + j, 489 + j, 30 - j * 2, 1, bone);
          } else if (live && net.exterior) {
            p.save();
            p.translate(-1920, -594);
            eyes[7][1] = 594 + y0;
            iris(p, 7, 25, t);
            p.restore();
          }
          socket(0);
        }
        for (let i = 0; i < 2; i++) {
          let j = i ? 5 : 6,
            x = 1920 + spineX(j),
            side = i ? -1 : 1;
          cable(
            [
              [x, levels[j] + side * 174],
              [x, i ? 0 : 594],
            ],
            red,
            true,
          );
        }
        if (view.target === 2 || view.z < 1) {
          for (let i = 0; i < 2; i++) {
            let a = 1920 + spineX(i ? 5 : 6),
              b = i ? 24 : 571;
            panel(a - 47, b - 18, 94, 36, iron);
            textAt(a, b + 6, i ? '▲ VII' : '▼ VIII', paper, 17);
          }
        }
        if ((view.y ?? 297) - 297 / view.z < 0) {
          p.save();
          p.translate(1920, -594);
          optics();
          p.restore();
        }
        if ((view.y ?? 297) + 297 / view.z > 594) {
          p.save();
          p.translate(1920, 594);
          hand();
          p.restore();
        }
      }
    }
  }

  const opticsState = net.forge?.organs;
  if (opticsState?.done.every(Boolean) && !opticsState.projected) {
    const lamp = projector(opticsState);
    const [sx, sy] = projectionSpot(opticsState);
    const ax = 1920 + lamp.x, ay = lamp.y - 594;
    const bx = 1920 + sx, by = sy + 594;
    p.save();
    p.globalCompositeOperation = 'screen';
    p.beginPath();
    p.moveTo(ax - 6, ay);
    p.lineTo(ax + 6, ay);
    p.lineTo(bx + 29, by);
    p.lineTo(bx - 29, by);
    p.closePath();
    p.fillStyle = '#ffd98738';
    p.fill();
    p.strokeStyle = '#ffe299aa';
    p.lineWidth = 3;
    p.beginPath();
    p.moveTo(ax, ay);
    p.lineTo(bx, by);
    p.stroke();
    dot(bx, by, 30, '#ffc35b55');
    dot(bx, by, 17, '#ffdf9a99');
    dot(bx, by, 7, '#fff8d0');
    p.restore();
  }
  if (fallAge < Infinity && !column.clothTaken) {
    const sponge = spongeDrop(fallAge);
    if (fallAge >= columnSponge.duration) {
      p.fillStyle = '#151016';
      p.beginPath();
      p.ellipse(columnSponge.x, columnSponge.floor + 12, 42, 8, 0, 0, Math.PI * 2);
      p.fill();
      const glow = p.createRadialGradient(sponge.x, sponge.y, 3, sponge.x, sponge.y, 62);
      glow.addColorStop(0, '#ffcb7077');
      glow.addColorStop(1, '#ffcb7000');
      rect(sponge.x - 62, sponge.y - 62, 124, 124, glow);
    }
    paintSponge(p, sponge.x, sponge.y, sponge.angle, 2.25);
  }
  if (p === pen && wide && !fly && view.target === 0 && net.autonomous) {
    if (!net.centralReveal || net.centralReveal === true) net.centralReveal = { start: t };
    const light = net.centralReveal;
    if (h.controlsSolved) light.stop ??= t;
    const strength = Math.min(1, (t-light.start)/.7, Math.max(0, 1-(t-(light.stop ?? t))/1.4));
    if (strength > 0) {
      p.save();
      p.translate(479,173);
      p.scale(1,1.22);
      const shade = p.createRadialGradient(0,0,66,0,0,230);
      shade.addColorStop(0,'#090a1100');
      shade.addColorStop(.38,'#090a1110');
      shade.addColorStop(.74,'#090a11af');
      shade.addColorStop(1,'#090a11dc');
      p.globalAlpha = strength;
      p.fillStyle = shade;
      p.fillRect(-600,-240,1200,670);
      p.restore();

      p.save();
      p.globalAlpha = strength;
      const lampBeam = p.createLinearGradient(0,56,0,289);
      lampBeam.addColorStop(0,'#fff4c48a');
      lampBeam.addColorStop(.58,'#ffda8050');
      lampBeam.addColorStop(1,'#ffc16400');
      p.globalCompositeOperation = 'screen';
      p.fillStyle = lampBeam;
      p.beginPath();
      p.moveTo(460,58);
      p.lineTo(498,58);
      p.lineTo(589,289);
      p.lineTo(371,289);
      p.closePath();
      p.fill();
      p.translate(478,170);
      p.scale(1.02,1.2);
      const pool = p.createRadialGradient(0,0,0,0,0,116);
      pool.addColorStop(0,'#ffe9ae6b');
      pool.addColorStop(.55,'#ffce7540');
      pool.addColorStop(1,'#ffca6400');
      p.fillStyle = pool;
      p.fillRect(-116,-116,232,232);
      p.restore();

      p.save();
      p.globalAlpha = strength;
      rect(475,32,8,19,'#1c191b');
      panel(453,45,52,17,'#544839');
      bolt(459,51);
      bolt(499,51);
      rect(461,56,36,4,'#ffba57');
      rect(464,56,30,2,'#fff3c9');
      p.restore();

      p.save();
      p.beginPath();
      p.rect(0,0,960,594);
      for (const [a,b] of taps) {
        p.moveTo(a+31,b);
        p.arc(a,b,31,0,2*Math.PI);
      }
      p.clip('evenodd');
      p.globalCompositeOperation = 'screen';
      p.globalAlpha = strength * .64;
      for (const [a,b,w,h,color] of litPipes) rect(a,b,w,h,color);
      p.restore();

      if (h.starved) {
        const alarm = p.createRadialGradient(479,458,28,479,458,184);
        alarm.addColorStop(0,'#ff43213e');
        alarm.addColorStop(1,'#ec371800');
        p.globalAlpha = .68+.32*Math.sin(t*7);
        rect(295,312,368,280,alarm);
        p.globalAlpha = 1;
        const warning = p.createRadialGradient(788,403,12,788,403,128);
        warning.addColorStop(0,'#ff401e57');
        warning.addColorStop(1,'#ff291000');
        rect(660,275,256,256,warning);
        for (const y of [362,443]) {
          dot(788,y,8,ink);
          dot(788,y,5,Math.sin(t*7)>0 ? '#ff6138' : '#932423');
        }
      }
      const lamps = [
        ['#fff0a5','#ffc04d','#ffac2748'],
        ['#d3fbff','#56cbfa','#3db6ff45'],
        ['#ffd4c3','#ff6454','#ff45394e'],
      ];
      taps.forEach(([a,b], i) => {
        const [core,rimColor,spill] = lamps[i];
        const angle = angles[i];
        const lampX = a + 19*Math.cos(angle), lampY = b + 19*Math.sin(angle);
        p.save();
        p.globalAlpha = strength;
        beam(a,b,21,angle,9,'#171519');
        beam(a,b,20,angle,5,rimColor);
        dot(a,b,6,'#575252');
        dot(lampX,lampY,9,'#171519');
        dot(lampX,lampY,7,rimColor);
        dot(lampX-1,lampY-1,4,core);

        p.globalCompositeOperation = 'screen';
        const glow = p.createRadialGradient(lampX,lampY,4,lampX,lampY,31);
        glow.addColorStop(0,rimColor + '76');
        glow.addColorStop(.55,spill);
        glow.addColorStop(1,rimColor + '00');
        p.fillStyle = glow;
        p.fillRect(lampX-31,lampY-31,62,62);
        p.restore();
      });
    }
  }
  p.restore();
  function shadowColor() {
    return '#252023';
  }
}
