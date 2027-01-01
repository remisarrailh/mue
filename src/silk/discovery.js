// The combat clock stays frozen while the camera coasts to a stop.
// The projected road keeps the distance covered when control returns.
const trailApproach=2.65, trailDeparture=1.5;
const trailEase=v=>{const f=silkClamp(v,0,1);return f*f*(3-2*f);};
function trailCountdownBeep(go=false){
  if(!sound||fxAudio?.state!=='running')return;
  const a=fxAudio, t=a.currentTime, duration=go?.32:.14;
  const tone=a.createOscillator(), gain=a.createGain();
  tone.frequency.value=go?1046.5:523.25;
  gain.gain.setValueAtTime(0,t);
  gain.gain.linearRampToValueAtTime(.105,t+.008);
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  tone.connect(gain).connect(soundOutputs.get(a)||soundOutput(a));
  tone.start(t);
  tone.stop(t+duration);
}
function trailCue(){
  if(!sound||fxAudio?.state!=='running')return;
  const a=fxAudio, out=soundOutputs.get(a)||soundOutput(a);
  for(const [hz,delay] of [[392,0],[587.33,.16],[880,.42]]){
    const t=a.currentTime+delay;
    for(const partial of [1,2.01,3.98]){
      const o=a.createOscillator(),v=a.createGain();
      o.frequency.value=hz*partial;
      v.gain.setValueAtTime(.0001,t);
      v.gain.exponentialRampToValueAtTime(.082/partial**2,t+.025);
      v.gain.exponentialRampToValueAtTime(.0001,t+1.6);
      o.connect(v).connect(out);
      o.start(t);o.stop(t+1.62);
    }
  }
}
function trailTransition(out,h,dt){
  const e=h.stop, leaving=!!e.leaving;
  const duration=leaving?trailDeparture:trailApproach;
  const prev=e.clock;
  e.clock=Math.min(duration,prev+dt);
  const u=e.clock/duration;
  e.focus=leaving?1-u:u;
  if(!leaving&&!e.announced&&prev<.48&&e.clock>=.48)trailCue();
  if(leaving&&u>=1){
    if(h.trip)net.silk.coast=(net.silk.coast||0)+(trailApproach+trailDeparture)/3;
    trailResume(h);
    hollowButtons=[];
    write();
    return;
  }
  if(e.focus<1){
    const coast=leaving?trailApproach/3+duration*u**3/3:duration*(1-(1-u)**3)/3;
    const s=h.trip?net.silk:trailCruise;
    paintSilkRoad(out,s,h.trip||{id:e.id},coast);
    out.fillStyle='rgba(15,9,32,'+(.35*trailEase(e.focus*2))+')';
    out.fillRect(0,0,320,198);
  }
}
const trailCruise={
  x:0,y:52,aimX:0,aimY:52,score:0,lives:silkMaxLives,time:0,running:true,
  trail:Array.from({length:10},()=>({x:0,y:52})),
  bolts:[],enemies:[],sparks:[]
};
function trailMural(ui,t){
  const {box,glow,oval,line}=ui;
  const shade='#472132',rust='#874030',ochre='#d78145',bone='#ffe4a0',sun='#ffce4d';
  // Rock strata and weathered edges.
  for(let n=0;n<28;n++){
    const x=40+n*20, y=88+Math.round(4*Math.sin(n*2.7)+.00035*(x-320)**2);
    box(x,y,21,222-y,shade);
    box(x,y,21,210-y,n%4?'#944636':'#8c4033');
    box(x,y,21,5,ochre);
    box(x,y+5,21,7,'#b55f3a');
    for(let k=0;k<8;k++)box(x+(k*7)%17,y+14+(n*21+k*33)%(188-y),3+(k*5)%14,2,k%3?rust:'#aa5737');
    box(x,209,21,5,ochre);
    box(x,214,21,4,rust);
  }
  for(const x of [70,192,368,552]){
    line(x,109,x+10,125,shade,3);line(x+10,125,x+5,138,shade,2);
  }
  // Sun and concentric rays over the migration.
  for(let k=0;k<16;k++){
    const a=k*Math.PI/8;
    line(495+24*Math.sin(a),144+24*Math.cos(a),495+33*Math.sin(a),144+33*Math.cos(a),sun,3);
  }
  glow(495,144,55,'#ffb12f8a');
  oval(495,144,21,21,sun);oval(495,144,15,15,rust);oval(495,144,10,10,bone);
  function glyph(x,y,r){
    for(let n=0;n<7;n++){
      const u=x+n*r*1.72,v=y+Math.round(Math.sin(n*.9)*r*.52);
      line(u,v,u-r*.5,v+r*1.55,bone,Math.max(2,r*.33));
      oval(u,v,r,r,bone);
      oval(u,v,r*.67,r*.69,rust);
      box(u-1,v-r*.45,2,r*.8,bone);
    }
    const a=x+r*12;
    for(const d of [-1,1])line(a,y,a+d*r*1.6,y-2.2*r,bone,2);
    oval(a,y,r*1.7,r*1.55,bone);
    oval(a,y,r*1.3,r*.86,shade);oval(a,y,r*.33,r*.75,sun);
  }
  glyph(94,147,10);glyph(272,140,8);glyph(385,151,5);
  for(let j=0;j<5;j++)glyph(110+65*j,113,3);
  for(let j=0;j<11;j++){
    const x=89+45*j,y=184+4*Math.sin(j*3.6),f=.5+.5*Math.sin(t*2-j*.6);
    box(x-1,y,3,14,bone);line(x,y+10,x+7,y+6,sun,2);
    glow(x,y,16+6*f,'#ffcf495e');
    for(let k=0;k<5;k++)oval(x+6*Math.sin(k*1.257),y+6*Math.cos(k*1.257),4,4,sun);
    oval(x,y,4,4,rust);box(x-1,y-2,3,3,bone);
    box(x+5*Math.sin(j+t),y-9-(j*3+t*9)%13,2,2,bone);
  }
}
const nurseryLines=[
  [204,'Tu as libéré la ','chenille',' sacrée ! Elle seule peut libérer'],
  [225,'ton peuple',' du joug des ','machines','. Malheureusement, la ','chenille'],
  [246,'est la ','seule survivante',' de son espèce.'],
  [272,'Tu as réussi à retrouver la ','Nurserie',', mais elle est vide.'],
  [293,'Pour que la ','chenille',' perpétue sa lignée, il lui faut'],
  [315,'un ','cocon',' de ','soie',', de ','résine',' et de ','pollen','.'],
];
const nurseryText=nurseryLines.map(([, ...parts])=>parts.join('')).join(' ');
function nurseryPrologue({g,text,icon,paper},dt){
  const marks={chenille:'chenille',soie:1,résine:0,pollen:2};
  const accents={'ton peuple':'#91dbff','machines':'#ff887b','seule survivante':'#ffc875',Nurserie:'#c8abff',cocon:'#ffc875'};
  let remaining=hollowRead(nurseryText,-1,dt);
  for(const [y,...parts] of nurseryLines){
    let x=20;
    for(const word of parts){
      if(remaining<=0)return;
      const key=marks[word];
      if(key!=null){
        icon(key,x+9,y,2);
        x+=23;
      }
      text(word.slice(0,remaining),x,y,16,key!=null?hollowEmblems[key][0]:accents[word]||paper);
      remaining-=word.length;
      x+=g.measureText(word).width;
    }
    remaining--; // Space between lines in nurseryText.
  }
}

