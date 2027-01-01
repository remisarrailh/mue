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
    const width=document.body.classList.contains('mine-wide')
      ? Math.max(320,Math.round(198*world.clientWidth/Math.max(1,world.clientHeight))) : 320;
    pitResolution(Math.min(6,Math.max(3,Math.ceil(world.clientWidth*devicePixelRatio/width))),width);
    pen.save();
    pen.scale(pitScale, pitScale);
    if (onSilkRoad()) silkFrame(pen, dt);
    else if (behind() && crossing(net.rear)) drawCrossing(pen, net.rear, dt);
    else if (behind()) drawRear(pen, worldClock);
    else if (hero) {
      pen.translate((width-320)/2,0);
      drawPit(pen, worldClock);
    }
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
  const treeShake = hero?.roar > 0 ? (4-hero.roar)*.39 : Infinity;
  const impactAge = Math.min(treeShake, worldClock - (hero?.barrierImpact ?? -99));
  const shaking = s.walk && !orbit?.reduced && impactAge >= 0 && impactAge < .88;
  if (shaking) {
    const shake = (1-smoothHull(impactAge/.88))*18;
    const frame = Math.floor(impactAge*31);
    pen.drawImage(innerCanvas, Math.round(Math.sin(frame*13.4)*shake)-shake,
      Math.round(Math.cos(frame*8.2)*shake*.65)-shake, 960+2*shake, 594+2*shake);
  } else pen.drawImage(innerCanvas, 0, 0, 960, 594);
}

