// Paint at map resolution. Cache the distant planes, animate only the foreground.
const hollowBackdrops = new Map();
const weaverHomes=[[15,43,9],[87,33,10],[150,42,12],[215,27,9],[300,37,12],[48,28,16],[262,44,15]];

// Resin flows down each pair of suspension lines and hardens at the knots.
function weaveResin(g,p,age,ruined){
  for(const [x,y,d] of weaverHomes){
    if(ruined&&x===150)continue;
    const t=age-x*.0036;
    if(t<=0)continue;
    const end=Math.min(y,Math.floor(t*y/.92));
    for(const side of [-1,1]){
      const strand=k=>Math.floor(x+side*(19+(d*.6-19)*k/y));
      for(let k=0;k<=end;k++){
        const u=strand(k);
        p(u-1,k,3,1,'#763e2a');
        p(u,k,1,1,k%4===0?'#fff5b4':'#ffb341');
        if(k%7===4)p(u-1,k,3,1,'#ffdb79');
      }
      const u=strand(end);
      if(end<y){
        p(u-2,end-2,5,4,'#ff922e');
        p(u-1,end-2,3,3,'#fff6bb');
      }else{
        const flash=Math.max(0,1-(t-.92)/.7);
        if(flash>0){
          const glow=g.createRadialGradient(u,y,0,u,y,16);
          glow.addColorStop(0,'#ffca4c');glow.addColorStop(1,'#ff9b2800');
          g.save();g.globalAlpha*=flash;p(u-16,y-16,32,32,glow);g.restore();
        }
        // Three turns of binding around the anchor, with a bright resin bead.
        p(u-3,y-5,7,9,'#432332');
        for(let j=0;j<3;j++)p(u-2,y-4+j*2,5,1,j===0?'#fff1a4':'#ff9d38');
        p(u-1,y+1,3,2,'#ffbb3c');
        p(u-1,y+1,1,1,'#fff6c1');
      }
    }
    const span=Math.round(d*.6*Math.min(1,Math.max(0,(t-.92)/.32)));
    if(span){
      for(const side of [-1,1])for(let k=0;k<span;k++){
        const u=x+side*(Math.floor(d*.6)-k);
        p(u,y+1,1,2,'#984525');p(u,y+1,1,1,'#ffd979');
      }
    }
  }
}
function hollowTerritory(g,id,time,slide=-1,dark=false,repair=null) {
  // The three story slides replay the past. All other views share the village state.
  const collapse=id===0&&slide===2;
  const ruined=id===0&&slide<0&&(repair!==null||!net.hollows?.clans[0].rebuilt);
  const key=id*10+slide+(dark?100:0)+(ruined?200:0);
  let art=hollowBackdrops.get(key);
  if(!art) {
    art=document.createElement('canvas');
    art.width=320; art.height=91;
    const a=art.getContext('2d');
    let seed=127+id;
    const rand=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
    const r=(x,y,w,h,c)=>{a.fillStyle=c;a.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h));};
    const ray=(x,y,u,v,c,w=1,sag=0)=>{
      const n=Math.max(1,Math.abs(u-x),Math.abs(y-v));
      for(let j=0;j<=n;j++){const f=j/n;r(x+(u-x)*f,y+(v-y)*f+4*sag*f*(1-f),w,w,c);}
    };
    const disk=(x,y,d,c,ratio=1)=>{
      for(let j=-d;j<=d;j++){const l=Math.round(Math.sqrt(d*d-j*j)*ratio);r(x-l,y+j,l*2+1,1,c);}
    };
    const [sky,haze,far,mid,rock,lit,edge,deep]=[
      ['#11142e','#599f9c','#326079','#273e5d','#192339','#38526a','#648d91','#0d1226'],
      ['#ab4458','#ffd992','#d8734b','#a3453d','#552837','#ac503e','#ff9953','#26182b'],
      ['#427696','#ffe599','#cb8860','#926254','#373342','#706045','#f1b85c','#192031'],
      ['#12102c','#cf729f','#734780','#483263','#271e42','#473565','#9869a2','#110f25']
    ][id];
    const gold='#ffd578', white='#fff2c0', mint='#8bfff0';
    const grad=a.createLinearGradient(0,0,0,62);
    grad.addColorStop(0,sky);grad.addColorStop(1,haze);
    r(0,0,320,91,grad);
    if(id===3||id===0)for(let k=0;k<110;k++)r(rand(320),rand(48),1,1,k%3?edge:white);
    if(id) {
      disk(232,24,16,white);
      if(id===3)disk(238,20,15,sky);
      for(let k=0;k<25;k++)r(rand(320),rand(34)+15,rand(32)+3,1,'#ffecbb55');
    }
    for(let n=0;n<3;n++)for(let x=0;x<320;x+=2){
      const wave=Math.sin(x*.044+n*5)*10+Math.sin(x*.131+n)*4;
      const y=30+n*15+wave+rand(3)-(id===3?Math.abs(Math.sin(x*.052+n))*18:0);
      r(x,y,2,91,[far,mid,rock][n]);
      if(id===3&&wave<0)r(x,y,2,rand(5),n===0?haze:lit);
    }
    if(id===0) {
      for(let x=0;x<320;x+=3){
        const d=rand(7)+4+Math.max(0,24-Math.min(x,320-x)*.4);
        r(x,0,3,d,rock);r(x,d,2,rand(10),mid);
        if(rand(5)===0)r(x,d,1,rand(40),edge);
      }
      for(let n=0;n<3;n++)ray(0,21+n*7,320,14+n*6,edge,1,29);
      for(const [x,y,d] of weaverHomes){
        const broken=x===150&&(collapse||ruined);
        for(const s of [-1,1])ray(x+s*19,0,broken?x+s*13:x+s*d*.6,broken?22:y,mint);
        if(broken)continue;
        ray(x,y,x,y+d*2+7,edge);
        disk(x,y+d,d,deep,.83);disk(x,y+d,d-1,'#22616b',.81);
        for(let j=-d+2;j<d;j+=3){
          const l=Math.round(Math.sqrt(d*d-j*j)*.74);
          ray(x-l,y+d+j,x+l,y+d+j-2,j<0?mint:'#4bb8ab',1,2);
        }
        r(x-3,y+d-5,7,10,deep);r(x-2,y+d-4,5,7,gold);r(x,y+d-4,1,7,rock);
        r(x-d,y+d+4,d*2,2,deep);r(x-d,y+d+4,d*2,1,white);
        disk(x,y,3,lit);r(x-2,y-2,5,2,mint);
      }
    } else if(id===1){
      for(let j=0;j<6;j++){
        const w=104-j*13;
        for(const x of [0,320-w]){
          r(x,22+j*9,w,65,rock);r(x,22+j*9,w,7,lit);r(x,22+j*9,w,2,edge);
          for(let k=0;k<18;k++)r(x+rand(w),25+j*9+rand(4),rand(7)+1,1,mid);
        }
      }
      for(const [x,y,s] of [[64,13,1],[248,22,-1]]){
        for(const d of [-1,1])ray(x,y,x+d*12,68,deep,3);
        for(let j=0;j<5;j++)ray(x-2-j*2,y+7+j*8,x+4+j*2,y+15+j*8,rock,2);
        ray(x-11*s,y+14,x+47*s,y+2,deep,4);ray(x,y-5,x+47*s,y+2,rock);
        r(x,y-4,2,14,rock);r(x+46*s,y+4,1,26,deep);
        r(x+46*s-6,y+28,13,8,rock);r(x+46*s-5,y+29,11,2,gold);
      }
      for(let j=0;j<4;j++)r(0,58+j*5,320,2,j%2?rock:edge);
      for(let j=0;j<10;j++) {
        const x=12+j%4*11,y=69-Math.floor(j/4)*10;
        r(x,y,10,10,deep);r(x+1,y+1,8,7,'#eb7033');r(x+2,y+2,5,3,gold);r(x,y+5,10,2,rock);
      }
    } else if(id===2){
      r(0,50,320,29,'#298481');
      for(let k=0;k<140;k++)r(rand(320),50+rand(29),rand(14)+1,1,k%3?'#57bba0':white);
      for(const [x,y,s] of [[22,15,1],[64,29,-1],[249,28,1],[294,12,-1]]){
        ray(x-13*s,75,x,y,deep,5);ray(x-12*s,75,x+2,y,lit,2);
        for(let j=-3;j<=3;j++)ray(x,y,x+j*9,y+13-Math.abs(j)*3,j%2?'#235750':'#508244',4,-12);
        disk(x,y+4,3,gold);
      }
      for(let k=0;k<180;k++){
        const x=rand(320),y=56+rand(24);
        if(x>78&&x<240)continue;
        r(x,y,2,21,'#344e39');disk(x,y,2,'#ee8539');r(x-1,y-1,3,2,gold);
      }
    } else {
      for(const [x,y] of [[20,32],[85,13],[230,34],[288,19]]){
        r(x-9,y,19,64,deep);r(x-7,y,6,64,lit);
        for(let j=0;j<4;j++){r(x-6,y+7+j*12,2,6,gold);r(x+3,y+7+j*12,2,6,edge);}
        r(x-13,y,27,4,rock);r(x-13,y,27,1,edge);
        for(let j=-2;j<3;j++)r(x+j*5-2,y-3,3,4,deep);
        if(!dark){disk(x,y-6,5,'#e5529c');disk(x,y-5,3,gold);r(x,y-12,1,8,white);}
      }
      for(let k=0;k<3;k++)ray(80,30+k*4,235,44+k*4,deep,1,19);
    }
    for(let x=0;x<320;x+=4){
      const y=77+rand(3);
      r(x,y,4,18,deep);r(x,y,4,rand(5)+2,rock);r(x,y,4,1,edge);
    }
    for(let n=0;n<170;n++)r(rand(320),79+rand(10),rand(7)+1,1,n%4?rock:lit);
    hollowBackdrops.set(key,art);
  }
  g.save();g.translate(0,58);g.scale(2,2);g.imageSmoothingEnabled=false;
  g.drawImage(art,0,0);
  const p=(x,y,w,l,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,l);};
  for(let k=0;k<39;k++)p((k*47+time*(4+k%8))%320,42+22*Math.sin(k*21+time*.7),k%3?1:2,1,'#fff2bbab');
  // The flashback predates the gift. Keep the cached background unmodified.
  if(id===0&&slide<0&&net.hollows.relief>net.hollows.day)
    weaveResin(g,p,net.hollows.reliefAge??3,ruined);
  if(ruined||collapse){
    const age=ruined?5:time, drop=Math.min(1,Math.max(0,(age-.38)/.72));
    const impact=Math.max(0,age-1.1);
    const splice=repair?.splice??0;
    // The broken strands recoil, then keep swaying over the wreck.
    for(const side of [-1,1]){
      const len=side<0?17:11;
      for(let j=0;j<len*(1-splice);j++){
        const f=j/len;
        const sway=Math.sin(time*2.7+side)*2+Math.sin(age*15)*6*(1-drop);
        const x=150+side*(13-6*f*(1-drop))+sway*f*f*drop;
        p(x,22+j,1,1,'#8bfff0');
        if(j>len-4)p(x+side*(j-len+4),22+j,1,1,'#4bb8ab');
      }
    }
    const fall=repair?.fall??drop*drop;
    if(splice)for(const side of [-1,1]){
      // Follow each shoulder of the pod as it rotates back upright.
      const angle=fall*1.03;
      const dx=4*fall+7*side*Math.cos(angle)+8*Math.sin(angle)-13*side;
      const dy=32+18*fall+7*side*Math.sin(angle)-8*Math.cos(angle);
      for(let j=0;j<dy*splice;j++){
        const x=150+13*side+dx*j/dy;
        p(x,22+j,2,1,'#328897');
        p(x,22+j,1,1,j%4?'#8bfff0':'#fff2c0');
      }
    }
    g.save();
    g.translate(150+4*fall,54+18*fall-3*Math.sin(impact*17)*Math.exp(-impact*7));
    g.rotate(fall*1.03);
    const mended=drop<1||splice===1;
    for(let j=-12;j<=12;j++){
      const w=Math.round(Math.sqrt(144-j*j)*.83);
      p(-w,j,2*w+1,1,'#0d1226');
      if(w>1)p(-w+1,j,2*w-1,1,mended?'#22616b':'#234055');
    }
    for(let j=-10;j<=10;j+=3){
      const w=Math.round(Math.sqrt(144-j*j)*.74);
      p(-w,j,w*2,1,mended?'#8bfff0':'#4a847e');
    }
    p(-3,-5,7,10,'#0d1226');
    if(drop<1){p(-2,-4,5,7,'#ffd578');p(0,-4,1,7,'#192339');}
    p(-12,4,24,2,'#0d1226');p(-12,4,24,1,mended?'#fff2c0':'#a58566');
    p(-3,-14,6,5,'#38526a');p(-2,-14,5,2,'#8bfff0');
    g.restore();
    if(drop===1){
      for(let j=0;j<14*(1-splice);j++)p(142+j,68+Math.floor(j*.65)+j%3,4,2,'#0d1226');
      // Keep the rubble in exactly the same place after leaving the memory.
      for(let k=0;k<45;k++){
        if(repair&&k<45*repair.clear)continue;
        const f=Math.min(1,impact/(.44+.03*(k%11)));
        const x=150+Math.sin(k*13)*(6+f*(12+k%12));
        const y=72+f*(5+k%7)-4*f*(1-f)*(5+k%17);
        p(x,y,3+k%4,2+k%3,['#142437','#477d83','#b48159','#285458'][k%4]);
      }
      if(impact<1){
        g.save();g.globalAlpha=.5*(1-impact);
        for(let k=0;k<25;k++)p(146+Math.sin(k*7)*(8+impact*32),74-impact*(4+k%18),8,5,'#c7c1aa');
        g.restore();
      }
    }
  }
  if(id===0&&slide<0&&!ruined&&net.hollows?.clans[0].rebuilt)
    for(const side of [-1,1])weaverKnot(p,150+side*7,1);
  if(id===0&&slide===1)for(let j=0;j<3;j++){
    const x=129+j*20;
    p(x,65,16,14,'#140f21');p(x+1,67,14,10,'#486478');p(x-1,64,18,3,'#b4d4bb');p(x+1,65,14,1,'#110e21');
  }
  if(id===1&&slide>0)for(let j=0;j<3;j++){
    g.save();g.translate(96+j*61,72);
    if(slide===2)g.rotate(j%2?.54:-.38);
    p(-16,-11,32,12,'#201124');p(-14,-9,28,6,'#a94e37');
    for(let k of [-12,9]){p(k,-3,6,7,'#171326');p(k+2,-1,2,3,'#ffba61');}
    if(slide===1)p(-12,-16,24,6,'#ffc252');
    else {p(-3,-12,6,15,'#2a192b');p(16,0,6,3,'#ffa03e');}
    g.restore();
  }
  g.restore();
}

