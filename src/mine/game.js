// III · Les Entrailles. Only excavated cells and inventory need saving.
const pitW = 76,
  pitH = 107,
  pitFloor = 103;
const oreNames = ['Bois', 'Fibre', 'Pierre', 'Or', 'Diamant', 'Cuivre', 'Bois dur', 'Charbon'];
const oreColors = ['#cb844d', '#b2d470', '#adb0bb', '#ffad3d', '#59eee2', '#f4774c', '#ec995b', '#777988'];
const toolsIII = [
  [
    'Pioche',
    'Brise la roche',
    [
      [6, 10],
      [1, 20],
    ],
  ],
  [
    'Corde',
    'Maintenir saut pour remonter',
    [
      [1, 40],
    ],
  ],
  [
    'Lanterne',
    'Éclaire les profondeurs',
    [
      [3, 10],
      [4, 5],
      [7, 1],
    ],
  ],
  [
    'Foreuse',
    'Traverse les os et le métal',
    [
      [5, 25],
      [4, 15],
      [3, 30],
      [7, 10],
    ],
  ],
  ['Pelle','Terre et racines vertes',[[0,2]]],
  ['Hache','Coupe le bois et le bois dur',[[0,2],[1,10]]],
  ['Pioche améliorée','Brise la pierre dure',[[2,10],[0,10]]],
  ['Four','Transforme le bois en charbon',[[2,30]]],
  ['Atelier électronique','Pour fabriquer la foreuse',[[2,62],[5,50],[4,20],[0,20]]],
];
// Gear bits retain their original meanings in saves and chapter shortcuts.
const recipeOrderIII=m=>[4,5,m.gear&1?6:0,1,2,8];
const needsIII=[32,1,65,327,0,16,1,1,71];
const readyIII=(m,i)=>(m.gear & needsIII[i])===needsIII[i];
const nextToolIII=m=>recipeOrderIII(m).find(i=>!(m.gear & (1<<i)));
// Each blueprint is cut into nine independently rotating tiles.
const plansIII=[
  ['..llllw.....','.lwbbwwl....','....bbgfl...','.....fgfwl..','....lwgfbwl.','...lwb..bwl.','..fwb....bw.','.gfg.....bw.','lfg.......b.','wb..........','............','............'],
  ['...fffff....','..ff...ff...','.ff.fff.ff..','.f.ff.ff.f..','.f.f..ff.f..','.f.ffff..f..','.ff.....ff..','..ffffff.f..','.........f..','.........ff.','..........wf','..........ww'],
  ['....rrrr....','...rr..rr...','...r....r...','..rrrrrrrr..','.rrrrrrrrrr.','..rccccccr..','..rchhhccr..','..rchhcccr..','..rccccccr..','..rrrrrrrr..','.rrrrrrrrrr.','............'],
  ['............','...mmmm.....','..mmrrmm....','.mmrccrmm...','.mrcchrmms..','.mmrccrmmsss','.mmrrrrmms..','..mmmmmm....','..mm..mm....','..mm........','..rr........','............'],
  ['....wwww....','....w..w....','....wwww....','.....ww.....','.....ww.....','.....ww.....','.....ww.....','..wwwwwwww..','..whhwwwww..','...whwwww...','....wwww....','.....ww.....'],
  null, // The axe uses the assembly bench.
  ['....swws....','..shhsshhs..','.shsswwsshs.','shs..ff..shs','ss...ff...ss','s....lw....s','.....lw.....','.....lw.....','.....lw.....','.....ff.....','.....ff.....','.....wb.....'],
  null, // The furnace uses the 3D masonry layout.
];
let blueprintIII=null;
function tileIII(plan,i,turn){
  let pixels='';
  for(let n=0;n<16;n++){
    let x=n%4,y=n>>2;
    for(let j=0;j<turn;j++) [x,y]=[y,3-x];
    pixels+=plan[4*Math.floor(i/3)+y][4*(i%3)+x];
  }
  return pixels;
}
function turnTileIII(x,y){
  const b=blueprintIII;
  if(x<126||x>=258||y<38||y>=170)return;
  const i=Math.floor((x-126)/44)+3*Math.floor((y-38)/44);
  const plan=plansIII[b.id];
  if(tileIII(plan,i,0)===tileIII(plan,i,1))return;
  b.turns[i]=(b.turns[i]+1)%4;
  clank(210+24*i,.14);
  if(b.turns.every((t,k)=>tileIII(plan,k,t)===tileIII(plan,k,0))){
    blueprintIII=null;
    finishToolIII(b.id);
  }
}
let digHand = null,
  bench = false,
  sparksIII = [],
  pitCam = [0, 0],
  mineCache;
