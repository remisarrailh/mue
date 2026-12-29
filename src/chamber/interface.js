const fragments = ['pause', 'volumeControl', 'melodyToggle', 'devKey'],
  sockets = [2, 3, 1, 0];
const inEye = () => orbit?.mode === 'inside';
const ending = () => (net.awakening ??= { cut: 0, fitted: 0, walk: false, x: 58, seeds: 0 });
const loose = (i) => !!(ending().cut & (1 << i));
const fitted = (i) => !!(ending().fitted & (1 << i));
const port = (i) => [i % 2 ? 238 : 82, i < 2 ? 32 : 166];
const gate = (i) => [i % 2 ? 229 : 91, i < 2 ? 74 : 124];
const tray = (i) => [i % 2 ? 291 : 29, i < 2 ? 48 : 150];
let heldPart,
  drops = [],
  jam,
  night = 0,
  worldClock = 0,
  lastUI = '',
  forestKeys = new Set(),
  pads = new Map(),
  hero;
function clearHands() {
  digHand = null;
  heldPart = null;
  forestKeys.clear();
  pads.clear();
  rearTouches.clear();
  station = null;
}
function rebuildPanel() {
  if (pitScale && !(inEye() && underground())) pitResolution(0);
  let inside = inEye(),
    s = net.awakening,
    walking = inside && s?.walk;
  let key = [inside, s?.cut, walking, !!night].join();
  if (lastUI === key) return;
  lastUI = key;
  fragments.forEach((name, i) => {
    let el = $(name),
      off = inside && !walking && loose(i);
    el.style.visibility = off ? 'hidden' : '';
    el.inert = off;
  });
  const wasWalking=document.body.classList.contains('grove');
  document.body.classList.toggle('grove', !!walking);
  if(wasWalking!==!!walking)fitGame();
  document.body.classList.toggle('closing', inside && !!night && !walking);
  group.forEach((m) => m.setSound(sound && !inside));
  if (!inside) {
    clearHands();
    drops = [];
    night = 0;
    hero = null;
  }
}
function detach(i) {
  let s = ending();
  if (i < 4) {
    let node = $(fragments[i]),
      r = node.getBoundingClientRect(),
      b = world.getBoundingClientRect();
    drops[i] = {
      x: Math.min(310, Math.max(10, (320 * (r.left + r.width / 2 - b.left)) / b.width)),
      y: Math.min(190, Math.max(6, (198 * (r.top + r.height / 2 - b.top)) / b.height)),
      t: worldClock,
    };
    if (node.animate && r.width && !orbit.reduced) {
      let ghost = node.cloneNode(true),
        [x, y] = tray(i);
      ghost.removeAttribute('id');
      ghost.inert = true;
      Object.assign(ghost.style, {
        position: 'fixed',
        margin: 0,
        top: r.top + 'px',
        left: r.left + 'px',
        width: r.width + 'px',
        height: r.height + 'px',
        zIndex: 12,
        pointerEvents: 'none',
        background: '#312225',
        color: '#ffdc98',
        border: '2px solid #ae754b',
      });
      document.body.append(ghost);
      let dx = b.left + (x * b.width) / 320 - r.left - r.width / 2,
        dy = b.top + (y * b.height) / 198 - r.top - r.height / 2;
      let anim = ghost.animate(
        [
          { transform: 'none' },
          { transform: 'translate(' + dx * 0.45 + 'px,' + (dy * 0.4 - 32) + 'px) rotate(24deg)' },
          { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(-8deg) scale(.6)', opacity: 0 },
        ],
        { duration: 540, easing: 'ease-in' },
      );
      anim.onfinish = () => ghost.remove();
    }
  }
  s.cut |= 1 << i;
  clank(89, 0.42);
  clank(295, 0.18);
  if (s.cut === 255) {
    night = 0.001;
    clank(53, 2.1);
  }
  write();
}
function eyeControl(e, x, y) {
  if (ending().walk) {
    walkInput(e, x, y);
    return;
  }
  if (night) return;
  const near = ([a, b], r) => Math.hypot(x - a, y - b) < r;
  if (e.type === 'pointerdown' && !heldPart) {
    world.setPointerCapture(e.pointerId);
    for (let i = 0; i < 4; i++) {
      let part = sockets[i];
      if (loose(i) && !fitted(i) && near(tray(i), 22)) heldPart = { key: i };
      if (!loose(i) && near(port(i), 21)) heldPart = { wire: i };
      if (!loose(i + 4) && near(gate(i), 20)) {
        if (fitted(part)) heldPart = { wire: i + 4 };
        else {
          jam = { i, t: worldClock };
          clank(63, 0.3);
        }
      }
    }
    if (heldPart) Object.assign(heldPart, { x, y, a: x, b: y, id: e.pointerId });
  }
  let h = heldPart;
  if (!h || h.id !== e.pointerId) return;
  h.x = x;
  h.y = y;
  if (e.type === 'pointercancel') {
    heldPart = null;
    return;
  }
  if (h.wire != null) {
    let i = h.wire % 4;
    let travel = (x - h.a) * (i % 2 ? 1 : -1);
    h.pull = Math.max(0, Math.min(1, travel / 32));
    if (h.pull >= 1) {
      heldPart = null;
      detach(h.wire);
      return;
    }
  }
  if (e.type === 'pointerup') {
    if (h.key != null) {
      let i = sockets.indexOf(h.key);
      if (near(gate(i), 24)) {
        ending().fitted |= 1 << h.key;
        clank(375, 0.45);
        write();
      } else {
        clank(72, 0.24);
        drops[h.key] = { x, y, t: worldClock };
      }
    }
    heldPart = null;
  }
}
function harness(g, t) {
  let ink = '#0b080f',
    brass = '#bd8452',
    bone = '#ffe4aa',
    sea = '#58b7ae';
  function r(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function icon(i, x, y, c) {
    if (i === 0) {
      r(x - 5, y - 6, 3, 12, c);
      r(x + 2, y - 6, 3, 12, c);
    }
    if (i === 1) {
      r(x - 4, y - 6, 10, 3, c);
      for (let a of [-4, 4]) {
        r(x + a, y - 5, 2, 10, c);
        r(x + a - 3, y + 3, 5, 4, c);
      }
    }
    if (i === 2) {
      for (let k = -1; k <= 1; k++) r(x - 6, y + k * 5, 12, 2, c);
    }
    if (i === 3) {
      for (let a of [-1, 1]) for (let k = -4; k <= 4; k++) r(x + a * (7 - Math.abs(k)), y + k, 2, 2, c);
    }
  }
  function tile(i, x, y) {
    r(x - 17, y - 11, 34, 24, ink);
    r(x - 15, y - 10, 30, 20, brass);
    r(x - 14, y - 8, 28, 16, '#3f2a28');
    r(x - 13, y - 8, 26, 1, bone);
    icon(i, x, y, bone);
  }
  for (let i = 0; i < 8; i++) {
    let j = i % 4,
      sign = j % 2 ? 1 : -1,
      top = j < 2 ? -1 : 1,
      [a, b] = i < 4 ? port(j) : gate(j),
      key = sockets[j];
    let closed = i >= 4 && !fitted(key),
      cut = loose(i),
      h = heldPart?.wire === i ? heldPart.pull || 0 : 0;
    let X = a + sign * (cut ? 32 : h * 30),
      Y = b + (cut ? Math.sin(t * 2 + i) * 3 : 0);
    let color = i < 4 ? brass : sea;
    for (let k = 84; k >= 0; k--) {
      let u = k / 84,
        x = 160 + (a - 160) * u,
        y = 99 + (b - 99) * u + top * 6 * Math.sin(u * 3.14);
      if (Math.hypot(x - 160, y - 99) < 37) continue;
      r(x - 3, y - 3, 7, 7, cut ? '#453338' : i < 4 ? '#a14635' : '#28565a');
      if (!cut) r(x - 2, y - 3, 4, 2, (k - Math.floor(t * 40)) % 31 === 0 ? bone : color);
    }
    r(a - 10, b - 12, 20, 24, ink);
    r(a - 8, b - 10, 16, 20, '#554449');
    r(a - 5, b - 7, 10, 14, ink);
    if (cut) {
      for (let k = 0; k < 7; k++)
        r(a + sign * (k * 2), b + Math.sin(k * 5 + t) * 3, 1, 1, k % 2 ? brass : bone);
    }
    let end = sign === 1 ? 320 : 0;
    for (let k = 0; k < 52; k++) {
      let u = k / 51,
        x = X + (end - X) * u,
        y = Y + Math.sin(Math.PI * u) * (cut ? 12 : 5);
      r(x - 2, y - 2, 5, 5, '#644442');
      r(x - 2, y - 2, 5, 1, brass);
    }
    if (closed) {
      let shake = jam?.i === j && worldClock - jam.t < 0.3 ? Math.sin(worldClock * 60) * 2 : 0;
      r(a - 18 + shake, b - 13, 36, 26, ink);
      r(a - 16 + shake, b - 11, 32, 22, '#674b43');
      r(a - 14 + shake, b - 9, 28, 18, ink);
      icon(key, a + shake, b, loose(key) ? bone : '#997763');
    } else {
      r(X - 11, Y - 10, 22, 20, ink);
      r(X - 9, Y - 8, 18, 16, cut ? '#524344' : color);
      for (let k = -1; k <= 1; k++) r(X + k * 5 - 1, Y - 7, 2, 14, ink);
      if (!cut)
        for (let k = -4; k <= 4; k++)
          r(X + sign * (15 - Math.abs(k) + Math.floor(Math.sin(worldClock * 4) * 2)), Y + k, 2, 1, bone);
      if (i >= 4) icon(key, a, b + 17, brass);
    }
  }
  for (let i = 0; i < 4; i++)
    if (loose(i) && !fitted(i)) {
      let [x, y] = tray(i),
        drop = drops[i];
      if (heldPart?.key === i) continue;
      else if (drop) {
        let k = hullUnit((worldClock - drop.t) / 0.49);
        x = drop.x + (x - drop.x) * k;
        y = drop.y + (y - drop.y) * k * k - 12 * Math.sin(k * Math.PI);
      }
      tile(i, x, y);
    }
  if (heldPart?.key != null) tile(heldPart.key, heldPart.x, heldPart.y);
}
