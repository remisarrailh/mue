function touchGame(e) {
  if (e.pointerType !== 'touch' || e.target.tagName !== 'CANVAS') return;
  let id = e.pointerId;
  if (e.type === 'pointerdown') {
    e.stopPropagation();
    if (document.body.classList.contains('showUnits')) {
      fitGame();
      blockTap = performance.now() + 400;
      return;
    }
    if (paused || fly || devMode) return;
    fingers.set(id, e);
    if (fingers.size === 1 && !pinch) {
      blockTap = 0;
      waiting = { e, timer: setTimeout(sendFirst, 115) };
    } else if (fingers.size === 2) {
      forgetFirst();
      current().release();
      grip = null;
      pinch = { ...pair(), mag, tx, ty };
      if (wide && mag === 1 && !lens.anim) {
        const [a, b] = fingers.values();
        const point = { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 };
        if (lens.target === -1) pinch.room = zoneAt(...pointerHall(point));
        if (lens.target === 0) pinch.machine = which(point);
      }
    }
    return;
  }
  if (!fingers.has(id)) return;
  fingers.set(id, e);
  if (pinch) {
    e.stopPropagation();
    e.preventDefault();
    blockTap = performance.now() + 450;
    if (e.type === 'pointermove' && fingers.size === 2) {
      let m = pair(),
        z = Math.min(4, Math.max(1, (pinch.mag * m.d) / pinch.d));
      if (pinch.mag <= 1.035 && pinch.d - m.d > 32 && m.d < pinch.d * 0.73)
        pinch.out = true;
      if (m.d > pinch.d * 0.86) pinch.out = false;
      adjust(
        z,
        m.x - ((pinch.x - pinch.tx) * z) / pinch.mag,
        m.y - ((pinch.y - pinch.ty) * z) / pinch.mag,
      );
    }
    if (e.type !== 'pointermove') {
      fingers.delete(id);
      if (e.type === 'pointercancel') pinch.out = false;
      if (!fingers.size) {
        const { out, room, machine } = pinch;
        const enter = mag >= 1.32 && e.type !== 'pointercancel';
        pinch = null;
        if (mag < 1.035) adjust();
        if (out && mag === 1 && (!wide || lens.target !== -1 || exteriorReady())) {
          if (wide) stepOut();
          else zoom(true);
        }
        else if (enter && room >= 0) look(room);
        else if (enter && machine >= 0) zoom(false, machine);
      } else if (fingers.size === 2) pinch = { ...pair(), mag, tx, ty };
    }
    return;
  }
  if (e.type === 'pointermove') {
    if (waiting && Math.hypot(e.clientX - waiting.e.clientX, e.clientY - waiting.e.clientY) < 4) {
      e.stopPropagation();
      return;
    }
    sendFirst();
  } else {
    fingers.delete(id);
    if (e.type === 'pointercancel') forgetFirst();
    else sendFirst();
  }
}
for (let kind of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'])
  field.addEventListener(kind, touchGame, { capture: true, passive: false });
field.addEventListener(
  'click',
  (e) => {
    if (performance.now() < blockTap && e.target.tagName === 'CANVAS') {
      e.stopPropagation();
      e.preventDefault();
    }
  },
  true,
);
function interruptTouch() {
  orbit?.points.clear();
  if (orbit) {
    orbit.tool = orbit.touchSwitch = orbit.lightPointer = null;
  }
  clearHands();
  forgetFirst();
  fingers.clear();
  pinch = null;
  grip = null;
  if (group) current()?.release();
}
window.addEventListener('blur', interruptTouch);
window.addEventListener('resize', () => {
  interruptTouch();
  fitGame();
});
function fullState() {
  return document.fullscreenElement || document.webkitFullscreenElement;
}
const mobileScreen = matchMedia('(any-pointer: coarse)');
const portraitPhone = matchMedia('(pointer: coarse) and (hover: none) and (orientation: portrait)');
const portraitGate = $('portraitGate');
function syncPortraitGate() {
  if (portraitPhone.matches && !portraitGate.open) {
    interruptTouch();
    portraitGate.showModal();
  } else if (!portraitPhone.matches && portraitGate.open) {
    portraitGate.close();
  }
}
portraitGate.addEventListener('cancel', e => e.preventDefault());
portraitPhone.addEventListener('change', syncPortraitGate);
syncPortraitGate();
const installedGame = matchMedia('(display-mode: standalone), (display-mode: fullscreen)');
const immersive = () => !!fullState() || installedGame.matches || !!navigator.standalone;
let wakeToken, requestingWake = false;
async function syncWake() {
  const needed = () => mobileScreen.matches && immersive() && !document.hidden;
  if (!needed()) {
    const old = wakeToken;
    wakeToken = null;
    await old?.release().catch(() => {});
  } else if (navigator.wakeLock && !wakeToken && !requestingWake) {
    requestingWake = true;
    try {
      const token = await navigator.wakeLock.request('screen');
      token.addEventListener('release', () => { if (wakeToken === token) wakeToken = null; });
      if (needed()) wakeToken = token;
      else await token.release();
    } catch {} finally { requestingWake = false; }
  }
}
function haptic(pattern = 18) {
  if (mobileScreen.matches && !document.hidden && !booting && navigator.vibrate)
    navigator.vibrate(pattern);
}
document.addEventListener('visibilitychange', syncWake);
installedGame.addEventListener('change', fullLabel);
$('fullTip').hidden = !mobileScreen.matches || immersive();
setTimeout(() => { $('fullTip').hidden = true; }, 7000);
document.addEventListener('pointerdown', e => {
  if (!$('fullTip').contains(e.target)) $('fullTip').hidden = true;
}, true);
syncWake();
function fullLabel() {
  if (immersive()) $('fullTip').hidden = true;
  syncWake();
  fitGame();
  $('full').textContent = fullState() ? '↙ Quitter' : '⛶ Plein écran';
}
async function fullGame(fromPortrait = false) {
  $('fullTip').hidden = true;
  const root = document.documentElement;
  try {
    if (fullState() && !fromPortrait) {
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      return;
    }
    if (!immersive())
      await (root.requestFullscreen || root.webkitRequestFullscreen).call(root, { navigationUI: 'hide' });
    try {
      await screen.orientation.lock('landscape');
    } catch {
      if (fromPortrait && portraitPhone.matches) alert('Tourne ton téléphone en paysage pour jouer.');
    }
  } catch {
    $('full').textContent = 'Mode paysage';
    alert(
      'Tourne ton téléphone en paysage. Si le navigateur refuse le plein écran, ajoute La Mue à ton écran d’accueil puis ouvre-la depuis son icône.',
    );
  }
}
for (let type of ['fullscreenchange', 'webkitfullscreenchange'])
  document.addEventListener(type, fullLabel);