const underground = () => !!net?.mine?.inside;
function pitHash(x, y) {
  let a = Math.imul(x + 783, 354637) + Math.imul(y + 384, 785369);
  a = Math.imul(a ^ (a >>> 13), 19349663);
  return (a ^ (a >>> 16)) >>> 0;
}
function geology(x, y) {
  if (x < 1 || x >= pitW - 1 || y >= pitFloor) return 12;
  if (y < 7 || y >= 69) return 0;
  if (y === 68) return 11;
  if (y >= 61) return y % 5 === 1 ? 10 : 11;
  if (y === 41 || y === 42 || y === 57) return y < 50 ? 13 : 10;
  if (y === 21 || y === 22) return 9;
  if(y===11 || y===12)return 14;
  // Galleries cut across the strata. Veins are independent of frame rate and mining order.
  if (
    [
      [16, 15, 7, 3],
      [52, 13, 9, 3],
      [30, 30, 10, 4],
      [57, 36, 9, 4],
      [19, 49, 10, 4],
      [47, 51, 13, 5],
    ].some(([u, v, a, b]) => ((x - u) / a) ** 2 + ((y - v) / b) ** 2 < 1)
  )
    return 0;
  let q = pitHash(x, y),
    k = pitHash(Math.floor(x / 3), Math.floor(y / 2)) % 13;
  if (y < 21) {
    if (y === 7) return 7;
    // Shallow roots within jumping distance of the workshop.
    if(y<11 && ((x>=30 && x<=33) || (x>=41 && x<=44)))
      return y===8 ? 1 : 2;
    // Green root beds extend outwards from the workshop, above the hardwood.
    if(y===10 && x%9!==0)return 2;
    if(y<11 && k===2) return 7;
    if(y>=16 && x%15<4)return 1;
    if (x % 15 === 4 || x % 15 === 5) return 1;
    if (x % 15 === 10 || x % 15 === 11) return 2;
    if (y < 11) return k < 2 ? k+1 : 7;
    if (y >= 13 && y < 16) return 3;
    return k < 3 ? k + 1 : q % 11 === 1 ? 4 : 7;
  }
  if (y < 41) {
    if(y>=24 && y<=25 && x%11<3)return 3;
    if (x % 19 === 7 || x % 19 === 8) return 5;
    if (x % 19 === 13 || x % 19 === 14) return 4;
    return k < 3 ? 4 : k < 6 ? 5 : q % 12 === 1 ? 6 : 9;
  }
  if (x % 16 === 4 || x % 16 === 5) return 6;
  return k < 4 ? 6 : k === 7 ? 4 : k === 8 ? 5 : 8;
}
function cellIII(x, y) {
  if (x < 1 || x >= pitW - 1 || y >= pitFloor) return 12;
  if (y < 0) return 0;
  if (y===7 && ((x>=35 && x<=40)||(x>=26 && x<=29)||(x>=51 && x<=54))) return 15; // Reinforced workshop footing
  if (net.mine.blocks?.[y * pitW + x]) return 7;
  return net.mine.holes[y * pitW + x] ? 0 : mineCache[y * pitW + x];
}
function enterMine() {
  stopPWMIII(blueprintIII);
  net.mine ??= { holes: {}, bag: Array(8).fill(0), gear: 0, x: 332, y: 56 };
  delete ending().walker;
  net.mine.inside = true;
  blueprintIII=null;
  clearHands();
  hero = null;
  bench = false;
  sparksIII = [];
  clank(77, 0.56);
  write();
}
function toForest() {
  stopPWMIII(blueprintIII);
  buildingIII=false;
  net.mine.inside = false;
  clearHands();
  hero = null;
  bench = false;
  Object.assign(ending(), { x: 1350, y: 171 });
  write();
}
function mineTip(txt) {
  if (hero) {
    hero.note = txt;
    hero.until = worldClock + 2;
  }
}
const nearBenchIII = h => h && Math.abs(h.x-304)<35 && Math.abs(h.y-56)<10;
const hasBenchIII = m => m.workshop || m.gear;
let joineryIII, buildingIII = false;
function completedIII(id){
  hero.crafted={id,at:worldClock};
  hero.until=0;
  craftVictoryIII();
  haptic([34,55,75]);
  write();
}
const canBuildIII = m => !(m.gear & 2);
function soilButtonXIII(h){
  return h.x-pitCam[0]>205?3:244;
}
let soilAimIII=null;
function soilCellsIII(h,m,x,y){
  if(!canBuildIII(m))return [];
  const free=[[x,y],[x+1,y],[x,y-1],[x+1,y-1]].filter(([col,row])=>{
    const center=col*8+4;
    return row>=4 && row<69 && !cellIII(col,row) &&
      !(row<7 && (Math.abs(center-304)<22 || Math.abs(center-224)<16 || Math.abs(center-labXIII)<16)) &&
      !(Math.abs(center-h.x)<8 && row*8<h.y && row*8+8>h.y-20);
  });
  const result=[];
  while(result.length<m.soil){
    const i=free.findIndex(([col,row])=>[[col-1,row],[col+1,row],[col,row-1],[col,row+1]]
      .some(([a,b])=>cellIII(a,b) || result.some(([c,d])=>a===c && b===d)));
    if(i<0)break;
    result.push(free.splice(i,1)[0]);
  }
  return result;
}
function placeIII(h,m,x,y) {
  if (!canBuildIII(m)) return;
  if(!m.soil)return mineTip('Creuse pour récupérer de la terre');
  const cells=soilCellsIII(h,m,x,y);
  if(!cells.length)return;
  for(const [col,row] of cells)(m.blocks ??= {})[row*pitW+col]=1;
  m.soil-=cells.length;
  forestFoley('forestPickup',.68,.28);
  h.delay=.16;
}
function buildModeIII(){
  if (!canBuildIII(net.mine)) return;
  buildingIII=!buildingIII;
  soilAimIII=null;
  clearHands();
  mineTip(buildingIII ? 'Vise le sol ou saute et pose' : 'Creuser');
}
// Two keyed uprights, a stretcher and a worktop. Tap to turn, drag to fit.
const jointsIII = [[119,111,16,66],[201,111,16,66],[160,122,66,12],[160,70,116,16]];
function fitIII(e,x,y){
  const j=joineryIII;
  if(e.type==='pointerdown'){
    j.part=j.parts.find(p=>!p.fixed && Math.abs(x-p.x)<Math.max(17,(p.turn%2?p.h:p.w)/2+4) &&
      Math.abs(y-p.y)<Math.max(17,(p.turn%2?p.w:p.h)/2+4));
    if(j.part) Object.assign(j,{id:e.pointerId,x,y});
    return;
  }
  const p=j.part;
  if(!p || e.pointerId!==j.id) return;
  if(e.type==='pointermove'){
    p.x=p.homeX+x-j.x; p.y=p.homeY+y-j.y;
    return;
  }
  if(e.type==='pointerup'){
    const [a,b]=jointsIII[p.i];
    if(Math.hypot(x-j.x,y-j.y)<6) {
      p.turn=(p.turn+(p.i===3?2:1))%4;
      clank(215,.13);
    } else if(Math.hypot(x-a,y-b)<22 && p.turn%(p.i===2?2:4)===0){
      Object.assign(p,{fixed:true,x:a,y:b});
      clank(290+p.i*65,.35);
      if(j.parts.every(q=>q.fixed)){
        net.mine.bag[0]-=4;
        net.mine.workshop=true;
        completedIII(-1);
      }
    } else {
      mineTip(Math.hypot(x-a,y-b)<22 ? 'Tourne la pièce' : 'Vérifie les encoches');
      clank(76,.16);
    }
  }
  if(!p.fixed) Object.assign(p,{x:p.homeX,y:p.homeY});
  j.part=null;
}
const axeJointsIII=[[258,105,170,105],[71,79,170,68]];
const axeLoopsIII=[[218,68,1],[122,140,-1]];
function fitAxeIII(e,x,y){
  const b=blueprintIII;
  if(e.type==='pointerdown'){
    if(b.drag)return;
    for(const [i,[a,c]] of axeJointsIII.entries()){
      if(!b.fitted[i] && Math.abs(x-a)<(i?47:19) && Math.abs(y-c)<(i?29:61)){
        b.drag={id:e.pointerId,i,dx:a-x,dy:c-y,x:a,y:c};
        return;
      }
    }
    if(!b.fitted.every(Boolean))return;
    const [a,c]=axeLoopsIII[b.bound];
    if(Math.hypot(x-a,y-c)<23)b.drag={id:e.pointerId,start:x,teeth:0};
    return;
  }
  const d=b.drag;
  if(!d || d.id!==e.pointerId)return;
  const release=e.type==='pointerup';
  if(e.type==='pointercancel'){
    b.pull=0;b.drag=null;
    return;
  }
  if(d.i!==undefined){
    d.x=x+d.dx;d.y=y+d.dy;
    if(!release)return;
    const [,,a,c]=axeJointsIII[d.i];
    if(Math.hypot(d.x-a,d.y-c)<23){
      b.fitted[d.i]=true;
      forestFoley('forestStone',1.25,.7);
      haptic(18);
    }else forestFoley('forestStone',.7,.35);
  }else{
    b.pull=Math.min(1,Math.max(0,(x-d.start)*axeLoopsIII[b.bound][2]/52));
    const teeth=Math.floor(b.pull*5);
    if(teeth>d.teeth){
      forestFoley('forestPickup',.68+teeth*.1,.28);
      haptic(9);
    }
    d.teeth=teeth;
    if(!release)return;
    if(b.pull>=.96){
      b.bound++;
      forestFoley('forestStone',1.45,.64);
      haptic(32);
      if(b.bound===2){
        blueprintIII=null;
        finishToolIII(5);
      }
    }else forestFoley('forestPickup',.62,.35);
    b.pull=0;
  }
  b.drag=null;
}
const braidLengthIII=8;
function braidIII(e,x,y){
  const b=blueprintIII, tied=b.crossings.length===braidLengthIII;
  if(e.type==='pointerdown'){
    if(b.drag)return;
    const slot=tied?1:Math.round((x-160)/76)+1;
    if(slot<0||slot>2||Math.hypot(x-160-(slot-1)*76,y-(tied?117:146))>25)return;
    b.drag={id:e.pointerId,slot,x,y};
    return;
  }
  const d=b.drag;
  if(!d||d.id!==e.pointerId)return;
  d.x=Math.max(36,Math.min(284,x));
  d.y=Math.max(66,Math.min(173,y));
  if(e.type==='pointermove')return;
  b.drag=null;
  if(e.type!=='pointerup')return;
  if(tied && y>=160 && Math.abs(x-160)<45){
    blueprintIII=null;
    finishToolIII(1);
    return;
  }
  if(!tied && d.slot!==1 && d.slot!==b.crossings.at(-1) && Math.hypot(x-160,y-146)<32){
    b.crossings.push(d.slot);
    forestFoley('forestPickup',.75+.07*b.crossings.length,.58);
    haptic(18);
  }else{
    b.recoil=worldClock;
    forestFoley('forestStone',.8,.34);
  }
}
const furnaceIII=224, bellowsStrokesIII=5;
// Nine hearth stones, two U-shaped courses, six roof slabs and the flue.
const masonryIII=[];
for(let level=0;level<3;level++)for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++){
  if(level && x===0 && z>=0)continue;
  masonryIII.push({x,z,level,w:1,d:1});
}
for(const z of [-.75,.75])for(let x=-1;x<=1;x++)
  masonryIII.push({x,z,level:3,w:1,d:1.5});
