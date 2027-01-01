const $ = (id) => document.getElementById(id),
  copy = structuredClone,
  storeKey = 'lamue.collecteur.v1',
  buildKey = 'lamue.alpha.build',
  gameVersion = document.querySelector('meta[name="mue-build"]').content,
  demo = [
    '#boyau',
    '#chenille', '#tribus', '#bataille', '#bataille-orso', '#bataille-silo', '#bataille-iri', '#conseil', '#oasis', '#phares', '#crise', '#pistes', '#fresque', '#naissance',
    '#envol',
    '#revers', '#fusil',
    '#forage', '#electronique', '#foreuse', '#pwm', '#reservoir', '#mine', '#terre', '#atelier', '#profondeurs', '#lanterne', '#four', '#noir', '#hache', '#corde', '#pioche-amelioree',
    '#foret', '#reveil-arbre',
    '#eveil', '#ouverture',
    '#tendons',
    '#volume',
    '#oeil-3d', '#transition-3d',
    '#oeil', '#oeil-eteint',
    '#main',
    '#organes',
    '#colonne',
    '#colonne-chute',
    '#convoyeur',
    '#machine2',
    '#machine3',
    '#dezoom-central',
    '#tuto-dezoom',
    '#dosage',
    '#matrice',
    '#yeux',
    '#demo',
    '#seuil',
    '#tiroir',
    '#eau',
    '#auto',
  ].includes(location.hash);
// Test links have independent slots. Never load the campaign as a demo fallback.
// Preserve the original song-puzzle demo separately from the physical traversal.
const slot = demo ? storeKey + location.hash + (location.hash === '#chenille' ? '.v2' : '') : storeKey;
let booting = true,
  restoredView;
function rememberWalker() {
  if (!inEye() || !hero || !ending().walk || underground()) return;
  const { x, y, vy, face, ground, ride, coyote, sleep } = hero;
  ending().walker = { x, y, vy, face, ground, ride, coyote, sleep };
}
let active = 0,
  paused = false,
  sound = readSoundVolume() > 0,
  devMode = false,
  net,
  group,
  stamp = 0,
  painted = 0,
  savedAt = 0,
  dirty = true,
  devWasPaused = false,
  announce = '',
  until = 0;
const defaults = [6, 4, 24, 18, 30, 22, 2.24, 1200, 32, 2, 12, 3, 3, 3];
const names = ['I · Contrepression', 'II · La Goupille', 'III · Second souffle'],
  number = (v) => (v >= 1e6 ? v.toExponential(2) : Math.floor(v).toLocaleString('fr-FR')),
  dec = (n) => (n > 9999 ? number(n) : String(+n.toFixed(1))),
  power = (i) => 2 ** net.rank[i],
  limit = (i) => net.params[i - 1] * power(i),
  buffer = () => net.params[2] * power(2),
  price = (i) => Math.ceil(net.params[i + 3] * net.params[6] ** net.rank[i]),
  goal = () => net.params[7] * 4 ** net.moult;
