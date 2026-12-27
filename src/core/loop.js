const eyeCloseDuration = 1.68;
const eyeBlackHold = 5;
const forestRevealDuration = 2.8;
const eyelidLightStart = eyeCloseDuration + eyeBlackHold;
const eyelidLightDuration = 2.6;
const forestRevealStart = eyelidLightStart + eyelidLightDuration;

function endFrame(dt) {
  let s = ending();
  worldClock += dt;
  if (!loose(0) && !underground()) {
    roomTime += dt;
    for (let d = dt; d > 0; d -= 0.025) step(Math.min(0.025, d));
  }
  if (!innerCanvas) {
    innerCanvas = document.createElement('canvas');
    innerCanvas.width = 320;
    innerCanvas.height = 198;
  }
  let g = innerCanvas.getContext('2d');
  if (night) {
    night += dt;
    if (night >= forestRevealStart && !s.walk) {
      s.walk = true;
      clearHands();
      write();
    }
    if (night >= forestRevealStart + forestRevealDuration) night = 0;
  }
  if (s.walk && underground()) {
    breeze(0);
    for (let left = dt; left > 0; left -= 0.012) {
      if (behind() && crossing(net.rear)) break;
      if (behind()) rearStep(Math.min(left, 0.012));
      else mineStep(Math.min(left, 0.012));
    }
    pitResolution(Math.min(6, Math.max(3, Math.ceil((world.clientWidth * devicePixelRatio) / 320))));
    pen.save();
    pen.scale(pitScale, pitScale);
    if (onSilkRoad()) silkFrame(pen, dt);
    else if (behind() && crossing(net.rear)) drawCrossing(pen, net.rear, dt);
    else if (behind()) drawRear(pen, worldClock);
    else if (hero) drawPit(pen, worldClock);
    pen.restore();
    return;
  }
  const forestSound = night ? smoothHull((night-.35)/(eyelidLightStart+.6-.35)) : Number(s.walk);
  breeze(forestSound);
  if (s.walk) {
    if (!night) for (let left = dt; left > 0; left -= 0.012) forestStep(Math.min(left, 0.012));
    drawForest(g, worldClock);
  } else {
    innerRoom(pen, roomTime, orbit);
    if (loose(3)) {
      let image = g.getImageData(0, 0, 320, 198),
        a = image.data;
      for (let j = 0; j < a.length; j += 4) {
        let v = a[j] * 0.5 + a[j + 1] * 0.4 + a[j + 2] * 0.1;
        a[j] = v * 0.75;
        a[j + 1] = v;
        a[j + 2] = v * 1.04;
      }
      g.putImageData(image, 0, 0);
    }
    // Keep moving plugs in front of the iris and the cables behind it.
    harness(g, worldClock);
  }
  if (night) {
    let open = night < forestRevealStart ? 1 - smoothHull(night / eyeCloseDuration) :
      smoothHull((night - forestRevealStart) / forestRevealDuration);
    g.fillStyle = '#030406';
    for (let x = 0; x < 320; x++) {
      let h = Math.ceil((1 - open) * (100 + 42 * ((x - 160) / 160) ** 2));
      g.fillRect(x, 0, 1, h);
      g.fillRect(x, 198 - h, 1, h);
    }
    if (night > eyelidLightStart) {
      // La lumière traverse les paupières avant que la vue retrouve son contraste.
      const light = smoothHull((night - eyelidLightStart) / eyelidLightDuration);
      const exposure = 1 - smoothHull((night - forestRevealStart) / forestRevealDuration);
      g.save();
      g.globalAlpha = light * exposure;
      g.translate(160, 97);
      g.scale(1.65, 1);
      const glow = g.createRadialGradient(0, 0, 0, 0, 0, 145);
      glow.addColorStop(0, '#fffef5');
      glow.addColorStop(.21 + .23 * light, '#fff3d4');
      glow.addColorStop(.68, '#f7a16d');
      glow.addColorStop(1, '#852d26');
      g.fillStyle = glow;
      g.fillRect(-100, -97, 200, 198);
      g.restore();
    }
  }
  pen.imageSmoothingEnabled = false;
  const impactAge = worldClock - (hero?.barrierImpact ?? -99);
  const shaking = s.walk && !orbit?.reduced && impactAge >= 0 && impactAge < .88;
  if (shaking) {
    const shake = (1-smoothHull(impactAge/.88))*18;
    const frame = Math.floor(impactAge*31);
    pen.drawImage(innerCanvas, Math.round(Math.sin(frame*13.4)*shake)-shake,
      Math.round(Math.cos(frame*8.2)*shake*.65)-shake, 960+2*shake, 594+2*shake);
  } else pen.drawImage(innerCanvas, 0, 0, 960, 594);
}

