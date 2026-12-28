const banks = [
  [0, 690, 171],
  [854, 1420, 171],
  [335, 419, 84],
];
const spores = [
  [161, 159],
  [381, 73],
  [594, 141],
];
let showPads = matchMedia('(pointer: coarse) and (hover: none)').matches;
function grove() {
  let s = ending();
  if (!s.grove) {
    s.grove = { dark: false, loan: '', tree: 0, rock: 541, snail: 677, cleared: false, awake: false };
    if (s.x > 625) {
      s.x = 605;
      s.y = 171;
    }
  }
  return forestCombo(s.grove);
}
function freeLights() {
  let v = grove();
  if (v.awake) return 0;
  return (
    [1, 2, 4].filter((k) => ending().seeds & k).length -
    v.tree -
    Number(!!v.loan) -
    Number(!!v.cap) -
    Number(!!v.flight) -
    Number(!!v.spring) -
    Number(!!v.frog) -
    Number(!!v.bait) -
    (v.droppedGems?.length ?? 0)
  );
}
function dropGroveGem(v, x, y, direction) {
  let landing = Math.max(19, Math.min(v.gate ? 1400 : 620, x + direction * 24));
  if (landing > 678 && landing < 866) landing = x < buoy ? 671 : 874;
  (v.droppedGems ??= []).push({ x, y, landing, age: 0 });
}
function droppedGemPosition(gem) {
  const fall = Math.min(1, gem.age / .68);
  return [
    gem.x + (gem.landing - gem.x) * fall,
    gem.y + (162 - gem.y) * fall - 84 * fall * (1 - fall),
  ];
}
function forestCombo(v) {
  // Existing saves keep their opened passage and collected fruit.
  if (v.gate == null) {
    v.gate = v.rock >= 603;
    v.swarm = 1131;
    if (v.flight) {
      v.flight = 0;
    }
    if (v.feast) {
      v.feast = 0;
      v.loan = '';
    }
  }
  if (v.gate && v.rock < 603) v.rock = 603;
  return v;
}
const buoy = 772, baitHeight = 71, fruitHeight = 38;
function fruitStage(v) {
  let u = v.flight || 0;
  if (u < 1.6) return [buoy, fruitHeight];
  if (u < 2.4) return [buoy, fruitHeight + ((u - 1.6) / 0.8) ** 2 * (170 - fruitHeight)];
  return [buoy, 170 + (u - 2.4) * 43];
}
function groveMechanisms(dt, v, s, h) {
  if (v.branchGrowth) {
    for (let i=0;i<v.tree;i++) v.branchGrowth[i] = Math.min(1, (v.branchGrowth[i] ?? 1) + dt / .95);
  }
  const previousRock = v.rock;
  if (!v.gate && v.loan === 'beetle' && !v.dark && v.rock < 603) {
    let blocked = v.spring && v.rock >= 566;
    if (!blocked) {
      v.rock = Math.min(603, v.rock + dt * 34);
      if (v.rock === 603) {
        forestFoley('forestStone', .84, .40);
        write();
      }
    } else if (!h.bump || h.bump < worldClock) {
      h.bump = worldClock + 0.85;
      forestFoley('forestStone', 1.15, .16);
    }
  }
  if (!v.gate && !v.launch && v.loan !== 'beetle' && v.rock > 541) {
    v.rock = Math.max(541, v.rock - dt * 43);
    if (v.rock === 541) forestFoley('forestStone', .87, .36);
  }
  forestRockRoll(dt > 0 ? Math.abs(v.rock-previousRock)/dt : 0);
  if (v.launch) {
    v.launch += dt;
    if (v.launch >= 0.66 && !v.gate) {
      v.gate = true;
      if (v.spring) dropGroveGem(v,610,142,-1);
      if (v.loan) dropGroveGem(v,643,121,1);
      v.spring = false;
      v.loan = '';
      h.barrierImpact = worldClock;
      haptic([115,60,90]);
      forestFoley('forestCollapse', 1, .84);
      write();
    }
    if (v.launch > 1.55) v.launch = 0;
  }
  if (v.flight) {
    const before = v.flight;
    v.flight += dt;
    if (!v.delivery && !(s.seeds & 4) && !v.cargo) {
      if (v.flight > 2.2 && before <= 2.2 && Math.abs(v.snail - buoy) < 22) {
        v.cargo = true;
      }
    }
    if (v.flight >= 3.2) {
      if (v.delivery) v.bait = true;
      v.delivery = false;
      v.flight = 0;
      write();
    }
  }
  if (v.cargo && h.ride && h.ground && Math.abs(h.x - v.snail) < 23) {
    v.cargo = false;
    s.seeds |= 4;
    forestPickupSound(2);
    write();
  }
  if (!v.cleared) {
    const lit = v.dark && v.bait;
    let goal = lit ? 1031 : 1131;
    v.swarm += Math.max(-83 * dt, Math.min(83 * dt, goal - v.swarm));
    if (lit && v.frog && v.swarm <= 1034 && !v.feast) {
      v.feast = 0.001;
    }
    if (v.feast) {
      v.feast += dt;
      if (v.feast >= 1.8) {
        v.cleared = true;
        if (v.frog) dropGroveGem(v,1064,153,1);
        if (v.bait) dropGroveGem(v,1031,baitHeight,-1);
        v.frog = v.bait = false;
        v.feast = 0;
        write();
      }
    }
  }
}
function raftStep(dt, v, h, s) {
  if (v.loan !== 'shell' || v.dark) return;
  if (h.ride && !v.sailing && !v.docked && !v.moored) v.sailing = v.snail < buoy ? 1 : -1;
  if (v.sailing) {
    let last = v.snail,
      target = v.mooring ? buoy : v.sailing > 0 ? 869 : 677;
    v.snail += Math.max(-48 * dt, Math.min(48 * dt, target - v.snail));
    if (h.ride) h.x += v.snail - last;
    if (v.snail === target) {
      v.moored = !!v.mooring;
      v.mooring = false;
      v.sailing = 0;
      v.docked = true;
      if (h.ride && !v.moored) {
        s.x = v.snail;
        s.y = 145;
      }
      write();
    }
  }
  if (!h.ride && !v.sailing && !v.moored) v.docked = false;
}
function focusGrove(h, v) {
  if (v.awake && Math.abs(h.x - 1364) < 34 && h.y >= 140) return 'mine';
  if (h.ride && v.sailing) return 'moor';
  if (h.ride && v.moored) return 'sail';
  if (v.moored || v.sailing || (v.snail < 700 && h.x > 850) || (v.snail > 840 && h.x < 693)) {
    if (h.y >= 140 && (Math.abs(h.x - 675) < 26 || Math.abs(h.x - 865) < 26)) return 'call';
  }
  let list = [
    ['bed', 225],
    ['cap', 296],
    ['beetle', v.rock - 25],
    ['spring', 610],
    ['shell', v.snail],
    ['bird', 921],
    ['bed', 994],
    ['frog', 1064],
    ['tree', 1255],
  ];
  if (v.cap && Math.abs(h.x - 296) < 44) return 'cap';
  if (h.ground && Math.abs(h.y - 66) < 2 && Math.abs(h.x - 1255) < 38 && v.tree === 3 && !v.awake)
    return 'crown';
  if (h.ground && Math.abs(h.y - 137) < 2 && h.x >= 1180 && h.x < 1245 && v.tree === 1) return 'tree';
  if (h.ground && Math.abs(h.y - 102) < 2 && h.x > 1263 && h.x < 1337 && v.tree === 2) return 'tree';
  if (h.x > 1180 && h.y < 160) return '';
  if (!v.gate && Math.abs(h.x - 610) < 25) return 'spring';
  if (h.y < 133) return '';
  return (
    list
      .filter(
        ([id, x]) =>
          Math.abs(h.x - x) < 34 &&
          !(
            (id === 'tree' && v.awake) ||
            (id === 'frog' && v.cleared) ||
            (id === 'beetle' && v.gate) ||
            (id === 'spring' && v.gate) ||
            (id === 'bird' && v.cleared && ending().seeds & 4)
          ),
      )
      .sort((a, b) => Math.abs(a[1] - h.x) - Math.abs(b[1] - h.x))[0]?.[0] || ''
  );
}
function groveSignal(h, kind) {
  if (kind === 'empty' && worldClock >= (h.nextGemError ?? 0)) {
    forestGemDenied();
    h.nextGemError = worldClock + .26;
  }
  h.hint = kind;
  h.hintTime = 1.45;
}
function useGrove() {
  let h = hero,
    v = grove(),
    s = ending();
  if (!h || night || h.sleep > 0 || v.feast || v.launch) return;
  let id = focusGrove(h, v);
  if (id === 'mine') {
    enterMine();
    return;
  }
  if (id === 'moor') {
    v.mooring = true;
    return;
  }
  if (id === 'call' || id === 'sail') {
    if (v.dark) return groveSignal(h, 'sun');
    if (v.loan !== 'shell') {
      if (freeLights() <= 0) return groveSignal(h, 'empty');
      if (v.loan) return groveSignal(h, 'light');
      v.loan = 'shell';
    }
    v.moored = v.mooring = false;
    v.sailing = id === 'call' ? (h.x < buoy ? -1 : 1) : h.face;
    return;
  }
  if (id === 'bed') {
    if (v.sailing || v.flight) return groveSignal(h, 'light');
    h.sleep = 1.25;
    h.vx = 0;
    return;
  }
  if (id === 'crown') {
    v.awake = true;
    v.droppedGems = [];
    h.roar = 4;
    forestAwakening();
    haptic([85,95,170,70,230]);
    write();
    return;
  }
  if (!id) return groveSignal(h, v.loan || 'light');
  if (id === 'bird' && v.flight) return;
  if (
    (id === 'cap' && v.cap) ||
    (id === 'frog' && v.frog) ||
    (id === 'spring' && v.spring) ||
    (id === 'bird' && v.bait)
  ) {
    const [x,y] = { cap:[296,145], frog:[1064,153], spring:[610,145], bird:[1031,baitHeight] }[id];
    dropGroveGem(v,x,y,x > h.x ? 1 : -1);
    v[id === 'bird' ? 'bait' : id] = false;
    forestFoley('forestPickup', 1.03, .48);
    write();
    return;
  }
  if (id === v.loan) {
    if (id === 'shell' && v.sailing) return;
    const x = id === 'shell' ? v.snail : v.rock - 25;
    dropGroveGem(v,x,147,x > h.x ? 1 : -1);
    v.loan = '';
    forestFoley('forestPickup', 1.03, .48);
    write();
    return;
  }
  if (id === 'tree' && v.tree && !v.awake && h.y >= 160) {
    for (const [i,y] of [153,122,87].slice(0,v.tree).entries())
      dropGroveGem(v,1255 + [0,-45,45][i],y,i === 1 ? -1 : 1);
    v.tree = 0;
    v.branchGrowth = [];
    write();
    return;
  }
  if (id === 'frog' && !v.dark) return groveSignal(h, 'moon');
  if ((id === 'shell' || id === 'beetle' || id === 'bird') && v.dark) return groveSignal(h, 'sun');
  if (freeLights() <= 0) return groveSignal(h, 'empty');
  if (id === 'cap' || id === 'frog' || id === 'spring') v[id] = true;
  else if (id === 'tree') {
    (v.branchGrowth ??= [])[v.tree] = 0;
    v.tree++;
  }
  else if (id === 'bird') {
    v.delivery = !!(s.seeds & 4) || v.cargo;
    v.flight = 0.001;
  } else if (!v.loan) {
    v.loan = id;
    if (id === 'shell') v.docked = false;
  }
  h.hintTime = 0;
  forestFoley('forestPickup', .92, .48);
  write();
}
function walkInput(e, x, y) {
  if (behind()) return rearInput(e,x,y);
  if (underground()) return mineInput(e, x, y);
  if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
  if (e.type === 'pointerdown') {
    showPads = true;
    world.setPointerCapture(e.pointerId);
    let k = x < 51 ? 'left' : x < 151 ? 'right' : x >= 217 && x < 271 ? 'use' : 'jump';
    pads.set(e.pointerId, k);
    if (k === 'use') useGrove();
  }
  if (e.type === 'pointerup' || e.type === 'pointercancel') pads.delete(e.pointerId);
}
function walkKey(e, down) {
  if (inEye() && behind()) return rearKey(e,down);
  if (inEye() && underground()) return mineKey(e, down);
  let k = {
    KeyE: 'use',
    ArrowDown: 'use',
    KeyA: 'left',
    KeyQ: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
    KeyW: 'jump',
    KeyZ: 'jump',
    ArrowUp: 'jump',
    Space: 'jump',
  }[e.code];
  if (!k || !inEye() || !ending().walk) return false;
  if (down && !pads.size) showPads = false;
  e.preventDefault();
  if (k === 'use') {
    if (down && !e.repeat) useGrove();
    return true;
  }
  if (down) forestKeys.add(k);
  else forestKeys.delete(k);
  return true;
}
function limbsOfTree(v) {
  return [
    [1180, 1241, 137],
    [1268, 1332, 102],
    [1218, 1285, 66],
  ].slice(0, v.tree);
}
function treeBranchSpan(v, i, a, b) {
  const age = v.branchGrowth?.[i] ?? 1;
  const fromLeft = Math.abs(a-1255) < Math.abs(b-1255);
  const reach = 1 - (1 - smoothHull((age-.22)/.78)) ** 2;
  return fromLeft ? [a,a+(b-a)*reach] : [b-(b-a)*reach,b];
}
function forestStep(dt) {
  let v = grove(),
    s = ending(),
    h = (hero ??= {
      x: s.x,
      y: s.y ?? 171,
      vx: 0,
      vy: 0,
      face: 1,
      ground: true,
      coyote: 0.12,
      buffer: 0,
      ...s.walker,
    });
  h.hintTime = (h.hintTime || 0) - dt;
  h.roar = (h.roar || 0) - dt;
  if (v.awake && h.x > 1110) {
    h.beat = (h.beat || 0) - dt;
    if (h.beat <= 0) {
      h.beat = 1.84;
    }
  }
  if (h.sleep > 0) {
    if (h.sleep >= 0.625 && h.sleep - dt < 0.625) {
      v.dark = !v.dark;
      write();
    }
    h.sleep -= dt;
    return;
  }
  groveMechanisms(dt, v, s, h);
  let down = (k) => forestKeys.has(k) || [...pads.values()].includes(k);
  let dir = Number(down('right')) - Number(down('left'));
  if (dir) h.face = dir;
  if (down('jump') && !h.jump) h.buffer = 0.14;
  h.jump = down('jump');
  h.buffer -= dt;
  h.coyote -= dt;
  if (h.buffer > 0 && h.coyote > 0) {
    h.vy = h.ride && v.moored ? -266 : -210;
    h.buffer = 0;
    h.coyote = 0;
    forestJumpSound();
  }
  raftStep(dt, v, h, s);
  h.vx += (dir * 94 - h.vx) * Math.min(1, dt * 19);
  // Only a dense swarm at its home roost blocks the outward path.
  const oldX = h.x, wasGrounded = h.ground;
  let nextX = h.x + h.vx * dt;
  if (!v.cleared && v.swarm > 1108 && h.x <= v.swarm - 17 && nextX > v.swarm - 17) {
    nextX = v.swarm - 17;
    h.vx = 0;
  }
  h.x = Math.max(9, Math.min(!v.gate ? 626 : 1410, nextX));
  let last = h.y;
  h.vy += dt * 470;
  h.y += h.vy * dt;
  h.ground = false;
  h.ride = false;
  let platforms = [
    ...banks,
    ...limbsOfTree(v).flatMap(([a,b,y],i) => {
      const [left,right] = treeBranchSpan(v,i,a,b);
      return right-left >= 7 ? [[left,right,y]] : [];
    }),
    [v.snail - 23, v.snail + 23, 145, 'shell'],
    [275, 317, v.cap ? 143 : 162, 'cap'],
  ];
  if (!v.gate && !v.launch)
    platforms.push([v.rock - 15, v.rock + 15, v.rock === 603 ? (v.spring ? 130 : 137) : 145, 'rock']);
  for (let [x, X, y, kind] of platforms)
    if (h.x >= x - 3 && h.x <= X + 3 && last <= y && h.y >= y && h.vy >= 0) {
      const stone = kind === 'rock';
      const sample = stone ? 'forestStone' : 'forestStep';
      if (h.vy > 76 && !wasGrounded && !h.ground) {
        forestFoley(sample, stone ? 1.07 : .89, Math.min(.61,.26+h.vy*.00135));
        h.stepDistance = 0;
      }
      h.surfaceSound = sample;
      h.y = y;
      h.vy = 0;
      h.ground = true;
      h.coyote = 0.105;
      if (kind === 'rock' && v.loan === 'beetle' && v.spring && v.rock === 603 && last < y) {
        v.launch = 0.001;
        h.vy = -238;
        h.ground = false;
        h.coyote = 0;
        forestFoley('forestStone', 1.04, .42);
      }
      if (kind === 'cap' && v.cap) {
        h.vy = -306;
        h.ground = false;
        h.coyote = 0;
        haptic(32);
        forestJumpSound(true);
      }
      h.ride = kind === 'shell';
      if (h.x < 688 || h.x > 857) {
        s.x = h.x;
        s.y = h.y;
      }
    }
  if (h.ground && wasGrounded && dir) {
    h.stepDistance = (h.stepDistance || 0) + Math.abs(h.x-oldX);
    if (h.stepDistance >= 19) {
      h.stepDistance -= 19;
      h.stepSide = !h.stepSide;
      forestFoley(h.surfaceSound || 'forestStep', h.stepSide ? .96 : 1.08, .27);
    }
  }
  if (!h.ground && h.x > 690 && h.x < 854 && last <= 171 && h.y > 171) {
    h.splash = {x:h.x,t:worldClock};
    forestFoley('forestSplash', .86, .86);
    haptic(48);
  }
  if (h.y > 201) {
    if (v.sailing) {
      v.snail = v.sailing > 0 ? 677 : 869;
      v.sailing = 0;
      v.docked = v.mooring = false;
    }
    // La dernière berge sûre reste la référence même si le radeau se déplace.
    h.x = s.x < buoy ? 893 : 652;
    h.y = 155;
    h.wetAt = worldClock;
    s.x = h.x;
    s.y = 171;
    h.face = h.x > buoy ? 1 : -1;
    forestFoley('forestSplash',1.45,.29);
    h.vx = h.vy = 0;
  }
  for (let i = (v.droppedGems?.length ?? 0)-1; i >= 0; i--) {
    const gem = v.droppedGems[i];
    gem.age = Math.min(.82, gem.age + dt);
    if (gem.age >= .82 && Math.hypot(gem.landing - h.x, 162 - h.y + 9) < 14) {
      v.droppedGems.splice(i,1);
      forestPickupSound(i % 3);
      write();
    }
  }
  for (let i = 0; i < 2; i++) {
    let [x, y] = spores[i];
    if (!(s.seeds & (1 << i)) && Math.hypot(x - h.x, y - h.y + 9) < 14) {
      s.seeds |= 1 << i;
      forestPickupSound(i);
      write();
    }
  }
}
