// Les tampons sont partagés entre les voix et décodés au premier usage.
function workshopDistance() {
  if (!wide) return 0;
  if (lens.target === 1) return 1;
  return lens.target >= 2 ? 2 : 0;
}

const workshopBuffers = new Map();
function workshopVoice(bus, name, rate, level, loop = false, when = 0) {
  const a = bus.context;
  if (!workshopBuffers.has(name)) {
    const bytes = atob(workshopPCM[name]);
    const buffer = a.createBuffer(1, bytes.length / 2, 24000);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const word = bytes.charCodeAt(2*i) | (bytes.charCodeAt(2*i+1) << 8);
      data[i] = (word << 16 >> 16) / 32768;
    }
    workshopBuffers.set(name, buffer);
  }
  const src = a.createBufferSource(), gain = a.createGain();
  src.buffer = workshopBuffers.get(name);
  src.playbackRate.value = rate;
  src.loop = loop;
  gain.gain.value = level;
  src.connect(gain).connect(bus);
  src.start(when);
  return { source: src, rate: src.playbackRate, volume: gain.gain };
}

// Une seule voûte pour les instruments et les mécanismes, avant le volume général.
function caveRoom(a, output, dryLevel = 1, wetLevel = .52) {
  const input = a.createGain(), room = a.createConvolver();
  const ir = a.createBuffer(2, Math.floor(2.85*a.sampleRate), a.sampleRate);
  for (let side = 0; side < 2; side++) {
    const d = ir.getChannelData(side);
    let dark = 0;
    for (let i = Math.floor(.047*a.sampleRate); i < d.length; i++) {
      const t = i/a.sampleRate;
      const noise = Math.random()*2-1;
      dark += .18*(noise-dark);
      d[i] = dark*Math.exp(-2.65*t) + .55*noise*Math.exp(-7*t);
    }
    [0.023,0.041,0.068,0.101].forEach((delay,i) => {
      d[Math.round((delay + (side ? .004 : 0))*a.sampleRate)] = [6,-4,3,-2][i];
    });
  }
  room.buffer = ir;
  const cut = a.createBiquadFilter(), wet = a.createGain();
  cut.type = 'highpass';
  cut.frequency.value = 145;
  wet.gain.value = wetLevel;
  if (dryLevel) {
    const dry = a.createGain();
    dry.gain.value = dryLevel;
    input.connect(dry).connect(output);
  }
  input.connect(cut).connect(room).connect(wet).connect(output);
  return input;
}

// Le frottement de l’éponge défile avec le geste. Une enveloppe courte amortit les arrêts.
function stopSpongeRub(stroke) {
  const rub = stroke.rub;
  if (!rub) return;
  const now = rub.source.context.currentTime;
  rub.gain.cancelScheduledValues(now);
  rub.gain.setTargetAtTime(0, now, .012);
  rub.source.stop(now + .08);
  delete stroke.rub;
}

function spongeRub(stroke, speed) {
  if (!sound || !fxAudio || fxAudio.state !== 'running') return;
  const a = fxAudio, now = a.currentTime;
  if (!stroke.rub) {
    const source = a.createBufferSource();
    const grain = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const samples = grain.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const phase = i * 2 * Math.PI / samples.length;
      const weave = .72 + .17 * Math.sin(phase * 37) + .11 * Math.sin(phase * 83);
      samples[i] = (Math.random() * 2 - 1) * weave;
    }
    source.buffer = grain;
    source.loop = true;
    const filter = a.createBiquadFilter(), level = a.createGain();
    filter.type = 'bandpass';
    filter.Q.value = .83;
    level.gain.value = 0;
    source.connect(filter).connect(level).connect(soundOutput(a));
    source.start();
    stroke.rub = {source, gain: level.gain, frequency: filter.frequency};
  }
  const {source, gain, frequency} = stroke.rub;
  const intensity = speed / (speed + 520);
  source.playbackRate.setTargetAtTime(.42 + intensity * 1.22, now, .035);
  frequency.setTargetAtTime(460 + intensity * 1560, now, .035);
  gain.cancelScheduledValues(now);
  gain.setTargetAtTime(.025 + intensity * .15, now, .016);
  gain.setTargetAtTime(0, now + .045, .023);
}
