// Keep gameplay in 320 × 198 units, but rasterise text and scenery at display density.
let pitScale = 0, pitViewWidth=320;
function fitMineViewIII(){
  const wide=inEye() && underground() && !behind() && immersive() && innerWidth/innerHeight>=320/198;
  document.body.classList.toggle('mine-wide',wide);
}
function pitResolution(scale,width=320) {
  if (scale === pitScale && width===pitViewWidth) return;
  pitViewWidth=width;
  pitScale = scale;
  world.width = width * (scale || 3);
  world.height = 198 * (scale || 3);
  world.style.imageRendering = scale ? 'auto' : '';
  pen.imageSmoothingEnabled = false;
}
function caveBrush(g) {
  function r(x, y, w, b, c) {
    g.fillStyle = c;
    g.fillRect(Math.floor(x), Math.floor(y), w, b);
  }
  function line(x, y, a, b, w, c) {
    let n = Math.max(Math.abs(x - a), Math.abs(y - b), 1);
    for (let j = 0; j <= n; j++) r(x + ((a - x) * j) / n, y + ((b - y) * j) / n, w, w, c);
  }
  return { r, line };
}

const terrainEdgeColors = ['',
    ['#66392b', '#af6241'],
    ['#384330', '#7c9f49'],
    ['#46404a', '#938d91'],
    ['#673133', '#df722b'],
    ['#15404d', '#38b7b1'],
    ['#57363c', '#de6741'],
    ['#43292a', '#704234'],
    ['#512433', '#843342'],
    ['#2d2939', '#494259'],
    ['#766354', '#ddbd8a'],
    ['#332f3b', '#76635c'],
    ['#1b1821', '#40343b'],
  ];

const minerAtlas = document.getElementById('miner-atlas');

function lanternIconIII(g,x,y,size){
  const {r}=caveBrush(g);
  const ink='#170f19',gold='#ec9c2c',shine='#fff1a1',bronze='#985522';
  g.save();
  g.translate(x,y);
  g.scale(size/20,size/20);
  // Raised bail, turquoise cap, two glass faces and a glowing wick.
  r(-4,-10,8,6,ink);r(-3,-9,6,5,gold);r(-2,-8,4,3,ink);
  r(-8,-5,16,14,ink);
  r(-6,-6,12,2,ink);r(-5,-5,10,2,shine);
  r(-7,-4,14,2,gold);r(-7,-4,9,1,shine);
  r(-3,-7,6,3,'#309ca3');r(-2,-7,4,2,'#acfff7');
  r(-7,-2,14,9,bronze);r(-6,-2,7,9,'#27636c');r(3,-2,3,9,'#184354');
  r(-6,-2,7,2,'#6ac9c3');r(-6,-1,1,4,'#c7ffff');r(4,-2,2,5,'#4ba7af');
  r(-5,2,5,4,'#f57c27');r(-4,1,3,5,'#ffcc42');r(-3,0,1,5,'#fffada');
  r(-5,6,5,1,ink);r(3,4,2,2,gold);
  r(-7,-2,1,9,gold);r(1,-2,1,10,shine);
  r(-7,7,14,2,gold);r(-7,7,9,1,shine);r(2,7,5,2,bronze);
  g.restore();
}
function drawMiner(g, h, x, y, t, lamp) {
  const { r, line } = caveBrush(g);
  const direction = h.face ?? 1;
  if(h.recovering){
    const elapsed=2.5-h.recovering;
    const rise=smoothHull((elapsed-2)/.5);
    const bend=Math.sin(Math.PI*rise);
    const hip=-2-Math.round(3*rise),lean=Math.round(bend*3);
    const ink='#0d0b14';
    g.save();
    g.translate(Math.round(x),Math.round(y));
    g.scale(direction,1);
    // Fold the knees under the hips before lifting the torso.
    for(const side of [-1,1]){
      const foot=Math.round((7+side*2)*(1-rise)+side*rise);
      const knee=Math.round(foot*.55+bend*3);
      line(-1,hip,knee,hip-1-Math.round(3*bend),2,ink);
      line(knee,hip-1-Math.round(3*bend),foot,-2,2,ink);
      r(foot,-2,3,2,ink);
    }
    const shoulder=hip-8+Math.round(bend);
    line(lean-4,shoulder+2,-7,Math.round(-2-5*rise),2,ink);
    r(lean-4,shoulder,9,9,'#171f27');
    r(lean-5,shoulder-1,11,3,'#922b18');
    line(lean-5,shoulder,-11,shoulder+Math.round(6*(1-rise)),2,'#f3673c');
    const hx=lean+Math.round(4-3*rise),hy=shoulder-6+Math.round(2*(1-rise));
    r(hx-6,hy-1,12,10,ink);
    r(hx-5,hy,10,8,'#f9e3b0');
    for(const dx of [-1,3]){
      if(elapsed<1.88)r(hx+dx-1,hy+5,3,1,ink);
      else r(hx+dx,hy+1,1,5,ink);
    }
    if(elapsed<2){
      for(let j=0;j<3;j++){
        const a=t*3.6+j*Math.PI*2/3;
        const u=hx+Math.round(9*Math.cos(a)),v=hy-5+Math.round(2*Math.sin(a));
        r(u-1,v,3,1,'#ffb449');r(u,v-1,1,3,'#fff2b6');
      }
    }
    g.restore();
    return;
  }
  if (h.climb) {
    r(x - 1, 0, 2, y - 10, '#c99d63');
    for (let j = 0; j < y - 8; j += 6) r(x - 2, j, 4, 2, '#764326');
  }
  if (!minerAtlas.naturalWidth) return;
  const stride = (h.ground ?? true) ? Math.round(Math.sin(h.x * 0.4) * 3) : 2;
  const facing = direction < 0 ? 0 : 1;
  const smoothing = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = false;
  function layer(row) {
    g.drawImage(minerAtlas, 0, row * 24, 32, 24, Math.floor(x) - 16, Math.floor(y) - 22, 32, 24);
  }
  for (const j of [-1, 1]) line(x - 1, y - 6, x + stride * j, y - 2, 2, '#0d0b14');
  layer(0);
  for (let j = 0; j < 10; j++) {
    r(x - (4 + j) * direction, y - 14 + Math.sin(j * 0.5 + t * 6), 2, 2, '#f3673c');
  }
  layer(1 + facing);
  if(lamp){
    line(x+3*direction,y-10,x+7*direction,y-11,2,'#362526');
    lanternIconIII(g,x+8*direction,y-8,8);
  }
  g.imageSmoothingEnabled = smoothing;
}

function drawCollectorMiner(g, t) {
  const m = net.mine;
  if (behind() || !m?.inside || m.y < 579) return;
  // Same origin as the gate. Keep the entire sprite on screen at the left wall.
  const x = Math.max(9, Math.round(((m.x - 94) * 320) / 420));
  const y = Math.min(196, Math.round(((m.y - 564) * 198) / 260));
  const lamp = !!(m.gear & 4);
  g.save();
  if (m.ground ?? true) {
    g.fillStyle = '#090810bb';
    g.fillRect(x - 9, y - 1, 19, 2);
  }
  if (lamp) {
    const light = g.createRadialGradient(x, y - 9, 2, x, y - 9, 23);
    light.addColorStop(0, '#ffb54d66');
    light.addColorStop(1, '#ffb54d00');
    g.fillStyle = light;
    g.fillRect(x - 23, y - 32, 46, 46);
  }
  drawMiner(g, m, x, y, t, lamp);
  g.restore();
}

