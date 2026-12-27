// Rooms are laid out like the map. Each socket points to one of the eight
// existing navigation eyes on the front of the machine.
const reverseRooms = [
  ['III · Souffle', 2, 1, '#e56a42'],
  ['I · Pression', 0, 0, '#ff9348'],
  ['II · Cuve', 1, 0, '#48cebc'],
  ['IV · Cœur', 3, 1, '#fe5352'],
  ['Le refuge', -1, -1, '#63edd0'],
  ['V · Forge', 4, 2, '#ffbf57'],
  ['VIII · Main', 7, 2, '#f0896c'],
  ['VI · Colonne', 5, 0, '#c894f0'],
  ['VII · Optique', 6, 2, '#68bded'],
];
const behind = () => !!net?.rear?.inside;
const rearTools = ['Pince', 'Clé', 'Scie'];
const rearDist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rearTouches = new Map();
let rearShots = [],
  rearDust = [];
function rearExits(i) {
  return [i >= 3 ? i - 3 : -1, i % 3 < 2 ? i + 1 : -1, i < 6 ? i + 3 : -1, i % 3 ? i - 1 : -1];
}
const rearCover = [
  [
    [72, 126, 49, 15],
    [193, 80, 22, 44],
  ],
  [
    [87, 103, 34, 17],
    [202, 119, 28, 18],
  ],
  [
    [68, 82, 20, 45],
    [214, 132, 46, 16],
  ],
  [
    [91, 94, 22, 52],
    [222, 91, 16, 36],
  ],
  [],
  [
    [65, 93, 61, 15],
    [209, 130, 39, 23],
  ],
  [
    [87, 129, 19, 32],
    [215, 80, 20, 50],
  ],
  [
    [78, 90, 25, 24],
    [215, 108, 25, 24],
  ],
  [
    [64, 105, 46, 19],
    [192, 89, 21, 51],
  ],
];

