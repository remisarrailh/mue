// The collector and the cavern share one shutter. Its first half-second of
// travel withdraws the two bolts. Reversing the motor reverses the sequence.
function advanceGate(s, dt) {
  const before = s.vent;
  s.vent = Math.max(0, Math.min(2.12, before + (s.off ? dt : -dt * 1.8)));
  s.door = smoothHull((s.vent - 0.56) / 1.56);
  if (before === s.vent) return;
  if (before <= 0.56 !== s.vent <= 0.56) clank(152, 0.36);
  if (s.vent === 0 || s.vent === 2.12) clank(62, 0.64);
}

// Coordinates in the cavern's 608 x 824 reference frame.
function drawGate(g, s, cx, cy, t, knock) {
  const ivory = '#f9e3b0',
    amber = '#ffb449',
    blue = '#78e5d0',
    ink = '#0d0b14';
  function r(x, y, w, b, c) {
    g.fillStyle = c;
    g.fillRect(Math.floor(x), Math.floor(y), w, b);
  }
  function line(x, y, a, b, w, c) {
    let n = Math.max(Math.abs(x - a), Math.abs(y - b), 1);
    for (let j = 0; j <= n; j++) r(x + ((a - x) * j) / n, y + ((b - y) * j) / n, w, w, c);
  }
  function panel(x, y, w, b, c) {
    r(x, y, w, b, ink);
    r(x + 1, y + 1, w - 2, b - 2, c);
    r(x + 2, y + 2, w - 4, b - 4, '#211d26');
  }
  // A single exposed feed links the gauge to both retaining bolts.
  let running = !s.off,
    cycle = (s.phase / 3) % 1;
  let surge = running ? Math.max(0, 1 - Math.abs(cycle - 0.84) * 8) : 0;
  let heat = running ? '#cf4b2f' : '#473c40',
    metal = '#736056';
  function pipe(x, y, w, b) {
    r(x, y, w, b, ink);
    r(x + 2, y + 2, w - 4, b - 4, metal);
    r(x + 4, y + 4, w - 8, b - 8, heat);
  }
  let px = 558 - cx,
    py = 704 - cy;
  pipe(487 - cx, 651 - cy, 86, 16);
  pipe(px, 651 - cy, 16, 61);
  for (let i = 0; i < 3; i++) {
    let u = Math.floor((cycle * 128 + i * 43) % 128);
    if (running) {
      if (u < 72) r(492 - cx + u, 657 - cy, 9, 4, ivory);
      else r(px + 6, 657 - cy + u - 72, 4, 9, ivory);
    }
  }
  for (let a of [503, 533, 559]) {
    r(a - cx, 649 - cy, 6, 20, ink);
    r(a - cx + 1, 650 - cy, 3, 18, '#8e7757');
  }
  for (let a of [668, 691]) {
    r(px - 2, a - cy, 20, 7, ink);
    r(px - 1, a - cy + 1, 18, 3, metal);
  }
  // Recessed passage, with a second, smaller frame beyond the threshold.
  let left = 528 - cx,
    bottom = 824 - cy;
  panel(left, py, 78, 120, '#86715a');
  for (let j = 0; j < 5; j++) {
    let n = j * 4;
    r(
      left + 7 + n,
      py + 34 + n,
      64 - 2 * n,
      86 - 2 * n,
      ['#143137', '#376463', '#498582', '#75ccb5', '#fff5ba'][j],
    );
  }
  for (let side of [-1, 1])
    for (let i = 0; i < 8; i++) {
      let a = left + 39 + side * (14 + 3 * i);
      line(a, bottom - 18 + 2 * i, a, bottom - 17 + 2 * i, 2, blue);
    }
  for (let j = 0; j < 9; j++) r(left + 9, bottom - 2 * j - 2, 60, 1, '#335859');
  let lift = Math.floor(80 * s.door),
    kick = knock && t - knock < 0.18 ? Math.round(Math.sin(t * 90) * 2) : 0;
  g.save();
  g.beginPath();
  g.rect(left, py + 34, 78, 86);
  g.clip();
  for (let j = 0; j < 8; j++) {
    let a = left + 7 + kick,
      b = py + 40 + j * 10 - lift;
    panel(a, b, 64, 10, j % 2 ? '#695754' : '#91765d');
    r(a + 7, b + 3, 50, 3, '#493937');
    r(a + 9, b + 3, 46, 1, '#72554a');
  }
  for (let side of [-1, 1]) {
    let a = left + 39 + side * 22 + kick;
    r(a - 3, py + 40 - lift, 7, 80, '#271d24');
    for (let j = 0; j < 9; j++)
      line(a - 3, py + 41 + j * 9 - lift, a + 1, py + 45 + j * 9 - lift, 3, '#c7964f');
  }
  let retract = Math.round(28 * hullUnit(s.vent / 0.5));
  for (let i = 0; i < 2; i++) {
    let a = left + (i ? 41 + retract : 5 - retract),
      b = py + 73;
    panel(a, b, 32, 14, '#897368');
    r(a + 3, b + 4, 26, 6, heat);
    if (surge > 0.2) r(a + 6, b + 5, 21, 3, amber);
  }
  g.restore();
  panel(left, py, 78, 40, '#987454');
  for (let a of [left + 6, left + 61]) {
    r(a, py + 5, 11, 30, ink);
    for (let j = 0; j < 4; j++)
      r(a + 2, py + 8 + 6 * j, 7, 4, running ? (surge > 0.2 ? ivory : heat) : '#342931');
  }
  // Roman numeral cut into the lintel.
  r(left + 25, py + 11, 4, 18, ivory);
  line(left + 34, py + 11, left + 42, py + 26, 4, ivory);
  line(left + 42, py + 26, left + 50, py + 11, 4, ivory);
}
