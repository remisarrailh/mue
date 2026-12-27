function clank(freq, duration = 0.16) {
  if (!sound || !window.AudioContext || hullMusicBlend() > 0) return;
  if (inEye() && ending().walk && !underground()) return;
  fxAudio ??= new AudioContext();
  if (fxAudio.state === 'suspended') fxAudio.resume();
  let t = fxAudio.currentTime;
  const heavy = freq < 115 || duration > .4;
  const speed = Math.max(.62, Math.min(1.65, Math.sqrt(freq / (heavy ? 105 : 230))));
  const tone = fxAudio.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = heavy ? 2200 : 3200;
  tone.Q.value = .35;
  tone.connect(soundOutput(fxAudio));
  workshopVoice(tone, heavy ? 'press' : Math.random() < .5 ? 'lock' : 'latch',
    speed * (.97 + .06 * Math.random()), heavy ? .14 : .082);
  if (inEye() && !ending().walk) return;
  for (let k of [1, 2.4]) {
    let o = fxAudio.createOscillator(),
      v = fxAudio.createGain();
    o.type = k === 1 ? 'triangle' : 'sine';
    o.frequency.setValueAtTime(freq * k, t);
    o.frequency.exponentialRampToValueAtTime(freq * k * 0.67, t + duration);
    v.gain.setValueAtTime(0.018 / k, t);
    v.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    o.connect(v);
    v.connect(tone);
    o.start();
    o.stop(t + duration);
  }
}
function jack(dt, drive) {
  let h = net.h;
  h.raw = drive;
  const divertedDrive = group[0].state.fast ? drive : 0;
  h.lift = h.bolted
    ? 1
    : Math.max(
        0,
        Math.min(
          1,
          h.lift + dt * (h.valves[0] && divertedDrive > 0 ? Math.min(0.62, divertedDrive / net.params[8]) : -0.38),
        ),
      );
  h.rattle = Math.max(0, h.rattle - dt);
  h.stroke = Math.max(0, h.stroke - dt * 1.35);
  h.spin += dt * Math.min(9, drive / 4);
  let total = !h.valves[0] ? drive : h.bolted ? divertedDrive * net.params[9] : 0;
  if (grown()) {
    let o = limbs();
    o.power[0] = o.feed[0] ? total * 0.25 : 0;
    total -= o.power[0];
  }
  return total;
}
function serumRoute(dt, v) {
  let h = net.h;
  if (grown()) {
    let o = limbs();
    o.power[1] = o.feed[1] ? v * 0.25 : 0;
    v -= o.power[1];
  }
  h.filtered = v;
  h.shunt = h.valves[1] ? v : 0;
  if (h.ready && h.valves[1]) {
    // At low opening the bypass cannot reach the collector. Opening too far
    // seats the diverter against the outlet feeding the lung.
    if (h.split < h.splitTarget) h.shunt = 0;
    else if (h.split > h.splitTarget) h.shunt = v;
    else h.shunt = v * h.split;
  }
  const starved = h.ready && h.valves[1] && v > 0
    ? (h.split < h.splitTarget ? 'heart' : h.split > h.splitTarget ? 'lung' : '')
    : '';
  if (starved !== h.starved) h.nextDrySound = 0;
  h.starved = starved;
  if (starved && wide && net.age >= (h.nextDrySound || 0)) {
    h.nextDrySound = net.age + (starved === 'heart' ? 1.15 : 0.77);
    clank(starved === 'heart' ? 69 : 310, starved === 'heart' ? 0.32 : 0.23);
  }
  h.draining = starved === 'heart' && h.cell > 0;
  if (h.draining) h.cell = Math.max(0, h.cell - (net.params[10] / 3) * dt);
  let q = h.shunt * dt;
  if (h.bolted && q > 0) {
    if (h.cell < net.params[10] && h.cell + q >= net.params[10]) clank(530, 0.42);
    h.cell = Math.min(net.params[10], h.cell + q);
  }
  return v - h.shunt;
}
function pulseTravel(dt) {
  let h = net.h;
  for (let w of h.waves) {
    w.x += dt * 235;
    if (w.x >= 328 && w.route === null) w.route = h.valves[2];
    if (!w.done && w.x >= (w.route ? 658 : 387)) {
      w.done = true;
      let paid = w.route ? 0 : w.amount;
      if (w.route) {
        if (h.cell + 1e-9 >= net.params[11] && h.bolted &&
            (!h.ready || !h.valves[1] || h.split >= h.splitTarget)) {
          h.cell = Math.max(0, h.cell - net.params[11]);
          h.stroke = 1;
          if (h.teeth < net.params[12]) {
            h.teeth++;
            clank(230 + h.teeth * 112, 0.54);
            if (h.teeth === net.params[12]) {
              h.ready = true;
              message('IV · Un second cœur bat sous la tôle.', 4);
            }
          }
          if (h.ready) {
            paid = net.params[13] * w.amount;
            score(3, heartNote++);
            clank(130, 0.4);
          }
        } else {
          h.rattle = 0.6;
          clank(63, 0.2);
        }
      }
      if (h.ready && paid > 0) forge().packets.push({ x: 0, v: paid });
      net.credit += paid;
      net.sum += paid;
      net.beat = paid;
      h.delivered = paid;
      net.flash = paid ? 1 : 0;
    }
  }
  h.waves = h.waves.filter((w) => w.x < (w.route ? 718 : 440));
}
