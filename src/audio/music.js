// Chambre d'échos commune. Les articulations sont déclenchées par les pièces.
let musicLevel = 2,
  chamber,
  bassNote = 0,
  heartNote = 0;
try {
  let v = localStorage.getItem('lamue.music');
  if (v !== null && /^[0-4]$/.test(v)) musicLevel = Number(v);
} catch {}
function wakeMusic() {
  if (!sound || !window.AudioContext) return;
  if (inEye() && (loose(1) || ending().walk)) {
    let a = (fxAudio ??= new AudioContext());
    if (a.state === 'suspended') a.resume();
    return;
  }
  current().activate();
  let a = (fxAudio ??= new AudioContext());
  if (a.state === 'suspended') a.resume();
  if (!musicLevel || chamber) return;
  const bus = a.createGain(), out = a.createGain();
  out.gain.value = 0;
  bus.connect(out).connect(soundOutput(a));
  const orchestra = a.createGain();
  orchestra.gain.value = 0;
  orchestra.connect(out);
  const track = document.getElementById('musique-3d');
  a.createMediaElementSource(track).connect(orchestra);
  const distantRoom = caveRoom(a, bus, 0, .86);
  const machineChannels = [0, 1].map(() => {
    const filter = a.createBiquadFilter(), dry = a.createGain(), echo = a.createGain();
    filter.type = 'lowpass';
    filter.Q.value = .3;
    filter.frequency.value = 18000;
    echo.gain.value = 0;
    filter.connect(dry).connect(bus);
    filter.connect(echo).connect(distantRoom);
    return { filter, dry, echo };
  });
  chamber = { bus, orchestra, out, track, machineChannels, last: [-1, -1, -1, -1, -1] };
  updateMusic();
}
for (let event of ['pointerdown', 'keydown'])
  window.addEventListener(event, wakeMusic, { capture: true });
function updateMusic() {
  updatePupilResonance();
  updateInnerHeartbeat();
  updateInnerPads();
  if (!chamber) return;
  const enteringEye = orbit?.mode === 'pass' || inEye();
  let target =
    sound && !paused && !document.hidden && !enteringEye
      ? musicLevel / 4
      : 0;
  if (chamber.level !== target) {
    chamber.level = target;
    chamber.out.gain.setTargetAtTime(target, fxAudio.currentTime, enteringEye && !paused && sound ? .38 : .034);
  }
  const station = wide ? lens.target : active;
  const workshop = station === 1 || station === 2 ? station : 0;
  if (chamber.workshop !== workshop) {
    chamber.workshop = workshop;
    const t = fxAudio.currentTime;
    chamber.machineChannels.forEach(({ filter, dry, echo }, id) => {
      const distance = Math.max(0, workshop - id);
      filter.frequency.setTargetAtTime([18000, 690, 480][distance], t, .25);
      dry.gain.setTargetAtTime([1, .19, .13][distance], t, .25);
      echo.gain.setTargetAtTime([0, .44, .36][distance], t, .25);
    });
  }
  updateHullScore();
}
document.addEventListener('visibilitychange', () => {
  updateMusic();
  if (document.hidden && woodsAudio) breeze(0);
});
const liveMachineMotifs = [...machineMotifs];

function hullMusicBlend() {
  if (!orbit || !['pull', 'turn', 'resume', 'return', 'free'].includes(orbit.mode)) return 0;
  if (orbit.firstReveal && orbit.mode === 'pull')
    return orbit.quake ? .18 + .62*smoothHull(orbit.t/5) : .8;
  if (orbit.firstReveal && orbit.mode === 'turn')
    return .8 + .2 * Math.min(1, orbit.t / 4.5);
  return Math.max(0, Math.min(1, orbit.f || 0));
}

function updateHullScore() {
  const a = fxAudio, t = a.currentTime;
  const enteringEye = orbit?.mode === 'pass' || inEye();
  const blend = enteringEye ? 1 : hullMusicBlend();
  if (blend !== chamber.blend) {
    chamber.blend = blend;
    chamber.bus.gain.setTargetAtTime(Math.sqrt(1 - blend), t, .075);
    chamber.orchestra.gain.setTargetAtTime(Math.sqrt(blend), t, .075);
  }
  const touring = orbit && ['pull', 'turn', 'resume', 'return', 'free'].includes(orbit.mode);
  const track = chamber.track;
  if (enteringEye && sound && !paused && !document.hidden) {
    chamber.eyeFadeEnd ??= t + 1.65;
    if (t < chamber.eyeFadeEnd) return;
  } else chamber.eyeFadeEnd = null;
  if (!touring || !chamber.level || a.state !== 'running') {
    if (!track.paused) track.pause();
    return;
  }
  if (track.paused && !chamber.startingTrack) {
    chamber.startingTrack = true;
    track.play().catch(() => {}).finally(() => { chamber.startingTrack = false; });
  }
}

