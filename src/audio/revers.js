const rearTracks = new Map();
let rearFanfare = null;

function playRearTrack(name, loop) {
  let track = rearTracks.get(name);
  if (!track) {
    const media = $('revers-' + name);
    const gain = fxAudio.createGain();
    gain.gain.value = 0;
    fxAudio.createMediaElementSource(media).connect(gain).connect(soundOutputs.get(fxAudio) || soundOutput(fxAudio));
    track = { media, gain, level: 0, starting: false };
    rearTracks.set(name, track);
  }
  track.media.loop = loop;
  if (track.media.paused && !track.starting) {
    track.starting = true;
    track.media.play().catch(() => {
      if (rearFanfare === track) rearFanfare = null;
    }).finally(() => { track.starting = false; });
  }
  return track;
}

function rearVictory(name) {
  if (!sound || fxAudio?.state !== 'running') return;
  rearFanfare = playRearTrack(name, false);
  rearFanfare.media.currentTime = 0;
}

function updateRearMusic(quiet) {
  const r = net?.rear;
  const active = r?.inside && !quiet && sound && fxAudio?.state === 'running';
  if (!active || rearFanfare?.media.ended) rearFanfare = null;
  const quietSong=['birth','intro'].includes(net?.hollows?.page);
  const stop=net?.hollows?.stop;
  const village = active && onSilkRoad() && inHollows() && !(stop&&net.hollows.trip);
  let theme = null;
  if (active && crossing(r) && r.crossingTime < 41) {
    theme = playRearTrack('envol', false);
    const media = theme.media;
    if (media.readyState && Math.abs(media.currentTime - r.crossingTime) > 0.4)
      media.currentTime = r.crossingTime;
  } else if (village && net.hollows.battle?.phase==='fight') {
    theme = playRearTrack('bataille'+hollowClans[net.hollows.battle.leader].music, true);
    theme.battle = true;
  } else if (village) {
    theme = playRearTrack(hollowClans[net.hollows.here]?.music ?? 'nurserie', true);
    theme.tribal = true;
  } else if (active && onSilkRoad() && net.silk?.running && !net.silk.end) {
    theme = playRearTrack('ruee', true);
  } else if (active && !crossing(r) && !r.down) {
    const cleared = r.room === 4 || rearCleared(r) >= rearWaveCount;
    const alert = r.room !== 4 && r.alarm;
    theme = playRearTrack(alert ? 'alerte' : cleared ? 'refuge' : 'combat', true);
  }
  for (const track of rearTracks.values()) {
    const { media, gain } = track;
    let level = 0;
    if (track === theme && village) level = quietSong ? .045 : rearFanfare ? 0.09 : track.battle ? 0.32 : 0.37;
    else if (track === theme) level = crossing(r) ? 0.53 : rearFanfare ? 0.075 : 0.36;
    if (track === rearFanfare) level = 0.52;
    // Keep the same recording playing under the encounter and lift it on departure.
    if(stop&&level)level*=1-.96*trailEase(stop.focus*1.6);
    if (level !== track.level) {
      track.level = level;
      gain.gain.setTargetAtTime(level, fxAudio.currentTime, quiet ? 0.008 : track === rearFanfare ? 0.01 : track.battle ? 0.14 : track.tribal ? 0.32 : 0.065);
    }
    if (!level && !media.paused && (quiet || gain.gain.value < 0.002)) {
      media.pause();
      if (!quiet) media.currentTime = 0;
    }
  }
}
