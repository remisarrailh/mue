// Un maillage irrégulier projeté dans le canvas pixel art de la forêt.
const groveStoneMesh = (() => {
  const vertices = [[0,-.96,0]];
  const faces = [], segments = 9, bands = 4;
  for (let band=1; band<=bands; band++) {
    const latitude = Math.PI*band/(bands+1);
    for (let i=0; i<segments; i++) {
      const longitude = Math.PI*2*(i+.22*(band%2))/segments;
      const shape = 1+.115*Math.sin(i*9.7+band*2.1)+.055*Math.cos(i*3.1-band*4.3);
      vertices.push([
        1.08*shape*Math.sin(latitude)*Math.cos(longitude),
        -.96*shape*Math.cos(latitude),
        shape*Math.sin(latitude)*Math.sin(longitude),
      ]);
    }
  }
  const bottom = vertices.push([.05,.95,0])-1;
  for (let i=0; i<segments; i++) {
    const j = (i+1)%segments;
    faces.push([0,1+i,1+j]);
    for (let band=0; band<bands-1; band++) {
      const k = 1+band*segments;
      faces.push([k+i,k+i+segments,k+j]);
      faces.push([k+j,k+i+segments,k+j+segments]);
    }
    const last = 1+(bands-1)*segments;
    faces.push([last+i,bottom,last+j]);
  }
  return {vertices,faces};
})();

function drawGroveStone(g,x,y,roll) {
  const c=Math.cos(roll), s=Math.sin(roll), tilt=.42;
  const points=groveStoneMesh.vertices.map(([u,v,w])=>{
    const depth=w*Math.cos(tilt)-u*Math.sin(tilt);
    const across=u*Math.cos(tilt)+w*Math.sin(tilt);
    return [across*c-v*s,across*s+v*c,depth];
  });
  const facets=[];
  for(const [index,face] of groveStoneMesh.faces.entries()){
    const [a,b,d]=face.map(i=>points[i]);
    const u=b.map((value,i)=>value-a[i]), v=d.map((value,i)=>value-a[i]);
    let normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const center=a.map((value,i)=>(value+b[i]+d[i])/3);
    if(normal.reduce((sum,value,i)=>sum+value*center[i],0)<0) normal=normal.map(value=>-value);
    if(normal[2]<0)continue;
    const light=Math.max(0,(-.42*normal[0]-.67*normal[1]+.58*normal[2])/Math.hypot(...normal));
    facets.push({a,b,d,depth:center[2],light,index});
  }
  // Rasterisation par lignes entières pour garder des arêtes nettes en rotation.
  if (x < -22 || x > 342) return;
  const rockPalette = ['#263334','#3b4441','#515952','#6c7163','#8c8f76','#aeb093','#d9cf9f'];
  const color = shade => rockPalette[Math.max(0,Math.min(6,Math.floor((shade-20)/24)))];
  x = Math.round(x);
  y = Math.round(y);
  for(const {a,b,d,light,index} of facets.sort((p,q)=>p.depth-q.depth)){
    const mineral=Math.sin(index*12.69)*9;
    const shade=51+93*light+mineral;
    const triangle=[a,b,d].map(([u,v])=>[Math.round(u*14),Math.round(v*14)]);
    const [top,mid,base]=triangle.sort((a,b)=>a[1]-b[1]);
    const edge=(u,v,j)=>u[0]+(v[0]-u[0])*(j-u[1])/(v[1]-u[1] || 1);
    g.fillStyle=color(shade);
    for(let row=top[1];row<=base[1];row++){
      const left=Math.round(edge(top,base,row));
      const right=Math.round(row<mid[1] ? edge(top,mid,row) : edge(mid,base,row));
      g.fillRect(x+Math.min(left,right),y+row,Math.abs(right-left)+1,1);
    }
    if(index%3) {
      const u=.18+(.76+.18*Math.sin(index*3.61))*.28;
      const v=.21+.13*Math.cos(index*6.37);
      g.fillStyle=color(shade+(index%2 ? 18 : -23));
      g.fillRect(Math.floor(x+14*(a[0]+u*(b[0]-a[0])+v*(d[0]-a[0]))),
        Math.floor(y+14*(a[1]+u*(b[1]-a[1])+v*(d[1]-a[1]))),2,1);
    }
  }
}

const forestGem = [
  '...1111111...',
  '..155666541..',
  '.15665554431.',
  '1566555544331',
  '1666665555541',
  '.14554443321.',
  '..145443321..',
  '...1443321...',
  '....14321....',
  '.....131.....',
  '......1......',
];
const gemColors = {
  bright: ['', '#422233','#a84630','#e57526','#ffb332','#ffe779','#fffde0'],
  lent: ['', '#20242c','#69372e','#8d4737','#ae6442','#ce8853','#eed192'],
  empty: ['', '#102f34','#173c42','#20464b','#325452','#638076','#84a490'],
};

