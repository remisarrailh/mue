// Three swivel mounts cover overlapping arcs. Sorted passes always fit the
// left, centre and right mounts respectively, whatever the shuffle.
const nightX=n=>62+86*n;
const nightMount=j=>126+194*j;
function nightLayout(){
  const lanes=[0,1,2,3,4,5,6];
  for(let n=6;n>0;n--){
    const k=Math.floor(Math.random()*(n+1));
    [lanes[k],lanes[n]]=[lanes[n],lanes[k]];
  }
  const passes=lanes.slice(0,3).sort((a,b)=>a-b);
  const aim=passes.map((_,j)=>{
    const flowers=lanes.slice(3).filter(n=>n>=j&&n<=j+4);
    return flowers[Math.floor(Math.random()*flowers.length)];
  });
  return {passes,aim,light:[0,0,0,0,0,0,0]};
}
let nightDrag=null;
function nightInput(e,x,y){
  const h=net.hollows;
  if(e.type==='pointerdown'){
    nightDrag=null;
    if(hollowChoiceDelay>0)return;
    const j=[0,1,2].find(k=>Math.abs(x-nightMount(k))<72&&y>250&&y<365);
    if(j==null)return hollowSelect(x,y);
    h.stable=0;
    if(h.proposal==='blackout'){
      h.switches=h.switches.map((on,k)=>Math.abs(j-k)<=1?!on:on);
      hollowChime();
      write();
    }else nightDrag={id:e.pointerId,j,x,y,start:h.optics.aim[j],moved:false};
    return;
  }
  const d=nightDrag;
  if(!d||d.id!==e.pointerId)return;
  const j=d.j, aim=h.optics.aim;
  if(e.type==='pointercancel'){nightDrag=null;return;}
  if(Math.hypot(x-d.x,y-d.y)>6)d.moved=true;
  if(d.moved){
    const target=y<236?(x-62)/86:d.start+(x-d.x)/42;
    const next=Math.max(j,Math.min(j+4,Math.round(target)));
    if(aim[j]!==next){aim[j]=next;hollowChime();}
  }
  if(e.type==='pointerup'){
    if(!d.moved){aim[j]=j+(aim[j]-j+1)%5;hollowChime();}
    nightDrag=null;
    write();
  }
}
function nightBloom(ui,x,y,f,t,dry=false){
  const {box,glow}=ui;
  const a=Math.round(9*f);
  box(x-1,y,3,14,dry?'#7b525e':'#47ad89');
  for(const s of [-1,1]){
    box(x+s*5-4,y+6,8,4,dry?'#69434f':'#257876');
    box(x+s*8-2,y+4,5,3,dry?'#885358':'#69bea1');
    if(dry){box(x+s*4-2,y+1,5,5,'#aa6549');continue;}
    if(f<.25){box(x-4,y-8,8,11,'#3f5d76');box(x-2,y-9,3,9,'#689c94');continue;}
    box(x+s*a-4,y-10+a,8,8,'#ce5572');
    box(x+s*a-3,y-11+a,6,6,'#ffb35f');
    box(x+s*Math.floor(a/2)-3,y-7,6,7,'#ffdf76');
  }
  if(!dry&&f>.25){
    glow(x,y,20*f,'#ffb33499');
    box(x-3,y-4,7,6,'#fff9b8');
    for(let k=0;k<5;k++)box(x+11*Math.sin(t+k*23),y-6-(k*13+t*12)%28*f,2,2,'#ffea8b');
  }
}
function nightRay(ui,x,y,u,v,r){
  const {g,glow}=ui;
  g.save();
  g.globalCompositeOperation='screen';
  for(let j=0;j<3;j++){
    const w=r*(1-j*.36);
    g.fillStyle=['#773fff39','#8954fb3b','#ca9bff41'][j];
    g.beginPath();g.moveTo(x-4,y);g.lineTo(u-w,v);g.lineTo(u+w,v);g.lineTo(x+4,y);g.fill();
  }
  glow(u,v,r*1.6,'#a780ff80');
  g.restore();
}
function nightEyes(ui,x,y,f,t){
  if(f<.03)return;
  const {g,box,glow}=ui;
  g.save();g.globalAlpha=f;
  const w=Math.ceil(4*f);
  for(const s of [-1,1]){
    const u=x+s*(3+w),v=y+Math.sin(3*t)*2-12*(1-f);
    glow(u,v,13,'#ff2a5566');
    box(u-w,v,2*w,4,'#ff435b');box(u-1,v,2,3,'#fff3b7');
  }
  g.restore();
}
function nightMemory(h,ui,slide){
  const {g,box,glow}=ui, t=h.sceneTime, garden=h.here===2;
  hollowTerritory(g,h.here,t);
  box(0,58,640,181,garden?'#110f41ad':'#160f374d');
  for(let j=0;j<55;j++)box(j*71%640,60+j*43%60,2,2,'#f8ddff99');
  if(garden){
    const lit=slide===0?0:slide===2?1:silkClamp((t-1.1)*2,0,1);
    for(let j=0;j<3;j++){
      const x=396+j*30;
      box(x,119-j*6,7,31+j*6,'#261636');
      glow(x+3,119-j*6,10+lit*27,'#c472ff');box(x,116-j*6,7,6,'#fff0ff');
    }
    if(lit){g.save();g.globalAlpha=lit;nightRay(ui,429,114,335,220,210);g.restore();}
    for(let j=0;j<12;j++)nightBloom(ui,125+j*39,196+j%2*14,
      silkClamp(t*.84,0,1)*(1-lit),t+j,slide===2&&j%2===0&&j/2<Math.max(1,h.wilt));
  }else{
    for(let j=0;j<3;j++){
      const x=117+j*144;
      box(x-32,171,64,53,'#160e28');box(x-22,159,44,19,'#160e28');
      if(slide===1)nightEyes(ui,x,192,1,t+j);
      if(slide===2||!j&&slide===0)nightRay(ui,171,83,x,208,40);
    }
  }
}
function nightBoard(h,ui,dt){
  const {g,box,line,oval,glow,icon}=ui, t=worldClock;
  const sabotage=h.proposal==='blackout', layout=h.optics;
  const lanes=sabotage?[1,3,5]:layout.passes;
  const targets=sabotage?lanes.map((n,j)=>h.switches[j]?n:-1):layout.aim;
  const sky=g.createLinearGradient(0,58,0,396);
  sky.addColorStop(0,'#100d29');sky.addColorStop(.4,'#965389');sky.addColorStop(1,'#141128');
  box(0,58,640,338,sky);
  for(let j=0;j<125;j++)box((j*193)%640,58+(j*j*17)%123,2,2,j%4?'#d190cc':'#fff0bd');
  glow(493,115,93,'#e1acff7a');
  oval(493,115,33,33,'#ffeaca');oval(505,106,29,30,'#452652');
  for(let n=0;n<3;n++)for(let x=0;x<640;x+=4){
    const y=145+n*27+18*Math.sin(x*.03+n*8)+9*Math.sin(x*.087+n)+4*Math.sin(x*5);
    box(x,y,4,242-y,['#683569','#412755','#231a40'][n]);
  }
  box(0,236,640,160,'#19152e');
  for(let j=0;j<100;j++)box(j*109%640,238+j*47%118,8+j%21,3,j%3?'#2a2041':'#38234c');
  for(let n=0;n<7;n++){
    const x=nightX(n), pass=lanes.includes(n);
    const lit=Number(targets.includes(n));
    const f=sabotage?lit:(layout.light[n]+= (lit-layout.light[n])*(1-Math.exp(-7*dt)));
    if(pass){
      for(const s of [-1,1]){
        box(x+s*32-8,161,16,75,'#402856');box(x+s*32-8,161,16,4,'#b0759a');
        for(let k=0;k<5;k++)box(x+s*32-8,172+k*14,16,2,'#1c1732');
      }
      box(x-25,178,50,59,'#0c0a1c');box(x-16,170,32,12,'#0c0a1c');
      nightEyes(ui,x,201,1-f,t+n);nightEyes(ui,x+7,221,.8*(1-f),t+n+2);
    }else{
      oval(x,232,41,9,'#28556a');oval(x,230,30,4,'#519591');
      for(const d of [-1,1,0])nightBloom(ui,x+d*21,214+Math.abs(d)*8,1-f,t+n+d);
    }
  }
  for(let j=0;j<3;j++){
    const x=nightMount(j), n=targets[j], y=306;
    if(n>=0)nightRay(ui,x,y,nightX(n),214,35);
    box(x-43,y+18,86,57,'#0e0c21');box(x-36,y+22,72,48,'#493156');
    for(let k=0;k<3;k++)box(x-32,y+26+k*13,64,4,'#251935');
    glow(x,y,55+4*Math.sin(t*4),n<0?'#281936':'#cd8aff99');
    oval(x,y,35,35,'#0a0a18');oval(x,y,31,31,'#af7469');oval(x,y,27,27,'#392343');
    for(let k=0;k<8;k++)box(x-2+29*Math.cos(k*Math.PI/4),y-2+29*Math.sin(k*Math.PI/4),4,4,'#ffcb83');
    if(sabotage){
      const v=n<0?15:-15;
      line(x,y,x,y+v,'#ffc980',8);
      box(x-17,y+v-6,34,13,n<0?'#80545d':'#cc73ff');
      box(x-16,y+v-6,32,3,'#ffeac4');
    }else{
      g.save();g.translate(x,y);g.rotate(Math.atan2(nightX(n)-x,92)*.55);
      box(-24,-9,48,18,'#100e24');box(-22,-7,44,14,'#8859cc');box(-22,-7,44,5,'#fff6f5');
      box(-16,-1,24,3,'#eaaaff');g.restore();
      for(let k=0;k<5;k++)box(x-26+12*k,359,6,6,k+j===n?'#ffde82':'#795478');
    }
  }
  box(5,344,55,47,'#38294c');icon('back',32,368,3);
  hollowButtons.push({x:0,y:334,w:65,h:62,action:()=>{h.page='night';h.proposal=null;nightDrag=null;}});
  const solved=sabotage?h.switches.every(v=>!v):lanes.every(n=>targets.includes(n));
  h.stable=solved&&!nightDrag?h.stable+Math.min(dt,.1):0;
  if(h.stable>0){
    box(0,58,640,338,'rgba(255,230,176,'+Math.pow(h.stable/1.6,5)+')');
    if(h.stable>=1.6){
      if(sabotage)siegePrepare(h);
      else nightSettle(h,h.proposal);
      hollowButtons=[];hollowChoiceDelay=.4;
      write();
    }
  }
}
