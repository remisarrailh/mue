function endFrame(dt) {
  let s = ending();
  worldClock += dt;
  if (!loose(0) && !underground()) {
    roomTime += dt;
    for (let d = dt; d > 0; d -= 0.025) step(Math.min(0.025, d));
  }
  if (!loose(2)) $('echo').textContent = number(net.credit) + ' échos';
  if (!innerCanvas) {
    innerCanvas = document.createElement('canvas');
    innerCanvas.width = 320;
    innerCanvas.height = 198;
  }
  let g = innerCanvas.getContext('2d');
  if (night) {
    night += dt;
    if (night > 3.1 && !s.walk) {
      s.walk = true;
      clearHands();
      write();
    }
    if (night > 5.4) night = 0;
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
  breeze(night ? hullUnit((night - 2.45) / 1.6) : Number(s.walk));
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
    if (loose(2))
      for (let i = 0; i < 70; i++) {
        let x = (i * 157) % 320,
          y = 198 - ((i * 97 + worldClock * (15 + (i % 26))) % 200);
        g.fillStyle = i % 3 ? '#bd895a' : '#ffe6ad';
        g.fillRect(x, y, 2, 2);
      }
    // Keep moving plugs in front of the iris and the cables behind it.
    harness(g, worldClock);
  }
  if (night) {
    let open = night < 3.1 ? 1 - smoothHull(night / 1.68) : smoothHull((night - 3.1) / 2.28);
    g.fillStyle = '#030406';
    for (let x = 0; x < 320; x++) {
      let h = Math.ceil((1 - open) * (100 + 42 * ((x - 160) / 160) ** 2));
      g.fillRect(x, 0, 1, h);
      g.fillRect(x, 198 - h, 1, h);
    }
  }
  pen.imageSmoothingEnabled = false;
  pen.drawImage(innerCanvas, 0, 0, 960, 594);
}

function frame(t) {
  rebuildPanel();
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
  $('zoom').hidden = wide && net.h.ready && lens.target === -1 && !exteriorReady();
  if (!net.h.ready) {
    lens = { x: 480, z: 1, target: 0 };
    delete net.forge;
  }
  $('pan').hidden = !wide || !net.h.ready;
  $('pan').textContent = lens.target === -1 ? (exteriorReady() ? '− Vue 3D' : '＋ Salle') : '− Ensemble';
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
  hullTick(elapsed);
  $('units').hidden = !!net.awakening?.walk;
  if (orbit || net.awakening?.walk) {
    $('pan').hidden = true;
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
