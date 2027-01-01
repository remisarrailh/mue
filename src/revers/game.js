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
  r.cleared ??= {};
  r.extracted ??= [];
  Object.assign(r, {
    room: 4,
    x: 160,
    y: 133,
    face: 1,
    hp: keep ? r.hp : 5,
    shield: 0,
    damageFlash: 0,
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
    nextWave: 0,
    nextReinforcement: 0.6,
    flash: 0,
    notice: 0,
    step: 0,
    bootDistance: 19,
  });
  rearShots = [];
  rearDust = [];
  // Tools are always reachable. Consumables and weapon positions change each sortie.
  const loot = ['ammo', 'ammo', 'med', 'ammo', 'ammo', 'ammo', 'med', 'ammo'];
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
    rearActionSound('rearDoor', 0.42);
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
  rearActionSound('rearDoor', 0.36);
  write();
}
function leaveRear() {
  clearHands();
  net.rear.inside = false;
  Object.assign(net.mine, { x: 512, y: 824, face: -1, ground: true, climb: false });
  hero = null;
  write();
}
const rearRackTarget = { x: 250, y: 116, k: 'rack' };
function rearTargets(r) {
  if (r.room === 4) {
    const list = [{ x: 246, y: 68, k: 'exit' }];
    if (r.banked.length >= 4 && r.banked.length < 8)
      list.push(rearRackTarget);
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
  if (a.k === 'rack') return r.rack ? 'Prendre · ' + packNames[r.rack.kind] : 'Support vide';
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
  if (Math.floor(old * 5) !== Math.floor(r.search * 5)) rearActionSound('rearTick', 0.17);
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
    if (r.banked.length >= 4 && r.banked.length - n < 4) {
      closeStation();
      r.reveal = 3.2;
    } else if (r.banked.length < 8)
      rearSay(n ? 'Extraction · ' + r.banked.length + ' / 8' : 'Retour au refuge');
    if (n) rearVictory(r.reveal > 0 ? 'fusil' : 'oeil');
  }
  write();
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
// Each organ has its own guardian and firing pattern.
const rearWaveCount = 5;
const rearBosses = [
  { name: 'Le Compresseur', angles: [-0.12, 0, 0.12], speed: 144, delay: 1.15 },
  { name: 'La Cuve', angles: [-0.6, -0.3, 0, 0.3, 0.6], speed: 68, delay: 0.85 },
  { name: 'Le Cyclone', angles: [0, 1, 2, 3, 4, 5], speed: 94, delay: 0.55 },
  { name: 'Le Ventricule', angles: [0, 1.57, 3.14, 4.71], speed: 110, delay: 0.38 },
  { name: 'Le Fondeur', angles: [-0.32, 0.32], speed: 128, delay: 0.48 },
  { name: 'La Herse', angles: [-0.54, -0.36, -0.18, 0, 0.18, 0.36, 0.54], speed: 88, delay: 1.35 },
  { name: 'Le Viseur', angles: [0], speed: 225, delay: 0.32 },
  { name: 'La Griffe', angles: [-0.7, -0.2, 0.2, 0.7], speed: 122, delay: 0.65 },
];
function rearCleared(r) {
  const id = reverseRooms[r.room][1];
  if (r.banked.includes(id) || r.carried.includes(id) || r.extracted?.includes(id)) return rearWaveCount;
  return Math.min(rearWaveCount, r.cleared?.[r.room] || 0);
}
function rearAttackAngles(e, id) {
  if (e.boss) return rearBosses[id].angles;
  return e.kind === 'fork' ? [-0.19, 0.19] : [0];
}
function startRearWave(r, reinforcement = false) {
  const wave = rearCleared(r) + 1;
  if (r.room === 4) return;
  const mob = r.guards[r.room] ??= [];
  if (!reinforcement && (wave > rearWaveCount || mob.some(e => !e.reinforcement))) return;
  const eyes = r.banked.length;
  const escalation = (eyes >= 2 ? 1 : 0) + (eyes >= 4 ? 2 : 0) + (eyes >= 6 ? 1 : 0);
  const spots = [[14,61],[14,158],[306,68],[306,166],[75,55],[146,55],[233,55],
    [86,174],[174,174],[252,174],[46,76],[270,151],[249,76],[168,80],[111,160],[209,157]]
    .filter(([x,y]) => rearDist(r,{x,y}) > 70 && !rearWall(r.room,x,y,6));
  const baseCount = wave === rearWaveCount ? 4 : 2 + Math.floor(wave * 0.7);
  const count = reinforcement
    ? Math.max(0, Math.min((r.carried.length === 2 ? 5 : 3) + escalation, 12 + escalation - mob.length, spots.length))
    : Math.min(baseCount + escalation, spots.length);
  const types = ['ram', 'fork', 'crusher'];
  const first = Math.floor(Math.random() * types.length);
  for (let j = 0; j < count; j++) {
    const [x,y] = spots.splice(Math.floor(Math.random() * spots.length), 1)[0];
    const boss = !reinforcement && wave === rearWaveCount && j === 0;
    const special = !boss && (reinforcement || wave >= 2) && (j % 2 === 0 || eyes >= 4 && j % 3 === 1);
    const kind = special ? types[(first + j) % types.length] : 'parasite';
    const flying = boss || kind === 'fork' || (kind === 'parasite' && j % 3 === 1 && wave >= 2);
    const hp = boss ? 20 + 2 * eyes + (eyes >= 4 ? 4 : 0) : kind === 'crusher' ? 5 : flying ? 3 : 2;
    const pressure = 1 + eyes * 0.035 + (eyes >= 4 ? 0.15 : 0);
    mob.push({ x, y, hp, maxHp: hp, pressure, flying, boss, kind, reinforcement, wait: 0.6 + j * 0.09, wind: 0, hit: 0 });
    rearBurst(x, y, reverseRooms[r.room][3], 5);
  }
  if (count) rearActionSound('rearSpit', 0.16);
}
function finishRearWave(r) {
  const cleared = rearCleared(r) + 1;
  r.cleared[r.room] = cleared;
  r.nextWave = 2.6;
  // Leave enough rounds for the guardian and its escort, including armoured variants.
  const eyes = r.banked.length;
  const extraStock = 2 * eyes + (eyes >= 4 ? 8 : 0);
  const target = (cleared === rearWaveCount - 1 ? 40 : 14 + 2 * cleared) + extraStock;
  const extra = Math.max(0, target - r.ammo - reserves(r));
  if (extra && r.bag) {
    const slot = r.pack.find(v => v?.kind === 'ammo');
    if (slot) slot.n += extra;
    else if (r.pack.includes(null)) r.pack[r.pack.indexOf(null)] = item('ammo', extra);
    else {
      const gun = equipped(r);
      if (gun) {
        gun.n = magazineSize(r);
        packSync(r);
      }
    }
  }
  if (cleared === rearWaveCount) {
    rearActionSound('rearLatch', 0.42);
    rearBurst(...socketsIV[reverseRooms[r.room][1]], '#72efcd', 25);
  }
  write();
}
function rearMoveRoom(r, dir) {
  const i = rearExits(r.room)[dir];
  if (i < 0) return;
  const leaving = r.room === 4;
  if (leaving && (r.starterDoorsLocked || !r.bag) && r.banked.length < 8) {
    if (!r.notice) {
      rearSay('Récupère le matériel dans le coffre', 1.5);
      rearActionSound('rearDenied', 0.32);
    }
    return;
  }
  closeStation();
  r.clock = 0;
  r.warned = false;
  r.trapActive = false;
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
    rearActionSound('rearDoor', 0.34);
  } else {
    r.away = true;
    r.nextWave = 0;
    startRearWave(r);
    rearActionSound('rearDoor', 0.26);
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
function rearShotSound(gun) {
  const audio = fxAudio;
  if (!sound || audio?.state !== 'running') return;
  const nailer = gun === 1;
  const rate = (nailer ? 1.02 : 0.94) + Math.random() * 0.06;
  workshopVoice(soundOutput(audio), nailer ? 'rearRifle' : 'rearShotgun', rate, nailer ? 0.42 : 0.63);
  if (!nailer) {
    rearActionSound('rearPump', 0.56, 0.17);
    rearActionSound('rearPump', 0.48, 0.30);
  }
}
function rearActionSound(sample, level, delay = 0) {
  const audio = fxAudio;
  if (!sound || audio?.state !== 'running') return;
  workshopVoice(soundOutput(audio), sample, 0.96 + Math.random() * 0.08, level, false, audio.currentTime + delay);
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
  r.shotGun = gun;
  r.flash = gun === 2 ? 0.24 : 0.13;
  equipped(r).n--;
  r.ammo--;
  if (!r.ammo) {
    rearSay(showPads ? 'Vide · touche CHARGE' : 'Vide · R pour recharger');
    rearActionSound('rearReloadCall', 0.62, 0.16);
  }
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
  rearShotSound(gun);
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
  }
  if (r.alarm && r.room !== 4) {
    r.nextReinforcement = (r.nextReinforcement ?? 0.6) - dt;
    if (r.nextReinforcement <= 0) {
      startRearWave(r, true);
      const interval = r.carried.length === 2 ? 1.4 : 2.1;
      r.nextReinforcement = interval / (1 + r.banked.length * 0.05 + (r.banked.length >= 4 ? 0.2 : 0));
    }
  }
  const stage = rearCleared(r);
  if (mob.length && r.gun && !r.ammo && !reserves(r) && !station) {
    r.resupply = (r.resupply ?? 2.5) - dt;
    if (r.resupply <= 0) {
      const slot = r.pack.indexOf(null);
      if (slot >= 0) r.pack[slot] = item('ammo', 6);
      else {
        equipped(r).n = 6;
        packSync(r);
      }
      rearActionSound('rearAmmo', 0.32);
      r.resupply = 2.5;
    }
  } else r.resupply = 2.5;
  if (!mob.some(e => !e.reinforcement) && r.room !== 4 && stage < rearWaveCount) {
    r.nextWave = (r.nextWave || 0) - dt;
    if (r.nextWave <= 0) startRearWave(r);
  }
  const boss = rearBosses[reverseRooms[r.room][1]];
  for (const e of mob) {
    if (e.hp <= 0) continue;
    e.wait -= dt;
    e.hit -= dt;
    const d = rearDist(r, e),
      a = Math.atan2(r.y - e.y, r.x - e.x);
    const ram = e.kind === 'ram', crusher = e.kind === 'crusher';
    const pressure = e.pressure ?? 1;
    if (e.dash > 0) {
      const x = e.x + Math.cos(e.a) * 220 * pressure * dt;
      const y = e.y + Math.sin(e.a) * 220 * pressure * dt;
      e.dash -= dt;
      if (x < 7 || x > 313 || y < 51 || y > 177 || rearWall(r.room, x, y, 4)) e.dash = 0;
      else {
        e.x = x;
        e.y = y;
        if (d < 13) {
          rearHurt(r);
          e.dash = 0;
        }
      }
      if (e.dash <= 0) e.wait = 0.85;
      continue;
    }
    if (e.wait > 0) continue;
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        if (ram) {
          e.dash = 0.48;
          rearActionSound('rearScrape', 0.32);
          continue;
        }
        if (e.flying) {
          const speed = e.boss ? boss.speed : 88 + stage * 4;
          for (const offset of rearAttackAngles(e, reverseRooms[r.room][1])) {
            rearShots.push({
              x: e.x, y: e.y,
              vx: Math.cos(e.a + offset) * speed * pressure,
              vy: Math.sin(e.a + offset) * speed * pressure,
              life: 3, bad: true,
            });
          }
          rearActionSound('rearSpit', 0.22);
        } else if (crusher) {
          rearBurst(e.x, e.y, '#ffb856', 18);
          rearActionSound('rearImpact', 0.38);
          if (d < 39 && rearSight(r.room, e, r)) rearHurt(r);
        } else if (d < 24) rearHurt(r);
        e.wait = (e.boss ? boss.delay : e.flying ? 1.45 - stage * 0.06 : 0.68) / pressure;
      }
    } else if (d < (ram ? 98 : crusher ? 28 : e.flying ? 158 : 14) && rearSight(r.room, e, r)) {
      e.a = a;
      e.wind = crusher ? 0.78 : ram ? 0.55 : e.flying ? 0.67 : 0.36;
    } else {
      const v = dt * driveSpeed(e, dt) * pressure * (crusher ? 23 : e.flying ? 28 + stage : 31 + 2 * stage + 6 * r.carried.length);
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
      const e = mob.find((e) => e.hp > 0 && rearDist(e, b) < (e.boss ? 15 : 10));
      if (e) {
        e.hp -= b.damage;
        e.hit = 0.09;
        rearBurst(e.x, e.y - 5, '#ffad50', e.hp <= 0 ? 12 : 4);
        rearActionSound('rearImpact', e.hp <= 0 ? 0.32 : 0.14);
        return false;
      }
    }
    return true;
  });
  if (r.room !== 4 && mob.some(e => e.hp <= 0)) {
    r.guards[r.room] = mob.filter(e => e.hp > 0);
    if (!r.down && mob.some(e => !e.reinforcement) &&
        r.guards[r.room].every(e => e.reinforcement)) finishRearWave(r);
  }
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
  r.damageFlash = 0.42;
  r.hp--;
  r.search = 0;
  rearBurst(r.x, r.y - 8, '#ff5238', 8);
  rearActionSound('rearPlayerHit', 0.68);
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
  closeStation();
  r.cleared = {};
  rearReset(r);
  r.away = false;
  r.fadeIn = 0.8;
  write();
}
function rearStep(dt) {
  const r = net.rear;
  if (r.room === 4 && r.starterDoorsLocked && !r.boxes.kit.slots.some(v => v?.starter)) {
    r.starterDoorsLocked = false;
    r.doorOpening = 2.4;
    closeStation();
    rearActionSound('rearDoor', 0.62, 0.28);
    rearActionSound('rearLatch', 0.48, 1.42);
    write();
  }
  if (r.doorOpening > 0) {
    r.doorOpening = Math.max(0, r.doorOpening - dt);
    if (!r.doorOpening) write();
    return;
  }
  if (r.reveal > 0) {
    const before = r.reveal;
    r.reveal = Math.max(0, before - dt);
    if (before > 2.45 && r.reveal <= 2.45) rearActionSound('rearDoor', 0.44);
    if (before > 1.4 && r.reveal <= 1.4) rearActionSound('rearPump', 0.55);
    if (!r.reveal) write();
    return;
  }
  if (r.down) {
    r.down -= dt;
    if (r.down <= 0) newRearLife(r);
    return;
  }
  if (r.fadeIn > 0) {
    r.fadeIn = Math.max(0, r.fadeIn - dt);
    return;
  }
  r.damageFlash = Math.max(0, (r.damageFlash || 0) - dt);
  for (const k of ['notice', 'shield', 'flash', 'cool']) r[k] = Math.max(0, r[k] - dt);
  if (r.hp <= 2 && r.room !== 4) {
    if (r.lastWarningHealth !== r.hp) r.healthWarning = 0;
    r.healthWarning = (r.healthWarning ?? 0) - dt;
    if (r.healthWarning <= 0) {
      rearActionSound('rearDenied', r.hp === 1 ? 0.38 : 0.26);
      r.healthWarning = r.hp === 1 ? 0.72 : 1.65;
    }
  }
  r.lastWarningHealth = r.room === 4 ? null : r.hp;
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
    const oldX = r.x, oldY = r.y, oldRoom = r.room;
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
    const distance = oldRoom === r.room ? Math.hypot(r.x - oldX, r.y - oldY) : 0;
    if (distance > 0) {
      r.step += dt * 13;
      r.bootDistance = (r.bootDistance ?? 19) + distance;
      if (r.bootDistance >= 25) {
        r.bootDistance -= 25;
        rearActionSound('rearBoot', 0.19);
      }
    }
  }
  if (!station) rearUse(r, rearNearby(r), dt);
  if (behind()) driveStep(r, dt);
  if (behind() && !r.down && !r.reveal) rearFight(r, dt);
}
function rearKey(e, down) {
  if (net.rear.reveal > 0 || net.rear.doorOpening > 0) return true;
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  if (onSilkRoad()) return silkKey(e, down);
  if (crossing(net.rear)) {
    if (down && !e.repeat && e.code === 'KeyR' && net.rear.crossingTime > 41) restartCrossing(net.rear);
    return true;
  }
  if (net.rear.down || net.rear.fadeIn > 0) return true;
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
  if (net.rear.reveal > 0 || net.rear.doorOpening > 0) return;
  const id = e.pointerId;
  if (crossing(net.rear)) {
    if ((e.type === 'pointerdown' || e.type === 'pointerup') && sound && fxAudio?.state === 'suspended')
      fxAudio.resume();
    if (e.type === 'pointerdown' && x > 255 && y > 169 && net.rear.crossingTime > 41)
      restartCrossing(net.rear);
    return;
  }
  if (net.rear.down || net.rear.fadeIn > 0) return;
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
