let silkCanvas,
  silkPrev,
  silkOldView,
  silkChange = -1;
function silkFrame(out, dt) {
  const s = silkState();
  silkStep(s, dt);
  if (!silkCanvas) {
    silkCanvas = document.createElement('canvas');
    silkCanvas.width = 640;
    silkCanvas.height = 396;
  }
  const g = silkCanvas.getContext('2d', { alpha: false });
  const { sin, cos, PI, abs, min, max, floor } = Math;
  const t = silkClock,
    stage = s.stage,
    p = silkPasses[stage],
    z = s.zoom,
    m = s.motion;
  const ink = '#110f21',
    cream = '#fff0c1',
    gold = '#ffb747',
    mint = '#84e7cf',
    red = '#f34a32';
  const rand = (i) => {
    const n = sin(i * 132.73 + 79) * 8731.81;
    return n - floor(n);
  };
  const unit = (x) => max(0, min(1, x)),
    smooth = (x) => unit(x) ** 2 * (3 - 2 * unit(x));
  function rect(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
  }
  function oval(x, y, w, h, c) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, max(0.01, w), max(0.01, h), 0, 0, PI * 2);
    g.fill();
  }
  function line(x, y, a, b, w, c) {
    g.strokeStyle = c;
    g.lineWidth = max(0.7, w);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(a, b);
    g.stroke();
  }
  function poly(a, c) {
    g.fillStyle = c;
    g.beginPath();
    for (const [x, y] of a) g.lineTo(x, y);
    g.closePath();
    g.fill();
  }
  function glow(x, y, r, c) {
    const h = g.createRadialGradient(x, y, 0, x, y, r);
    h.addColorStop(0, c);
    h.addColorStop(1, c.slice(0, 7) + '00');
    rect(x - r, y - r, r * 2, r * 2, h);
  }
  function text(x, y, msg, c = cream, size = 15, align = 'center') {
    g.textAlign = align;
    g.font = 'bold ' + size + 'px Consolas, monospace';
    g.fillStyle = ink;
    g.fillText(msg, x + 1, y + 2, 610);
    g.fillStyle = c;
    g.fillText(msg, x, y, 610);
  }
  function iris(x, y, w, c, h = 1) {
    oval(x, y, w * 1.1, w * 0.75 * h, ink);
    oval(x, y, w, w * 0.6 * h, c);
    oval(x + 1, y, w * 0.3, w * 0.57 * h, ink);
    rect(x - w * 0.27, y - w * 0.39 * h, w * 0.19, w * 0.2, cream);
  }
  const art = { rect, oval, line, poly, glow, iris, rand, tones: silkTint, ease: () => 1 };
  function heart(x, y, r) {
    const c = silkTint[4];
    g.save();
    g.translate(x, y);
    g.scale(r / 12, r / 12);
    oval(-5, -4, 6, 6, c);
    oval(5, -4, 6, 6, c);
    poly(
      [
        [-11, -2],
        [0, 11],
        [11, -2],
      ],
      c,
    );
    g.restore();
  }
  function pilgrim(x, y, scale, moving = false) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    drawMiner(g, { x: moving ? t * 22 : 0, face: 1, ground: true }, 0, 0, t, true);
    g.restore();
  }
  const travel = s.trail * 88 + stage * 171 + (m ? m * 28 : 0);
  const sky = g.createLinearGradient(0, 0, 0, 365);
  const palette = [
    ['#332040', '#da6150', '#ffbe65'],
    ['#472544', '#b44438', '#ff9754'],
    ['#1f213f', '#884764', '#f7a576'],
    ['#10182e', '#394465', '#b98688'],
    ['#111931', '#314269', '#77babc'],
    ['#110e23', '#382444', '#bd6261'],
  ][stage];
  palette.forEach((c, j) => sky.addColorStop(j * 0.39, c));
  sky.addColorStop(1, '#27172c');
  rect(0, 0, 640, 396, sky);
  const sunX = 493 - stage * 46,
    sunY = 119 + stage * 8;
  glow(sunX, sunY, 141, '#ffb45b70');
  oval(sunX, sunY, 45, 45, stage < 4 ? '#ffe6a3' : '#d7efe5');
  if (stage >= 3) oval(sunX + 12, sunY - 9, 43, 43, palette[1]);
  for (let j = 0; j < 90; j++) {
    const x = ((rand(j) * 1000 + t * 1.2) % 1000) - 180,
      y = 50 + rand(j + 87) * 149;
    if (stage < 3) rect(x, y, rand(j + 4) * 148, 1 + rand(j + 9) * 3, '#ffb97e40');
    else rect(x, y, 2, 2, '#ffe0a2a3');
  }
  for (let i = 0; i < 3; i++) {
    const c = [stage < 3 ? '#a44750' : '#443451', '#552941', '#2a1a33'][i];
    for (let x = 0; x < 640; x += 3) {
      const a = x + travel * (0.18 + i * 0.2) + i * 236;
      const y =
        224 +
        i * 31 -
        abs(42 * sin(a * 0.009) + 17 * cos(a * 0.035) + 7 * sin(a * 0.085)) -
        rand(floor(a / 3)) * 7;
      rect(x, y, 3, 396 - y, c);
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = ((((i * 184 - travel * 0.7) % 1050) + 1050) % 1050) - 100,
      y = 224 + rand(i) * 56;
    const h = 35 + rand(i + 9) * 98;
    rect(x, y - h, 17, h, '#321c36');
    rect(x + 3, y - h, 2, h, '#804059');
    for (let j = 0; j < 4; j++) rect(x + 5, y - h + 8 + j * 10, 8, 2, '#c15d4e');
    line(x + 6, y - h, x + 42, y - h + 17, 6, '#321c36');
  }
  function rock(x, y, w) {
    rect(x, y, w, 430 - y, '#1c1529');
    rect(x, y, w, 4, '#ffab60');
    rect(x, y + 5, w, 8, '#863e40');
    for (let i = 0; i < w; i += 9) {
      const h = rand(i) * 51;
      rect(x + i, y + 14, 6, h, '#482338');
      rect(x + i, y + 14, 2, h, '#713238');
    }
  }
  const drag = silkDrag;
  function status() {
    rect(0, 0, 640, 49, ink);
    rect(0, 48, 640, 2, '#875145');
    text(16, 21, 'V   LA ROUTE DE SOIE', gold, 14, 'left');
    text(16, 40, stage + 1 + ' / 6   ' + p.name, cream, 15, 'left');
    for (let j = 0; j < 4; j++) {
      const x = 348 + 73 * j;
      rect(x, 5, 69, 39, z === j ? '#783839' : '#292137');
      rect(x, 42, 69, 2, z === j ? gold : '#544054');
      text(x + 34, 30, ['À pied', 'Corps', 'Désert', 'Ciel'][j], z === j ? cream : '#d9b795', 15);
    }
    oval(301, 24, 20, 19, '#443045');
    text(301, 31, '?', gold, 22);
    rect(0, 350, 640, 46, ink);
    rect(0, 349, 640, 2, '#805044');
    text(320, 378, silkUntil > t ? silkText : p.gesture, silkUntil > t ? gold : cream, 15);
  }
  function creature() {
    const [f, cx, cy] = silkCamera(s),
      dots = Array.from({ length: 9 }, (_, i) => silkBody(s, i));
    const [mx, my] = drag ? silkLocal(s, drag.u, drag.v) : [0, 0];
    const wind = silkWind(s),
      storm = stage === 1 && wind > 3.32;
    const warn = stage === 1 ? smooth((wind - 2.25) / 1.07) : 0;
    g.save();
    g.translate(cx, cy);
    g.scale(f, f);
    function claw(x, y, angle, shut, c) {
      g.save();
      g.translate(x, y);
      g.rotate(angle);
      for (const q of [-1, 1]) {
        const tip = q * (shut ? 3 : 18);
        for (const [w, color] of [
          [11, ink],
          [6, c],
        ]) {
          line(-13, 0, 1, q * 14, w, color);
          line(1, q * 14, 17, tip, w, color);
        }
      }
      g.restore();
    }
    function chain(a, b, c) {
      line(...a, ...b, 13, ink);
      line(...a, ...b, 8, '#74383d');
      line(...a, ...b, 2, c);
      const n = Math.floor(Math.hypot(a[0] - b[0], a[1] - b[1]) / 15);
      for (let j = 1; j < n; j++)
        oval(a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n, 3, 3, c);
    }
    if (stage === 0) {
      rock(-220, 269, 395);
      rock(506, 269, 460);
      for (const x of [70, 544]) {
        rect(x - 10, 248, 20, 20, ink);
        oval(x, 248, 12, 12, gold);
        oval(x, 248, 7, 7, ink);
      }
      if (!s.pinned && s.reach > 16)
        for (let j = 0; j < 20; j++)
          rect(69 + s.reach * 0.5 - rand(j) * 69, 266 - rand(j + 17) * 13, 5, 3, gold);
    }
    if (stage === 1) {
      rock(-220, 284, 1120);
      for (let j = 0; j < 3; j++) {
        const x = 180 + j * 150;
        rect(x, 116, 6, 168, ink);
        for (let n = 0; n < 11; n++)
          rect(
            x - n * (2 + warn * 4),
            112 + n * (4 - 4 * warn) + sin(n * 0.53 + t * 8) * 3,
            7,
            16,
            storm ? red : gold,
          );
      }
      rect(-220, 15, 1100, 330, 'rgba(146,46,27,' + warn * 0.35 + ')');
    }
    if (stage === 2) {
      rock(-250, 324, 1210);
      poly(
        [
          [170, 382],
          [258, 33],
          [795, 37],
          [795, 390],
        ],
        '#382238',
      );
      for (let i = 0; i < 30; i++) {
        const x = 220 + rand(i) * 456,
          y = 70 + rand(i + 8) * 244;
        line(x, y, x - 13, y + 54, 8, '#522c3e');
      }
      rock(510, 98, 320);
      silkRocks.forEach(([x, y]) => {
        oval(x, y + 5, 18, 19, ink);
        oval(x, y, 14, 14, '#975044');
        oval(x, y - 3, 11, 11, gold);
        oval(x, y - 4, 6, 6, '#492333');
      });
    }
    if (stage === 3) {
      rock(-230, 282, 1100);
      rect(s.edge ?? 522, 50, 960, 232, '#090d1bc9');
    }
    if (stage === 4) {
      rect(-220, 229, 1100, 220, '#155066');
      for (let j = 0; j < 40; j++) rect(rand(j) * 850 - 100, 231 + rand(j + 67) * 150, 60, 2, '#4e8f91');
      for (const [x, y] of dots) oval(x, 458 - y, 32, 28, '#24163799');
    }
    if (stage === 5) {
      rock(-240, 268, 1140);
      for (let j = 0; j < 5; j++) line(310 + j * 13, 10, 260 + j * 33, 257, 2, '#fcd38b87');
    }
    for (let i = 1; i < 9; i++) chain(dots[i - 1], dots[i], '#fc8950');
    for (let j = 0; j < 8; j++) {
      const [x, y] = dots[j];
      for (const q of [-1, 1]) {
        const dx = q * 16 + sin(t * 5 + j) * 5;
        if (stage === 3) {
          const knee = 265 + 5 * sin(j + t * 8);
          line(x, y, x + dx, knee, 7, ink);
          line(x + dx, knee, x + dx - 8, 282, 5, '#c96942');
          continue;
        }
        line(x, y + 13, x + dx, y + 34, 8, ink);
        line(x + dx, y + 34, x + dx - 7, y + 44, 5, '#c96942');
      }
    }
    for (let j = 0; j <= 8; j++) {
      const [x, y] = dots[j],
        r =
          (stage === 0 ? 22 + s.reach * 0.025 : stage === 1 ? 25 : stage === 3 ? 23 : 34) +
          (j === 8 ? 6 : 0);
      g.save();
      g.translate(x, y);
      if (stage === 3) {
        const n = silkPressure(s, j);
        const contact = unit(1 - Math.abs(x + 25 - (s.edge ?? 522)) / 16) * (s.push || 0);
        g.scale(1 + n * 0.085 - 0.12 * contact, j === 8 ? 0.84 : 1 + n * 0.72 + contact * 0.18);
      }
      if (stage === 1 && j === 8) g.transform(1, 0, warn * 0.6, 1, 0, 0);
      drawCarapace(art, 0, 0, r, j === 8 ? 0 : 9, t);
      g.restore();
      if (j === 8) continue;
      if (stage === 3) {
        const air = silkPressure(s, j);
        oval(x, y, 16 + air * 5, 16 + air * 16, '#092531');
        oval(x, y, 13 + air * 5, 13 + air * 16, air ? '#348887' : '#264456');
        for (let i = 0; i < Math.round(air); i++) {
          const h = y + 14 * (i * 2 - air + 1) + 2 * sin(t * 4 + j);
          oval(x, h, 10, 10, mint);
          oval(x, h + 1, 8, 8, '#367582');
          rect(x - 5, h - 5, 5, 3, cream);
        }
      } else if (stage === 5) {
        const wave = silkWave(s),
          hot = abs(wave - 1.54) < 0.265;
        if (j === 4) {
          glow(x, y, hot ? 76 : 38, '#ff553688');
          heart(x, y, hot ? 25 : 19);
          const rad = max(3, 27 + (1.54 - wave) * 80);
          g.beginPath();
          g.arc(x, y, rad, 0, PI * 2);
          g.strokeStyle = hot ? cream : gold;
          g.lineWidth = hot ? 4 : 2;
          g.stroke();
        } else iris(x, y, 13, gold, abs(j - 4) <= s.beats ? 1 : 0.1);
      } else {
        const closed = stage === 1 ? s.brace : stage === 4 ? silkClamp((y - 217) / 49) : 0;
        iris(x, y, 12, closed > 0.3 ? red : gold, 1 - closed * 0.96);
      }
    }
    if (stage === 0) {
      const [x, y] = dots[0];
      claw(x, y + 9, PI * 0.5, s.pinned, s.pinned ? mint : gold);
      if (s.pinned) line(70, 254, 70, 272, 4, mint);
      if (s.reach > 1) claw(dots[8][0], dots[8][1] + 23, PI * 0.5, false, gold);
    }
    if (stage === 1) {
      for (let j = 0; j < 145; j++) {
        const x = ((rand(j) * 1700 - ((t * (storm ? 730 : 145)) % 1700) + 1700) % 1700) - 440;
        rect(
          x,
          61 + rand(2 * j) * 248,
          storm ? 78 : 7 + 22 * warn,
          2,
          storm ? '#ffcc7bb5' : '#ffd48942',
        );
      }
    }
    if (stage === 2) {
      const anchor = silkRocks[s.arms[1 - s.free]];
      for (let i = 0; i < 2; i++) {
        const moving = i === s.free && drag?.claw,
          from = dots[6 + i];
        const pin = silkRocks[s.arms[i]];
        const len = Math.max(1, Math.hypot(mx - anchor[0], my - anchor[1]) / 143);
        const to = moving
          ? [anchor[0] + (mx - anchor[0]) / len, anchor[1] + (my - anchor[1]) / len]
          : pin;
        const c = moving && len > 1 ? red : i === s.free ? cream : '#b85a39';
        chain(from, to, c);
        claw(...to, -PI / 2, i !== s.free, c);
      }
    }
    if (stage === 3) {
      const [tail, base] = dots[0],
        age = s.time - (s.steam ?? -10);
      const opening = unit(age * 15) * unit((0.77 - age) * 2.1);
      const endX = tail - 38,
        endY = base - 3;
      function bubble(x, y, r) {
        oval(x, y, r + 1, r + 1, '#064858');
        oval(x, y, r, r, mint);
        oval(x, y + 0.8, r * 0.8, r * 0.8, '#319698');
        rect(x - r * 0.44, y - r * 0.64, r * 0.45, r * 0.34, cream);
      }
      for (let j = 0; j < 8; j++) {
        const [x, y] = dots[j],
          [a, b] = j === 0 ? [endX, endY] : dots[j - 1];
        const from = s.air[j] ? x - 17 : x - 10,
          to = j === 0 ? a : a + (s.air[j - 1] ? 17 : 10);
        line(from, y, to, b, 9, ink);
        line(from, y, to, b, 5, '#21626a');
        const q = (s.time * 1.25 + j * 0.19) % 1;
        oval(from + (to - from) * q, y + (b - y) * q, 2, 2, mint);
      }
      for (const flow of s.flow || []) {
        const q = unit((s.time - flow.start) / flow.duration);
        const j = flow.from + (flow.to - flow.from) * q;
        const i = floor(j),
          u = j - i;
        const [x, y] = i < 0 ? [endX, endY] : dots[i],
          [a, b] = dots[i + 1];
        const px = x + (a - x) * u,
          py = y + (b - y) * u;
        glow(px, py, 22, '#95ffddb0');
        bubble(px, py, 8);
      }
      if (drag?.slot >= 0 && s.air[drag.slot]) bubble(mx, my, 10);
      // Three hinged gills. Steam begins when the bubble reaches the outlet.
      oval(endX + 4, endY, 19, 21, ink);
      for (let j = -1; j <= 1; j++) {
        const y = endY + j * 11;
        line(endX + 11, y, endX - 9, y + 6, 7, '#287878');
        line(endX + 11, y - 1, endX - 9, y + 4 - 11 * opening, 4, mint);
      }
      if (age >= 0 && age < 0.8) {
        glow(endX - 6, endY, opening * 42 + 1, '#bffff290');
        for (let k = 0; k < 52; k++) {
          const u = (age - rand(k) * 0.23) / 0.55;
          if (u < 0 || u > 1) continue;
          const x = endX - 8 - u * (36 + rand(k + 5) * 68),
            y = endY + ((k % 3) - 1) * 11 - u * u * 64 + sin(k * 21 + u * 5) * (3 + u * 16);
          g.globalAlpha = (1 - u) * 0.74;
          oval(x, y, 3 + u * 10, 2 + u * 8, k % 3 ? '#acfff0' : '#ffffff');
        }
        g.globalAlpha = 1;
      }
    }

    if (stage === 4) {
      s.weights.forEach((v, j) => {
        const lift = drag?.cargo === j;
        const [x, y] = lift ? [mx, my + 41] : dots[v],
          r = j ? 16 : 25;
        for (let i = 0; i < 10; i++) {
          const a = i * 0.628;
          line(x, y - 41, x + cos(a) * r, y - 41 + sin(a) * r, 7, ink);
        }
        oval(x, y - 41, r * 0.8, r * 0.8, '#c27745');
        oval(x, y - 41, r * 0.54, r * 0.54, ink);
        for (let i = 0; i < 2 - j; i++) rect(x - 3 + i * 6 - 3 * (1 - j), y - 44, 5, 7, gold);
      });
      rect(-225, 229, 1110, 184, '#0b586a91');
      for (let i = 0; i < 95; i++) rect(i * 10 - 130, 229 + sin(i + t * 2) * 2, 10, 3, mint);
    }
    const [x, y] = silkBody(s, s.rider);
    const crouch = stage === 3 && x > (s.edge ?? 522) - 10;
    pilgrim(
      x,
      y -
        (stage === 4 && s.weights.includes(Math.round(s.rider))
          ? 68
          : stage === 3
            ? 24 + silkPressure(s, s.rider) * 17
            : 33),
      crouch ? 0.53 : 1,
      abs(s.rider - s.target) > 0.01,
    );
    if (stage === 3) {
      const x = s.edge ?? 522;
      const age = s.time - (s.bump ?? -10),
        impact = unit(1 - age * 3);
      const shake = impact * sin(age * 70) * 3;
      rect(x, -200, 1000, 412 + shake, '#1c1425');
      for (let j = 0; j < 31; j++) {
        const a = x + j * 27,
          h = rand(j + 1) * 76;
        rect(a, 88 + h, 25, 116 - h + shake, '#3b2737');
        rect(a + 2, 91 + h, 5, 106 - h, '#543043');
        rect(a, 200 + shake, 28, 8, '#935044');
        rect(a + 1, 208 + shake, 25, 4, '#e3985a');
      }
      rect(x, 20, 6, 191, '#a3573c');
      for (let j = 0; j < 6; j++) rect(x, 72 + j * 23, 17, 7, '#794137');
      if (impact > 0)
        for (let k = 0; k < 17; k++) {
          const a = x - 2 - rand(k + 23) * 90 * age,
            b = 195 - rand(k) * 99 * age + age * age * 580;
          rect(a, b, 3, 3, k % 3 ? gold : cream);
        }
    }

    g.restore();
  }

  function landscape() {
    const u = smooth(m / 5.6),
      offset = 100 * (1 - s.trail);
    const a = 307 + offset,
      b = a + 181;
    if (stage === 0 || stage === 4) {
      if (stage === 4) {
        rect(0, 254, 640, 150, '#164157');
        for (let i = 0; i < 60; i++)
          rect(
            ((rand(i) * 710 + t * 8) % 710) - 50,
            254 + rand(2 * i) * 114,
            rand(i) * 58 + 8,
            2,
            i % 3 ? '#397789' : '#8fc2b8',
          );
      }
      rock(-2, 268, a + 2);
      rock(b, 268, 254);
      for (let x of [a - 12, b + 12]) {
        rect(x - 5, 241, 10, 26, ink);
        oval(x, 239, 10, 10, gold);
        oval(x, 239, 6, 6, ink);
      }
    } else {
      rock(0, 268, 640);
      if (stage === 2) rock(a + 5, 128, 400);
      if (stage === 3) {
        rock(a + 4, 95, 156);
        rect(a + 4, 218, 156, 50, ink);
        for (let j = 0; j < 12; j++) rect(a + 5 + j * 13, 211, 8, 7 + rand(j) * 8, '#ba6953');
      }
      if (stage === 5) {
        for (let j = 0; j < 5; j++)
          poly(
            [
              [a - 68 + j * 35, 270],
              [a + 112 + j * 23, 62 + j * 24],
              [650, 270],
            ],
            j % 2 ? '#56324b' : '#33223d',
          );
        for (let j = 0; j < 3; j++) {
          line(a + 100 + j * 12, 269, a + 105 + j * 15, 135, 6, '#a78064');
          line(a + 100 + j * 12, 269, a + 105 + j * 15, 135, 2, gold);
        }
      }
    }
    const curl =
      stage === 1 ? smooth(m / 2) * (1 - smooth((m - 3) / 2)) : stage === 5 ? smooth(m / 4) : 0;

    const trail = [];
    for (let j = 0; j <= 8; j++) {
      let x = 38 + j * 28 - offset + u * 345;
      let y = 246 + sin(j + t * 4) * 2;
      if (stage === 0) {
        x += sin(PI * u) * (j - 4) * 12;
        y -= sin(PI * u) * sin((PI * j) / 8) * 37;
      }
      if (stage === 4) y += smooth((x - a) / 40) * smooth((b - x) / 40) * (7 + sin(t * 3 + j) * 4);
      if (stage === 2) {
        const step = x - a;
        x -= min(140, max(0, step));
        y -= 140 * unit(step / 140);
      }
      if (curl) {
        const q = j * 0.82 + u * (stage === 1 ? 10 : 1),
          radius = stage === 5 ? 69 : 36;
        x = x * (1 - curl) + (stage === 5 ? 317 : 152 + u * 345) * curl + cos(q) * radius * curl;
        y = y * (1 - curl) + (stage === 5 ? 185 : 210) * curl + sin(q) * radius * curl;
      }
      if (stage === 3 && x > a - 15 && x < a + 163) y += 4;
      trail.push([x, y]);
    }
    if (stage < 5 && m) {
      const [x, y] = trail[trail.length - 1],
        eat = smooth((m - 4.1) / 0.6);
      const gx = 599 + (x - 599) * eat,
        gy = (stage === 2 ? 109 : 243) + (y - (stage === 2 ? 109 : 243)) * eat - 41 * sin(eat * PI);
      const r = (1 - eat) * 21;
      if (r > 0) {
        for (let q = 0; q < 12; q++) {
          const a = (q * PI) / 6 + eat * PI;
          line(
            gx + cos(a) * r * 0.69,
            gy + sin(a) * r * 0.69,
            gx + cos(a) * r,
            gy + sin(a) * r,
            5,
            '#dd8043',
          );
        }
        oval(gx, gy, r * 0.8, r * 0.8, ink);
        iris(gx, gy, r * 0.55, gold);
      }
      if (m > 4.5) glow(x, y, 61, '#ffb843a0');
    }
    for (let j = 1; j < trail.length; j++) line(...trail[j - 1], ...trail[j], 20, '#70263a');
    trail.forEach(([x, y], i) => {
      const j = i;
      if (!curl) for (let q of [-1, 1]) line(x, y + 6, x + q * 7 + sin(j + t * 11) * 4, y + 21, 3, ink);
      drawCarapace(art, x, y, j === 8 ? 19 + stage : 14 + stage * 0.85, j === 8 ? 0 : 9, t);
      if (j < 8) iris(x, y, 7, gold, stage === 1 ? 1 - curl * 0.94 : 1);
    });
    const [x, y] = trail[Math.round(s.rider)];
    pilgrim(x, y - 16, 0.45);
    if (stage === 3) {
      rect(a + 5, 217, 155, 48, '#150c1eb5');
      for (let j = 0; j < 9; j++) rect(a + 8 + 18 * j, 217, 4, 50, '#63394b');
    }
    if (stage === 1) {
      for (let j = 0; j < 220; j++) {
        const x = (rand(j) * 1200 - ((t * 211) % 1200) + 1200) % 1200;
        if (x > a - 60 - 440 * sin(PI * u))
          rect(x, 66 + rand(j * 3) * 202, rand(j) * 64, 2, j % 2 ? '#ffcd77ae' : '#ac4e3e');
      }
    }
  }
  function cocoon() {
    rect(0, 0, 640, 396, 'rgba(13,10,28,' + 0.64 * smooth((m - 3) / 2) + ')');
    const n = s.strands.length;
    for (let j = 0; j < n; j++) {
      const a = s.strands[j];
      for (let k = -2; k <= 2; k++) {
        const b = a + Math.PI * 0.82 + k * 0.13;
        line(
          320 + cos(a) * 155,
          191 + sin(a) * 110,
          320 + cos(b) * 155,
          191 + sin(b) * 110,
          1.3,
          k ? '#db995b' : cream,
        );
      }
    }
    if (m <= 5) {
      g.beginPath();
      g.ellipse(320, 191, 156, 114, 0, 0, 2 * PI);
      g.strokeStyle = '#ffde9966';
      g.lineWidth = 4;
      g.stroke();
      const a = drag?.angle ?? t * (s.spin || 1);
      glow(320 + 156 * cos(a), 191 + 114 * sin(a), 33, '#ffb747cc');
      oval(320 + 156 * cos(a), 191 + 114 * sin(a), 8, 8, cream);
      text(320, 355, 'Enroule la soie autour de son corps.', cream, 16);
    } else {
      for (let j = 0; j < 150 * smooth((m - 5) / 2.5); j++) {
        const h = rand(j) * 2 - 1,
          w = 155 * Math.sqrt(1 - h * h);
        line(320 - w, 190 + h * 109, 320 + w, 190 + h * 109 + 22 * sin(j), 3, j % 3 ? cream : '#e59a71');
      }
      rect(0, 0, 640, 396, 'rgba(6,5,15,' + smooth((m - 7) / 1.7) + ')');
    }
  }
  function interior() {
    rect(0, 0, 640, 396, '#120d1b');
    const pulse = Math.sin(t * 5);
    for (let j = 0; j < 17; j++) {
      const x = 320 + (j - 8) * 46;
      line(x, 0, x + sin(j) * 54, 354, 16, '#3b1a2b');
      for (let k = 0; k < 8; k++) line(x, 0, x + sin(k + j) * 162, 330, 1, '#763f45');
    }
    for (let j = 0; j < 8; j++) {
      g.beginPath();
      g.ellipse(320, 195, 220 + j * 20 + pulse * 5, 160 + j * 8, 0, 0, PI * 2);
      g.strokeStyle = j % 2 ? '#442032' : '#88534e';
      g.lineWidth = 6;
      g.stroke();
    }
    glow(320, 171, 154 + 14 * pulse, '#c73b3877');
    for (let j = 0; j < 24; j++) {
      const q = (j * PI) / 12 + t * 0.09;
      line(320 + cos(q) * 80, 161 + sin(q) * 80, 320 + cos(q) * 92, 161 + sin(q) * 92, 9, '#b47852');
    }
    oval(320, 161, 81, 81, ink);
    oval(320, 161, 73, 73, '#612234');
    heart(320, 161, 41 + pulse * 5);
    rock(134, 305, 372);
    pilgrim(320 + s.walk, 305, 1.48, !!silkDir);
  }
  if (s.inside) interior();
  else {
    if (m) landscape();
    else creature();
    if (!m) status();
    else if (stage === 5 && m >= 4.98) cocoon();
    else if (stage !== 5 && m > 5) rect(0, 0, 640, 396, 'rgba(21,11,26,' + smooth(m - 5) + ')');
  }
  if (!s.inside && s.stage === 0 && t < 0.85)
    rect(0, 0, 640, 396, 'rgba(24,12,30,' + (1 - smooth(t / 0.85)) + ')');
  if (silkPrev && t - silkChange < 0.27) {
    const q = smooth((t - silkChange) / 0.27),
      scale = 1 + (silkOldView - z) * q * 0.14;
    g.globalAlpha = 1 - q;
    g.drawImage(silkPrev, 320 - 320 * scale, 198 - 198 * scale, 640 * scale, 396 * scale);
    g.globalAlpha = 1;
  }
  out.imageSmoothingEnabled = false;
  out.drawImage(silkCanvas, 0, 0, 320, 198);
}
