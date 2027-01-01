// Regional patrols keep their own formation on the return pass.
const roadPatrols=['ribbon','auger','spore','wisp'];
function patrolFlight(s,e,dt){
  const u=e.age, j=e.slot;
  if(e.kind==='ribbon'){
    const a=u*2.35-j*.34;
    e.x=98*Math.sin(a);
    e.y=47*Math.cos(a*1.52);
  }else if(e.kind==='auger'){
    e.x=e.base+13*Math.sin(u*2+j);
    e.y=57-34*Math.sin(Math.PI*silkClamp((2-e.z)/2,0,1));
  }else if(e.kind==='spore'){
    e.x=e.base+20*Math.sin(u*2+j);
    e.y=22*Math.sin(2*u+j)-15;
    if(!e.retreating&&e.z<2&&!e.seeded){
      e.seeded=true;
      s.bolts.push({x:e.x,y:e.y,z:e.z,vx:0,vy:0,speed:-.78,seed:true});
    }
    if(e.retreating)e.seeded=false;
  }else if(e.kind==='wisp'){
    if(e.z>2.2)e.dive=null;
    if(!e.retreating&&e.z<2.2&&!e.dive)e.dive=[s.x,s.y];
    if(e.dive){
      const f=1-Math.exp(-dt*5);
      e.x+=(e.dive[0]-e.x)*f;
      e.y+=(e.dive[1]-e.y)*f;
    }
  }
}
function drawPatrol(e,t,{g,rect,disc,poly,glow,cream,ink}){
  const c=e.hit>0?'#fff':hollowClans[roadPatrols.indexOf(e.kind)].color;
  if(e.kind==='ribbon'){
    for(const side of [-1,1]){
      const x=side*19;
      poly(ink,0,-8,x,-13,x*.74,7,0,10);
      poly(c,0,-6,x*.92,-10,x*.68,3,0,8);
      poly(cream,0,-5,x*.76,-8,0,0);
    }
    disc(0,0,8,ink);rect(-5,-3,10,5,'#ff6164');
  }else if(e.kind==='auger'){
    disc(0,16,19,'#180d2888',5);
    for(let j=0;j<3;j++){
      const r=18-5*j;
      disc(0,0,r,ink);disc(0,0,r-2,c);
      const a=t*19+j;
      disc(Math.sin(a)*(r-3),Math.cos(a)*(r-3),3,cream);
    }
    disc(0,0,4,'#a13e37');
  }else if(e.kind==='spore'){
    for(let j=-2;j<3;j++)rect(j*5,3,2,10+6*Math.cos(t*7+j),c);
    disc(0,-2,18,ink,13);disc(0,-4,16,c,10);
    rect(-15,-4,30,7,'#99435d');rect(-7,-3,14,4,cream);
    disc(-5,-10,3,cream);
  }else{
    g.globalAlpha=e.dive?1:.35;
    for(const side of [-1,1])poly(c,0,10,side*20,-23,side*17,6,0,14);
    disc(0,0,12,ink);g.globalAlpha=1;
    glow(0,0,22,'#ff4c9e');
    for(let j of [-7,3])rect(j,-2,5,4,e.dive?cream:'#ff75c3');
  }
}
const roadGifts=[
  ['Voile de soie','Absorbe le premier impact du trajet.',[0,6,0]],
  ['Blindage','Protection après retour : 4 s au lieu de 2.',[9,0,0]],
  ['Pollen aimanté','Attire les bonus à proximité.',[0,0,5]],
  ['Balise','Double la durée des armes spéciales.',[4,4,0]]
];
function roadGiftPanel(h,ui){
  const {box,button,icon,text,ink,paper,jade,gold}=ui;
  const c=h.clans[h.here], [name,desc,cost]=roadGifts[h.here];
  box(0,241,640,155,ink);
  text(name,20,266,19,hollowClans[h.here].color);
  text(desc,20,293,16,paper);
  text('Actif tant que la tribu livre ses ressources.',20,316,15,gold);
  button(14,340,156,'Retour',()=>h.page='work',paper,42,'back');
  if(c.gear){
    icon('guard',246,361,3);
    text('Équipement installé',277,362,17,jade);
  }else button(186,340,439,'Fabriquer · '+hollowCost(cost),()=>{
    if(hollowActive(c)&&!c.gear&&hollowPay(h,cost)){
      c.gear=true;
      rearVictory('oeil');
    }
  },jade,42,'guard');
}