// Both the assembly and the finished sprite use the same woodwork and lashings.
function drawAxeIII(g,b,t,text){
  const {r,line}=caveBrush(g);
  const ink='#0d0b14',ivory='#f9e3b0',wood='#b96835',shade='#70351e',light='#ffbd68';
  function part(i,x,y,ghost){
    const edge=ghost?'#a18c74':ink,body=ghost?'#211d26':wood;
    if(!i){
      r(x-8,y-57,16,115,edge);r(x-6,y-55,12,111,body);
      r(x-10,y+51,20,10,edge);r(x-8,y+53,16,6,body);
      if(ghost)return;
      r(x-6,y-54,3,105,light);r(x+3,y-55,3,106,shade);
      r(x-2,y-14,2,34,'#884124');r(x-8,y+53,16,2,light);
      r(x-7,y-42,14,12,shade);
    }else{
      // Stepped bevel and a mortise that exposes the handle.
      for(let n=0;n<19;n++){
        const l=x-41+Math.floor(Math.abs(n-9)/3),a=y-16+n*2;
        const end=x+(n<2?12:n<14?19:-13-(n-14)*4);
        r(l-2,a-2,end-l+4,6,edge);
      }
      for(let n=0;n<19;n++){
        const l=x-41+Math.floor(Math.abs(n-9)/3),a=y-16+n*2;
        const end=x+(n<2?12:n<14?19:-13-(n-14)*4);
        r(l,a,end-l,2,ghost?body:n<2?light:n>11?shade:wood);
        if(!ghost){
          r(l,a,3,2,ivory);r(l+3,a,4,2,light);
          if(n%4===2)r(l+10,a,11,1,shade);
        }
      }
      r(x-8,y-13,16,23,edge);r(x-6,y-12,12,21,!ghost&&b.fitted[0]&&b.fitted[1]?wood:'#27171a');
    }
  }
  for(const [i,[x,y,a,c]] of axeJointsIII.entries())if(!b.fitted[i])part(i,a,c,true);
  for(const [i,[x,y,a,c]] of axeJointsIII.entries()){
    if(b.drag?.i!==i)part(i,b.fitted[i]?a:x,b.fitted[i]?c:y,false);
  }
  if(b.drag?.i!==undefined)part(b.drag.i,b.drag.x,b.drag.y,false);
  const assembled=b.fitted.every(Boolean);
  function vine(x,y,u,v){
    line(x-1,y-1,u-1,v-1,5,'#18241c');
    line(x,y,u,v,3,'#689338');
    line(x,y,u,v,1,'#e1f183');
  }
  if(assembled)for(let i=0;i<2 && i<=b.bound;i++){
    const [a,c,dir]=axeLoopsIII[i],p=i<b.bound?1:b.pull;
    const span=10+Math.round((1-p)*6);
    for(let n=0;n<1+Math.floor(p*5);n++){
      const y=c-13+n*5;
      vine(169-span,y,169+span,y+(i?4:n%2?7:-3));
    }
    if(i<b.bound){
      vine(158,c-14,180,c+13);vine(180,c-14,158,c+13);
      continue;
    }
    const end=a+dir*p*52,slack=(1-p)*10;
    vine(170,c,170+dir*27,c+slack);
    vine(170+dir*27,c+slack,end-dir*9,c);
    const size=p>=.96?9:10+Math.sin(t*5);
    for(let j=0;j<12;j++){
      const pt=n=>[end-1+size*Math.cos(n*Math.PI/6),c-1+size*Math.sin(n*Math.PI/6)];
      vine(...pt(j),...pt(j+1));
    }
    if(p>=.96)text(end,c+4,'✓',ivory,12);
  }
}

let axeSpriteIII;
function axeIconIII(g,x,y,height){
  if(!axeSpriteIII){
    axeSpriteIII=document.createElement('canvas');
    axeSpriteIII.width=66;
    axeSpriteIII.height=120;
    const ctx=axeSpriteIII.getContext('2d');
    ctx.translate(-126,-47);
    drawAxeIII(ctx,{fitted:[true,true],bound:2});
  }
  const width=Math.round(height*.58);
  g.drawImage(axeSpriteIII,x-width/2,y-height/2,width,height);
}

const woodIconsIII=new Map();
function woodIconIII(g,id,x,y,height){
  if(id===5)return axeIconIII(g,x,y,height);
  if(!woodIconsIII.has(id)){
    const cv=document.createElement('canvas');
    cv.width=id===4?40:64;
    cv.height=72;
    const ctx=cv.getContext('2d'),{r,line}=caveBrush(ctx);
    ctx.translate(cv.width/2,0);
    const ink='#110d16',shade='#70351e',wood='#b96835',gold='#ffbd68',edge='#fff0c1';
    const bar=(a,b,w,h)=>{
      r(a,b,w,h,ink);r(a+2,b+2,w-4,h-4,shade);
      r(a+2,b+2,w-6,h-6,wood);r(a+2,b+2,w-6,2,gold);
    };
    bar(-5,9,10,60);
    r(-3,12,2,53,gold);
    r(1,23,1,13,shade);
    if(id===4){
      // Carved D-grip and a broad, ribbed wooden scoop.
      bar(-12,0,24,17);
      r(-7,6,14,7,ink);ctx.clearRect(-6,7,12,5);
      bar(-7,35,14,10);
      for(let j=0;j<16;j++){
        const w=18-Math.max(0,j-7)*2;
        r(-w,40+2*j,2*w,2,ink);
        if(j===0||j===15)continue;
        r(2-w,40+2*j,2*w-4,2,j===1?gold:j>=8?edge:shade);
        if(j>=14||j===1)continue;
        r(4-w,40+2*j,2*w-8,2,wood);
        r(3-w,40+2*j,2,2,gold);
        r(-2,40+2*j,4,2,shade);
        r(-2,40+2*j,2,2,gold);
      }
      r(-15,43,30,2,gold);r(-12,49,2,6,shade);r(9,46,2,8,shade);
    }else{
      const stone=id===6;
      bar(-7,64,14,8);
      for(let j=0;j<16;j++){
        const top=2+2*Math.floor(j*j/26),depth=16-2*Math.floor(j/3);
        for(const a of [-2*j-2,2*j]){
          r(a,top,2,depth+2,ink);
          if(j===15)continue;
          r(a,top+2,2,depth-2,stone?'#494254':shade);
          r(a,top+2,2,depth-5,stone?(j%4===0?'#8891a2':'#b0b6bf'):wood);
          r(a,top+2,2,2,stone?'#edfaff':j>10?edge:gold);
        }
      }
      bar(-6,0,12,20);
      for(const b of [5,51]){
        for(let n=0;n<4;n++){
          line(-7,b+n*3,5,b+n*3+2,3,'#1d321e');
          line(-6,b+n*3,5,b+n*3+2,1,'#b2d470');
        }
        line(-6,b+10,5,b,3,'#365724');line(-6,b+10,5,b,1,'#e1f183');
      }
    }
    woodIconsIII.set(id,cv);
  }
  const cv=woodIconsIII.get(id),width=Math.round(height*cv.width/cv.height);
  g.drawImage(cv,x-width/2,y-height/2,width,height);
}

// Smooth, world-anchored mist. Only the moving boundary and the lamp need noise.
const mineMistIII = (() => {
  const surface = document.createElement('canvas');
  surface.width = 320;
  surface.height = 198;
  const ctx = surface.getContext('2d');
  let frame = ctx.createImageData(320,198);
  const values = Float32Array.from({length:65536}, (_,i) => pitHash(i,97)/4294967296);
  function noise(x,y){
    const ix=Math.floor(x), iy=Math.floor(y);
    let u=x-ix, v=y-iy;
    u=u*u*(3-2*u);
    v=v*v*(3-2*v);
    const a=(iy&255)*256, b=((iy+1)&255)*256;
    const left=ix&255, right=(ix+1)&255;
    return (values[a+left]*(1-u)+values[a+right]*u)*(1-v)
      +(values[b+left]*(1-u)+values[b+right]*u)*v;
  }
  function ramp(v){
    if(v<=0)return 0;
    if(v>=1)return 1;
    return v*v*(3-2*v);
  }
  return function(g,cx,cy,lx,ly,lamp,t,edge=0,width=320){
    if(surface.width!==width){
      surface.width=width;
      frame=ctx.createImageData(width,198);
    }
    const top=darkDepthIII-48-cy;
    if(top>216)return;
    const pixels=frame.data;
    const start=Math.max(0,top-18);
    const pulse=1+.025*Math.sin(t*5)+.013*Math.sin(t*11);
    for(let y=start;y<198;y++){
      const depth=y-top, dy=y-ly;
      for(let column=0;column<width;column++){
        const x=column+edge;
        const index=(y*width+column)*4;
        const dx=x-lx;
        const distance=lamp?Math.sqrt(dx*dx+dy*dy):1000;
        if(depth>61 && distance>86){
          pixels[index]=pixels[index+1]=pixels[index+2]=0;
          pixels[index+3]=255;
          continue;
        }
        // Bend the drifting filaments outwards and upwards near the hot glass.
        const heat=ramp(1-distance/70);
        const u=(x+cx+dx*heat*.8)*.026;
        const v=(depth+dy*heat*.55+heat*14)*.048;
        const drift=noise(u-t*.39,v+t*.22)-.5;
        const curl=noise(u*.78+t*.23,v*1.25+drift*2.7+t*.47)-.5;
        const a=u+curl*.92+drift*.55, b=v+drift*1.3-curl*.54;
        const plume=noise(a*1.9-t*.53,b*1.7+t*.63);
        const detail=noise(a*4+plume,b*3.6+t*.84);
        const density=plume*.65+detail*.24+drift*.44+curl*.22;
        const boundary=depth+drift*28+curl*18+(density-.45)*12;
        const black=ramp((boundary+5)/34);
        const fade=ramp((depth+18)/18);
        const mist=fade*ramp((boundary+17)/21)*ramp((61-depth)/36);
        const light=ramp((59*pulse-distance+7*curl)/41);
        const silk=ramp(1-Math.abs(density-.54)*5);
        const scatter=(.12+.67*density+.42*silk)*(.94-heat*.7);
        const cold=mist*scatter;
        const warm=fade*ramp((82-distance)/53)*scatter;
        const alpha=Math.min(1,black*(1-light)+cold*.42+warm*.39);
        const tint=1/Math.max(.001,alpha);
        pixels[index]=(cold*35+warm*167)*tint;
        pixels[index+1]=(cold*56+warm*105)*tint;
        pixels[index+2]=(cold*83+warm*48)*tint;
        pixels[index+3]=255*alpha;
      }
    }
    ctx.putImageData(frame,0,0,0,start,width,198-start);
    g.save();
    g.imageSmoothingEnabled=true;
    if(top<0){
      g.fillStyle='#000';
      g.fillRect(-640,-640,1600,640);
      g.fillRect(-640,198,1600,640);
      g.fillRect(edge-640,0,640,198);
      g.fillRect(edge+width,0,640,198);
    }
    g.drawImage(surface,0,start,width,198-start,edge,start,width,198-start);
    g.restore();
  };
})();