function drawForest(g, t, preview = false) {
  let s = ending(),
    h = hero || s.walker || { x: s.x, y: s.y ?? 171, face: 1, vx: 0, ground: true },
    cam = Math.max(
      0,
      Math.min(
        1100,
        Math.round(h.x - 127 - 68 * smoothHull((h.x - 795) / 103) * (1 - smoothHull((h.x - 951) / 110))),
      ),
    );
  let seed = 18;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function r(x, y, w, b, c) {
    g.fillStyle = c;
    g.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(b));
  }
  function oval(x, y, w, b, c) {
    for (let j = -b; j <= b; j++) {
      let u = Math.floor(w * Math.sqrt(1 - (j * j) / (b * b)));
      r(x - u, y + j, u * 2 + 1, 1, c);
    }
  }
  function leaves(x, y, w, b, c, l) {
    oval(x, y, w, b, c);
    for (let j = 0; j < 13; j++) {
      let X = x + (rand() - 0.5) * w * 2,
        Y = y + rand() * b - b;
      r(X, Y, 3 + rand() * 7, 2 + rand() * 4, c);
      r(X, Y, 3, 1, l);
    }
  }
  const sun = '#fff9bd',
    lime = '#d0ed76',
    mint = '#84cc73',
    dark = '#123c3b';
  for (let i = 0; i < 9; i++)
    r(
      0,
      i * 22,
      320,
      22,
      [
        '#72c7bf',
        '#87d9c9',
        '#a4e1c4',
        '#c0ecc1',
        '#d5f1bc',
        '#eff7bf',
        '#f7f6ce',
        '#bbdfae',
        '#9ad6a1',
      ][i],
    );
  if (!grove().dark) {
    oval(203, 63, 29, 29, '#e1f4bd');
    oval(203, 63, 24, 24, sun);
  } else {
    for (let i=0;i<48;i++) r((i*71)%320,(i*73)%105,1,1,'#e0f6ff');
    const mx = Math.round(213-cam*.027);
    oval(mx,59,19,19,'#c3efdc');
    oval(mx,59,16,16,'#fff6bb');
    oval(mx+7,53,14,14,'#72c7bf');
  }
  for (let j = 0; j < 3; j++) {
    let col = ['#9ed8b2', '#67b9a2', '#368d81'][j];
    for (let x = 0; x < 320; x += 2) {
      let u = x + cam * (0.08 + j * 0.09);
      let y = 112 + j * 20 + Math.sin(u * 0.028 + j * 4) * 12 + Math.sin(u * 0.073) * 4;
      r(x, y, 2, 200 - y, col);
      if (rand() < 0.38) {
        let z = rand() * 18;
        r(x, y - z, 1, z + 2, col);
        r(x - 2, y - z * 0.65, 5, z * 0.6 + 3, col);
      }
    }
  }
  for (let layer = 0; layer < 3; layer++) {
    let col = ['#87caa8', '#4b9e86', '#20645d'][layer],
      lit = ['#afe2a7', '#7dc98e', '#4e996d'][layer];
    let w = [4, 9, 17][layer],
      gap = [33, 62, 143][layer];
    for (let i = -1; i < 13; i++) {
      seed = 2305 + i * 7919 + layer * 221;
      let x = i * gap + rand() * gap * 0.5 - cam * (0.12 + layer * 0.27),
        y = layer * 6 + rand() * 37;
      if (x > 380 || x < -60) continue;
      for (let j = 0; j < 170; j += 2) {
        let a = x + Math.sin(j * 0.028 + i) * w * 0.36;
        r(a, j, w + Math.floor(j / 45), 2, col);
        r(a + w - 2, j, 2, 2, lit);
        if (rand() < 0.2) r(a + 2 + rand() * w * 0.45, j, 1, 7, lit);
      }
      for (let k = 0; k < 4; k++) {
        let side = k % 2 ? 1 : -1;
        for (let j = 0; j < 27; j++)
          r(x + w / 2 + side * j, y + 44 - j - k * 9, Math.max(1, w / 3), 5, col);
        leaves(x + side * 25, y + 15 - k * 10, 20, 10, col, lit);
      }
      for (let k = 0; k < 4; k++) {
        let a = x + rand() * 44 - 14,
          b = y + rand() * 54;
        r(a, y, 1, b - y, col);
        r(a - 1, b, 3, 5, lit);
      }
    }
  }
  seed = 1987;
  for (let i = 0; i < 28; i++) leaves(i * 13 - 6, 146 + rand() * 16, 15, 7, '#307e67', '#8fc774');
  for (let j = 0; j < 4; j++) {
    g.globalAlpha = 0.11;
    for (let i = 0; i < 155; i++)
      r(175 + 29 * j - i * 0.7 + Math.sin(t * 0.23) * 5, i, j % 2 ? 5 : 21, 1, sun);
  }
  g.globalAlpha = 1;
  // The flooded ravine and the mountain beyond the grove.
  let v = grove(),
    D = v.dark,
    active = (id) => (id === 'cap' ? v.cap : v.loan === id);
  let water = 690 - cam;
  if (water < 320 && water > -164) {
    for (let j=0;j<164;j++) {
      const w = Math.sin(j*.14-t*3)+.58*Math.sin(j*.37+t*4);
      const top = 168+Math.round(w);
      const swell = Math.round(4+Math.sin(j*.21-t*4)*1.6);
      r(water+j,top,1,199-top,'#143e58');
      r(water+j,top,1,16+swell+w*2,'#19596a');
      r(water+j,top,1,swell+2,'#288493');
      r(water+j,top,1,w<-.6?2:1,w<-.6?'#c2ffdf':'#62cfc0');
    }
    for (let j=0;j<39;j++) {
      const p=(j*.618+t*(.21+j%4*.04))%1;
      const a=water+3+(j*19+Math.sin(j*6+p*4)*2+158)%158;
      const b=195-p*23;
      oval(a,b,j%3===0?2:1,1,'#227286');
      r(a-1,b-1,1,1,p>.75?'#a1edda':'#429baf');
    }
  }
  if (cam > 690) {
    let a = 1300 - cam,
      y = 107 + (v.awake ? Math.sin(t * 1.7) * 3 : 0);
    oval(a, y + 30, 144, 107, '#114646');
    oval(a, y + 16, 123, 88, '#286453');
    for (let j = 0; j < 24; j++)
      leaves(
        a - 122 + j * 10,
        y + 15 - Math.floor(Math.sqrt(1 - ((j - 12) / 12) ** 2) * 88),
        13,
        8,
        '#3f8559',
        '#82b453',
      );
    for (let j = 0; j < 8; j++) {
      let x = a - 100 + j * 29;
      r(x, y - 12, 9, 92, '#1c5346');
      r(x + 1, y - 12, 2, 68, '#448065');
    }
    let eyeY = y - 37,
      eh = v.awake ? Math.floor(10 + Math.sin(t * 3) * 2) : 1;
    oval(a + 34, eyeY, 26, 15, '#133b36');
    oval(a + 34, eyeY, 21, eh, '#ffcb71');
  }
  // A rusted rotor, half sunk into the forest floor.
  for (let [X, R] of [
    [94, 22],
    [1365, 32],
  ]) {
    let x = X - cam,
      y = 173 - R * 0.48;
    if (x < -60 || x > 380) continue;
    for (let [radius, c] of [
      [R + 4, dark],
      [R + 2, '#ad7550'],
      [R, '#714d40'],
      [R - 4, '#203d3a'],
    ])
      oval(x, y, radius, radius, c);
    for (let j = 0; j < 8; j++) {
      let a = (j * Math.PI) / 4 + (v.awake ? t * 0.55 : 0);
      for (let k = 0; k < R; k++) r(x + k * Math.cos(a) - 1, y + k * Math.sin(a) - 1, 3, 3, '#a8754b');
    }
    oval(x, y, 10, 10, dark);
    oval(x, y, 8, v.awake ? 5 : 1, sun);
    r(x - 1, y - 4, 2, 9, dark);
    for (let i = 0; i < 5; i++) leaves(x - R * 0.7 + i * 5, y - R + 3, 6, 3, '#588c43', lime);
  }
  for (let [a, b, y] of banks) {
    a -= cam;
    b -= cam;
    if (a > 320 || b < 0) continue;
    let height = y === 171 ? 30 : 8;
    if (y !== 171) {
      for (let j = 0; j < 2; j++) {
        let X = j ? b - 16 : a + 14;
        for (let k = 0; k < 171 - y; k++) {
          let u = X + Math.sin(k * 0.17) * 2 + (j ? -1 : 1) * Math.min(11, k * 0.45);
          r(u - 2, y + k, 7, 1, dark);
          r(u, y + k, 3, 1, '#755539');
          if (k % 11 === 6) r(u - 3, y + k, 4, 2, mint);
        }
      }
    }
    r(a, y, b - a, height, dark);
    r(a, y + 2, b - a, 3, '#48864a');
    r(a, y - 1, b - a, 3, mint);
    r(a, y - 1, b - a, 1, lime);
    for (let x = Math.max(a, -2 + (((a % 2) + 2) % 2)); x < Math.min(320, b); x += 2) {
      seed = Math.imul(x + cam + 919, 46321);
      let k = rand() * 6;
      r(x, y - k, 1, k + 1, mint);
      r(x + Math.round(Math.sin(x + t * 2)), y - k, 1, 2, lime);
      if (rand() < 0.12) r(x - 1, y - k - 2, 3, 2, rand() < 0.5 ? sun : '#ff9164');
      if (rand() < 0.23) r(x, y + 5, 1, rand() * 13, '#478055');
      if (y === 171) r(x, y + 12 + rand() * 13, 4, 2, '#1c5346');
    }
  }
  function spark(a, b, palette = gemColors.bright) {
    forestGem.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = palette[row[x]];
        if (color) r(a + x - 6, b + y - 5, 1, 1, color);
      }
    });
    if (palette === gemColors.bright && Math.sin(t*3 + a*.05) > .89) {
      r(a-5,b-4,5,1,'#ffffff');
      r(a-3,b-6,1,5,'#ffffff');
    }
  }
  function stroke(x, y, u, v, w, c) {
    let n = Math.max(Math.abs(x - u), Math.abs(y - v), 1);
    for (let i = 0; i <= n; i++) r(x + ((u - x) * i) / n, y + ((v - y) * i) / n, w, w, c);
  }
  function moon(a, b) {
    oval(a, b, 6, 6, '#ffeeae');
    oval(a + 3, b - 2, 5, 5, '#203541');
  }
  function face(a, b, sleep) {
    if (sleep) {
      r(a - 2, b, 5, 1, dark);
      return;
    }
    oval(a, b, 2, 3, sun);
    r(a, b - 1, 2, 3, '#151627');
  }
  function sleepMark(a, b) {
    for (let j = 0; j < 2; j++) {
      let x = a + j * 5,
        y = b - j * 8 + Math.sin(t * 3 + j) * 2;
      r(x, y, 5, 1, sun);
      r(x, y + 4, 5, 1, sun);
      stroke(x + 4, y, x, y + 4, 1, sun);
    }
  }
  for (let a of [225 - cam, 994 - cam]) {
    r(a - 17, 143, 35, 28, '#694631');
    r(a - 11, 149, 22, 22, '#1d3435');
    oval(a, 151, 10, 8, '#1d3435');
    for (let j = 0; j < 17; j++) r(a - 22 + j, 147 - j, 45 - j * 2, 2, j % 4 ? '#874632' : '#dc8051');
    r(a - 5, 150, 10, 8, '#f5aa53');
    r(a - 4, 151, 8, 7, '#452c27');
    r(a - 4, 154, 8, 1, '#ffba52');
    sleepMark(a + 12, 133);
  }
  let cap = 296 - cam,
    cy = active('cap') ? 143 : 162;
  r(cap - 5, cy, 11, 171 - cy, '#fae3aa');
  r(cap + 3, cy, 3, 171 - cy, '#c68b67');
  oval(cap, cy + 4, 21, 7, '#823542');
  oval(cap, cy + 2, 20, 6, D ? '#72c6cd' : '#ed5c39');
  for (let j = -1; j <= 1; j++) oval(cap + j * 11, cy + Math.abs(j), 3, 2, sun);
  if (active('cap')) spark(cap, cy + 9);
  let rock = v.rock - cam,
    beet = rock - 25;
  if (!v.gate) {
    let y = v.spring ? 158 : 168;
    r(596 - cam, y, 14, 171 - y, '#ebc488');
    oval(603 - cam, y, 21, 5, '#913642');
    oval(603 - cam, y - 3, 21, 5, '#ff7548');
    for (let j = -1; j <= 1; j++) oval(603 - cam + j * 11, y - 4, 3, 2, sun);
    if (v.spring) spark(603 - cam, 164);
    if (v.rock === 603) {
      if (v.spring && !v.launch)
        for (let k = 0; k < 3; k++) {
          let x = rock + 4 + k * 5,
            Y = 105 - 7 * k - ((t * 13) % 7);
          stroke(x - 3, Y + 1, x + 1, Y - 3, 1, sun);
          stroke(x + 1, Y - 3, x + 4, Y, 1, sun);
        }
    }
    let launch = Math.min(1, (v.launch || 0) / 0.66);
    let X = rock + launch * 40,
      Y =
        157 - (v.rock === 603 ? (v.spring ? 13 : 6) : 0) - launch * 70 - 30 * Math.sin(launch * Math.PI);
    if (!launch) oval(X, Y+13, 16, 3, '#173231');
    drawGroveStone(g,X,Y,(v.rock-541)/14+launch*2.7);
  }
  const collapseAge = preview ? Infinity : t - (h.barrierImpact ?? -99);
  if (collapseAge >= 0 && collapseAge < 2.45) {
    // Les éclats suivent des trajectoires distinctes et retombent sur la berge.
    for (let j=0; j<52; j++) {
      const age = collapseAge - (j%7)*.022;
      if(age<0)continue;
      const originY = 76+(j*43)%91, speed = 26+(j*47)%138;
      const velocity = (j%5===0 ? -1 : 1)*speed;
      const rawY = originY - (28+(j*31)%120)*age + 210*age*age;
      const grounded = rawY>167;
      const X = 643-cam+(j%13)-6 + velocity*(grounded ? Math.min(age,.72) : age);
      const Y = Math.min(167,rawY);
      const angle = j*.619 + Math.min(age,grounded ? .64 : age)*(j%2 ? 7 : -9);
      const size = j%6 === 0 ? 13 : 3+j%7;
      g.save();
      g.globalAlpha = 1-smoothHull((age-1.11)/1.34);
      g.translate(Math.round(X),Math.round(Y));
      g.rotate(angle);
      r(-size/2,-2,size,j%6===0 ? 6 : 3,j%3===0 ? '#5a322c' : '#9a5739');
      r(-size/2,-2,size,1,'#d58b54');
      g.restore();
    }
    for (let j=0;j<68;j++) {
      const angle=j*2.39996, travel=(24+(j*43)%109)*collapseAge;
      const X=644-cam+Math.cos(angle)*travel*.86;
      const Y=112+Math.sin(angle)*travel*.67+collapseAge*22+(j%5)*7;
      g.globalAlpha = .52*(1-smoothHull(collapseAge/1.48));
      r(X,Y,2+j%5,1+j%4,j%3 ? '#c3915a' : '#f6c784');
    }
    g.globalAlpha=1;
  }
  if (v.spring && v.rock >= 565 && v.rock < 603 && active('beetle')) beet += Math.sin(t * 21) * 3;
  for (let leg = 0; leg < 6; leg++) {
    const root = beet - 9 + (leg % 3) * 8;
    const stride = active('beetle') && !D ? Math.sin(t * 21 + leg * Math.PI) * 4 : 0;
    const knee = root + (leg % 3 - 1) * 4 + stride;
    stroke(root,160,knee,165,2,'#43283e');
    stroke(knee,165,knee-3,170,2,'#252137');
    r(knee-1,165,2,1,'#a46b83');
  }
  oval(beet-3,157,14,10,'#262037');
  oval(beet-4,156,12,8,'#764568');
  oval(beet-6,153,9,4,'#a85e7b');
  stroke(beet-15,159,beet+6,155,1,'#4c304e');
  for (let i=0;i<5;i++) r(beet-13+i*3,153-i%2,1,3,'#d58b98');
  oval(beet+8,158,7,7,'#3f2a4a');
  stroke(beet+10,154,beet+13,148,2,'#272139');
  stroke(beet+13,148,beet+17,149,1,'#ba8198');
  stroke(beet+12,160,beet+19,158,2,'#4c304e');
  face(beet+9,156,D);
  if (active('beetle')) spark(beet, 148);
  if (!v.gate) {
    const gateX = 643-cam;
    const tips = [105,94,83,79,91,102];
    for (let i=0;i<tips.length;i++) {
      const x = gateX-15+i*5, y = tips[i];
      r(x,y+5,6,171-y,'#382923');
      r(x+1,y+3,4,167-y,i%2 ? '#85513a' : '#9b6244');
      r(x+2,y,2,6,'#bc8051');
      r(x+1,y+9,1,153-y,'#c38b5b');
      for (let j=0;j<4;j++) {
        const knot = y+14+j*15;
        r(x+3,knot,2,5,'#583328');
        r(x+2,knot+4,2,1,'#c09b66');
      }
    }
    for (const y of [114,147]) {
      r(gateX-18,y,35,10,'#332621');
      r(gateX-17,y+1,33,6,'#795038');
      r(gateX-16,y+1,31,1,'#b78050');
      for (const side of [-1,1]) {
        const x = gateX+side*12;
        r(x-1,y+2,3,4,'#352926');
        r(x-1,y+2,2,1,'#bf985f');
      }
    }
    stroke(gateX-13,153,gateX+11,116,7,'#3b2923');
    stroke(gateX-12,152,gateX+12,115,4,'#9b6343');
    stroke(gateX-11,150,gateX+13,113,1,'#c28b56');
    for (let i=0;i<8;i++) {
      const x = gateX-19+i*5;
      r(x,168-i%3,6,3,i%2 ? '#477847' : '#5c8b4b');
      r(x+1,166-i%3,3,2,'#83a659');
    }
  }
  // Moored under the fruit, the shell is a floating basket.
  let branch = buoy - cam;
  if (!(s.seeds & 4)) {
    stroke(branch - 56, -2, branch - 21, 24, 7, '#553c32');
    stroke(branch - 21, 24, branch + 26, 18, 5, '#553c32');
    for (let j = -2; j < 3; j++) leaves(branch + j * 12, 18, 12, 7, '#34774d', lime);
    r(branch - 1, 21, 3, fruitHeight - 26, '#83522c');
    if (!v.cargo) {
      let [X, Y] = fruitStage(v);
      if (Y < 174) spark(X - cam, Y);
      else for (let j = -3; j <= 3; j++) r(branch + j * 5, 170 + Math.sin(7 * j) * 5, 3, 2, '#c7faf8');
      if (!v.flight)
        for (let j = 0; j < 6; j++) r(branch, fruitHeight + 12 + ((t * 22 + j * 16) % 94), 1, 3, '#ffe899');
    }
  }
  r(branch - 5, 167, 11, 4, '#ba543f');
  r(branch - 2, 159, 5, 9, sun);
  if (v.moored || v.mooring) stroke(v.snail - cam, 145, branch, 165, 2, '#ffc561');
  let snail = v.snail - cam,
    dir = v.sailing || (v.snail < 760 ? 1 : -1);
  oval(snail,168,28,5,'#54392e');
  oval(snail,167,26,4,'#d99853');
  oval(snail+dir*20,165,8,5,'#f3bf73');
  for (let j=-21;j<22;j+=5) r(snail+j,167+Math.round(Math.sin(t*5+j*.7)),3,1,'#fce29b');
  for (let i of [15, 22]) {
    let x = snail + dir * i;
    stroke(x, 168, x + dir * 3, 154, 3, '#ecad61');
    face(x + dir * 3, 154, D);
  }
  oval(snail, 156, 16, 13, '#553431');
  oval(snail,156,14,11,'#aa4e37');
  oval(snail-2,154,12,9,'#d5793e');
  oval(snail-5,151,7,4,'#e7a255');
  for (let j = 0; j < 40; j++) {
    let a = j * 0.32;
    const x = snail + Math.cos(a) * j * .3;
    const y = 156 + Math.sin(a) * j * .23;
    r(x,y+1,2,2,'#8e3f36');
    r(x,y,2,1,'#ffcd72');
  }
  r(snail - 22, 144, 45, 3, '#703b2c');
  r(snail - 20, 143, 41, 2, '#ffa35e');
  if (active('shell')) spark(snail, 156);
  if (D) sleepMark(snail + 17, 137);
  if (v.cargo) spark(snail, 134);
  for (let X of [921, 1031]) {
    const perch = X===921 ? 144 : baitHeight+8;
    const px = X-cam;
    stroke(px,171,px,perch,5,'#47342b');
    stroke(px-1,168,px-1,perch,2,'#986637');
    for (const dir of [-1,1]) {
      stroke(px,perch+15,px+dir*11,perch+2,3,'#664734');
      if (X!==921) oval(px+dir*5,perch+29+dir*6,5,2,'#77ae51');
    }
    oval(px,perch,15,5,'#633730');
    for (let j=-2;j<3;j++) stroke(px+j*5,perch+1,px+j*5+5,perch-3,2,'#d99b59');
  }
  let f = (v.flight || 0) / 3.2,
    u = Math.sin(Math.PI * f);
  let bx = 921 - cam + (v.delivery ? 110 : -149) * u,
    by = 133 - (v.delivery ? 141-baitHeight : 91) * u - 28 * Math.sin(f * 2 * Math.PI) ** 2 - Math.sin(t * 5) * 1.5;
  const birdDir = v.flight ? (v.delivery ? 1 : -1) * (f < .5 ? 1 : -1) : -1;
  const wingLift = v.flight ? Math.sin(t * 25) * 10 : 2;
  for (let j=0;j<3;j++)
    stroke(bx-birdDir*5,by+2,bx-birdDir*(14+j*2),by-5+j*3,3,j%2?'#39676b':'#254a56');
  oval(bx,by,11,8,'#28374a');
  oval(bx+birdDir*3,by+2,8,6,'#cf663c');
  oval(bx+birdDir*4,by+3,5,4,'#eeaa5c');
  for (let j=0;j<4;j++) {
    const tip = bx-birdDir*(8+j*2);
    stroke(bx-birdDir,by-2+j,tip,by+wingLift+j*2,3,j%2?'#448286':'#2b5665');
    r(tip,by+wingLift+j*2,2,1,'#8ab89c');
  }
  oval(bx+birdDir*7,by-5,6,6,'#30555d');
  r(bx+birdDir*6-2,by-11,4,2,'#e1a751');
  face(bx+birdDir*9,by-5,D);
  r(bx+birdDir*14-3,by-4,6,2,'#e1aa51');
  if (!v.flight) for (const foot of [-3,4]) {
    stroke(bx+foot,by+5,bx+foot-1,by+10,1,'#e6a762');
    r(bx+foot-2,by+10,4,1,'#ffe099');
  }
  if (v.flight && (!v.delivery || f < 0.5)) spark(bx, by + 8);
  if (D) sleepMark(bx + 9, by - 12);
  if (v.bait || (v.flight && v.delivery && f >= 0.5)) {
    spark(1031 - cam, baitHeight);
  }
  let frog = 1064 - cam;
  for (const side of [-1,1]) {
    oval(frog+side*11,165,8,5,'#234534');
    oval(frog+side*12,164,6,3,'#51803d');
    for (let j=0;j<3;j++) r(frog+side*(9+j*3),169,3,1,'#a6bd6d');
  }
  oval(frog,161,13,9,'#2c5736');
  oval(frog,159,11,7,'#739b47');
  oval(frog,165,8,4,'#b3bb67');
  for (let i=0;i<6;i++) r(frog-9+i*3,158+i%3,2,1,'#456e3b');
  for (let a of [-6, 6]) {
    oval(frog + a, 154, 5, 5, '#99c847');
    face(frog + a, 154, !D);
  }
  r(frog - 5, 162, 12, 1, dark);
  if (v.frog) spark(frog, 166);
  if (!D) sleepMark(frog, 146);
  if (!v.cleared) {
    let swarm = v.swarm - cam,
      near = hullUnit((1131 - v.swarm) / 100),
      Y = 117 + (baitHeight-117)*near;
    for (let i = 0; i < 23; i++) {
      let x = swarm + Math.sin(t * 3 + i * 8) * (12 + 17 * Math.sin(near * Math.PI)),
        y = Y + Math.sin(t * 7 + i) * (45 - 32 * near);
      if (v.feast && i < 12 * v.feast) continue;
      const wings = Math.sin(t*39+i*2) > 0;
      const wingColor = D ? '#ffd681' : '#d7e2a2';
      for (const side of [-1,1]) {
        stroke(x,y,x+side*4,y-(wings ? 3 : 1),2,'#353444');
        r(x+side*3-1,y-(wings ? 4 : 2),2,2,wingColor);
      }
      oval(x,y+1,2,3,'#272333');
      r(x-1,y,2,1,D ? '#ffc259' : '#b97352');
    }

    if (v.feast) stroke(frog - 5, 161, swarm, Y + Math.sin(t * 27) * 10, 2, '#ff7388');
    else if (v.frog && Math.sin(t * 4) > 0.4)
      stroke(frog, 162, frog + Math.sign(swarm - frog) * 23, 143, 2, '#f25875');
  }
  let trunk = 1255 - cam;
  for (let k = 0; k < 6; k++)
    stroke(trunk - 7 + k * 3, 71, trunk - 18 + k * 7, 170, 7, k % 2 ? '#9b683c' : '#583729');
  const branches = limbsOfTree({tree: 3});
  for (const [i, [a,b,y]] of branches.entries()) {
    if (i < v.tree) {
      const join = Math.abs(a-1255) < Math.abs(b-1255) ? a : b;
      const tip = join === a ? b : a;
      const graft = y + (i === 2 ? 10 : 24);
      const side = Math.sign(tip-join);
      const age = v.branchGrowth?.[i] ?? 1;
      const stem = smoothHull(age/.35);
      const stemX = trunk + (join-cam-trunk)*stem;
      const stemY = graft + (y+9-graft)*stem;
      stroke(trunk,graft+3,stemX,stemY,Math.max(1,Math.round(13*stem)),'#483027');
      stroke(trunk,graft,stemX,stemY-2*stem,Math.max(1,Math.round(9*stem)),'#895737');
      stroke(trunk+side*2,graft-3,stemX,stemY-4*stem,Math.max(1,Math.round(3*stem)),'#b7834e');
      const [left,right] = treeBranchSpan(v,i,a,b);
      for (let u=Math.ceil(left);u<right;u++) {
        const progress = Math.abs(u-join)/(b-a);
        const depth = Math.round(3 + 10*(1-progress)**1.5 + 2*Math.sin(progress*8)**2);
        const x = u-cam;
        r(x,y,1,depth,'#55352b');
        r(x,y+2,1,Math.max(1,depth-4),'#99633b');
        if (depth>7 && Math.sin(u*.24)>.25) r(x,y+5,1,1,'#c0854d');
        r(x,y,1,progress>.8 ? 2 : 1,'#83a34e');
        if (Math.sin(u*1.1)>.55) r(x,y,1,2,'#b0c264');
      }
      if (age > .72) {
        const forkGrowth = smoothHull((age-.72)/.28);
        const fork = tip-side*13-cam;
        stroke(fork,y+4,fork+side*10*forkGrowth,y+4+9*forkGrowth,3,'#794830');
        stroke(fork+side*9*forkGrowth,y+4+9*forkGrowth,fork+side*17*forkGrowth,y+4+10*forkGrowth,2,'#9b683c');
        for (let j=0;j<3;j++)
          if (forkGrowth > .16+j*.19)
            oval(fork+side*(12+j*4)*forkGrowth,y+13+j%2*3,4,2,j%2 ? '#829d4b' : '#557745');
      }
    }
    let tx = trunk + [0, -45, 45][i],
      ty = [153, 122, 87][i];
    if (i <= v.tree) {
      oval(tx, ty, 7, 7, '#38252b');
      oval(tx, ty, 5, 5, '#80523e');
    }
    if (i < v.tree && !v.awake) spark(tx, ty);
  }
  if (v.tree === 3 && !v.awake) spark(trunk, 49 + Math.sin(t * 3) * 2);
  if (v.cleared || D) {
    for (let x = 1120; x < 1220; x += 10) {
      r(x - cam, 170, 8, 5, '#855036');
      r(x - cam, 171, 5, 1, '#fdac54');
    }
  }
  if (D) {
    g.fillStyle = 'rgba(12,13,64,.55)';
    g.fillRect(0, 0, 320, 198);
    if (v.bait) {
      let x = 1031 - cam;
      g.globalAlpha = 0.18;
      oval(x, baitHeight, 18 + Math.round(2 * Math.sin(t * 5)), 16, '#ffc252');
      g.globalAlpha = 1;
      spark(x, baitHeight);
    }
    if (v.frog) spark(frog, 166);
    for (let i = 0; i < 7; i++) r(cap - 15 + i * 5, cy, 3, 2, '#99ffff');
    for (let x = 1120; x < 1220; x += 10) r(x - cam, 171, 5, 1, '#ffad58');
  }
  if (v.awake && cam > 835) {
    let a = 1334 - cam,
      b = 70 + Math.sin(t * 1.7) * 3,
      eh = Math.round(12 + 2 * Math.sin(t * 3));
    oval(a, b, 24, eh, '#e99847');
    oval(a, b, 20, eh - 2, sun);
    oval(a + Math.round(4 * Math.tanh((h.x - 1334) / 70)), b, 5, eh, '#351f29');
    r(a - 4, b - 6, 3, 3, '#fffada');
  }
  for (const gem of v.droppedGems ?? []) {
    const [x,y] = droppedGemPosition(gem);
    if (x - cam < -12 || x - cam > 332) continue;
    oval(x-cam,169,6,2,'#183b31');
    spark(x-cam,y);
  }
  spores.slice(0, 2).forEach(([x, y], i) => {
    if (s.seeds & (1 << i)) return;
    x -= cam;
    y += Math.sin(t * 3 + i) * 3;
    spark(x,y);
  });
  if (v.awake) {
    let a = 1364 - cam;
    for (let i = 0; i < 6; i++) r(a - 22 + i * 6, 168 - (i % 2) * 4, 11, 30, '#10121b');
    for (let j = 0; j < 4; j++) r(a - 11, 169 + j * 8, 23, 3, '#c2864a');
    for (let side of [-1, 1]) r(a + side * 12, 155, 3, 44, '#e6b570');
    for (let j = 0; j < 3; j++) {
      let y = 124 + j * 9 + (Math.floor(t * 13) % 9);
      stroke(a - 5, y, a, y + 5, 2, '#ffb34e');
      stroke(a, y + 5, a + 5, y, 2, '#ffb34e');
    }
  }
  if (h.splash && t-h.splash.t < .84) {
    const age=t-h.splash.t, sx=h.splash.x-cam;
    g.globalAlpha = 1-age/.84;
    for (let j=0;j<24;j++) {
      const fx=(j%2 ? 1 : -1)*(10+j*1.94);
      const fy=age*(58+j%7*17)-age*age*213;
      if (fy>0) oval(sx+fx*age,170-fy,1+j%2,1+j%3,j%3 ? '#70d4d7' : '#dcfff2');
    }
    for (const side of [-1,1]) r(sx+side*age*42-6,172,12,2,'#aeffef');
    g.globalAlpha=1;
  }
  // Jointed stride, trailing scarf, ivory mask.
  let x = Math.round(h.x - cam),
    y = Math.round(h.y),
    d = h.face;
  let stride = !h.ground ? 3 : Math.abs(h.vx) > 6 ? Math.round(3 * Math.sin(h.x * 0.35)) : 1;
  for (let j = 0; j < 13; j++)
    r(x - d * (4 + j), y - 13 + Math.sin(t * 6 - j * 0.4) * 1.6 + j * 0.19, 2, 3, '#e4472c');
  for (let side of [-1, 1])
    for (let j = 0; j < 5; j++) r(x - 1 + (side * stride * j) / 4, y - 5 + j, 3, 1, '#172835');
  r(x - 4, y - 13, 9, 10, '#152933');
  r(x - 5, y - 14, 11, 3, '#f86539');
  r(x - 6, y - 23, 13, 10, '#182937');
  r(x - 4, y - 25, 9, 3, '#182937');
  r(x - 4 + d, y - 22, 9, 8, '#fff5c3');
  r(x - 2 + d * 2, y - 20, 1, 4, dark);
  r(x + 2 + d * 2, y - 20, 1, 4, dark);
  if (h.wetAt != null && t-h.wetAt < 4.2) {
    const age=t-h.wetAt;
    g.globalAlpha = Math.min(1,4.2-age);
    r(x-5,y-13,11,3,'#754253');
    r(x-4,y-10,8,6,'#174252');
    r(x-3,y-9,1,4,'#67b6c0');
    r(x-5,y-23,9,1,'#8bd2d3');
    r(x-4,y-22,1,7,'#92cacc');
    for(let j=0;j<9;j++){
      const k=(age*1.8+j*.174)%1;
      const dx=(j%2?1:-1)*(3+j%3+k*3);
      r(x+dx,y-20+k*k*23,j%3 ? 1 : 2,2,j%2?'#8fdfee':'#d7ffec');
    }
    g.globalAlpha=1;
  }
  for (let i = 0; i < 31; i++) {
    let X = (i * 127 + Math.sin(i + t * 0.58) * 6) % 320,
      Y = 165 - ((i * 61 + t * 4) % 156);
    r(X, Y, i % 4 ? 1 : 2, 1, sun);
  }
  if (preview) return { x, y: y - 18 };
  let id = focusGrove(h, v);
  if (id && !(h.sleep > 0)) {
    let a = x,
      b = Math.max(24, y - 43);
    let hint =
      id === 'mine'
        ? 'mine'
        : h.hintTime > 0
          ? h.hint
          : ['moor', 'sail', 'call'].includes(id)
            ? id
            : id === 'bed'
              ? D
                ? 'sun'
                : 'moon'
              : id === 'frog' && !D
                ? 'moon'
                : D && ['bird', 'shell', 'beetle'].includes(id)
                  ? 'sun'
                  : 'light';
    r(a - 15, b - 9, 31, 18, '#173832');
    r(a - 13, b - 7, 27, 14, '#335451');
    if (hint === 'mine') {
      stroke(a - 10, b - 2, a - 6, b + 3, 2, sun);
      stroke(a - 6, b + 3, a - 2, b - 2, 2, sun);
    } else if (hint === 'moor') {
      r(a - 6, b - 5, 2, 10, sun);
      r(a - 9, b - 3, 8, 2, sun);
      r(a - 9, b + 3, 8, 2, sun);
    } else if (hint === 'sail' || hint === 'call') {
      let dir = hint === 'sail' ? h.face : h.x < buoy ? -1 : 1;
      for (let j = -4; j <= 4; j++) r(a - 6 + dir * (3 - Math.abs(j)), b + j, 2, 1, sun);
    } else if (hint === 'empty') {
      spark(a-5,b,gemColors.empty);
      stroke(a-10,b+5,a,b-5,2,'#ff9877');
    } else if (hint === 'moon') moon(a - 5, b);
    else if (hint === 'sun') oval(a - 5, b, 5, 5, sun);
    else if (hint === 'light') spark(a - 5, b);
    else {
      let direction = ['cap', 'beetle', 'shell', 'perch'].includes(hint) ? -1 : 1;
      stroke(a - 5, b, a - 5 + direction * 5, b - 4, 2, sun);
      stroke(a - 5, b, a - 5 + direction * 5, b + 4, 2, sun);
    }
    if (showPads) {
      for (let j = -4; j <= 4; j++)
        r(a + 7 - Math.floor((4 - Math.abs(j)) / 2), b + j, 1 + 4 - Math.abs(j), 1, sun);
    } else {
      r(a + 4, b - 4, 2, 9, sun);
      for (let n of [-4, 0, 4]) r(a + 4, b + n, 6, 1, sun);
    }
  }
  for (let i = 0; !v.awake && i < 3; i++) {
    let X = 144 + i * 16;
    if (i < freeLights()) spark(X, 12);
    else {
      const owned = i < [1,2,4].filter(k => s.seeds & k).length;
      spark(X,12,owned ? gemColors.lent : gemColors.empty);
      if (h.hint === 'empty' && h.hintTime > 0)
        stroke(X-4,16,X+4,8,1,'#ffc177');
    }
  }
  if (h.sleep > 0) {
    g.globalAlpha = Math.sin((h.sleep / 1.25) * Math.PI);
    r(0, 0, 320, 198, '#0b1220');
    g.globalAlpha = 1;
  }
  if (h.roar > 0) {
    const age = 4-h.roar;
    for (const [i,y] of [153,122,87].entries()) {
      const fade = 1 - smoothHull((age-i*.13)/.68);
      if (fade <= 0) continue;
      g.globalAlpha = fade;
      spark(trunk+[0,-45,45][i],y-(1-fade)*9);
    }
    const glow = g.createRadialGradient(trunk,66,2,trunk,66,134);
    glow.addColorStop(0,'#fffaaf');
    glow.addColorStop(.4,'#e8ee597f');
    glow.addColorStop(1,'#97ff7900');
    g.globalAlpha = Math.min(1,h.roar)*(.62+.16*Math.sin(t*9));
    r(trunk-135,-69,270,270,glow);
    for (let j=0;j<108;j++) {
      const p=age*.48-j%9*.105;
      if (p<0 || p>1) continue;
      const angle=j*2.39996+p*.8;
      const spread=(1-(1-p)**3)*(68+j%5*20);
      const u=trunk+spread*Math.cos(angle), b=66+spread*Math.sin(angle)+p*p*57;
      g.globalAlpha = 1-p*p;
      oval(u,b,2+j%3,1,j%2 ? lime : '#f7be4f');
      r(u-1,b-1,2,1,sun);
    }
    g.globalAlpha=1;
  }
  if (!showPads) return;
  for (let [x, k] of [
    [24, 'left'],
    [76, 'right'],
    [245, 'use'],
    [294, 'jump'],
  ]) {
    g.globalAlpha = [...pads.values()].includes(k) ? 0.94 : 0.65;
    oval(x, 175, 17, 17, '#112e34');
    oval(x, 175, 15, 15, k === 'use' && id ? '#ab672b' : '#2a5651');
    if (k === 'use') {
      spark(x, 175);
      g.globalAlpha = 1;
      continue;
    }
    for (let j = -6; j <= 6; j++) {
      if (k === 'jump') r(x + j, 169 + Math.abs(j), 2, 3, sun);
      else r(x + (k === 'left' ? -1 : 1) * (4 - Math.abs(j)), 175 + j, 3, 2, sun);
    }
    g.globalAlpha = 1;
  }
}