let carriedBagStamp = '';
let carriedTool = null;
function startCarriedTool(e) {
  const panel = e.currentTarget;
  const bounds = panel.getBoundingClientRect();
  const slot = (e.clientX - bounds.left) / bounds.width * panel.width;
  const kind = slot <= 33 ? 'driver' : slot <= 63 ? 'poker' : slot <= 94 ? 'tape' : slot <= 127 ? 'cloth' : null;
  const available = kind === 'cloth'
    ? lens.target === 3 && net.forge?.nerve?.clothTaken
    : kind && (lens.target === 2 || kind === 'driver' && lens.target === 3) && net.tools[kind];
  if (e.button || !available || !wide || carriedTool) return;
  panel.setPointerCapture(e.pointerId);
  const icon = document.createElement('canvas');
  icon.width = icon.height = 38;
  icon.className = 'carriedTool';
  group[2].paintCarriedTool(icon, kind);
  document.body.append(icon);
  carriedTool = { id: e.pointerId, icon, kind };
  moveCarriedTool(e);
}
function moveCarriedTool(e) {
  if (carriedTool?.id !== e.pointerId) return;
  carriedTool.icon.style.left = e.clientX + 'px';
  carriedTool.icon.style.top = e.clientY + 'px';
  if (carriedTool.kind === 'cloth') wipeEyeGlass(e, carriedTool);
}
function finishCarriedTool(e) {
  if (carriedTool?.id !== e.pointerId) return;
  const { kind } = carriedTool;
  stopClothRub(carriedTool);
  carriedTool.icon.remove();
  carriedTool = null;
  if (e.type === 'pointerup' && kind !== 'cloth') {
    if (kind === 'driver' && lens.target === 3) turnEyeScrew(e);
    else releaseSpineLeg(e, kind);
  }
}
function toggleCarriedBag() {
  const panel = $('carriedTools');
  panel.hidden = !panel.hidden;
  $('carriedBagButton').setAttribute('aria-expanded', String(!panel.hidden));
  if (sound) clank(panel.hidden ? 104 : 171, .18);
  updateCarriedBag();
}
function updateCarriedBag() {
  const bag = $('carriedBag');
  const panel = $('carriedTools');
  const tools = net.tools;
  bag.hidden = (inEye() && ending().walk) || !(net.h.ready || inEye()) || !Object.values(tools).some(Boolean);
  if (bag.hidden) {
    panel.hidden = true;
    $('carriedBagButton').setAttribute('aria-expanded', 'false');
    carriedBagStamp = '';
    return;
  }
  const cloth = !!net.forge?.nerve?.clothTaken;
  const stamp = [panel.hidden, tools.driver, tools.poker, tools.tape, cloth].join('/');
  if (stamp === carriedBagStamp) return;
  carriedBagStamp = stamp;
  group[2].paintCarriedBag($('carriedBagIcon'), false);
  if (!panel.hidden) {
    panel.width = cloth ? 130 : 100;
    group[2].paintCarriedBag(panel, true);
    panel.setAttribute('aria-label', [
      tools.driver && 'Tournevis', tools.poker && 'Tisonnier', tools.tape && 'Scotch', cloth && 'Tissu',
    ].filter(Boolean).join(', '));
  }
}