let carriedBagStamp = '';
let selectedTool = null, spongeStroke = null;
const sideInventory = matchMedia(
  '(orientation: landscape) and (any-pointer: coarse) and (min-aspect-ratio: 16/9), ' +
  '(pointer: fine) and (min-width: 1000px) and (min-height: 480px)',
);
const inventoryKinds = ['driver', 'poker', 'tape', 'sponge'];
function toolIcon(kind) {
  const icon = document.createElement('canvas');
  icon.width = icon.height = 38;
  icon.className = 'carriedTool';
  group[2].paintCarriedTool(icon, kind);
  document.body.append(icon);
  return icon;
}
function collectIcon(kind, cv, a, b, height = 198) {
  const from = cv.getBoundingClientRect();
  const to = $('carriedTools').getBoundingClientRect();
  const icon = toolIcon(kind);
  const slot = inventoryKinds.indexOf(kind) + .5;
  const vertical = sideInventory.matches;
  icon.style.left = to.left + (vertical ? to.width / 2 : slot * to.height) + 'px';
  icon.style.top = to.top + (vertical ? slot * to.width : to.height / 2) + 'px';
  icon.animate([
    {left: from.left + a * from.width / cv.width + 'px', top: from.top + b * from.height / height + 'px'},
    {filter: 'drop-shadow(0 0 10px #ffc86a)', offset: .8},
    {opacity: 0}
  ], {duration: 580, easing: 'ease-out'}).onfinish = () => icon.remove();
}
function selectTool(e) {
  if (e.button || paused || fly || devMode || spongeStroke) return;
  const bounds = e.currentTarget.getBoundingClientRect();
  const slot = sideInventory.matches
    ? (e.clientY - bounds.top) / bounds.width
    : (e.clientX - bounds.left) / bounds.height;
  const kind = inventoryKinds[Math.floor(slot)];
  const owned = kind === 'sponge' ? net.forge?.nerve?.clothTaken : net.tools[kind];
  selectedTool = owned && selectedTool !== kind ? kind : null;
  clank(selectedTool ? 230 : 130, .12);
  updateCarriedBag();
}
let lastToolError = -Infinity;
function rejectTool(e) {
  const now = performance.now();
  const touch = e.pointerType === 'touch';
  const mark = document.createElement('canvas');
  mark.id = 'toolError';
  mark.width = mark.height = 21;
  mark.className = 'carriedTool';
  mark.setAttribute('aria-hidden', 'true');
  mark.style.left = Math.max(30, Math.min(innerWidth - 30, e.clientX)) + 'px';
  mark.style.top = Math.max(32, Math.min(innerHeight - 32, e.clientY - (touch ? 48 : 0))) + 'px';
  const ctx = mark.getContext('2d');
  for (const [radius, color] of [[4, '#170c13'], [3, '#991f2c'], [2, '#ff463a'], [1, '#ffdfaf']]) {
    ctx.fillStyle = color;
    for (let i = -6; i <= 6; i++) for (const side of [-1, 1])
      ctx.fillRect(10 + i - radius, 10 + side * i - radius, 2 * radius + 1, 2 * radius + 1);
  }
  $('toolError')?.remove();
  document.body.append(mark);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  mark.animate({
    transform: [.55, 1.16, 1, 1, 1].map(s => 'translate(-50%, -50%) scale(' + (still ? 1 : s) + ')'),
    opacity: [1, 1, 1, 1, 0],
    offset: [0, .13, .24, .65, 1]
  }, {duration: 580}).onfinish = () => mark.remove();
  if (!sound || !window.AudioContext || now - lastToolError < 180) return;
  lastToolError = now;
  fxAudio ??= new AudioContext();
  if (fxAudio.state === 'suspended') fxAudio.resume();
  const start = fxAudio.currentTime;
  for (const [freq, delay, length] of [[310, 0, .09], [185, .095, .16]]) {
    const osc = fxAudio.createOscillator(), gain = fxAudio.createGain(), t = start + delay;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * .8, t + length);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(.085, t + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, t + length);
    osc.connect(gain).connect(soundOutput(fxAudio));
    osc.start(t);
    osc.stop(t + length);
  }
}
function useRoomTool(e) {
  if (!selectedTool || lens.anim || inEye()) return false;
  if (lens.target === 2 && selectedTool !== 'sponge') return releaseSpineLeg(e, selectedTool);
  if (lens.target !== 3) return false;
  if (selectedTool === 'driver') return turnEyeScrew(e);
  if (selectedTool !== 'sponge' || limbs().glassClean || spongeStroke) return false;
  const [a,b] = pointerHall(e);
  if (Math.hypot(a-eyeGlass.x,b-eyeGlass.y) > 165) return false;
  world.setPointerCapture(e.pointerId);
  spongeStroke = {id:e.pointerId, icon:toolIcon('sponge')};
  moveSponge(e);
  return true;
}
function moveSponge(e) {
  if (spongeStroke?.id !== e.pointerId) return;
  spongeStroke.icon.style.left = e.clientX + 'px';
  spongeStroke.icon.style.top = e.clientY + 'px';
  wipeEyeGlass(e, spongeStroke);
}
function finishSponge(e) {
  if (spongeStroke?.id !== e.pointerId) return;
  stopSpongeRub(spongeStroke);
  spongeStroke.icon.remove();
  spongeStroke = null;
  if (limbs().glassClean) selectedTool = null;
}
world.addEventListener('pointermove', moveSponge);
for (const type of ['pointerup','pointercancel','lostpointercapture'])
  world.addEventListener(type, finishSponge);
function updateCarriedBag() {
  const bar = $('carriedBag');
  bar.hidden = !!orbit;
  if (bar.hidden) return;
  const panel = $('carriedTools');
  const sponge = !!net.forge?.nerve?.clothTaken;
  const owned = {...net.tools, sponge};
  if (!owned[selectedTool]) selectedTool = null;
  const vertical = sideInventory.matches;
  const stamp = inventoryKinds.map(kind => !!owned[kind]).join('/') + selectedTool + vertical;
  if (stamp === carriedBagStamp) return;
  carriedBagStamp = stamp;
  const length = (sponge ? 4 : 3) * 44;
  panel.width = vertical ? 44 : length;
  panel.height = vertical ? length : 44;
  group[2].paintInventory(panel, owned, vertical);
  const labels = ['Tournevis', 'Lime', 'Scotch', 'Éponge'];
  panel.setAttribute('aria-label', labels.filter((_, i) => owned[inventoryKinds[i]]).join(', ') || 'Inventaire vide');
}

