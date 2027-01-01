// Geometry is shared by the mechanism, the warning and the hit test.
// Indexed by eye on the original facade, not by room number.
const socketsIV = [
  [94, 47],
  [214, 47],
  [99, 48],
  [226, 48],
  [79, 45],
  [216, 46],
  [86, 48],
  [215, 48],
];
const deckColors = [
  '#392827',
  '#192e36',
  '#292536',
  '#391e29',
  '#372d21',
  '#29243a',
  '#172934',
  '#34232a',
];
function driveState(r) {
  const id = reverseRooms[r.room][1],
    t = r.clock || 0;
  const on = id >= 0 && !r.banked.includes(id) && !r.carried.includes(id);
  const period = [4.5, 6, 5, 3.8, 4, 4.2, 5, 4.7][id] || 1;
  const u = on ? (t / period) % 1 : 0;
  const warn = u > 0.48 && u < 0.72,
    hit = u >= 0.72 && u < 0.91;
  return { id, on, t, u, warn, hit, pulse: Math.sin(u * 2 * Math.PI), lane: Math.floor(t / period) % 2 };
}
// Both barriers span the heart's horizontal axis. A ray that misses
// the near vertical edge travels farther away from that axis afterwards.
function heartExposed(x, y) {
  for (const [left, top, width, height] of rearCover[3]) {
    const edge = left < 160 ? left + width : left;
    if (edge < 160 ? x > edge : x < edge) continue;
    const crossing = 112 + ((y - 112) * (edge - 160)) / (x - 160);
    if (crossing >= top && crossing <= top + height) return false;
  }
  return true;
}
function driveStep(r, dt) {
  const s = driveState(r);
  if (!s.on) return;
  const { id, u, t, hit, pulse, lane } = s;
  if (id === 7 && (!r.mark || r.mark.cycle !== Math.floor(t / 4.7)) && u > 0.45) {
    r.mark = { x: r.x, y: r.y, cycle: Math.floor(t / 4.7) };
  }
  if (s.warn && !r.warned) {
    rearActionSound('rearDenied', 0.19);
    r.warned = true;
  }
  if (!s.warn) r.warned = false;
  let active = hit;
  if (id === 1) {
    active = [94, 125, 155].some((y, j) =>
      ((r.x - 63 - 94 * j) / 34) ** 2 + ((r.y - y) / 18) ** 2 < 1);
  }
  if (id === 2) active = Math.abs(pulse) > 0.75;
  if (id === 3) active = u > 0.48 && u < 0.95;
  if (active && !r.trapActive) {
    const cue = ['rearLatch', 'rearSpit', 'rearDoor', 'rearPlayerHit',
      'rearSpit', 'rearScrape', 'rearDoor', 'rearExtract'][id];
    rearActionSound(cue, 0.34);
  }
  r.trapActive = active;
  const mob = r.guards[r.room] || [];
  for (const e of [r, ...mob]) {
    const { x, y } = e;
    let damage = false,
      dx = 0;
    switch (id) {
      case 0:
        damage = hit && Math.abs(x - (lane ? 190 : 135)) < 12 && y > 65;
        break;
      case 1:
        for (let j = 0; j < 3; j++) {
          if (((x - 63 - 94 * j) / 34) ** 2 + ((y - [94, 125, 155][j]) / 18) ** 2 < 1) {
            if (!j) damage = true;
            if (j === 1) e.slow = 0.15;
            if (j === 2) e.haste = 0.15;
          }
        }
        break;
      case 2:
        dx = pulse * dt * 54;
        break;
      case 3:
        damage =
          u > 0.48 &&
          u < 0.95 &&
          Math.abs(Math.hypot(x - 160, y - 112) - (u - 0.48) * 242) < 4 &&
          heartExposed(x, y);
        break;
      case 4:
        damage = hit && Math.abs(x - (lane ? 178 : 138)) < 24 && y > 94 && y < 152;
        break;
      case 5:
        damage = hit && Math.abs(y - (lane ? 145 : 89)) < 7 && x > 68 && x < 252;
        break;
      case 6:
        damage = hit && Math.abs(x - (65 + (u - 0.72) * 1000)) < 6 && y > 80 && y < 165;
        break;
      case 7:
        damage = hit && r.mark && rearDist(e, r.mark) < 23;
        break;
    }
    if (dx && !(e === r && station) && !rearWall(r.room, x + dx, y, 5))
      e.x = Math.min(311, Math.max(9, x + dx));
    // Parasites can be moved or slowed by machinery, but only player shots hurt them.
    if (damage && e === r) rearHurt(r);
  }
}
function drawDrive(g, r, art) {
  const { box, line, plate, oval, glow, cream, gold, mint, ink, steel, rim, red } = art;
  const { id, on, t, u, warn, hit, pulse, lane } = driveState(r);
  const c = on ? reverseRooms[r.room][3] : steel;
  const hot = hit ? cream : warn && Math.sin(t * 23) > 0 ? red : gold;
  const [sx, sy] = socketsIV[id];
  function pipe(x, y, X, Y, w = 7, color = c) {
    for (const [a, b] of [
      [w + 2, ink],
      [w, steel],
      [w - 3, color],
      [1, rim],
    ])
      line(x - a / 2, y - a / 2, X - a / 2, Y - a / 2, a, b);
  }
  function gear(x, y, z, a) {
    for (let j = 0; j < 14; j++) {
      let b = a + (j * Math.PI) / 7;
      plate(x + Math.cos(b) * z - 3, y + Math.sin(b) * z - 3, 6, 6, rim);
    }
    oval(x, y, z, z, ink);
    oval(x, y, z - 2, z - 2, rim);
    oval(x, y, z - 5, z - 5, ink);
    for (let j = 0; j < 6; j++) {
      let b = a + (j * Math.PI) / 3;
      line(x, y, x + Math.cos(b) * (z - 4), y + Math.sin(b) * (z - 4), 2, steel);
    }
    oval(x, y, 5, 5, c);
    oval(x, y, 2, 2, ink);
  }
  function zone(x, y, w, h) {
    if (!on) return;
    box(x, y, w, h, hit ? '#ff542178' : warn ? '#ff8b3538' : '#0c090f59');
    for (let a = 1; a < w - 1; a += 6)
      for (let b of [y, y + h - 2]) box(x + a, b, 4, 2, warn || hit ? hot : rim);
    for (let a = 0; a < h; a += 7)
      for (let b of [x, x + w - 2]) box(b, y + a, 2, 4, warn || hit ? hot : rim);
  }
  function ring(x, y, radius, hue, visible) {
    const steps = Math.max(105, Math.ceil(radius * Math.PI));
    for (let j = 0; j < steps; j++) {
      const angle = (j * 2 * Math.PI) / steps;
      const px = x + radius * Math.cos(angle),
        py = y + radius * Math.sin(angle);
      if (!visible || visible(px, py)) box(px, py, 2, 2, hue);
    }
  }
  const theta = on ? t : 0;
  // Twin supply trunks terminate on the actual socket on the service side.
  for (let k = 0; k < 2; k++) {
    const x = k ? 273 : 35;
    pipe(x, 20, x, 41 + k * 7, 10);
    pipe(x, 41 + k * 7, sx, sy, 8);
  }
  if (id === 0) {
    // Pressure dial, crank, three heat pipes and the original sliding lever.
    gear(42, 47, 19, theta);
    line(42 + 13 * Math.cos(theta), 47 + 13 * Math.sin(theta), 90, 48, 4, rim);
    for (let j = 0; j < 3; j++) pipe(112 + j * 8, 18, 112 + j * 8, 62, 7, j === 1 ? red : rim);
    for (const [z, color] of [
      [28, ink],
      [26, rim],
      [23, ink],
      [21, '#d7c797'],
    ])
      oval(231, 46, z, z, color);
    for (let j = 0; j < 19; j++) {
      let a = 2.6 + j * 0.236;
      line(
        231 + 19 * Math.cos(a),
        46 + 19 * Math.sin(a),
        231 + 15 * Math.cos(a),
        46 + 15 * Math.sin(a),
        1,
        j > 13 ? red : ink,
      );
    }
    const a = 2.6 + Math.min(1, u / 0.72) * 4.2;
    line(231, 46, 231 + 17 * Math.cos(a), 46 + 17 * Math.sin(a), 2, '#9b2518');
    oval(231, 46, 3, 3, ink);
    plate(265, 21, 10, 49, steel);
    plate(259, 58 - Math.min(1, u / 0.72) * 29, 21, 8, '#9c4c32', gold);
    for (let x of [135, 190]) {
      plate(x - 11, 60, 22, 9, steel);
      box(x - 7, 65, 14, 2, ink);
      if (x !== (lane ? 190 : 135)) continue;
      zone(x - 11, 69, 22, 107);
      if (warn || hit)
        for (let j = 0; j < 32; j++) {
          const v = (t * 113 + j * 21) % 107;
          if (hit || v < 18) oval(x + Math.sin(j * 8 + v * 0.08) * 7, 69 + v, 3, 5, '#fff6dc88');
        }
    }
  } else if (id === 1) {
    for (let j = 0; j < 3; j++) {
      const x = 63 + j * 94,
        y = [94, 125, 155][j],
        color = [red, mint, gold][j];
      if (on) {
        oval(x, y, 34, 18, color + '43');
        oval(x, y, 28, 14, color + '30');
        for (let b = 0; b < 17; b++)
          box(x + Math.sin(b * 42) * 25, y + Math.cos(b * 7) * 9 + 2 * pulse, 3, 1, color);
      }
      plate(36 + j * 25, 22, 23, 43, steel);
      box(40 + j * 25, 27, 15, 34, ink);
      const level = on ? Math.round(22 + 7 * Math.sin(t * 2 + j)) : 3;
      box(41 + j * 25, 61 - level, 13, level, color);
      box(42 + j * 25, 61 - level, 11, 2, cream);
      pipe(46 + j * 25, 66, x, y - 14, 6, color);
    }
    gear(121, 48, 13, -theta);
    gear(259, 49, 16, theta);
    for (let j = 0; j < 3; j++) box(185, 28 + j * 13, 57, 12, [red, mint, gold][j]);
  } else if (id === 2) {
    // Paired lungs drive a cross-draft through the entire room.
    for (let side of [-1, 1]) {
      const x = 99 + side * 25,
        w = 20 + Math.round(4 * pulse);
      oval(x, 47, w + 2, 30, ink);
      oval(x, 47, w, 28, '#7e302b');
      for (let j = -3; j <= 3; j++) {
        const width = w - j * j;
        box(x - width, 46 + j * 6, 2 * width, 4, '#b64c36');
        box(x - width, 46 + j * 6, width, 1, '#e5734e');
      }
    }
    for (let j = 0; j < 7; j++) plate(93, 16 + 4 * j, 13, 5, steel);
    gear(242, 48, 25, theta * 2);
    for (let j = 0; j < 7; j++) plate(186, 19 + 7 * j, 25, 8, '#8e4835');
    if (on)
      for (let j = 0; j < 42; j++) {
        const x = (j * 43 + 320 - 54 * Math.cos(u * 6.28)) % 310;
        box(x, 72 + ((j * 31) % 100), 2 + Math.abs(pulse) * 13, 1, '#e9c39675');
      }
  } else if (id === 3) {
    // Feed and return meet under the heart's shock wave.
    for (let side of [-1, 1]) {
      pipe(160 + side * 143, 112, 160, 112, 12, side === 1 ? mint : '#942b35');
      gear(160 + side * 103, 49, 15, theta * side);
    }
    const z = 16 + Math.round(6 * Math.max(0, 1 - Math.abs(u - 0.48) * 12));
    oval(160, 112, z + 3, z + 3, ink);
    oval(160, 112, z, z, '#971f31');
    oval(160, 112, z - 6, z - 6, '#361626');
    for (let j = 0; j < 3; j++) box(153 + j * 6, 109, 3, 7, cream);
    if (u > 0.48 && u < 0.95) ring(160, 112, (u - 0.48) * 242, red, heartExposed);
    else if (on) glow(160, 112, z + 18, red);
    plate(22, 25, 86, 33, ink);
    for (let j = 0; j < 84; j++)
      box(23 + j, 40 + Math.sin(j * 0.5) * 13 * Math.exp(-(((j - 84 * u) / 7) ** 2)), 2, 2, red);
  } else if (id === 4) {
    gear(37, 44, 21, theta);
    gear(235, 41, 20, -theta);
    gear(264, 55, 14, theta);
    for (let j = 0; j < 4; j++) plate(191 + j * 7, 16, 6, 39, '#9a6548');
    const x = lane ? 178 : 138;
    zone(x - 24, 94, 48, 58);
    const y = hit ? 126 : warn ? 76 : 57;
    for (let j = -1; j < 2; j++) plate(x + j * 12 - 4, 38, 9, y - 36, rim);
    plate(x - 24, y - 5, 48, 19, '#9c6636', gold);
    for (let j = -21; j < 19; j += 8) line(x + j, y + 1, x + j + 5, y + 7, 3, ink);
    for (let j = 0; j < 5; j++) plate(x - 24 + j * 10, 152, 9, 7, '#b49069');
  } else if (id === 5) {
    for (let j = 0; j < 11; j++) {
      const x = 25 + j * 25,
        y = 36 + Math.sin(theta * 2 + j * 0.64) * 9;
      plate(x, y - 8, 20, 16, '#97755e', cream);
      plate(x + 6, y - 14, 8, 27, '#563743', rim);
      box(x + 7, y - 3, 6, 6, c);
    }
    for (const y of [89, 145]) {
      for (const x of [68, 252]) {
        oval(x, y, 9, 9, ink);
        oval(x, y, 6, 6, c);
      }
      if (y === (lane ? 145 : 89)) {
        zone(68, y - 7, 184, 14);
        if (hit)
          for (let j = 0; j < 184; j++) box(68 + j, y + Math.sin(j * 0.5 + t * 54) * 4, 2, 2, cream);
      }
    }
  } else if (id === 6) {
    for (let j = 0; j < 3; j++) {
      const x = 195 + j * 32;
      plate(x - 10, 23, 20, 43, ink);
      oval(x, 44, 6 + j, 18, '#35647a');
      oval(x - 2, 44, 3, 14, '#76c4c2');
      line(x, 44, 86, 48, 1, [red, mint, gold][j]);
    }
    const x = 65 + Math.max(0, Math.min(1, (u - 0.72) / 0.19)) * 190;
    line(86, 48, x, 80, 2, c);
    if (warn) for (let j = 65; j < 255; j += 13) line(j, 127, j + 6, 132, 2, red);
    if (hit) {
      box(x - 5, 80, 11, 85, '#f647426b');
      box(x - 1, 80, 3, 85, cream);
      glow(x, 163, 14, red);
    }
    for (let j = 0; j < 3; j++) plate(27 + j * 10, 27, 8, 9 + j * 10, rim);
  } else if (id === 7) {
    const x = 74,
      y = 45;
    oval(x, y, 21, 21, '#437676');
    oval(x, y, 18, 18, '#86bbb2');
    oval(x - 7, y - 7, 6, 4, cream);
    for (let j = 0; j < 5; j++) {
      const a = j * 1.257 + theta * 0.16;
      const D = hit ? 14 : 23;
      pipe(
        x + 37 * Math.cos(a),
        y + 31 * Math.sin(a),
        x + D * Math.cos(a),
        y + D * Math.sin(a),
        10,
        '#b96b4a',
      );
      oval(x + 34 * Math.cos(a), y + 29 * Math.sin(a), 5, 5, ink);
    }
    if (r.mark && (warn || hit)) {
      const { x, y } = r.mark;
      ring(x, y, 23, hot);
      ring(x, y, 19, red);
      if (hit)
        for (let j = -2; j <= 2; j++)
          plate(x + j * 8 - 4, y - 31 + Math.abs(j) * 5, 8, 45, '#9a533a', cream);
    }
  }
}
function driveSpeed(e, dt) {
  e.slow = Math.max(0, (e.slow || 0) - dt);
  e.haste = Math.max(0, (e.haste || 0) - dt);
  return e.slow ? 0.55 : e.haste ? 1.48 : 1;
}
function drawServiceDeck(r, art) {
  const { box, line, plate, oval, ink, rim, steel, gold } = art;
  const { id, t, on, pulse } = driveState(r),
    time = on ? t : 0;
  if (id < 0) return;
  if (id === 0) {
    for (const x of [25, 75, 223, 277]) {
      plate(x, 57, 14, 121, '#281918');
      for (let j = 0; j < 3; j++) {
        box(x + 2 + j * 4, 58, 3, 118, '#764134');
        box(x + 2 + j * 4, 58, 1, 118, '#a46744');
      }
      for (const y of [62, 106, 155]) plate(x - 2, y, 18, 6, steel);
    }
  } else if (id === 1) {
    for (let j = 0; j < 3; j++) {
      const x = 19 + j * 96;
      plate(x, 58, 89, 116, '#10252e', '#375760');
      for (let k = 0; k < 37; k++) {
        const q = pitHash(k, j),
          a = x + 4 + (q % 67),
          b = 60 + (q % 104);
        box(a + Math.floor(Math.sin(time * 2 + k) * 2), b, 4 + (q % 11), 1, '#335461');
      }
      for (let k = 0; k < 7; k++) box(x + 6, 63 + k * 16, 78, 2, '#0b1720');
    }
  } else if (id === 2) {
    for (let j = 0; j < 10; j++) {
      const y = 58 + j * 12;
      for (let side of [-1, 1]) {
        const end = 160 + side * 12;
        line(160 + side * 140, y - 5, end, y + 2, 5, '#12101b');
        line(160 + side * 140, y - 6, end, y + 1, 2, '#5e393a');
      }
      plate(151, y - 3, 18, 10, '#4e3638');
    }
  } else if (id === 3) {
    for (let k = 6; k > 0; k--) {
      oval(160, 113, k * 21, k * 10, ink);
      oval(160, 113, k * 21 - 2, k * 10 - 2, '#331a24');
    }
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 12;
      line(160, 112, 160 + 123 * Math.cos(a), 112 + 58 * Math.sin(a), 1, '#642633');
    }
  } else if (id === 4) {
    for (let j = 0; j < 2; j++) {
      const y = 67 + j * 72;
      plate(15, y, 290, 32, ink);
      for (let n = 0; n < 27; n++) {
        const x = 15 + ((n * 11 + time * 24 * (j ? 1 : -1) + 29000) % 285);
        plate(x, y + 3, 8, 25, '#4d3830', '#926346');
      }
      for (let x = 20; x < 300; x += 10) line(x, y + 1, x + 5, y + 5, 2, '#bd843b');
    }
  } else if (id === 5) {
    for (let x = 36; x < 295; x += 45) {
      plate(x, 55, 18, 124, ink);
      for (let n = 1; n < 4; n++) box(x + n * 4, 55, 2, 122, '#6a4569');
      for (let j = 0; j < 4; j++) plate(x - 3, 69 + j * 28, 24, 7, '#3b2b45');
      box(x + 2, 58 + ((time * 50 + x) % 110), 14, 3, '#c792c6');
    }
  } else if (id === 6) {
    for (let j = -6; j <= 6; j++) {
      const x = 160 + j * 21;
      line(x, 61, 160 + j * 32, 178, 1, '#375667');
      const y = 64 + Math.floor((j + 6) ** 2 * 0.78);
      box(12, y, 296, 1, '#375667');
    }
    for (let x of [38, 277])
      for (let y of [74, 152]) {
        oval(x, y, 13, 13, ink);
        oval(x, y, 10, 10, '#315a74');
        line(x - 7, y + 6, x + 6, y - 7, 2, '#88bdc2');
      }
  } else if (id === 7) {
    for (let j = 0; j < 5; j++) {
      const x = 30 + j * 61,
        y = 83 + Math.round(Math.abs(j - 2) * 19 + 6 * pulse);
      line(160, 178, x, y, 8, ink);
      line(160, 178, x, y, 5, '#7c4137');
      line(x, y, x, 58, 6, '#603631');
      oval(x, y, 9, 9, ink);
      oval(x, y, 6, 6, '#92543e');
      oval(x, y, 3, 3, steel);
    }
  }
}
function drawCover(r, art) {
  const { box, line, plate, oval, ink, rim, steel, cream, gold } = art;
  const { id, on, t } = driveState(r),
    time = on ? t : 0;
  for (const [x, y, w, h] of rearCover[r.room]) {
    const X = x + w / 2,
      Y = y + h / 2 - 5;
    box(x - 2, y + 2, w + 5, h + 2, '#0c0b10aa');
    plate(x, y - 8, w, h + 8, '#393038');
    if (id === 0 || id === 2) {
      for (let j = 0; j < h; j += 5) plate(x + 2, y + j - 6, w - 4, 5, id === 2 ? '#963e31' : '#935530');
      for (let k of [3, w - 7]) box(x + k, y - 7, 3, h + 6, rim);
    } else if (id === 1 || id === 6) {
      plate(x + 2, y - 6, w - 4, h + 1, '#1c5162');
      box(x + 4, y - 4, 2, h - 4, '#7ad7d0');
      for (let j = 0; j < 4; j++) line(x + 6, y + j * 3 + 4, x + w - 5, y + j * 3 - 3, 1, '#65949f');
    } else if (id === 3) {
      for (let j = 0; j < h; j += 8) plate(x + 2, y + j - 5, w - 4, 7, '#77343c');
      oval(X, Y, 7, 7, ink);
      oval(X, Y, 5, 5, '#b73140');
      box(X - 1, Y - 4, 2, 8, cream);
    } else if (id === 5) {
      oval(X, Y, 12, 12, rim);
      oval(X, Y, 9, 9, ink);
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3 + time;
        line(X, Y, X + 10 * Math.cos(a), Y + 10 * Math.sin(a), 2, gold);
      }
      oval(X, Y, 4, 4, steel);
    } else if (id === 7) {
      plate(x + 3, y - 6, w - 6, h + 5, '#964e36');
      for (let j = 0; j < h; j += 14) plate(x, y + j - 4, w, 6, rim);
      line(x + 6, y - 6, x + 6, y + h - 3, 1, gold);
    } else {
      for (let a = 5; a < w - 5; a += 15) {
        oval(x + a + 3, Y, 7, 7, rim);
        oval(x + a + 3, Y, 6, 6, ink);
        for (let j = -3; j <= 3; j++) box(x + a + 3 - Math.abs(j), Y + j, 2 * Math.abs(j) + 1, 1, gold);
      }
    }
  }
}
