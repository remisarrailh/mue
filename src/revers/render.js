// IV · Le Revers. The floor is viewed from above, with the machinery in elevation.
function drawRear(g, t, preview = false) {
  const r = net.rear,
    i = r.room,
    [name, id, lock, tint] = reverseRooms[i],
    base = i === 4;
  const { r: box, line } = caveBrush(g);
  const ink = '#090b13',
    dark = '#151824',
    steel = '#504c53',
    rim = '#887367',
    cream = '#ffe8b3',
    gold = '#ffbd60',
    red = '#ff5a47',
    mint = '#72efcd';
  const alarm = r.alarm && !base,
    blink = Math.sin(t * 7) > 0,
    accent = alarm && blink ? red : tint;
  function label(x, y, str, c = cream, n = 8, align = 'center') {
    g.font = 'bold ' + n + 'px Consolas, monospace';
    g.textAlign = align;
    g.fillStyle = ink;
    g.fillText(str, x + 0.6, y + 0.7);
    g.fillStyle = c;
    g.fillText(str, x, y);
  }
  function plate(x, y, w, h, c = dark, l = rim) {
    box(x, y, w, h, ink);
    box(x + 1, y + 1, w - 2, h - 2, c);
    box(x + 1, y + 1, w - 2, 1, l);
    box(x + 1, y + 1, 1, h - 2, l);
    box(x + 2, y + h - 3, w - 3, 2, '#09091188');
  }
  function oval(x, y, w, h, c) {
    for (let j = -h; j <= h; j++) {
      const a = Math.round(w * Math.sqrt(1 - (j / h) ** 2));
      box(x - a, y + j, 2 * a + 1, 1, c);
    }
  }
  function glow(x, y, d, color) {
    const f = g.createRadialGradient(x, y, 0, x, y, d);
    f.addColorStop(0, color + '59');
    f.addColorStop(1, color + '00');
    g.fillStyle = f;
    g.fillRect(x - d, y - d, d * 2, d * 2);
  }
  function eye(x, y, z, c = tint) {
    const h = Math.max(1, Math.floor(Math.min(1, Math.abs(Math.sin(t * 1.25 + x)) * 9) * z * 0.65));
    oval(x, y, z + 2, h + 2, ink);
    oval(x, y, z, h, cream);
    const dx = Math.round(Math.max(-1, Math.min(1, (r.x - x) / 50)) * z * 0.32);
    oval(x + dx, y, Math.ceil(z * 0.35), h, c);
    box(x + dx - 1, y - h, 2, h * 2 + 1, ink);
    box(x + dx - 2, y - h + 1, 2, 2, '#fffada');
  }
  function tool(x, y, k, c) {
    if (k === 0) {
      line(x - 4, y + 4, x + 3, y - 4, 2, c);
      line(x + 4, y + 4, x - 3, y - 4, 2, c);
      box(x, y, 1, 1, ink);
    }
    if (k === 1) {
      line(x - 4, y + 4, x + 2, y - 2, 2, c);
      oval(x + 2, y - 2, 3, 3, c);
      box(x + 2, y - 5, 3, 4, ink);
    }
    if (k === 2) {
      box(x - 5, y - 3, 10, 5, c);
      for (let n = -4; n < 5; n += 3) box(x + n, y + 2, 1, 2, c);
      box(x + 3, y - 2, 2, 3, ink);
    }
  }
  function arrow(x, y, j, c) {
    const dx = [0, 1, 0, -1][j],
      dy = [-1, 0, 1, 0][j];
    for (let side of [-1, 1])
      line(x + dx * 3, y + dy * 3, x - dx * 2 + side * dy * 6, y - dy * 2 + side * dx * 6, 2, c);
  }
  g.save();
  g.imageSmoothingEnabled = false;
  box(0, 0, 320, 198, ink);
  // Riveted deck plates, recessed grates and service tracks.
  for (let a = 0; a < 10; a++)
    for (let b = 0; b < 8; b++) {
      let x = a * 32,
        y = 42 + b * 18,
        q = pitHash(a, b + i * 12);
      plate(
        x,
        y,
        32,
        18,
        base ? ['#232532', '#252732', '#272934', '#202430'][q % 4] : deckColors[id],
        '#383945',
      );
      box(x + 3, y + 3, 2, 1, '#615653');
      box(x + 28, y + 13, 2, 1, ink);
      if (q % 6 === 0) for (let k = 0; k < 6; k++) box(x + 5 + k * 4, y + 5, 2, 8, '#10121b');
      else
        for (let k = 0; k < 3; k++)
          box(x + 5 + ((((q >> k) % 14) + 14) % 14), y + 6 + k * 2, 5, 1, '#191b25');
    }
  // Inset inspection windows under the grating reveal the organ's drive.
  if (base)
    for (let side of [-1, 1]) {
      const x = 160 + side * 96,
        y = side === 1 ? 150 : 81;
      g.save();
      g.beginPath();
      g.rect(x - 37, y - 15, 74, 30);
      g.clip();
      box(x - 37, y - 15, 74, 30, ink);
      for (let j = 0; j < 6; j++) {
        let u = x - 35 + j * 13,
          v = y + Math.round(Math.sin(t * 2 + j + i) * 6);
        if (id === 1 || id === 5 || base) {
          plate(u, y - 20, 10, 40, '#26383c');
          box(u + 2, v - 5, 6, 12, base ? '#377972' : tint);
          box(u + 2, v - 5, 2, 12, cream);
        } else if (id === 0 || id === 4 || id === 7) {
          plate(u, y - 20, 9, 24 + v - y, steel);
          box(u + 2, v + 2, 5, 20, '#a25a36');
          plate(u - 1, v + 6, 11, 6, tint);
        } else {
          oval(u, v, 8, 7 + Math.round(3 * Math.sin(t * 3)), tint);
          line(u, v, u + 3, y + 22, 3, '#562738');
        }
      }
      box(x - 37, y - 15, 74, 30, '#0c0f1bb5');
      for (let k = -35; k <= 35; k += 7) box(x + k, y - 15, 3, 30, '#323340');
      box(x - 37, y - 15, 74, 2, rim);
      box(x - 37, y + 13, 74, 2, '#443634');
      g.restore();
    }
  if (base)
    for (let a of [132, 185]) {
      box(a, 43, 3, 137, ink);
      box(a, 44, 1, 136, '#726351');
    }
  if (base)
    for (let b of [91, 140]) {
      box(0, b, 320, 3, ink);
      box(0, b + 1, 320, 1, '#615452');
    }
  for (let a = 0; a < 320; a += 32) {
    plate(a, 14, 32, 40, '#24202a', '#64504a');
    for (let j = 0; j < 4; j++) {
      let x = a + 3 + j * 7;
      box(x, 16, 6, 36, ink);
      box(x + 1, 16, 3, 34, j % 2 ? '#593333' : '#403a40');
      box(x + 1, 17, 1, 31, '#836250');
    }
    plate(a, 46, 32, 10, steel);
    plate(a, 179, 32, 12, '#423b40');
  }
  for (let x of [1, 306]) for (let j = 0; j < 5; j++) plate(x, 55 + j * 25, 13, 25, '#36323c');
  for (let x of [28, 205, 286]) {
    plate(x - 9, 28, 21, 24, ink);
    for (let j = 0; j < 5; j++) box(x - 6, 32 + j * 4, 15, 2, '#46373c');
    box(x - 8, 50, 18, 2, accent);
    glow(x, 53, 28, accent);
  }
  for (let j = 0; j < 6; j++) {
    let x = 27 + j * 44;
    const h = 7 + ((j * 31 + i * 5) % 24);
    for (let k = 0; k < 32; k++) {
      const y = 17 + 4 * Math.sin(j + t) + h * Math.sin((Math.PI * k) / 32);
      box(x + k, y, 2, 3, ink);
      box(x + k, y, 1, 1, j % 2 ? '#864633' : '#684544');
    }
  }
  const art = {
    box,
    line,
    plate,
    oval,
    label,
    tool,
    eye,
    glow,
    cream,
    gold,
    mint,
    ink,
    steel,
    rim,
    red,
  };
  drawServiceDeck(r, art);
  // Silhouettes of the eight mechanisms behind the sockets.
  if (!base) {
    drawDrive(g, r, art);
    const [x, y] = socketsIV[id];
    oval(x, y, 21, 21, ink);
    oval(x, y, 19, 19, rim);
    oval(x, y, 17, 17, '#381824');
    if (!r.banked.includes(id) && !r.carried.includes(id)) {
      const p = r.cuts[id];
      const progress = !p
        ? 0
        : lock === 0
          ? p.clips.reduce((a, b) => a + b) / 3
          : lock === 1
            ? p.turn / (2 * Math.PI)
            : p.passes / 4;
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3 + t * 0.15;
        const d = 23 + Math.max(0, progress * 6 - j) * 1.6;
        line(
          x + Math.cos(a) * d,
          y + Math.sin(a) * d,
          x + Math.cos(a) * (d - 10),
          y + Math.sin(a) * (d - 10),
          2,
          progress * 6 > j ? gold : '#a04034',
        );
      }
      glow(x, y, 35, tint);
      eye(x, y + progress * 10, (13 - progress * 6) | 0);
      for (const side of [-1, 1])
        plate(x + side * (17 + Math.floor(progress * 8)) - 3, y - 5, 7, 12, steel);
      plate(x - 8, y + 12, 17, 15);
      tool(x, y + 19, lock, r.tools & (1 << lock) ? mint : gold);
    } else {
      oval(x, y, 14, 12, ink);
      box(x - 6, y + 7, 2, 8, '#8e3438');
    }
  } else {
    // Cylinders holding the recovered eyes, still separate.
    for (let k = 0; k < 8; k++) {
      const x = k < 4 ? 47 + k * 21 : 202 + (k - 4) * 21;
      plate(x - 9, 18, 19, 32, '#112425', '#927954');
      box(x - 6, 21, 2, 23, '#31615f');
      box(x - 4, 45, 10, 1, '#45736b');
      if (r.banked.includes(k)) {
        glow(x, 32, 16, mint);
        if (preview !== 'crossing') eye(x, 32, 6, reverseRooms.find((q) => q[1] === k)[3]);
      }
    }
    plate(223, 52, 47, 26, '#34222a');
    label(246, 66, 'IV', gold, 12);
    label(246, 75, 'MINE', cream, 7);
    for (let j = 0; j < 3; j++) oval(160, 105, 34 - j * 5, 18 - j * 3, [ink, '#315850', '#162e31'][j]);
    for (let j = 0; j < 12; j++) {
      const a = t * 0.5 + (j * Math.PI) / 6;
      box(159 + 30 * Math.cos(a), 104 + 15 * Math.sin(a), 3, 2, mint);
    }
    glow(160, 105, 28, mint);
    if (preview !== 'crossing') label(160, 108, r.banked.length + ' / 8', cream, 10);
    if (preview !== 'crossing')
      label(160, 85, r.banked.length === 8 ? 'À L’ABRI' : 'EXTRACTION', mint, 8);
  }
  if (preview !== 'crossing')
    rearExits(i).forEach((to, j) => {
      if (to < 0) return;
      const x = [160, 312, 160, 7][j],
        y = [47, 115, 179, 115][j],
        locked = to === 4 && refugeLocked(r),
        c = locked ? red : to === 4 ? mint : reverseRooms[to][3];
      if (j % 2) {
        box(x - 8, y - 22, 17, 44, '#141520');
        for (let v of [-1, 1]) {
          plate(x - 7, y + v * 21 - 3, 15, 7, steel);
          box(x - 4, y + v * 21, 10, 2, c);
        }
      } else {
        box(x - 22, j === 0 ? 16 : 176, 44, j === 0 ? 40 : 22, '#10131c');
        for (let u of [-1, 1]) {
          plate(x + u * 21 - 3, j === 0 ? 17 : 174, 7, j === 0 ? 40 : 24, steel);
          box(x + u * 20, j === 0 ? 27 : 177, 2, 18, c);
        }
      }
      if (locked) {
        const cy = j === 2 ? 176 : y;
        for (let k = -2; k <= 2; k++) {
          if (j % 2) plate(x - 7, cy + k * 8 - 4, 15, 8, steel, rim);
          else plate(x + k * 8 - 4, cy - 7, 8, 15, steel, rim);
        }
        plate(x - 8, cy - 8, 17, 17, ink, red);
        eye(x, cy, 6, red);
        line(x - 6, cy + 6, x + 6, cy - 6, 2, red);
      } else arrow(x, y, j, c);
      glow(x, y, 18, c);
      if (base)
        label(
          j === 1 ? 298 : j === 3 ? 21 : x,
          j === 0 ? 33 : y - 8,
          reverseRooms[to][0].split(' ')[0],
          c,
          7,
        );
      else if (to === 4)
        label(j === 1 ? 294 : j === 3 ? 26 : x, j === 0 ? 32 : y - 9, locked ? 'FERMÉ' : 'ABRI', c, 7);
    });
  drawCover(r, art);
  // Use a soft pool of light around the explorer and drifting sparks.
  const shade = g.createRadialGradient(r.x, r.y - 10, 32, r.x, r.y - 10, 235);
  shade.addColorStop(0, '#00000000');
  shade.addColorStop(1, '#02040e91');
  g.fillStyle = shade;
  g.fillRect(0, 16, 320, 170);
  for (let j = 0; j < 32; j++) {
    const x = (j * 71 + Math.sin(j + t * 0.6) * 6) % 320,
      y = 178 - ((j * 43 + t * (4 + (j % 4))) % 125);
    box(x, y, 1, j % 5 ? 1 : 2, j % 5 ? '#77635b' : accent);
  }
  const targets = rearTargets(r),
    near = rearNearby(r);
  for (const a of targets) {
    if (['eye', 'save', 'exit'].includes(a.k)) continue;
    const x = a.x,
      y = a.y;
    const b = r.boxes[a.k],
      empty = b.elapsed >= 6 && b.slots.every((v) => !v);
    if (empty) {
      plate(x - 11, y - 8, 23, 9, steel);
      box(x - 8, y - 7, 17, 3, ink);
      continue;
    }
    glow(x, y - 6, 19, gold);
    plate(x - 11, y - 15, 23, 17, '#87512e', gold);
    plate(x - 12, y - 17, 25, 8, '#996632', gold);
    for (const v of [-8, 6]) box(x + v, y - 16, 3, 16, '#412c26');
    box(x - 3, y - 10, 7, 5, ink);
    box(x - 2, y - 10, 5, 3, cream);
    arrow(x, y - 24 + Math.sin(t * 4) * 2, 2, gold);
  }
  for (const e of r.guards[i] || []) {
    const x = e.x,
      y = e.y - (e.flying ? 14 + Math.sin(t * 8) * 2 : 6);
    oval(x, e.y, 9, 3, '#090913aa');
    if (e.wind > 0 && !e.flying) {
      const size = Math.round(24 - e.wind * 26);
      for (let j = 0; j < 32; j++)
        box(
          x + size * Math.cos((j * Math.PI) / 16),
          y + size * 0.7 * Math.sin((j * Math.PI) / 16),
          2,
          1,
          red,
        );
    }
    if (e.wind > 0 && e.flying) {
      for (let j = 0; j < 200; j += 5) {
        const u = x + j * Math.cos(e.a),
          v = e.y + j * Math.sin(e.a);
        if (rearWall(i, u, v) || v > 178 || v < 49) break;
        box(u, v - 8, 3, 1, red);
      }
    }
    for (let side of [-1, 1]) {
      for (let j = -1; j < 2; j++) {
        const a = x + side * (10 + Math.sin(t * 17 + j) * 2);
        line(x, y, a, y + j * 5, 2, '#c8674d');
        line(a, y + j * 5, a + side * 2, y + 4 + j * 5, 1, ink);
      }
      if (e.flying) plate(x + side * 11 - 3, y - 6, 6, 11, '#974d46');
    }
    oval(x, y, 8, 7, ink);
    oval(x, y, 6, 5, e.hit > 0 ? cream : '#7b2634');
    box(x - 4, y - 2, 9, 3, e.wind > 0 ? cream : red);
    glow(x, y, e.wind > 0 ? 17 : 9, red);
  }
  for (let j = 0; j < r.carried.length; j++) {
    const x = r.x - r.face * (15 + j * 14),
      y = r.y - 14 + Math.sin(t * 4 + j) * 3;
    line(r.x, r.y - 7, x, y, 1, '#9b4537');
    eye(x, y, 5, gold);
  }
  oval(r.x, r.y, 9, 3, '#080810bb');
  if (!r.down && (r.shield < 0.1 || Math.floor(t * 13) % 2)) {
    drawMiner(
      g,
      { x: r.step * 3, ground: true, face: r.face },
      Math.round(r.x),
      Math.round(r.y),
      t,
      true,
    );
    const a = r.flash ? r.angle : r.face === 1 ? 0 : Math.PI;
    const x = r.x + Math.cos(a) * 12,
      y = r.y - 9 + Math.sin(a) * 12;
    if (r.gun) {
      line(r.x, r.y - 9, x, y, 4, ink);
      line(r.x, r.y - 9, x, y, 2, r.gun === 2 ? gold : rim);
    }
    if (r.flash) {
      glow(x, y, 19, gold);
      box(x - 2, y - 2, 6, 4, cream);
    }
  }
  for (const b of rearShots) {
    line(b.x, b.y - 8, b.x - b.vx * 0.028, b.y - 8 - b.vy * 0.028, 2, b.bad ? red : cream);
    if (b.bad) glow(b.x, b.y - 8, 11, red);
  }
  for (const p of rearDust) box(p.x, p.y, 2, 2, p.color);
  if (preview) {
    g.restore();
    return { x: r.x, y: r.y - 10 };
  }
  if (alarm) {
    const light = blink ? red : '#70333a';
    box(0, 15, 320, 2, light);
    box(0, 17, 2, 168, light);
    box(318, 17, 2, 168, light);
    box(0, 183, 320, 2, light);
    for (const x of [18, 302]) glow(x, 75, 46, light);
  }
  box(0, 0, 320, 15, ink);
  for (let j = 0; j < 5; j++) {
    box(5 + j * 7, 4, 5, 7, j < r.hp ? red : '#472b35');
  }
  label(
    44,
    11,
    r.gun ? (r.gun === 1 ? 'Clous ' : 'Fusil ') + r.ammo + '/6' : 'Sans arme',
    gold,
    8,
    'left',
  );
  label(151, 11, name, tint, 9);
  label(
    214,
    11,
    r.bag ? 'Sac ' + r.pack.filter(Boolean).length + '/6' : 'Sans sac',
    r.bag ? mint : rim,
    8,
  );
  for (let j = 0; j < 2; j++)
    if (r.carried.length > j) eye(250 + j * 14, 7, 5, gold);
    else oval(250 + j * 14, 7, 5, 3, '#463745');
  label(294, 11, r.banked.length + ' / 8', mint, 9);
  plate(285, 19, 31, 31, ink);
  reverseRooms.forEach(([n, k, l, c], j) => {
    const x = 288 + (j % 3) * 9,
      y = 22 + Math.floor(j / 3) * 9;
    box(x, y, 7, 7, j === i ? cream : '#3a3641');
    box(
      x + 1,
      y + 1,
      5,
      5,
      j === 4
        ? !base && refugeLocked(r)
          ? red
          : mint
        : r.banked.includes(k)
          ? ink
          : r.carried.includes(k)
            ? gold
            : c + '80',
    );
    if (i === j) box(x + 2, y + 2, 3, 3, cream);
  });
  if (near && !station && !r.down) {
    const text = (showPads ? 'AGIR · ' : '[E] ') + rearLabel(r, near),
      w = Math.ceil(g.measureText(text).width) + 10;
    const x = Math.min(317 - w / 2, Math.max(w / 2 + 3, r.x)),
      y = Math.max(31, r.y - 34);
    plate(x - w / 2, y - 10, w, 14, ink, gold);
    label(x, y, text, cream, 8);
    if (r.search) box(x - w / 2, y + 3, w * r.search, 2, mint);
  }
  if (showPads && !station && !r.down) {
    g.save();
    g.globalAlpha = r.y > 136 && (r.x < 64 || r.x > 215) ? 0.34 : 0.76;
    for (const [x, k] of [
      [152, 'SAC'],
      [189, 'CHARGE'],
    ]) {
      plate(x - 17, 149, 35, 22, ink, rim);
      label(x, 163, k, cream, 8);
    }
    const stick = [...rearTouches.values()].find((a) => a.k === 'stick');
    const x = stick?.ox ?? 34,
      y = stick?.oy ?? 157;
    oval(x, y, 20, 20, ink);
    oval(x, y, 18, 18, steel);
    oval(x + (stick?.x || 0) * 13, y + (stick?.y || 0) * 13, 8, 8, cream);
    for (const [u, k, c] of [
      [242, 'use', gold],
      [291, 'fire', red],
    ]) {
      oval(u, 159, 20, 20, ink);
      oval(u, 159, 18, 18, rearHeld(k) && (k !== 'fire' || r.ammo) ? c : steel);
      label(u, 162, k === 'fire' ? (r.ammo ? 'TIR' : r.gun ? 'VIDE' : '—') : 'AGIR', cream, 9);
    }
    g.restore();
  }
  const hint = r.notice
    ? r.note
    : base && r.carried.length
      ? 'Dépose les yeux sur le cercle central'
      : base && r.banked.length === 8
        ? 'Les huit yeux sont à l’abri'
        : base && !r.bag
          ? showPads
            ? 'Glisse à gauche · AGIR près du coffre'
            : 'Flèches · rejoins la caisse · E pour ouvrir'
          : alarm
            ? 'ALERTE ROUGE · rejoins l’abri'
            : showPads
              ? 'AGIR près d’un objet'
              : 'E agir · B sac · R charger · Espace tirer';
  box(0, 185, 320, 13, ink);
  if (!r.down) label(160, 195, hint, r.notice ? gold : alarm ? red : cream, 8);
  if (station) drawStation(g, r, t, art);
  if (r.down) {
    box(0, 0, 320, 198, '#310910aa');
    plate(39, 36, 242, 134, ink, '#963e39');
    label(160, 55, 'ENVELOPPE N° ' + (r.deaths || 1), rim, 9);
    label(160, 80, 'VOUS ÊTES MORT', red, 18);
    label(160, 99, 'Sac et butin non déposé perdus', cream, 9);
    label(160, 114, r.banked.length + ' / 8 yeux à l’abri', mint, 9);
    if (r.down <= 0.1) {
      plate(72, 123, 176, 35, '#512729', gold);
      label(160, 144, showPads ? 'Nouvelle enveloppe' : 'Nouvelle enveloppe · Entrée', cream, 10);
    }
  }
  g.restore();
  return { x: r.x, y: r.y - 10 };
}