masonryIII.push({x:0,z:-.75,level:4,w:1,d:1});
// The openings are valid places to put a stone, but must be clear to finish a course.
const kilnSitesIII=masonryIII.slice();
for(const level of [1,2])for(const z of [0,1])
  kilnSitesIII.push({x:0,z,level,w:1,d:1});
for(const z of [-.75,.75])for(let x=-1;x<=1;x++){
  if(z===-.75 && x===0)continue;
  kilnSitesIII.push({x,z,level:4,w:1,d:1});
}
const laidIII=(m,i)=>i<30?!!(m.stones&(1<<i)):!!m.looseStones?.includes(i);
const kilnCountIII=m=>kilnSitesIII.filter((_,i)=>laidIII(m,i)).length;
function kilnPointIII(angle,x,y,z){
  const u=Math.cos(angle),v=Math.sin(angle),depth=x*v+z*u;
  return [150+29*(x*u-z*v),135+depth*15-17*y,depth];
}
function courseIII(m){
  return masonryIII.findIndex((_,i)=>!(m.stones & (1<<i)));
}
function kilnLevelIII(m){
  return m.looseStones?.length ? kilnSitesIII[m.looseStones[0]].level : masonryIII[courseIII(m)]?.level;
}
function kilnReachIII(angle,s){
  return kilnPointIII(angle,s.x,0,s.z)[2]>=-.05;
}
function kilnTargetIII(b,m,x,y){
  const level=kilnLevelIII(m);
  let hit=-1,best=19;
  // Include occupied and rear slots so a missed drop cannot fill a neighbour.
  kilnSitesIII.forEach((s,i)=>{
    if(s.level!==level)return;
    const [a,c]=kilnPointIII(b.angle,s.x,level+.5,s.z);
    const dist=Math.hypot(a-x,c-y);
    if(dist<best){hit=i;best=dist;}
  });
  return hit;
}
function kilnDropIII(b,m,x,y){
  const hit=kilnTargetIII(b,m,x,y);
  return hit>=0 && !laidIII(m,hit) && kilnReachIII(b.angle,kilnSitesIII[hit]) ? hit : -1;
}
function fireIII(){
  const m=net.mine;
  if(!(m.gear&1) || !hero)return;
  if(Math.abs(hero.x-furnaceIII)>42 || Math.abs(hero.y-56)>10)return mineTip('Approche du four');
  const built=!!(m.gear&128);
  // The wood supply is finite. Avoid burning the last workshop timber for surplus fuel.
  if(built && !m.burn && !(m.gear&256) && m.bag[7]>=(m.gear&4?10:11))
    return mineTip('Charbon suffisant · Garde le bois pour l’atelier');
  if(built ? !m.burn && m.bag[0]<10 : m.bag[2]<30){
    hero.shortAt=worldClock;
    return;
  }
  clearHands();
  buildingIII=false;
  bench=true;
  hero.crafted=null;
  blueprintIII={id:7,angle:-.55,stroke:0,heat:0,drag:null,drop:-1,placed:-10};
}
function bellowsSoundIII(){
  const a=fxAudio;
  if(!sound || a?.state!=='running')return;
  const start=a.currentTime,src=a.createBufferSource(),filter=a.createBiquadFilter(),gain=a.createGain();
  src.buffer=a.createBuffer(1,Math.floor(a.sampleRate*.45),a.sampleRate);
  const data=src.buffer.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  filter.type='bandpass';
  filter.frequency.setValueAtTime(1200,start);
  filter.frequency.exponentialRampToValueAtTime(260,start+.42);
  gain.gain.setValueAtTime(0,start);
  gain.gain.linearRampToValueAtTime(.42,start+.05);
  gain.gain.exponentialRampToValueAtTime(.001,start+.44);
  src.connect(filter).connect(gain).connect(soundOutputs.get(a)||soundOutput(a));
  src.start();
}
// Coordinates are in the same projected space as the furnace.
const lanternPartsIII=[];
for(const x of [-1,1])for(const z of [-1,1]){
  lanternPartsIII.push({stage:0,ore:3,x:x*.61,z:z*.61,y:0,w:1.2,d:1.2,h:.52});
  lanternPartsIII.push({stage:1,ore:3,x:x*.96,z:z*.96,y:.52,w:.27,d:.27,h:3});
}
for(const side of [-.96,.96]){
  lanternPartsIII.push({stage:2,ore:4,x:side,z:0,y:.55,w:.1,d:1.64,h:2.94});
  lanternPartsIII.push({stage:2,ore:4,x:0,z:side,y:.55,w:1.64,d:.1,h:2.94});
}
lanternPartsIII.push(
  {stage:1,ore:7,x:0,z:0,y:.52,w:.78,d:.78,h:.6},
  {stage:3,ore:3,x:0,z:0,y:3.52,w:2.46,d:2.46,h:.45},
  {stage:4,ore:4,x:0,z:0,y:3.97,w:.72,d:.72,h:.42},
  {stage:5,ore:3,x:0,z:0,y:4.39,w:1,d:.16,h:1.24}
);
const lanternStageIII=m=>Math.min(...lanternPartsIII.map((s,i)=>m.lanternMask&(1<<i)?6:s.stage));
const lanternLeftIII=(m,id)=>lanternPartsIII.filter((s,i)=>s.ore===id && !(m.lanternMask&(1<<i))).length;
function lanternTargetIII(b,m,x,y){
  let hit=-1,best=24;
  const stage=lanternStageIII(m);
  lanternPartsIII.forEach((s,i)=>{
    if(s.stage!==stage)return;
    const [a,c]=kilnPointIII(b.angle,s.x,s.y+s.h/2,s.z);
    const dist=Math.hypot(a-x,c-y);
    if(dist<best){hit=i;best=dist;}
  });
  return hit>=0 && kilnReachIII(b.angle,lanternPartsIII[hit])?hit:-1;
}
function lanternInputIII(e,x,y){
  const b=blueprintIII,m=net.mine,stage=lanternStageIII(m);
  if(e.type==='pointerdown'){
    if(b.drag || b.ignited)return;
    const ore=[3,4,7].find((id,j)=>Math.abs(x-263)<32 && Math.abs(y-60-j*44)<21 && lanternLeftIII(m,id));
    const lighter=stage===6;
    if(lighter && Math.abs(x-244)>34)return;
    const lit=b.litUntil>worldClock;
    if(lighter && (lit?y<65||y>172:Math.abs(y-91)>23))return;
    b.drag={id:e.pointerId,x,y,startX:x,startY:y,angle:b.angle,ore,lit,offset:e.pointerType==='touch'?23:0,carry:lighter||ore!==undefined};
    return;
  }
  const d=b.drag;
  if(!d || d.id!==e.pointerId)return;
  if(e.type==='pointercancel'){b.drag=null;return;}
  if(e.type!=='pointermove' && e.type!=='pointerup')return;
  const release=e.type==='pointerup';
  if(release)b.drag=null;
  if(d.carry && stage!==6)y-=d.offset;
  d.x=x;d.y=y;
  if(stage===6){
    if(!d.lit){
      if(y-d.startY<16 || Math.abs(x-d.startX)>24)return;
      d.lit=true;
      b.litUntil=worldClock+5;
      forestFoley('forestStone',1.8,.65);
      bellowsSoundIII();haptic(15);
    }
    d.y=y-32;
    if(worldClock<b.litUntil && Math.hypot(d.x-5-108,d.y+9-116)<17){
      b.ignited=worldClock;
      b.drag=null;
      haptic(42);forestPickupSound(1);
    }
    return;
  }
  if(!d.carry){
    if(Math.hypot(x-d.startX,y-d.startY)>5)d.orbit=true;
    if(d.orbit)b.angle=d.angle+(x-d.startX)*.022;
    else if(release){
      const i=lanternTargetIII(b,m,x,y);
      if(i>=0 && m.lanternMask&(1<<i)){m.lanternMask&=~(1<<i);write();}
    }
    return;
  }
  if(!release)return;
  const hit=lanternTargetIII(b,m,x,y);
  if(hit<0 || (m.lanternMask&(1<<hit)) || lanternPartsIII[hit].ore!==d.ore){
    forestFoley('forestStone',.65,.3);return;
  }
  m.lanternMask=(m.lanternMask||0)|(1<<hit);
  haptic(18);forestFoley('forestStone',d.ore===4?1.85:1.15,.54);
  write();
}
function kilnInputIII(e,x,y){
  const b=blueprintIII,m=net.mine,built=!!(m.gear&128);
  if(e.type==='pointerdown'){
    if(b.drag || b.done)return;
    if(built && (x<180 || y<48 || y>162))return;
    const remaining=built?0:30-kilnCountIII(m);
    const carry=remaining>0 && Math.abs(x-261)<=26 && y>=94-13*(Math.min(3,remaining)-1) && y<=135;
    b.drag={id:e.pointerId,x,y,startX:x,startY:y,angle:b.angle,carry,offset:e.pointerType==='touch'?23:0};
    if(carry)forestFoley('forestStone',1.45,.25);
    return;
  }
  const d=b.drag;
  if(!d || d.id!==e.pointerId)return;
  if(e.type==='pointercancel'){b.drag=null;return;}
  if(e.type!=='pointermove' && e.type!=='pointerup')return;
  const release=e.type==='pointerup';
  if(release)b.drag=null;
  if(d.carry)y-=d.offset;
  d.x=x;d.y=y;
  if(built){
    b.stroke=Math.min(1,Math.max(0,(y-d.startY)/52));
    if(b.stroke<.18)d.pressed=false;
    if(b.stroke<.92 || d.pressed)return;
    d.pressed=true;
    if(!m.burn){
      if(m.bag[0]<10)return;
      m.bag[0]-=10;
      m.burn=bellowsStrokesIII;
    }
    b.heat=1;
    m.burn--;
    haptic(32);
    bellowsSoundIII();
    forestFoley('forestStone',.64,.35);
    forestFoley('forestStone',1.42,.25,.13);
    if(!m.burn){
      b.done=worldClock;
      b.drag=null;
      m.bag[7]++;
      hero.found=8;hero.foundAt=worldClock;
      craftVictoryIII();
      haptic([30,60,55]);
    }
    write();
    return;
  }
  if(!d.carry && Math.hypot(x-d.startX,y-d.startY)>5)d.orbit=true;
  if(d.orbit){
    b.angle=d.angle+(x-d.startX)*.022;
    return;
  }
  if(!release)return;
  if(!d.carry){
    const i=kilnTargetIII(b,m,x,y);
    if(i<0 || !laidIII(m,i) || !kilnReachIII(b.angle,kilnSitesIII[i]))return;
    if(i<30)m.stones&=~(1<<i);
    else m.looseStones=m.looseStones.filter(n=>n!==i);
    forestFoley('forestStone',1.25,.4);
    write();
    return;
  }
  const hit=kilnDropIII(b,m,x,y);
  if(hit<0){
    forestFoley('forestStone',.64,.35);
    return;
  }
  if(hit<30)m.stones=(m.stones||0)|(1<<hit);
  else (m.looseStones??=[]).push(hit);
  b.drop=hit;b.placed=worldClock;
  forestFoley('forestStone',.86+Math.random()*.32,.75);
  haptic(17);
  if(courseIII(m)<0 && !m.looseStones?.length){
    blueprintIII=null;
    delete m.stones;
    delete m.looseStones;
    finishToolIII(7);
  }else write();
}
function burnIII(m,h,dt){
  const b=blueprintIII;
  if(b?.id!==7 || !(m.gear&128))return;
  b.heat=Math.max(0,b.heat-dt*.96);
  if(!b.drag)b.stroke=Math.max(0,b.stroke-dt*4);
  if(b.done && worldClock-b.done>1.3)toggleBench();
}
function mineRecipe(i) {
  if (blueprintIII || !hasBenchIII(net.mine) || !nearBenchIII(hero)) return;
  let m = net.mine,
    recipe = toolsIII[i];
  if (m.gear & (1 << i)) return;
  if (!readyIII(m,i)) {
    mineTip('Fabrique d’abord '+toolsIII[nextToolIII(m)][0].toLowerCase());
    clank(63);
    return;
  }
  if (!recipe[2].every(([id, n]) => m.bag[id] >= n)) {
    mineTip('Matériaux manquants');
    clank(70);
    return;
  }
  if(i===8)return openAssemblyIII(i);
  if(i===2){
    blueprintIII={id:i,angle:-.55,drag:null,litUntil:0,ignited:0};
    return;
  }
  if(i===1){
    blueprintIII={id:i,crossings:[],drag:null,recoil:-1};
    return;
  }
  if(i===5){
    blueprintIII={id:i,fitted:[false,false],bound:0,pull:0,drag:null};
    return;
  }
  const turns=Array.from({length:9},(_,k)=>{
    const plan=plansIII[i];
    if(tileIII(plan,k,0)===tileIII(plan,k,1))return 0;
    return Math.random()<.45 ? 0 : 1+Math.floor(Math.random()*3);
  });
  for(const k of [1,4]) if(tileIII(plansIII[i],k,0)===tileIII(plansIII[i],k,turns[k]))turns[k]=1;
  blueprintIII={id:i,turns};
}
function finishToolIII(i){
  const m=net.mine, recipe=toolsIII[i];
  for (let [id, n] of recipe[2]) m.bag[id] -= n;
  m.gear |= 1 << i;
  if(i===7)m.burn=0;
  if (!canBuildIII(m)) buildingIII=false;
  completedIII(i);
}
function toggleBench() {
  if(blueprintIII?.ignited)return;
  const m=net.mine;
  if(hero) hero.crafted=null;
  if(bench && blueprintIII?.id===3){stopPWMIII(blueprintIII);blueprintIII=null;bench=false;clearHands();return;}
  if(bench && blueprintIII && blueprintIII.id!==7){blueprintIII=null;return;}
  if(bench && blueprintIII?.id===7){blueprintIII=null;bench=false;clearHands();return;}
  if(!bench){
    if(!nearBenchIII(hero)) return mineTip('Établi au sommet · au centre');
    if(!hasBenchIII(m)){
      if(m.bag[0]<4){
        hero.woodHint=worldClock;
        forestFoley('forestStone',1.25,.4);
        return;
      }
      joineryIII={parts:jointsIII.map(([, ,w,h],i)=>{
        const x=[55,265,160,160][i], y=[91,91,46,161][i];
        return {i,w,h,x,y,homeX:x,homeY:y,turn:i<2 ? 1+Math.floor(Math.random()*3) : i===2?0:2};
      })};
    }
  }
  buildingIII=false;
  bench = !bench;
  clearHands();
  clank(173, 0.22);
  if (hero) hero.until = 0;
}
function interactMineStation(){
  if(!hero || Math.abs(hero.y-56)>=10 || buildingIII)return false;
  if((net.mine.gear&256) && Math.abs(hero.x-labXIII)<35){openLabIII();return true;}
  if((net.mine.gear&1) && Math.abs(hero.x-furnaceIII)<=42){
    fireIII();
    return true;
  }
  if(!nearBenchIII(hero))return false;
  toggleBench();
  return true;
}

