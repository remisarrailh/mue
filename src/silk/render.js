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
  function sign(x, y, k, r, c = silkTint[k]) {
    g.save();
    g.translate(x, y);
    g.scale(r / 12, r / 12);
    if (k === 0) {
      for (let j of [-1, 1]) {
        line(-9, 0, 1, j * 9, 4, c);
        line(1, j * 9, 10, j * 5, 4, c);
      }
      rect(-12, -2, 7, 5, c);
    }
    if (k === 1) {
      for (let j of [-1, 1]) {
        oval(j * 6, 2, 4.7, 8, c);
        line(0, -6, j * 6, 2, 2, c);
      }
      rect(-1, -11, 2, 7, c);
    }
    if (k === 2) {
      for (let j of [-5, 2]) {
        line(-10, j, 0, j + 6, 3, c);
        line(10, j, 0, j + 6, 3, c);
      }
    }
    if (k === 3) iris(0, 0, 12, c);
    if (k === 4) {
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
    }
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
    const ready = silkAwake(s);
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
    let hint;
    if (z === 0)
      hint = ready
        ? 'La chenille écoute. Observe le ciel.'
        : silkKind[s.order[Math.round(s.rider)]] === p.organ
          ? p.gesture
          : 'Touche un autre segment pour marcher vers lui.';
    if (z === 1)
      hint = ready
        ? silkReady(s)
          ? 'Joue le chant sur les organes.'
          : stage === 3
            ? 'Glisse les écailles de la queue vers le bas.'
            : 'Glisse les segments pour les échanger. Observe le désert.'
        : 'À pied · rejoins ' +
          ['les pinces', 'les soufflets', 'les écailles', 'l’œil', 'le cœur'][p.organ] +
          '.';
    if (z === 2) hint = 'Observe les ruines · touche le paysage pour un indice.';
    if (z === 3) hint = 'Écoute les pierres. Touche le paysage pour réécouter.';
    rect(0, 350, 640, 46, ink);
    rect(0, 349, 640, 2, '#805044');
    text(320, 378, silkUntil > t ? silkText : hint, silkUntil > t ? gold : cream, 16);
  }
  function echoView() {
    rect(0, 54, 640, 295, '#17102599');
    const a = p.song;
    for (let j = 0; j < 6; j++) {
      g.beginPath();
      g.ellipse(320, 201, 158 + j * 34, 64 + j * 17, -0.14, 0, PI * 2);
      g.strokeStyle = '#e49d6e42';
      g.lineWidth = 2;
      g.stroke();
    }
    const coords = a.map((k, j) => [85 + (j * 466) / (a.length - 1), 250 - k * 28]);
    for (let j = 1; j < a.length; j++) line(...coords[j - 1], ...coords[j], 4, '#e6a860');
    coords.forEach(([x, y], j) => {
      const hot =
        silkEcho?.index === j + 1 || (!silkEcho && j === a.length - 1 && t - silkPulse?.time < 0.6);
      line(x, y, x - 30, y + 54, 22, '#140c235c');
      if (hot) glow(x, y, 77, silkTint[a[j]] + 'bf');
      oval(x, y, 34, 34, hot ? cream : '#a36952');
      oval(x, y, 30, 30, ink);
      sign(x, y, a[j], 21);
      text(x, y + 53, String(j + 1), hot ? gold : cream, 14);
    });
    text(320, 84, 'LE CHANT DES PIERRES', gold, 16);
  }
  function back() {
    rock(0, 309, 642);
    const close = z === 0,
      r = close ? 81 + stage * 1.7 : 32 + stage * 0.95;
    const body = [];
    for (let j = s.shed; j < 8; j++) body.push(silkPoint(s, j));
    const head = silkPoint(s, 8);
    head[0] += close ? 29 : 17;
    head[1] -= 13;
    const path = [...body, head];
    for (let j = 1; j < path.length; j++) line(...path[j - 1], ...path[j], r * 1.45, '#561e2d');
    for (let j = 0; j < body.length; j++) {
      const [x, y] = body[j],
        k = j + s.shed;
      for (let q of [-1, 1]) {
        const foot = x + q * r * 0.43 + sin(t * 6 + k) * (s.trail < 1 ? 9 : 2);
        line(x, y + r * 0.48, foot, y + r * 0.99, 7, ink);
        line(foot, y + r * 0.99, foot - 7, y + r * 1.23, 5, '#c96942');
      }
    }
    if (!close) {
      for (let j = 0; j < s.shed; j++) drawCarapace(art, 62 + 61 * j, 284, 21, 10, t);
    }
    for (let j = 7; j >= s.shed; j--) {
      const [x, y] = silkPoint(s, j),
        id = s.order[j],
        k = silkKind[id],
        lit = s.charged.includes(id);
      const hot = silkPulse?.id === id && t - silkPulse.time < 0.54;
      drawCarapace(art, x, y, r, 9, t);
      const wanted = k === p.organ && !lit;
      if (wanted || hot) glow(x, y, r * 1.6, silkTint[k] + (hot ? 'cf' : '80'));
      const effort =
        drag?.slot === j && close && wanted
          ? unit(Math.hypot(drag.u - drag.x, drag.v - drag.y) / 65)
          : 0;
      const rr = r * (lit ? 0.6 : 0.51) + effort * 8;
      if ((lit || effort) && k === 1)
        for (let q of [-1, 1])
          oval(x + q * r * 0.46, y, r * 0.33, r * (0.5 + 0.09 * sin(t * 4)), '#48bca499');
      if ((lit || effort) && k === 0)
        for (let q of [-1, 1]) line(x + r * 0.36, y, x + r * 0.94, y + q * r * 0.37, 7, gold);
      if (lit && k === 2)
        for (let q of [-1, 1]) line(x + q * r * 0.8, y - r * 0.61, x, y - r * 0.85, 8, '#be9eff');
      oval(x, y, rr + 3, rr + 3, lit ? cream : wanted ? gold : '#613438');
      oval(x, y, rr, rr, ink);
      sign(x, y, k, rr * 0.74);
      if (close) {
        rect(x - 59, 302, 118, 22, ink);
        text(x, 318, silkNames[k], lit ? mint : cream, 16);
        if (wanted) {
          const [dx, dy] = k === 0 ? [1, 0] : [0, k === 2 || k === 4 ? 1 : -1];
          const q = 54 + 8 * sin(t * 5);
          for (let a of [-1, 1])
            line(
              x + q * dx,
              y + q * dy,
              x + (q - 10) * dx + dy * a * 10,
              y + (q - 10) * dy + dx * a * 10,
              4,
              gold,
            );
        }
      } else if (wanted) oval(x, y - 54, 4, 4, gold);
    }
    drawCarapace(art, ...head, r * 1.22, 0, t);
    const [x, y] = silkPoint(s, s.rider);
    pilgrim(x, y - r * 0.94, close ? 1.95 : 0.81, abs(s.rider - s.target) > 0.01);
    if (close && !silkAwake(s)) {
      const nearest = s.order
        .map((id, j) => ({ j, id }))
        .filter(({ id }) => silkKind[id] === p.organ && !s.charged.includes(id))
        .sort((a, b) => abs(a.j - s.rider) - abs(b.j - s.rider))[0];
      if (nearest && abs(nearest.j - s.rider) > 0.4) {
        const q = Math.sign(nearest.j - s.rider),
          cx = q > 0 ? 597 : 43;
        oval(cx, 87, 23, 23, ink);
        sign(cx, 87, p.organ, 15);
        for (let v of [-1, 1]) line(cx + q * 33, 87, cx + q * 24, 87 + v * 8, 3, gold);
      }
    }
    if (!close) {
      const count = p.song.length;
      for (let j = 0; j < count; j++) {
        const x = 320 + (j - (count - 1) / 2) * 41;
        oval(x, 94, 15, 15, ink);
        if (j < s.notes.length) sign(x, 94, s.notes[j], 11);
        else oval(x, 94, 4, 4, '#e5af78');
      }
      if (silkAwake(s) && silkReady(s)) text(320, 136, '♫', cream, 18);
    }
    if (drag && drag.slot >= s.shed && Math.hypot(drag.u - drag.x, drag.v - drag.y) > 8) {
      line(drag.x, drag.y, drag.u, drag.v, 2, gold);
      oval(drag.u, drag.v, 23, 23, ink);
      sign(drag.u, drag.v, silkKind[s.order[drag.slot]], 17);
    }
  }
  // Reliefs mark the relationships between organs, independent of their current positions.
  function relief() {
    const x = stage === 2 || stage === 3 || stage === 5 ? 449 : 471;
    const y = stage === 2 ? 93 : 149;
    const panel = '#352333';
    const length = stage === 1 ? 3 : stage === 2 || stage === 3 ? 2 : 8;
    const spacing = length === 8 ? 29 : 48,
      w = (spacing * (length - 1)) / 2 + 29;
    for (const d of [-1, 1]) {
      const a = x + d * (w - 10);
      rect(a - 7, y, 14, 251 - y, panel);
      for (let j = 0; j < 4; j++) rect(a - 5, y + 29 + 17 * j, 10, 5, '#936146');
    }
    rect(x - w, y - 24, 2 * w, 48, ink);
    rect(x - w + 2, y - 22, 2 * w - 4, 44, '#94584b');
    rect(x - w + 4, y - 19, 2 * w - 8, 38, panel);
    for (let i = 0; i < length; i++) {
      const a = x + (i - (length - 1) / 2) * spacing;
      const type = [
        [0, -1, -1, -1, -1, -1, -1, 0],
        [2, 4, 2],
        [0, 0],
        [2, 2],
        [-1, 1, -1, -1, -1, -1, 1, -1],
        [2, -1, -1, 4, 3, -1, -1, 2],
      ][stage][i];
      if (type >= 0) sign(a, y, type, 11);
      else oval(a, y, 3, 3, '#b17f68');
      if (stage === 3) {
        line(a, y + 27, a, y + 48, 3, gold);
        for (let q of [-1, 1]) line(a, y + 48, a + q * 7, y + 39, 3, gold);
      }
    }
    if (stage === 2) iris(x + w + 20, y, 15, cream);
    if (stage === 4 || stage === 5)
      for (let q of [-1, 1]) line(x + q * 61, y + 28, x + q * 61, y + 43, 2, mint);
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
    if (!m) relief();
    const trail = [];
    for (let j = s.shed; j <= 8; j++) {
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
      const j = i + s.shed;
      if (!curl) for (let q of [-1, 1]) line(x, y + 6, x + q * 7 + sin(j + t * 11) * 4, y + 21, 3, ink);
      drawCarapace(art, x, y, j === 8 ? 19 + stage : 14 + stage * 0.85, j === 8 ? 0 : 9, t);
      if (j < 8) {
        const k = silkKind[s.order[j]];
        oval(x, y, 9, 9, ink);
        sign(x, y, k, 6);
      }
    });
    const [x, y] = trail[Math.max(0, Math.round(s.rider) - s.shed)];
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
    if (!m) {
      const k = silkKind[s.order[Math.round(s.rider)]];
      text(
        320,
        318,
        silkReady(s) ? 'La carapace résonne.' : '◇   ' + p.name.toUpperCase() + '   ◇',
        gold,
        15,
      );
    } else if (stage !== 5) {
      for (let j = 0; j < 26; j++) {
        const q = unit((m - 4.1 - rand(j) * 0.55) * 1.5);
        if (q > 0 && q < 1) rect(601 - 80 * q, 235 - 56 * sin(q * PI) + j, 5, 4, gold);
      }
    }
  }
  function cocoon() {
    rect(0, 0, 640, 396, 'rgba(13,10,28,' + 0.72 * smooth((m - 3) / 2) + ')');
    const n = s.thread;
    for (let j = 0; j < n; j++) {
      const [x, y] = silkPins[j],
        [u, v] = silkPins[j + 1];
      for (let k = -4; k <= 4; k++)
        line(x + k, y - k, u + k * 2, v + k * 2, 1, k % 2 ? '#cf8463' : cream);
    }
    if (n < silkPins.length - 1) {
      const a = silkPins[n],
        b = silkPins[n + 1];
      for (let j = 1; j < silkPins.length; j++) oval(...silkPins[j], 6, 6, '#b67b50');
      for (const [pt, c] of [
        [a, gold],
        [b, mint],
      ]) {
        glow(...pt, 40, c + '88');
        oval(...pt, 15, 15, ink);
        oval(...pt, 10, 10, c);
      }
      const q = (t * 1.25) % 1;
      oval(a[0] + q * (b[0] - a[0]), a[1] + q * (b[1] - a[1]), 4, 4, cream);
      if (drag) line(...a, drag.u, drag.v, 3, cream);
      text(320, 354, 'Tends le fil entre les attaches.', cream, 16);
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
    sign(320, 161, 4, 41 + pulse * 5);
    rock(134, 305, 372);
    pilgrim(320 + s.walk, 305, 1.48, !!silkDir);
  }
  if (s.inside) interior();
  else {
    if (m || z === 2) landscape();
    else if (z === 3) echoView();
    else back();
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
