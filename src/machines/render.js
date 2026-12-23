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
  const mod = (a, b) => ((a % b) + b) % b;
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
  rect(0, 0, 960, 594, '#131416');
  for (let j = 0; j < 25; j++)
    for (let i = -1; i <= 15; i++) {
      let a = i * 68 + (j % 2) * 34,
        b = j * 25;
      rect(a, b, 66, 23, ['#1f1d21', '#221f23', '#19191d', '#1b191e'][(i * 13 + j * 3 + 17) % 4]);
      rect(a + 1, b + 1, 63, 1, '#2c272a');
    }
  for (let a of [5, 362, 584, 942, 290, 653]) {
    panel(a, -4, 12, 610, '#252328');
    for (let b = 10; b < 594; b += 58) bolt(a + 6, b);
  }
  for (let n = 0; n < 14; n++) {
    let a = 69 * n + 12,
      h = 14 + ((n * 23) % 54),
      b = n < 7 ? 238 : 0;
    for (let i = 0; i <= 120; i++) {
      let y = b + h * Math.sin((i * Math.PI) / 120);
      rect(a + i, y, 2, 4, ink);
      if (n % 3 == 0) rect(a + i, y, 1, 1, '#594138');
    }
  }
  for (let a of [36, 180, 704, 884]) {
    panel(a, 201, 14, 401, '#29282d');
    for (let b = 263; b < 600; b += 66) panel(a - 3, b, 20, 9);
  }
  for (let j = 0; j < 3; j++) {
    panel(0, 564 + j * 10, 960, 10, '#302c2e');
    for (let i = 0; i < 16; i++) rect(16 + i * 51, 569 + j * 10, 26, 2, ink);
  }
  function pipe(points, pal, clock, on, echo = 0) {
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
      for (let i = 0; i < n; i++) {
        let a = x + dx * i,
          b = y + dy * i,
          k = mod(at + i - clock, 32),
          head = echo ? beats.find((v) => v >= at + i && v < at + i + 54) : undefined;
        let color = echo
          ? head != null
            ? head - at - i < 12
              ? pal[2]
              : pal[1]
            : pal[0]
          : on
            ? k < 5
              ? pal[2]
              : k < 25
                ? pal[1]
                : pal[0]
            : '#222428';
        rect(a - 4 * Math.abs(dy), b - 4 * Math.abs(dx), dy ? 9 : 1, dx ? 9 : 1, color);
        rect(a - 5 * Math.abs(dy), b - 5 * Math.abs(dx), 1, 1, on ? pal[2] : '#404247');
        if (on && !echo && mod(i + at - clock * 1.36, 23) < 1) dot(a - 2 * dy, b - 2 * dx, 1, '#fffacf');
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
  for (let j = 0; j < 9; j++) rect(817, 377 + 7 * j, j % 2 ? 7 : 13, 1, paper);
  rect(749, 373, 3, 61, '#ffffff27');
  for (let b of [359, 437]) {
    panel(728, b, 120, 14);
    bolt(735, b + 7);
    bolt(839, b + 7);
  }
  plate(879, 300, 92, dec(h.filtered) + ' ml/s', green[2]);
  plate(788, 524, 172, dec(net.stock) + ' / ' + number(buffer()) + ' ml', green[2]);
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
  plate(171, 524, 176, number(net.credit) + ' ECHOS', '#efc179');
  valve(0, amber, P, 0, P / 2);
  valve(1, green, -P / 2, P / 2, P);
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
    panel(588, 260, 154, 24);
    rect(598, 270, 135, 6, ink);
    for (let n = 0; n < 9; n++) rect(604 + n * 15, 263, 2, 6, n <= h.split * 8 ? green[2] : ink);
    rect(604, 270, 120 * h.split, 4, green[1]);
    panel(597 + 120 * h.split, 255, 15, 32, '#b97533');
    bolt(604 + 120 * h.split, 271);
    plate(660, 320, 76, Math.round(h.split * 100) + ' %', green[2]);
    rect(663, 283, 4, 15, edge);
  }
  for (let i = 0; i < 3; i++) {
    let [a, b] = boxes[i],
      on = net.unlocked[i],
      lit = focus == i && on,
      k = [amber, green, red][i];
    panel(a - 9, b - 8, 338, 217, lit ? k[2] : '#544b43');
    rect(a - 2, b - 2, 324, 202, ink);
    p.drawImage(group[i].cv, 0, 0, 320, 198, a, b, 320, 198);
    if (i === 0) {
      // The service bay fits between the collector and the central piston.
      p.drawImage(group[i].cv, 320, 62, 72, 136, a + 327, b + 130, 28, 68);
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
      let y = Math.round(204 + drop * 113);
      for (let x of [291, 405]) {
        panel(x, 105, 24, y - 94, edge);
        rect(x + 5, 110, 3, y - 109, bone);
        panel(x - 10, 100, 44, 55, iron);
      }
      panel(255, y - 23, 210, 82, iron);
      for (let x of [270, 450]) for (let dy of [-9, 40]) bolt(x, y + dy);
      panel(316, y + 50, 88, 16, amber[1]);
      for (let i = 0; i < 11; i++) rect(317 + i * 8, y + 53, 4, 8, ink);
      function die(x, y, n, color) {
        dot(x, y, 30, ink);
        dot(x, y, 26, iron);
        dot(x, y, 23, ink);
        for (let j = -15; j <= 15; j++) {
          let w =
            n === -1
              ? 15 - Math.abs(j)
              : n === 0
                ? Math.floor(Math.sqrt(225 - j * j))
                : Math.floor((j + 15) / 2);
          rect(x - w, y + j, 2 * w + 1, 1, color);
        }
      }
      die(360, y + 12, targetDie(f), bone);
      for (let i = 0; i < 3; i++) {
        dot(316 + 44 * i, 87, 12, ink);
        dot(316 + 44 * i, 87, 8, i < f.locks ? green[2] : red[0]);
      }
      panel(69, 388, 580, 59);
      rect(83, 404, 550, 18, ink);
      let cx = Math.round(360 + 106 * f.slide);
      panel(cx - 166, 380, 332, 79, hotPart === 'die' || grip?.part === 'die' ? amber[1] : iron);
      for (let i = -1; i <= 1; i++) {
        let x = cx + i * 106;
        panel(x - 48, 386, 96, 66);
        die(x, 418, -i, i === -f.slide && f.hit ? (f.ok ? green[2] : ruby) : amber[2]);
      }
      for (let i = -1; i <= 1; i++) dot(360 + 106 * i, 479, 6, f.slide === i ? amber[2] : ink);
      if (f.hit)
        for (let i = 0; i < 27; i++) {
          let d = (1 - f.hit) * 110;
          rect(
            360 + d * Math.cos(i * 13) * 1.6,
            379 - d * Math.sin(i * 3) + d * d * 0.004,
            4,
            3,
            f.ok ? bone : ruby,
          );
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
      plate(
        790,
        480,
        172,
        f.bones ? '' : f.locks === 3 ? '◆  ' + number(f.steps - 3) : f.locks + ' / 3',
        green[2],
      );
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
    if (f.bones && view.x + 480 / view.z > 1920) {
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
        let slide = d ? d.y - d.b : 0,
          gap = activeSpine ? v.gap : 0;
        if (d?.part.startsWith('rib')) gap = clamp01((slide * (d.part[3] === 'U' ? -1 : 1)) / 55);
        let fault = v.fault > 0,
          lit = v.hit > 0,
          colour = fault ? '#ff6047' : lit ? '#e1fff0' : spineOK(v) ? green[2] : amber[1];
        let radius = 105 + Math.round(Math.sin((j + 1) * 0.233) * 62);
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
          let len = Math.max(105, stretch);
          for (let k = 27; k < len; k++) {
            let a = x + Math.sin((k / len) * 3.14) * (15 + 6 * v.hit),
              b = y + side * k;
            rect(a - 9, b, 19, 1, ink);
            rect(a - 6, b, 13, 1, iron);
            rect(a - 5, b, 5, 1, bone);
            rect(a + 2, b, 2, 1, lit && Math.abs(k / len - (1 - v.hit) * 2) < 0.18 ? green[2] : red[0]);
          }
          let tip = y + side * len;
          dot(x, tip, 10, ink);
          dot(x, tip, 7, iron);
          dot(x, tip, 4, fault ? ruby : lit ? green[2] : red[0]);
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
        let ax = x + Math.cos(ang) * 15,
          ay = y + Math.sin(ang) * 15;
        for (let side of [-1, 1]) beam(ax, ay, 11, ang + Math.PI + side * 0.74, 3, paper);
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
          if (!v.pin && spineOK(v)) {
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
      plate(
        777,
        544,
        160,
        (activeSpine ? prefix : f.bones) + ' / 12    × ' + number(columnOutput(f)),
        n.alive ? green[2] : amber[2],
      );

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
        function cable(path, pal, on) {
          for (let j = 1; j < path.length; j++) {
            let [a, b] = path[j - 1],
              [u, v] = path[j],
              w = Math.abs(u - a),
              h = Math.abs(v - b);
            for (let [r, c] of [
              [11, ink],
              [8, edge],
              [6, steel],
              [4, on ? pal[1] : cold],
            ])
              rect(Math.min(a, u) - r, Math.min(b, v) - r, w + r * 2, h + r * 2, c);
            if (on)
              for (let k = (t * 134) % 48; k < w + h; k += 48)
                rect(a + Math.sign(u - a) * k - 3, b + Math.sign(v - b) * k - 3, 6, 6, pal[2]);
            if (j < path.length - 1) {
              dot(u, v, 13, ink);
              dot(u, v, 10, iron);
              bolt(u, v);
            }
          }
        }
        function socket(i) {
          let pal = i ? green : amber,
            on = o.power[i] > 0,
            live = on ? pal[2] : Math.sin(t * 5) > 0 ? amber[2] : rim;
          panel(23, 74, 104, 111, iron);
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
              [0, 119],
              [74, 119],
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
          let rays = ['#ff6756', '#61e8dc', '#ffcd57'];
          for (let j = 0; j < 3; j++) {
            let col = on ? rays[j] : edge,
              b = 135 + 155 * j,
              l = 168 + 44 * o.focus[j],
              m = b - 50 + 20 * o.mirror[j],
              dr = o.focus[j] - focal[j],
              dy = o.mirror[j] - aim[j];
            let x0 = center,
              y0 = cy + dy * 20;
            panel(133, b - 66, 288, 133, steel);
            rect(141, b - 57, 273, 113, ink);
            panel(430, b - 65, 99, 130, iron);
            rect(448, b - 54, 60, 108, ink);
            for (let k = 0; k < 6; k++) {
              rect(166 + k * 44, b + 32, 4, 10, edge);
              rect(501, b - 50 + k * 20, 13, 2, edge);
            }
            rect(148, b + 25, 256, 7, rim);
            rect(150, b + 27, 252, 3, steel);
            panel(133, b - 15, 26, 30, iron);
            dot(150, b, 8, col);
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
              let w = 2 + Math.round(9 * (1 - (k * k) / 676));
              rect(l - w, b + k, w * 2, 1, on ? green[1] : cold);
              rect(l - w, b + k, 3, 1, on ? glass : edge);
            }
            panel(l - 20, b + 22, 40, 25, on ? iron : steel);
            for (let n = -1; n <= 1; n++) rect(l + n * 7, b + 28, 3, 11, bone);
            panel(469, b - 61, 15, 122, steel);
            let angle = dy * 5 + 10 * (j - 1);
            rod(456, m + angle, 497, m - angle, 11, ink);
            rod(456, m + angle, 497, m - angle, 6, on ? glass : edge);
            dot(477, m, 7, col);
            bolt(477, m);
          }
          if (on) {
            expose(p, o);
            for (let side of [-1, 1]) {
              rect(center + side * 123 - 6, cy - 1, 13, 2, bone);
              if (!o.done[1]) {
                for (let k = 0; k < 8; k++) rect(center + side * (43 + 10 * k), cy, 4, 1, '#b8b2a1');
                for (let k = -13; k <= 13; k++) {
                  let w = 30 - Math.round(k * k * 0.085);
                  rect(center + side * w, cy + k, 2, 1, '#d9cbb1');
                }
                rect(center + side * 31 - 3, cy, 7, 1, pale);
              }
              rect(center - 1, cy + side * 123 - 6, 2, 13, bone);
            }
          }
          socket(1);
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
        }
        function hand() {
          bay(0, 'VIII    ·    LA MAIN');
          let live = o.level[0] > 0.96,
            condition = holdState(o);
          let age = o.broken || 0,
            rise = age ? easeEye(clamp01((age - 1.08) / 0.91)) : 1;
          let recoil = age ? clamp01(Math.min(age * 6, (2.35 - age) * 2.6)) : 0;
          let tryLift = live && !o.done[0] ? o.test : 0;
          let lift = Math.round(
            o.lift * 76 + tryLift * (condition === 'held' ? 36 : condition === 'slip' ? 24 : 5),
          );
          let slip = condition === 'slip' ? tryLift : 0;
          const radius = o.radius ?? 62;
          let x0 = 650,
            y0 = 446 - radius - lift,
            ballY = y0 + Math.round(24 * slip + 264 * (1 - rise));
          let looseSide = knuckles.reduce(
            (v, angle, j) => v + Math.cos(angle) * Math.min(1, contact(o, j).gap / 16),
            0,
          );
          let ballX = x0 + Math.round(slip * (looseSide * 6 + Math.sin(t * 21) * 3));
          let selected = grip?.part.startsWith('cord') ? grip.index : -1;
          cable(
            [
              [0, 119],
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
          socket(0);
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
            p.drawImage(shell.image, Math.round(ballX) - radius - 3, Math.round(ballY) - radius - 3);
            let drift = slip * 6 * Math.sin(t * 15);
            for (let j = 0; j < 7; j++)
              for (let k = 0; k < 10; k++) {
                let a = t * 0.3 + j + k * 0.03;
                rect(
                  ballX + radius * 0.65 * Math.cos(a),
                  ballY + drift + radius * 0.65 * Math.sin(a),
                  2,
                  2,
                  green[2],
                );
              }
            dot(ballX, ballY + drift, 19, red[0]);
            dot(ballX, ballY + drift, 10 + Math.round(3 * Math.sin(t * 4)), ruby);
            dot(ballX - radius * 0.35, ballY - radius * 0.48, 7, pale);
            dot(ballX - radius * 0.52, ballY - radius * 0.31, 3, pale);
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
              let length = ((16 + stress[j] * 3.7) * radius) / 62;
              let x = u,
                y = v;
              for (let k = 1; k <= 5; k++) {
                let offset = k % 2 ? 4 : -3,
                  dist = (length * k) / 5;
                let a1 = u - dx * dist - dy * offset,
                  b1 = v - dy * dist + dx * offset;
                rod(x, y, a1, b1, 4, ink);
                rod(x, y, a1, b1, 2, pale);
                if (k === 2 || k === 4) {
                  let branch = (k === 2 ? 1 : -1) * length * 0.36;
                  rod(a1, b1, a1 - dx * 9 - dy * branch, b1 - dy * 9 + dx * branch, 2, paper);
                }
                x = a1;
                y = b1;
              }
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
          } else if (live) {
            p.save();
            p.translate(-1920, -594);
            eyes[7][1] = 594 + y0;
            iris(p, 7, 25, t);
            p.restore();
          }
        }
        if (view.z < 1 || view.target >= 3) {
          cable(
            [
              [768, 0],
              [768, -475],
              [1920, -475],
            ],
            green,
            o.power[1] > 0,
          );
          cable(
            [
              [12, 163],
              [12, 713],
              [1920, 713],
            ],
            amber,
            o.power[0] > 0,
          );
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

  p.restore();
  function shadowColor() {
    return '#252023';
  }
}
