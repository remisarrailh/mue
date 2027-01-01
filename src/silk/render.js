let silkCanvas;
function silkFrame(out, dt) {
  if (inHollows()) return hollowFrame(out, dt);
  for (let left = dt; left > 0; left -= .012) {
    silkStep(silkState(), Math.min(.012, left));
    if (inHollows()) return hollowFrame(out, dt);
  }
  const s = silkState();
  if (s.end === 'TRAVERSEE' && !silkEscaping(s)) {
    hollowArrive();
    return hollowFrame(out, dt);
  }
  paintSilkRoad(out,s,net.hollows?.trip);
}
function paintSilkRoad(out,s,route,coast=0){
  if (!silkCanvas) {
    silkCanvas = document.createElement('canvas');
    silkCanvas.width = 640;
    silkCanvas.height = 396;
  }
  const g = silkCanvas.getContext('2d');
  g.setTransform(2,0,0,2,0,0);
  const {sin,cos,PI,abs,floor} = Math, t = s.time;
  const ink = '#190f30', cream = '#fff6bd', mint = '#73fff0';
  function rect(x,y,w,h,c) {
    g.fillStyle = c;
    g.fillRect(x,y,w,h);
  }
  function poly(c,...p) {
    g.fillStyle = c;
    g.beginPath();
    for (let i=0;i<p.length;i+=2) g.lineTo(p[i],p[i+1]);
    g.closePath();
    g.fill();
  }
  function disc(x,y,r,c,h=r) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x,y,r,h,0,0,2*PI);
    g.fill();
  }
  function glow(x,y,r,c) {
    const d = g.createRadialGradient(x,y,0,x,y,r);
    d.addColorStop(0,c);
    d.addColorStop(1,'transparent');
    rect(x-r,y-r,r*2,r*2,d);
  }
  const sky = g.createLinearGradient(0,0,0,198);
  const night=route?.id===3, hunt=route?.mode==='hunt', escort=['escort','supply'].includes(route?.mode);
  (route?roadSkies[route.id]:['#352562','#bd426b','#ff965a','#ffce80','#ae4760','#632952','#281837']).forEach((c,i)=>
    sky.addColorStop([0,.18,.33,.45,.46,.74,1][i],c));
  rect(0,0,320,198,sky);
  if(night){
    for(let i=0;i<75;i++)rect((i*97+320-s.x*.03)%320,i*37%75,1,1,'#eee0ff');
  }
  const sun = 221-s.x*.07;
  glow(sun,60,74,night?'#ad81ff':'#ffb535');
  for (let i=-31;i<=31;i++) {
    if (!night && i>1 && i%5<1+i/14) continue;
    const w=Math.sqrt(961-i*i);
    rect(sun-w,60+i,2*w,1,night?'#eee0ff':cream);
  }
  if(night)disc(sun+10,51,27,'#281e4f');
  for (let layer=0;layer<3;layer++) {
    for (let x=0;x<320;x+=2) {
      const a=x+s.x*.08*(layer+1)+layer*62+t*1.6;
      const h=(3-layer)*(.35+abs(x-160)/165)*(8+4*sin(a*.06)+3*sin(a*.17)+sin(a*.55));
      rect(x,89-floor(h),2,floor(h),route?roadSkies[route.id][4+layer]:['#cc5d60','#883958','#422045'][layer]);
    }
  }
  g.save();
  const shake = s.shake || 0;
  g.translate(sin(s.time * 98 + shake) * shake, cos(s.time * 123 + shake) * shake * .66);
  // Project equal distances along the salt flats into increasingly wide bands.
  const sprintTime = route ? 0 : silkClamp(t - silkSprintStart, 0, silkSprintDuration);
  const distance = time => time * 10 + time * time * .038;
  const drive=t+(s.coast||0)+coast;
  const travel = distance(drive) + (2 * silkSprintSpeed - 1) * (distance(silkSprintStart + sprintTime) - distance(silkSprintStart));
  const bend=route?Math.sin(drive*.89)*.29+Math.sin(drive*.41)*.16:0;
  const art={g,rect,poly,disc,glow,ink,cream};
  for (let i=28;i>=1;i--) {
    const z=i-travel%1, a=84/(z+1), b=84/Math.max(.5,z);
    const shift=s.x*.003+bend*(1-a/100);
    for (let j=-7;j<7;j++) {
      const l=j*.85-shift, r=l+.85;
      if (abs(l*a)>225 || (j+i+floor(travel))%2) continue;
      poly('#ffab732a',160+l*a,89+a,160+r*a,89+a,160+r*b,89+b,160+l*b,89+b);
    }
    rect(0,89+a,320,.1+a*.008,'#ffbd8666');
  }
  for (const side of [-1,1]) {
    const lane=side*1.76-s.x*.003-bend;
    poly(route?hollowClans[route.id].color:'#ffb377',160,89,160+lane*110,199,160+lane*114,199);
    for (let i=12;i>=1;i--) {
      const k=1/(i-(travel/3)%1);
      const x=160+lane*100*k, y=89+100*k;
      if (x < -40 || x > 360) continue;
      g.save();
      g.translate(x,y);
      g.scale(side*k,k);
      const h=(i+floor(travel/3))%3 ? 71 : 127;
      if(route){
        roadSide(route.id,h,i,t,art);
        g.restore();continue;
      }
      poly(ink,-17,0,-9, -h*.75,4,-h,20,-h*.23,25,0);
      poly('#993b57',-17,0,-9,-h*.75,4,-h,-3,-9);
      poly('#ff9560',-9,-h*.75,4,-h,-6,-h*.64);
      disc(0,-h*.55,6,ink);
      disc(0,-h*.55,3,'#ffaf57');
      glow(0,-h*.55,14,'#ff6024aa');
      g.restore();
    }
  }
  for (let i=0;i<(s.gates ? 135 : 60);i++) {
    const f=(i*.618+(drive+sprintTime*(2*silkSprintSpeed-1))*3)%1, a=i*2.4, x=cos(a)*215, y=sin(a)*150;
    const d=.32+f*f;
    poly('#ffefbb66',160+x*d,89+y*d,160+x*d+.6,89+y*d+.6,160+x*(d+.1*f),89+y*(d+.1*f));
  }

  // The opening and the head share the same coordinates at impact.
  for (const gate of [...(s.gates || [])].reverse()) {
    const remaining = (gate.arrival - (t - silkSprintStart)) * silkSprintSpeed;
    if (remaining > 1.72) continue;
    const k = 1 / (1 + remaining * 2.7);
    g.save();
    g.translate(160, 89);
    g.scale(k, k);
    for (const side of [-1, 1]) {
      g.save();
      g.translate(gate.center + side * gate.half, 0);
      g.scale(side, 1);
      rect(0,-155,245,310,ink);
      rect(5,-155,234,310,'#572238');
      for (let y=-155;y<155;y+=24) {
        rect(23,y,213,20,'#311c36');
        rect(24,y,211,2,'#954353');
        poly('#ff793e',5,y,18,y+9,18,y+19,5,y+10);
        rect(28,y+6,5,5,'#ff4538');
      }
      rect(0,-155,3,310,'#ff4936');
      rect(0,-155,1,310,cream);
      g.restore();
    }
    g.restore();
  }
  // Let the encounter take focus without advancing incoming shots or collisions.
  const combatOpacity=1-trailEase((net.hollows?.stop?.focus||0)*3.2);
  g.save();
  g.globalAlpha=combatOpacity;
  function enemy(e) {
    const queen=e.kind==='queen', horn=e.kind==='horn', drone=e.kind==='drone';
    const k=(queen? bossScale : 1)/(1+e.z);
    const shell=e.hit>0 ? '#fff' : queen?(hunt?'#b685ff':'#ffbf3e'):horn?'#f46533':drone?'#a783fc':'#f63669';
    g.save();
    g.translate(160+e.x/(1+e.z),89+e.y/(1+e.z));
    g.scale(k,k);
    if(roadPatrols.includes(e.kind)){drawPatrol(e,t,art);g.restore();return;}
    if(e.region!=null){
      roadCreature(e,t,art);
      g.restore();return;
    }
    if (horn) disc(0,17,25,'#270f3688',5);
    for (const side of [-1,1]) {
      g.save();
      g.scale(side,1);
      if(hunt&&queen){
        const lift=sin(t*9)*7;
        poly(ink,4,-6,25,-24+lift,47,-28+lift,37,-12,43,9,23,2,16,19,6,6);
        for(let j=0;j<3;j++){
          const a=24+j*8;
          poly(shell,9,-2,a,-18+lift+j*3,a+2,-7+j*5);
          disc(a,-11+lift*.5+j*4,2.4,'#ed2760');
        }
        poly(cream,5,-10,12,-27,14,-16,11,-7);
        poly(ink,3,7,17,5,14,18,3,23,8,14);
        poly(cream,8,9,14,7,12,16,6,20,10,14);
      }else if (horn) {
        poly(ink,3,-4,15,-9,20,-25,23,-3,13,13,4,9);
        poly(cream,12,1,20,-19,20,-4);
        for(let i=0;i<3;i++) poly(ink,6,3,18+i*3,5+i*3,21+i*3,15+i,15+i*3,9+i*3);
      } else if (drone) {
        g.rotate(t*4);
        poly(ink,0,-5,18,-7,14,-20,26,-4,18,8,0,4);
        poly(shell,10,-3,20,-5,16,-14,24,-4,17,4);
      } else {
        const flap=sin(t*19+e.phase)*12;
        for(let j=0;j<(queen?3:2);j++) {
          const y=flap-22+j*17;
          poly(ink,4,-6,37-j*4,y,26-j*3,y+13,5,8);
          poly(shell,8,-3,33-j*4,y+3,23-j*3,y+10,9,5);
          poly(cream,10,-2,31-j*4,y+4,20-j*3,y+9);
        }
      }
      g.restore();
    }
    disc(0,0,14,ink);
    disc(0,-2,11,shell);
    poly(ink,-11,-5,0,-2,11,-5,7,6,0,10,-7,6);
    disc(0,1,6,'#ff441c',5);
    disc(0,1,4,cream);
    disc(0,1,1.3,ink,3);
    if(queen)drawBossParts(e,t,art);
    if (drone && e.z < 4 && e.fire < .22) glow(0,1,22,'#fff78a');
    g.restore();
  }
  for(const e of [...s.enemies].sort((a,b)=>b.z-a.z)) enemy(e);
  if(s.block){
    const b=s.block,k=1/(1+b.z);
    g.save();g.translate(160+b.x*k,89+b.y*k);g.scale(k,k);
    rect(-32,-26,64,52,ink);rect(-29,-22,58,44,'#a34731');
    for(let i=-2;i<=2;i++)poly(cream,i*11-6,-19,i*11,-19,i*11+6,-10,i*11,-10);
    rect(-28,-7,56,24,ink);
    for(let i=0;i<b.hp;i++)rect(-21+i*15,-2,12,12,'#ff5538');
    glow(0,-14,34,'#ff450099');
    g.restore();
  }
  for (const f of s.flashes || []) {
    const progress = f.age / .42;
    const radius = f.size * (.32 + progress);
    g.save();
    g.globalAlpha = combatOpacity*(1 - progress);
    glow(160 + f.x, 89 + f.y, radius * 2.4, '#ff631f');
    g.strokeStyle = '#ffb454';
    g.lineWidth = Math.max(.5, 2 * (1 - progress));
    g.beginPath();
    g.arc(160 + f.x, 89 + f.y, radius, 0, 2 * PI);
    g.stroke();
    if (progress < .28) disc(160 + f.x, 89 + f.y, radius * .85, cream);
    g.restore();
  }
  for(const p of s.sparks) {
    g.globalAlpha = combatOpacity*Math.min(1, p.life * 5);
    if (p.shard) {
      const x = 160 + p.x, y = 89 + p.y, w = p.size;
      const tilt = sin(p.life * 19) * w;
      poly(ink,x-w,y+tilt,x+w,y-tilt,x,y+w+1);
      poly(p.color,x-w,y+tilt,x+w,y-tilt,x,y+w-1);
    } else rect(160+p.x,89+p.y,p.size || 2,p.size || 2,p.color);
  }
  g.globalAlpha = combatOpacity;
  for(const b of s.bolts) {
    const k=1/(1+b.z), x=160+b.x*k, y=89+b.y*k;
    if(b.speed<0) {
      glow(x,y,16*k,b.seed?'#e7fa45':'#ff2500');
      disc(x,y,8*k,ink);
      disc(x,y,7*k,b.seed?'#e9842c':'#ff233b');
      disc(x,y,4*k,cream);
    } else {
      poly('#30ffffbb',x-k*3,y,x+k*3,y,160+b.x*k*.79,89+b.y*k*.79);
      disc(x,y,3*k,roadLoot[b.weapon]||mint);
      disc(x,y,1.6*k,'white');
    }
  }
  for(const e of s.enemies)if(e.cast)drawBossCast(e,art);
  for (const bonus of s.bonuses || []) {
    const k = 1 / (1 + bonus.z), x = 160 + bonus.x * k, y = 89 + bonus.y * k;
    const c=roadLoot[bonus.kind];
    const r = 11 * k;
    if (bonus.age > 4.4 && floor(t * 14) % 2) continue;
    glow(x,y,r * 2.3,c);
    poly(ink,x,y-r,x+r,y,x,y+r,x-r,y);
    poly(c,x,y-r*.8,x+r*.8,y,x,y+r*.8,x-r*.8,y);
    if (bonus.kind === 'life') {
      rect(x-5*k,y-1.5*k,10*k,3*k,ink);
      rect(x-1.5*k,y-5*k,3*k,10*k,ink);
    } else {
      if(bonus.kind==='seeker'){disc(x,y,4*k,ink);disc(x,y,2*k,c);}
      else if(bonus.kind==='burst')for(let a=0;a<6;a++)disc(x+cos(a)*3*k,y+sin(a)*3*k,1.8*k,ink);
      else if(bonus.kind==='rapid')poly(ink,x-4*k,y+4*k,x,y-5*k,x+4*k,y+4*k,x,y+k);
      else for(const i of [-1,0,1])rect(x+i*3*k-k,y-3*k,2*k,6*k,ink);
    }
  }
  g.restore();
  const won = s.end === 'TRAVERSEE';
  const elapsed = s.escapeTime ?? (won ? 3 : 0);
  const launch = Math.max(0, elapsed - .48);
  const depth = 1 / (1 + 15 * launch * launch);
  if(escort&&!won&&s.lives){
    g.save();g.translate(-73,21);
    const y=141+Math.round(sin(t*20));
    disc(98,y+10,20,'#170c2a88',4);
    rect(82,y-9,32,17,ink);
    rect(84,y-7,28,12,s.cargoUntil>t?'#ff4949':'#ac503e');
    for(let k=0;k<4;k++){
      rect(85+k*7,y-12,5,8,route.mode==='supply'?mint:'#ffb545');
      rect(85+k*7,y-12,4,2,cream);
      if(k<3)rect(83+k*8,y-20,8,5,ink);
      if(k<(s.cargo??3))rect(84+k*8,y-19,6,3,mint);
    }
    for(const x of [88,108]){disc(x,y+7,5,ink);disc(x,y+7,2,cream);}
    g.restore();
  }
  if (s.lives && !s.respawning) disc(160+s.x*depth,89+82*depth,18*depth,'#170c2a88',5*depth);
  if (won && launch > 0) glow(160,89,18*launch,'#ffde8066');
  g.save();
  const boss=s.enemies.find(e=>e.kind==='queen');
  const focus=boss&&bossSocket(boss,boss.weak);
  const sightBlocked = (focus&&Math.hypot(focus.x/(1+boss.z)-s.x,focus.y/(1+boss.z)-s.y)<32) || (s.block&&Math.hypot(s.block.x/(1+s.block.z)-s.x,s.block.y/(1+s.block.z)-s.y)<32)||s.enemies.some(e =>
    Math.hypot(e.x/(1+e.z)-s.x,e.y/(1+e.z)-s.y)<27);
  if (sightBlocked || (!s.safe && s.shield && floor(t*12)%2)) g.globalAlpha=1-.58*combatOpacity;
  // Anchor the tail to the ground while the neck follows the player's climb.

  for(let i=10;i>=0 && elapsed < 2.15;i--) {
    if (i < (s.broken || 0)) continue;
    const ring = silkRing(s, i);
    const a = i / 10;
    const lag = Math.max(0, launch - a * .19);
    const scale = 1 / (1 + 15 * lag * lag);
    const settle = silkClamp(elapsed / .48, 0, 1);
    const x = 160 + (ring.x + settle * 3 * sin(elapsed * 22 - i)) * scale;
    const y = 89 + (ring.y * (1 - settle) + (62 + 42 * a) * settle) * scale;
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.translate(-x, -y);
    const w=i?10+2*sin(a*PI)-a*3:14;
    if(i>0) for(const side of [-1,1]) {
      const foot=x+side*(w+5+sin(i+t*20)*2);
      poly(ink,x,y,foot,y+2,foot+side*2,y+10,foot-side*2,y+4,x,y+5);
      disc(foot,y+3,1.3,'#ffc251');
    }
    drawCarapace(art,x,y,w,Math.min(i,9),t+elapsed,false,PI);
    g.restore();
  }
  g.restore();
  const aimScale=boss?1/(1+boss.z):.61;
  const mx=160+s.x*aimScale, my=89+s.y*aimScale;
  if (!s.end && !s.respawning && !s.gates && !net.hollows?.stop) for(const side of [-1,1]) {
    rect(mx+side*8-2,my-1,4,2,ink);
    rect(mx+side*8-2,my-.5,4,1,mint);
    rect(mx-1,my+side*8-2,2,4,ink);
    rect(mx-.5,my+side*8-2,1,4,mint);
  }
  g.restore();
  if(s.dust>0){
    rect(0,0,320,198,'#ce763452');
    for(let i=0;i<180;i++)rect((i*73+t*390)%360-40,i*71%198,4+i%26,1,'#ffdfaa91');
  }
  if (s.shield > 0&&!s.safe&&!net.hollows?.stop) {
    const hit = silkClamp((s.shield - .83) / .47, 0, 1);
    if (hit > 0) {
      const vignette = g.createRadialGradient(160,99,49,160,99,181);
      vignette.addColorStop(0,'transparent');
      vignette.addColorStop(1,'#ff1425');
      g.globalAlpha = hit * .85;
      rect(0,0,320,198,vignette);
      g.globalAlpha = 1;
    }
  }
  function label(msg,x,y,size,c) {
    g.font='bold '+size+'px monospace';
    g.textAlign='center';
    g.fillStyle=ink;
    g.fillText(msg,x+1,y+1);
    g.fillStyle=c;
    g.fillText(msg,x,y);
  }
  const stop=net.hollows?.stop, notice=route?.event?.announced;
  if (!s.end && !s.respawning && (notice || (stop && !stop.leaving && stop.clock<1.6))) {
    const age=stop ? (stop.announced ? stop.at-stop.announced : 0)+stop.clock : t-notice;
    const enter=trailEase(age/.18);
    const fade=stop ? trailEase(stop.clock/(stop.announced?.65:1.55)) : 0;
    g.save();
    g.globalAlpha=enter*(1-fade);
    g.translate(160,Math.round(30-9*(1-enter)));
    rect(-52,-8,104,16,'#190f30ee');
    for (const side of [-1,1]) {
      rect(-43,side*8,86,1,'#e99c49');
      const x=side*43;
      glow(x,0,9+3*sin(age*9),'#ffb53799');
      poly('#ffbc55',x,-6,x+4,0,x,6,x-4,0);
      rect(x-1,-3,2,3,ink);
      rect(x-1,1,2,2,ink);
    }
    label('ÉVÉNEMENT',0,4,11,cream);
    g.restore();
  }
  if (silkEscaping(s)||net.hollows?.stop) {
    out.imageSmoothingEnabled = false;
    out.drawImage(silkCanvas,0,0,320,198);
    return;
  }
  if(s.veil||s.safe&&s.shield>0){
    g.strokeStyle='#7bf4ed';g.lineWidth=1.5;
    g.beginPath();g.arc(160+s.x,89+s.y,22+Math.sin(5*t),0,2*PI);g.stroke();
  }
  for (let i=0; i<silkMaxLives; i++) {
    const x=14+i*16;
    g.save();
    if (i>=s.lives) g.globalAlpha=.25;
    for (const side of [-1,1]) {
      rect(x+side*5,4,1,4,ink);
      rect(x+side*6-1,3,2,2,'#ffb74a');
    }
    g.drawImage(caterpillarSegments,0,0,128,128,x-10,1,20,20);
    disc(x,11,4,ink,3);
    disc(x,11,3,cream,2);
    rect(x-1,9,2,4,ink);
    g.restore();
    if (i===s.lives && s.fall>0 && s.fall<.55) {
      for (let d=-5; d<=5; d++) {
        rect(x+d-1,10+d,2,2,'#ff364c');
        rect(x-d-1,10+d,2,2,'#ff364c');
      }
    }
  }
  label(String(s.score).padStart(6,'0'),160,13,9,cream);
  if (s.triple > 0) {
    rect(8,19,45,2,ink);
    rect(8,19,45*s.triple/(s.extended?18:9),2,'#ffc056');
  }
  if(s.weapon){
    rect(8,24,45,2,ink);rect(8,24,45*s.power/(s.extended?18:9),2,roadLoot[s.weapon]);
  }
  if(boss?.region!=null)label(roadBossNames[boss.region],160,24,8,hollowClans[boss.region].color);
  rect(8,191,304,2,ink);
  if(boss){
    const total=silkQueenHealth()+2*bossArmHealth;
    const remaining=boss.hp+boss.arms[0]+boss.arms[1];
    rect(8,191,304*remaining/total,2,'#ff464f');
    for(let i=1;i<=2;i++)rect(312-304*i*bossArmHealth/total,190,2,4,ink);
  }else rect(8,191,304*Math.min(1,t/silkBossTime()),2,mint);
  if (s.end === 'CHUTE') {
    g.globalAlpha = silkClamp(((s.fall || 0) - 1.25) / .45, 0, 1);
    rect(0,0,320,198,'black');
    g.globalAlpha = 1;
  } else if (s.resumeCountdown > 0) {
    const count = Math.ceil(s.resumeCountdown);
    const phase = count - s.resumeCountdown;
    const r = 17 + 3 * (1 - phase) ** 5;
    g.save();
    g.globalAlpha = Math.min(1, s.resumeCountdown * 5);
    disc(160,54,r+2,'#170d2be0');
    g.strokeStyle = count === 1 ? cream : mint;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(160,54,r,-PI/2,PI*(1.5-2*phase));
    g.stroke();
    label(String(count),160,62,23,cream);
    g.restore();
  } else if (!s.running) {
    rect(64,68,192,42,'#170d2be0');
    label(hunt?'LA DÉVOREUSE':route?.mode==='annex'?'PRISE DE L’OASIS':route?.mode==='supply'?'RAVITAILLEMENT':escort?'ESCORTE':route?.mode==='siege'?'ASSAUT':route ? hollowClans[route.id].name.toUpperCase() : 'LA RUÉE',160,86,13,cream);
    label(escort?'DÉTRUIS LES BARRAGES SUR LA PISTE':'FLÈCHES OU GLISSER   /   TIR AUTO',160,101,7,mint);
    if (route) {
      rect(6,165,73,22,ink);
      label('RETOUR',42,179,9,cream);
    }
  }
  out.imageSmoothingEnabled=false;
  out.drawImage(silkCanvas,0,0,320,198);
}
