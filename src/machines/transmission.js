// Deux courants de gouttes irrégulières dans le verre, en pixels entiers.
function fluidRun(rect, x, y, dx, dy, length, radius, phase, colors) {
  if (length <= 0) return;
  const horizontal = !!dx;
  const span = (i, offset, width, color) => {
    const a = x + dx*i, b = y + dy*i;
    rect(horizontal ? a : a+offset, horizontal ? b+offset : b,
      horizontal ? 1 : width, horizontal ? width : 1, color);
  };
  for (let i=0; i<length; i++) {
    const q = (i-phase)/radius;
    const wave = Math.sin(q*.67) + .57*Math.sin(q*1.73+.5) + .36*Math.cos(q*2.85);
    const crest = Math.round(radius * (.45*wave + (horizontal ? .14 : 0)));
    const lo = Math.max(-radius, crest-Math.round(radius*.73));
    const hi = Math.min(radius, crest+Math.round(radius*.85));
    span(i,lo,hi-lo+1,colors[1]);
    if (wave < -.35) span(i,lo,1,colors[2]);
    if (Math.cos(q*2.6+phase*.048) > .84) span(i,Math.min(hi,lo+1),1,colors[2]);
  }
  for (let j=0;j<length/(radius*4);j++) {
    const at = Math.floor((phase*(1.14+.09*Math.sin(j))+j*radius*7.31)%length);
    const cross = Math.round(Math.sin(j*3.8+phase*.065)*(radius-1));
    span(at,cross,1,colors[2]);
    if (radius>2 && at+1<length) span(at+1,cross-1,2,colors[2]);
  }
}
function clank(freq, duration = 0.16) {
  if (!sound || !window.AudioContext || hullMusicBlend() > 0) return;
  if (inEye() && ending().walk && (!underground() || (!behind() && finalCavernIII(hero)))) return;
  // Boot can advance scripted machines before the browser unlocks audio.
  // Discard those transient cues instead of replaying them on the first click.
  if (fxAudio?.state !== 'running') return;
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
  h.lift = h.bolted
    ? 1
    : Math.max(
        0,
        Math.min(
          1,
          h.lift + dt * (h.valves[0] && drive > 0 ? Math.min(0.62, drive / net.params[8]) : -0.38),
        ),
      );
  h.rattle = Math.max(0, h.rattle - dt);
  h.stroke = Math.max(0, h.stroke - dt * 1.35);
  h.spin += dt * Math.min(9, drive / 4);
  let total = !h.valves[0] ? drive : h.bolted ? drive * net.params[9] : 0;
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
  if (h.ready) h.valves[1] = true;
  h.shunt = h.ready ? v * .5 : h.valves[1] ? v : 0;
  let q = h.shunt * dt;
  if (h.bolted && q > 0) {
    if (h.cell < net.params[10] && h.cell + q >= net.params[10]) clank(530, 0.42);
    h.cell = Math.min(net.params[10], h.cell + q);
  }
  return v - h.shunt;
}
// Le poumon doit caler une fois le cylindre chargé, puis reprendre sur le retour bleu.
function lungSupply(dt) {
  const h = net.h;
  h.stallTime = Math.max(0, (h.stallTime || 0) - dt);
  if (!net.autonomous || h.ready) return;
  if (h.valves[1] && h.shunt > 0 && net.stock < .001) {
    if (!h.starved) {
      h.starved = true;
      h.stallTime = 1.4;
      net.digest = 0;
      haptic([100,55,180]);
      clank(59,.96);
      if (sound && fxAudio) {
        const a = fxAudio, t = a.currentTime;
        const stop = workshopVoice(soundOutput(a),'motor',1.18,.24,false,t);
        stop.rate.exponentialRampToValueAtTime(.17,t+1.25);
        stop.volume.exponentialRampToValueAtTime(.001,t+1.42);
        workshopVoice(soundOutput(a),'air',.76,.18,false,t+.18);
      }
    }
  } else if (h.starved && !h.valves[1] && net.serum > 0) {
    h.starved = false;
    h.restarted = h.bolted && h.cell >= net.params[10];
    clank(185,.35);
    haptic(42);
  }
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
            (h.ready || (w.restarted && !h.valves[1] && net.serum > 0))) {
          h.cell = Math.max(0, h.cell - net.params[11]);
          h.stroke = 1;
          if (h.teeth < net.params[12]) {
            h.teeth++;
            clank(230 + h.teeth * 112, 0.54);
            if (h.teeth === net.params[12]) {
              h.ready = true;
              h.valves[1] = true;
              haptic([60,60,130]);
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
