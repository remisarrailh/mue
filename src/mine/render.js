// Keep gameplay in 320 × 198 units, but rasterise text and scenery at display density.
let pitScale = 0;
function pitResolution(scale) {
  if (scale === pitScale) return;
  pitScale = scale;
  world.width = 320 * (scale || 3);
  world.height = 198 * (scale || 3);
  world.style.imageRendering = scale ? 'auto' : '';
  pen.imageSmoothingEnabled = false;
}
const pitTiles = new Map();
function terrainTiles(colors, lamp) {
  if (pitTiles.has(lamp)) return pitTiles.get(lamp);
  const sheet = document.createElement('canvas'),
    n = 24;
  sheet.width = n * 16;
  sheet.height = n * 14;
  let c = sheet.getContext('2d');
  for (let k = 1; k <= 13; k++)
    for (let variant = 0; variant < 16; variant++) {
      c.save();
      c.translate(variant * n, k * n);
      c.beginPath();
      c.rect(0, 0, n, n);
      c.clip();
      let seed = pitHash(k, variant);
      function rand(m) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return Math.floor((seed * m) / 4294967296);
      }
      function fill(x, y, w, h, tint) {
        c.fillStyle = tint;
        c.fillRect(x, y, w, h);
      }
      function facet(x, y, w, h, dark, mid, bright) {
        for (let j = -h; j <= h; j++) {
          let a = Math.floor(w * (1 - Math.abs(j / h) * 0.65));
          fill(x - a, y + j, 2 * a + 1, 1, dark);
          if (j < h - 1 && j > -h) fill(x - a + 1, y + j, Math.max(1, 2 * a - 2), 1, mid);
          if (j < 0) fill(x - a + 1, y + j, Math.max(1, a - 1), 1, bright);
        }
      }
      let [base, light] = colors[k === 13 ? 10 : k],
        soil = k === 9 || k === 5 || k === 6;
      if (k <= 6) {
        base = soil ? '#292330' : '#43262a';
        light = soil ? '#40384b' : '#623b32';
      }
      fill(0, 0, n, n, base);
      fill(0, 0, 23, 23, light);
      for (let j = 0; j < 9; j++) {
        let x = rand(n),
          y = rand(n);
        fill(x, y, rand(5) + 2, rand(2) + 1, base);
        fill(x, y + 3, rand(4) + 1, 1, '#ffffff0d');
      }
      if (k === 1 || k === 2) {
        let fiber = k === 2;
        for (let j = 0; j < 3; j++) {
          let start = 2 + j * 8;
          for (let y = 0; y < 24; y++) {
            let x = start + Math.round(Math.sin(y * 0.27) * Math.sin(variant + j) * (fiber ? 2 : 1));
            fill(x, y, 6, 1, fiber ? '#5e8139' : '#8d4932');
            fill(x + 1, y, 2, 1, fiber ? '#a1c85b' : '#c07942');
          }
          fill(start, rand(19), 2, 4, fiber ? '#c5de84' : '#e59752');
        }
      } else if (k >= 3 && k <= 6) {
        let shade = ['#544f60', '#a4451e', '#196b85', '#883c31'][k - 3];
        let a = 7 + rand(10),
          b = 8 + rand(8);
        facet(
          a,
          b,
          k === 5 ? 5 : 7,
          k === 5 ? 8 : 6,
          shade,
          oreColors[k - 1],
          k === 5 ? '#b8ffff' : '#ffd89e',
        );
        if (variant % 3)
          facet(
            a > 11 ? 5 : 18,
            5 + rand(13),
            3,
            k === 5 ? 5 : 3,
            shade,
            oreColors[k - 1],
            oreColors[k - 1],
          );
        fill(a - 2, b - 3, 2, 2, '#fff6db');
      } else if (k === 11 || k === 12) {
        fill(1, 1, 22, 22, base);
        fill(2, 2, 20, 1, light);
        for (let x of [3, 18])
          for (let y of [3, 18]) {
            fill(x, y, 3, 3, '#15141c');
            fill(x, y, 2, 1, '#afa08b');
          }
        fill(7, 10, 10, 4, '#16131c');
        fill(7, 14, 10, 1, light);
      } else if (k === 10 || k === 13) {
        if (k === 13 && !lamp) {
          fill(0, 0, 24, 24, '#100e1b');
          fill(rand(12), rand(18), 11, 3, '#24203c');
          fill(rand(22), rand(22), 2, 2, '#73bcba');
        } else {
          fill(0, 4, 24, 16, '#b38969');
          fill(0, 5, 24, 9, '#dabd92');
          fill(0, 5, 24, 2, '#ffe5be');
          fill(rand(10), 12, 10, 1, '#ae805e');
        }
      }
      c.restore();
    }
  pitTiles.set(lamp, sheet);
  return sheet;
}

