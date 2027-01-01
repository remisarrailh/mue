const packNames = {
  bag: 'Sac',
  gun: 'Fusil',
  nailer: 'Cloueur',
  ammo: 'Balles',
  med: 'Soin',
  pliers: 'Pince',
  key: 'Clé',
  saw: 'Scie',
  eye: 'Œil',
};
const magazineSize = r => r.gun === 1 ? 12 : 6;
const packTools = ['pliers', 'key', 'saw'];
let station = null;
function item(kind, n = 0) {
  return { kind, n };
}
function fillSlots(list) {
  return Array.from({ length: 6 }, (_, j) => list[j] ?? null);
}
function packSync(r) {
  r.tools = 0;
  r.carried = [];
  let gun = null;
  for (const a of r.pack) {
    if (!a) continue;
    const k = packTools.indexOf(a.kind);
    if (k >= 0) r.tools |= 1 << k;
    if (a.kind === 'eye') r.carried.push(a.n);
    if (a.kind === 'gun' || a.kind === 'nailer') gun = a;
  }
  r.gun = !gun ? 0 : gun.kind === 'gun' ? 2 : 1;
  r.ammo = gun?.n || 0;
}
function equipped(r) {
  return r.pack.find((a) => a && ['gun', 'nailer'].includes(a.kind));
}
function reserves(r) {
  return countRounds(r.pack);
}
function countRounds(slots) {
  return slots.reduce((n, a) => n + (a?.kind === 'ammo' ? a.n : 0), 0);
}
function packStart(r, keep = false) {
  station = null;
  const chest = r.boxes?.kit;
  if (!keep) {
    r.bag = !!chest;
    const gear = [];
    if (chest) {
      gear.push(item('nailer', 12), item('ammo', 6));
      packTools.forEach((kind, j) => {
        if (((r.savedTools | 1) & (1 << j)) && !chest.slots.some(v => v?.kind === kind))
          gear.push(item(kind));
      });
    }
    r.pack = fillSlots(gear);
    r.cuts = {};
  }
  packSync(r);
  const starter = [item('bag'), item('nailer', 12), item('ammo', 18), item('pliers')];
  if (!chest) {
    r.starterDoorsLocked = !keep;
    if (r.starterDoorsLocked) for (const gear of starter) gear.starter = true;
  }
  r.boxes = { kit: chest || { slots: fillSlots(starter), elapsed: 0 } };
  if (!keep) r.rack = null;
  restoreRearRack(r);
  r.rackMigrated = true;
  for (let i = 0; i < 9; i++) {
    if (i === 4) continue;
    for (let j = 0; j < 2; j++) {
      const loot = r.loot[i][j];
      const first = ['shells', 'nails', 'gun', 'nailer'].includes(loot) ? 'ammo' : loot;
      const list = [
        item(first, first === 'ammo' ? 12 : 0),
        item('ammo', 6 + Math.floor(Math.random() * 5)),
      ];
      if (Math.random() < 0.45) list.push(item('med'));
      r.boxes[i + ':' + j] = { slots: fillSlots(list), elapsed: 0 };
    }
  }
}
// Recover a dropped weapon when sortie containers are regenerated.
function restoreRearRack(r) {
  if (r.banked.length < 4 || r.gun === 2 || r.boxes.kit.slots.some(v => v?.kind === 'gun')) return;
  if (r.rack?.kind !== 'gun') r.rack = item('gun', 6);
}
// Pre-inventory saves keep their carried eyes, tools and weapon.
function migratePack(r) {
  if (!r.cleared) {
    r.guards = {};
    r.cleared = {};
    r.extracted = [...(r.carried || [])];
  }
  // Earlier versions let the player leave without a bag or a spare pair of pliers.
  if (r.room !== 4 && !r.down && r.pack && !r.bag) {
    Object.assign(r, { room: 4, x: 160, y: 133, away: false });
  }
  const spare = r.boxes?.['6:0']?.slots;
  if (r.loot?.[6]?.[0] === 'ammo' && spare?.includes(null)) {
    spare[spare.indexOf(null)] = item('pliers');
    r.loot[6][0] = 'pliers';
  }
  if (r.pack) {
    if (!r.rackMigrated) {
      for (const [key, box] of Object.entries(r.boxes)) {
        if (key !== 'kit') box.slots = box.slots.map(v => v?.kind === 'gun' ? item('ammo', 6) : v);
      }
      restoreRearRack(r);
      r.rackMigrated = true;
    }
    return;
  }
  const old = [];
  if (r.gun) old.push(item(r.gun === 1 ? 'nailer' : 'gun', Math.min(magazineSize(r), r.ammo)));
  packTools.forEach((v, k) => {
    if (r.tools & (1 << k)) old.push(item(v));
  });
  r.carried.forEach((k) => old.push(item('eye', k)));
  const extra = r.ammo - (r.gun ? Math.min(r.ammo, magazineSize(r)) : 0);
  const overflow = old.length === 6;
  if (!overflow && extra) old.push(item('ammo', extra));
  r.pack = fillSlots(old);
  r.bag = !!old.length;
  r.cuts = {};
  packStart(r, true);
  if (overflow && extra) r.boxes.kit.slots[0].n += extra;
}
function closeStation() {
  station = null;
  rearTouches.clear();
  forestKeys.clear();
}
function openStation(kind, a) {
  const r = net.rear;
  if (kind === 'load' && !r.gun) {
    rearSay('Il manque une arme');
    return;
  }
  if (kind === 'load' && r.ammo >= magazineSize(r)) {
    rearSay('Chargeur plein');
    return;
  }
  if (kind === 'load' && !reserves(r)) {
    rearSay('Aucune balle dans le sac');
    return;
  }
  if (kind === 'pack' && !r.bag) {
    rearSay('Le sac est dans le coffre du refuge');
    return;
  }
  closeStation();
  station = { kind, a, x: r.x < 160 ? 151 : 5 };
  r.search = 0;
  r.notice = 0;
  const cue = { box: 'rearChest', pack: 'rearZip', med: 'rearPickup', eye: 'rearLatch', load: 'rearAmmo' };
  rearActionSound(cue[kind], 0.34);
}
function packLabel(r, a) {
  if (rearCleared(r) < rearWaveCount) return 'Vagues : ' + rearCleared(r) + ' / ' + rearWaveCount;
  if (!r.bag) return 'Sac requis';
  if (r.carried.length === 2 || !r.pack.includes(null)) return 'Sac plein';
  if (!(r.tools & (1 << a.tool))) return rearTools[a.tool] + ' requise';
  return '';
}
function rearInteract(r, a) {
  if (!a || r.down) return;
  if (a.k === 'rack') {
    if (!r.bag) return rearSay('Sac requis');
    if (!r.rack) return rearSay('Support vide');
    const slot = r.pack.indexOf(equipped(r) || null);
    if (slot < 0) return rearSay('Sac plein');
    [r.pack[slot], r.rack] = [r.rack, r.pack[slot]];
    packSync(r);
    rearActionSound(r.gun === 2 ? 'rearPump' : 'rearMag', 0.4);
    write();
    return;
  }
  if (a.k === 'eye') {
    const need = packLabel(r, a);
    if (need) {
      rearSay(need);
      return;
    }
    r.cuts[a.eye] ??= { clips: [0, 0, 0], turn: 0, passes: 0, pos: 0 };
    openStation('eye', a);
  } else if (!['save', 'exit'].includes(a.k)) openStation('box', a);
}
function stationStep(r, dt) {
  const u = station;
  if (u.kind === 'box') {
    const b = r.boxes[u.a.k];
    const before = Math.floor(b.elapsed);
    b.elapsed = Math.min(6, b.elapsed + dt / (u.a.k === 'kit' ? 0.62 : 1.04));
    if (Math.floor(b.elapsed) > before && b.slots[before])
      rearActionSound('rearSearch', 0.15);
  }
  if (u.messageTime > 0) u.messageTime -= dt;
  if (u.insert > 0) u.insert -= dt;
}
function packNote(text, cue = 'rearDenied') {
  station.message = text;
  station.messageTime = 1.5;
  rearActionSound(cue, 0.25);
}
function slotAt(u, x, y) {
  const side = u.kind === 'box' && x < 155 ? 'box' : 'pack';
  const left = side === 'box' ? 10 : u.kind === 'box' ? 166 : 86;
  const col = Math.floor((x - left) / 48),
    row = Math.floor((y - 53) / 41);
  if (col < 0 || col > 2 || row < 0 || row > 1) return;
  return { side, index: col + row * 3 };
}
// A tap stacks automatically. A drag can also place a separate pile in an empty slot.
function transferRounds(from, source, to, target, amount, visible) {
  if (target < 0) target = to.findIndex((a, j) => j < visible && a?.kind === 'ammo');
  if (target < 0) target = to.findIndex((a, j) => j < visible && !a);
  if (target < 0) return packNote(visible < 6 ? 'Fouille en cours' : 'Aucune place libre');
  const pile = from[source];
  const n = Math.min(amount, pile.n);
  to[target] ??= item('ammo');
  to[target].n += n;
  if (station) station.messageTime = 0;
  pile.n -= n;
  if (!pile.n) from[source] = null;
  rearActionSound('rearAmmo', 0.32);
}
function refugeButton(u, x, y) {
  if (u.kind !== 'box' || u.a.k !== 'kit' || y < 143 || y > 175) return;
  if (x >= 90 && x < 162) return 'store';
  if (x >= 166 && x < 240) return 'take';
}
function refugeRounds(r, action) {
  if (!r.bag) return packNote('Prends le sac en premier');
  const chest = r.boxes.kit;
  if (chest.elapsed < 6) return packNote('Fouille en cours');
  const store = action === 'store';
  const [from, to] = store ? [r.pack, chest.slots] : [chest.slots, r.pack];
  let left = Math.min(6, countRounds(from));
  if (!left) return packNote(store ? 'Aucune balle dans le sac' : 'Réserve vide');
  for (let i = 0; i < from.length && left; i++) {
    if (from[i]?.kind !== 'ammo') continue;
    const n = Math.min(left, from[i].n);
    transferRounds(from, i, to, -1, n, 6);
    left -= n;
  }
}
function moveSlot(r, u, src, dst) {
  const chest = u.kind === 'box' ? r.boxes[u.a.k] : null;
  const from = src.side === 'pack' ? r.pack : chest.slots;
  const v = from[src.index];
  if (!v) return;
  if (v.kind === 'bag') {
    r.bag = true;
    from[src.index] = null;
    packNote('Sac équipé', 'rearZip');
    return;
  }
  if (!r.bag) {
    packNote('Prends le sac en premier');
    return;
  }
  const tap = !dst || (dst.side === src.side && dst.index === src.index);
  if (src.side === 'pack' && v.kind === 'med' && tap && r.hp < 5) {
    openStation('med', { slot: src.index, stitches: 0 });
    return;
  }
  if (tap && !chest) {
    if (v.kind === 'ammo') {
      closeStation();
      openStation('load');
    } else if (v.kind === 'med') packNote('Santé pleine');
    else packNote(v.kind === 'eye' ? 'À déposer au refuge' : 'Glisse pour ranger');
    return;
  }
  if (tap) dst = { side: src.side === 'pack' ? 'box' : 'pack', index: -1 };
  const to = dst.side === 'pack' ? r.pack : chest.slots;
  if (dst.side === 'box' && dst.index >= Math.floor(chest.elapsed)) {
    packNote('Fouille en cours');
    return;
  }
  if (v.kind === 'ammo' && (tap || to[dst.index]?.kind === 'ammo')) {
    transferRounds(
      from,
      src.index,
      to,
      tap ? -1 : dst.index,
      v.n,
      to === r.pack ? 6 : Math.floor(chest.elapsed),
    );
    return;
  }
  if (dst.index < 0) {
    dst.index = to.findIndex((a, k) => !a && (to === r.pack || k < Math.floor(chest.elapsed)));
    if (to === r.pack && ['gun', 'nailer'].includes(v.kind) && r.gun)
      dst.index = r.pack.indexOf(equipped(r));
  }
  if (dst.index < 0) {
    packNote('Aucune place libre');
    return;
  }
  const other = to[dst.index];
  if (other?.kind === 'bag') {
    packNote('Prends le sac en premier');
    return;
  }
  if (from !== to && (other?.kind === 'eye' || v.kind === 'eye')) {
    packNote('Œil à déposer au refuge');
    return;
  }
  from[src.index] = other;
  to[dst.index] = v;
  if (r.pack.filter((q) => ['gun', 'nailer'].includes(q?.kind)).length > 1) {
    from[src.index] = v;
    to[dst.index] = other;
    packNote('Échange les deux armes');
    return;
  }
  if (to === r.pack) delete v.starter;
  packSync(r);
  const pickup = { ammo: 'rearAmmo', gun: 'rearPump', nailer: 'rearMag' };
  rearActionSound(pickup[v.kind] || 'rearPickup', 0.34);
}
function loadRound(r) {
  const gun = equipped(r),
    j = r.pack.findIndex((a) => a?.kind === 'ammo' && a.n > 0);
  if (!gun || gun.n >= magazineSize(r) || j < 0) return;
  if (!--r.pack[j].n) r.pack[j] = null;
  gun.n++;
  station.insert = 0.18;
  packSync(r);
  rearActionSound(r.gun === 2 ? 'rearShell' : 'rearMag', 0.33);
  write();
  if (gun.n === magazineSize(r) || !reserves(r)) {
    closeStation();
    rearSay(gun.n + ' / ' + magazineSize(r) + ' chargées', 1);
  }
}
function releaseSocket(r, a) {
  r.pack[r.pack.indexOf(null)] = item('eye', a.eye);
  packSync(r);
  closeStation();
  r.alarm = 1;
  if (!r.extracted.includes(a.eye)) r.extracted.push(a.eye);
  r.siren = 0;
  r.nextReinforcement = 0.6;
  rearSay(
    r.carried.length === 2 ? 'Deux yeux · rentre au centre' : 'ALERTE ROUGE · rejoins le refuge',
    2.4,
  );
  rearActionSound('rearExtract', 0.52);
  rearBurst(a.x, a.y, '#ffb256', 20);
  write();
}
function clipPoint(j, n) {
  const a = -Math.PI / 2 + (j * Math.PI * 2) / 3;
  return { x: 82 + Math.cos(a) * (29 + 19 * n), y: 94 + Math.sin(a) * (29 + 19 * n), a };
}
function operateSocket(r, u, kind, x, y) {
  const a = u.a,
    p = r.cuts[a.eye],
    d = u.drag;
  if (kind === 'pointerdown') {
    if (a.tool === 0) {
      d.clip = p.clips.findIndex((q, j) => q < 1 && rearDist(clipPoint(j, q), { x, y }) < 16);
    } else if (a.tool === 1 && Math.abs(Math.hypot(x - 82, y - 94) - 35) < 21)
      d.angle = Math.atan2(y - 94, x - 82);
    else if (a.tool === 2 && Math.abs(x - (44 + 76 * p.pos)) < 26 && Math.abs(y - 115) < 27)
      d.saw = true;
    return;
  }
  if (kind !== 'pointermove') return;
  if (d.clip >= 0) {
    const j = d.clip,
      c = clipPoint(j, 0);
    const progress = ((x - c.x) * Math.cos(c.a) + (y - c.y) * Math.sin(c.a)) / 17;
    p.clips[j] = Math.max(p.clips[j], hullUnit(progress));
    if (p.clips[j] === 1) {
      rearActionSound('rearLatch', 0.35);
      d.clip = -1;
    }
  }
  if (d.angle != null && Math.hypot(x - 82, y - 94) > 15) {
    const angle = Math.atan2(y - 94, x - 82),
      delta = angle - d.angle;
    const last = p.turn;
    p.turn = Math.max(0, last + Math.atan2(Math.sin(delta), Math.cos(delta)));
    d.angle = angle;
    if (Math.floor(last * 3) !== Math.floor(p.turn * 3)) rearActionSound('rearTick', 0.17);
  }
  if (d.saw) {
    p.pos = hullUnit((x - 44) / 76);
    if (p.passes % 2 ? p.pos < 0.08 : p.pos > 0.92) {
      p.passes++;
      rearActionSound('rearScrape', 0.29);
    }
  }
  if (p.clips.every((v) => v === 1) || p.turn >= Math.PI * 2 || p.passes >= 4) releaseSocket(r, a);
}
function stitchEnds(i) {
  const x = 40 + i * 42;
  return i === 1 ? [x, 120, 70] : [x, 70, 120];
}
function sewWound(r, u, k, x, y) {
  const [sx, start, end] = stitchEnds(u.a.stitches);
  if (k === 'pointerdown') u.drag.needle = Math.hypot(x - sx, y - start) < 18;
  if (!u.drag?.needle || Math.hypot(x - sx, y - end) > 17) return;
  u.drag.needle = false;
  u.a.stitches++;
  rearActionSound('rearSearch', 0.29);
  if (u.a.stitches === 3) {
    const gain = Math.min(2, 5 - r.hp);
    r.hp += gain;
    r.pack[u.a.slot] = null;
    closeStation();
    rearSay('Plaie refermée · +' + gain + ' PV');
    write();
  }
}
function stationPointer(e, x, y) {
  const r = net.rear,
    u = station,
    id = e.pointerId,
    k = e.type;
  const small = ['eye', 'load', 'med'].includes(u.kind);
  const ox = small ? u.x : 0;
  x -= ox;
  const onRound = u.kind === 'load' && x >= 20 && x < 22 + Math.min(6, reserves(r)) * 20 && y > 107 && y < 144;
  if (k === 'pointerdown') {
    if (y > 145 && y < 181 && x > (small ? 98 : 245)) {
      closeStation();
      rearTouches.set(id, { k: 'fire' });
      return;
    }
    if (y < 48 && x > (small ? 132 : 282)) {
      closeStation();
      return;
    }
    if (small && (x < 0 || x > 164)) {
      closeStation();
      rearTouches.set(id, { k: e.pointerType === 'mouse' ? 'aim' : 'fire', x: x + ox, y: y + 8 });
      return;
    }
    if (u.drag) return;
    const src = !small && slotAt(u, x, y);
    if (src?.side === 'box' && src.index >= Math.floor(r.boxes[u.a.k].elapsed)) return;
    u.drag = {
      id,
      x,
      y,
      sx: x,
      sy: y,
      action: refugeButton(u, x, y),
      src,
      round: onRound,
    };
  }
  const d = u.drag;
  if (!d || d.id !== id) return;
  d.x = x;
  d.y = y;
  if (u.kind === 'med' && k !== 'pointercancel') sewWound(r, u, k, x, y);
  if (u.kind === 'eye') operateSocket(r, u, k, x, y);
  if (k === 'pointerup') {
    u.drag = null;
    if (d.action && d.action === refugeButton(u, x, y)) refugeRounds(r, d.action);
    if (d.src) {
      const dst = slotAt(u, x, y);
      if (dst || Math.hypot(x - d.sx, y - d.sy) < 6) moveSlot(r, u, d.src, dst);
    }
    if (d.round && (r.gun === 1 ? onRound : Math.abs(x - 82) < 22 && Math.abs(y - 82) < 21))
      loadRound(r);
    write();
  }
  if (k === 'pointercancel') u.drag = null;
}
function stationKey(e, down) {
  const r = net.rear;
  if (!down) return false;
  const code = e.code;
  if (
    ![
      'KeyB',
      'KeyI',
      'KeyR',
      'KeyE',
      'Escape',
      'Space',
      'KeyA',
      'KeyQ',
      'KeyD',
      'KeyS',
      'KeyW',
      'KeyZ',
      'ArrowLeft',
      'ArrowUp',
      'ArrowDown',
      'ArrowRight',
    ].includes(code)
  )
    return false;
  if (!station && !['KeyB', 'KeyI', 'KeyR', 'KeyE'].includes(code)) return false;
  if (e.repeat) return !!station || ['KeyB', 'KeyI', 'KeyR'].includes(code);
  if (station) {
    const old = station.kind;
    closeStation();
    if (
      code === 'Escape' ||
      code === 'KeyE' ||
      (code === 'KeyR' && old === 'load') ||
      (['KeyI', 'KeyB'].includes(code) && old === 'pack')
    )
      return true;
  }
  if (code === 'KeyR') {
    openStation('load');
    return true;
  }
  if (code === 'KeyB' || code === 'KeyI') {
    openStation('pack');
    return true;
  }
  if (code === 'KeyE') {
    const a = rearNearby(r);
    if (a && !['save', 'exit'].includes(a.k)) {
      rearInteract(r, a);
      return true;
    }
  }
  return false;
}