let overviewTime = 0;
let solvedView = null, solvedViewTime = 0;
function frame(t) {
  updateCarriedBag();
  fitMineViewIII();
  const quiet = paused || document.hidden || $('gameMenu').open || portraitGate.open;
  updateMineScoreIII(quiet);
  updateRearMusic(quiet);
  if ($('gameMenu').open || portraitGate.open) {
    if (woodsAudio?.active) breeze(0);
    forestRockRoll(0);
    stamp = t;
    requestAnimationFrame(frame);
    return;
  }
  fitHull();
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
  const zoomHint = $('zoomGesture');
  const overview = wide && lens.target <= 0 && mag <= 1.035 && !orbit;
  const busy = paused || fly || grip || orbit || devMode || lens.anim || lens.spongeFollow ||
    fingers.size > 0 || group.some(machine => machine.dragging);
  const centralPuzzle = wide && lens.target === 0 && net.autonomous && !net.h.controlsSolved;
  if (!overview || centralPuzzle || busy) overviewTime = 0;
  else if (!busy) overviewTime += elapsed;
  const solved = canLeaveSolvedPuzzle();
  const remindZoomIn = overview && !solved && overviewTime >= 7 && overviewTime < 10.8;
  const viewKey = solved ? (wide ? 'room' + lens.target : 'machine' + active) : null;
  if (viewKey !== solvedView || busy) {
    solvedView = viewKey;
    solvedViewTime = 0;
  }
  if (viewKey && !busy) solvedViewTime += elapsed;
  const showZoomOut = !busy && solved && (overview ? solvedViewTime >= 1.5 && solvedViewTime % 12 < 5.3 :
    solvedViewTime >= 5 && solvedViewTime < 8.8);
  const direction = remindZoomIn && !showZoomOut ? 'in' : 'out';
  if (zoomHint.dataset.direction !== direction) {
    zoomHint.dataset.direction = direction;
    zoomHint.setAttribute('aria-label', direction === 'in'
      ? 'Zoomer avec la molette vers le haut ou en écartant deux doigts'
      : 'Dézoomer avec la molette vers le bas ou en rapprochant deux doigts');
  }
  zoomHint.hidden = busy || (!showZoomOut && !remindZoomIn);
  hullTick();
  $('rail').hidden = !!net.awakening?.walk;
  if (orbit || net.awakening?.walk) {
    $('zoom').hidden = true;
  }
  const exterior = orbit && orbit.mode !== 'pull';
  // La caméra et les gestes restent à la fréquence de l'écran. Ne repeindre
  // les machines que pour rafraîchir la texture de la façade visible.
  const frontFrame = !exterior || (Math.cos(orbit.a) > -.2 &&
    t - (orbit.frontAt ?? -Infinity) >= (mobileScreen.matches ? 150 : 66));
  let refresh = dirty || t - painted >= 100;
  for (let i = 0; i < 3; i++) {
    let o = group[i];
    if (frontFrame && (dirty || (!paused && (refresh || wide || fly || i == active)))) o.paint(t);
    if (refresh) {
      let p = $('mini' + i).getContext('2d');
      p.imageSmoothingEnabled = false;
      p.drawImage(o.cv, 0, 0, 112, 70);
    }
  }
  if (exterior && !paused) {
    if (frontFrame) {
      drawHall(elapsed,hullFrontPen);
      orbit.frontDirty = true;
      orbit.frontAt = t;
    } else roomTime += elapsed;
  } else if (!exterior && (wide || fly) && (!paused || dirty || fly) && !(fly?.route >= 3)) drawHall(elapsed);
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
