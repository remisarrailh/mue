// Chambre d'échos commune. Les articulations sont déclenchées par les pièces.
let musicLevel = 2,
  chamber,
  bassNote = 0,
  heartNote = 0;
try {
  let v = localStorage.getItem('lamue.music');
  if (v !== null && /^[0-4]$/.test(v)) musicLevel = Number(v);
} catch {}
function musicLabel() {
  $('music').textContent = '♫ ' + (musicLevel ? musicLevel * 25 + ' %' : '×');
}
musicLabel();
function cycleMusic() {
  musicLevel = (musicLevel + 1) % 5;
  musicLabel();
  try {
    localStorage.setItem('lamue.music', musicLevel);
  } catch {}
  wakeMusic();
  updateMusic();
}
function wakeMusic() {
  if (!sound || !window.AudioContext) return;
  if (inEye() && (loose(1) || ending().walk)) {
    let a = (fxAudio ??= new AudioContext());
    if (a.state === 'suspended') a.resume();
    return;
  }
  current().activate();
  if (!musicLevel) return;
  let a = (fxAudio ??= new AudioContext());
  if (a.state === 'suspended') a.resume();
  if (chamber) return;
  let bus = a.createGain(),
    out = a.createGain(),
    room = a.createConvolver();
  out.gain.value = 0;
  let ir = a.createBuffer(2, Math.floor(a.sampleRate * 2.6), a.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    let data = ir.getChannelData(channel);
    for (let i = Math.floor(0.03 * a.sampleRate); i < data.length; i++)
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 4;
  }
  room.buffer = ir;
  let wet = a.createGain();
  wet.gain.value = 0.42;
  bus.connect(room).connect(wet).connect(out);
  bus.connect(out).connect(a.destination);
  chamber = { bus, out, last: [-1, -1, -1, -1, -1] };
  updateMusic();
}
for (let event of ['pointerdown', 'keydown'])
  window.addEventListener(event, wakeMusic, { capture: true });
function updateMusic() {
  if (!chamber) return;
  let target =
    sound && !paused && !document.hidden && !(inEye() && (loose(1) || ending().walk))
      ? musicLevel / 4
      : 0;
  if (chamber.level !== target) {
    chamber.level = target;
    chamber.out.gain.setTargetAtTime(target, fxAudio.currentTime, 0.034);
  }
}
document.addEventListener('visibilitychange', () => {
  updateMusic();
  if (document.hidden && woodsAudio) breeze(0);
});
const motifs = [
  [50, 57, 62, 65, 64, 57, 53, 57, 50, 57, 60, 65, 69, 65, 64, 57],
  [74, 69, 77, 76, 69, 72, 65, 69],
  [38, 38, 34, 36, 38, 41, 34, 33],
  [81, 77, 76, 74, 72, 69, 72, 76],
  [50, 57, 62, 64, 65, 69, 72, 69, 65, 64, 57, 74],
];
function score(id, count, pure) {
  if (!chamber?.level || !sound || paused || fxAudio.state !== 'running') return;
  let a = fxAudio,
    t = a.currentTime;
  if (t - chamber.last[id] < (id === 4 ? 0.07 : 0.14)) return;
  chamber.last[id] = t;
  let h = net.h,
    line = motifs[id],
    index = Math.abs(count | 0) % line.length;
  let midi = line[index];
  if (id === 0 && h.valves[0]) midi = line[(line.length - index) % line.length];
  if (id === 1 && (!pure || h.valves[1])) midi -= 12;
  let f = 440 * 2 ** ((midi - 69) / 12),
    pan = a.createStereoPanner();
  pan.pan.value = [-0.34, 0.36, 0.06, -0.12, (index - 5.5) / 9][id];
  pan.connect(chamber.bus);
  let volume = [0.067, 0.056, 0.092, 0.047, 0.068][id] * (wide || active === id ? 1 : 0.52);
  let length = [1.55, 2.4, 2.65, 2.9, 0.85][id],
    attack = [0.013, 0.009, 0.21, 0.065, 0.016][id];
  function partial(ratio, gain, duration, rise) {
    let o = a.createOscillator(),
      v = a.createGain();
    o.frequency.value = f * ratio;
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(volume * gain, t + rise);
    v.gain.exponentialRampToValueAtTime(0.00003, t + duration);
    o.connect(v).connect(pan);
    o.start(t);
    o.stop(t + duration + 0.01);
  }
  partial(1, 1, length, attack);
  partial(id === 1 ? 2.013 : 2, 0.26, length * 0.63, attack * 0.7);
  if (id === 2 || id === 3) partial(1.498, 0.42, length, 0.24);
  else partial(id === 1 ? 4.07 : 3, 0.13, 0.29, 0.006);
}