function rearWall(i, x, y, r = 0) {
  return rearCover[i].some(([a, b, w, h]) => x > a - r && x < a + w + r && y > b - r && y < b + h + r);
}
function rearSight(i, a, b) {
  const n = Math.ceil(rearDist(a, b) / 5);
  for (let k = 1; k < n; k++)
    if (rearWall(i, a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n)) return false;
  return true;
}
function rearSay(s, time = 2) {
  net.rear.note = s;
  net.rear.notice = time;
}
function rearReset(r, keep = false) {
  const secured = r.banked.length;
  Object.assign(r, {
    room: 4,
    x: 160,
    y: 133,
    face: 1,
    hp: keep ? r.hp : 5,
    shield: 0,
    carried: [],
    tools: r.savedTools,
    ammo: 0,
    gun: 0,
    search: 0,
    work: '',
    cool: 0,
    down: 0,
    alarm: 0,
    clock: 0,
    guards: {},
    wave: 4,
    flash: 0,
    notice: 0,
    step: 0,
  });
  rearShots = [];
  rearDust = [];
  // Tools are always reachable. Consumables and weapon positions change each sortie.
  const loot = ['nails', 'shells', 'med', 'shells', 'ammo', 'nails', 'med', 'ammo'];
  for (let j = loot.length - 1; j > 0; j--) {
    let k = Math.floor(Math.random() * (j + 1));
    [loot[j], loot[k]] = [loot[k], loot[j]];
  }
  r.loot = reverseRooms.map((_, i) =>
    i === 4
      ? ['kit']
      : [['med', 'key', 'saw', 'key', '', 'saw', 'pliers', 'key', 'saw'][i], loot[i > 4 ? i - 1 : i]],
  );
  packStart(r, keep);
  if (secured === 8) {
    restartCrossing(r);
    clank(330, 1.3);
    clank(495, 1.6);
  }
}
function enterRear() {
  clearHands();
  hero = null;
  bench = false;
  const r = (net.rear ??= { banked: [], savedTools: 0 });
  r.inside = true;
  if (r.room == null) rearReset(r);
  rearShots = [];
  rearDust = [];
  clank(69, 0.8);
  write();
}
function leaveRear() {
  clearHands();
  net.rear.inside = false;
  Object.assign(net.mine, { x: 512, y: 824, face: -1, ground: true, climb: false });
  hero = null;
  write();
}
function rearTargets(r) {
  if (r.room === 4) {
    const list = [{ x: 246, y: 68, k: 'exit' }];
    if (r.banked.length < 8) list.push({ x: 71, y: 112, k: 'kit' });
    if (r.carried.length || r.tools & ~r.savedTools || r.away) list.push({ x: 160, y: 105, k: 'save' });
    return list;
  }
  const [, eye, tool] = reverseRooms[r.room],
    list = [];
  if (!r.banked.includes(eye) && !r.carried.includes(eye))
    list.push({ x: socketsIV[eye][0], y: socketsIV[eye][1] + 18, k: 'eye', tool, eye });
  for (let j = 0; j < 2; j++) {
    const k = r.room + ':' + j;
    if (r.boxes[k]) list.push({ x: j ? 263 : 45, y: j ? 91 : 134, k, item: r.loot[r.room][j] });
  }
  return list;
}
function rearNearby(r) {
  return rearTargets(r).find((a) => rearDist(r, a) < (a.k === 'eye' ? 27 : a.k === 'kit' ? 30 : 24));
}
function rearLabel(r, a) {
  if (a.k === 'eye') return packLabel(r, a) || 'Libérer · ' + rearTools[a.tool];
  if (a.k === 'save') return r.carried.length ? 'Maintenir · déposer' : 'Maintenir · sécuriser';
  if (a.k === 'exit') return r.carried.length ? 'Dépose les yeux au centre' : 'Maintenir · mine';
  return a.k === 'kit' ? 'Fouiller la caisse' : 'Fouiller';
}
function rearUse(r, a, dt) {
  if (!a || !rearHeld('use') || r.down) {
    r.search = 0;
    return;
  }
  if (!['save', 'exit'].includes(a.k) || (a.k === 'exit' && r.carried.length)) return;
  if (r.work !== a.k) {
    r.search = 0;
    r.work = a.k;
  }
  const old = r.search;
  r.search += dt / (a.k === 'save' ? 0.78 : 0.46);
  if (Math.floor(old * 5) !== Math.floor(r.search * 5)) clank(178 + 80 * r.search, 0.06);
  if (r.search < 1) return;
  r.search = 0;
  if (a.k === 'exit') {
    leaveRear();
    return;
  }
  if (a.k === 'save') {
    const n = r.carried.length;
    r.banked.push(...r.carried);
    r.savedTools |= r.tools;
    r.pack = r.pack.map((v) => (v?.kind === 'eye' ? null : v));
    rearReset(r, true);
    r.away = false;
    if (r.banked.length < 8)
      rearSay(n ? 'Extraction · ' + r.banked.length + ' / 8' : 'Réserves renouvelées');
    clank(440, 0.6);
    clank(660, 0.7);
  }
  write();
}
function refugeLocked(r) {
  return r.banked.length < 8 && !r.carried.length;
}
function rearSiren() {
  if (!sound || !window.AudioContext) return;
  fxAudio ??= new AudioContext();
  if (fxAudio.state === 'suspended') fxAudio.resume();
  const t = fxAudio.currentTime;
  const o = fxAudio.createOscillator(),
    v = fxAudio.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(590, t);
  o.frequency.linearRampToValueAtTime(1120, t + 0.21);
  o.frequency.linearRampToValueAtTime(670, t + 0.44);
  v.gain.setValueAtTime(0, t);
  v.gain.linearRampToValueAtTime(0.034, t + 0.025);
  v.gain.setValueAtTime(0.034, t + 0.33);
  v.gain.linearRampToValueAtTime(0, t + 0.45);
  o.connect(v);
  v.connect(soundOutput(fxAudio));
  o.start(t);
  o.stop(t + 0.46);
}
function rearSpawn(r, reinforcement = false) {
  const mob = (r.guards[r.room] ??= []);
  if (mob.length >= (r.carried.length === 2 ? 18 : 14) || r.banked.length === 8) return;
  const spots = reinforcement
    ? [
        [14, 61],
        [14, 158],
        [306, 68],
        [306, 166],
        [75, 55],
        [146, 55],
        [233, 55],
        [86, 174],
        [174, 174],
        [252, 174],
      ]
    : [
        [46, 76],
        [270, 151],
        [249, 76],
        [57, 159],
        [168, 80],
        [111, 160],
        [209, 157],
        [119, 70],
        [197, 66],
        [154, 133],
      ];
  const [x, y] =
    spots
      .filter(
        ([x, y]) => rearDist(r, { x, y }) > (reinforcement ? 66 : 87) && !rearWall(r.room, x, y, 6),
      )
      .sort(
        ([x, y], [u, v]) =>
          mob.filter((e) => rearDist(e, { x, y }) < 24).length -
          mob.filter((e) => rearDist(e, { x: u, y: v }) < 24).length,
      )[0] || spots[0];
  const flying = !reinforcement && mob.length === 1;
  mob.push({ x, y, hp: flying ? 3 : 2, flying, wait: reinforcement ? 0.23 : 1.15, wind: 0, hit: 0 });
}
function rearMoveRoom(r, dir) {
  const i = rearExits(r.room)[dir];
  if (i < 0) return;
  const leaving = r.room === 4;
  if ((i === 4 && refugeLocked(r)) || (leaving && !r.bag && r.banked.length < 8)) {
    if (!r.notice) {
      rearSay(leaving ? 'Équipe le sac avant de sortir' : 'Abri verrouillé · œil requis', 1);
      clank(74, 0.25);
    }
    return;
  }
  if (leaving && refugeLocked(r)) {
    clank(52, 0.75);
    rearSay('Abri verrouillé · œil requis', 1.8);
  }
  r.clock = 0;
  r.mark = null;
  r.room = i;
  if (dir % 2) r.x = dir === 1 ? 15 : 305;
  else r.y = dir === 0 ? 169 : 60;
  r.shield = Math.max(r.shield, 0.6);
  r.search = 0;
  rearShots = [];
  rearDust = [];
  if (i === 4) {
    rearSay(r.carried.length ? 'Maintiens au centre pour extraire' : 'Refuge', 1.8);
    clank(328, 0.32);
  } else {
    r.away = true;
    if (!r.guards[i] && !r.banked.includes(reverseRooms[i][1])) {
      const count = i % 2 === 0 ? 5 : 4;
      for (let j = 0; j < count; j++) rearSpawn(r);
    }
    if (r.alarm) r.wave = Math.min(r.wave, 0.32);
    clank(82, 0.28);
  }
  write();
}
function rearBurst(x, y, color, n) {
  for (let j = 0; j < n; j++) {
    const a = j * 2.4,
      v = 20 + Math.random() * 48;
    rearDust.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      color,
      life: 0.12 + Math.random() * 0.22,
    });
  }
}
function rearFire(r, mob) {
  const aim = [...rearTouches.values()].find((a) => a.k === 'aim');
  if ((!rearHeld('fire') && !aim) || r.cool > 0 || r.search) return;
  if (!r.gun || r.ammo <= 0) {
    if (!r.notice)
      rearSay(
        !r.gun
          ? 'Sans arme'
          : !reserves(r)
            ? 'Plus de balles'
            : showPads
              ? 'Vide · touche CHARGE'
              : 'Vide · R pour recharger',
      );
    return;
  }
  const target =
    aim || mob.filter((e) => rearSight(r.room, r, e)).sort((a, b) => rearDist(a, r) - rearDist(b, r))[0];
  // Auto-fire waits for a clear shot. Manual aim can still fire into cover.
  if (!target) return;
  const a = Math.atan2(target.y - r.y, target.x - r.x);
  r.angle = a;
  r.face = Math.cos(a) < 0 ? -1 : 1;
  const gun = r.gun;
  r.cool = gun === 1 ? 0.17 : 0.49;
  r.flash = 0.1;
  equipped(r).n--;
  r.ammo--;
  if (!r.ammo) rearSay(showPads ? 'Vide · touche CHARGE' : 'Vide · R pour recharger');
  for (const spread of gun === 2 ? [-0.24, -0.12, 0, 0.12, 0.24] : [0]) {
    rearShots.push({
      x: r.x,
      y: r.y,
      vx: Math.cos(a + spread) * 255,
      vy: Math.sin(a + spread) * 255,
      life: gun === 1 ? 1.3 : 0.54,
      damage: 1,
    });
  }
  clank(gun === 1 ? 232 : 84, gun === 2 ? 0.25 : 0.11);
}
function rearFight(r, dt) {
  const mob = r.guards[r.room] || [];
  rearFire(r, mob);
  if (r.alarm && r.room !== 4) {
    r.siren = (r.siren ?? 0) - dt;
    if (r.siren <= 0) {
      rearSiren();
      r.siren = r.carried.length === 2 ? 0.55 : 0.8;
    }
    r.wave -= dt;
    if (r.wave <= 0) {
      const double = r.carried.length === 2;
      const count = double ? 6 : 4;
      for (let j = 0; j < count; j++) rearSpawn(r, true);
      r.wave = double ? 1.15 : 1.65;
      clank(110, 0.12);
    }
  }
  for (const e of mob) {
    if (e.hp <= 0) continue;
    e.wait -= dt;
    e.hit -= dt;
    const d = rearDist(r, e),
      a = Math.atan2(r.y - e.y, r.x - e.x);
    if (e.wait > 0) continue;
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        if (e.flying) {
          rearShots.push({
            x: e.x,
            y: e.y,
            vx: Math.cos(e.a) * 99,
            vy: Math.sin(e.a) * 99,
            life: 2.4,
            bad: true,
          });
          clank(355, 0.16);
        } else if (d < 24) rearHurt(r);
        e.wait = e.flying ? 1.28 : 0.68;
      }
    } else if (d < (e.flying ? 158 : 14) && rearSight(r.room, e, r)) {
      e.a = a;
      e.wind = e.flying ? 0.67 : 0.36;
    } else {
      const v = dt * driveSpeed(e, dt) * (e.flying ? 30 : 37 + 17 * r.carried.length);
      // Parasites crawl over the machinery, while its ribs stop projectiles.
      e.x += Math.cos(a) * v;
      e.y += Math.sin(a) * v;
    }
  }
  rearShots = rearShots.filter((b) => {
    b.life -= dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.life < 0 || b.x < 4 || b.x > 316 || b.y < 48 || b.y > 180 || rearWall(r.room, b.x, b.y))
      return false;
    if (b.bad) {
      if (rearDist(b, r) < 8) {
        rearHurt(r);
        return false;
      }
    } else {
      const e = mob.find((e) => e.hp > 0 && rearDist(e, b) < 10);
      if (e) {
        e.hp -= b.damage;
        e.hit = 0.09;
        rearBurst(e.x, e.y - 5, '#ffad50', e.hp <= 0 ? 12 : 4);
        if (e.hp <= 0) clank(60, 0.23);
        return false;
      }
    }
    return true;
  });
  if (r.room !== 4 && mob.some((e) => e.hp <= 0)) r.guards[r.room] = mob.filter((e) => e.hp > 0);
  rearDust = rearDust.filter((p) => {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    return p.life > 0;
  });
}
function rearHurt(r) {
  if (r.down || r.shield > 0) return;
  if (station) closeStation();
  r.shield = 1;
  r.hp--;
  r.search = 0;
  rearBurst(r.x, r.y - 8, '#ff5238', 8);
  clank(46, 0.45);
  if (!r.hp) {
    r.down = 1;
    r.deaths = (r.deaths ?? 0) + 1;
    r.flash = 0;
    rearTouches.clear();
    clearHands();
    write();
  }
}
function rearHeld(k) {
  return forestKeys.has(k) || [...rearTouches.values()].some((a) => a.k === k);
}
function newRearLife(r) {
  if (!r.down || r.down > 0.1) return;
  closeStation();
  rearReset(r);
  r.away = false;
  rearSay('Enveloppe n° ' + ((r.deaths ?? 1) + 1), 2);
  write();
}
function rearStep(dt) {
  const r = net.rear;
  if (r.down) {
    r.down = Math.max(0.1, r.down - dt);
    return;
  }
  for (const k of ['notice', 'shield', 'flash', 'cool']) r[k] = Math.max(0, r[k] - dt);
  if (station) {
    stationStep(r, dt);
    dt *= 0.25;
  }
  r.clock = (r.clock ?? 0) + dt;
  const stick = [...rearTouches.values()].find((a) => a.k === 'stick');
  let dx = Number(rearHeld('right')) - Number(rearHeld('left')) + (stick ? stick.x : 0);
  let dy = Number(rearHeld('down')) - Number(rearHeld('up')) + (stick ? stick.y : 0);
  const len = Math.hypot(dx, dy);
  if (len > 0.15) {
    r.step += dt * 13;
    if (Math.abs(dx) > 0.15) r.face = dx < 0 ? -1 : 1;
    const v = (dt * driveSpeed(r, dt) * (100 - r.carried.length * 8)) / Math.max(1, len);
    const x = r.x + dx * v,
      y = r.y + dy * v;
    if (!rearWall(r.room, x, r.y, 5)) r.x = x;
    if (!rearWall(r.room, r.x, y, 5)) r.y = y;
    if (Math.abs(r.x - 160) < 25 && (r.y < 51 || r.y > 177)) rearMoveRoom(r, r.y < 51 ? 0 : 2);
    else if (Math.abs(r.y - 115) < 24 && (r.x < 7 || r.x > 313)) rearMoveRoom(r, r.x < 7 ? 3 : 1);
    r.x = Math.max(7, Math.min(313, r.x));
    r.y = Math.max(51, Math.min(177, r.y));
  }
  if (!station) rearUse(r, rearNearby(r), dt);
  if (behind()) driveStep(r, dt);
  if (behind()) rearFight(r, dt);
}
function rearKey(e, down) {
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  if (onSilkRoad()) return silkKey(e, down);
  if (crossing(net.rear)) {
    if (down && !e.repeat && e.code === 'KeyR' && net.rear.crossingTime > 41) restartCrossing(net.rear);
    return true;
  }
  if (down && net.rear.down) {
    e.preventDefault();
    if (e.code === 'Enter' && !e.repeat) newRearLife(net.rear);
    return true;
  }
  if (stationKey(e, down)) {
    e.preventDefault();
    return true;
  }
  const k = {
    KeyA: 'left',
    KeyQ: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
    KeyW: 'up',
    KeyZ: 'up',
    ArrowUp: 'up',
    KeyS: 'down',
    ArrowDown: 'down',
    Space: 'fire',
    KeyE: 'use',
  }[e.code];
  if (!k) return false;
  e.preventDefault();
  if (down) {
    showPads = false;
    forestKeys.add(k);
  } else forestKeys.delete(k);
  return true;
}
function rearInput(e, x, y) {
  const id = e.pointerId;
  if (crossing(net.rear)) {
    if ((e.type === 'pointerdown' || e.type === 'pointerup') && sound && fxAudio?.state === 'suspended')
      fxAudio.resume();
    if (e.type === 'pointerdown' && x > 255 && y > 169 && net.rear.crossingTime > 41)
      restartCrossing(net.rear);
    return;
  }
  if (net.rear.down) {
    if (e.type === 'pointerdown' && x >= 72 && x <= 248 && y >= 123 && y <= 158) newRearLife(net.rear);
    return;
  }
  if (station) {
    stationPointer(e, x, y);
    return;
  }

  if (e.type === 'pointerup' || e.type === 'pointercancel') {
    rearTouches.delete(id);
    return;
  }
  if (e.type === 'pointerdown') {
    showPads = e.pointerType !== 'mouse';
    const r = net.rear;
    if (y < 21 && x >= 39 && x < 104) {
      openStation('load');
      return;
    }
    if (y < 21 && x >= 188 && x < 249) {
      openStation('pack');
      return;
    }
    if (showPads && y >= 127 && x >= 134 && x < 210) {
      openStation(x < 171 ? 'pack' : 'load');
      return;
    }
    if (showPads && y >= 127 && x >= 210 && x < 268) {
      const a = rearNearby(r);
      if (a && !['save', 'exit'].includes(a.k)) {
        rearInteract(r, a);
        return;
      }
    }
    const k = !showPads ? 'aim' : y < 127 ? 'zoom' : x < 134 ? 'stick' : x < 268 ? 'use' : 'fire';
    rearTouches.set(id, { k, x: 0, y: 0, ox: x, oy: y });
  }
  const p = rearTouches.get(id);
  if (!p) return;
  if (p.k === 'aim') {
    p.x = x;
    p.y = y + 8;
  }
  if (p.k === 'stick') {
    const dx = x - p.ox,
      dy = y - p.oy,
      d = Math.max(16, Math.hypot(dx, dy));
    p.x = dx / d;
    p.y = dy / d;
  }
}
