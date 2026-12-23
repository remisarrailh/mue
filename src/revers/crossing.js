// The crossing. World units are half the miner's original pixels.
// Only the passage of time is saved. Every trajectory is deterministic.
function crossing(r) {
  return r.banked.length === 8;
}
function restartCrossing(r) {
  clearHands();
  closeStation();
  r.crossingTime = 0;
  write();
}
function crossingAudio(a, b) {
  if (!sound || !window.AudioContext) return;
  fxAudio ??= new AudioContext();
  const ac = fxAudio;
  if (ac.state === 'suspended') return;
  function note(f, end, duration, volume, type = 'sine') {
    const o = ac.createOscillator(),
      v = ac.createGain(),
      now = ac.currentTime;
    o.type = type;
    o.frequency.setValueAtTime(f, now);
    o.frequency.exponentialRampToValueAtTime(end, now + duration);
    v.gain.setValueAtTime(0.0001, now);
    v.gain.linearRampToValueAtTime(volume, now + Math.min(0.08, duration * 0.08));
    v.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    o.connect(v);
    v.connect(ac.destination);
    o.start();
    o.stop(now + duration);
  }
  const cue = (t) => a <= t && b > t;
  for (let i = 0; i < 8; i++) {
    if (cue(0.38 + i * 0.19)) clank(260 + i * 49, 0.9);
    if (cue(3.6 + i * 0.55)) {
      clank(103, 0.52);
      note(100, 31, 0.56, 0.14);
    }
  }
  if (cue(8.35)) {
    note(48, 170, 2.4, 0.065, 'sawtooth');
    note(89, 29, 3, 0.18);
  }
  if (cue(10.2) || cue(12.4)) clank(350, 0.55);
  const beat = Math.floor(b * 2);
  if (beat !== Math.floor(a * 2)) {
    const scale = [0, 7, 12, 15, 19, 15, 12, 7, 3, 10, 15, 19, 22, 19, 15, 10];
    const f = 55 * 2 ** (scale[beat % 16] / 12);
    note(f * 2, f * 2, 2, 0.043, 'triangle');
    if (beat % 4 === 0) note(f / 2, f / 2, 3.8, 0.075);
    if (b > 13 && b < 31) note(78, 30, 0.32, 0.11);
  }
  for (const time of [14.1, 15.55, 17, 21.3, 22.1, 23.2, 24.5, 25.4, 26.3, 27.5]) {
    if (!cue(time)) continue;
    note(148, 24, 1.8, 0.24);
    const buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate),
      data = buf.getChannelData(0);
    let z = 0;
    for (let i = 0; i < data.length; i++) {
      z = z * 0.83 + (Math.random() - 0.5) * 0.24;
      data[i] = z * (1 - i / data.length) ** 4;
    }
    const blast = ac.createBufferSource();
    blast.buffer = buf;
    blast.connect(ac.destination);
    blast.start();
  }
}
let crossingCanvas;
function drawCrossing(out, r, dt) {
  const prev = r.crossingTime ?? 0;
  const elapsed = (r.crossingTime = prev + dt);
  // Three seconds to orbit from the live front panels to the rear iris.
  const t = elapsed < 18 ? elapsed : Math.max(18, elapsed - 3);
  if (dt > 0 && prev < 42) crossingAudio(prev, elapsed);
  if (!crossingCanvas) {
    crossingCanvas = document.createElement('canvas');
    crossingCanvas.width = 640;
    crossingCanvas.height = 396;
  }
  if (elapsed > 3 && elapsed < 18) crossingHull ??= initCrossingHull();
  const g = crossingCanvas.getContext('2d', { alpha: false });
  const { sin, cos, PI, abs, floor, max, min, sqrt } = Math;
  const rand = (i) => {
    const n = sin(i * 136.87 + 21.41) * 43758.54;
    return n - floor(n);
  };
  const mix = (a, b, u) => a + (b - a) * u;
  const ease = (a, b, v = t) => {
    const u = max(0, min(1, (v - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  const ink = '#100e1d',
    ivory = '#fff1bc',
    gold = '#ffb747',
    red = '#f34a32';
  function rect(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
  }
  function oval(x, y, w, h, c) {
    if (w < 0.45 || h < 0.4) return;
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, PI * 2);
    g.fill();
  }
  function line(x, y, X, Y, w, c) {
    g.strokeStyle = c;
    g.lineWidth = max(0.7, w);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(X, Y);
    g.stroke();
  }
  function poly(points, c) {
    g.fillStyle = c;
    g.beginPath();
    for (const p of points) g.lineTo(Math.round(p[0]), Math.round(p[1]));
    g.closePath();
    g.fill();
  }
  function glow(x, y, w, c) {
    if (w < 1) return;
    const grad = g.createRadialGradient(x, y, 0, x, y, w);
    grad.addColorStop(0, c);
    grad.addColorStop(1, c.slice(0, 7) + '00');
    rect(x - w, y - w, w * 2, w * 2, grad);
  }
  function iris(x, y, w, c, open = 1) {
    const h = w * 0.72 * open;
    oval(x, y, w * 1.22, h * 1.38, ink);
    oval(x, y, w, h, c);
    oval(x + w * 0.12, y, w * 0.31, h * 0.97, ink);
    if (w > 4) rect(x - w * 0.27, y - h * 0.63, w * 0.25, w * 0.22, ivory);
  }
  const tones = ['#ff9442', '#67efce', '#fd6049', '#f13853', '#ffcd57', '#b7a3ff', '#71e6ff', '#ff7cb4'];
  if (t < 3.12) {
    g.save();
    const zoom = 2 + 0.46 * ease(0, 3);
    g.translate(320, 202);
    g.scale(zoom, zoom);
    g.translate(-160, -82);
    drawRear(g, t, 'crossing');
    g.restore();
    rect(0, 0, 640, 396, 'rgba(9,4,20,' + 0.82 * ease(0.2, 2.7) + ')');
    for (let i = 0; i < 8; i++) {
      const u = ease(0.35 + i * 0.17, 2.76);
      const x =
        mix(320 + zoom * ((i < 4 ? 47 + i * 21 : 202 + (i - 4) * 21) - 160), 320, u) +
        sin(PI * u) * sin(i * 2.7) * 50;
      const y = mix(202 - 50 * zoom, 187, u) + sin(PI * u) * cos(i * 4.2) * 68;
      if (t < 2.95) {
        glow(x, y, 54, tones[i] + 'aa');
        iris(x, y, 12 + u * 7, tones[i]);
      }
    }
    glow(320, 187, 350 * ease(2.35, 3.1), '#ffb762dd');
  } else {
    // Camera looks along +Z at yaw zero. Project actual XYZ positions, including falling masonry.
    const outside = t >= 18,
      flight = ease(13, 14);
    const hx = outside ? 154 + (t - 18) * 187 : max(0, t - 13) ** 1.48 * 103;
    const rise = sin(t * 2.5) * 4 + 25 * ease(7.7, 9) - 22 * ease(12.4, 13.8);
    const headY = 91 + rise;
    const close = ease(8.6, 10.45) - ease(12.35, 13.9);
    const retreat = ease(28, 38),
      ride = ease(23.6, 26.1) - ease(26.9, 30.5);
    const yaw = outside
      ? 1.5 - 2.58 * ease(18, 21, elapsed) + 1.01 * ease(18, 24) + 1.58 * ease(27, 34)
      : -0.23 + 0.29 * ease(3, 13);
    const pitch = outside ? 0.19 + 0.08 * sin(PI * ease(18, 25)) - 0.15 * ease(23, 26) : 0.06;
    const distance = outside
      ? 1320 + 560 * ease(18, 23) - 660 * ease(23, 28) + 3700 * retreat - 853 * ride
      : 242 + 950 * ease(3, 7.8) - 841 * close - 510 * ease(12.2, 14);
    const tx = outside
      ? mix(0, hx - 320 + 224 * ride, ease(19.2, 24.5))
      : hx - 365 * ease(3, 7.8) + 257 * close + 300 * ease(12.2, 14);
    const ty = outside
      ? 224 - 143 * ease(21, 26) + 32 * ride + 202 * retreat
      : 106 + close * (-41 + 71 * ease(10.3, 12.4)) + 4 * sin(t);
    const ca = cos(yaw),
      sa = sin(yaw),
      cp = cos(pitch),
      sp = sin(pitch);
    function project(x, y, z) {
      const dx = x - tx,
        dy = y - ty,
        depth = sa * dx + ca * z;
      const d = distance + depth * cp - dy * sp;
      const s = 554 / max(30, d);
      return [320 + s * (ca * dx - sa * z), 198 - s * (dy * cp + depth * sp), s, d];
    }
    const queue = [];
    function at(x, y, z, draw, bias = 0) {
      const [u, v, s, d] = project(x, y, z);
      if (d > 30) queue.push([d + bias, () => draw(u, v, s)]);
    }
    function block(x, y, z, w, h, l, colors, tilt = 0) {
      const c = cos(tilt),
        b = sin(tilt);
      const p = [];
      for (let j = 0; j < 8; j++) {
        const a = (j & 1 ? 0.5 : -0.5) * w,
          k = j & 2 ? h : 0;
        p.push(project(x + a * c - k * b, y + k * c + a * b, z + (j & 4 ? 0.5 : -0.5) * l));
      }
      const faces = [
        [0, 1, 3, 2],
        [5, 4, 6, 7],
        [4, 0, 2, 6],
        [1, 5, 7, 3],
        [2, 3, 7, 6],
        [4, 5, 1, 0],
      ];
      faces.forEach((f, j) => {
        const pts = f.map((i) => p[i]),
          [a, b, c] = pts;
        if ((b[0] - a[0]) * (c[1] - a[1]) > (b[1] - a[1]) * (c[0] - a[0])) return;
        if (pts.some((v) => v[3] < 30)) return;
        queue.push([
          pts.reduce((s, v) => s + v[3], 0) / 4,
          () => poly(pts, colors[[0, 0, 1, 1, 2, 1][j]]),
        ]);
      });
    }
    const blasts = outside ? [18.3, 19.1, 20.2, 21.5, 22.4, 23.3, 24.5] : [14.1, 15.55, 17];
    let shock = 0;
    for (const beat of blasts) if (t >= beat) shock += Math.exp(-4 * (t - beat));
    g.save();
    g.translate(shock * 9 * sin(72 * t), shock * 7 * cos(83 * t));
    const horizon = 198 - 554 * Math.tan(pitch);
    if (outside) {
      const sky = g.createLinearGradient(0, -95, 0, max(95, horizon + 60));
      for (const [k, c] of [
        [0, '#1c1738'],
        [0.36, '#673855'],
        [0.66, '#db6853'],
        [0.9, '#ffb65f'],
        [1, '#ffe392'],
      ])
        sky.addColorStop(k, c);
      rect(-16, -16, 672, 430, sky);
      const sun = 370 + 120 * sin(yaw * 2.2),
        sy = max(62, horizon - 53);
      glow(sun, sy, 183, '#ffad5288');
      oval(sun, sy, 43, 43, '#fff0ac');
      for (let i = 0; i < 60; i++) {
        const x = ((rand(i) * 1400 - yaw * 206 + t * 2 + 1400) % 1400) - 300,
          y = sy - 90 + rand(i + 27) * 128;
        rect(x, y, rand(i + 58) * 163, 1 + rand(i) * 5, '#ffae6388');
      }
      for (let j = 0; j < 4; j++) {
        for (let x = -15; x < 665; x += 3) {
          const a = x + yaw * 390 + min(34, t) * (j + 1);
          const y =
            horizon +
            10 +
            j * 10 -
            (28 - j * 5) * abs(sin(a * 0.011 + j * 2) + 0.55 * sin(a * 0.036) + 0.21 * sin(a * 0.13)) -
            rand(x) * 6;
          rect(x, y, 3, 550, ['#be5954', '#904153', '#5b3045', '#37263d'][j]);
        }
      }
      const ground = g.createLinearGradient(0, horizon, 0, 380);
      ground.addColorStop(0, '#bb5b4c');
      ground.addColorStop(1, '#26172e');
      rect(-16, horizon + 29, 672, 500, ground);
      if (t < 27) {
        const p = project(0, 0, 0);
        oval(p[0], p[1], p[2] * 475, p[2] * 102, '#2a142455');
        for (const x of [-170, 0, 155]) {
          const [sx, sy, sz] = project(x, 1, -125);
          oval(sx, sy, sz * 166, sz * 42, '#210f2144');
        }
      }
      for (let i = 0; i < 600; i++) {
        const x = ((rand(i + 49) * 8500 - (tx % 8500) + 8500) % 8500) + tx - 4000,
          z = rand(i + 86) * 6400 - 3200;
        const [u, v, s, d] = project(x, 0, z);
        if (d > 70 && v > horizon + 25 && v < 410)
          rect(u, v, s * (20 + rand(i) * 105), max(1, s * 3), i % 4 ? '#471b3544' : '#ffb45344');
      }
    } else {
      rect(-16, -16, 680, 440, ink);
      for (let i = -9; i < 15; i++) {
        const [x, y, s] = project(i * 170, 0, 195);
        const w = s * 170;
        rect(x, -20, w, 480, i % 2 ? '#211a2b' : '#291e2b');
        rect(x + 3, -20, w * 0.84, 435, '#141422');
        glow(x + w * 0.51, y - 100 * s, w, '#c635273d');
        for (let j = 0; j < 5; j++) {
          rect(x + w * (0.16 + j * 0.14), 0, w * 0.09, y, '#432435');
          rect(x + w * (0.16 + j * 0.14), 0, w * 0.025, y, '#8e483c');
          rect(x + w * (0.17 + j * 0.14), y - s * (92 + rand(i + j) * 140), w * 0.05, s * 55, '#ee5932');
        }
        for (let j = 0; j < 6; j++) {
          rect(x, y - j * s * 58, w, 9 * s, ink);
          rect(x, y - j * s * 58, w, 2 * s, '#7c3d38');
        }
        rect(x, y, w + 1, 430, '#30202b');
        line(x, y, x + (x - 320) * 0.8, 400, s * 4, ink);
      }
      for (let j = 0; j < 70; j++) {
        const x = (((j * 357 - t * 12) % 725) + 725) % 725,
          y = ((j * 31 + t * 14) % 460) - 40;
        rect(x, y, 2, 3, j % 3 ? '#bd6040' : gold);
      }
    }
    const iron = ['#482735', '#241a2c', '#a45243'],
      rib = ['#261828', '#100f1c', '#714139'],
      brass = ['#ab4732', '#5f2d2b', '#ffa447'];
    function explosion(x, y, z, age, scale, seed) {
      if (age < 0 || age > 5) return;
      for (let j = 0; j < 25; j++) {
        const a = rand(seed + j) * 6.28,
          speed = (50 + rand(j + 27) * 160) * scale;
        const u = x + cos(a) * speed * age,
          v = y + speed * age * 1.6 - age * age * 146,
          w = z + sin(a) * speed * age;
        if (v > 0 && age < 2.8)
          block(
            u,
            v,
            w,
            scale * 13,
            scale * (6 + rand(j) * 35),
            scale * 14,
            j % 4 ? rib : brass,
            age * (j - 12),
          );
        if (j > 15) continue;
        const p = age - j * 0.035;
        if (p < 0) continue;
        const radius = scale * (18 + rand(j) * 59) * min(1, p * 6);
        at(
          x + cos(a) * radius * 1.3 + p * 47,
          y + p * (58 + rand(j) * 78),
          z + sin(a) * radius,
          (u, v, s) => {
            const w = radius * s;
            g.globalAlpha = 1 - ease(2, 4.2, p);
            if (p < 1) glow(u, v, w * 2.7, '#ff630077');
            oval(u, v, w, w, p < 0.32 ? '#ff8b21' : p < 0.78 ? '#c73c1d' : '#422030');
            oval(
              u - w * 0.14,
              v + w * 0.14,
              w * 0.84,
              w * 0.85,
              p < 0.29 ? ivory : p < 0.6 ? '#ffaf26' : p < 1.2 ? '#8a3225' : '#211529',
            );
            g.globalAlpha = 1;
          },
        );
      }
    }
    if (!outside) {
      for (const beat of blasts) {
        const x = 103 * (beat - 13) ** 1.48 + 65,
          age = t - beat;
        if (age < 0) {
          for (let k = 0; k < 8; k++) {
            block(x, k * 51, 0, 45, 49, 245, iron);
            block(x, k * 51, -127, 51, 8, 7, rib);
            block(x, k * 51 + 25, -127, 29, 5, 7, brass);
          }
        }
        explosion(x, 70, 0, age, 1.1, x);
      }
    } else if (t < 27) {
      drawBrokenHull(g, project, t, rand);
      if (yaw < -0.46 && t < 18.3) {
        const o = { a: Math.PI, b: 0, f: 1, z: 0.35, reduced: true };
        drawPupil(o, g, (x, y, depth) =>
          project((272 - depth) * 0.8, (319 - y) * 0.8, x * 0.8).slice(0, 2),
        );
      }
      for (const [j, beat] of blasts.entries()) {
        explosion(
          j === 0 ? 226 : 120 - j * 38,
          j === 0 ? 245 : 80 + rand(j) * 162,
          j === 0 ? 0 : (rand(j + 20) - 0.5) * 460,
          t - beat,
          1.05,
          j * 23,
        );
      }
    }
    // Wave along the spine. The feet sweep backwards during the planted part of a stride.
    // The wake catches the evening light; grit is left behind as each foot lifts.
    if (t > 13) {
      for (let j = 0; j < 145; j++) {
        const u = (t * 1.35 + rand(j)) % 1;
        const x = hx - 75 - 900 * rand(j + 302) - u * 148;
        const z = (j % 2 ? 1 : -1) * (57 + u * rand(j + 85) * 109);
        if (outside && x < 225) continue;
        at(x, 3 + u * (8 + 40 * rand(j + 41)), z, (a, b, s) => {
          const w = s * (5 + u * 22);
          g.globalAlpha = (1 - u) * 0.55;
          oval(a, b, w * 1.42, w * 0.7, outside ? '#ff9b55' : '#bc573e');
          rect(a, b, s * 6, s * 3, gold);
          g.globalAlpha = 1;
        });
      }
    }
    const spine = [];
    for (let i = 0; i < 14; i++) {
      const born = outside || !i ? 1 : ease(3.2 + i * 0.285, 4.3 + i * 0.285);
      const phase = t * 3 + max(0, t - 18) * 3 - i * 0.75;
      const rad = i === 0 ? 78 : 60 - i * 1.25;
      const x = hx - i * 73 - (1 - born) * 130;
      const y =
        (outside ? 158 * (1 - ease(220, 560, x)) : 0) +
        (i ? rad + 18 + sin(phase) * (5 + flight * 6) : headY) +
        (1 - born) * (i % 2 ? 420 : -270);
      const z =
        (outside ? ease(209, 365, x) : 1) * flight * 33 * sin(0.5 * i - t * 2) + (1 - born) * 120;
      spine.push([x, y, z, rad]);
      if (!born || (outside && x < 209)) continue;
      // Eight fragments of the iris attach to their respective vertebrae.
      if (i && i <= 8 && t < 8) {
        const q = ease(3.35 + i * 0.28, 4.52 + i * 0.28);
        const [ex, ey] = project(mix(0, x, q), mix(headY, y - rad * 0.1, q) + sin(q * PI) * 99, -rad);
        if (q < 1) {
          queue.push([
            2,
            () => {
              glow(ex, ey, 32, tones[i - 1] + '99');
              iris(ex, ey, 9, tones[i - 1]);
            },
          ]);
        }
      }
      const [ux, vy, scale, depth] = project(x, 1, z);
      if (depth > 40 && (!outside || x > 305))
        oval(ux, vy, rad * scale * 1.6, rad * scale * 0.26, '#120c1c99');
      for (const side of [-1, 1]) {
        if (!i) continue;
        const stride = t * 8 - i * 0.81 + side * 1.6;
        const lift = max(0, sin(stride)) * flight;
        const hip = project(x, y - rad * 0.33, z + side * rad * 0.61);
        const knee = project(
          x - 13 + cos(stride) * 15 * flight,
          y - rad * 0.34 + lift * 21,
          z + side * rad * 1.08,
        );
        const foot = project(
          x - 22 + cos(stride) * 33 * flight,
          max(1, y - rad - 25) + lift * 31,
          z + side * rad * 1.3,
        );
        at(x, y, z + side * rad, (u, v, s) => {
          for (let [w, c] of [
            [15, ink],
            [9, '#75333a'],
            [3, '#ec7542'],
          ]) {
            line(hip[0], hip[1], knee[0], knee[1], w * s, c);
            line(knee[0], knee[1], foot[0], foot[1], w * s * 0.67, c);
          }
          oval(knee[0], knee[1], 6 * s, 6 * s, gold);
        });
      }
      at(x, y, z, (u, v, s) => {
        const w = s * rad * (outside ? 0.65 + 0.35 * ease(209, 278, x) : 1);
        if (u < -w * 2 || u > 640 + 2 * w) return;
        // Layered chitin with a hot rim and ventral plates.
        for (const [dy, k, c] of [
          [0, 1.05, ink],
          [0, 1, '#ad4236'],
          [-0.05, 0.95, '#f88646'],
          [-0.01, 0.92, '#633042'],
          [0.08, 0.87, '#281629'],
          [0.16, 0.71, '#130f21'],
        ])
          oval(u, v + dy * w, w * k, w * k, c);
        if (i) {
          for (let k = 0; k < 4; k++) {
            const size = 1 - k * 0.13;
            oval(
              u - 0.08 * w,
              v - w * 0.2,
              w * size * 0.85,
              w * size * 0.8,
              ['#121222', '#355057', '#527171', '#243743'][k],
            );
          }
          for (let k = -2; k <= 2; k++) {
            const a = k * 0.32;
            const px = u + w * 0.67 * sin(a),
              py = v - w * 0.28 - w * 0.58 * cos(a);
            line(px, py, px - w * 0.09, py + w * 0.27, w * 0.04, '#162431');
            oval(px, py, w * 0.04, w * 0.037, k % 2 ? ivory : '#77aca2');
          }
          poly(
            [
              [u - 0.54 * w, v - 0.7 * w],
              [u - 0.69 * w, v - 1.25 * w],
              [u + 0.04 * w, v - 0.83 * w],
            ],
            '#213542',
          );
          line(u - 0.69 * w, v - 1.25 * w, u + 0.04 * w, v - 0.83 * w, w * 0.035, gold);
          if (i <= 8) iris(u, v + 0.1 * w, w * 0.32, tones[i - 1], ease(4.5 + i * 0.28, 4.9 + i * 0.28));
          for (let j = 0; j < 3; j++) {
            const h = v + w * (0.48 + j * 0.12);
            line(
              u - w * 0.32,
              h,
              u + w * (0.44 - 0.07 * j),
              h - w * 0.08,
              w * 0.05,
              j === 0 ? red : '#8f3841',
            );
          }
        } else {
          for (const side of [-1, 1]) {
            let px = u + side * w * 0.58,
              py = v - w * 0.44;
            for (let j = 1; j <= 12; j++) {
              const a = j / 12,
                X = u + side * w * (0.58 + a * 0.65) + sin(t * 3 + a * 5) * w * a * 0.12,
                Y = v - w * (0.44 + 1.6 * a - 0.44 * a * a);
              line(px, py, X, Y, w * (0.12 - 0.1 * a), j > 9 ? gold : '#301626');
              px = X;
              py = Y;
            }
            glow(px, py, w * 0.22, '#ffbb5088');
            oval(px, py, w * 0.04, w * 0.04, ivory);
          }
          for (let j = 0; j < 24; j++) {
            const a = (j * PI) / 12,
              q = 1.13 + 0.14 * sin(j * 7 + t * 2);
            poly(
              [
                [u + w * 0.91 * cos(a - 0.1), v + w * 0.91 * sin(a - 0.1)],
                [u + w * q * cos(a), v + w * q * sin(a)],
                [u + w * 0.91 * cos(a + 0.1), v + w * 0.91 * sin(a + 0.1)],
              ],
              j % 3 ? '#a74035' : gold,
            );
          }
          const open = ease(7.7, 8.5);
          for (let j = 0; j < 120; j++) {
            const a = j * 2.39996 + 0.05 * t,
              q = sqrt((j + 0.5) / 120) * 0.94;
            if (q < 0.32) continue;
            const xx = u + w * q * cos(a),
              yy = v + w * q * sin(a);
            const lid = 0.08 + 0.92 * ease(4.5 + q * 2, 5.3 + q * 2) * (0.86 + 0.14 * sin(t * 4 + j));
            iris(xx, yy, w * (0.047 + 0.037 * rand(j)), j % 5 ? gold : ivory, lid);
          }
          glow(u, v, w * 0.6, '#ff482666');
          iris(u, v, w * 0.34, ivory, 0.05 + open * 0.95);
        }
      });
    }
    // The miner follows the moving anchor on the second segment, including the landing.
    const [ax, ay, az, ar] = spine[1];
    if (t > 5.1 && (!outside || ax >= 209)) {
      const climb = ease(10.24, 12.42);
      const px = mix(-94, ax, climb),
        py = mix(2, ay + ar, climb) + sin(PI * climb) * 18,
        pz = mix(-80, az, climb);
      const [x, y, s] = project(px, py, pz);
      const hook = project(ax, ay + ar, az);
      queue.push([
        1,
        () => {
          if (t > 9.9 && t < 12.42) {
            const q = ease(9.9, 10.22);
            line(x, y - 6 * s, mix(x, hook[0], q), mix(y - 6 * s, hook[1], q), max(1, s * 0.69), ivory);
          }
          glow(x, y - 8 * s, 18 * s, '#ffbd5466');
          if (climb > 0.5) {
            let lastY = y - 8 * s;
            for (let k = 1; k <= 22; k++) {
              const Y = y - 8 * s + s * (sin(t * 12 - k * 0.58) * 1.3 - k * 0.14);
              line(x - (k - 1) * s, lastY, x - k * s, Y, s * 1.7, '#ff4e21');
              lastY = Y;
            }
          }
          g.save();
          g.translate(x, y);
          g.scale(s * 0.62, s * 0.62);
          drawMiner(g, { x: t * 17, face: 1, ground: climb === 0 || climb === 1 }, 0, 0, t, true);
          g.restore();
          rect(x - s, y - 12 * s, s * 2, max(1, s), ivory);
        },
      ]);
    }
    queue.sort((a, b) => b[0] - a[0]);
    for (const entry of queue) entry[1]();
    if (shock > 0.4) rect(-16, -16, 680, 440, 'rgba(255,178,81,' + shock * 0.25 + ')');
    g.restore();
  }
  const flash = max(1 - abs(t - 3.1) * 2.9, 1 - abs(elapsed - 18) * 5);
  if (flash > 0) rect(0, 0, 640, 396, 'rgba(255,235,174,' + flash + ')');
  const bar = 26;
  rect(0, 0, 640, bar, ink);
  rect(0, 396 - bar, 640, bar, ink);
  if (sound && fxAudio?.state === 'suspended' && t < 8) {
    g.fillStyle = ivory;
    g.font = 'bold 14px monospace';
    g.fillText('Toucher pour le son', 240, 388);
  }
  if (t > 38) {
    g.fillStyle = ivory;
    g.font = 'bold 15px monospace';
    g.fillText('↻ Revoir', 544, 388);
  }
  out.imageSmoothingEnabled = false;
  out.drawImage(crossingCanvas, 0, 0, 320, 198);
}
// The crossing uses a small depth buffer so it also runs without a second WebGL context.
let crossingHull;
function initCrossingHull() {
  const model = makeHullModel();
  const front = document.createElement('canvas');
  front.width = 960;
  front.height = 594;
  const g = front.getContext('2d');
  for (const machine of group) machine.paint(0);
  drawHall(0, g, { x: 1440, z: 1 / 3, target: -1 });
  const pose = { a: Math.PI, b: 0 };
  model.paint(0, pose);
  model.tendons(pose, 0);
  const layer = document.createElement('canvas');
  layer.width = 640;
  layer.height = 396;
  const ctx = layer.getContext('2d');
  return {
    ...model,
    ctx,
    layer,
    image: ctx.createImageData(640, 396),
    depth: new Float32Array(640 * 396),
    front: g.getImageData(0, 0, 960, 594).data,
    metal: model.atlas.getContext('2d').getImageData(0, 0, 512, 512).data,
  };
}
function hullTriangle(m, a, b, c, light) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    ex = c[0] - a[0],
    ey = c[1] - a[1],
    det = dx * ey - dy * ex;
  if (Math.abs(det) < 0.01) return;
  const left = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))),
    right = Math.min(639, Math.ceil(Math.max(a[0], b[0], c[0])));
  const top = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))),
    bottom = Math.min(395, Math.ceil(Math.max(a[1], b[1], c[1])));
  const front = a[4] < 0,
    tex = front ? m.front : m.metal,
    w = front ? 960 : 512,
    h = front ? 594 : 512;
  const pixels = m.image.data;
  for (let y = top; y <= bottom; y++) {
    let u = ((left + 0.5 - a[0]) * ey - (y + 0.5 - a[1]) * ex) / det;
    let v = ((y + 0.5 - a[1]) * dx - (left + 0.5 - a[0]) * dy) / det;
    for (let x = left; x <= right; x++, u += ey / det, v -= dy / det) {
      if (u < 0 || v < 0 || u + v > 1) continue;
      const i = y * 640 + x,
        wa = (1 - u - v) * a[2],
        wb = u * b[2],
        wc = v * c[2],
        z = wa + wb + wc;
      if (z <= m.depth[i]) continue;
      m.depth[i] = z;
      const tx = Math.floor((Math.abs(wa * a[4] + wb * b[4] + wc * c[4]) * w) / z);
      const ty = Math.floor(((wa * a[5] + wb * b[5] + wc * c[5]) * h) / z);
      const src = (tx + ty * w) * 4;
      pixels[i * 4] = tex[src] * light * 1.14;
      pixels[i * 4 + 1] = tex[src + 1] * light * 1.05;
      pixels[i * 4 + 2] = tex[src + 2] * light;
      pixels[i * 4 + 3] = 255;
    }
  }
}
function drawBrokenHull(g, project, t, rand) {
  const m = (crossingHull ??= initCrossingHull());
  const { data, parts } = m;
  m.depth.fill(0);
  m.image.data.fill(0);
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i],
      end = parts[i + 1]?.start ?? m.fixed;
    const age = Math.max(0, t - 18.27 - (528 - part.z) * 0.006 - rand(i) * 0.78);
    const iris = part.iris;
    const fall = iris ? Math.max(0, t - 18.27) : age;
    // Settle each piece on its rotated lower edge, then stop its spin.
    const angle = Math.min(fall, 2) * (rand(i + 8) - 0.5) * 2.1,
      cs = Math.cos(angle),
      sn = Math.sin(angle);
    const edge = (Math.abs(sn) * part.w + Math.abs(cs) * part.h) / 2;
    const shiftX = iris ? 125 : rand(i + 42) * 192 - 114;
    const shiftZ = iris ? -164 : (rand(i + 12) - 0.5) * 275;
    const sink = Math.min(594 - part.y - edge, fall * fall * 235 - fall * 130);
    const drift = Math.min(1.7, fall);
    for (let k = part.start; k < end; k += 18) {
      const vertices = [];
      for (let j = k; j < k + 18; j += 6) {
        const x = data[j] - part.x,
          y = data[j + 1] - part.y;
        const forward = (data[j + 2] - 256) * 0.8 + drift * shiftX;
        const up = (594 - part.y - y * cs - x * sn - sink) * 0.8;
        const side = (624 - part.x - x * cs + y * sn) * 0.8 + drift * shiftZ;
        vertices.push([...project(forward, up, side), data[j + 3], data[j + 4]]);
      }
      hullTriangle(m, ...vertices, data[k + 5]);
    }
  }
  if (t < 18.32) {
    for (let k = m.fixed; k < data.length; k += 18) {
      const p = [];
      for (let j = k; j < k + 18; j += 6)
        p.push([
          ...project((data[j + 2] - 256) * 0.8, (594 - data[j + 1]) * 0.8, (624 - data[j]) * 0.8),
          data[j + 3],
          data[j + 4],
        ]);
      hullTriangle(m, ...p, data[k + 5]);
    }
  }
  m.ctx.putImageData(m.image, 0, 0);
  g.drawImage(m.layer, 0, 0);
}