function factoryNet() {
  return {
    h: manifold(),
    tools: { driver: false, tape: false, poker: false },
    params: copy(defaults),
    credit: 0,
    sum: 0,
    rank: [0, 0, 0],
    unlocked: [true, false, false],
    stock: 0,
    serum: 0,
    input: 0,
    use: 0,
    digest: 0,
    beat: 0,
    flash: 0,
    autonomous: false,
    moult: 0,
    age: 0,
  };
}
function message(t, sec = 5) {
  announce = t;
  until = performance.now() + sec * 1000;
}
function current() {
  return group[active];
}
const siegeTests=['#bataille','#bataille-orso','#bataille-silo','#bataille-iri'];
const siegeDemo=siegeTests.includes(location.hash);
function write() {
  if(siegeDemo)return;
  if (booting || !group || group.some((o) => o.dragging)) return;
  if (location.hash === '#fusil' || labDemoIII() || location.hash === '#terre' || location.hash === '#profondeurs' || location.hash === '#lanterne' || location.hash === '#four' || location.hash === '#noir' || location.hash === '#pioche-amelioree' || location.hash === '#corde' || location.hash === '#hache' || location.hash === '#atelier' || location.hash === '#reveil-arbre' || (demo && !net.awakening?.walk)) return;
  rememberWalker();
  const view =
    orbit?.mode === 'free'
      ? [orbit.a, orbit.b, orbit.z]
      : orbit?.mode === 'leaveScreen'
        ? tunnelView
        : null;
  try {
    // An older tab must not overwrite progress after an update.
    if (localStorage.getItem(buildKey) !== gameVersion) return;
    localStorage.setItem(
      slot,
      JSON.stringify({ version: gameVersion, view, active, net, states: group.map((o) => o.stash), sound }),
    );
  } catch {
    message('Sauvegarde locale indisponible.');
  }
}
function resume() {
  if(siegeDemo)return;
  try {
    if (localStorage.getItem(buildKey) !== gameVersion) {
      // Only campaign and chapter saves belong to this alpha reset.
      for (const key of Object.keys(localStorage)) {
        if (key === storeKey || key.startsWith(storeKey + '#') ||
            key === 'lamue.salle.v1' || key === 'lamue.chain.v1')
          localStorage.removeItem(key);
      }
      localStorage.setItem(buildKey, gameVersion);
      return;
    }
    const raw = localStorage.getItem(slot);
    if (!raw) return;
    const v = JSON.parse(raw);
    if (v?.version !== gameVersion) {
      localStorage.removeItem(slot);
      return;
    }
    if (
      !v?.states ||
      v.states.length !== 3 ||
      !v.net?.rank ||
      !v.states.every((z, i) => group[i].valid(z.c) && z.s)
    )
      return;
    v.states.forEach((data, i) => group[i].load(data));
    net = v.net;
    net.h ??= manifold();
    net.params = defaults.map((val, i) => net.params?.[i] ?? val);
    active = v.active;
    if (v.view?.length === 3 && v.view.every(Number.isFinite)) restoredView = v.view;
    if (group[0].mode === 'lost') {
      active = 0;
      group[0].reset();
    }
    return true;
  } catch {
    message('Impossible de reprendre cette sauvegarde.');
  }
}
const roomInputs = new WeakMap();
const soundOutputs = new Map();
let soundVolume = readSoundVolume();
function readSoundVolume() {
  try {
    const saved = localStorage.getItem('lamue.volume');
    if (saved !== null && /^\d+$/.test(saved)) return Math.min(100, Number(saved));
  } catch {}
  return 100;
}
function soundOutput(context) {
  if (!soundOutputs.has(context)) {
    const output = context.createGain();
    output.gain.value = soundVolume / 100;
    output.connect(context.destination);
    soundOutputs.set(context, output);
    if (context === fxAudio) roomInputs.set(context, caveRoom(context, output));
  }
  return roomInputs.get(context) || soundOutputs.get(context);
}
function setSoundVolume(value) {
  soundVolume = Math.max(0, Math.min(100, Number(value)));
  sound = soundVolume > 0;
  for (const [context, output] of soundOutputs)
    output.gain.setTargetAtTime(soundVolume / 100, context.currentTime, 0.025);
  if (glassBus) glassBus.gain.value = sound ? 1 : 0;
  group.forEach((machine) => machine.setSound(sound && !inEye()));
  if (sound) wakeMusic();
  updateMusic();
  updateVolumeControl();
  try {
    localStorage.setItem('lamue.volume', String(soundVolume));
  } catch {}
}
function updateVolumeControl() {
  $('volume').value = soundVolume;
  $('volumeValue').textContent = soundVolume + ' %';
}
function select(i) {
  if (fly) return;
  if (wide) {
    zoom(false, i);
    return;
  }
  if (paused || !net.unlocked[i] || group.some((o) => o.dragging)) return;
  fitGame();
  current().dismiss();
  active = i;
  if (i === 2) net.visitedLung = true;
  document.activeElement?.blur();
  group.forEach((o, j) => {
    o.release();
    o.cv.hidden = i != j;
    o.setSound(sound);
  });
  current().activate();
  dirty = true;
  write();
}
function buy(i) {
  if (paused || !net.autonomous || net.credit < price(i) || group.some((o) => o.dragging)) return;
  net.credit -= price(i);
  net.rank[i]++;
  current().activate();
  current().ding();
  message(
    names[i] +
      ' · ' +
      ['Puissance', 'Capacité de distillation', 'Capacité respiratoire'][i] +
      ' ×' +
      number(power(i)),
    3,
  );
  write();
  dirty = true;
}
function pauseNet() {
  clearHands();
  if (woodsAudio) breeze(0);
  if (fly) return;
  if (devMode) return;
  document.body.classList.remove('showUnits');
  paused = !paused;
  current().release();
  $('over').hidden = !paused;
  if (paused) {
    $('over').innerHTML =
      '<h1>Suspension</h1><p>Toute la chaîne est en pause.</p><button onclick="pauseNet()">Reprendre</button>';
    write();
  } else current().activate();
  dirty = true;
}
function askReset() {
  if (fly || paused) return;
  paused = true;
  current().release();
  $('over').hidden = false;
  $('over').innerHTML =
    '<h1>Recommencer ?</h1><p>La progression de cette partie sera effacée dans tous les mondes.</p><button onclick="pauseNet()">Annuler</button><button onclick="restartAll()">Nouvelle chaîne</button>';
}
function restartAll() {
  localStorage.removeItem(slot);
  // Empêche les événements de fermeture de réécrire la sauvegarde supprimée.
  booting = true;
  location.reload();
}
function reset() {
  current().reset();
  dirty = true;
  write();
}
let menuWasPaused;
function openMenu() {
  if (fly || devMode || booting) return;
  clearHands();
  current().release();
  if (woodsAudio) breeze(0);
  menuWasPaused = paused;
  paused = true;
  updateMusic();
  group.forEach(machine => machine.setSound(false));
  $('gameMenu').showModal();
}
function closeMenu() {
  if (!$('gameMenu').open) return;
  $('gameMenu').close();
  paused = menuWasPaused;
  group.forEach(machine => machine.setSound(sound && !inEye()));
  updateMusic();
  $('menuKey').blur();
  dirty = true;
}
// Close before the chosen command opens its own panel or changes the view.
$('gameMenu').addEventListener('click', (e) => {
  if (e.target.closest('button')) closeMenu();
}, true);
for (const panel of [$('gameMenu'), $('dev')]) {
  const dismiss = panel.id === 'dev' ? hideDev : closeMenu;
  panel.oncancel = (e) => {
    e.preventDefault();
    dismiss();
  };
  panel.addEventListener('click', (e) => {
    if (e.target !== panel) return;
    const r = panel.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dismiss();
  });
}
function openDev() {
  if (fly || devMode) return;
  if ($('gameMenu').open) closeMenu();
  devWasPaused = paused;
  paused = devMode = true;
  current().release();
  const machine = group[0];
  for (const button of $('dev').querySelectorAll('[data-event]'))
    button.disabled = !machine.canTrigger(button.dataset.event);
  $('eventWait').textContent = machine.solved() ? 'Machine I automatisée.' :
    machine.state.off ? 'Au prochain démarrage de la machine I.' :
    devWasPaused ? 'À la reprise du jeu.' : '';
  $('dev').showModal();
}
function hideDev() {
  if (!devMode) return;
  devMode = false;
  paused = devWasPaused;
  $('dev').close();
  $('menuKey').blur();
  dirty = true;
}
$('dev').addEventListener('click', (e) => {
  const kind = e.target.dataset.event;
  if (!kind) return;
  hideDev();
  group[0].triggerIncident(kind);
});
function step(dt) {
  if (paused) return;
  let [a, b, d] = group;
  net.age += dt;
  net.flash = Math.max(0, net.flash - 1.6 * dt);
  a.run(dt);
  net.input = jack(dt, a.complete() ? a.rate() * a.config.g[12] : 0);
  if (net.input > 0) {
    if (!net.unlocked[1]) {
      net.unlocked[1] = true;
      message('I → II  ·  Les pompes démarrent. La Goupille est accessible.');
      dirty = true;
    }
    let next = net.unlocked[2];
    b.run(dt);
    if (!next && net.unlocked[2]) {
      message('II → III  ·  Le sérum atteint le soufflet.');
      dirty = true;
    }
  } else {
    net.serum = 0;
    serumRoute(dt, 0);
  }
  let was = net.autonomous;
  if (net.unlocked[2]) d.run(dt);
  lungSupply(dt);
  pulseTravel(dt);
  const h = net.h;
  if (net.autonomous && h.ready && h.bolted && h.valves.every(Boolean) &&
      net.serum > 0) h.controlsSolved = true;
  expand(dt);
  if (grown()) organTick(dt);
  net.stock = Math.min(net.stock, buffer());
  if (!was && net.autonomous) {
    message('Respiration autonome · Réinvestis les échos pour doubler le débit.', 8);
    dirty = true;
  }
  if (net.sum >= goal()) {
    net.moult++;
    net.credit += goal() / 40;
    message('Mue ' + net.moult + ' · Chaque battement rapporte désormais deux fois plus.', 8);
    dirty = true;
  }
}
function railInit() {
  $('rail').innerHTML = names
    .map(
      (name, i) =>
        '<div id="unit' +
        i +
        '" class="unit"><button class="view" id="view' +
        i +
        '" onclick="select(' +
        i +
        ')"><canvas width="112" height="70" id="mini' +
        i +
        '"></canvas><span><strong>' +
        name +
        '</strong><small id="state' +
        i +
        '"></small><em id="output' +
        i +
        '"></em></span></button><button class="boost" id="buy' +
        i +
        '" onclick="buy(' +
        i +
        ')"></button></div>' +
        (!i
          ? '<div class="pipe" id="feed1"></div>'
          : i === 1
            ? '<div class="pipe" id="feed2"><div id="buffer"><div id="liquid"></div></div><span id="tank"></span></div>'
            : ''),
    )
    .join('');
}
function rail() {
  let [a, b, d] = group,
    v = a.state,
    r = b.state,
    l = d.state;
  let flowCap = b.nominal(),
    ideal = [flowCap, limit(1), limit(2)],
    bottleneck = ideal.indexOf(Math.min(...ideal));
  let caption = [
    v.trip
      ? 'H.S. · Réarmement'
      : 'Automatismes ' + v.installed + '/' + a.config.m.length,
    !net.input
      ? 'Moteur à l’arrêt'
      : r.pure
        ? 'Équilibre · ⅓ ⅓ ⅓'
        : r.flush
          ? 'Vidange…'
          : dec(r.q.reduce((x, y) => x + y)) + ' / ' + 3 * b.config.g[0] + ' · ⅓ ⅓ ⅓',
    net.unlocked[2] && net.stock < 0.01 && !net.serum
      ? 'Réserve vide'
      : l.chain >= d.config.g[5]
        ? 'Autonome'
        : 'Cycles ' + l.chain + '/' + d.config.g[5],
  ];
  let out = [
    dec(a.mode == 'run' ? a.rate() * a.config.g[12] : 0) + ' impulsions/s',
    dec(net.serum) + ' / ' + number(limit(1)) + ' ml/s',
    net.autonomous && net.use > 0 && l.chain
      ? '+' + dec(net.beat) + ' échos / batt.'
      : dec(net.use) + ' / ' + number(limit(2)) + ' ml/s',
  ];
  for (let i = 0; i < 3; i++) {
    let open = net.unlocked[i],
      unit = $('unit' + i),
      boost = $('buy' + i);
    unit.className = 'unit' + (active === i ? ' active' : '') + (open ? '' : ' locked');
    $('view' + i).disabled = !open || paused;
    $('state' + i).textContent = open
      ? caption[i]
      : i === 1
        ? 'En attente du moteur'
        : 'En attente du mélange';
    $('output' + i).textContent = open ? out[i] : 'Hors circuit';
    boost.hidden = !net.autonomous;
    boost.disabled = paused || net.credit < price(i);
    let title =
      (i == bottleneck ? '◆ ' : '') +
      ['Puissance', 'Distillation', 'Absorption'][i] +
      ' ×' +
      number(2 * power(i)) +
      ' <span>−' +
      number(price(i)) +
      ' échos</span>';
    if (boost.innerHTML != title) boost.innerHTML = title;
    boost.title = (i == bottleneck ? 'Limite actuelle · ' : '') + 'Doubler la capacité de cette machine';
  }
  $('station').textContent = wide ? 'SALLE DES MACHINES' : names[active].toUpperCase();
  $('feed1').className = 'pipe' + (net.input ? ' live' : '');
  $('feed1').textContent = net.input ? 'Transmission ×' + dec(net.input / 8) : 'Transmission arrêtée';
  $('feed1').style.setProperty('--speed', Math.max(0.12, 6 / (net.input || 1)) + 's');
  $('feed2').className = 'pipe' + (net.serum ? ' live' : '');
  $('feed2').style.setProperty('--speed', Math.max(0.12, 2.4 / (net.serum || 1)) + 's');
  $('liquid').style.width = (100 * net.stock) / buffer() + '%';
  $('tank').textContent = 'Réserve ' + dec(net.stock) + ' / ' + number(buffer()) + ' ml';
  $('pause').textContent = paused ? 'Reprendre' : 'Pause';
  $('pause').disabled = false;
  $('notice').textContent =
    performance.now() < until
      ? announce
      : !net.unlocked[1]
        ? 'Automatise la première machine pour entraîner la suivante.'
        : !net.unlocked[2]
          ? 'I → II  ·  Un tiers de chaque liquide.'
          : !net.input
            ? 'La transmission est déviée.'
            : net.h.shunt && !net.serum
              ? 'Le sérum est dévié.'
              : !net.serum
                ? 'Mélange déséquilibré · Le sérum ne passe plus.'
                : !net.autonomous
                  ? 'II → III  ·  Stabilise le souffle.'
                  : '◆  Débit limité par ' +
                    names[bottleneck] +
                    ' · ' +
                    dec(Math.min(...ideal)) +
                    ' ml/s';
  if (wide && performance.now() >= until)
    $('notice').textContent = net.unlocked[1]
      ? 'Tourne les vannes · Tire les pièces mobiles · Clique sur une machine pour la piloter'
      : 'Clique sur Contrepression pour démarrer · Échap pour changer de vue';
  if (orbit && net.awakening?.walk)
    $('notice').textContent = 'Glisse pour tourner · Zoome sur une face pour y entrer';
  if (v.trip && !paused && (wide || active === 0))
    $('notice').textContent = 'Contrepression à l’arrêt · Abaisse le levier pour repartir.';
  $('zoom').disabled = paused;
  $('label').textContent = 'Mue ' + (net.moult + 1);
  $('score').textContent = number(net.sum) + ' / ' + number(goal());
  $('fill').style.width = Math.min(100, (net.sum / goal()) * 100) + '%';
}
function manifold() {
  return {
    valves: [false, false, false],
    lift: 0,
    bolted: false,
    cell: 0,
    teeth: 0,
    ready: false,
    spin: 0,
    stroke: 0,
    rattle: 0,
    raw: 0,
    filtered: 0,
    shunt: 0,
    waves: [],
    delivered: 0,
  };
}
const taps = [
  [427, 77],
  [788, 300],
  [171, 300],
];
let angles = [0, Math.PI / 2, -Math.PI / 2],
  grip = null,
  hotPart = '',
  clickBlock = 0,
  fxAudio;