// Reuse the village sprite's headdress and collar at native pixel size.
function hollowPortrait(g,id,x,y) {
  g.save();
  g.translate(x,y+17);
  g.beginPath();
  g.rect(-8,-25,16,16);
  g.clip();
  g.fillStyle='#100f20';
  g.fillRect(-6,-19,13,10);
  g.fillStyle='#ffeab7';
  g.fillRect(-5,-18,11,7);
  g.fillStyle='#171323';
  g.fillRect(-2,-17,2,4);
  g.fillRect(3,-17,2,4);
  hollowCostume(g,id,1);
  g.restore();
}

// One silhouette and woven trim per house, facing right in the sprite grid.
function hollowCostume(g,kind,face) {
  const hats=[
    ['      aa       ','    abbaa   a  ','   abbbaa  ab  ','  abbbbaaaab   ',' abccbbbbba    ','abcccccccca    ','accbaaaaabc    '],
    ['     aaaaa     ','   aabcccbaa   ','  abbcdddcbba  ','  abbcdddcbba  ',' aabbcccccbbba ','abbbbbbbbbbbbba','aaaaaaaaaaaaaaa'],
    ['       c       ','   c  cdc  c   ','  cdc cdc cdc  ','   cbcbbbcbd   ','   abbbbbba    ','  acccccccca   ','accccccccccccca'],
    [' a           a ',' ab         ba ',' abb   c   bba ','  abbacdcabba  ','  aabbcccbbba  ','  abbbbbbbbba  ','  accccccccca  ']
  ];
  const palette=['#130f24',['#246275','#a34428','#477043','#483063'][kind],hollowClans[kind].color,'#fff7c5'];
  const p=(x,y,w,l,n)=>{g.fillStyle=palette[n];g.fillRect(x,y,w,l);};
  g.save();g.scale(face,1);
  hats[kind].forEach((row,j)=>[...row].forEach((ch,k)=>{if(ch!==' ')p(k-7,j-25,1,1,ch.charCodeAt(0)-97);}));
  for(let j=0;j<7;j++)p(-5-Math.floor(j/3),-10+j,10+j,1,1);
  p(-6,-11,12,2,2);p(-1,-10,3,3,0);p(0,-10,1,2,3);
  if(kind===0){p(-7,-19,2,15,1);p(-8,-18,1,16,2);p(-4,-7,1,4,2);p(3,-7,1,4,2);}
  if(kind===1){p(-7,-10,4,5,0);p(-7,-10,4,2,2);p(-5,-6,11,2,0);p(0,-6,2,2,3);}
  if(kind===2){for(let j=-3;j<=3;j++)p(j*2,-6+Math.abs(j)%2,1,3,2);p(-6,-17,1,6,2);}
  if(kind===3){p(8,-22,1,22,2);p(7,-24,3,5,2);p(8,-25,1,5,3);p(-6,-14,12,3,1);}
  g.restore();
}


