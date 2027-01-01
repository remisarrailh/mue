function drawStation(g, r, t, art) {
  const u = station;
  const { box, line, plate, oval, label, tool, eye, glow, cream, gold, mint, ink, steel, rim, red } =
    art;
  const small = ['eye', 'load', 'med'].includes(u.kind),
    chest = u.kind === 'box' ? r.boxes[u.a.k] : null;
  const w = small ? 164 : 316,
    d = u.drag;
  g.save();
  if (small) g.translate(u.x, 0);
  else g.translate(2, 0);
  plate(0, 22, w, 158, '#171921', '#bd9665');
  for (const x of [3, w - 7]) for (const y of [25, 172]) box(x, y, 3, 3, rim);
  plate(w - 27, 24, 24, 21, steel);
  label(w - 15, 39, '×', cream, 15);
  const defend = small ? 103 : 245;
  plate(defend, 148, w - defend - 6, 25, r.ammo ? '#892e31' : steel, r.ammo ? red : rim);
  label((defend + w - 6) / 2, 164, !r.ammo ? 'FERMER' : showPads ? 'TIR' : 'ESPACE', cream, 10);
  function shell(x, y) {
    box(x - 5, y - 10, 10, 20, ink);
    box(x - 4, y - 8, 8, 15, '#bf4431');
    box(x - 2, y - 8, 2, 14, '#ff8361');
    box(x - 4, y - 10, 8, 3, steel);
    box(x - 5, y + 5, 10, 5, gold);
    box(x - 4, y + 6, 3, 3, cream);
  }
  function icon(v, x, y) {
    if (!v) return;
    const k = v.kind;
    if (k === 'eye') {
      eye(x, y, 9);
      return;
    }
    if (packTools.includes(k)) {
      g.save();
      g.translate(x, y);
      g.scale(1.7, 1.7);
      tool(0, 0, packTools.indexOf(k), gold);
      g.restore();
      return;
    }
    if (k === 'bag') {
      plate(x - 6, y - 11, 13, 9, ink);
      plate(x - 10, y - 8, 21, 18, '#895737', gold);
      plate(x - 7, y, 15, 9, '#694633');
      box(x - 1, y, 3, 4, gold);
      for (const a of [-7, 6]) box(x + a, y - 6, 2, 6, '#e2944b');
    } else if (k === 'ammo') {
      shell(x - 4, y);
      shell(x + 4, y - 1);
    } else if (k === 'med') {
      plate(x - 10, y - 8, 21, 16, '#a83634');
      box(x - 6, y - 2, 12, 4, cream);
      box(x - 2, y - 6, 4, 12, cream);
    } else {
      plate(x - 17, y - 5, 34, 6, steel);
      box(x - 10, y - 4, 9, 5, k === 'gun' ? gold : mint);
      line(x - 8, y, x - 13, y + 8, 4, '#a16846');
      box(x + 1, y + 1, 11, 3, '#9b603c');
      box(x + 16, y - 6, 2, 6, rim);
    }
  }
  if (!small) {
    const slots = (x, list, side) => {
      for (let j = 0; j < 6; j++) {
        const a = x + (j % 3) * 48,
          b = 53 + Math.floor(j / 3) * 41;
        const hidden = side === 'box' && chest.elapsed < j + 1;
        const v = list[j],
          hot = d && d.x >= a && d.x < a + 46 && d.y >= b && d.y < b + 40;
        plate(
          a,
          b,
          45,
          38,
          hidden ? '#372a24' : '#0e111a',
          hot ? mint : side === 'pack' ? '#41665f' : '#9e7146',
        );
        if (hidden) {
          label(a + 22, b + 22, '?', rim, 14);
          if (j === Math.floor(chest.elapsed)) box(a + 2, b + 34, 41 * (chest.elapsed - j), 2, gold);
        } else if (v) {
          icon(v, a + 22, b + 13);
          label(
            a + 22,
            b + 33,
            packNames[v.kind] + (['ammo', 'gun', 'nailer'].includes(v.kind) ? ' ' + v.n : ''),
            cream,
            7,
          );
        } else box(a + 20, b + 18, 5, 1, steel);
      }
    };
    if (chest) {
      label(
        77,
        40,
        chest.elapsed < 6 ? 'FOUILLE  ' + Math.floor(chest.elapsed) + '/6' : 'COFFRE',
        gold,
        10,
      );
      slots(8, chest.slots, 'box');
    }
    const left = chest ? 164 : 84;
    label(left + 60, 40, r.bag ? 'SAC  ' + r.pack.filter(Boolean).length + '/6' : 'SANS SAC', mint, 10);
    if (r.bag) slots(left, r.pack, 'pack');
    else {
      plate(left, 53, 141, 79, ink);
      icon({ kind: 'bag' }, left + 70, 78);
      label(left + 70, 109, 'Équipe le sac', cream, 9);
    }
    if (chest && u.a.k === 'kit' && chest.elapsed >= 6 && r.bag) {
      shell(16, 159);
      label(50, 154, 'RÉSERVE', gold, 8);
      label(50, 168, String(countRounds(chest.slots)), cream, 11);
      for (const [x, title, n] of [
        [88, 'Déposer', reserves(r)],
        [164, 'Prendre', countRounds(chest.slots)],
      ]) {
        plate(x, 144, 72, 29, n ? '#173532' : ink, n ? mint : steel);
        label(x + 36, 162, title + ' ' + Math.min(6, n), n ? cream : rim, 9);
      }
    } else {
      label(
        12,
        150,
        chest ? 'Glisse ou touche pour transférer' : 'Glisse pour ranger',
        cream,
        9,
        'left',
      );
      label(
        12,
        166,
        chest ? 'Soin · toucher pour utiliser' : 'Balles · toucher pour recharger',
        mint,
        8,
        'left',
      );
    }
    if (d?.src) {
      const a = d.src.side === 'pack' ? r.pack : chest.slots;
      icon(a[d.src.index], d.x, d.y);
    }
  } else if (u.kind === 'med') {
    label(67, 39, 'SUTURE   ' + u.a.stitches + '/3', cream, 10);
    plate(9, 49, 146, 91, '#45212a', rim);
    for (let i = 0; i < 3; i++) {
      const [x, start, end] = stitchEnds(i);
      const done = i < u.a.stitches,
        active = i === u.a.stitches;
      for (let j = -20; j <= 20; j += 2) {
        const y = 95 + Math.round(2 * Math.sin((x + j) * 0.22));
        const gap = done ? 1 : Math.round(3 + 4 * Math.cos(j / 14));
        box(x + j, y - gap - 2, 2, gap * 2 + 5, '#aa403b');
        box(x + j, y - gap, 2, gap * 2 + 1, ink);
      }
      if (done) {
        line(x - 4, start, x + 4, end, 2, mint);
        line(x + 4, start, x - 4, end, 2, mint);
      }
      for (const y of [start, end]) {
        oval(x, y, 6, 6, ink);
        oval(x, y, 4, 4, done ? mint : !active ? rim : y === start ? gold : cream);
      }
      if (active) {
        const sign = Math.sign(end - start);
        if (d?.needle) {
          line(x, start, d.x, d.y, 2, cream);
          line(d.x - 5, d.y + 6, d.x + 6, d.y - 5, 2, gold);
        } else {
          const y = start + sign * (12 + (Math.floor(t * 22) % 20));
          for (const j of [-1, 1]) line(x + j * 5, y - sign * 5, x, y, 2, gold);
        }
      }
    }
    label(51, 161, '+2 PV max', mint, 9);
  } else if (u.kind === 'load') {
    label(66, 39, r.gun === 2 ? 'FUSIL' : 'CLOUEUR', gold, 11);
    const capacity = magazineSize(r), spacing = 66 / capacity;
    for (let j = 0; j < capacity; j++) box(50 + j * spacing, 46, spacing - 2, 4, j < r.ammo ? gold : steel);
    plate(10, 55, 144, 48, '#292a32');
    plate(17, 61, 130, 38, steel);
    plate(51, 64, 62, 32, ink);
    for (let j = 0; j < 4; j++) box(22 + j * 6, 67, 3, 23, ink);
    for (let j = 0; j < 5; j++) box(119 + j * 5, 67, 3, 23, ink);
    glow(82, 80, 24, gold);
    plate(73, 67, 18, 27, ink, gold);
    for (let j = 0; j < 2; j++) {
      line(77, 84 + j * 4, 82, 79 + j * 4, 1, gold);
      line(82, 79 + j * 4, 87, 84 + j * 4, 1, gold);
    }
    const n = reserves(r);
    const nailer = r.gun === 1;
    if (nailer) {
      const accent = u.insert > 0 ? mint : gold;
      plate(19, 110, 125, 31, ink, accent);
      if (u.insert > 0) glow(82, 79, 32, mint);
      label(82, 151, showPads ? 'Touche un clou' : 'Clique sur un clou', cream, 8);
    }
    for (let j = 0; j < Math.min(n, 6); j++) {
      if (r.gun === 1 || !d?.round || Math.floor((d.sx - 22) / 20) !== j) shell(32 + j * 20, 124);
    }
    if (u.insert > 0) {
      shell(82, 80 - 8 * (1 - u.insert / 0.18));
      glow(82, 80, 22, gold);
    }
    label(nailer ? 40 : 51, nailer ? 169 : 155, r.ammo + ' / ' + capacity, cream, 11);
    label(nailer ? 115 : 51, 168, 'Stock ' + n, gold, 8);
    if (r.gun === 2 && d?.round) shell(d.x, d.y);
  } else {
    const a = u.a,
      p = r.cuts[a.eye];
    label(64, 39, 'ŒIL · ' + rearTools[a.tool].toUpperCase(), gold, 10);
    for (const [z, c] of [
      [48, ink],
      [45, rim],
      [41, '#382128'],
      [31, ink],
      [27, '#832f30'],
    ])
      oval(82, 94, z, z, c);
    eye(82, 94, 19);
    if (a.tool === 0) {
      for (let j = 0; j < 3; j++) {
        const q = p.clips[j],
          c = clipPoint(j, q),
          end = clipPoint(j, 1);
        line(82 + Math.cos(c.a) * 19, 94 + Math.sin(c.a) * 19, end.x, end.y, 4, ink);
        oval(end.x, end.y, 6, 6, gold);
        oval(end.x, end.y, 4, 4, ink);
        plate(c.x - 8, c.y - 7, 17, 15, q === 1 ? steel : '#aa592b', q === 1 ? rim : gold);
        if (q < 1) tool(c.x, c.y, 0, cream);
      }
    } else if (a.tool === 1) {
      for (let j = 0; j < 24; j++) {
        const a = (Math.PI * j) / 12;
        box(80 + 37 * Math.sin(a), 92 - 37 * Math.cos(a), 5, 5, a < p.turn ? mint : steel);
      }
      const x = 82 + 36 * Math.sin(p.turn),
        y = 94 - 36 * Math.cos(p.turn);
      oval(x, y, 10, 10, gold);
      tool(x, y, 1, ink);
      label(137, 90, '↻', gold, 19);
    } else {
      for (let j = 0; j < 4; j++) box(54 + j * 16, 104, 11, 29, j < p.passes ? ink : '#ba4b3b');
      const x = 44 + 76 * p.pos;
      plate(31, 113, 102, 7, steel);
      plate(x - 12, 104, 25, 22, '#ac632e', gold);
      tool(x, 115, 2, cream);
      label(82, 137, p.passes % 2 ? '◀' : '▶', gold, 11);
    }
    label(49, 162, ['Écarte', 'Dévisse', 'Scie'][a.tool], cream, 10);
  }
  g.restore();
  const danger = (r.guards[r.room] || []).some((e) => rearDist(r, e) < 55 || e.wind > 0);
  if (danger) {
    const x = small ? u.x + defend : 245;
    glow(x + 31, 158, 30, red);
    box(x, 144, 55, 2, Math.sin(t * 21) > 0 ? red : cream);
  }
  const help =
    u.kind === 'med'
      ? 'Relie les points de la plaie dans le sens des flèches'
      : small
        ? u.kind === 'load'
          ? 'Glisse une balle dans la fente'
          : [
              'Tire les trois pinces vers l’extérieur',
              'Fais tourner la clé dans le sens horaire',
              'Fais coulisser la scie aller-retour',
            ][u.a.tool]
        : 'Le temps ralentit · les parasites restent actifs';
  box(0, 185, 320, 13, ink);
  label(
    160,
    195,
    danger
      ? !r.ammo
        ? 'Parasite proche · à sec !'
        : 'Parasite proche · ' + (showPads ? 'TIR' : 'Espace') + ' pour riposter'
      : u.messageTime > 0
        ? u.message
        : help,
    danger ? red : u.messageTime > 0 ? gold : cream,
    8,
  );
}
