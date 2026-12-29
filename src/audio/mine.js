// Two arrangements sharing a pulse so that the descent can crossfade mid-phrase.
let mineScoreIII;
const minePhrasesIII=[
  [38,57,64,69,76,73,71], [33,52,61,68,71,64,61],
  [35,54,62,69,73,76,78], [31,50,59,66,74,71,69],
  [38,57,62,66,69,76,73], [30,49,57,64,68,69,64],
  [31,50,57,62,71,69,66], [33,52,59,62,64,61,57]
];
function mineNoteIII(bus,start,note,level,attack,duration,pan,detune=0){
  const audio=bus.context;
  const tone=audio.createOscillator(),gain=audio.createGain(),space=audio.createStereoPanner();
  tone.frequency.value=440*2**((note-69)/12);
  tone.detune.value=detune;
  space.pan.value=pan;
  gain.gain.setValueAtTime(0,start);
  gain.gain.linearRampToValueAtTime(level,start+attack);
  gain.gain.exponentialRampToValueAtTime(.00001,start+duration);
  tone.connect(gain).connect(space).connect(bus);
  tone.start(start);
  tone.stop(start+duration);
}
function minePhraseIII(score,start){
  const {light,deep,bar}=score;
  const phrase=minePhrasesIII[bar];
  const beats=bar%2?[0,.48,1.44,2.4,3.36,3.84,4.8]:[0,.96,1.44,1.92,2.88,3.36,4.32];
  phrase.forEach((note,i)=>{
    const at=start+beats[i],pan=(note-58)/65;
    const level=i===0?.046:i===4?.037:.026;
    mineNoteIII(light,at,note,level,.014,5,pan);
    mineNoteIII(light,at,note+12,level*.34,.006,2.1,pan,3);
    mineNoteIII(light,at,note+19,level*.13,.004,.76,pan,7);
    mineNoteIII(light,at+.48,note,level*.14,.12,3.5,-pan);
  });
  const bass=[26,26,25,26,22,22,21,25][bar];
  for(const side of [-1,1]){
    mineNoteIII(deep,start,bass,.048,2.4,12,side*.45,side*7);
    mineNoteIII(deep,start+.6,bass+12,.021,2.8,11,-side*.6,side*11);
  }
  mineNoteIII(deep,start+1.44,bass+19,.021,.9,7,.35);
  mineNoteIII(deep,start+3.36,bass+(bar%2?25:30),.018,.45,6,-.46);
  if(bar%2===0)mineNoteIII(deep,start+4.32,bass+37,.012,.02,4,.55);
  score.bar=(bar+1)%minePhrasesIII.length;
}
let drillTrackSource;
function updateDrillTrackIII(playing,reset){
  const track=$('musique-foreuse');
  if(!playing){
    if(!track.paused)track.pause();
    if(reset && track.currentTime)track.currentTime=0;
    return;
  }
  if(!drillTrackSource){
    drillTrackSource=fxAudio.createMediaElementSource(track);
    const gain=fxAudio.createGain();
    gain.gain.value=.42;
    drillTrackSource.connect(gain).connect(soundOutputs.get(fxAudio)||soundOutput(fxAudio));
  }
  if(track.paused)track.play().catch(()=>{});
}
let buriedMachineSoundIII;
function updateBuriedMachineSoundIII(level){
  const playing=level>0;
  const audio=fxAudio;
  if(!audio)return;
  if(playing && buriedMachineSoundIII){
    if(buriedMachineSoundIII.level!==level){
      buriedMachineSoundIII.motor.volume.setTargetAtTime(level*.25,audio.currentTime,.18);
      buriedMachineSoundIII.water.volume.setTargetAtTime(level*.09,audio.currentTime,.24);
      buriedMachineSoundIII.level=level;
    }
    return;
  }
  if(!playing && !buriedMachineSoundIII)return;
  const now=audio.currentTime;
  if(playing){
    const bus=audio.createBiquadFilter();
    bus.type='lowpass';
    bus.frequency.value=3200;
    bus.connect(soundOutputs.get(audio)||soundOutput(audio));
    const motor=workshopVoice(bus,'motor',.87,0,true);
    const water=workshopVoice(bus,'water',.81,0,true);
    motor.volume.setTargetAtTime(.25*level,now,.18);
    water.volume.setTargetAtTime(.09*level,now,.24);
    buriedMachineSoundIII={motor,water,level};
  }else{
    for(const layer of [buriedMachineSoundIII.motor,buriedMachineSoundIII.water]){
      layer.volume.setTargetAtTime(0,now,.12);
      layer.source.stop(now+.65);
    }
    buriedMachineSoundIII=null;
  }
}
function updateMineScoreIII(blocked){
  const audio=fxAudio;
  const machineVisible=!blocked && sound && audio?.state==='running' &&
    inEye() && underground() && !behind() && !group[0].state.off;
  const proximity=machineVisible?Math.max(0,Math.min(1,((hero?.y??0)-560)/112)):0;
  updateBuriedMachineSoundIII(proximity);
  const active=!blocked && sound && audio?.state==='running' && inEye() && underground() &&
    !behind() && !isElectronicsIII() && !finalCavernIII(hero);
  const equipped=!!(net?.mine?.gear&8);
  const drill=active && equipped;
  updateDrillTrackIII(drill,!equipped || !underground() || behind() || finalCavernIII(hero));
  updateMineToolsIII(active && !bench && hero && !hero.caught && !hero.recovering ? hero : null);
  if(!active || drill){
    if(mineScoreIII){
      for(const bus of [mineScoreIII.light,mineScoreIII.deep])
        bus.gain.setTargetAtTime(0,bus.context.currentTime,.075);
      mineScoreIII=null;
    }
    return;
  }
  const now=audio.currentTime;
  const depth=hero?.y??net.mine.y;
  const mix=Math.min(1,Math.max(0,(depth-darkDepthIII+48)/48));
  if(!mineScoreIII){
    const light=audio.createGain(),deep=audio.createGain();
    for(const bus of [light,deep]){
      bus.gain.value=0;
      bus.connect(soundOutput(audio));
    }
    mineScoreIII={light,deep,bar:0,next:now+.04};
  }
  const score=mineScoreIII;
  if(score.mix!==mix){
    score.light.gain.setTargetAtTime(2.1*Math.cos(mix*Math.PI/2),now,.7);
    score.deep.gain.setTargetAtTime(2.1*Math.sin(mix*Math.PI/2),now,.7);
    score.mix=mix;
  }
  if(score.next<now+.15){
    const start=Math.max(now,score.next);
    minePhraseIII(score,start);
    score.next=start+5.76;
  }
}

