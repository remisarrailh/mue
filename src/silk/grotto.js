const hollowNamePattern = new RegExp('(?<![\\p{L}])('+hollowClans.map(c=>c.chief).join('|')+')(?![\\p{L}])','u');
const hollowPortraitSpace = 20;

// Draw at the same 640 × 396 resolution as the road and its pointer coordinates.
function hollowFrame(g, dt) {
  const h = net.hollows, i = h.here, clan = h.clans[i], tribe = hollowClans[i];
  const home = i < 0, t = worldClock;
  const ink = '#100f20', paper = '#fff0c8', muted = '#b6afc8', gold = '#ffbd62';
  const jade = '#78ead0', red = '#ff8374', accent = tribe?.color || gold;
  const {sin, cos, floor, PI} = Math;
  const income = hollowYield(h);
  const page = name => () => { h.page = name; };
  hollowButtons = [];
  if(h.reliefAge<3)h.reliefAge=Math.min(3,h.reliefAge+dt);
  if(h.stop)trailTransition(g,h,dt);
  if(!h.stop&&h.trip)return paintSilkRoad(g,net.silk,h.trip);
  g.save();
  g.scale(.5,.5);
  g.imageSmoothingEnabled = false;
  function box(x,y,w,height,c) {
    g.fillStyle = c;
    g.fillRect(floor(x),floor(y),w,height);
  }
  function line(x,y,u,v,c,width=2) {
    g.strokeStyle = c;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x,y);
    g.lineTo(u,v);
    g.stroke();
  }
  function oval(x,y,w,height,c) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x,y,w,height,0,0,2*PI);
    g.fill();
  }
  function glow(x,y,r,c) {
    const grad = g.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,c);
    grad.addColorStop(1,'transparent');
    box(x-r,y-r,2*r,2*r,grad);
  }
  function text(msg,x,y,size=15,color=paper,align='left',limit=610,visible=Infinity) {
    g.font = 'bold ' + size + 'px monospace';
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillStyle = color;
    if(typeof msg!=='string'||!hollowNamePattern.test(msg)){
      g.fillText(typeof msg==='string'?msg.slice(0,visible):msg,x,y,limit);
      return;
    }
    const parts=msg.split(hollowNamePattern);
    const width=g.measureText(msg).width+hollowPortraitSpace*((parts.length-1)/2);
    const span=Math.min(width,limit);
    g.save();
    g.translate(x-(align==='center'?span/2:align==='right'?span:0),y);
    g.scale(span/width,1);
    g.textAlign='left';
    let cursor=0;
    for(let n=0;n<parts.length&&visible>0;n++){
      const part=parts[n], id=n%2?hollowClans.findIndex(c=>c.chief===part):-1;
      if(id>=0){
        hollowPortrait(g,id,Math.round(cursor)+8,0);
        cursor+=hollowPortraitSpace;
      }
      g.fillStyle=id>=0?hollowClans[id].color:color;
      g.fillText(part.slice(0,visible),cursor,0);
      cursor+=g.measureText(part).width;
      visible-=part.length;
    }
    g.restore();
  }
  hollowChoiceDelay = Math.max(0,hollowChoiceDelay-dt);
  const panel = h.report || h.page==='travel';
  const speaking = !h.stop && !h.report && (h.page==='intro'||h.bulletin||h.page==='dispute'||(['caravan','night'].includes(h.page)&&(h.slide<3||h.proposal))||
    (h.page==='camp' && clan?.open && (!clan.allied || clan.angry)));
  if (!speaking) hollowSpeech = null;
  function paragraph(msg,x,y,width,speaker=i) {
    let remaining = speaking && speaker>=0 && speaker<4 ? hollowRead(msg,speaker,dt) : msg.length;
    // Wrap the complete line so words stay put as letters arrive.
    g.font='bold 16px monospace';
    const advance=g.measureText('M').width;
    let row = '', used=0;
    for (const word of msg.split(' ')) {
      const length=word.length*advance+(hollowNamePattern.test(word)?hollowPortraitSpace:0);
      if (used+length>width) {
        text(row,x,y,16,paper,'left',width,remaining);
        remaining = Math.max(0,remaining-row.length);
        y += 20;
        row = ''; used=0;
      }
      used+=length+advance;
      row += word + ' ';
    }
    text(row,x,y,16,paper,'left',width,remaining);
  }
  const icon = (key,x,y,size) => hollowIcon(g,key,x,y,size);
  function goals(y) {
    const values=[hollowSecured(h),...h.stores];
    const totals=[2,...hollowCocoon];
    ['guard',0,1,2].forEach((key,n)=>{
      const x=17+n*155, ready=values[n]>=totals[n];
      icon(key,x+14,y,3);
      text(values[n]+' / '+totals[n],x+40,y-5,16,ready?jade:paper);
      box(x+40,y+9,96,5,'#493749');
      box(x+40,y+9,Math.floor(96*Math.min(1,values[n]/totals[n])),5,ready?jade:gold);
    });
  }
  function button(x,y,w,label,action,color=gold,height=42,symbol=null) {
    box(x,y+3,w,height, '#060813');
    box(x,y,w,height,color);
    box(x+2,y+2,w-4,height-4,'#282337');
    box(x+3,y+3,w-6,3,'#413449');
    const inset = symbol===null ? 0 : 30;
    if (inset) icon(symbol,x+21,y+height/2);
    text(label,x+(w+inset)/2,y+height/2+1,16,color,'center',w-14-inset);
    hollowButtons.push({x,y,w,h:height,action});
  }
  function villager(x,y,scale,kind,face) {
    g.save();
    g.translate(x,y);
    g.scale(scale,scale);
    drawMiner(g,{x:0,face},0,0,t,false);
    if(kind>=0) hollowCostume(g,kind,face);
    g.restore();
  }
  function grub(x,y,scale,rise=0) {
    g.save();
    g.translate(x-110*scale,y);
    g.scale(scale,scale);
    const art = {g,glow,rand:n=>.5+.5*sin(n*71),ease:()=>1};
    for (let j=8;j>=1;j--) {
      // Bend the front segments up in an arc while the tail stays planted.
      const bend=Math.max(0,1-j/4)*rise;
      const u=110-j*13+17*bend;
      const v=-10+sin(t*3-j*.9)*2-29*bend*bend;
      line(u,v,u-5,bend?v+10:0,gold,2);
      drawCarapace(art,u,v,13-j*.55,j,t);
    }
    const head=-18+sin(t*2)*2-rise*(21+sin(t*28)*1.4);
    if(rise)glow(110,head,36*rise,'#ffb43dcc');
    drawCarapace(art,110,head,16,0,t,false,rise*.52);
    g.restore();
  }
  function landscape() {
    if(!home){
      hollowTerritory(g,i,t,-1,i===3&&h.night==='blackout');
      if(i===2&&(clan.heard||h.night)){
        box(0,58,640,181,'#170c4077');
        for(let k=0;k<6;k++)nightBloom({box,glow},28+k*50,184+8*(k%2),h.night?1:0,t+k,k<h.wilt);
      }
      if(i===3&&h.night==='blackout')box(0,58,640,181,'#100d2cb8');
      const leader=clan.owner??i;
      const tint=hollowClans[leader].color;
      box(191,66,258,30,ink);
      text(tribe.name,320,81,20,accent,'center');
      villager(180,222,3,-1,1);
      villager(388,222,4,leader,-1);
      for(let j=0;j<3;j++){
        const guard=clan.allied&&!clan.angry&&j<clan.guards;
        const x=461+j*42;
        villager(x,219+(guard?0:Math.round(2*sin(t*4+j))),2,guard?leader:i,-1);
        if(guard){box(x-17,167,3,51,ink);box(x-18,166,5,7,gold);box(x-18,175,12,8,tint);}
      }
      if(clan.owner!=null){
        box(51,110,4,107,ink);
        for(let k=0;k<23;k++)box(55+k*2,113+2*sin(t*3+k*.3),2,28,tint);
        villager(90,222,2,i,1);
        box(78,196,23,4,ink);
      }
      return;
    }
    box(0,0,640,396,'#19152c');
    glow(320,148,300,accent+'99');
    for (let depth=0;depth<3;depth++) {
      for (let x=0;x<640;x+=4) {
        const edge = Math.abs(x-320)/320;
        const rock = 22 + (2-depth)*17 + edge*edge*83 + 11*sin(x*.047+depth) + 4*sin(x*2);
        box(x,0,4,rock,['#45314b','#2d223b','#171628'][depth]);
        const floorY=160+depth*25+sin(x*.032+depth)*13+sin(x*.09)*4;
        box(x,floorY,4,250,['#48374c','#31253b','#171529'][depth]);
      }
    }
    for (let j=0;j<20;j++) {
      const x=(j*183+21)%640, y=50+floor(40*(1+sin(j*3.1)));
      line(x,42,x,y,'#151326');
      box(x-2,y,4,9,accent);
      glow(x,y,16+4*sin(t*2+j),accent+'77');
    }
    for (let j=0;j<7;j++) {
      const x=30+j*96, y=176+sin(j*1.6)*11;
      oval(x,y,31,34,'#231b32');
      oval(x,y,20,27,'#100e20');
      oval(x,y,12,19,'#9b4e3b');
      box(x-10,y-14,20,29,'#442738');
      box(x-6,y-9,12,19,gold);
      box(x-1,y-9,2,19,ink);
      box(x-14,y-14,28,3,accent);
      glow(x,y,37,'#ff994458');
    }
    for (let j=0;j<55;j++) {
      const x=(j*137+8*sin(j+t))%640, y=217-(j*41+t*9)%164;
      box(x,y,2,2,accent);
    }
    box(0,217,640,30,'#171423');
    for(let j=0;j<52;j++) box((j*93)%640,218+j%6*4,5+j%21,2,'#38283b');
    for (const x of [65,575]) {
      for(let j=-2;j<=2;j++) {
        const height=25+floor(17*cos(j*2.7+x));
        box(x+j*9,217-height,7,height,accent);
        box(x+j*9+4,217-height,3,height,'#33213c99');
      }
      glow(x,204,53,accent+'66');
    }
    if (clan?.tower) {
      for (const x of [115,140]) box(x,150,6,68,ink);
      for (let y=156;y<207;y+=15) line(117,y,142,y+15,'#af7454',4);
      box(106,144,48,14,'#754342');
      box(110,140,40,5,accent);
      oval(130,131,9,10,gold);
      glow(130,131,45,'#ffb335bc');
    }
    if (!home) {
      // Local trades occupy the space between the two speakers.
      if (i===0) {
        for(const x of [259,333]) box(x,153,6,64,'#ac6540');
        for(const y of [159,202]) box(252,y,93,6,gold);
        for(let x=268;x<333;x+=5) line(x,162,x+2,203,accent,2);
        box(262,180+7*sin(t*3),74,5,paper);
      } else if (i===1) {
        for(let j=0;j<7;j++) {
          const x=254+j*14, y=195-20*sin(j*4);
          box(x,y,11,219-y,'#bf5c39');
          box(x,y,4,219-y,gold);
          box(x,y,11,4,paper);
        }
      } else if (i===2) {
        for(let j=0;j<9;j++) {
          const x=252+j*11, y=185+15*sin(j*4);
          const tip=x+4*sin(t*2+j);
          line(x,217,tip,y,'#76a58a',3);
          oval(tip,y,7,9,'#cf6737');
          oval(tip,y-3,5,6,gold);
          glow(tip,y,19,'#ffb74c77');
        }
      } else {
        for(const x of [268,324]) {
          box(x-4,164,8,53,'#754342');
          box(x-12,161,24,8,gold);
          glow(x,150,50,'#ce66ffcc');
          oval(x,152,8,11+3*sin(t*7+x),accent);
          oval(x,154,4,7,paper);
        }
      }
    }

    if (home) {
      // Match the rider and the 78-unit head in the crossing scene.
      const scale = 2.85;
      g.save();
      g.translate(640,0);
      g.scale(-1,1);
      grub(457,216,scale);
      g.restore();
      glow(113,211,18,'#ffb041aa');
      villager(113,218,scale * 16 / 78 * .62,-1,1);
      if (h.born && h.page!=='birth') grub(299,228,.72);
    }
    text(home?hollowHome:tribe.name,320,85,23,ink,'center');
    text(home?hollowHome:tribe.name,320,83,23,paper,'center');
  }
  function map() {
    box(0,58,640,338,ink);
    g.drawImage(hollowDesert(),0,58,640,296);
    const sites=[[95,122],[512,124],[143,293],[536,284],[318,202]];
    const [cx,cy]=sites[4];
    for(let n=0;n<4;n++) {
      const [x,y]=sites[n], road=h.clans[n];
      const danger=h.threat?.id===n;
      const path = f => [
        cx+(x-cx)*f+sin(f*PI)*12,
        cy+(y-cy)*f+sin(f*PI*2)*(n%2?13:-13),
      ];
      for(let j=1;j<39;j++) {
        if (!road.open && j%3===0) continue;
        const [u,v]=path(j/39);
        box(u-4,v-3,8,7,'#683c37');
        box(u-3,v-2,6,4,danger?'#ff5740':road.open?jade:'#ffe8ab');
      }
      if(road.open) {
        const [u,v]=path((t*.34)%1);
        oval(u,v,6,6,ink);
        oval(u,v,4,4,danger?red:paper);
      }
    }
    sites.forEach(([x,y],n)=>{
      const base=n===4, c=h.clans[n], def=hollowClans[n];
      const here=base?home:i===n, threat=h.threat?.id===n;
      const color=base?gold:hollowClans[c.owner??n].color;
      const action=()=>hollowPlan(h,base?-1:n);
      g.save();
      g.translate(x,y);
      oval(9,0,50,9,'#a6533d');
      if(here || threat) {
        g.strokeStyle=threat?'#ff3928':'#fff9c6';
        g.lineWidth=3;
        g.beginPath();
        g.ellipse(0,0,53+3*sin(t*4),12,0,0,PI*2);
        g.stroke();
      }
      for(const [u,w,height] of [[-43,29,17],[16,23,26],[-27,51,35]]) {
        box(u,-height,w,height,'#713746');
        box(u,-height,w*.6,height,'#b95438');
        box(u,-height,5,height,'#db7946');
        box(u-2,-height,w+4,5,'#ffb661');
        box(u,-height+7,w,3,'#8e3f36');
        box(u+4,-height-4,w-9,4,'#f5964e');
      }
      box(-14,-18,28,21,ink);
      box(-10,-23,20,11,ink);
      box(-7,-12,14,15,color);
      box(-4,-9,8,12,ink);
      for(const side of [-1,1]) {
        box(side*20-2,-22,5,16,color);
        box(side*20-2,-16,5,3,ink);
      }
      glow(0,-6,16,color+'aa');
      box(-3,-59,3,23,ink);
      for(let k=0;k<11;k++) {
        const v=-58+2*sin(t*4-k*.5);
        box(k*2,v,2,14,ink);
        box(k*2,v+2,2,10,c?.owner!=null?color:threat?red:color);
      }
      if(!base){
        // House insignia stay local even when a foreign banner flies above.
        if(n===0){
          for(const d of [-1,1]){
            line(d*34,-43,d*29,-20,def.color,2);
            oval(d*29,-17,6,9,ink);
            oval(d*29,-17,4,7,def.color);
            box(d*29-2,-20,4,6,ink);
          }
        }else if(n===1){
          line(21,-26,21,-45,ink,4);line(14,-36,43,-45,ink,4);
          box(41,-45,2,16,ink);box(37,-31,10,7,def.color);
        }else if(n===2){
          for(const d of [-1,1]){
            line(33*d,-5,36*d,-31,ink,4);
            for(let k=-2;k<=2;k++)line(36*d,-30,36*d+k*6,-39+2*Math.abs(k),'#5a753b',4);
            box(36*d-2,-31,5,5,def.color);
          }
        }else{
          for(const d of [-1,1]){
            box(31*d-5,-35,11,30,ink);
            box(31*d-2,-30,4,10,def.color);
            glow(31*d,-37,11,def.color);
            box(31*d-2,-40,5,6,paper);
          }
        }
      }
      if(c?.angry){
        box(21,-59,24,24,ink);
        icon('battle',33,-47);
      }
      if(here) {
        box(-37,-46,23,15,ink);
        text('ICI',-26,-38,11,paper,'center');
      }
      const width=base?126:166;
      box(-width/2,8,width,base?25:47,ink);
      box(-width/2,8,width,2,threat||c?.angry?red:color);
      text(base?'Nurserie':def.name,here?0:-14,21,15,color,'center',width-38);
      if(!here) text(hollowDistance(h,base?-1:n)+'j',width/2-6,21,13,paper,'right');
      if(!base) {
        icon(def.resource,-65,41);
        icon(c.angry?'battle':c.allied?'flag':'talk',-35,41);
        icon('guard',-3,41);
        text(hollowDefense(h,n)+(threat?'/'+h.threat.force:''),10,42,14,threat?red:paper);
        icon(c.open?'fast':'battle',65,41);
      }
      g.restore();
      hollowButtons.push({x:x-width/2,y:y-52,w:width,h:base?85:107,action});
    });
    if (!home && !clan.open) text('Route coupée · rejoins la Nurserie',320,375,15,red,'center');
    else {
      icon('fast',75,375);
      text('Voyage libre',96,375,15,jade);
      icon('battle',263,375);
      text('Combat',281,375,15,paper);
      icon('flag',411,375);
      text('Protégées',429,375,15,jade);
      icon('sun',520,375);
      text('Trajet',539,375,15,paper);
    }
  }
  function camp() {
    const active = clan && hollowActive(clan);

    if (home) {
      icon('egg',33,263,3);
      text(h.born?'La famille est réunie.':'Le cocon · protège au moins deux régions alliées',61,264,18,gold);
      if (!h.born) goals(306);
      else text('La petite explore déjà les galeries.',20,305,16);
    } else {
      const standing=clan.angry?'En conflit':clan.allied?'Pacte signé':'Audience';
      text(clan.angry?tribe.chief+' · '+hollowDisputes[clan.claims[0]].title:clan.owner!=null?hollowClans[clan.owner].chief+' · Occupation · révolte si défense < 4':
        i===0&&caravanRelief(h)?'Néa · Soie +2/j jusqu’au jour '+(h.relief-1):tribe.chief+'  ·  '+standing,20,264,18,hollowClans[clan.owner??i].color);
      if (active) {
        icon(tribe.resource,35,304,3);
        text('+'+hollowProduction(h,i)+' / jour',60,305,17,jade);
        icon('guard',272,304,3);
        text('Défense '+hollowDefense(h,i),299,305,17,paper);
        if (clan.tower) icon('tower',460,304,3);
      } else paragraph(!clan.open?'La route est coupée. Reprends le chemin de la Nurserie pour rétablir les livraisons.':
        clan.angry?'Les échanges sont suspendus. '+tribe.chief+' réclame réparation.':i<2?(clan.heard?'La piste est toujours menacée. Parlons des convois.':i?'Nos convois de résine disparaissent en route.':'Sans résine, nos maisons se décrochent une à une.'):i===2?'Nos fleurs se ferment avant la récolte. Viens voir ce qui se passe à la nuit tombée.':'Nos feux retiennent les ombres. Regarde ce qui rôde au col.',20,293,595);
      if(i>=2&&clan.open&&h.wilt){
        box(153,101,334,25,ink);
        text(h.wilt+' / 6 massifs fanés · '+(h.night?'reprise en '+h.wilt+' j':'pollen −'+Math.ceil(h.wilt/3)+'/j'),320,114,15,gold,'center');
      }
    }
    button(14,340,153,'Carte',page('map'),jade,42,'map');
    if (home) {
      button(177,340,241,h.born?'Revoir la naissance':'Le cocon',page(h.born?'birth':'brood'),accent,42,'egg');
    } else if (!clan.open) {
      button(177,340,241,'Reprendre la route',()=>hollowPlan(h,-1),red);
    } else {
      button(177,340,241,active?'Gérer la tribu':'Parler à '+tribe.chief,active?page('work'):()=>hollowCouncil(h),accent,42,active?'guard':'talk');
    }
    if(i>=2&&active&&!h.night)
      button(428,340,198,'Les phares',()=>hollowCouncil(h),gold,42,'talk');
    else if(i>=0&&i<2&&active&&caravanReady(h))
      button(428,340,198,'Les convois',()=>caravanVisit(h),gold,42,'talk');
    else if(i===3&&clan.open&&!clan.angry&&clan.owner==null&&caravanReady(h))
      button(428,340,198,'Les convois',()=>caravanVisit(h),gold,42,'guard');
    else button(428,340,198,'Passer un jour',()=>hollowDay(h),paper,42,'sun');
    if(i===3&&active&&!h.night&&caravanReady(h))
      button(439,194,183,'Les convois',()=>caravanVisit(h),gold,36,'guard');
  }
  function work() {
    button(14,103,206,roadGifts[i][0],page('gear'),accent,38,'guard');
    const raid=h.threat?.id===i ? h.threat : null;
    const defense=hollowDefense(h,i);
    const strength=raid?.force || 0;
    const short=strength-defense;
    const spare=Math.min(clan.guards,Math.max(0,-short));
    box(0,175,640,65,'#100f20f2');
    icon('battle',27,193);
    text(raid?(clan.owner!=null?'Révolte J':'Attaque J')+raid.day+' · force '+strength:'Aucune attaque annoncée ici',45,193,15,raid?red:muted);
    icon('guard',341,193);
    text(clan.guards,358,193,16,paper);
    icon('tower',405,193);
    text('+'+Number(clan.tower),421,193,15,paper);
    const shift=defense-clan.guards-Number(clan.tower);
    text(h.day<clan.woundedUntil?'Blessés −1 · '+(clan.woundedUntil-h.day)+' j':h.day<clan.mercyUntil?'Grâce +1 · '+(clan.mercyUntil-h.day)+' j':'Renforts '+shift,486,193,15,paper);
    let forecast='Un garde en plus retire un habitant de la récolte.';
    if(short>0) forecast='Route perdue au jour '+raid.day+' · il manque '+short+' en défense.';
    else if(i===2&&h.night==='annex')forecast='Occupation · la garnison réquisitionne la moitié du pollen.';
    else if(i===2&&h.wilt) forecast='Les fleurs repoussent. Pleine récolte dans '+h.wilt+' j.';
    else if(spare>0) forecast='Retire '+spare+(spare===1?' garde':' gardes')+' pour récolter +'+spare+' '+hollowResources[tribe.resource]+' par jour.';
    else if(raid) forecast='La route tiendra. Les livraisons continueront.';
    text(forecast,320,222,16,short>0?red:spare>0?gold:jade,'center');
    icon(tribe.resource,33,268,3);
    text('+'+hollowProduction(h,i)+' / jour',57,269,16,jade);
    for(let n=0;n<3;n++) {
      box(213+n*46,249,40,40,'#30283f');
      icon(n<clan.guards?'guard':tribe.resource,233+n*46,269,3);
    }
    icon('guard',410,269,3);
    text('Défense '+defense+(raid?' / '+strength:''),435,269,16,short>0?red:jade);
    if(clan.tower) icon('tower',588,269,3);
    button(14,304,189,'− 1 garde',()=>clan.guards=Math.max(0,clan.guards-1),paper,34);
    button(211,304,189,'+ 1 garde',()=>clan.guards=Math.min(3,clan.guards+1),jade,34);
    button(408,304,218,clan.tower?'Tour bâtie':'Tour · 5 résine',()=>{
      if (!clan.tower && hollowPay(h,[5,0,0])) clan.tower=true;
    },clan.tower?muted:gold,34,'tower');
    button(14,346,290,'Retour',page('camp'),paper,36,'back');
    button(314,346,312,'Passer un jour',()=>hollowDay(h),gold,36,'sun');
  }
  function birth() {
    h.birthTime = Math.min(7,(h.birthTime||0)+dt);
    const age=h.birthTime;
    if(age-dt<.35&&age>=.35)trailCall();
    if(age-dt<3.32&&age>=3.32)trailCall(true);
    box(0,0,640,396,ink);
    glow(320,178,250,'#764439');
    const growth=Math.min(1,age/2);
    for(let j=0;age<=2 && j<66*growth;j++) {
      const angle=j*.71;
      line(320+62*sin(angle),165+91*cos(angle),320+62*sin(angle+2.7),165+91*cos(angle+2.7),
        j%2?gold:paper,3);
    }
    if(age>2) {
      const split=Math.min(1,Math.max(0,age-3.1));
      for(const side of [-1,1]) {
        g.save();
        g.translate(320+side*split*122,165+split*16);
        g.rotate(side*split*.65);
        g.beginPath();
        g.rect(side<0?-78:0,-100,78,200);
        g.clip();
        oval(0,0,68,95,'#cb7343');
        oval(0,-5,61,88,paper);
        g.clip();
        for(let j=0;j<22;j++) line(-65,8*j-96,65,8*j-61,'#efc58a',3);
        g.restore();
      }
    }
    if(age>3.1) {
      const f=Math.min(1,(age-3.1)/1.4);
      glow(320,185,110*f,'#ffd979');
      grub(340+f*62,188+f*105,.43*f);
      grub(257,295,1.7);
      for(let j=0;j<54;j++) box(320+sin(j*17)*f*202,180+cos(j*17)*f*125,3,3,gold);
    }
    if(age>4.6) {
      text('Un premier souffle',320,50,24,paper,'center');
      const ruler=h.clans.find(c=>c.owner!=null)?.owner;
      text(ruler!=null?'Deux terres sous la bannière de '+hollowClans[ruler].chief:
        h.pact==='escort'?'Néa et Orso apportent ensemble le premier voile.':
        h.pact==='tribute'?'Sous la garde des sentinelles d’Iri.':'Le nid résiste aux vents du désert.',320,83,16,gold,'center');
      if(h.night)text({mirrors:'Le pollen danse sous les faisceaux.',hunt:'La vallée dort sans peur.',annex:'Les sentinelles gardent les jardins.',blackout:'Les feux du col restent éteints.'}[h.night],320,110,15,jade,'center');
      h.clans.forEach((c,n)=>{if(hollowActive(c))villager(n<2?42+n*54:435+n*52,299,2,c.owner??n,n<2?1:-1);});
      button(195,330,250,'Retour au nid',()=>{h.birthTime=0; h.page='camp';});
    }
  }
  if(h.battle){
    hollowSpeech=null;
    siegeFrame(h,dt,{g,box,line,text,button,villager,icon,glow,oval,grub,ink,paper,jade,red,gold,muted});
    g.restore();
    return;
  }
  if(h.rebuildTime!=null){
    hollowSpeech=null;
    const age=h.rebuildTime+=dt;
    rebuildWeaverHome(g,age,t,{box,glow,oval,villager});
    if(age>=4.25&&age-dt<4.25)hollowChime();
    if(age>=5.6){
      delete h.rebuildTime;
      hollowChoiceDelay=.4;
      write();
    }
    g.restore();
    return;
  }
  if(h.page==='birth') birth();
  else {
    if(h.page==='intro'){
      nurseryIntro(h,{g,box,text,paragraph,icon,button,villager,landscape,ink,paper,gold,jade},dt);
      g.restore();
      return;
    }
    if(h.stop)trailPanel(h,{g,box,glow,line,oval,button,paragraph,text,ink,paper,gold,jade,villager});
    else if(!h.report&&(h.bulletin||h.page==='dispute')) hollowDisputePanel(h,{g,box,button,paragraph,text,villager,icon,ink,jade,red,gold,paper},dt);
    else if(h.page==='night'&&!h.report) nightPanel(h,{g,box,glow,text,paragraph,button,villager,gold,red,jade,paper,ink},dt);
    else if(h.page==='beacons'&&!h.report) nightBoard(h,{g,box,glow,line,oval,icon},dt);
    else if(h.page==='caravan'&&!h.report) caravanPanel(h,{g,box,text,paragraph,button,villager,gold,red,jade,paper,ink},dt);
    else if(panel) hollowPanel(h,{g,box,line,oval,glow,villager,text,paragraph,icon,button,paper,ink,muted,gold,red,jade},dt);
    else if(h.page==='map') map();
    else {
      landscape();
      box(0,239,640,157,ink);
      box(0,239,640,2,accent);
      if(h.page==='camp') camp();
      else if(h.page==='work') work();
      else if(h.page==='gear')roadGiftPanel(h,{box,button,icon,text,ink,paper,jade,gold});
      else if(h.page==='brood') {
        button(427,183,199,'Les quatre tribus',()=>{h.introStep=0;h.introAge=0;h.page='intro';},jade,42,'talk');
        text('Protégées',26,262,15,gold);
        hollowResources.forEach((name,n)=>text(name,181+n*155,262,15,gold));
        goals(303);
        button(14,340,195,'Retour',page('camp'),paper);
        button(220,340,406,'Tisser le cocon',()=>hollowWeave(h),gold,42,'egg');
      }
    }
    if (speaking && hollowSpeech && hollowSpeech.count < hollowSpeech.msg.length) {
      const top = h.page==='dispute'&&!h.proposal&&!h.bulletin?302:337;
      box(0,top,640,396-top,ink);
      hollowButtons = [];
      for (let dot=0;dot<3;dot++)
        box(577+dot*13,top+22+3*sin(t*10-dot),6,6,accent);
    }
    box(0,0,640,58,ink);
    icon('sun',20,17);
    text('J'+h.day,36,17,16,gold,'left',39);
    hollowResources.forEach((name,n)=>{
      const x=88+n*137;
      icon(n,x,17);
      text(h.stores[n],x+17,17,17,paper);
      text('+'+income[n],x+66,17,15,jade);
    });
    const raid=h.report ? null : h.threat;
    if (raid) {
      icon('battle',20,44);
      text(hollowClans[raid.id].name,39,44,15,red);
      icon('sun',231,44);
      text('J'+raid.day,249,44,15,gold);
      const defense=hollowDefense(h,raid.id);
      icon('guard',309,44);
      text(defense+' / '+raid.force,327,44,15,defense<raid.force?red:jade);
      text(defense<raid.force?'En danger':'Protégée',399,44,15,defense<raid.force?red:jade);
    } else {
      hollowResources.forEach((name,n)=>text(name,78+n*137,43,14,muted));
    }
    if(h.dispatches?.length&&!h.stop&&!h.report&&!h.bulletin&&['camp','map','work'].includes(h.page)){
      box(0,116,640,73,ink);
      text(h.dispatches[0],14,153,16,paper,'left',520);
      button(548,131,80,'OK',()=>h.dispatches.shift(),gold);
      hollowButtons=hollowButtons.slice(-1);
    }
    if(h.note && (!panel||h.stop) && h.page!=='beacons') {
      const y=h.stop?221:h.page==='map'?375:h.page==='work'?147:221;
      box(0,y-14,640,29,ink);
      text(h.note,320,y,15,paper,'center');
    }
  }
  g.restore();
}