function frame(t) {
  if ($('gameMenu').open) {
    forestRockRoll(0);
    stamp = t;
    requestAnimationFrame(frame);
    return;
  }
  updateCarriedBag();
  rebuildPanel();
  if (paused || !inEye() || underground()) forestRockRoll(0);
  if (inEye()) {
    let dt = Math.min(0.12, (t - stamp) / 1000);
    stamp = t;
    updateMusic();
    if (!paused) endFrame(dt);
    if (t - savedAt > 2000) {
      savedAt = t;
      write();
    }
    requestAnimationFrame(frame);
    return;
  }
  if (woodsAudio && woodsAudio.active) breeze(0);
  updateMusic();
  $('zoom').hidden = !group[0].solved() || wide && net.h.ready && lens.target === -1 && !exteriorReady();
  if (!net.h.ready) {
    lens = { x: 480, z: 1, target: 0 };
    delete net.forge;
  }
  if (wide && net.h.ready)
    $('zoom').textContent =
      lens.target === 0 ? '＋ Machine' : lens.target === -1 ? '＋ Salle' : '← Salle';
  let dt = Math.min(0.25, (t - stamp) / 1000);
  stamp = t;
  let elapsed = dt;
  while (dt > 0 && !paused) {
    let slice = Math.min(0.025, dt);
    step(slice);
    dt -= slice;
  }
  if (!paused && !fly && !grip && !orbit && !group.some((machine) => machine.dragging)) {
    if (net.revealHall && active === 2 && !wide) {
      zoom(true, active, true);
      if (wide) net.revealHall = false;
    } else if (machineTransition && wide) {
      machineTransition.remaining -= elapsed;
      if (machineTransition.remaining <= 0) {
        zoom(false, machineTransition.next, true);
        if (!wide) machineTransition = null;
      }
    } else if (!demo && !net.autonomous && !net.visitedLung && !wide && active < 2 && net.unlocked[active + 1] &&
        !$('dev').open && !group[0].covered) {
      const next = active + 1;
      zoom(true, active, true);
      if (wide) machineTransition = { next, remaining: 3 };
    }
  }
  hullTick(elapsed);
  $('rail').hidden = !!net.awakening?.walk;
  if (orbit || net.awakening?.walk) {
    $('zoom').hidden = true;
  }
  let refresh = dirty || t - painted >= 100;
  for (let i = 0; i < 3; i++) {
    let o = group[i];
    if (dirty || (!paused && (refresh || wide || fly || i == active))) o.paint(t);
    if (refresh) {
      let p = $('mini' + i).getContext('2d');
      p.imageSmoothingEnabled = false;
      p.drawImage(o.cv, 0, 0, 112, 70);
    }
  }
  if ((wide || fly) && (!paused || dirty || fly) && !(fly?.route >= 3)) drawHall(elapsed);
  if (orbit && (!paused || dirty)) drawHull(elapsed);
  if (fly) moveCamera(t);
  if (refresh) {
    rail();
    dirty = false;
    painted = t;
  }
  if (t - savedAt > 2000) {
    savedAt = t;
    write();
  }
  requestAnimationFrame(frame);
}
const field = $('game'),
  fingers = new Map();
let mag = 1,
  tx = 0,
  ty = 0,
  pinch = null,
  waiting = null,
  blockTap = 0;
function adjust(z = 1, a = 0, b = 0) {
  mag = Math.min(4, Math.max(1, z));
  tx = Math.max(field.clientWidth * (1 - mag), Math.min(0, a));
  ty = Math.max(field.clientHeight * (1 - mag), Math.min(0, b));
  for (let canvas of field.querySelectorAll('canvas'))
    canvas.style.transform = mag === 1 ? '' : 'translate(' + tx + 'px,' + ty + 'px) scale(' + mag + ')';
  document.body.classList.toggle('magnified', mag > 1);
  $('fit').textContent = '↺ ' + Math.round(mag * 100) + ' %';
}
function fitGame() {
  adjust();
  document.body.classList.remove('showUnits');
}
function pair() {
  let [a, b] = fingers.values(),
    r = field.getBoundingClientRect();
  return {
    x: (a.clientX + b.clientX) / 2 - r.left - field.clientLeft,
    y: (a.clientY + b.clientY) / 2 - r.top - field.clientTop,
    d: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
  };
}
function sendFirst() {
  if (!waiting) return;
  let { e, timer } = waiting;
  clearTimeout(timer);
  waiting = null;
  if (!paused && !fly && !devMode && !e.target.hidden) e.target.onpointerdown?.(e);
}
function forgetFirst() {
  clearTimeout(waiting?.timer);
  waiting = null;
}
