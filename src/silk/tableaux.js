// Illustrated memories and the result of a siege share the same stage.
function hollowTableau(brush, scene, speaker, elapsed, report) {
  const {g,box,line,oval,glow,villager} = brush;
  const {sin,cos,PI,floor} = Math;
  const amber='#ffbc63', ivory='#fff3c6', dark='#141224', coral='#ec653f';
  const wind = scene==='smoke', night=scene==='shadows' || !!report;
  const pit = ['collapse','net','winch'].includes(scene);
  const t = elapsed;
  g.save();
  g.beginPath();
  g.rect(0,58,640,150);
  g.clip();
  g.translate(0,58);
  const sky=g.createLinearGradient(0,0,0,150);
  sky.addColorStop(0,night?'#191631':pit?'#261a31':'#713353');
  sky.addColorStop(1,night?'#92617e':pit?'#ca6749':'#ffb858');
  box(0,0,640,150,sky);
  if (!pit) {
    oval(457,53,31,31,night?'#b899cd':ivory);
    glow(457,53,78,night?'#9e7ad166':'#ffcc6d99');
    for(let d=0;d<3;d++) {
      for(let x=0;x<640;x+=4) {
        const y=76+17*d+16*sin(x*.023+d*4)+7*cos(x*.08+d)+3*sin(x*.23);
        box(x,y,4,150,['#69374f','#432742','#241d35'][d]);
      }
    }
  }
  function ropes(x,y,u,v) {
    line(x,y,u,v,'#321a26',5);
    line(x,y,u,v,'#e2a35a',2);
  }
  function fire(x,y,size) {
    glow(x,y,64*size,'#ff7625cd');
    for(let j=0;j<12;j++){
      const a=(t*1.6+j/12)%1;
      const u=x+size*(sin(j*3+t*4)*7+a*8);
      oval(u,y-a*30*size,(1-a)*9*size,(1-a)*14*size,j%2?coral:amber);
    }
    oval(x,y+3,6*size,9*size,ivory);
  }
  function enemy(x,y,size) {
    const wing=sin(t*12+x)*6;
    for(const side of [-1,1]) {
      line(x,y,x+side*size*20,y+wing-6,dark,7*size);
      line(x+side*size*15,y+wing-5,x+side*size*21,y+wing+3,dark,4*size);
    }
    oval(x,y,11*size,12*size,dark);
    oval(x,y,7*size,5*size,coral);
    oval(x,y,2*size,5*size,ivory);
  }
  if (pit) {
    const collapse=scene==='collapse';
    glow(315,115,142,'#ffc07566');
    for(let x=0;x<640;x+=6) {
      const wall=15+11*sin(x*.05)+6*cos(x*.17);
      box(x,0,6,wall,dark);
      if (x<185 || x>455) {
        box(x,109,6,41,'#703440');
        box(x,109,6,6,amber);
        box(x,119,6,31,dark);
      }
    }
    for (const x of [165,472]) {
      box(x,10,12,100,'#572d32');
      box(x,10,4,100,'#e79a54');
      line(x+6,53,x+(x<300?42:-34),14,'#613438',9);
      box(x-19,13,51,9,'#a85b3f');
    }
    if(scene!=='winch') {
      for(let j=0;j<=12;j++) {
        const f=j/12, x=171+307*f, y=54+34*sin(PI*f);
        line(x,y,x+25,y+18,'#8bdac8',2);
        line(x-10,y+17,x+23,y,'#b3ecdb',2);
        if(j) line(x-26,54+34*sin(PI*(f-1/12)),x,y,ivory,3);
      }
      for(const x of [293,351]) {
        villager(x,84,1.15,0,-1);
        oval(x,84,16,6,'#ad5635');
        box(x-16,79,32,4,amber);
      }
    } else {
      box(172,12,312,9,'#925033');
      oval(409,20,16,16,dark);
      oval(409,20,11,11,amber);
      oval(409,20,5,5,dark);
      const y=94+18*sin(t*2), x=351+15*cos(t*2);
      ropes(423,19,499,100);
      ropes(398,19,x,y-22);
      ropes(x,y-22,x-20,y);
      ropes(x,y-22,x+20,y);
      box(x-20,y,40,22,'#734034');
      for(let j=0;j<3;j++) box(x-22,y+7*j,44,4,amber);
      for(let j=0;j<5;j++) oval(x-14+7*j,y-2,4,6,coral);
      villager(261,151,1.4,1,1);
      villager(293,151,1.4,1,1);
    }
    if(collapse) {
      line(167,12,303,31,'#64303a',12);
      line(336,44,480,12,'#743b32',12);
      for(let j=0;j<34;j++) {
        const a=(t*.66+j*.37)%1;
        const x=313+sin(j*21)*(43+90*a), y=14+140*a*a;
        box(x,y,4+j%9,4+j%8,j%2?'#96504a':'#392036');
      }
      for(let j=0;j<3;j++) {
        const radius=7+((t*32+j*12)%38);
        g.strokeStyle=amber;
        g.lineWidth=2;
        g.beginPath(); g.arc(503,63,radius,3.55,4.7); g.stroke();
      }
    }
    villager(119,109,2.4,0,1);
    villager(510,109,2.4,1,-1);
  } else if (report) {
    const breach = !report.held && t>.74;
    const advance=Math.min(1,t*1.4);
    box(0,124,640,26,dark);
    for(let j=0;j<report.force;j++) {
      const x=79-j*34+advance*214+(breach?Math.min(190,(t-.74)*165):0);
      if (!report.held || t<.84) enemy(x,76+j*14,1.24);
    }
    for(let j=0;j<5;j++) {
      const offset=breach?j*14:0;
      box(319+offset,breach?113-j%2*8:106-j*14,35,13,'#9b5142');
      box(319+offset,breach?113-j%2*8:106-j*14,35,3,amber);
    }
    for(let j=0;j<report.defense;j++) {
      const x=385+j*39+(breach?68:0);
      villager(x,124,1.65,speaker,-1);
      oval(x-12,112,8,11,'#57b6ca');
      line(x-22,97,x-22,124,ivory,2);
    }
    if(breach) fire(339,110,1.45);
    if(t>.68 && t<1.38) glow(318,85,90*(1.4-t),'#ffedcd');
  } else {
    const lit=scene!=='shadows';
    for(let j=0;j<29;j++) {
      const x=15+j*10, y=111+12*sin(j*4);
      const tip=x+sin(t*3+j)*3+(wind?10:0);
      line(x,144,tip,y,'#468776',3);
      for(let k=0;k<5;k++) oval(tip+5*cos(k*1.26),y+5*sin(k*1.26),4,4,'#e86444');
      oval(tip,y,4,4,ivory);
    }
    for(const [x,y] of [[406,103],[540,53]]) {
      box(x-15,y,30,150,dark);
      box(x-11,y+4,7,150,'#8b4b42');
      box(x-23,y,46,6,amber);
      if(lit) fire(x,y-8,scene==='beacon'?1.25:.9);
      else for(let j=0;j<3;j++) box(x-19+12*j,y-10,13,10,'#7c5c6e');
    }
    if(wind || scene==='flowers') {
      for(let j=0;j<64;j++){
        const f=(t*(wind ? .55 : .12)+j*.137)%1;
        const x=22+f*(wind?394:243);
        const y=98+sin(j*39+f*7)*17-(wind?43*sin(PI*f):22*f);
        box(x,y,3,3,ivory);
      }
    }
    if(!lit) for(let j=0;j<4;j++) enemy(281+52*j,53+14*sin(t*4+j),1);
    villager(147,131,2.35,2,1);
    villager(486,116,2.4,3,-1);
  }
  if (elapsed < .22) {
    g.globalAlpha = 1-elapsed/.22;
    box(0,0,640,150,dark);
  }
  g.restore();
}