const nurseryVoices=[
  'Je suis Néa. Nos maisons pendent aux fils que nous tissons. Sans la résine d’Orso, les nœuds lâchent. Sauve nos métiers et tu auras ta soie.',
  'On m’appelle Orso. Nous tirons la résine des profondeurs. Elle scellera ton cocon.',
  'Moi, c’est Silo. Le pollen de nos fleurs dorées nourrira le petit. Elles ne s’ouvrent que la nuit.',
  'Je suis Iri. Nos phares repoussent les ombres. Nos sentinelles peuvent garder tes pistes.'
];
function nurseryIntro(h,ui,dt){
  const {g,box,text,paragraph,icon,button,villager,landscape,ink,paper,gold,jade}=ui;
  const n=h.introStep??0, id=n-1, tribe=hollowClans[id], tint=tribe?.color||gold;
  h.introAge=(h.introAge||0)+dt;
  const f=trailEase(h.introAge/.6);
  box(0,0,640,396,ink);
  if(tribe){
    g.save();
    g.beginPath();g.rect(0,58,640,181);g.clip();
    g.translate(320,149);g.scale(1.09-.09*f,1.09-.09*f);g.translate(-320,-149);
    hollowTerritory(g,id,worldClock);
    g.restore();
    villager(122+26*f,228,5,id,1);
    const item=tribe.resource;
    box(362,166,244,56,ink);box(362,166,4,56,tint);
    icon(item,394,193,3);
    text(hollowResources[item]+(id===3?' + défense':''),419,194,18,tint);
  }else if(n===0){
    g.save();
    g.translate(0,-47);
    landscape();
    g.restore();
  }
  else{
    g.drawImage(hollowDesert(),0,58,640,181);
    for(const [k,[x,y]] of [[112,100],[500,100],[112,196],[500,196]].entries()){
      const c=hollowClans[k];
      for(let j=0;j<13;j++){
        const a=(j+(worldClock*1.4)%1)/13;
        box(320+(x-320)*a,147+(y-147)*a,5,4,ink);
      }
      box(x-85,y-17,170,34,ink);
      text(c.chief,x,y+1,17,c.color,'center');
    }
    box(292,123,56,48,ink);icon('egg',320,147,3);
  }
  const split=n===0?184:238;
  box(0,0,640,58,ink);box(0,split,640,396-split,ink);box(0,split,640,3,tint);
  text(tribe?tribe.name:n?'Les quatre pistes':'La dernière chenille',20,29,21,tint);
  for(let k=0;k<6;k++)box(386+18*k,27,12,5,k===n?tint:'#504358');
  if(n===0)nurseryPrologue(ui,dt);
  else paragraph(tribe?nurseryVoices[id]:
    'Chaque voyage prend du temps. Si une piste tombe, les livraisons cessent. Protège au moins deux régions et rapporte de quoi tisser le cocon.',20,261,598,id);
  function turn(step){
    h.introStep=step;h.introAge=0;hollowChoiceDelay=.25;
    if(step>5){h.page='camp';h.introStep=0;}
  }
  if(n)button(16,338,164,'Précédent',()=>turn(n-1),paper);
  if(n<5)button(193,338,157,'Passer',()=>turn(6),'#b6afc8');
  button(364,338,260,n===5?'Entrer à la Nurserie':n===0?'Découvrir les tribus':'Suite',()=>turn(n+1),jade);
}