function drawPit(g, t, preview = false) {
  let m = net.mine,
    h = hero ?? {
      x: m.x,
      y: m.y,
      face: 1,
      vx: 0,
      ground: true,
      door: Number(!!group[0].state.off),
      vent: 1,
    },
    cx = Math.round(Math.max(0, Math.min(pitW * 8 - 320, h.x - 160))),
    cy = Math.round(Math.max(0, Math.min(pitFloor * 8 - 174, h.y - 95)));
  pitCam = [cx, cy];
  let ivory = '#f9e3b0',
    amber = '#ffb449',
    blue = '#78e5d0',
    ink = '#0d0b14',
    rust = '#c1533b';
  function r(x, y, w, b, c) {
    g.fillStyle = c;
    g.fillRect(Math.floor(x), Math.floor(y), w, b);
  }
  function line(x, y, a, b, w, c) {
    let n = Math.max(Math.abs(x - a), Math.abs(y - b), 1);
    for (let j = 0; j <= n; j++) r(x + ((a - x) * j) / n, y + ((b - y) * j) / n, w, w, c);
  }
  function text(x, y, s, c = ivory, size = 9, align = 'center') {
    g.font = 'bold ' + size + 'px Consolas, monospace';
    g.textAlign = align;
    g.fillStyle = c;
    g.fillText(s, x, y);
  }
  function panel(x, y, w, b, c) {
    r(x, y, w, b, ink);
    r(x + 1, y + 1, w - 2, b - 2, c);
    r(x + 2, y + 2, w - 4, b - 4, '#211d26');
  }
  function gem(x, y, i) {
    let c = oreColors[i];
    r(x - 4, y - 2, 9, 5, ink);
    r(x - 2, y - 4, 5, 9, ink);
    r(x - 3, y - 1, 7, 3, c);
    r(x - 2, y - 3, 5, 6, c);
    r(x - 2, y - 2, 2, 2, ivory);
  }
  function tool(x, y, i, c) {
    if (i === 0) {
      line(x - 6, y + 6, x + 4, y - 5, 2, '#d58a45');
      line(x - 4, y - 7, x + 3, y - 5, 3, c);
      line(x + 3, y - 5, x + 6, y + 2, 2, c);
    }
    if (i === 1) {
      for (let j = 0; j < 20; j++) {
        let a = j * 0.45;
        r(x + Math.cos(a) * j * 0.35, y + Math.sin(a) * j * 0.35, 2, 2, c);
      }
      line(x + 6, y - 3, x + 6, y + 7, 2, c);
    }
    if (i === 2) {
      r(x - 3, y - 8, 7, 4, c);
      r(x - 6, y - 5, 13, 2, c);
      r(x - 5, y - 3, 11, 8, '#84472b');
      r(x - 3, y - 3, 7, 8, amber);
      r(x - 1, y, 3, 5, ivory);
      r(x - 6, y + 5, 13, 2, c);
    }
    if (i === 3) {
      r(x - 7, y - 5, 9, 9, rust);
      r(x - 6, y + 2, 4, 6, c);
      for (let j = 0; j < 4; j++) r(x + 2 + j * 2, y - 4 + j, 2, 8 - j * 2, j % 2 ? '#95847a' : c);
    }
  }
  g.imageSmoothingEnabled = false;
  r(0, 0, 320, 198, ink);
  let reveal = smoothHull((h.y - 675) / 145),
    scale = 1 - 0.474 * reveal;
  g.save();
  let approach = smoothHull((h.x - 382) / 139) * reveal;
  scale += approach * 0.23;
  g.translate(
    reveal * cx * 0.526 + approach * 0.23 * (cx - 608),
    reveal * (16 + (cy - 552) * 0.526) + approach * (0.23 * (cy - 824) - 8),
  );
  g.scale(scale, scale);
  for (let i = 0; i < 26; i++) {
    let X = i * 16 - ((cx * 0.32) % 64),
      Y = -((cy * 0.25) % 48);
    r(X, Y, 9, 260, h.y < 180 ? '#2a1921' : h.y < 331 ? '#15222d' : '#291420');
    r(X, Y, 2, 260, '#33252d');
    for (let j = 0; j < 6; j++) r(X + 1, Y + 48 * j, 11, 3, '#493039');
  }
  if (cy < 56) {
    r(0, 0, 320, 56 - cy, '#264645');
    for (let i = 0; i < 30; i++) {
      let a = i * 13 - (cx % 38),
        b = 25 + (pitHash(i, 4) % 27) - cy;
      r(a, 0, 7, b, '#183633');
      r(a + 2, 0, 2, b + 6, '#56925b');
    }
  }
  const colors = [
    '',
    ['#66392b', '#af6241'],
    ['#384330', '#7c9f49'],
    ['#46404a', '#938d91'],
    ['#673133', '#df722b'],
    ['#15404d', '#38b7b1'],
    ['#57363c', '#de6741'],
    ['#43292a', '#704234'],
    ['#512433', '#843342'],
    ['#2d2939', '#494259'],
    ['#766354', '#ddbd8a'],
    ['#332f3b', '#76635c'],
    ['#1b1821', '#40343b'],
  ];
  if (cy < 552) {
    // Condensation, hanging roots and luminous spores behind the excavated wall.
    for (let i = 0; i < 54; i++) {
      let X = ((i * 117 + 683 - Math.floor(cx * 0.45)) % 367) - 20;
      let Y = ((i * 83 + 1134 - Math.floor(cy * 0.66)) % 225) - 14;
      if (i % 4 === 0) {
        for (let j = 0; j < 20; j++) {
          let a = X + Math.sin(j * 0.19 + i) * 3;
          r(a, Y + j * 2, 2, 2, h.y < 180 ? '#3f4530' : '#552532');
          if (j % 8 === 0) r(a - 1, Y + j * 2, 4, 1, h.y < 180 ? '#627043' : '#a34639');
        }
      } else {
        let phase = (t * 0.23 + i * 0.43) % 1;
        r(X + Math.sin(t + i) * 4, Y + phase * 35, 1, 2, i % 5 ? '#69484a' : '#6aa893');
      }
    }
  }
  if (cy > 350) {
    let x = 94 - cx,
      y = 558 - cy;
    r(-cx, 552 - cy, 608, 272, '#110e16');
    for (let i = 0; i < 18; i++) {
      let a = 12 + i * 34 - cx;
      r(a, y - 6, 21, 273, '#37292b');
      r(a + 2, y - 6, 3, 273, '#735346');
      for (let j = 0; j < 7; j++) r(a - 2, y + 41 * j, 25, 5, ink);
    }
    group[0].paint(t * 1000);
    panel(x - 5, y - 5, 430, 270, '#a98362');
    g.drawImage(group[0].cv, x, y, 420, 260);
    // The collector is on the other side of a sealed observation window.
    for (let i = 0; i < 7; i++) {
      let a = x + i * 70;
      r(a, y, 2, 260, '#aeccd032');
      r(a + 2, y, 1, 260, '#0b141957');
      for (let j = 0; j < 3; j++) line(a + 3, y + 32 + j * 80, a + 24, y + 11 + j * 80, 2, '#d3faf717');
    }
    r(x, y, 420, 260, '#122c3929');
    panel(x + 151, y + 235, 118, 20, '#967460');
    text(x + 210, y + 249, 'I · CONTREPRESSION', ivory, 10);
    // A single exposed feed links the gauge to both retaining bolts.
    let running = !group[0].state.off,
      cycle = (group[0].state.phase / 3) % 1;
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
    let lift = Math.floor(80 * h.door),
      kick = h.knock && t - h.knock < 0.18 ? Math.round(Math.sin(t * 90) * 2) : 0;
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
    let retract = running ? 0 : Math.round(28 * hullUnit(h.vent / 0.5));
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
  let lamp = !!(m.gear & 4),
    tiles = terrainTiles(colors, lamp);
  for (let j = Math.floor(cy / 8) - Math.ceil(17 * reveal); j < Math.ceil((cy + 198) / 8) + 6; j++)
    for (let i = reveal ? 0 : Math.floor(cx / 8); i < (reveal ? pitW : Math.ceil((cx + 320) / 8)); i++) {
      let k = cellIII(i, j),
        x = i * 8 - cx,
        y = j * 8 - cy,
        q = pitHash(i, j);
      if (!k) {
        if (j >= 7 && j < 68 && cellIII(i, j + 1) && q % 5 === 1) {
          r(x + 3, y + 3, 2, 5, '#80605a');
          r(x + 1, y + 2, 6, 3, j > 42 ? rust : blue);
          r(x + 2, y + 1, 4, 2, ivory);
        }
        continue;
      }
      let light = colors[k === 13 ? 10 : k][1];
      g.drawImage(tiles, (q % 16) * 24, k * 24, 24, 24, x, y, 8, 8);
      if (k === 8 && Math.sin(t * 5 + i * 0.4 + j) > 0.6) r(x + 1, y + 1, 5, 1, '#e4654c');
      if (j === 7) {
        r(x, y, 8, 2, '#84ab48');
        r(x + 3, y - 3, 1, 4, '#c7dd70');
      }
      if (j === 7 && i > 33 && i < 42) r(x, y, 8, 2, '#b7d459');
      if (!cellIII(i, j - 1)) r(x, y, 8, 0.5, k < 7 ? oreColors[k - 1] : light);
    }
  let x = Math.round(h.x - cx),
    y = Math.round(h.y - cy),
    d = h.face;
  if (h.y > 160 && h.y < 560) {
    let radius = lamp ? 150 : 62;
    let shadow = g.createRadialGradient(x, y - 10, radius * 0.32, x, y - 10, radius * 1.25);
    shadow.addColorStop(0, 'rgba(13,11,20,0)');
    shadow.addColorStop(1, lamp ? 'rgba(13,11,20,.58)' : 'rgba(13,11,20,.93)');
    g.globalAlpha = Math.min(1, (h.y - 160) / 140);
    r(0, 0, 320, 198, shadow);
    g.globalAlpha = 1;
  }
  if (h.climb) {
    r(x - 1, 0, 2, y - 10, '#c99d63');
    for (let j = 0; j < y - 8; j += 6) r(x - 2, j, 4, 2, '#764326');
  }
  let stride = h.ground ? Math.round(Math.sin(h.x * 0.4) * 3) : 2;
  for (let j of [-1, 1]) line(x - 1, y - 6, x + stride * j, y - 2, 2, ink);
  r(x - 4, y - 13, 9, 10, '#223441');
  r(x - 5, y - 15, 11, 4, rust);
  for (let j = 0; j < 10; j++) r(x - 4 * d - j * d, y - 14 + Math.sin(j * 0.5 + t * 6), 2, 2, '#f3673c');
  r(x - 6, y - 22, 13, 10, ink);
  r(x - 4 + d, y - 21, 9, 8, ivory);
  for (let j of [-2, 2]) r(x + j + d * 2, y - 19, 1, 4, ink);
  if (lamp) {
    r(x - 5 * d - 2, y - 9, 5, 6, amber);
    r(x - 5 * d - 1, y - 8, 3, 3, ivory);
  }
  if (h.hit && t - h.hit[2] < 0.2) {
    let [i, j, at, locked] = h.hit,
      X = i * 8 - cx,
      Y = j * 8 - cy;
    g.strokeStyle = locked ? rust : ivory;
    g.strokeRect(X + 0.5, Y + 0.5, 8, 8);
    line(x, y - 8, x + (X + 4 - x) * 0.54, y - 8 + (Y + 12 - y) * 0.54, 2, '#c8864b');
    if (m.gear & 1) tool(x + (X + 4 - x) * 0.5, y - 8 + (Y + 12 - y) * 0.5, m.gear & 8 ? 3 : 0, ivory);
  }
  sparksIII = sparksIII.filter(([a, b, v, w, start, c]) => {
    let age = t - start;
    if (age > 0.38) return false;
    r(a + age * v - cx, b + w * age + age * age * 175 - cy, 2, 2, c);
    return true;
  });
  // The deep cavern also scales the camera as the collector comes into view.
  const focus = preview && g.getTransform().transformPoint({ x, y: y - 18 });
  g.restore();
  if (h.door === 1 && h.x > 550 && h.y > 804) {
    g.globalAlpha = hullUnit((h.x - 550) / 42) * 0.88;
    r(0, 0, 320, 198, '#ffefbf');
    g.globalAlpha = 1;
  }
  if (preview) return focus;
  panel(3, 3, 57, 20, '#6c8c68');
  text(31, 16, '↑ Forêt', ivory, 10);
  panel(244, 3, 73, 20, '#b38852');
  text(280, 16, bench ? '× Fermer' : showPads ? 'Établi' : 'Établi C', amber, 10);
  panel(63, 3, 178, 20, '#53463d');
  for (let j = 0; j < 6; j++) {
    let a = 71 + j * 29;
    gem(a, 13, j);
    text(
      a + 6,
      16,
      String(Math.min(99, m.bag[j])),
      h.found === j + 1 && t - h.foundAt < 0.5 ? amber : ivory,
      9,
      'left',
    );
  }
  if (bench) {
    panel(10, 26, 300, 169, '#9b7955');
    text(160, 38, 'III   ·   LES ENTRAILLES', amber, 10);
    toolsIII.forEach(([name, desc, cost], i) => {
      let y = 43 + i * 30,
        built = m.gear & (1 << i),
        ok = cost.every(([id, n]) => m.bag[id] >= n) && (i !== 3 || (m.gear & 7) === 7);
      panel(16, y, 288, 29, built ? '#408077' : ok ? amber : '#5b4641');
      tool(32, y + 13, i, built ? blue : ivory);
      text(49, y + 12, name, built ? blue : ivory, 10, 'left');
      text(49, y + 23, desc, '#dfd1c5', 8, 'left');
      if (built) text(269, y + 18, 'ÉQUIPÉ', blue, 10);
      else
        cost.forEach(([id, n], j) => {
          let a = 193 + j * 37;
          gem(a, y + 14, id);
          text(a + 7, y + 17, n, m.bag[id] >= n ? blue : '#ff8864', 10, 'left');
        });
    });
    for (let i = 0; i < 6; i++) text(36 + 49 * i, 174, oreNames[i], oreColors[i], 9);
    text(160, 188, h.until > t ? h.note : 'Toucher une recette pour fabriquer', ivory, 9);
    return;
  }
  let depth = Math.max(0, Math.floor(h.y / 8) - 7);
  if (reveal < 0.65) {
    let labelX = y < 64 ? 67 : 160;
    r(labelX - 57, 23, 114, 14, '#110e18df');
    text(
      labelX,
      33,
      depth +
        ' m   ·   ' +
        (h.y < 168
          ? 'Racines'
          : h.y < 328
            ? 'Géodes'
            : h.y < 488
              ? 'Moelle'
              : h.y < 552
                ? 'Blindage'
                : 'Collecteur'),
      ivory,
    );
  }
  if (reveal < 0.85 && (h.until > t || (h.y < 66 && !Object.keys(m.holes).length))) {
    panel(69, 133, 182, 17, '#806344');
    text(
      160,
      145,
      h.until > t ? h.note : showPads ? 'Maintenir sur la terre' : 'Clic maintenu ou E pour creuser',
      ivory,
      9,
    );
  }
  if (showPads)
    for (let [x, k] of [
      [24, 'left'],
      [76, 'right'],
      [245, 'dig'],
      [294, 'jump'],
    ]) {
      g.globalAlpha = [...pads.values()].includes(k) ? 0.94 : 0.78;
      panel(x - 16, 157, 33, 34, '#977655');
      if (k === 'dig') tool(x, 174, 0, amber);
      else {
        let dx = k === 'left' ? 1 : -1;
        g.beginPath();
        if (k === 'jump') {
          g.moveTo(x - 7, 177);
          g.lineTo(x, 170);
          g.lineTo(x + 7, 177);
        } else {
          g.moveTo(x + 3 * dx, 167);
          g.lineTo(x - 4 * dx, 174);
          g.lineTo(x + 3 * dx, 181);
        }
        g.lineWidth = 2;
        g.strokeStyle = ivory;
        g.stroke();
      }
      g.globalAlpha = 1;
    }
}
