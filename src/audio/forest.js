let woodsAudio;
function breeze(amount) {
  const a = fxAudio;
  if (!a || a.state !== 'running' || !sound || paused || document.hidden) amount = 0;
  if (!amount && !woodsAudio) return;
  if (!woodsAudio) {
    const track = document.getElementById('ambiance-foret'), bus = a.createGain();
    const filter = a.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 14000;
    bus.gain.value = 0;
    a.createMediaElementSource(track).connect(filter).connect(bus).connect(soundOutputs.get(a) || soundOutput(a));
    const river = document.getElementById('riviere'), riverGain = a.createGain();
    riverGain.gain.value = 0;
    a.createMediaElementSource(river).connect(riverGain).connect(soundOutputs.get(a) || soundOutput(a));
    woodsAudio = {track,bus,filter,river,riverGain,retryAt:0,starting:false,active:false};
  }
  const cue = woodsAudio, t = a.currentTime;
  cue.active = amount > 0;
  cue.bus.gain.setTargetAtTime(amount*.55,t,.20);
  cue.filter.frequency.setTargetAtTime(ending().grove?.dark ? 640 : 14000,t,.45);
  cue.riverGain.gain.setTargetAtTime(amount*.19,t,.27);
  if (!cue.active || cue.starting || t < cue.retryAt || (!cue.track.paused && !cue.river.paused)) return;
  cue.starting = true;
  Promise.allSettled([cue.track.play(),cue.river.play()]).then(results => {
    if (results.some(result => result.status === 'rejected')) cue.retryAt = a.currentTime + 1;
    cue.starting = false;
  });
}

function forestPickupSound(i) {
  forestFoley('forestPickup', .96+i*.045, .78);
}

function forestFoley(sample, rate, level) {
  const a = fxAudio;
  if (!sound || a?.state !== 'running') return;
  const bus = soundOutputs.get(a) || soundOutput(a);
  workshopVoice(bus, sample, rate, level);
}