function mineInput(e, x, y) {
  if(hero?.recovering || hero?.caught)return;
  let id = e.pointerId;
  if(!bench && buildingIII && hero){
    if(soilAimIII?.id===id){
      if(e.type==='pointermove')soilAimIII={id,x,y};
      if(e.type==='pointerup'){
        soilAimIII=null;
        if(x>=0 && x<320 && y>=0 && y<198)
          placeIII(hero,net.mine,Math.floor((x+pitCam[0])/8),Math.floor((y+pitCam[1])/8));
      }
      if(e.type==='pointercancel')soilAimIII=null;
      return;
    }
    if(e.type==='pointermove' && e.pointerType==='mouse')soilAimIII={x,y};
  }
  if(bench && isElectronicsIII() && e.type!=='pointerdown')return electronicsInputIII(e,x,y);
  if(bench && blueprintIII?.id===2 && e.type!=='pointerdown')return lanternInputIII(e,x,y);
  if(bench && blueprintIII?.id===7 && e.type!=='pointerdown')return kilnInputIII(e,x,y);
  if(bench && blueprintIII?.id===1 && e.type!=='pointerdown')return braidIII(e,x,y);
  if(bench && blueprintIII?.id===5 && e.type!=='pointerdown')return fitAxeIII(e,x,y);
  if(bench && !hasBenchIII(net.mine) && e.type!=='pointerdown') return fitIII(e,x,y);
  if (e.type === 'pointerup' || e.type === 'pointercancel') {
    pads.delete(id);
    if (digHand?.id === id) digHand = null;
    return;
  }
  if (e.type === 'pointermove') {
    if (digHand?.id === id) Object.assign(digHand, { x, y });
    return;
  }
  if (e.type !== 'pointerdown') return;
  world.setPointerCapture(id);
  showPads = e.pointerType !== 'mouse';
  if (bench && y < 25 && x >= 197 && x < 268) {
    toggleBench();
    return;
  }
  if (bench) {
    if(hero?.crafted && worldClock-hero.crafted.at<1.6){
      if([3,7,8].includes(hero.crafted.id))toggleBench();
      else hero.crafted=null;
      return;
    }
    if (!hasBenchIII(net.mine)) return fitIII(e,x,y);
    if(isElectronicsIII())return electronicsInputIII(e,x,y);
    if (blueprintIII?.id===2)return lanternInputIII(e,x,y);
    if (blueprintIII?.id===7)return kilnInputIII(e,x,y);
    if (blueprintIII?.id===1)return braidIII(e,x,y);
    if (blueprintIII?.id===5)return fitAxeIII(e,x,y);
    if (blueprintIII) return turnTileIII(x,y);
    if (y >= 29 && y < 167 && x > 18 && x < 302) mineRecipe(recipeOrderIII(net.mine)[Math.floor((y-29)/23)]);
    else toggleBench();
    return;
  }
  if (y < 29 && x < 66) {
    toForest();
    return;
  }
  if (hero && canBuildIII(net.mine) && Math.abs(x-soilButtonXIII(hero)-36.5)<=37 && y>=64 && y<87) return buildModeIII();
  if (showPads && y >= 150 && (x < 103 || x > 217)) {
    const action=x < 51 ? 'left' : x < 103 ? 'right' : x < 270 ? 'dig' : 'jump';
    if(action!=='dig' || !interactMineStation())pads.set(id,action);
    return;
  }
  if(!hero) return;
  const a=x+pitCam[0], b=y+pitCam[1];
  if((net.mine.gear&256) && b>=24 && b<56 && Math.abs(a-labXIII)<21)return openLabIII();
  if((net.mine.gear&1) && b>=25 && b<56 && a>=furnaceIII-72 && a<=furnaceIII+18)return fireIII();
  if(b>=26 && b<56 && (Math.abs(a-304)<23 ||
     (!hasBenchIII(net.mine) && Math.abs(a-258)<21 && b<50))) return toggleBench();
  if(buildingIII){
    if(e.pointerType!=='mouse'){
      if(soilAimIII?.id===undefined)soilAimIII={id,x,y};
      return;
    }
    soilAimIII={x,y};
    return placeIII(hero,net.mine,Math.floor(a/8),Math.floor(b/8));
  }
  // A second finger can turn a hold into a pinch before the first block breaks.
  digHand = { id, x, y, start: worldClock + (e.pointerType === 'touch' ? 0.12 : 0) };
}
function mineKey(e, down) {
  const k = {
    KeyA: 'left',
    KeyQ: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
    KeyW: 'jump',
    KeyZ: 'jump',
    ArrowUp: 'jump',
    Space: 'jump',
    KeyE: 'dig',
    ArrowDown: 'dig',
    KeyB: 'build',
    KeyC: 'bench',
    KeyF: 'fire',
    Escape: 'esc',
    Digit1: '1',
    Digit2: '2',
    Digit3: '3',
    Digit4: '4',
    Digit5: '5',
    Digit6: '6',
  }[e.code];
  if (!k) return false;
  e.preventDefault();
  if (!down) {
    forestKeys.delete(k);
    return true;
  }
  if (e.repeat || hero?.recovering || hero?.caught) return true;
  showPads = false;
  if (e.code === 'KeyE' && bench) {
    if(blueprintIII?.ignited)return true;
    stopPWMIII(blueprintIII);
    blueprintIII=null;
    toggleBench();
  } else if (k === 'bench' || (k === 'esc' && bench)) toggleBench();
  else if (k === 'esc') toForest();
  else if(k==='fire' && !bench)fireIII();
  else if (bench) {
    if([3,7,8].includes(hero?.crafted?.id))return true;
    if (+k) { hero.crafted=null; mineRecipe(recipeOrderIII(net.mine)[+k - 1]); }
  } else if(k==='build') buildModeIII();
  else if(k!=='dig' || !interactMineStation())forestKeys.add(k);
  return true;
}
function digIII(h, m, dx, dy) {
  if(finalCavernIII(h))return;
  const hasDrill = !!(m.gear & 8);
  if(hasDrill){dx=0;dy=1;}
  let l = Math.hypot(dx, dy) || 1,
    ux = dx / l,
    uy = dy / l;
  let horizontal = Math.abs(dx) > Math.abs(dy) * 1.3;
  if (!dx && !dy) {
    ux = 0;
    uy = 1;
  }
  let target;
  for (let d = 3; d < 47 && !target; d += 2) {
    let x = Math.floor((h.x + d * ux) / 8),
      y = Math.floor((h.y - 10 + d * uy) / 8);
    let rows = horizontal
      ? [Math.floor((h.y - 1) / 8), Math.floor((h.y - 9) / 8), Math.floor((h.y - 17) / 8)]
      : [y];
    let cols = hasDrill ? [Math.floor(h.x/8)] : horizontal
      ? [x]
      : [Math.floor((h.x - 4 + d * ux) / 8), Math.floor((h.x + 4 + d * ux) / 8)];
    for (let Y of rows)
      for (let X of cols) {
        let k = cellIII(X, Y);
        if (!k) continue;
        target = [X, Y, k];
        break;
      }
  }
  if (!target) return;
  let [x, y, k] = target;
  if(k===15){
    h.hit=[x,y,worldClock,true];
    h.delay=.38;
    h.strikes=0;
    digSoundIII(k,false);
    for(let n=0;n<5;n++) sparksIII.push([x*8+4,y*8,Math.random()*60-30,-18-Math.random()*38,worldClock,n%2?'#ffcd76':'#fff4d0']);
    return;
  }
  const required = ({2:4, 3:0, 9:6, 10:3, 11:3, 13:2, 14:5})[k];
  const missing = !hasDrill && required !== undefined && !(m.gear & (1 << required));
  if (missing || k===12) {
    h.hit=[x,y,worldClock,true,required];
    h.delay=.35;
    h.strikes=0;
    digSoundIII(k,false);
    return;
  }
  const toolId=hasDrill ? 3 : (k===7 || k===2) ? 4 : (k===1 || k===14) ? 5 : (k===10 || k===11) ? 3 : (m.gear&64) ? 6 : 0;
  h.tool=m.gear & (1<<toolId) ? toolId : -1;
  h.hit=[x,y,worldClock,false];
  const key=y*pitW+x;
  // The first hit lands immediately. Ten further hits take three seconds.
  const byHand=h.tool===-1 && (k===7 || k===1);
  const blows=byHand ? (k===1 ? 21 : 11) :
    h.tool===3 ? (({1:3,2:2,7:2,9:5,10:8,11:11,13:5,14:4})[k]??4) : h.tool===6 ? (k===9?4:2) : h.tool===0 ? 3 : k===14 ? 4 : h.tool===-1 && k!==2 ? 5 : 1;
  h.delay=byHand ? .30 : h.tool===4 ? .14 : h.tool===0 ? .19 :
    h.tool===3 ? .28/3 : h.tool===-1 ? .21 : .17;
  h.blows=blows;
  if(blows>1){
    h.strikes=h.lastCell===key ? h.strikes+1 : 1;
    h.lastCell=key;
    if(h.strikes<blows){
      digSoundIII(k,false);
      sparksIII.push([x*8+4,y*8,12,-32,worldClock,'#d7ad73']);
      return;
    }
  }
  h.strikes=0;
  const strip=[[x,y,k]];
  if(hasDrill){
    for(const side of [-1,1]){
      const col=x+(horizontal?0:side);
      const row=y+(horizontal?side:0);
      const material=cellIII(col,row);
      if(material && material!==12 && material!==15)strip.push([col,row,material]);
    }
  }
  if(hasDrill)h.quakeAt=worldClock;
  digSoundIII(k,true);
  for(const [col,row,material] of strip)breakMineCellIII(h,m,col,row,material);
}
function breakMineCellIII(h,m,x,y,k){
  const key=y*pitW+x;
  if(m.blocks?.[key]) delete m.blocks[key];
  else m.holes[key]=1;
  if (canBuildIII(m)) m.soil=(m.soil||0)+1;


  if(k===14){
    m.bag[6]=(m.bag[6]||0)+1;
    h.found=7;
    h.foundAt=worldClock;
  } else if (k <= 6) {
    m.bag[k - 1]++;
    h.found = k;
    h.foundAt = worldClock;
  }
  if(h.tool===3){
    for(let i=0;i<14;i++){
      const side=Math.random()<.5?-1:1;
      const color=i%4===0?'#ffe89b':oreColors[k===14?6:k-1]||'#b89579';
      sparksIII.push([x*8+4,y*8,side*(26+Math.random()*88),-45-Math.random()*105,worldClock,color,1+i%4]);
    }
    return;
  }
  for (let j = 0; j < 5; j++)
    sparksIII.push([
      x * 8 + 4,
      y * 8,
      Math.random() * 65 - 32,
      -Math.random() * 60 - 8,
      worldClock,
      oreColors[k===14?6:k - 1] || '#b8947d',
    ]);
}
function prepareTerrain() {
  if (!mineCache)
    mineCache = Array.from({ length: pitW * pitH }, (_, i) => geology(i % pitW, Math.floor(i / pitW)));
}
const finalCavernIII=h=>h?.y>=69*8;
const darkDepthIII=(23+6)*8;
function darknessIII(h,m,dt){
  if(h.recovering){
    h.returnFade=Math.max(0,h.returnFade-dt);
    h.recovering=Math.max(0,h.recovering-dt);
    return true;
  }
  if(!h.caught && (m.gear&4 || h.y<darkDepthIII)){
    h.dark=0;
    return false;
  }
  const last=h.dark||0;
  h.dark=last+dt;
  if(last<2.6 && h.dark>=2.6)forestFoley('forestStone',.27,.64);
  if(h.dark<4.2)return false;
  if(!h.caught){
    h.caught=true;
    clearHands();
    buildingIII=false;
    forestFoley('forestStone',.38,1.3);
    forestFoley('forestStone',.72,.92,.09);
    haptic([100,45,165]);
  }
  if(h.dark>=4.94){
    clearHands();
    sparksIII=[];
    Object.assign(m,{x:304,y:56,ground:true,climb:false});
    Object.assign(h,{x:m.x,y:m.y,vx:0,vy:0,ground:true,climb:false,delay:.25,
      buffer:0,ledge:0,jump:false,hit:null,strikes:0,until:0,dark:0,caught:false,returnFade:.45,recovering:2.5});
    write();
  }
  return true;
}
function mineStep(dt) {
  let m = net.mine;
  m.bag[6] ??= 0;
  m.bag[7] ??= 0;
  if (!canBuildIII(m)) buildingIII=false;
  prepareTerrain();
  let h = (hero ??= {
    x: m.x,
    y: m.y,
    vx: 0,
    vy: 0,
    face: m.face ?? 1,
    ground: m.ground ?? false,
    delay: 0,
    buffer: 0,
    ledge: 0,
  });
  if(bench && blueprintIII?.ignited && worldClock-blueprintIII.ignited>.72){
    blueprintIII=null;
    delete m.lanternMask;
    finishToolIII(2);
  }
  if(bench && isElectronicsIII())electronicsStepIII(m);
  burnIII(m,h,dt);
  if(bench && [3,7,8].includes(hero.crafted?.id) && worldClock-hero.crafted.at>=1.6)toggleBench();
  if (bench || darknessIII(h,m,dt)) return;
  const collector = group[0].state;
  if (collector.off) advanceGate(collector, dt);
  if (!collector.off && h.x > 524 && h.y > 704) {
    h.x = 524;
    h.vx = 0;
  }
  let down = (k) => forestKeys.has(k) || [...pads.values()].includes(k);
  let dir = Number(down('right')) - Number(down('left'));
  if (dir) h.face = dir;
  if (down('jump') && !h.jump) h.buffer = 0.14;
  h.jump = down('jump');
  h.buffer -= dt;
  h.ledge -= dt;
  h.delay -= dt;
  if (h.buffer > 0 && h.ledge > 0) {
    h.vy = -157;
    h.buffer = h.ledge = 0;
    if(!finalCavernIII(h))forestJumpSound();
  }
  h.climb = h.jump && !!(m.gear & 2);
  if (h.climb) h.vy = -93;
  else h.vy = Math.min(170, h.vy + dt * 462);
  h.vx += (dir * 81 - h.vx) * Math.min(1, dt * 22);
  // The drill is aimed under the player. Hand tools still need a solid pointer target.
  const aimX=digHand ? digHand.x+pitCam[0] : 0;
  const aimY=digHand ? digHand.y+pitCam[1] : 0;
  const pointerDigs=digHand && worldClock>=digHand.start &&
    ((m.gear&8) || cellIII(Math.floor(aimX/8),Math.floor(aimY/8)));
  if (h.delay <= 0) {
    if (pointerDigs)
      digIII(h,m,aimX-h.x,aimY-h.y+10);
    else if (down('dig')) {
      if(buildingIII){
        const X=Math.floor((h.x+(h.ground?h.face*12:0))/8);
        const Y=h.ground?Math.floor(h.y/8)-1:Math.ceil(h.y/8);
        for(let row=Y;row<69;row++){
          if(cellIII(X,row))break;
          if(cellIII(X,row+1)){placeIII(h,m,X-(h.face<0?1:0),row);break;}
        }
      } else digIII(h, m, dir, dir ? 0 : 1);
    }
  }
  h.drilling=h.tool===3 && h.delay>0 && !h.hit?.[3] &&
    (down('dig') || pointerDigs);
  function solid(x, y) {
    for (let X = Math.floor((x - 4) / 8); X <= Math.floor((x + 3.99) / 8); X++)
      for (let Y = Math.floor((y - 20) / 8); Y <= Math.floor((y - 0.01) / 8); Y++)
        if (cellIII(X, Y)) return true;
    return false;
  }
  let nx = h.x + h.vx * dt;
  if (nx > 524 && h.y > 704 && h.y - 20 < 824 - 80 * collector.door) {
    if (h.x <= 524 && h.vx > 0 && (!h.knock || worldClock - h.knock > 0.8)) {
      h.knock = worldClock;
      clank(97, 0.38);
      clank(246, 0.2);
    }
    nx = 524;
    h.vx = 0;
  }
  if (!solid(nx, h.y)) h.x = nx;
  else if (h.ground && !solid(nx, h.y - 8)) {
    h.x = nx;
    h.y -= 8;
  } else h.vx = 0;
  let ny = Math.max(22, h.y + h.vy * dt);
  h.ground = false;
  if (h.x > 524 && h.y >= 764 && ny < 764) {
    h.y = 764;
    h.vy = 0;
  } else if (h.x > 524 && h.y <= 704 && ny >= 704) {
    h.y = 704;
    h.vy = 0;
    h.ground = true;
    h.ledge = 0.1;
  } else if (!solid(h.x, ny)) h.y = ny;
  else {
    if (h.vy > 0) {
      h.ground = true;
      h.ledge = 0.1;
      h.y = Math.floor((ny - 0.01) / 8) * 8;
    }
    h.vy = 0;
  }
  m.x = h.x;
  m.y = h.y;
  m.face = h.face;
  m.ground = h.ground;
  m.climb = h.climb;
  if (h.x > 568 && h.y >= 816 && collector.door === 1) {
    m.finished = true;
    m.crossed = true;
    clank(313, 1.3);
    clank(469, 1.9);
    enterRear();
    return;
  }
  if (h.y >= 579 && !m.reached) {
    m.reached = true;

    write();
  }
  if (h.y > 560 && !group[0].state.off) {
    group[0].run(dt);

  }
}
