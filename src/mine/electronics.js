// The electronics station shares the kiln's turntable and projection.
const labXIII=424;
const isElectronicsIII=()=>blueprintIII?.id===8 || blueprintIII?.id===3;
const labDemoIII=()=>['#electronique','#foreuse','#pwm','#reservoir','#forage'].includes(location.hash);
const labPartsIII=[], drillPartsIII=[];
function componentIII(list,stage,ore,x,y,z,w,h,d){
  list.push({stage,ore,x,y,z,w,h,d});
}
for(const x of [-1,1]){
  for(const z of [-.65,.65]){
    for(let layer=0;layer<4;layer++)
      componentIII(labPartsIII,layer,2,x,layer*.65/4,z,1,.65/4,1);
    componentIII(labPartsIII,4,0,x,.65,z,.46,1.35,.46);
  }
  componentIII(labPartsIII,5,2,x*.83,2,0,1.66,.38,2.4);
  for(let layer=0;layer<6;layer++)
    componentIII(labPartsIII,6+layer,5,x*1.14,2.38+layer*1.66/6,-.49,.62,1.66/6,.85);
  componentIII(labPartsIII,12,4,x*.48,2.38,.67,.8,.24,.55);
}
componentIII(labPartsIII,6,4,0,2.38,-.49,1.5,1.48,.78);
componentIII(labPartsIII,13,5,0,4.04,-.49,3,.25,.96);
// Upright auger, crystal cutting head, motor, twin grips and hopper.
componentIII(drillPartsIII,0,4,0,0,0,.33,.62,.33);
for(let i=0;i<4;i++){
  const w=.54+i*.19;
  componentIII(drillPartsIII,i+1,i%2?3:4,0,.62+i*.32,0,w,.32,w);
}
componentIII(drillPartsIII,5,3,0,1.9,0,1.7,.35,1.55);
componentIII(drillPartsIII,6,5,0,2.25,0,1.55,1.34,1.4);
for(const x of [-1,1]){
  componentIII(drillPartsIII,7,3,x*1.02,2.82,0,.5,.37,.45);
  componentIII(drillPartsIII,8,5,x*1.42,2.13,0,.31,1.08,.54);
}
for(const z of [-1,1])componentIII(drillPartsIII,7,4,0,2.5,z*.76,.95,.77,.13);
componentIII(drillPartsIII,9,3,0,3.59,0,1.8,.31,1.66);
componentIII(drillPartsIII,10,5,0,3.9,0,1.32,.68,1.24);
// Use arithmetic to keep assembly flags beyond the 32-bit bitwise limit.
const assembledIII=(mask,i)=>Math.floor(mask/2**i)%2!==0;
const modelIII=id=>id===8?labPartsIII:drillPartsIII;
const materialsIII=id=>id===8?[2,0,5,4]:[4,3,5];
function openAssemblyIII(id){
  blueprintIII={id,angle:-.55,mode:'build',mask:net.mine.assembly||0};
}
function openLabIII(){
  const m=net.mine;
  if(Math.abs(hero.x-labXIII)>=35 || Math.abs(hero.y-56)>=10)return mineTip('Approche de l’atelier électronique');
  if(m.gear&8)return mineTip('Foreuse équipée');
  clearHands();
  hero.crafted=null;
  bench=true;
  blueprintIII={id:3,mode:m.motor?.wired?'fuel':m.motor?'patch':'cost'};
}
function newMotorIII(){
  return {links:[-1,-1,-1],rate:1,level:2,targetRate:2+Math.floor(Math.random()*3),
    round:0,note:0,targetNote:1+Math.floor(Math.random()*3),targetLevel:Math.random()<.5?1:3,reverse:Math.random()<.5,fuel:0};
}
function startLabDemoIII(){
  const lab=location.hash==='#electronique',m=net.mine;
  Object.assign(m,{workshop:true,gear:lab?247:503,x:lab?304:labXIII,ground:true,
    bag:lab?[20,0,62,30,35,75,0,10]:[0,0,0,30,15,25,0,10]});
  if(location.hash==='#forage'){
    Object.assign(m,{gear:511,x:340,y:57*8,bag:Array(8).fill(0)});
    for(let row=7;row<57;row++)
      for(let col=41;col<=43;col++)m.holes[row*pitW+col]=1;
    return;
  }
  mineStep(0);
  if(lab){toggleBench();mineRecipe(8);return;}
  openLabIII();
  openAssemblyIII(3);
  if(location.hash!=='#foreuse'){
    installMotorIII(m);
    if(location.hash==='#reservoir'){m.motor.wired=true;blueprintIII.mode='fuel';}
  }
}
function installMotorIII(m){
  for(const [id,n] of toolsIII[3][2])if(id!==7)m.bag[id]-=n;
  m.motor=newMotorIII();
  blueprintIII={id:3,mode:'patch'};
  write();
}
function assemblyStageIII(b){
  return Math.min(...modelIII(b.id).map((s,i)=>assembledIII(b.mask,i)?Infinity:s.stage));
}
function assemblyTargetIII(b,d){
  const stage=assemblyStageIII(b);
  let hit=-1,best=21;
  modelIII(b.id).forEach((s,i)=>{
    if(s.stage!==stage || assembledIII(b.mask,i) || s.ore!==d.ore || !kilnReachIII(b.angle,s))return;
    const [x,y]=kilnPointIII(b.angle,s.x,s.y+s.h/2,s.z);
    const dist=Math.hypot(x-d.x,y-d.y);
    if(dist<best){best=dist;hit=i;}
  });
  return hit;
}
const portsIII=[[84,69],[84,141],[179,104],[127,78],[127,131],[215,104]];
const portAtIII=(x,y)=>portsIII.findIndex(([a,c])=>Math.hypot(x-a,y-c)<14);
// Each input holds one output number. The comparator is high while + exceeds −.
function signalIII(p,u,target=false){
  const ramp=(u*(target?p.targetRate:p.rate))%1,threshold=(target?p.targetLevel:p.level)/4;
  if(target)return Number(p.reverse?ramp>threshold:threshold>ramp);
  const [plus,minus,out]=p.links;
  const values=[ramp,threshold];
  if(plus>=0 && minus>=0)values.push(Number(values[plus]>values[minus]));
  return values[out]??0;
}
function socketSoundIII(unplug=false){
  const audio=fxAudio;
  if(!sound || audio?.state!=='running')return;
  const rate=audio.sampleRate;
  const buffer=audio.createBuffer(1,Math.ceil(rate*.09),rate);
  const samples=buffer.getChannelData(0);
  let noise=0;
  for(let i=0;i<samples.length;i++){
    const t=i/rate;
    noise=.72*noise+.28*(Math.random()*2-1);
    const contact=t-(unplug?.028:.014);
    samples[i]=.16*noise*Math.exp(-t*135);
    if(contact>=0){
      const body=Math.sin(2*Math.PI*(unplug?460:290)*contact);
      samples[i]+=(.07*body+.19*noise)*Math.exp(-contact*95);
    }
  }
  const click=audio.createBufferSource();
  click.buffer=buffer;
  click.connect(soundOutputs.get(audio)||soundOutput(audio));
  click.start();
}
function motorMelodyIII(b,p){
  const audio=fxAudio;
  if(audio?.state!=='running')return;
  const now=audio.currentTime;
  const root=pwmNotesIII[p.note??0];
  const motif=[0,7,12,15,14,7,3,10,0,7,15,19,14,12,7,3];
  if(!b.music){
    const bus=audio.createGain();
    bus.connect(soundOutputs.get(audio)||soundOutput(audio));
    b.music={bus,next:now,index:0};
  }
  const music=b.music;
  if(music.next>now+.06)return;
  const start=Math.max(now,music.next);
  const step=music.index;
  const hz=root*2**(motif[step]/12);
  music.index=(step+1)%motif.length;
  music.next=start+(step%4===0?.85:step%4===3?.65:.42);
  for(const [ratio,volume,tail] of [[1,.012,1.35],[2,.003,.55],[3,.0015,.27]]){
    const tone=audio.createOscillator(),gain=audio.createGain();
    tone.frequency.value=hz*ratio;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(volume,start+.045);
    gain.gain.exponentialRampToValueAtTime(.00001,start+tail);
    tone.connect(gain).connect(music.bus);
    tone.start(start);
    tone.stop(start+tail);
  }
}
function stopPWMIII(b){
  if(b?.music){
    const gain=b.music.bus.gain;
    gain.setTargetAtTime(0,fxAudio.currentTime,.035);
    b.music=null;
  }
  stopSignalIII(b);
}
function stopSignalIII(b){
  if(!b?.previewVoice)return;
  const {voice,gain}=b.previewVoice;
  const now=voice.context.currentTime;
  gain.gain.setTargetAtTime(0,now,.012);
  voice.stop(now+.065);
  b.previewVoice=null;
}
function updatePWMIII(b,p){
  if(b.listenPWM===false || !sound){stopPWMIII(b);return;}
  motorMelodyIII(b,p);
  const signature=[p.targetRate,p.targetLevel,p.reverse,p.rate,p.level,p.note,p.targetNote,...p.links].join();
  if(b.previewVoice?.signature===signature)return;
  stopSignalIII(b);
  b.previewVoice=listenPWMIII(p,signature);
}
const pwmNotesIII=[147,165,196,220];
function listenPWMIII(p,signature){
  const audio=fxAudio;
  if(!sound || audio?.state!=='running')return;
  const length=audio.sampleRate;
  const buffer=audio.createBuffer(2,length,length);
  const smoothing=1-Math.exp(-1/(length*.014));
  for(const [channel,target] of [[0,true],[1,false]]){
    const data=buffer.getChannelData(channel);
    // Whole cycles per loop keep the carrier phase continuous.
    const pitch=pwmNotesIII[(target?p.targetNote:p.note)??0];
    let envelope=signalIII(p,1-1/length,target);
    for(let i=0;i<length;i++){
      const u=i/length;
      envelope+=(Math.max(0,Math.min(1,signalIII(p,u,target)))-envelope)*smoothing;
      data[i]=Math.sin(2*Math.PI*pitch*u)*envelope*.075;
    }
  }
  const voice=audio.createBufferSource();
  voice.buffer=buffer;
  voice.loop=true;
  const gain=audio.createGain();
  gain.gain.setValueAtTime(0,audio.currentTime);
  gain.gain.setTargetAtTime(1,audio.currentTime,.018);
  voice.connect(gain).connect(soundOutputs.get(audio)||soundOutput(audio));
  voice.start();
  return {voice,gain,signature};
}
function matchedIII(p){
  return (p.note??0)===(p.targetNote??0) && p.links[2]===2 && p.links[0]>=0 && p.links[1]>=0 &&
    Array.from({length:96},(_,i)=>(i+.5)/96).every(u=>signalIII(p,u)===signalIII(p,u,true));
}
function compatiblePortsIII(a,c){
  if(a<0 || c<0 || (a<3)===(c<3))return false;
  return Math.min(a,c)<2 || Math.max(a,c)===5;
}
function patchCableIII(p,a,c){
  if(a>=3 && c>=3 && a!==c && p.links[a-3]>=0){
    const from=p.links[a-3],to=p.links[c-3];
    if(!compatiblePortsIII(from,c) || (to>=0 && !compatiblePortsIII(to,a)))return;
    p.links[a-3]=to;
    a=from;
  }
  if(!compatiblePortsIII(a,c))return;
  const src=Math.min(a,c),dest=Math.max(a,c)-3;
  p.links[dest]=src;
  socketSoundIII();haptic(15);
}
function electronicsInputIII(e,x,y){
  const m=net.mine,b=blueprintIII,p=m.motor;
  if(b.locked!=null)return;
  if(e.type==='pointerdown'){
    if(b.drag)return;
    const d={id:e.pointerId,x,y,start:x,angle:b.angle,offset:e.pointerType==='touch'?20:0};
    if(b.mode==='cost'){
      if(y<122 || y>168 || x<83 || x>237)return;
      if(toolsIII[3][2].every(([id,n])=>id===7 || m.bag[id]>=n))openAssemblyIII(3);
      else clank(68,.18);
      return;
    }
    if(b.mode==='patch'){
      if(x>=204 && x<=300 && y>=171 && y<=193){
        b.listenPWM=b.listenPWM===false;
        updatePWMIII(b,p);
        return;
      }
      if(x>=109 && x<=197 && y>=160 && y<=193){
        b.selected=null;
        if(matchedIII(p)){
          b.locked=worldClock;
          forestPickupSound(2);
          haptic([35,55,65]);
        }else{
          b.failed=worldClock;
          clank(72,.22);
          haptic([50,35,50]);
        }
        return;
      }
      if(x>=116 && x<=190 && y>=144 && y<161 && (x<=138 || x>=168)){
        p.note=Math.max(0,Math.min(pwmNotesIII.length-1,(p.note??0)+(x<=138?-1:1)));
        write();return;
      }
      d.port=portAtIII(x,y);
      if(d.port<0){
        const row=[89,161].findIndex(c=>Math.abs(y-c)<13);
        if(row<0 || x<17 || x>76)return;
        const key=row?'level':'rate';
        p[key]=Math.max(1,Math.min(row?3:4,p[key]+(x<46?-1:1)));
        socketSoundIII(true);
        write();return;
      }
    }else if(b.mode==='fuel'){
      if(!m.bag[7] || x<216 || y<89 || y>160)return;
    }else{
      d.ore=materialsIII(b.id).find((_,j)=>x>=232 && Math.abs(y-49-j*36)<18);
    }
    b.drag=d;return;
  }
  const d=b.drag;
  if(!d || d.id!==e.pointerId)return;
  if(e.type==='pointercancel'){b.drag=null;return;}
  d.x=x;d.y=y-(d.ore!=null || b.mode==='fuel'?d.offset:0);
  if(b.mode==='build' && d.ore==null)b.angle=d.angle+(x-d.start)*.026;
  if(e.type!=='pointerup')return;
  b.drag=null;
  if(b.mode==='patch'){
    const end=portAtIII(x,y);
    if(end===d.port){
      if(b.selected!=null && b.selected!==end){
        patchCableIII(p,b.selected,end);b.selected=null;
      }else if(end>=3 && p.links[end-3]>=0){
        p.links[end-3]=-1;b.selected=null;socketSoundIII(true);
      }else b.selected=b.selected===end?null:end;
    }else{patchCableIII(p,d.port,end);b.selected=null;}
    write();return;
  }
  if(b.mode==='fuel'){
    if(Math.abs(x-150)>39 || Math.abs(d.y-57)>25)return;
    m.bag[7]--;p.fuel++;
    forestFoley('forestStone',.7+p.fuel*.08,.78);haptic(24);
    if(p.fuel===10){
      delete m.motor;
      m.gear|=8;
      blueprintIII=null;
      completedIII(3);
      return;
    }
    write();return;
  }
  if(d.ore==null)return;
  const hit=assemblyTargetIII(b,d);
  if(hit<0){clank(80,.09);return;}
  b.mask+=2**hit;
  m.assembly=b.mask;
  forestFoley('forestStone',.9+hit*.045,.65);haptic(18);
  if(assemblyStageIII(b)===Infinity){
    delete m.assembly;
    if(b.id===8){blueprintIII=null;finishToolIII(8);}
    else installMotorIII(m);
  }else write();
}
function electronicsStepIII(m){
  const b=blueprintIII;
  if(b.mode==='patch')updatePWMIII(b,m.motor);
  if(b.mode!=='patch' || b.locked==null || worldClock-b.locked<1.15)return;
  const p=m.motor;
  delete b.locked;
  p.round=(p.round??0)+1;
  if(p.round===3){
    stopPWMIII(b);
    p.wired=true;
    b.mode='fuel';
  }else{
    // Keep the live patch. Each new motor speed requires a different pulse and polarity.
    const rates=[2,3,4].filter(rate=>rate!==p.targetRate);
    p.targetRate=rates[Math.floor(Math.random()*rates.length)];
    p.targetLevel=p.targetLevel===2?(Math.random()<.5?1:3):2;
    p.reverse=!p.reverse;
    p.targetNote=((p.targetNote??0)+1+Math.floor(Math.random()*3))%pwmNotesIII.length;
  }
  write();
}