function score(id, count, pure) {
  if (hullMusicBlend() > 0 || !chamber?.level || !sound || paused || fxAudio.state !== 'running') return;
  let a = fxAudio,
    t = a.currentTime;
  if (t - chamber.last[id] < (id === 4 ? 0.07 : 0.14)) return;
  chamber.last[id] = t;
  let h = net.h,
    line = liveMachineMotifs[id];
  if (!line.length) return;
  const index = Math.abs(count | 0) % line.length;
  const step = id === 0 && h.valves[0] ? (line.length - index) % line.length : index;
  let midi = line[step];
  if (id === 4) chamber.hullNote = index;
  if (midi === null) return;
  if (id === 1 && (!pure || h.valves[1])) midi -= 12;
  playMachineNote(id, midi, index, line.length);
}

// Rapport FM, intensité, attaque, durée et couleur du filtre par voix.
const machinePatches = [
  [2, 1.65, .018, .78, 2600],    // clavier feutré
  [3, 1.25, .008, 1.08, 3600],   // verre frappé
  [1, .95, .15, 1.38, 1250],     // anche grave
  [2, .82, .09, 1.66, 2100],     // nappe
  [2, 1.85, .009, .54, 3000],    // arpège percussif
];

function machineSynth(a, pan, frequency, level, patch, t, cleanup) {
  const [ratio, index, attack, duration, cutoff] = patch;
  const carrier = a.createOscillator(), modulator = a.createOscillator();
  const modulation = a.createGain(), envelope = a.createGain();
  const filter = a.createBiquadFilter();
  carrier.frequency.value = frequency;
  modulator.frequency.value = frequency * ratio;
  const depth = Math.min(1250, frequency * ratio * index);
  modulation.gain.setValueAtTime(depth, t);
  modulation.gain.exponentialRampToValueAtTime(depth * .14, t + duration * .63);
  modulator.connect(modulation).connect(carrier.frequency);
  filter.type = 'lowpass';
  filter.Q.value = .45;
  filter.frequency.setValueAtTime(cutoff, t);
  filter.frequency.exponentialRampToValueAtTime(cutoff * .52, t + duration);
  envelope.gain.setValueAtTime(.00001, t);
  envelope.gain.exponentialRampToValueAtTime(level, t + attack);
  envelope.gain.exponentialRampToValueAtTime(.00001, t + duration);
  carrier.connect(filter).connect(envelope).connect(pan);
  for (const oscillator of [carrier, modulator]) {
    oscillator.start(t);
    oscillator.stop(t + duration);
  }
  carrier.onended = cleanup;
}

function playMachineNote(id, midi, index, steps, t = fxAudio.currentTime) {
  const a = fxAudio;
  let f = 440 * 2 ** ((midi - 69) / 12),
    pan = a.createStereoPanner();
  pan.pan.value = [-0.34, 0.36, 0.06, -0.12, Math.max(-1, Math.min(1, (index - (steps - 1) / 2) / 9))][id];
  const distantMotif = id < 2 && chamber.workshop > id;
  const distance = id < 3 && !distantMotif ? workshopDistance() : 0;
  const destination = chamber.machineChannels[id]?.filter ?? chamber.bus;
  let wall;
  if (distance) {
    wall = a.createBiquadFilter();
    wall.type = 'lowpass';
    wall.Q.value = .35;
    wall.frequency.value = distance === 1 ? 1350 : 680;
    pan.connect(wall).connect(destination);
  } else pan.connect(destination);
  let volume = [0.067, 0.056, 0.092, 0.047, 0.068][id] * (wide || active === id ? 1 : 0.52);
  const touch = 1.22 * volume * [1, .48, .23][distance] * (.93 + .1 * Math.random());
  const accents = [['felt', 260.2], ['tine', 261.5], ['reed', 260.8], ['felt', 260.2], ['tine', 261.5]];
  const [sample, root] = accents[id];
  const accent = workshopVoice(pan, sample, f / root, touch * .62, false, t);
  accent.volume.setTargetAtTime(0, t + .055, .065);
  machineSynth(a, pan, f, touch * [1.35, 1.45, 1.4, 1.65, 1.45][id], machinePatches[id], t, () => {
    pan.disconnect();
    wall?.disconnect();
  });
}
