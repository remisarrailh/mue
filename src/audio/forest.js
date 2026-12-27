let woodsAudio,
  nextBird = 0;
function breeze(amount) {
  if (!fxAudio || !sound || paused || document.hidden) amount = 0;
  if (!amount && !woodsAudio) return;
  let a = fxAudio;
  if (!woodsAudio) {
    let n = a.createBuffer(1, a.sampleRate * 4, a.sampleRate),
      d = n.getChannelData(0),
      bus = a.createGain();
    for (let j = 0; j < d.length; j++) d[j] = Math.random() * 2 - 1;
    let src = a.createBufferSource(),
      f = a.createBiquadFilter();
    src.buffer = n;
    src.loop = true;
    f.type = 'lowpass';
    f.frequency.value = 560;
    src.connect(f).connect(bus);
    bus.gain.value = 0;
    bus.connect(soundOutput(a));
    src.start();
    woodsAudio = { bus, f };
  }
  woodsAudio.active = amount > 0;
  let { bus, f } = woodsAudio;
  bus.gain.setTargetAtTime(amount * 0.21, a.currentTime, 0.12);
  f.frequency.value = 540 + 130 * Math.sin(worldClock * 1.25);
  if (amount > 0.3 && !ending().grove?.dark && worldClock > nextBird) {
    nextBird = worldClock + 2 + Math.random() * 4;
    for (let j = 0; j < 3; j++) {
      let t = a.currentTime + 0.19 * j,
        o = a.createOscillator(),
        v = a.createGain();
      o.frequency.value = 1490 + Math.random() * 640;
      o.frequency.exponentialRampToValueAtTime(2700 + j * 90, t + 0.12);
      v.gain.value = 0;
      v.gain.linearRampToValueAtTime(0.11, t + 0.035);
      v.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(v).connect(bus);
      o.start(t);
      o.stop(t + 0.18);
    }
  }
}
