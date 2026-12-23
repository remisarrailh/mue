const $ = (id) => document.getElementById(id),
  copy = structuredClone,
  storeKey = 'lamue.collecteur.v1',
  demo = [
    '#boyau',
    '#chenille',
    '#envol',
    '#revers',
    '#mine',
    '#foret',
    '#eveil',
    '#tendons',
    '#volume',
    '#oeil',
    '#main',
    '#organes',
    '#colonne',
    '#convoyeur',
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
  sound = true,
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
const defaults = [6, 4, 24, 18, 30, 22, 2.24, 1200, 32, 2, 12, 3, 3, 3],
  fields = [
    'Distillation (ml/s)',
    'Absorption (ml/s)',
    'Réserve (ml)',
    'Coût moteur',
    'Coût distillation',
    'Coût absorption',
    'Hausse du coût ×',
    'Première mue (échos)',
    'Levage (impulsions)',
    'Transmission auxiliaire ×',
    'Cuve centrale (ml)',
    'Sérum par battement (ml)',
    'Battements requis (1–6)',
    'Rendement du cœur ×',
  ];
function networkFields(values) {
  $('tuning').innerHTML = fields
    .map(
      (name, i) =>
        '<label>' + name + '<input type="number" step="any" value="' + values[i] + '"></label>',
    )
    .join('');
}
function tune() {
  let v = [...$('tuning').querySelectorAll('input')].map((e) => e.valueAsNumber);
  if (v.some((x) => !Number.isFinite(x) || x <= 0 || x > 1000000) || v[6] < 1 || v[6] > 10 || v[7] < 1) {
    $('netnote').textContent = 'Valeurs positives requises. Hausse de 1 à 10. Première mue ≥ 1.';
    return;
  }
  if (v[8] < 1 || v[9] > 12 || v[11] > v[10] || !Number.isInteger(v[12]) || v[12] > 6 || v[13] > 100) {
    $('netnote').textContent =
      'Vérifie le levage (≥ 1), la transmission (≤ 12), le coût en sérum (≤ cuve), les battements (1–6 entiers) et le rendement (≤ 100).';
    return;
  }
  net.params = v;
  net.h.cell = Math.min(net.h.cell, v[10]);
  net.h.teeth = net.h.ready ? v[12] : Math.min(net.h.teeth, v[12] - 1);
  net.stock = Math.min(net.stock, buffer());
  write();
  dirty = true;
  $('netnote').textContent = 'Réglages appliqués à la chaîne et sauvegardés avec la partie.';
}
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
function write() {
  if (booting || !group || group.some((o) => o.dragging)) return;
  if (demo && !net.awakening?.walk) return;
  rememberWalker();
  const view =
    orbit?.mode === 'free'
      ? [orbit.a, orbit.b, orbit.z]
      : orbit?.mode === 'leaveScreen'
        ? tunnelView
        : null;
  try {
    localStorage.setItem(
      slot,
      JSON.stringify({ view, active, net, states: group.map((o) => o.stash), sound }),
    );
  } catch {
    message('Sauvegarde locale indisponible.');
  }
}
function resume() {
  try {
    let raw =
      localStorage.getItem(slot) ||
      (!demo && (localStorage.getItem('lamue.salle.v1') || localStorage.getItem('lamue.chain.v1')));
    if (!raw) return;
    let v = JSON.parse(raw);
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
    sound = v.sound;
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
function mute() {
  lastUI = '';
  sound = !sound;
  if (glassBus) glassBus.gain.value = sound ? 1 : 0;
  group.forEach((o) => o.setSound(sound));
  if (sound) wakeMusic();
  updateMusic();
  $('sound').textContent = sound ? 'Son ✓' : 'Son ×';
  write();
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
    '<h1>Recommencer ?</h1><p>La progression de cette partie sera effacée dans tous les mondes. Les profils dév seront conservés.</p><button onclick="pauseNet()">Annuler</button><button onclick="restartAll()">Nouvelle chaîne</button>';
}
function restartAll() {
  if (demo) {
    try {
      localStorage.removeItem(slot);
    } catch {}
    location.reload();
    return;
  }
  night = 0;
  lastUI = '';
  orbit = null;
  revealWait = 0;
  let params = net.params;
  net = factoryNet();
  net.params = params;
  paused = false;
  group.forEach((o) => o.reset());
  if (wide) {
    wide = false;
    document.body.classList.remove('wide');
    world.hidden = true;
    $('zoom').textContent = '− Salle';
  }
  select(0);
}
function reset() {
  current().reset();
  dirty = true;
  write();
}
function openDev() {
  if (fly) return;
  document.body.classList.remove('showUnits');
  if (devMode) return;
  devWasPaused = paused;
  paused = devMode = true;
  current().release();
  current().edit();
  networkFields(net.params);
  $('netnote').textContent = '';
  $('file').onchange = current().importFile;
}
function hideDev() {
  devMode = false;
  paused = devWasPaused;
  $('dev').style.display = 'none';
  dirty = true;
}
function closeDev() {
  hideDev();
}
function rearmHall() {
  if (
    !devMode ||
    !confirm(
      'Remettre les vannes et la chambre centrale à zéro ? Les trois machines, la réserve principale et les échos acquis sont conservés.',
    )
  )
    return;
  grip = null;
  delete net.forge;
  net.h = manifold();
  net.beat = 0;
  net.flash = 0;
  hideDev();
  dirty = true;
  write();
}
function shortcut(i) {
  if (
    !devMode ||
    !confirm('Remplacer la partie en cours par une chaîne de test au stade ' + (i + 1) + ' ?')
  )
    return;
  hideDev();
  restartAll();
  group[0].test();
  step(0.02);
  if (i === 2) {
    group[1].test();
    step(0.02);
  }
  select(i);
}
for (let fn of ['apply', 'addPart', 'renderEditor', 'save', 'restore', 'download'])
  window[fn] = (...args) => current()[fn](...args);
Object.defineProperty(window, 'draft', {
  get: () => current().draft,
  set: (v) => (current().draft = v),
});
Object.defineProperty(window, 'base', { get: () => current().base });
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
  pulseTravel(dt);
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
      : 'Automatismes ' + v.installed + '/' + a.config.m.length + (v.fast ? ' · Rapide' : ' · Lent'),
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
  $('echo').textContent = net.autonomous ? number(net.credit) + ' échos' : '';
  $('echo').style.color = net.flash > 0.5 ? '#b4ffda' : '';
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
    split: 1,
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