// Primary contact, playback speed and loose material released on breakage.
const mineMaterialsIII=[
  null,
  ['Wood',.88,'Chip'], ['Scrape',1.25,'Gravel'], ['Rock',1.04,'Gravel'],
  ['Pick',1.14,'Chip'], ['Chip',1.42,'Pick'], ['Pick',.94,'Rock'],
  ['Soil',.82,'Gravel'], ['Scrape',.72,'Soil'], ['Rock',.79,'Pick'],
  ['Chip',.76,'Gravel'], ['Pick',.69,'Chip'], ['Rock',.66,'Soil'],
  ['Rock',1.2,'Chip'], ['Wood',.68,'Scrape'], ['Rock',.74,'Wood']
];
function digSoundIII(kind,broken){
  const audio=fxAudio;
  if(!sound || audio?.state!=='running')return;
  const [hit,speed,debris]=mineMaterialsIII[kind];
  const bus=soundOutputs.get(audio)||soundOutput(audio);
  const rate=speed*(.91+Math.random()*.18);
  workshopVoice(bus,'mine'+hit,rate,broken?.128:.078);
  if(broken){
    const delay=.035+Math.random()*.045;
    workshopVoice(bus,'mine'+debris,.84+Math.random()*.38,debris==='Gravel'?.042:.054,false,audio.currentTime+delay);
  }
}

function craftVictoryIII(){
  if(!sound || fxAudio?.state!=='running')return;
  const bus=soundOutput(fxAudio),start=fxAudio.currentTime;
  for(const [beat,note] of [[0,50],[0,62],[1,66],[2,69],[3.5,73],[5,74],[5,57],[5,66],[5,69]]){
    const at=start+beat*.135;
    mineNoteIII(bus,at,note,.048,.012,beat===5?2.3:1.1,(note-62)/48);
    mineNoteIII(bus,at,note+12,.012,.008,.65,.15,4);
  }
}
let drillLoopIII,ropeLoopIII,ropeStartIII,lastHeightIII;
function updateMineToolsIII(h){
  const audio=fxAudio;
  if(!audio)return;
  const now=audio.currentTime;
  const bus=soundOutputs.get(audio)||soundOutput(audio);
  if(h?.drilling && !drillLoopIII){
    drillLoopIII=workshopVoice(bus,'mineDrill',.42,0,true);
    drillLoopIII.rate.setTargetAtTime(1.08,now,.32);
    drillLoopIII.volume.setTargetAtTime(.14,now,.13);
  }else if(!h?.drilling && drillLoopIII){
    drillLoopIII.rate.setTargetAtTime(.26,now,.22);
    drillLoopIII.volume.setTargetAtTime(0,now,h?.tool===3?.16:.025);
    drillLoopIII.source.stop(now+.8);
    drillLoopIII=null;
  }
  if(h?.climb && h.y<lastHeightIII){
    ropeStartIII??=lastHeightIII;
    const rate=.72+Math.min(1.18,(ropeStartIII-h.y)/240);
    if(!ropeLoopIII){
      ropeLoopIII=workshopVoice(bus,'mineRope',rate,0,true);
      ropeLoopIII.volume.setTargetAtTime(.105,now,.035);
    }
    ropeLoopIII.rate.setTargetAtTime(rate,now,.065);
  }else if(ropeLoopIII){
    ropeLoopIII.volume.setTargetAtTime(0,now,.025);
    ropeLoopIII.source.stop(now+.15);
    ropeLoopIII=null;
  }
  if(!h?.climb)ropeStartIII=null;
  lastHeightIII=h?.y;
}
