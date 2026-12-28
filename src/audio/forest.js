let woodsAudio;
// Petits groupes de grillons désynchronisés et battements d'ailes modulés.
// Deux boucles calculées une seule fois, chacune avec sa propre enveloppe.
function insectLoop(a, nightField) {
  const hz = 16000, frames = hz*(nightField ? 8 : 3);
  const buffer = a.createBuffer(1,frames,hz), data = buffer.getChannelData(0);
  const tau = 2*Math.PI;
  if (nightField) {
    for (let j=0;j<3;j++) {
      for (let at=.13+j*.37;at<7.5;at+=.75+Math.random()*1.28) {
        const pitch = [3220,4210,2670][j]+Math.random()*75;
        for (let k=0;k<3+j;k++) {
          const start = Math.round((at+k*(.066+.006*j))*hz);
          for (let n=0;n<640;n++) {
            const u=n/640;
            data[start+n] += .23*Math.sin(Math.PI*u)**2*
              Math.sin(tau*(pitch+46*u)*n/hz);
          }
        }
      }
    }
  } else {
    for (let j=0;j<5;j++) {
      let phase=j;
      for(let n=0;n<frames;n++) {
        const t=n/hz;
        const freq=154+17*j+14*Math.sin(t*(8+j)+j)+4*Math.sin(74*t+j);
        phase+=tau*freq/hz;
        data[n] += (.11+.054*Math.sin(t*(17-j)+j))*
          (Math.sin(phase)+.63*Math.sin(2*phase)+.31*Math.sin(3*phase));
      }
    }
  }
  for(let i=0;i<320;i++) { data[i]*=i/320; data[frames-i-1]*=i/320; }
  const src=a.createBufferSource(), gain=a.createGain();
  src.buffer=buffer;
  src.loop=true;
  gain.gain.value=0;
  src.connect(gain).connect(soundOutputs.get(a) || soundOutput(a));
  src.start();
  return gain.gain;
}
function forestAwakening() {
  const a=fxAudio;
  if (!sound || a?.state !== 'running') return;
  const bus=soundOutputs.get(a) || soundOutput(a), t=a.currentTime;
  const filter=a.createBiquadFilter();
  filter.type='lowpass';
  filter.frequency.setValueAtTime(165,t);
  filter.frequency.linearRampToValueAtTime(790,t+1.6);
  filter.frequency.exponentialRampToValueAtTime(140,t+3.9);
  filter.connect(bus);
  for(const [i,hz] of [46,69,92.6,138,184.4].entries()) {
    const hum=a.createOscillator(), gain=a.createGain();
    hum.type='triangle';
    hum.frequency.setValueAtTime(hz*.65,t);
    hum.frequency.exponentialRampToValueAtTime(hz,t+1.4);
    hum.frequency.linearRampToValueAtTime(hz*.92,t+3.9);
    gain.gain.value=0;
    gain.gain.linearRampToValueAtTime(.14/(1+.38*i),t+.4+.23*i);
    gain.gain.linearRampToValueAtTime(0,t+3.95);
    hum.connect(gain).connect(filter);
    hum.start(t);
    hum.stop(t+4);
  }
  workshopVoice(filter,'forestCollapse',.49,.46);
  for (let j=0;j<3;j++) workshopVoice(bus,'forestStep',.48+.09*j,.4,false,t+.43*j);
}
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
  const groveState = net.awakening?.grove;
  const dark = groveState?.dark;
  const distance = Math.abs((hero?.x ?? 0)-(groveState?.swarm ?? 1131));
  const buzz = groveState?.cleared ? 0 : amount * hullUnit(1-distance/175);
  if (amount && dark) cue.crickets ??= insectLoop(a,true);
  if (buzz) cue.flies ??= insectLoop(a,false);
  cue.crickets?.setTargetAtTime(dark ? amount*.16 : 0,t,.26);
  cue.flies?.setTargetAtTime(buzz*.18,t,.14);
  cue.bus.gain.setTargetAtTime(dark ? 0 : amount*.55,t,.13);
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

function forestGemDenied() {
  // Deux petits coups mats, comme une gemme qui bute dans son logement.
  forestFoley('forestStone', 1.7, .85);
  forestFoley('forestStone', 1.08, .95, .15);
}

function forestFoley(sample, rate, level, delay = 0) {
  const a = fxAudio;
  if (!sound || a?.state !== 'running') return;
  const bus = soundOutputs.get(a) || soundOutput(a);
  workshopVoice(bus, sample, rate, level, false, a.currentTime + delay);
}

function forestJumpSound(rebound = false) {
  const a = fxAudio;
  if (!sound || a?.state !== 'running') return;
  const t = a.currentTime;
  const voice = a.createOscillator(), envelope = a.createGain();
  voice.type = 'triangle';
  if (rebound) {
    voice.frequency.setValueAtTime(330,t);
    for (const [seconds, hz] of [[.055,1200],[.095,630],[.135,960],[.175,680],[.215,820]]) {
      voice.frequency.exponentialRampToValueAtTime(hz,t+seconds);
    }
  } else {
    voice.frequency.setValueAtTime(190,t);
    voice.frequency.exponentialRampToValueAtTime(720,t+.105);
    voice.frequency.exponentialRampToValueAtTime(610,t+.145);
  }
  envelope.gain.setValueAtTime(.001,t);
  envelope.gain.exponentialRampToValueAtTime(.14,t+.012);
  envelope.gain.exponentialRampToValueAtTime(.045,t+.095);
  envelope.gain.exponentialRampToValueAtTime(.001,t+(rebound ? .23 : .155));
  voice.connect(envelope).connect(soundOutputs.get(a) || soundOutput(a));
  voice.start(t);
  voice.stop(t+(rebound ? .24 : .16));
  voice.onended = () => envelope.disconnect();
}

let rockRollVoice, rockRollLevel = 0;
function forestRockRoll(speed) {
  const a = fxAudio;
  if (!a || a.state !== 'running') return;
  const level = sound && !paused && !document.hidden ? Math.min(speed/43,1)*.52 : 0;
  if (!rockRollVoice && level <= 0) return;
  if (!rockRollVoice)
    rockRollVoice = workshopVoice(soundOutputs.get(a) || soundOutput(a),'forestRockRoll',1,0,true);
  if (Math.abs(level-rockRollLevel) < .001) return;
  rockRollLevel = level;
  rockRollVoice.volume.setTargetAtTime(level,a.currentTime,level ? .055 : .10);
}