function weaverKnot(p,x,amount){
  p(x-2,40,5,Math.ceil(4*amount),'#ad5828');
  p(x-2,40,5,Math.ceil(2*amount),'#ffd078');
  p(x-1,40,2,1,'#fffada');
}

// Coordinates here are in village pixels. The two crews haul in three strokes.
function rebuildWeaverHome(g,age,time,{box,glow,oval,villager}){
  const step=(at,duration)=>smoothHull((age-at)/duration);
  const approach=step(.16,.76), clear=step(.88,.9), splice=step(1.35,.86);
  const haul=[2.22,2.81,3.40].reduce((sum,start)=>sum+step(start,.42),0);
  const fall=1-haul/3, lit=age>=4.25, release=step(3.88,.38);
  const zoom=4.4+.68*step(0,1.3)-.68*step(3.45,1.25);
  box(0,0,640,396,'#090919');
  g.save();
  g.translate(320,198);
  g.scale(zoom,zoom);
  g.translate(-150,-45-6*step(0,1.3)*fall);
  g.save();
  g.scale(.5,.5);
  g.translate(0,-58);
  hollowTerritory(g,0,time,-1,false,lit?null:{clear,splice,fall});
  g.restore();
  for(const side of [-1,1]){
    const pull=Math.sin(Math.PI*haul)**2;
    const x=Math.round(150+side*(52-34*approach+haul*5)+4*fall);
    const bend=(1-splice)*approach*(.5-.5*Math.cos(age*15));
    const y=84-Math.round(2*Math.abs(Math.sin(age*16))*(1-approach));
    oval(x,84,8,1.6,'#0e1326aa');
    g.save();
    g.translate(x,y);
    g.scale(1,1-.28*bend);
    g.rotate(side*(.18*bend-.16*pull));
    villager(0,0,.91,0,-side);
    g.restore();
    const handX=x-side*(7+Math.round(3*pull)), handY=Math.round(y-10+6*bend-4*pull);
    if(splice>0&&release<1){
      // A loose line runs through each anchor and tightens as the crew steps back.
      const ax=150+13*side;
      for(let j=0;j<handY-22;j++){
        const f=j/(handY-22);
        if(f<1-splice||f>1-release)continue;
        box(Math.round(ax+(handX-ax)*f+side*3*Math.sin(f*Math.PI)*(1-pull)),22+j,1,1,'#ffecb4');
      }
      box(ax-2,20,5,5,'#8e552b');box(ax-1,21,3,2,'#ffce70');
    }
    if(approach>0&&release<1){
      box(handX-2,handY-1,4,3,'#174457');box(handX-1,handY-1,2,2,'#ffe1a3');
    }
    if(clear>0&&clear<1)for(let k=0;k<12;k++){
      const f=(age*1.9+k*.23)%1;
      box(154+side*(12+f*(9+k)),80-4*f*(1-f)*(4+k),2,1,k%2?'#82d5bf':'#b48159');
    }
    const knot=step(3.74,.35);
    if(knot&&!lit)weaverKnot(box,150+side*7,knot);
  }
  if(lit){
    const f=step(4.25,.84);
    glow(150,54,24-12*f,'#ffb73daa');
    for(let k=0;k<18;k++){
      const r=6+f*(18+k%7);
      box(150+r*Math.cos(k*7),54+r*Math.sin(k*7),1,1,'rgba(255,235,146,'+(1-f)+')');
    }
  }
  g.restore();
  const fade=1-step(0,.35)+step(5.18,.42);
  if(fade)box(0,0,640,396,'rgba(9,9,25,'+fade+')');
}