function drawPit(g, t, preview = false) {
  let m = net.mine,
    h = hero ?? {
      x: m.x,
      y: m.y,
      face: m.face ?? 1,
      vx: 0,
      ground: m.ground ?? true,
      climb: m.climb,
    },
    cx = Math.round(Math.max(0, Math.min(pitW * 8 - 320, h.x - 160))),
    cy = Math.round(Math.max(0, Math.min(pitFloor * 8 - 174, h.y - 95)));
  pitCam = [cx, cy];
  let ivory = '#f9e3b0',
    amber = '#ffb449',
    blue = '#78e5d0',
    ink = '#0d0b14',
    rust = '#c1533b';
  const { r, line } = caveBrush(g);
  function text(x, y, s, c = ivory, size = 9, align = 'center') {
    g.font = 'bold ' + size + 'px Consolas, monospace';
    g.textAlign = align;
    g.fillStyle = c;
    g.fillText(s, x, y);
  }
  function panel(x, y, w, b, c) {
    r(x, y, w, b, ink);
    r(x + 1, y + 1, w - 2, b - 2, c);
    r(x + 2, y + 2, w - 4, b - 4, '#211d26');
  }
  function gem(x, y, i) {
    let c = oreColors[i];
    if(i===7){
      r(x-4,y-2,9,6,'#888496');r(x-2,y-4,5,8,'#bbb3b6');
      r(x-3,y-1,7,4,ink);r(x-1,y-3,4,5,'#373345');r(x-2,y-2,2,2,'#777482');
      return;
    }
    if(i===6){
      r(x-4,y-4,9,9,ink);
      r(x-3,y-3,7,7,'#a03d25');
      r(x-3,y-3,7,2,'#ffb858');
      r(x-2,y,5,3,'#ed8041');
      r(x-1,y+1,3,1,'#6f241b');
      return;
    }
    if(i===0){
      r(x-4,y-3,8,7,ink);
      r(x-4,y-2,8,5,'#97512e');
      r(x-4,y-2,7,1,'#db9247');
      r(x+1,y-2,3,5,'#ffd688');
      r(x+2,y,1,2,'#a55832');
      return;
    }
    r(x - 4, y - 2, 9, 5, ink);
    r(x - 2, y - 4, 5, 9, ink);
    r(x - 3, y - 1, 7, 3, c);
    r(x - 2, y - 3, 5, 6, c);
    r(x - 2, y - 2, 2, 2, ivory);
  }
  const pigment={l:'#ffbd68',b:'#70351e',g:'#46732c',w:'#c58046',s:'#a0b1bc',h:ivory,f:'#b7cc68',m:'#db7345',r:amber,c:blue};
  function mosaic(pixels,x,y,width,size){
    for(let n=0;n<pixels.length;n++){
      const c=pigment[pixels[n]];
      if(!c)continue;
      const a=x+(n%width)*size,b=y+Math.floor(n/width)*size;
      r(a,b,size,size,c);
      if(size>4){
        r(a,b,size,1,'#fff6bb70');
        r(a,b+size-2,size,2,'#431c225a');
        r(a,b,1,size,'#ffe9b835');
      }
    }
  }
  function ropeIcon(x,y,size){
    g.save();
    g.translate(x,y);
    g.scale(size/36,size/36);
    const colors=['#bce572','#eced89','#80dcb0'];
    const greens=['#568c41','#91ac46','#328565'];
    function braid(points){
      for(const [a,b] of points)r(a-3,b-3,7,7,ink);
      for(const [a,b] of points)r(a-2,b-2,5,5,'#20432a');
      points.forEach(([a,b],n)=>{
        const i=Math.floor(n/3)%3;
        r(a-2,b-2,4,4,greens[i]);
        if(n%3!==2)r(a-2,b-2,2,2,colors[i]);
      });
    }
    for(let j=2;j>=0;j--){
      braid(Array.from({length:48},(_,k)=>{
        const a=k*Math.PI/24;
        return [Math.round(10*Math.cos(a))-4+j*2,Math.round(11*Math.sin(a))-3+j*2];
      }));
    }
    braid([[8,-8],[9,-7],[10,-6],[11,-5],[12,-4],[13,-3],[14,-1],[14,1],[14,3],[13,5],[12,7],[12,9],[12,11]]);
    for(let i=0;i<3;i++)line(11+i,12,9+3*i,16,2,greens[i]);
    for(const [a,b] of [[-8,-10],[-5,11]]){
      r(a-2,b-5,10,10,ink);
      for(let j=0;j<3;j++){
        line(a-1,b-4+j*3,a+5,b-3+j*3,2,'#83a13d');
        line(a-1,b-4+j*3,a+4,b-3+j*3,1,'#e1f183');
      }
    }
    g.restore();
  }
  function tool(x, y, i, c) {
    if(i===0||i===4||i===5||i===6)return woodIconIII(g,i,x,y,18);
    if(i===1)return ropeIcon(x,y,20);
    if(i===2)return lanternIconIII(g,x,y,20);
    if(i===8){
      g.save();g.translate(x,y+8);g.scale(.48,.48);labSpriteIII(g,t);g.restore();return;
    }
    if (i === 3) {
      r(x-5,y-7,10,10,ink);r(x-4,y-8,8,2,rust);
      r(x-5,y-6,10,2,amber);r(x-4,y-3,8,4,'#31898c');r(x-3,y-3,6,1,blue);
      for(const side of [-1,1]){
        r(x+side*6-1,y-3,3,2,amber);r(x+side*8-1,y-4,2,6,rust);
      }
      for(let j=0;j<4;j++)r(x-4+j,y+2+j*2,9-2*j,2,j%2?blue:amber);
    }
  }
  const width=preview?320:pitViewWidth,edge=(320-width)/2;
  g.imageSmoothingEnabled = false;
  r(edge, 0, width, 198, ink);
  let reveal = smoothHull((h.y - 675) / 145),
    scale = 1 - 0.474 * reveal;
  g.save();
  if(!preview && !bench && !finalCavernIII(h)){
    const impact=Math.max(0,1-(t-(h.quakeAt??-1))/.18);
    const shake=(h.drilling?1.35:0)+impact*2.4;
    g.translate(Math.round(shake*Math.sin(t*173)),Math.round(shake*Math.cos(t*137)));
  }
  let approach = smoothHull((h.x - 382) / 139) * reveal;
  scale += approach * 0.23;
  g.translate(
    reveal * cx * 0.526 + approach * 0.23 * (cx - 608),
    reveal * (16 + (cy - 552) * 0.526) + approach * (0.23 * (cy - 824) - 8),
  );
  g.scale(scale, scale);
  for (let i = 0; i < 26; i++) {
    let X = i * 16 - ((cx * 0.32) % 64),
      Y = -((cy * 0.25) % 48);
    r(X, Y, 9, 260, h.y < 180 ? '#2a1921' : h.y < 331 ? '#15222d' : '#291420');
    r(X, Y, 2, 260, '#33252d');
    for (let j = 0; j < 6; j++) r(X + 1, Y + 48 * j, 11, 3, '#493039');
  }
  if (cy < 56) {
    r(edge, 0, width, 56 - cy, '#264645');
    for (let i = 0; i < 30; i++) {
      let a = i * 13 - (cx % 38),
        b = 25 + (pitHash(i, 4) % 27) - cy;
      r(a, 0, 7, b, '#183633');
      r(a + 2, 0, 2, b + 6, '#56925b');
    }
  }

  if (cy < 552) {
    // Condensation, hanging roots and luminous spores behind the excavated wall.
    for (let i = 0; i < 54; i++) {
      let X = ((i * 117 + 683 - Math.floor(cx * 0.45)) % 367) - 20;
      let Y = ((i * 83 + 1134 - Math.floor(cy * 0.66)) % 225) - 14;
      if (i % 4 === 0) {
        for (let j = 0; j < 20; j++) {
          let a = X + Math.sin(j * 0.19 + i) * 3;
          r(a, Y + j * 2, 2, 2, h.y < 180 ? '#3f4530' : '#552532');
          if (j % 8 === 0) r(a - 1, Y + j * 2, 4, 1, h.y < 180 ? '#627043' : '#a34639');
        }
      } else {
        let phase = (t * 0.23 + i * 0.43) % 1;
        r(X + Math.sin(t + i) * 4, Y + phase * 35, 1, 2, i % 5 ? '#69484a' : '#6aa893');
      }
    }
  }
  if (cy > 350) {
    let x = 94 - cx,
      y = 558 - cy;
    r(-cx, 552 - cy, 608, 272, '#110e16');
    for (let i = 0; i < 18; i++) {
      let a = 12 + i * 34 - cx;
      r(a, y - 6, 21, 273, '#37292b');
      r(a + 2, y - 6, 3, 273, '#735346');
      for (let j = 0; j < 7; j++) r(a - 2, y + 41 * j, 25, 5, ink);
    }
    // The miner is already in the foreground of this view.
    group[0].paint(t * 1000, false);
    panel(x - 5, y - 5, 430, 270, '#a98362');
    g.drawImage(group[0].cv, 0, 0, 320, 198, x, y, 420, 260);
    // The collector is on the other side of a sealed observation window.
    for (let i = 0; i < 7; i++) {
      let a = x + i * 70;
      r(a, y, 2, 260, '#aeccd032');
      r(a + 2, y, 1, 260, '#0b141957');
      for (let j = 0; j < 3; j++) line(a + 3, y + 32 + j * 80, a + 24, y + 11 + j * 80, 2, '#d3faf717');
    }
    r(x, y, 420, 260, '#122c3929');
    panel(x + 151, y + 235, 118, 20, '#967460');
    text(x + 210, y + 249, 'I · CONTREPRESSION', ivory, 10);
    drawGate(g, group[0].state, cx, cy, t, h.knock);
  }
  let lamp = !!(m.gear & 4),
    tiles = document.getElementById(lamp ? 'mine-lit' : 'mine-dark');
  for (let j = Math.floor(cy / 8) - Math.ceil(17 * reveal); j < Math.ceil((cy + 198) / 8) + 6; j++)
    for (let i = reveal ? 0 : Math.floor((cx+edge) / 8); i < (reveal ? pitW : Math.ceil((cx+edge+width) / 8)); i++) {
      let k = cellIII(i, j),
        x = i * 8 - cx,
        y = j * 8 - cy,
        q = pitHash(i, j);
      if (!k) {
        if (j >= 7 && j < 68 && cellIII(i, j + 1) && q % 5 === 1) {
          r(x + 3, y + 3, 2, 5, '#80605a');
          r(x + 1, y + 2, 6, 3, j > 42 ? rust : blue);
          r(x + 2, y + 1, 4, 2, ivory);
        }
        continue;
      }
      if(k===15){
        // Concrete cap, exposed ribbed steel and two anchor plates.
        r(x,y,8,8,'#515362');
        r(x,y,8,6,'#93939a');
        r(x,y,8,1,'#e0dcd1');
        r(x,y+7,8,1,ink);
        for(let n=0;n<6;n++){
          const seed=pitHash(i,n);
          r(x+seed%8,y+1+(seed>>4&3),1,1,n%2?'#6c6d75':'#bcb8ae');
        }
        r(x,y+3,8,3,'#36323a');
        r(x,y+4,8,1,'#b66b45');
        for(let n=0;n<8;n+=4){
          r(x+n,y+3,1,2,'#efae72');
          r(x+n+1,y+4,1,2,'#84432e');
        }
        if(i===36||i===39){
          r(x,y-1,8,4,ink);r(x+1,y,6,2,'#626676');
          r(x+3,y,2,2,ivory);
        }
        if(i===35||i===40)r(x+(i===35?0:7),y+1,1,6,'#47444a');
        continue;
      }
      if(k===14){
        const top=j===11, grain=Math.floor(2*Math.sin(i*.65+j));
        r(x,y,8,8,top?'#783125':'#53221e');
        r(x,y+(top?0:7),8,1,top?'#ed994c':'#2f1921');
        for(let l=0;l<2;l++){
          const a=y+3+grain+3*l;
          line(x,a,x+7,a+Math.sign(Math.cos(i*.65+j)),1,l?'#451e19':'#bc5830');
        }
        if(q%5===0){
          r(x+1,y+2,6,4,'#d0783b');r(x+2,y+3,4,2,'#4c1c19');
        }
        continue;
      }
      let light = terrainEdgeColors[k === 13 ? 10 : k][1];
      if (tiles.naturalWidth) g.drawImage(tiles, (q % 16) * 24, k * 24, 24, 24, x, y, 8, 8);
      if (k === 8 && Math.sin(t * 5 + i * 0.4 + j) > 0.6) r(x + 1, y + 1, 5, 1, '#e4654c');
      if(m.blocks?.[j*pitW+i]){
        r(x,y,8,1,'#da9a58');
        r(x,y+7,8,1,'#533126');
        r(x+1,y+2,2,2,'#b67a46');
      }
      if (j === 7 && !cellIII(i,j-1)) {
        r(x, y, 8, 2, '#84ab48');
        r(x + 3, y - 3, 1, 4, '#c7dd70');
      }
      if (j === 7 && !cellIII(i,j-1) && i > 33 && i < 42) r(x, y, 8, 2, '#b7d459');
      if (!cellIII(i, j - 1)) r(x, y, 8, 0.5, k < 7 ? oreColors[k - 1] : light);
    }
  let x = Math.round(h.x - cx),
    y = Math.round(h.y - cy);
  if (!lamp && h.y > 160 && h.y < darkDepthIII) {
    const radius = 62;
    let shadow = g.createRadialGradient(x, y - 10, radius * 0.32, x, y - 10, radius * 1.25);
    shadow.addColorStop(0, 'rgba(13,11,20,0)');
    shadow.addColorStop(1, 'rgba(13,11,20,.93)');
    g.globalAlpha = Math.min(1, (h.y - 160) / 140);
    r(edge, 0, width, 198, shadow);
    g.globalAlpha = 1;
  }
  if(cy<60 && m.gear&256){
    g.save();g.translate(labXIII-cx,56-cy);
    labSpriteIII(g,t);
    if(!(m.gear&8)){
      panel(23,-28,25,25,blue);
      tool(35,-16,3,ivory);
    }
    g.restore();
  }
  if(cy<60 && m.gear&1){
    const built=!!(m.gear&128),burn=m.burn||0;
    g.save();
    g.translate(furnaceIII-cx,56-cy);
    if(!built)g.globalAlpha=.42+.14*Math.sin(t*3);
    r(-16,-20,32,20,ink);r(-12,-24,24,5,ink);
    r(4,-29,9,9,ink);r(5,-28,7,9,'#81777a');r(3,-30,11,3,'#b4a69e');
    for(let j=0;j<6;j++){
      const n=j===5?3:4;
      for(let i=0;i<n;i++){
        const a=i*8-4*n+1,b=-4*j-4;
        r(a,b,7,3,['#796f76','#665e6a','#918282'][(j+i)%3]);
        r(a,b,7,1,'#b4a79a');
      }
    }
    r(-9,-12,18,11,ink);r(-6,-15,12,4,ink);
    r(-10,-2,20,2,'#774335');
    g.globalAlpha=1;
    if(burn){
      const glow=g.createRadialGradient(0,-7,1,0,-7,25);
      glow.addColorStop(0,'#ffb13bda');glow.addColorStop(1,'#ff480000');
      r(-26,-33,52,52,glow);
      for(let i=-3;i<=3;i++){
        const size=Math.round(9-Math.abs(i)*1.5+3*Math.sin(17*t+i*4));
        r(i*2,-3-size,2,size,'#ff6c24');r(i*2,-3-size/2,2,size/2,'#fff78c');
      }
      for(let i=0;i<6;i++){
        const f=(t*1.3+i/6)%1;
        r(8+Math.sin(i+f*6)*4,-30-16*f,2,2,amber);
      }
    }
    const cost=built?10:30, id=built?0:2, ready=m.bag[id]>=cost;
    const dx=t-(h.shortAt??-5)<.35?Math.round(2*Math.sin(46*t)):0;
    panel(-72+dx,-28,52,19,ready||burn?blue:'#b08050');
    if(!burn){
      gem(-64+dx,-19,id);
      text(-43+dx,-15,Math.min(cost,m.bag[id])+'/'+cost,ready?blue:ivory,9);
    }else{
      gem(-61,-19,7);
      r(-52,-21,26,4,ink);r(-52,-21,26*(1-burn/bellowsStrokesIII),4,amber);
    }
    if(h.found===8 && t-h.foundAt<1.4){
      gem(-2,-24-(t-h.foundAt)*9,7);text(10,-21-(t-h.foundAt)*9,'+1',ivory,9);
    }
    g.restore();
  }
  if(cy<60){
    g.save();
    g.translate(-cx,56-cy);
    if(!hasBenchIII(m)){
      const ready=m.bag[0]>=4, pulse=t-(h.woodHint??-10);
      const c=ready?blue:ivory;
      // Only the steel shoes are solid until the timbers have been fitted.
      g.globalAlpha=.55+.23*Math.sin(t*3);
      for(let a=285;a<323;a+=5){
        r(a,-23,3,1,c);r(a,-17,3,1,c);
      }
      for(const a of [285,322])r(a,-22,1,5,c);
      for(const a of [291,295,313,317]){
        r(a,-15,1,3,c);r(a,-10,1,3,c);
      }
      g.globalAlpha=1;
      for(const a of [288,310]){
        r(a,-6,10,6,ink);r(a+2,-6,6,4,'#273038');
        r(a,-6,2,5,'#adb0bb');r(a+8,-6,2,5,'#adb0bb');
        r(a+3,-2,4,1,'#85858f');
      }
      const dx=pulse<.35?Math.round(2*Math.sin(pulse*46)):0;
      panel(237+dx,-28,42,19,ready?blue:pulse<.5?amber:'#b08050');
      g.save();g.translate(248+dx,-19);g.scale(1.6,1.6);gem(0,0,0);g.restore();
      text(266+dx,-15,Math.min(4,m.bag[0])+'/4',c,10);
      if(ready){
        const z=2+Math.round(Math.sin(t*5));
        for(const a of [286,322]){
          r(a-z,-23,z*2+1,1,ivory);r(a,-23-z,1,z*2+1,ivory);
        }
      } else if(pulse<1.6){
        g.globalAlpha=Math.sin(pulse*Math.PI/1.6);
        for(let i=30;i<=44;i++)if(cellIII(i,8)===1){
          r(i*8,8,8,1,amber);r(i*8,15,8,1,amber);
          if(i===31||i===43)gem(i*8+4,11-Math.floor(pulse*10),0);
        }
      }
    } else {
      for(const a of [291,313]){
        r(a,-16,5,16,ink);r(a+1,-15,3,14,'#bb713f');
        r(a+1,-8,2,2,ivory);
      }
      r(292,-7,24,3,'#95522e');
      r(285,-21,38,7,ink);r(286,-20,36,4,'#ba6838');
      r(286,-20,36,1,'#ffd582');r(311,-22,7,8,'#676273');r(312,-22,5,2,ivory);
    }
    g.restore();
  }
  drawMiner(g, h, x, y, t, lamp);
  if(h.strikes && h.hit && !h.hit[3] && t-h.hit[2]<.45){
    const a=h.hit[0]*8-cx,b=h.hit[1]*8-cy;
    const progress=h.strikes/h.blows;
    for(let i=0;i<Math.ceil(progress*4);i++)
      line(a+3+i%2*2,b+i*2,a+5-i%2*2,b+Math.min(7,i*2+2),1,ink);
    if(progress>.4)line(a+3,b+4,a+1,b+3,1,ink);
    if(progress>.7)line(a+5,b+5,a+7,b+3,1,ink);
  }
  if (h.hit && t - h.hit[2] < 0.2) {
    let [i, j, at, locked] = h.hit,
      X = i * 8 - cx,
      Y = j * 8 - cy;
    g.strokeStyle = locked ? rust : ivory;
    g.strokeRect(X + 0.5, Y + 0.5, 8, 8);
    line(x, y - 8, x + (X + 4 - x) * 0.54, y - 8 + (Y + 12 - y) * 0.54, 2, '#c8864b');
    if (h.tool>=0 && h.tool!==3 && !locked) tool(x + (X + 4 - x) * 0.5, y - 8 + (Y + 12 - y) * 0.5, h.tool, ivory);
  }
  if(h.drilling){
    const phase=t*20;
    const a=Math.round(x+(h.face||1)*4),b=Math.round(y-13);
    line(x,y-9,a,b+3,2,'#b67a46');
    r(a-6,b-1,12,9,ink);
    r(a-5,b,10,6,'#a14830');
    r(a-5,b,10,2,amber);
    r(a-3,b+3,6,2,blue);
    r(a-1,b+7,2,11,'#627e89');
    for(let j=0;j<5;j++){
      const width=Math.max(2,8-j);
      const shine=Math.sin(phase-j*1.6);
      r(a-width/2,b+7+j*2,width,2,shine>0?'#60c2ca':'#2e555e');
      r(a+shine*(width-2)/2,b+7+j*2,2,1,'#c7f7e5');
    }
  }
  sparksIII = sparksIII.filter(([a, b, v, w, start, c, size]) => {
    let age = t - start;
    if(size){
      if(age>.52)return false;
      const px=a+age*v-cx,py=b+age*w+age*age*230-cy;
      const width=Math.max(1,Math.round(size*(1-age*1.7)));
      if(size===1)line(px,py,px-v*.035,py-(w+460*age)*.035,1,c);
      else{
        r(px,py,width+1,width+1,ink);
        r(px,py,width,width,c);
        r(px,py,1,1,ivory);
      }
      return true;
    }
    if (age > 0.38) return false;
    r(a + age * v - cx, b + w * age + age * age * 175 - cy, 2, 2, c);
    return true;
  });
  if(h.hit?.[4] !== undefined && t-h.hit[2]<1.25){
    const [i,j,at,,id]=h.hit, age=t-at;
    const a=i*8-cx+4,b=j*8-cy-15-Math.round(2*Math.sin(Math.min(1,age/.28)*Math.PI));
    g.save();
    g.globalAlpha=Math.min(1,(1.25-age)*4);
    panel(a-12,b-12,24,24,amber);
    if(id===0||id===4||id===5||id===6)woodIconIII(g,id,a,b,20);
    else if(id===2)lanternIconIII(g,a,b,20);
    else if(id===3)tool(a,b,3,ivory);
    else mosaic(plansIII[id].join(''),a-9,b-9,12,1.5);
    r(a-2,b+12,5,1,amber);
    r(a-1,b+13,3,1,amber);
    g.restore();
  }
  // Darkness belongs to the terrain, regardless of the player's depth.
  if(!finalCavernIII(h))mineMistIII(g,cx,cy,x+8*(h.face??1),y-8,lamp,t,edge,width);
  if(!preview && !bench && buildingIII && soilAimIII){
    const col=Math.floor((soilAimIII.x+cx)/8),row=Math.floor((soilAimIII.y+cy)/8);
    for(const [a,b] of soilCellsIII(h,m,col,row)){
      const left=a*8-cx,top=b*8-cy;
      r(left,top,8,8,'#ce9e6480');
      r(left,top,8,1,'#ffdea9bc');
      r(left,top,1,8,'#ffdea9bc');
    }
  }
  // The deep cavern also scales the camera as the collector comes into view.
  const focus = preview && g.getTransform().transformPoint({ x, y: y - 18 });
  g.restore();
  if (group[0].state.door === 1 && h.x > 550 && h.y > 804) {
    g.globalAlpha = hullUnit((h.x - 550) / 42) * 0.88;
    r(edge, 0, width, 198, '#ffefbf');
    g.globalAlpha = 1;
  }
  if (preview) return focus;
  if(h.returnFade>0){
    g.globalAlpha=h.returnFade/.45;
    r(edge,0,width,198,'#000');
    g.globalAlpha=1;
  }
  if(h.dark>0 && !lamp){
    const age=h.dark;
    g.save();
    g.globalAlpha=Math.min(.978,age*2.7);
    r(edge,0,width,198,'#000');
    g.globalAlpha=1;
    if(age<2.9){
      g.globalAlpha=Math.min(1,age*4,(2.9-age)*3);
      g.save();
      g.translate(160,68+2*Math.sin(age*4));
      g.scale(1.7,1.7);
      panel(-12,-12,24,24,amber);
      tool(0,0,2,ivory);
      g.restore();
    }
    if(age>2.65 && age<4.47){
      const rush=Math.max(0,(age-4.1)/.37)**3;
      const blink=age>3.32 && age<3.44;
      const shake=h.caught?8:0;
      g.translate(160+Math.sin(age*3)*6+shake*Math.sin(age*115),100+shake*Math.cos(age*91));
      g.scale(1+rush*5,1+rush*5);
      g.globalAlpha=Math.min(1,(age-2.65)*3);
      for(const side of [-1,1]){
        g.save();g.scale(side,1);
        const halo=g.createRadialGradient(16,0,0,16,0,21);
        halo.addColorStop(0,'#ff401968');halo.addColorStop(1,'#ff230000');
        r(-5,-21,42,42,halo);
        for(let i=0;i<8;i++){
          const height=blink?1:Math.min(7,i*2+1,15-i*2);
          r(8+i*2,2-Math.floor(i*.7),2,height,'#ff6035');
          if(!blink && i>0 && i<7)r(8+i*2,3-Math.floor(i*.7),2,height-2,'#ffdd8a');
        }
        if(!blink){r(14,0,2,6,'#250612');r(16,0,2,2,'#fff');}
        g.restore();
      }
    }
    g.restore();
    if(h.caught){if(age>=4.47)r(edge,0,width,198,'#000');return;}
  }
  panel(3, 3, 57, 20, '#6c8c68');
  text(31, 16, '↑ Forêt', ivory, 10);
  if(bench){
    panel(207,3,58,20,'#b38852');
    text(236,16,blueprintIII?'‹ Retour':'× Fermer',amber,10);
  }
  if(!bench && canBuildIII(m)){
    const left=soilButtonXIII(h);
    panel(left,65,73,21,buildingIII?blue:'#89664e');
    r(left+6,71,9,9,'#9b5934');r(left+6,71,9,2,'#edb974');
    text(left+42,79,(showPads?'':'B ')+'Terre '+(m.soil||0),buildingIII?blue:ivory,8);
  }
  panel(63, 3, bench?144:202, 20, '#53463d');
  for (let j = 0; j < 8; j++) {
    let a = (bench?69:72) + j * (bench?17.6:25);
    gem(a, 13, j);
    text(
      a + 5,
      16,
      String(Math.min(99, m.bag[j]||0)),
      h.found === j + 1 && t - h.foundAt < 0.5 ? amber : ivory,
      8,
      'left',
    );
  }
  if (bench) {
    panel(10, 26, 300, 169, '#9b7955');
    if(!hasBenchIII(m)){
      function timber(i,x,y,turn,ghost){
        const [,,w,b]=jointsIII[i];
        g.save();
        g.translate(x,y);
        g.rotate(turn*Math.PI/2);
        const u=-w/2,v=-b/2;
        r(u,v,w,b,ghost?'#8f8271':ink);
        r(u+1,v+1,w-2,b-2,ghost?'#38313a':'#ae5d32');
        if(!ghost){
          r(u+2,v+1,w-4,2,'#f8bc66');
          r(u+2,-v-4,w-4,3,'#713824');
          for(let n=0;n<9;n++){
            const a=pitHash(n,i);
            r(u+2+a%(w-8),v+3+(a>>6 & 255)%(b-7),5,1,'#86432a');
          }
        }
        const c=ghost?'#ccad79':'#ffce87';
        if(i<2){
          r(-4,v-5,8,6,c);
          r(i?u:0,5,8,12,'#201923');
          r(i?u:0,5,8,2,c);
        }else if(i===2){
          for(const a of [-41,33])r(a,-5,8,10,c);
        }else{
          for(const a of [-45,37]) r(a,3,8,5,ink);
          r(u+1,v,w-2,2,c);
        }
        g.restore();
      }
      jointsIII.forEach(([a,b],i)=>timber(i,a,b,0,true));
      const j=joineryIII;
      for(const p of j.parts)if(p!==j.part)timber(p.i,p.x,p.y,p.turn,false);
      if(j.part)timber(j.part.i,j.part.x,j.part.y,j.part.turn,false);
      text(160,187,h.until>t?h.note:'Toucher pour tourner · Glisser pour assembler',ivory,9);
      return;
    }
      const poly=(pts,color,edge)=>{
        g.beginPath();
        for(const [a,c] of pts)g.lineTo(Math.round(a),Math.round(c));
        g.closePath();g.fillStyle=color;g.fill();
        if(edge){g.strokeStyle=edge;g.lineWidth=.85;g.stroke();}
      };
    function lampModel(angle,complete,preview=-1,lit=false,open=false){
      const project=(x,y,z)=>kilnPointIII(angle,x,y,z);
      const frame=(x,y,z,w,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>project(x+u*w/2,y,z+v*d/2));
      const order=lanternPartsIII.map((s,i)=>({s,i,depth:project(s.x,0,s.z)[2]}))
        .filter(({i})=>complete || i===preview || m.lanternMask&(1<<i))
        .sort((a,b)=>Math.sign(a.s.stage)-Math.sign(b.s.stage) || a.depth-b.depth || a.s.y-b.s.y);
      for(const {s,i} of order){
        const {x,y,z,w,d,h,ore}=s;
        const ghost=i===preview;
        const palette=ore===3?['#fff2a1','#da8827','#92501f']:ore===4?
          ['#b2fffa','#38999c','#22597b']:['#605363','#302431','#17121c'];
        const edge=ghost?ivory:ore===4?'#a1fdf2':ink;
        function box(a,c,u,v){
          const bot=frame(a,c,z,u,d),top=frame(a,c+v,z,u,d);
          for(let k=0;k<4;k++){
            const l=(k+1)%4;
            if(top[k][0]>=top[l][0])poly([bot[k],bot[l],top[l],top[k]],palette[1+k%2],edge);
          }
          poly(top,palette[0],edge);
        }
        g.save();
        if(ghost)g.globalAlpha=.52;
        if(s.stage===5){
          for(const sign of [-1,1])box(sign*.48,y,.14,h);
          box(0,y+h,1.08,.16);
        }else if(s.stage===2){
          const face=open && z>0;
          g.globalAlpha=ghost ? .56 : .26;
          box(x,y+(face?1.12:0),w,h-(face?1.12:0));
          const [a,c]=project(x,y+h-.42,z);
          line(a-3,c+6,a+2,c,1,'#e1ffff');
        }else box(x,y,w,h);
        if(ore===7 && lit){
          const [a,c]=project(0,y+h,0);
          const glow=g.createRadialGradient(a,c-15,0,a,c-15,62);
          glow.addColorStop(0,'#ffec92');glow.addColorStop(.4,'#ff8b2588');glow.addColorStop(1,'#ff7b1300');
          r(a-62,c-77,124,124,glow);
          for(let n=-4;n<=4;n++){
            const height=31-5*Math.abs(n)+3*Math.sin(n+16*t);
            r(a+2*n-1,c-height,2,height,amber);r(a+2*n-1,c-height*.64,2,height*.64,ivory);
          }
        }
        g.restore();
      }
    }
    function lanternPuzzle(b){
      const stage=lanternStageIII(m),d=b.drag;
      if(stage===6){
        g.save();g.translate(-42,8);
        lampModel(0,true,-1,!!b.ignited,true);
        g.restore();
        if(!b.ignited){
          const lit=t<b.litUntil;
          const a=d?.lit?d.x:244,c=d?.lit?d.y:65;
          const spin=d&&!d.lit?Math.max(0,d.y-d.startY):0;
          r(a-13,c+23,28,58,ink);r(a-11,c+30,24,49,'#923c26');
          r(a-9,c+39,19,34,'#c55d31');r(a-8,c+39,3,33,'#f98b45');
          r(a-11,c+20,24,16,'#a0978d');r(a-10,c+21,7,9,'#29222b');
          for(let j=0;j<3;j++)r(a-9+j*7,c+31,4,3,ink);
          r(a,c+15,14,14,ink);
          for(let j=0;j<4;j++)r(a+2,c+16+(j*3+Math.floor(spin))%12,10,2,'#bdb5a8');
          if(lit){
            const glow=g.createRadialGradient(a-5,c+11,1,a-5,c+11,27);
            glow.addColorStop(0,'#ffb229ac');glow.addColorStop(1,'#ff8b1500');
            r(a-32,c-16,54,54,glow);
            for(let j=0;j<6;j++){
              const height=21-Math.abs(j-2)*4+2*Math.sin(t*21+j);
              r(a-9+j*2,c+20-height,2,height,amber);
              r(a-9+j*2,c+20-height*.55,2,height*.55,ivory);
            }
          }else{
            for(let k=0;k<3;k++)r(a+19,c+15+(k*4+t*19)%17,3,2,amber);
          }
          text(160,186,lit?'Approche la flamme du charbon':'Fais rouler la molette vers le bas',ivory,9);
        }
        return;
      }
      const hit=d?.carry?lanternTargetIII(b,m,d.x,d.y):-1;
      const preview=hit>=0 && !(m.lanternMask&(1<<hit)) && lanternPartsIII[hit].ore===d.ore?hit:-1;
      const project=(x,z)=>kilnPointIII(b.angle,x,0,z);
      poly([[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>project(1.33*x,1.33*z)),'#120e17','#816453');
      lampModel(b.angle,false,preview);
      panel(16,54,65,99,'#ab8657');
      r(19,57,59,93,'#efdaa7');
      g.save();g.translate(48,103);g.scale(.55,.55);g.translate(-150,-97);
      lampModel(b.angle,true,-1,true);
      g.restore();
      [3,4,7].forEach((id,j)=>{
        const c=60+j*44,count=lanternLeftIII(m,id);
        const active=lanternPartsIII.some((s,i)=>s.stage===stage && s.ore===id && !(m.lanternMask&(1<<i)));
        panel(231,c-19,64,38,active?amber:'#675659');
        g.save();g.translate(250,c);g.scale(2.4,2.4);gem(0,0,id);g.restore();
        text(277,c+4,count,active?ivory:'#978884',12);
      });
      if(d?.carry&&preview<0){
        g.save();g.translate(d.x,d.y);g.scale(2.3,2.3);gem(0,0,d.ore);g.restore();
      }
      text(160,186,'Glisse les matériaux · Tourne la lanterne',ivory,9);
    }
    function drawKiln(b,complete,landing=-1){
        const project=(x,y,z)=>kilnPointIII(b.angle,x,y,z);
        const square=(x,y,z,w,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>project(x+u*w/2,y,z+v*d/2));
        poly(square(0,0,0,3.35,3.35),'#120e17','#816453');
        function block(s,i,ghost=false){
          const {x,z,w,d}=s;
          const lift=!ghost && i===b.drop?Math.max(0,1-(t-b.placed)*6)**2*1.3:0;
          const base=s.level+lift;
          const bot=square(x,base,z,w-.025,d-.025),top=square(x,base+1,z,w-.025,d-.025);
          for(let k=0;k<4;k++){
            const l=(k+1)%4;
            if(top[k][0]<top[l][0])continue;
            const face=[bot[k],bot[l],top[l],top[k]];
            poly(face,ghost?'#75cfbc':k%2?'#554955':'#827276',ghost?ivory:ink);
            if(ghost)continue;
            const a=(bot[k][0]+top[l][0])/2,c=(bot[k][1]+top[l][1])/2;
            r(a-4,c,4,1,'#473c47');r(a+2,c-3,2,2,'#ac9380');
          }
          if(ghost){
            poly(top,'#b3f6e5','#fff5cd');
            return;
          }
          poly(top,['#b59e89','#a38d83','#c6af96'][i%3],ink);
          const [a,c]=project(x,base+1,z);
          if(i===29)poly(square(x,base+1,z,.62,.62),ink,'#78655a');
          else for(let j=0;j<5;j++)r(a+pitHash(i,j)%15-8,c+pitHash(j,i)%7-4,2+j%3,1,j%2?'#edd3ab':'#887671');
        }
        const order=(complete?masonryIII:kilnSitesIII).map((s,i)=>({s,i,depth:project(s.x,0,s.z)[2]}))
          .filter(({i})=>complete || laidIII(m,i))
          .sort((a,c)=>a.s.level-c.s.level||a.depth-c.depth);
        for(const {s,i} of order)block(s,i);
        if(landing>=0){
          g.save();
          g.globalAlpha=.55;
          block(kilnSitesIII[landing],landing,true);
          g.restore();
        }
        return order.length;
    }
    const age=t-(h.crafted?.at??-10);
    if(age<1.6){
      const id=h.crafted.id, done=id===-1;
      const title=done?'Établi assemblé':id===8?'Atelier électronique':id===7?'Four construit':toolsIII[id][0]+' fabriquée';
      const glow=g.createRadialGradient(160,94,5,160,94,100);
      glow.addColorStop(0,'#c18642');
      glow.addColorStop(1,'#211d26');
      r(12,28,296,165,glow);
      for(let n=0;n<36;n++){
        const angle=n*2.4,dist=26+(1-Math.exp(-age*4))*(20+n%6*10);
        const a=160+Math.cos(angle)*dist*1.35,b=91+Math.sin(angle)*dist*.7+age*age*10;
        const s=Math.round((1-age/1.6)*(2+Math.sin(t*9+n)));
        if(s>0){r(a-s,b,2*s+1,1,amber);r(a,b-s,1,2*s+1,ivory);}
      }
      g.save();
      const zoom=1-Math.exp(-age*13)*Math.cos(age*20);
      g.translate(160,90+2*Math.sin(age*5));
      g.scale(zoom,zoom);
      if(done){
        for(const x of [-32,21]){
          r(x,-13,11,40,ink);r(x+2,-13,7,38,'#b46231');r(x+3,-6,4,4,ivory);
        }
        r(-24,10,48,7,'#874526');
        r(-43,-24,86,14,ink);r(-41,-22,82,9,'#b9713c');r(-41,-22,82,3,ivory);
        r(17,-27,15,18,'#615565');r(17,-27,15,4,'#c2bfbb');
      }else if(id===0||id===4||id===5||id===6)woodIconIII(g,id,0,0,82);
      else if(id===2){
        g.scale(.59,.59);g.translate(-150,-97);lampModel(-.55,true,-1,true);
      }else if(id===7){
        g.scale(.51,.51);
        g.translate(-150,-100);
        drawKiln({angle:-.55,drop:-1},true);
      }else if(id===3 || id===8){
        g.scale(.68,.68);g.translate(-150,-97);
        electronicsModelIII(g,poly,id,-.55+t*.35,-1,-1,id===3?10:0);
      }else if(id===1)ropeIcon(0,0,80);
      else mosaic(plansIII[id].join(''),-30,-30,12,5);
      g.restore();
      text(160,148,title,ivory,15);
      text(160,168,done?'Atelier prêt':id===8?'À droite de l’établi':id===7?'10 bois · 1 charbon':'Outil équipé',blue,10);
      return;
    }
    if(isElectronicsIII())return drawElectronicsIII(g,blueprintIII,m,t,{panel,text,gem,poly,tool});
    if(blueprintIII?.id===2)return lanternPuzzle(blueprintIII);
    if(blueprintIII?.id===7){
      const b=blueprintIII;
      for(let j=0;j<7;j++){
        r(13,29+j*21,294,20,j%2?'#31252a':'#39292b');
        for(let i=0;i<18;i++)r(18+pitHash(i,j)%248,30+j*21+pitHash(j,i)%17,7+i,1,'#493031');
      }
      if(!(m.gear&128)){
        const landing=b.drag?.carry?kilnDropIII(b,m,b.drag.x,b.drag.y):-1;
        const count=drawKiln(b,false,landing);
        panel(15,66,66,79,'#ab8657');
        r(18,69,60,73,'#e1c38a');
        r(20,71,56,69,'#efdaa7');
        g.save();
        g.translate(48,105);
        g.scale(.45,.45);
        g.translate(-150,-102);
        drawKiln({angle:b.angle,drop:-1},true);
        g.restore();
        panel(225,61,73,90,'#987456');
        function looseStone(a,c){
          poly([[a-20,c],[a,c-10],[a+20,c],[a,c+10]],'#c5ad96',ink);
          poly([[a-20,c],[a,c+10],[a,c+22],[a-20,c+12]],'#827276',ink);
          poly([[a+20,c],[a,c+10],[a,c+22],[a+20,c+12]],'#554955',ink);
          r(a-6,c,6,2,'#8f7970');r(a+2,c-4,5,1,ivory);
        }
        for(let j=0;j<Math.min(3,30-count)-(b.drag?.carry?1:0);j++)looseStone(261,109-j*13);
        text(261,143,count+' / 30',ivory,10);
        if(b.drag?.carry && landing<0){
          g.globalAlpha=.72;
          looseStone(b.drag.x,b.drag.y-8);
          g.globalAlpha=1;
        }
        text(160,188,'Glisse pour poser ou tourner · Touche pour retirer',ivory,9);
      }else{
        const p=b.stroke,heat=b.heat,done=!!b.done;
        const glow=g.createRadialGradient(91,105,4,91,105,80);
        glow.addColorStop(0,'#ff9944');glow.addColorStop(1,'#ff361000');
        r(39,51,104,108,ink);
        for(let j=0;j<6;j++)for(let i=0;i<4;i++){
          const a=40+i*26,c=52+j*18;
          r(a,c,25,17,'#635461');r(a,c,25,13,(i+j)%2?'#94817b':'#837374');
          r(a,c,24,2,'#c7ab92');r(a+6,c+6,5,2,'#645663');
        }
        r(56,83,70,62,ink);r(65,73,52,15,ink);r(77,66,28,12,ink);
        if(!done){
          g.globalAlpha=.22+heat*.74;r(11,28,160,150,glow);g.globalAlpha=1;
          for(let i=0;i<11;i++){
            const a=63+i*5,h=(.22+heat*.78)*(54-5*Math.abs(i-5)+10*Math.sin(i+14*t));
            r(a,135-h,5,h,'#fa5724');r(a,135-h*.65,5,h*.65,amber);r(a,135-h*.32,5,h*.32,ivory);
          }
          for(let i=0;i<5;i++){
            r(61+12*i,128,11,12,i<(bellowsStrokesIII-(m.burn||bellowsStrokesIII))?'#353140':'#9a4f2c');
            r(63+12*i,129,7,3,'#da8339');
          }
        }else{
          g.save();g.translate(91,108);g.scale(4,4);gem(0,0,7);g.restore();
          text(91,138,'+1',ivory,12);
        }
        const y=65+55*p;
        r(128,115,54,11,ink);r(128,117,54,5,'#c07c42');
        for(let j=0;j<6;j++){
          const a=y+(136-y)*j/6,c=y+(136-y)*(j+1)/6;
          poly([[165,119+j*3],[251,a],[251,c],[165,122+j*3]],j%2?'#6e2920':'#b9512b',ink);
        }
        for(const c of [y,137]){
          poly([[155,122],[278,c-7],[278,c+5],[155,132]],'#a26136',ink);
          line(157,122,277,c-7,2,'#ffbd68');
          r(247,c-8,8,14,'#483941');r(261,c-7,19,10,amber);
        }
        r(157,122,10,10,ink);r(159,124,6,6,ivory);
        for(let i=0;i<5;i++)r(184+16*i,42,12,5,done||i<5-(m.burn||5)?amber:'#625152');
        text(160,186,done?'Charbon obtenu':'Abaisse le soufflet puis laisse-le se regonfler',ivory,9);
      }
      return;
    }
    if(blueprintIII?.id===5 || blueprintIII?.id===1){
      const b=blueprintIII;
      for(let j=0;j<7;j++){
        const y=30+j*21;
        r(14,y,292,20,j%2?'#36242a':'#39282b');
        for(let i=0;i<20;i++)r(18+pitHash(i,j)%248,y+2+pitHash(j,i)%16,9+i,1,'#482f2d');
        for(const x of [18,299])r(x,y+8,3,3,ink);
      }
      if(b.id===1){
        const colors=[['#558f42','#c3eb80'],['#97af48','#f1ee91'],['#308664','#81deb3']];
        function strand(a,c,u,v,id){
          const [base,shine]=colors[id];
          line(a-5,c-5,u-5,v-5,11,ink);
          line(a-4,c-4,u-4,v-4,9,base);
          line(a-3,c-3,u-3,v-3,3,shine);
          const n=Math.floor(Math.hypot(u-a,v-c)/8);
          for(let k=1;k<n;k++){
            const x=a+(u-a)*k/n,y=c+(v-c)*k/n;
            line(x-3,y+1,x+2,y-2,1,'#243320');
          }
        }
        const order=[0,1,2],d=b.drag,tied=b.crossings.length===braidLengthIII;
        const recoil=Math.max(0,1-(t-b.recoil)*4)*4*Math.sin(t*60);
        let y=45;
        for(const side of b.crossings){
          const dx=(side-1)*10;
          strand(160-dx,y,160-dx,y+8,order[2-side]);
          strand(160,y,160+dx,y+8,order[1]);
          strand(160+dx,y,160,y+8,order[side]);
          [order[side],order[1]]=[order[1],order[side]];
          y+=8;
        }
        if(tied){
          const bottom=d?Math.max(117,d.y):117;
          for(let i=0;i<3;i++)strand(150+i*10,y,154+i*6,bottom,order[i]);
          panel(145,bottom-5,30,12,amber);
          for(let j=0;j<3;j++)r(152+j*7,bottom-2,3,6,ivory);
        }else{
          const active=b.crossings.at(-1);
          const slots=[0,2,1].filter(i=>i!==d?.slot);
          if(d)slots.push(d.slot);
          for(const i of slots){
            const held=d?.slot===i;
            const a=held?d.x:160+(i-1)*76+recoil,c=held?d.y:146;
            const start=150+i*10;
            const mid=(start+a)/2, sag=held?0:6;
            strand(start,y,mid,(y+c)/2+sag,order[i]);
            strand(mid,(y+c)/2+sag,a,c,order[i]);
            if(!held && i!==1 && i!==active){
              g.globalAlpha=.32+.22*Math.sin(t*5);
              r(a-13,c-13,27,27,'#f6d375');g.globalAlpha=1;
            }
            panel(a-8,c-8,17,17,i===1?ivory:'#ae7b48');
            r(a-5,c-5,11,11,colors[order[i]][0]);
            r(a-5,c-4,11,3,colors[order[i]][1]);
            for(let k=-1;k<=1;k++)line(a+3*k,c+7,a+5*k,c+14,2,colors[order[i]][0]);
          }
        }
        panel(133,32,54,15,'#af7340');
        r(136,35,48,5,'#b97542');r(136,35,48,1,ivory);
        for(let x of [140,178])r(x,37,3,4,ink);
        text(160,186,tied?'Tire le nœud vers le bas':'Ramène un brin extérieur au centre · alterne les côtés',ivory,8);
        return;
      }
      drawAxeIII(g,b,t,text);
      const assembled=b.fitted.every(Boolean);
      text(160,186,!assembled?'Emboîte le manche et la lame':b.bound?'Enroule la poignée · tire la boucle':'Serre la tête · tire la boucle',ivory,9);
      return;
    }
    if(blueprintIII){
      const {id,turns}=blueprintIII,plan=plansIII[id];
      text(69,60,toolsIII[id][0],amber,12);
      panel(32,68,74,74,'#856141');
      mosaic(plan.join(''),39,75,12,5);
      for(let k=0;k<9;k++){
        const a=126+k%3*44,b=38+Math.floor(k/3)*44;
        panel(a,b,44,44,'#866042');
        mosaic(tileIII(plan,k,turns[k]),a+2,b+2,4,10);
      }
      text(160,187,'Tourne les pièces pour reproduire le modèle',ivory,9);
      return;
    }
    recipeOrderIII(m).forEach((i,row)=>{
      const [name,desc,cost]=toolsIII[i],y=29+row*23;
      const built=m.gear & (1<<i), unlocked=readyIII(m,i);
      const ok=unlocked && cost.every(([id,n])=>m.bag[id]>=n);
      panel(16,y,288,23,built?'#408077':ok?amber:'#5b4641');
      g.globalAlpha=unlocked?1:.53;
      tool(30,y+11,i,ivory);
      text(44,y+10,name,built?blue:ivory,9,'left');
      text(44,y+19,desc,'#dfd1c5',8,'left');
      if(built)text(269,y+15,i===8?'CONSTRUIT':'ÉQUIPÉ',blue,9);
      else cost.forEach(([id,n],j)=>{
        const a=188+j*(cost.length===4?29:37);
        gem(a,y+11,id);
        text(a+7,y+14,n,m.bag[id]>=n?blue:'#ff8864',10,'left');
      });
      g.globalAlpha=1;
    });
    for(let i=0;i<8;i++)text(29+37*i,177,oreNames[i],oreColors[i],8);
    text(160, 188, h.until > t ? h.note : 'Toucher une recette pour fabriquer', ivory, 9);
    return;
  }
  let depth = Math.max(0, Math.floor(h.y / 8) - 7);
  if (!mobileScreen.matches && !showPads && !h.dark && reveal < 0.65 && h.y>64) {
    let labelX = y < 64 ? 67 : 160;
    r(labelX - 57, 23, 114, 14, '#110e18df');
    text(
      labelX,
      33,
      depth +
        ' m   ·   ' +
        (h.y < 168
          ? 'Racines'
          : h.y < 328
            ? 'Géodes'
            : h.y < 488
              ? 'Moelle'
              : h.y < 552
                ? 'Blindage'
                : 'Collecteur'),
      ivory,
    );
  }
  if (reveal < 0.85 && h.until>t) {
    panel(42,133,236,17,'#806344');
    text(160,145,h.note,ivory,9);
  }
  if (showPads)
    for (let [x, k] of [
      [24, 'left'],
      [76, 'right'],
      [245, 'dig'],
      [294, 'jump'],
    ]) {
      g.globalAlpha = [...pads.values()].includes(k) ? 0.94 : 0.78;
      panel(x - 16, 157, 33, 34, '#977655');
      if(k==='dig' && buildingIII){
        r(x-7,167,14,14,'#b5794d');r(x-7,167,14,3,amber);
      } else if (k === 'dig') tool(x,174,m.gear&8?3:h.tool>=0?h.tool:m.gear&64?6:m.gear&1?0:m.gear&32?5:4,amber);
      else {
        let dx = k === 'left' ? 1 : -1;
        g.beginPath();
        if (k === 'jump') {
          g.moveTo(x - 7, 177);
          g.lineTo(x, 170);
          g.lineTo(x + 7, 177);
        } else {
          g.moveTo(x + 3 * dx, 167);
          g.lineTo(x - 4 * dx, 174);
          g.lineTo(x + 3 * dx, 181);
        }
        g.lineWidth = 2;
        g.strokeStyle = ivory;
        g.stroke();
      }
      g.globalAlpha = 1;
    }
}
