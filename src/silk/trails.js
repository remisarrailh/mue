// A route owns its draw. Only plain data goes in the save, never callbacks.
const trailScenes={
  ribs:['Les arches blanches','Le vent a dénudé les côtes d’une ancienne chenille. Des anneaux de cuivre marquent son dernier voyage.',
    ['Relever la piste','Prélever le cuivre','Passer']],
  painting:['Les mille empreintes','Des centaines de chenilles marchent vers le soleil. Dans leurs traces poussent les fleurs dorées que Silo cultive pour leur pollen.',
    ['Copier pour Silo · 2 soies','Suivre la piste · 1 j','Passer']],
  echo:['Le chant du col','Iri prétend que le col garde la voix des disparus. Une note monte de la gorge. La chenille s’arrête.',
    ['Répondre','Chercher · 1 jour','Passer']],
  nest:['Le nid de sel','Les coques sont fendues, la soie sèche tombe en poussière. Aucun souffle dans le nid.',
    ['Fleurir · 2 pollens','Dévider les fils','Passer']],
  archive:['La chambre des voix','Un cylindre affleure sous les rails de la mine. Son tambour conserve la dernière migration.',
    ['Réparer · 3 résines','Démonter','Passer']],
  storm:['Le mur de sable','Les fanions disparaissent les uns après les autres. Le front de sable avale la piste.',
    ['Traverser','Attendre · 1 jour','Abri · 3 soies']],
  wreck:['Des traces fraîches','Un chariot éventré. Le sable est encore chaud sous les essieux. De petites empreintes partent vers les rochers.',
    ['Fouiller','Suivre · 1 jour','Passer']],
  deserters:['Sans bannière','Trois guetteurs ont quitté le col. Ils demandent un passage vers les jardins. Iri veut les retrouver.',
    ['Les aider','Prévenir Iri','Passer']]
};
function trailDraw(h,id,forced){
  if(!forced&&Math.random()>=.6)return null;
  const local=['painting','archive','nest','echo'][id];
  const pool=['ribs','storm','wreck','deserters',local,local,local];
  const choices=pool.filter(key=>key!==h.lastTrail);
  const key=forced||choices[Math.floor(Math.random()*choices.length)];
  const event={key,id,roll:Math.random()};
  if(h.trip) event.at=silkBossTime()*(.56+Math.random()*.24);
  return event;
}
function trailStop(h,event){
  h.stop={...event,clock:0,focus:0};
  h.lastTrail=event.key;
  h.note='';
  forestKeys.clear();
  silkPointer=null;
  hollowButtons=[];
  hollowSpeech=null;
  hollowChoiceDelay=.45;
  write();
}
function trailResume(h){
  const event=h.stop;
  h.stop=null;
  h.note='';
  if(h.trip){
    const s=net.silk;
    s.shield=Math.max(s.shield,1.3);s.safe=true;
    s.aimX=s.x;s.aimY=s.y;
    s.resumeCountdown=3;
    trailCountdownBeep();
  }else hollowJourney(h,event.to,event.days);
}
function trailChoice(h,n){
  const e=h.stop, s=h.trip?net.silk:null;
  if(e.result)return;
  const pay=cost=>hollowPay(h,cost);
  const wait=()=>{if(h.trip)h.trip.days++;else e.days++;};
  const delay=(amount,message)=>{
    (h.trailMail??=[]).push({day:h.day+3,amount,message});
  };
  const gain=(i,count)=>{h.stores[i]+=count;};
  let result='La chenille reprend la piste.';
  if(n!==2||e.key==='storm')switch(e.key){
    case 'ribs':
      if(!n){
        wait();
        delay([0,5,0],'Les anneaux indiquaient une cache. Soie +5.');
        result='Un jour de détour. Tu envoies les coordonnées à la Nurserie.';
      }else{gain(0,3);result='Le cuivre est échangé contre trois résines. Les marques ont disparu.';}
      break;
    case 'painting':
      if(!n){
        if(!pay([0,2,0]))return;
        delay([0,0,6],'Silo a trouvé les fleurs de la fresque. Pollen +6.');
        result='Tu envoies la copie à Silo. Il reconnaît les fleurs et part chercher du pollen le long de la piste.';
      }else{
        wait();gain(0,5);result='Une journée sur les traces du troupeau disparu. Résine fossile +5.';
      }
      break;
    case 'echo':
      if(!n){
        trailCall(false,true);
        if(s)s.shield=6;
        else gain(1,2);
        result='Le même appel revient, plus faible. Juste son écho. '+(s?'La chenille se redresse. Bouclier 6 s.':'Deux fils vibrent dans la faille. Soie +2.');
      }else{
        wait();gain(2,4);result='Une journée dans la gorge. Rien de vivant, quelques grains d’or. Pollen +4.';
      }
      break;
    case 'nest':
      if(!n){
        if(!pay([0,0,2]))return;
        delay([0,0,7],'Le nid abandonné a fleuri. Pollen +7.');
        result='Tu sèmes le pollen dans les coques vides.';
      }else{gain(1,4);result='Quatre écheveaux. Le vent emporte les dernières coques.';}
      break;
    case 'archive':
      if(!n){
        if(!pay([3,0,0]))return;
        delay([8,0,0],'Le tambour a révélé une veine oubliée. Résine +8.');
        result='Orso accuse le troupeau d’avoir tari les puits. Le tambour montre la sécheresse avant leur départ.';
      }else{gain(0,3);result='Trois résines récupérées. Le tambour ne tournera plus.';}
      break;
    case 'storm':
      if(!n){
        if(s){s.dust=8;result='Le sable voile la piste pendant huit secondes.';}
        else{const loss=h.stores.indexOf(Math.max(...h.stores)),count=Math.min(3,h.stores[loss]);gain(loss,-count);result='La tempête arrache une sacoche. Perte de '+count+' '+hollowResources[loss]+'.';}
      }else if(n===1){wait();result='Le vent tombe au matin. Un jour de plus sur la piste.';}
      else {if(!pay([0,3,0]))return;result='Sous la voile tendue, la chenille poursuit sa route sans retard.';}
      break;
    case 'wreck':
      if(n){
        wait();
        delay([3,3,0],'Les rescapés du chariot envoient 3 résines et 3 soies.');
        result='Une journée pour dégager deux marchands sous les décombres.';
      }else if(e.roll<.45){
        if(s){silkFormation(s,true);result='Embuscade ! Les pillards sortent des rochers.';}
        else{wait();result='Des pillards ! La fuite coûte une journée.';}
      }else{gain(1,4);result='Le double fond cachait quatre rouleaux de soie.';}
      break;
    case 'deserters':{
      const ally=n?3:2, loser=5-ally;
      h.reinforcement={ally,loser,until:h.day+5};
      result=hollowClans[ally].chief+' reçoit les guetteurs. Défense +1 chez '+hollowClans[ally].chief+', −1 chez '+hollowClans[loser].chief+' pendant quatre jours.';
      break;
    }
  }
  e.choice=n;
  e.result=result;
  hollowChoiceDelay=.35;
}
function trailDawn(h){
  if(h.reinforcement?.until<=h.day)h.reinforcement=null;
  if(!h.trailMail?.length)return;
  h.trailMail=h.trailMail.filter(m=>{
    if(m.day>h.day)return true;
    m.amount.forEach((v,i)=>h.stores[i]+=v);
    (h.dispatches??=[]).push(m.message);
    return false;
  });
}
function trailCall(reply=false,echo=false){
  if(!sound||fxAudio?.state!=='running')return;
  const a=fxAudio;
  const output=soundOutputs.get(a)||soundOutput(a);
  let reflection;
  if(echo){
    reflection=a.createDelay(2);
    reflection.delayTime.value=1.65;
    const fade=a.createGain();
    fade.gain.value=.29;
    reflection.connect(fade).connect(output);
  }
  const pitches=reply?[392,493.88,587.33,783.99]:[293.66,392,369.99,293.66];
  pitches.forEach((hz,j)=>{
    const start=a.currentTime+[0,.31,.52,.99][j];
    const end=start+(j===3?1.32:.69);
    for(const partial of [1,2,3]){
      const o=a.createOscillator(),v=a.createGain();
      o.frequency.setValueAtTime(hz*partial*(reply?1.025:.975),start);
      o.frequency.exponentialRampToValueAtTime(hz*partial,start+.12);
      v.gain.setValueAtTime(.0001,start);
      v.gain.exponentialRampToValueAtTime(.095/partial**2,start+.07);
      v.gain.exponentialRampToValueAtTime(.0001,end);
      o.connect(v).connect(output);
      if(reflection)v.connect(reflection);
      o.start(start);o.stop(end+.01);
    }
  });
}
function trailPanel(h,ui){
  const {g,box,glow,line,oval,button,paragraph,text,ink,paper,gold,jade,villager}=ui;
  const e=h.stop, [title,story,actions]=trailScenes[e.key], t=worldClock;
  const focus=e.focus, zoom=trailEase((focus-.08)/.79);
  const scene=trailEase((focus-.55)/.4), hud=trailEase((focus-.82)/.18);
  g.save();
  g.globalAlpha=scene;
  box(0,0,640,396,ink);
  hollowTerritory(g,e.id,t);
  box(0,58,640,182,'#170f32a0');
  const bone='#ffdb9d', shadow='#754455', light=hollowClans[e.id].color;
  // Stepped silhouettes above the moving dunes.
  for(let x=0;x<640;x+=4){
    const y=197+Math.sin(x*.019)*7;
    box(x,y,4,50,'#723946');box(x,y,4,4,'#e8945c');
  }
  g.restore();
  g.save();
  const scale=.085+.915*zoom;
  const x=320+(e.roll<.5?-91:91)*(1-zoom),y=161+14*(1-zoom);
  g.translate(x,y);g.scale(scale,scale);g.translate(-320,-161);
  g.globalAlpha=trailEase(focus/.16);
  if(focus<.86)glow(320,160,197,'#ffca6688');
  if(e.key==='ribs'){
    for(let k=0;k<9;k++){
      const x=121+46*k, r=68-k*5;
      for(let j=0;j<20;j++){
        const a=j*.104;
        box(x+Math.sin(a)*r*.55,192-r*Math.sin(a*1.25),11,10,shadow);
        box(x+Math.sin(a)*r*.55,189-r*Math.sin(a*1.25),8,8,j===11?'#e26f35':bone);
      }
    }
    for(let j=0;j<20;j++){
      box(117+j*22,182+Math.sin(j*.5)*7,21,12,shadow);
      box(117+j*22,182+Math.sin(j*.5)*7,15,7,bone);
    }
    for(const s of [-1,1]){
      line(97,162,100+s*36,119,ink,6);
      line(97,162,100+s*36,119,bone,3);
      oval(100+s*36,119,5,4,shadow);
    }
    oval(103,173,48,29,shadow);oval(103,169,44,27,bone);
    for(const x of [83,117]){
      oval(x,166,13,12,shadow);oval(x,167,10,9,ink);
      box(x-11,151,19,4,'#fff0c1');
    }
    box(71,184,57,9,shadow);
    for(let j=0;j<6;j++)box(73+j*9,183,6,6,bone);
    line(98,143,104,151,shadow,3);line(104,151,100,155,shadow,3);
  }else if(e.key==='painting'){
    trailMural(ui,t);
  }else if(e.key==='echo'){
    for(let j=0;j<6;j++){
      const r=(j*31+t*35)%186;
      g.strokeStyle='#e2b8ff';g.globalAlpha=trailEase(focus/.16)*(1-r/186);g.lineWidth=3;
      g.beginPath();g.ellipse(320,162,r,r*.27,0,0,Math.PI*2);g.stroke();
    }
    g.globalAlpha=1;
  }else if(e.key==='nest'){
    for(let j=0;j<7;j++){
      const x=118+j*66,y=164+j%2*10;
      oval(x,y,24,33,shadow);oval(x,y,22,30,bone);
      for(let k=0;k<6;k++)line(x-17,y-5+k*5,x+16,y-8+k*5,'#c6956a',2);
      oval(x,y-15,21,14,ink);line(x,y-10,x+6,y+5,shadow,4);line(x+6,y+5,x-3,y+15,shadow,4);
      if(e.choice===0)nightBloom(ui,x,y,.92,t+j);
    }
  }else if(e.key==='archive'){
    for(let j=0;j<12;j++){
      const x=198+j*20;
      box(x,110,19,88,ink);box(x+2,116,14,74,shadow);
      for(let k=0;k<5;k++)box(x+4,124+(k*12+j*23)%58,9,4,light);
    }
    oval(320,154,42,42,ink);oval(320,154,31,31,gold);oval(320,154,19,19,ink);
    box(316,139,8,30,light);glow(320,154,53,light+'88');
  }else if(e.key==='wreck'){
    g.save();g.translate(313,172);g.rotate(-.23);
    box(-93,-32,185,51,ink);box(-88,-28,173,37,shadow);
    for(let j=-1;j<2;j++)box(j*65,-38,7,55,gold);
    for(let x of [-60,72]){oval(x,20,22,22,ink);oval(x,20,14,14,shadow);oval(x,20,5,5,gold);}
    g.restore();
  }else if(e.key==='deserters'){
    for(let j=0;j<3;j++)villager(236+j*86,202-j%2*12,3,3,-1);
  }else{
    for(let k=0;k<25;k++)oval(20+k*26,186,74,58+24*Math.sin(t+k),'#a45636');
  }
  g.restore();
  g.save();
  g.globalAlpha=scene;
  for(let j=0;j<(e.key==='storm'?185:35);j++)box((j*97+t*155)%668-28,105+j*31%123,3+j%19,2,'#ffd99188');
  g.restore();
  g.globalAlpha=hud;
  box(0,239,640,157,ink);box(0,239,640,2,light);
  box(137,66,366,29,ink);text(title,320,81,18,light,'center');
  paragraph(e.result||story,19,265,598);
  if(e.result)button(153,335,334,'Reprendre la piste',()=>{
    e.leaving=true;e.clock=0;
    hollowButtons=[];
  },jade);
  else actions.forEach((label,n)=>{
    const wide=e.key==='painting';
    button(wide?[10,270,500][n]:10+n*210,334,wide?[250,220,130][n]:200,label,()=>trailChoice(h,n),[gold,jade,paper][n],45);
  });
  if(focus<1||e.leaving)hollowButtons=[];
}