function labSpriteIII(g,t){
  const {r}=caveBrush(g);
  r(-17,-17,34,17,'#130f19');
  for(const x of [-15,10]){
    r(x,-13,5,12,'#8b4e36');r(x,-11,2,9,'#d49757');
    r(x-1,-4,7,4,'#89818a');
    r(x,-28,6,12,'#963a2b');
    for(let i=0;i<4;i++)r(x,-27+3*i,6,1,'#ff9d56');
  }
  r(-16,-31,33,4,'#b65534');r(-15,-31,31,1,'#ffb970');
  r(-10,-28,20,12,'#233c4b');r(-8,-27,16,9,'#10252b');
  for(let i=0;i<16;i++)r(i-8,-22+(Math.sin(i*.8+t*4)>0?2:-2),1,1,'#7effd9');
  r(-18,-16,36,4,'#796f78');r(-18,-16,36,1,'#e1caa7');
  for(let i=0;i<5;i++)r(-7+i*3,-14,2,1,i%2?'#e98a45':'#baffeb');
}
const metalIII={
  0:['#efaf68','#985334','#66362a'],
  2:['#c9b9ac','#857d83','#514959'],
  3:['#ffdf77','#ce7c28','#8a4524'],
  4:['#aefff7','#369eaa','#19536a'],
  5:['#ff9d60','#c65a38','#783029']
};
function electronicsModelIII(g,poly,id,angle,mask,ghost=-1,fuel=0){
  const project=(x,y,z)=>kilnPointIII(angle,x,y,z);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  // Assembly steps do not determine visibility. The monitor, pillars and
  // controls sit on the same worktop, so sort them back to front together.
  const layer=s=>{
    if(id===8 && s.stage>=6 && s.stage<=12)return 6;
    if(id===3 && s.stage>=6 && s.stage<=8)return 6;
    return s.stage;
  };
  const pieces=modelIII(id).map((s,i)=>({s,i,depth:project(s.x,0,s.z)[2]}))
    .filter(({i})=>i===ghost || assembledIII(mask,i))
    .sort((a,b)=>layer(a.s)-layer(b.s) || a.depth-b.depth || a.s.y-b.s.y);
  for(const {s,i} of pieces){
    const {x,y,z,w,h,d,ore}=s,pal=metalIII[ore];
    const face=(height,scale=1)=>corners.map(([u,v])=>project(x+u*w*.5*scale,height,z+v*d*.5*scale));
    const top=face(y+h),bot=face(y),edge=i===ghost?'#fff7cd':'#191324';
    g.save();
    if(i===ghost)g.globalAlpha=.58;
    for(let k=0;k<4;k++){
      const l=(k+1)%4;
      if(top[k][0]<top[l][0])continue;
      poly([bot[k],bot[l],top[l],top[k]],pal[1+k%2],edge);
      const stripe=(f,c)=>{
        const pts=face(y+h*f);
        g.strokeStyle=c;g.lineWidth=1;
        g.beginPath();g.moveTo(...pts[k].slice(0,2));g.lineTo(...pts[l].slice(0,2));g.stroke();
      };
      if(h>.3)stripe(.86,pal[0]);
      if(ore===5 && h>1)for(let j=1;j<=4;j++)stripe(j*.16,'#4c2631');
      if(ore===4 && h>.7){
        const a=top[k],b=top[l];
        for(let j=2;j<15;j++){
          const u=j/16;
          g.fillStyle='#bdfff3';
          g.fillRect(a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])+h*(j%6<3?7:11),2,1.3);
        }
      }
    }
    poly(top,pal[0],edge);
    if(ore===2)poly(face(y+h,.85),'#ab9d98');
    if(id===3 && s.stage===10){
      poly(face(y+h,.8),'#201827',edge);
      for(let j=0;j<fuel;j++){
        const [a,c]=project((j%3-1)*.29,y+h+.06+Math.floor(j/3)*.07,(Math.floor(j/3)-1)*.2);
        poly([[a-6,c],[a-2,c-5],[a+5,c-3],[a+6,c+2],[a,c+4]],'#544558',edge);
        g.fillStyle='#b9acb4';g.fillRect(a-2,c-3,4,1);
      }
    }
    g.restore();
  }
}
function drawElectronicsIII(g,b,m,t,ui){
  const {panel,text,gem,poly}=ui,{r}=caveBrush(g);
  const amber='#ffbc63',mint='#84fee0',ivory='#ffebc1',ink='#100f19';
  const d=b.drag,p=m.motor;
  r(13,29,294,163,'#191a26');
  for(let i=0;i<29;i++)for(let j=0;j<15;j++)r(20+i*10,34+j*10,1,1,'#51404a');
  const model=(a,c,scale,id,angle,mask,preview=-1,fuel=0)=>{
    g.save();g.translate(a,c);g.scale(scale,scale);g.translate(-150,-97);
    electronicsModelIII(g,poly,id,angle,mask,preview,fuel);g.restore();
  };
  if(b.mode==='cost'){
    text(160,47,'FOREUSE',amber,14);
    model(70,98,.85,3,-.56,-1);
    toolsIII[3][2].forEach(([id,n],i)=>{
      const y=65+i*16;
      gem(134,y,id);text(145,y+3,oreNames[id],ivory,10,'left');
      text(247,y+3,m.bag[id]+' / '+n,m.bag[id]>=n?mint:amber,10);
    });
    const ok=toolsIII[3][2].every(([id,n])=>id===7 || m.bag[id]>=n);
    panel(83,126,154,35,ok?mint:'#76544d');
    text(160,148,ok?'Assembler':'Métaux manquants',ok?mint:amber,12);
    text(160,183,'Le charbon se charge après le câblage',ivory,9);
    return;
  }
  if(b.mode==='patch'){
    const locked=b.locked!=null;
    const failed=!locked && t-(b.failed??-2)<.65;
    const status=locked?mint:failed?'#ff7059':amber;
    function trace(x,y,w,h,fn,color){
      r(x-2,y-2,w+4,h+4,'#08151c');
      for(let j=0;j<=4;j++){
        r(x+w*j/4,y,1,h,'#20343c');r(x,y+h*j/4,w,1,'#20343c');
      }
      g.beginPath();
      for(let j=0;j<w;j++)g.lineTo(x+j,y+h-h*fn((j+.5)/w));
      g.strokeStyle=color;g.lineWidth=1.6;g.stroke();
      r(x+(t*.6%1)*w,y,1,h,'#b2fffa50');
    }
    for(let i=0;i<2;i++){
      const y=33+i*72,c=i?mint:amber;
      panel(17,y,76,68,'#85634b');
      text(52,y+11,i?'SEUIL':'RAMPE',c,9);
      trace(25,y+17,46,22,u=>i?p.level/4:u*p.rate%1,c);
      for(const x of [30,63]){
        panel(x-11,y+45,22,20,c);text(x,y+59,x===30?'−':'+',ivory,12);
      }
    }
    panel(116,51,74,108,'#a98059');
    text(153,64,'COMPARER',ivory,9);
    poly([[144,81],[144,128],[172,104]],'#493845',amber);
    text(151,99,'+',ivory,11);text(151,118,'−',ivory,11);
    panel(116,143,23,17,amber);panel(167,143,23,17,amber);
    text(127,155,'−',ivory,11);text(179,155,'+',ivory,11);
    text(153,154,'NOTE',ivory,8);
    panel(204,33,99,140,locked?mint:'#776854');
    text(249,46,'CIBLE '+((p.round??0)+1)+'/3',amber,9);
    trace(214,54,80,31,u=>signalIII(p,u,true),amber);
    text(250,107,locked?'SYNCHRO':failed?'ÉCART':'MOTEUR',failed?status:mint,10);
    trace(214,122,80,34,u=>signalIII(p,u),mint);
    text(288,46,'G',amber,9);
    text(288,107,'D',mint,9);
    const colors=[amber,mint,'#f48480'];
    function cable(a,c,color){
      const [x,y]=a,[u,v]=c;
      g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x,y+26,u,v+22,u,v);
      g.lineWidth=5;g.strokeStyle=ink;g.stroke();g.lineWidth=2.6;g.strokeStyle=color;g.stroke();
    }
    const grabbed=d?.port??b.selected??-1;
    const origin=grabbed>=3?p.links[grabbed-3]:grabbed;
    const lifted=d && grabbed>=3 && origin>=0;
    p.links.forEach((src,i)=>{
      if(src>=0 && !(lifted && i+3===grabbed))cable(portsIII[src],portsIII[i+3],colors[src]);
    });
    if(d){
      const anchor=lifted?origin:grabbed;
      cable(portsIII[anchor],[d.x,d.y],colors[anchor]||ivory);
    }
    portsIII.forEach(([x,y],i)=>{
      const src=i<3?i:p.links[i-3];
      const destination=grabbed>=3 && origin>=0
        ? i>=3 && i!==grabbed && compatiblePortsIII(origin,i) && (src<0 || compatiblePortsIII(src,grabbed))
        : compatiblePortsIII(grabbed,i);
      if(i===grabbed || destination){
        g.beginPath();
        g.arc(x,y,destination && d && portAtIII(d.x,d.y)===i?12:10,0,Math.PI*2);
        g.lineWidth=i===grabbed?2.5:1.5;
        g.strokeStyle=i===grabbed?(colors[origin]||ivory):ivory;
        g.stroke();
      }
      for(const [rad,c] of [[8,i===b.selected || i===d?.port?ivory:'#826f63'],[6,ink],[3,colors[src]||'#57464a']]){
        g.beginPath();g.arc(x,y,rad,0,Math.PI*2);g.fillStyle=c;g.fill();
      }
    });
    panel(109,162,88,27,status);
    text(153,180,locked?'VALIDÉ':'TESTER',status,11);
    const listening=b.listenPWM!==false;
    panel(204,174,99,16,listening?mint:'#6e625d');
    text(253,185,listening?'SON ON':'SON OFF',listening?mint:ivory,9);
    if(failed){
      for(let j=0;j<80;j++){
        const u=(j+.5)/80;
        if(signalIII(p,u)!==signalIII(p,u,true))r(214+j,159,1,4,status);
      }
    }
    return;
  }
  if(b.mode==='fuel'){
    text(58,53,'RÉSERVOIR',amber,10);
    for(let j=0;j<10;j++)r(37,140-8*j,40,6,j<p.fuel?amber:'#4d3940');
    text(57,162,p.fuel+' / 10',ivory,11);
    model(150,97,1,3,-.48,-1,-1,p.fuel);
    g.strokeStyle='#ffcb73';g.lineWidth=1.4;g.globalAlpha=.6+.35*Math.sin(5*t);
    g.beginPath();g.ellipse(150,57,33,17,0,0,2*Math.PI);g.stroke();g.globalAlpha=1;
    panel(216,89,80,70,'#99725b');
    for(let i=0;i<Math.min(m.bag[7],10);i++)gem(233+i%4*13,130-Math.floor(i/4)*11,7);
    text(256,150,'× '+m.bag[7],ivory,10);
    if(d){g.save();g.translate(d.x,d.y);g.scale(2,2);gem(0,0,7);g.restore();}
    text(160,186,m.bag[7]?'Glisse le charbon dans le réservoir':'Retourne au four pour produire du charbon',ivory,9);
    return;
  }
  const parts=modelIII(b.id),stage=assemblyStageIII(b);
  panel(17,34,64,76,'#745a4c');
  text(49,46,'MODÈLE',amber,9);
  model(49,78,.39,b.id,-.54,-1);
  const platform=[[-1.75,-1.3],[1.75,-1.3],[1.75,1.3],[-1.75,1.3]]
    .map(([x,z])=>kilnPointIII(b.angle,x,0,z));
  poly(platform,'#393442','#958276');
  const hit=d?.ore!=null?assemblyTargetIII(b,d):-1;
  model(150,97,1,b.id,b.angle,b.mask,hit);
  materialsIII(b.id).forEach((ore,j)=>{
    const y=49+j*36,left=parts.filter((s,i)=>s.ore===ore && !(assembledIII(b.mask,i)));
    const active=left.some(s=>s.stage===stage);
    panel(233,y-16,68,32,active?amber:'#554650');
    g.save();g.translate(249,y);g.scale(1.9,1.9);gem(0,0,ore);g.restore();
    text(279,y+4,'× '+left.length,active?ivory:'#998991',11);
  });
  const n=parts.filter((_,i)=>assembledIII(b.mask,i)).length;
  text(48,135,n+' / '+parts.length,mint,11);
  if(d?.ore!=null && hit<0){
    g.save();g.translate(d.x,d.y);g.scale(2.4,2.4);gem(0,0,d.ore);g.restore();
  }
  text(160,186,'Glisse les pièces · Tourne pour atteindre le dos',ivory,9);
}
