const roadBossNames=['LA FILEUSE','LE BROYEUR','LA FLORAISON','L’ÉCLIPSE'];
const roadSkies=[
  ['#152447','#20617a','#40a396','#b3f6cc','#306574','#1a394f','#10182e'],
  ['#3a1c43','#9b3546','#f57743','#ffca72','#b2573b','#592b34','#2f192e'],
  ['#1b577a','#539a9e','#ffc772','#fff5a4','#679286','#2c5660','#1b293d'],
  ['#08091c','#1c1549','#4f3670','#84659b','#403053','#211938','#0e0b24']
];
const roadLoot={life:'#78ff98',triple:'#ffc056',seeker:'#db9dff',burst:'#ff7853',rapid:'#62efff'};
function roadSide(id,h,i,t,art){
  const {rect,poly,disc,glow,ink,cream}=art;
  const c=hollowClans[id].color;
  if(id===0){
    const y=-h*.72;
    poly(ink,-10,0,-13,-h,0,-h-18,8,-h,15,0);
    rect(-8,-h,3,h,'#386676');
    for(let n=0;n<3;n++)rect(10+n*4,-h*1.8,1,h*1.8+y,'#96ede7');
    disc(15,y,11,'#223652',17);disc(15,y,9,c,14);
    for(let n=-2;n<=2;n++)rect(6,y+n*4,18,2,'#357b87');
    rect(11,y-6,9,12,ink);rect(13,y-4,5,8,cream);
    rect(0,y+7,30,3,ink);
  }else if(id===1){
    for(let j=0;j<4;j++){
      rect(-13+j*2,-j*11-10,46,13,ink);
      rect(-12+j*2,-j*11-10,45,3,'#e76538');
    }
    for(let j=-1;j<=1;j+=2)rect(7+j*7,-h,4,h-40,ink);
    for(let j=0;j<h-46;j+=12)rect(0,-h+j,17,3,'#8e3f40');
    rect(-26,-h,56,6,ink);rect(-26,-h,56,2,c);
    rect(-21,-h,1,26,ink);rect(-27,-h+23,13,10,ink);rect(-25,-h+24,10,3,c);
  }else if(id===2){
    const y=-h*.61;
    poly('#153745',-6,0,4,y,10,y,3,0);
    for(let n=-2;n<=2;n++){
      const u=n*17,v=y-19+Math.abs(n)*11+Math.sin(t*4+i)*3;
      poly(n%2?'#49733a':'#194442',6,y,u,v-10,u*1.18,v+8);
      poly('#adc254',6,y,u,v-10,u,v-5);
    }
    for(let j=0;j<6;j++)disc(13+9*Math.sin(j),-19+8*Math.cos(j),5,'#ff8155');
    disc(13,-19,6,cream);
  }else{
    rect(-7,-h,23,h,ink);rect(-6,-h,5,h,'#4e3968');
    for(let j=0;j<h-10;j+=17)rect(2,-h+8+j,3,8,c);
    rect(-11,-h,32,5,'#825891');
    for(let j=0;j<5;j++)rect(-11+j*7,-h-4,4,6,ink);
    glow(5,-h-9,24,'#c773ff');disc(5,-h-7,5,cream,8);
  }
}
function roadBarrier(s,dt,trip){
  const escort=['escort','supply'].includes(trip.mode);
  if(!escort)return;
  s.nextRock??=1.6;
  if(!s.block&&s.time>=s.nextRock&&s.time<silkBossTime()-2){
    s.block={x:Math.sin(s.nextRock*3)*82,y:49,z:4.4,hp:3};
    s.nextRock+=3.8;
  }
  if(!s.block)return;
  s.block.z-=dt*1.55;
  if(s.block.z>0)return;
  silkBurst(s,s.block,'#ff9031');
  s.block=null;
  s.cargo=(s.cargo??3)-1;
  s.shake=6;
  s.cargoUntil=s.time+.65;
  rearActionSound('rearPlayerHit',.6);
  if(!s.cargo){s.lives=0;s.end='CHUTE';}
}
// Weapon sockets use the same local coordinates for drawing, targeting and firing.
const bossScale=2.45, bossArmHealth=6;
const bossPatterns=[
  ['threads','warp','net'], ['piston','press','jaws'],
  ['thorn','petals','bloom'], ['slash','backslash','cross'],
  ['fang','claw','star'], ['warp','threads','cross']
];
function bossSocket(e,side){
  if(side===2)return {x:e.x,y:e.y};
  const dy=[-9,1,6,-7,-6,0][e.model];
  return {x:e.x+(side?33:-33)*bossScale,y:e.y+dy*bossScale};
}
function bossLines(shape,x,y){
  const h=d=>[-152,y+d,152,y+d], v=d=>[x+d,-87,x+d,101];
  const diag=(m,d=0)=>[x-160,y-160*m+d,x+160,y+160*m+d];
  const star=(n,r)=>Array.from({length:n},(_,i)=>{
    const a=i*Math.PI/n;
    return [x-r*Math.cos(a),y-r*Math.sin(a),x+r*Math.cos(a),y+r*Math.sin(a)];
  });
  switch(shape){
    case 'threads':return [h(0),h(y>0?-56:56)];
    case 'warp':return [v(-74),v(0),v(74)];
    case 'net':return [h(0),v(0),v(x>0?-86:86)];
    case 'piston':return [v(0),v(14),v(-14)];
    case 'press':return [h(0),h(y>0?-14:14)];
    case 'jaws':return [v(0),v(-14),v(14),h(0)];
    case 'thorn':return [[x-60,y-38,x,y],[x,y,x+60,y-38]];
    case 'petals':return star(3,43);
    case 'bloom':return star(4,57);
    case 'slash':return [diag(-.65),diag(-.65,60)];
    case 'backslash':return [diag(.65),diag(.65,-60)];
    case 'cross':return [diag(-.65),diag(.65)];
    case 'fang':return [diag(1),diag(1,48),diag(1,-48)];
    case 'claw':return [diag(-1),diag(-1,48),diag(-1,-48)];
    case 'star':return star(5,68);
  }
}
function bossTouches(line,s){
  const [x,y,u,v]=line, dx=u-x, dy=v-y;
  const f=silkClamp(((s.x-x)*dx+(s.y-y)*dy)/(dx*dx+dy*dy),0,1);
  return Math.hypot(s.x-x-f*dx,s.y-y-f*dy)<12;
}
function roadBossStep(s,e,dt){
  if(!e.arms){
    e.model=e.region??(net.hollows?.trip?4:5);
    e.arms=[bossArmHealth,bossArmHealth];
    e.weak=e.model%2;
    e.nextSide=e.weak;
    e.fire=.85;
  }
  const id=e.model;
  e.x=36*Math.sin(e.age*(1+id*.09));
  e.y=[-5,16,-7,0,1,0][id]+17*Math.sin(e.age*1.65);
  e.open=.55+.45*Math.cos(e.age*2);
  e.z=Math.max(0,1-e.age)**2*4.5+.09+.58*(.5+.5*Math.cos(e.age*1.31))**2;
  e.blocked=Math.max(0,(e.blocked||0)-dt);
  e.fire-=dt;
  if(!e.cast && e.fire<=0){
    const side=e.weak===2?2:e.arms[e.nextSide]?e.nextSide:e.weak;
    if(side!==2)e.nextSide=1-side;
    e.cast={side,age:0,lines:bossLines(bossPatterns[id][side],s.x,s.y)};
    e.fire=side===2?1.46:1.75;
  }
  const cast=e.cast;
  if(!cast)return;
  cast.age+=dt;
  if(cast.age>=.56&&!cast.origin){
    const p=bossSocket(e,cast.side);
    cast.origin={x:p.x/(1+e.z),y:p.y/(1+e.z)};
    rearActionSound('rearLatch',.25);
  }
  if(cast.age>=1.05&&!cast.fired){
    cast.fired=true;
    if(cast.lines.some(line=>bossTouches(line,s)))silkDamage(s);
  }
  if(cast.age>1.22)e.cast=null;
}
function bossPart(e,b){
  for(const side of [0,1]){
    if(!e.arms[side])continue;
    const p=bossSocket(e,side);
    if(Math.hypot(b.x-p.x,b.y-p.y)<25)return side;
  }
  return Math.hypot(b.x-e.x,b.y-e.y)<34?2:-1;
}
function roadTarget(e,b){
  if(e.kind==='queen')return bossPart(e,b)!==-1;
  return Math.hypot(b.x-e.x,b.y-e.y)<20;
}
function roadArmor(s,e,b){
  if(e.kind!=='queen')return false;
  const side=bossPart(e,b);
  if(side!==e.weak){
    e.blocked=.13;e.blockedSide=side;
    return true;
  }
  if(side===2)return false;
  e.hit=.12;
  if(--e.arms[side]===0){
    const p=bossSocket(e,side);
    silkBurst(s,{...p,z:e.z},'#ffbd50');
    rearActionSound('rearImpact',.65);
    s.shake=6;
    if(e.cast?.side===side)e.cast=null;
    e.weak=e.arms[1-side]?1-side:2;
    e.hit=0;
    s.score+=400;
  }
  return true;
}
function drawBossCast(e,art){
  const {g,glow,cream,ink}=art, cast=e.cast;
  if(!cast)return;
  const p=bossSocket(e,cast.side), a=cast.age;
  const x=160+p.x/(1+e.z),y=89+p.y/(1+e.z);
  const c=['#ff477a','#ff731c','#ff356b','#c461ff','#ff3f76','#ff5339'][e.model];
  g.save();
  g.translate(160,89);
  g.lineCap='round';
  function stroke(scale,ox,oy,width,color){
    g.beginPath();
    for(const [x,y,u,v] of cast.lines){
      g.moveTo(ox+x*scale,oy+y*scale);
      g.lineTo(ox+u*scale,oy+v*scale);
    }
    g.lineWidth=width;g.strokeStyle=color;g.stroke();
  }
  if(!cast.fired){
    g.setLineDash([4,4]);
    g.lineDashOffset=-a*22;
    stroke(1,0,0,3,ink);
    stroke(1,0,0,1.5,'#ffb870');
    g.setLineDash([]);
  }
  if(!cast.origin)glow(x-160,y-89,12+a*48,'#fff489');
  else{
    const f=silkClamp((a-.56)/.49,0,1)**1.6;
    const ox=cast.origin.x*(1-f),oy=cast.origin.y*(1-f);
    g.globalAlpha*=silkClamp((1.22-a)/.17,0,1);
    stroke(f,ox,oy,5+7*f,ink);
    stroke(f,ox,oy,3+6*f,c);
    stroke(f,ox,oy,1+2*f,cream);
  }
  g.restore();
}
function drawBossParts(e,t,art){
  const {g,disc,rect,poly,ink,glow,cream}=art;
  const c=e.region==null?'#ffbf68':hollowClans[e.region].color;
  for(const side of [0,1]){
    g.save();
    g.scale(side?1:-1,1);
    const y=(bossSocket(e,side).y-e.y)/bossScale;
    if(!e.arms[side]){
      poly(ink,10,-7,19,-4,13,0,17,5,9,7);
      for(let j=0;j<4;j++){
        const f=(t*1.6+j/4)%1;
        disc(15+f*(7+j),f*13+j-4,1-f*.8,j%2?'#ff9356':cream);
      }
      g.restore();continue;
    }
    const hot=e.weak===side, charge=e.cast?.side===side;
    poly(ink,8,-8,32,y-9,36,y+8,8,7);
    poly(c,10,-5,32,y-7,29,y+2,10,3);
    g.translate(33,y);
    if(e.model===0){
      for(const sign of [-1,1]){
        poly(ink,0,sign*10,13,sign*17,22,sign*4,13,sign*10);
        poly(c,4,sign*11,13,sign*15,19,sign*8,13,sign*12);
        rect(14,sign*10-1,2,2,cream);
      }
      for(let j=0;j<3;j++)rect(14+j*2,-10+j*2,.55,20-j*4,cream);
    }else if(e.model===1){
      rect(-13,-14,31,28,ink);
      for(let j=-1;j<=1;j++){
        rect(12,j*8-3,9,7,'#723b40');
        rect(12,j*8-3,9,2,c);
        rect(17,j*8-3,2,7,ink);
      }
      for(const sign of [-1,1]){
        rect(-12,sign*13-1,28,2,c);
        for(let j=0;j<4;j++)rect(j*5-8,sign*13-1,2,2,cream);
      }
    }else if(e.model===2){
      g.save();
      g.rotate(t*.55);
      for(let j=0;j<9;j++){
        g.rotate(2*Math.PI/9);
        poly('#632541',-6,9,0,21,6,9);
        poly('#ff7047',-4,10,0,19,4,10);
        poly(c,-2,10,0,17,2,10);
      }
      g.restore();
    }else{
      for(const sign of [-1,1]){
        poly(ink,-7,sign*9,13,sign*18,23,sign*20,11,sign*3);
        poly(c,2,sign*10,14,sign*14,19,sign*17,11,sign*7);
        poly(cream,7,sign*11,14,sign*14,10,sign*10);
      }
    }
    disc(0,0,13,ink);
    disc(0,0,11,c);
    disc(0,0,9,'#432440');
    if(hot){
      glow(0,0,17+3*Math.sin(t*9),'#ff4a24');
      disc(0,0,8,'#d63725');
      disc(0,0,5+.6*Math.sin(t*11),e.hit>0?'white':cream);
      disc(0,0,2,charge?'#ff6117':ink,4);
      for(let j=0;j<e.arms[side];j++){
        const a=j*Math.PI/3+t;
        disc(Math.cos(a)*10,Math.sin(a)*10,1.3,cream);
      }
    }else{
      for(let j=-1;j<=1;j++){
        rect(-7,j*5-2,14,4,e.blocked>0&&e.blockedSide===side?'white':'#766581');
        rect(-7,j*5-2,14,1,'#c7bfd4');
      }
    }
    g.restore();
  }
  if(e.weak!==2){
    disc(0,0,12,ink);
    for(let j=-2;j<=2;j++){
      const h=10-Math.abs(j)*2;
      rect(j*4-1.6,-h,3.3,2*h,e.blocked>0&&e.blockedSide===2?'white':'#685676');
      rect(j*4-1.6,-h,1,2*h,'#b8abcc');
    }
  }else{
    glow(0,0,22+3*Math.sin(t*9),'#ff390e');
    disc(0,0,10,ink);disc(0,0,8,'#ff4534');
    disc(0,0,6,e.hit>0?'white':cream);disc(0,0,2,ink,5);
  }
}
function roadCreature(e,t,art){
  const {g,rect,poly,glow,disc,ink,cream}=art;
  const id=e.region, c=e.hit>0?'#fff':hollowClans[id].color;
  const dark='#100c24';
  for(const sign of [-1,1]){
    g.save();g.scale(sign,1);
    if(id===0){
      if(e.arms[sign>0?1:0]){
        rect(18,-184,3,181,cream);
        rect(19,-171,1,166,c);
        disc(19,-10,5,dark);disc(19,-10,3,'#ff6a46');
      }
      for(let j=0;j<4;j++){
        const a=-25+j*12+Math.sin(t*7+j)*5;
        poly(dark,5,-4,25,a,42,a+15,24,a+6,10,8);
        poly(c,7,0,25,a+1,36,a+11,25,a+4);
        disc(24,a+3,2,cream);
      }
    }else if(id===1){
      poly(ink,0,-17,13,-12,9,13,0,17);
      for(let j=0;j<4;j++)rect(0,-13+j*7,8+3*Math.sin(j+t*19),4,c);
    }else if(id===2){
      for(let j=0;j<5;j++){
        g.save();g.rotate((j+.5)*Math.PI/5);
        const length=19+16*e.open;
        poly('#712754',0,-9,9,9,6,length-4,0,length,-7,length-9,-8,8);
        poly('#f96657',0,1,6,13,0,length-2,-6,13);
        poly(c,0,5,2,14,0,length-4,-2,14);g.restore();
      }
    }else{
      const a=6*Math.sin(t*7);
      poly(dark,4,-5,19,-19,47,-25+a,37,-3,26,15,17,7,7,18);
      for(let j=0;j<3;j++)poly(c,8,0,41-j*6,-20+a+j*8,23-j*3,2+j*4);
      poly(cream,3,-4,16,-24,13,-6);
    }
    g.restore();
  }
  disc(0,0,14,dark);disc(0,0,13,c);
  drawBossParts(e,t,art);
}
