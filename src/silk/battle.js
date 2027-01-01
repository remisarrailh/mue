// Each company has a front position and a roster. Damage is simultaneous.
const siegeRanks=[
  ['Lanciers','Fileuses','Gardiens'],
  ['Mineurs','Frondeurs','Colosses'],
  ['Faucheurs','Semenciers','Bastions'],
  ['Éclaireurs','Javeliers','Sentinelles']
];
const siegeAttacks=[
  ['Entraves','Flèches'],['Terreur','Éboulement'],
  ['Pollen','Ronces'],['Éclat','Javelots']
];
const siegeRetreat=[52,39,42,58];
const siegeTypes=['Assaut','Distance','Armure'];
const siegeCost=[2,3,4], siegeCount=[6,5,4], siegeHp=[23,27,42];
const siegeFronts=['Crête','Passe','Ravin'];
function siegePrepare(h){
  const foes=[0,1,2];
  for(let i=2;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [foes[i],foes[j]]=[foes[j],foes[i]];
  }
  h.page='camp';
  h.battle={phase:'plan',leader:h.here,foes,picks:[0,0,0],gear:[false,false,false],ally:null,lane:0};
  h.proposal=null;
}
function siegeBudget(b){return 9-b.picks.reduce((n,k)=>n+siegeCost[k],0);}
function siegeCompany(id,type,side,ally){
  const troops=Array.from({length:siegeCount[type]},()=>({id,hp:siegeHp[type]}));
  if(ally!=null)troops.push({id:ally,hp:30});
  return {id,type,troops,start:troops.length,x:side?557:83,morale:100,attack:.3+type*.17,
    stun:0,back:0,flash:0,hit:0,fled:false};
}
function siegeLaunch(h){
  const b=h.battle;
  if(siegeBudget(b)<0||!hollowPay(h,b.gear.map(v=>v?4:0)))return;
  if(b.ally!=null)h.clans[b.ally].guards--;
  b.phase='fight';
  siegeWarmOrders();
  b.time=0;b.power=55;b.fx=null;
  // Each living front gets a turn before the defenders repeat a strike.
  b.volley={next:6,queue:[],lane:null};
  b.lines=b.picks.map((k,i)=>[siegeCompany(b.leader,k,0,b.ally),siegeCompany(hollowClans[b.leader].rival,b.foes[i],1,null)]);
  hollowChoiceDelay=.35;
}
function siegeHurt(c,damage,fear){
  if(c.fled)return;
  c.hit=.16;
  while(damage>0&&c.troops.length){
    const u=c.troops[0], hit=Math.min(u.hp,damage);
    u.hp-=hit;damage-=hit;
    if(u.hp<=0){c.troops.shift();fear+=13;}
  }
  c.morale=Math.max(0,c.morale-fear);
  if(!c.troops.length||!c.morale)c.fled=true;
}
const siegeOrders=['Charge','Cri sacré','Repli'];
const siegePrices=[65,40,30];
function siegeOrder(b,k){
  const [ours,enemy]=b.lines[b.lane];
  if(b.power<siegePrices[k]||ours.fled||enemy.fled||b.fx)return;
  b.power-=siegePrices[k];
  const v=b.volley;
  if(v.lane===b.lane&&!v.landed&&(k===0||k===(v.physical?2:1))){
    v.blocked=true;
  }
  b.fx={lane:b.lane,k,age:0};
  if(k!==0)siegeOrderSound(k===1?'cri':'repli');
  if(k===1){
    // The sound and wave can outlast the normal order cooldown.
    b.cry={start:b.time,lane:b.lane,x:Math.max(23,ours.x-10*ours.troops.length-25)};
    ours.morale=Math.min(100,ours.morale+27);
    ours.stun=0;ours.rally=3.5;
  }
  if(k===2){
    ours.back=2.2;
    ours.retreatAt=b.time;
    ours.trap=Math.max(90,ours.x-16);
  }
}
function siegeVolley(b){
  const v=b.volley;
  if(v.landed)return;
  if(v.lane==null){
    if(b.time<v.next)return;
    const active=b.lines.map((_,i)=>i).filter(i=>!b.lines[i].some(c=>c.fled));
    if(!active.length)return;
    v.queue=v.queue.filter(i=>active.includes(i));
    if(!v.queue.length)v.queue=active;
    v.lane=v.queue.splice(Math.floor(Math.random()*v.queue.length),1)[0];
    v.impact=b.time+3.4;
    v.physical=Math.random()<[.66,.34,.58,.42][b.leader];
    v.blocked=false;
  }
  const [ours,enemy]=b.lines[v.lane];
  if(ours.fled||enemy.fled){v.lane=null;v.next=b.time+1;return;}
  if(b.time<v.impact)return;
  v.landed=true;
  if(v.blocked)return;
  v.targetX=ours.x-24;
  v.elapsed=0;
  const cue=[['entraves','fleches'],['terreur','eboulement'],['pollen','ronces'],['eclat','javelots']];
  siegeOrderSound(cue[enemy.id][Number(v.physical)]);
  if(v.physical&&b.leader===0)b.shake=Math.max(b.shake||0,.29);
  if(v.physical){
    siegeHurt(ours,33,13);
    ours.stun=1;
  }else{
    siegeHurt(ours,18,16);
    ours.stun=4.2;
  }
}
function siegeStep(b,dt){
  b.time+=dt;
  if(b.cry&&b.time-b.cry.start>2.45)delete b.cry;
  const v=b.volley;
  if(v.landed&&b.time>v.impact+.8){
    v.landed=false;v.lane=null;v.next=v.impact+2.6;
  }
  siegeVolley(b);
  b.power=Math.min(100,b.power+dt*5.2);
  if(b.fx){
    const f=b.fx;
    f.age+=dt;
    if(f.k===0&&f.age>=.48&&f.age-dt<.48){
      const enemy=b.lines[f.lane][1];
      // Keep the front rank visible through the hit, even on a killing blow.
      b.impact={lane:f.lane,x:enemy.x,age:0,roster:enemy.troops.map(u=>u.id)};
      b.shake=.38;
      siegeOrderSound('impact');
      haptic([100,32,55]);
      siegeHurt(enemy,29,18);
      b.impact.lost=b.impact.roster.length-enemy.troops.length;
      enemy.x=Math.min(550,enemy.x+50);enemy.stun=2;delete enemy.netAt;
    }
    if(f.age>1.1)b.fx=null;
  }
  for(const [i,pair] of b.lines.entries()){
    if(pair.some(c=>c.fled)){
      for(const [s,c] of pair.entries())if(c.fled)c.x+=(s?1:-1)*dt*78;
      continue;
    }
    const [a,e]=pair;
    if(b.gear[1]&&!a.web&&e.x<410){
      a.web=true;e.stun=3.5;a.snareAt=e.netAt=b.time;siegeHurt(e,4,8);
    }
    if(a.trap!=null&&e.x<=a.trap+34){
      e.snagX=a.trap;e.snagAt=b.time;
      delete a.trap;e.stun=2;a.snareAt=e.netAt=b.time;siegeHurt(e,6,6);
    }
    const gap=e.x-a.x, hits=[];
    for(const [s,c] of pair.entries()){
      const other=pair[1-s], k=c.type;
      for(const key of ['hit','flash','back','stun','rally'])if(c[key]>0)c[key]=Math.max(0,c[key]-dt);
      if(c.stun||c.fled)continue;
      if(c.netAt!=null)delete c.netAt;
      if(c.back){c.x=Math.max(82,c.x-dt*(siegeRetreat[c.id]));continue;}
      const reach=k===1&&!(s&&a.trap!=null)?150:49;
      if(gap>reach){
        c.x+=(s?-1:1)*dt*[36,26,22][k]*[1.22,.84,.91,1.3][c.id];
        continue;
      }
      c.attack-=dt;
      if(c.attack>0)continue;
      c.attack=(1.18+.08*k+.04*i)*[.89,1.12,1.04,.98][c.id];
      c.flash=.34;
      // Rush closes on slingers, piercing shots beat plate, plate stops rush.
      const matchup=(other.type-k+3)%3;
      const flanks=b.lines.filter(line=>line[1-s].fled&&!line[s].fled).length;
      let damage=(3.45+2.35*c.troops.length/c.start)*(matchup===1?1.15:matchup===2?.88:1);
      damage*=1+flanks*.16+(c.rally>0?.55:0);
      if(k===1&&gap<60)damage*=.84;
      if(s===1)damage*=b.gear[0]?.98:1.10;
      // Silk skirmishers attack often and excel at range. Miners hit hard in close quarters.
      if(c.id===1)damage*=gap<=60?1.19:.94;
      else if(c.id===0)damage*=gap<=60?.93:1.08;
      else if(c.id===2)damage*=gap<=60?.83:1.21;
      else damage*=b.time<15?1.34:b.time<26?1:.86;
      hits.push([other,damage,damage*.35+flanks*.6]);
      if(k===1&&c.id===0&&gap>65){other.stun=.2;delete other.netAt;}
    }
    for(const hit of hits){
      if(hit[0]===a&&b.gear[0])a.armorAt=b.time;
      siegeHurt(...hit);
    }
    // Pollen sustains a living group, never revives a routed one.
    for(const c of pair)if(c.id===2&&!c.fled&&c.morale<78&&b.time>=(c.bloomAt??0)){
      c.bloomAt=b.time+10;
      c.troops[0].hp+=6;
      c.morale=Math.min(100,c.morale+6);
      c.healAt=b.time;
    }
    if(b.gear[2]&&!a.healed&&!a.fled&&a.morale<55){
      a.healed=true;a.healAt=b.time;a.morale+=14;
      a.troops[0].hp+=8;
    }
  }
  const score=[0,1].map(s=>b.lines.filter(line=>line[1-s].fled&&!line[s].fled).length);
  if(Math.max(...score)>=2||b.time>=60||b.lines.every(line=>line.some(c=>c.fled))){
    b.won=score[0]>=2;
    b.score=score;
    b.losses=b.lines.reduce((n,[a])=>n+a.start-a.troops.length,0);
    b.phase='result';
  }
}
function siegeFinish(h,mercy){
  const b=h.battle, from=b.leader, to=hollowClans[from].rival;
  delete h.battle;
  hollowJourney(h,b.won?to:from,2);
  if(b.losses>=7||!b.won)h.clans[from].woundedUntil=h.day+3;
  if(b.won){
    h.here=to;
    if(h.report?.id===from||h.report?.id===to)h.report=null;
    if(from<2)caravanSettle(h,'siege',from);
    else nightSettle(h,from===2?'blackout':'annex');
    if(mercy)h.clans[to].mercyUntil=h.day+4;
    else{
      h.stores[hollowClans[to].resource]+=6;
      h.clans[to].woundedUntil=h.day+4;
    }
  }else{
    h.note='Assaut repoussé. Défense −1 pendant 3 jours.';
    h.page='camp';
  }
  hollowChoiceDelay=.4;
}

function siegeFrame(h,dt,ui){
  const {g,box,line,text,button,villager,icon,glow,oval,grub,ink,paper,jade,red,gold,muted}=ui;
  const b=h.battle,l=b.leader,r=hollowClans[l].rival,own=hollowClans[l],foe=hollowClans[r];
  const center=(s,x,y,w,c=paper,size=15)=>text(s,x,y,size,c,'center',w);
  const tab=(x,y,w,height,label,action,color,on=false)=>{
    if(on)box(x-2,y-2,w+4,height+6,color);
    button(x,y,w,label,action,color,height);
    if(on)box(x+4,y+height-5,w-8,3,color);
  };
  function fighter(x,y,id,k,face,scale=1,swing=0,armored=false,salute=0,run=0,stride=0){
    g.save();g.translate(Math.round(x),Math.round(y));g.scale(scale*face,scale);
    if(run){
      // Plant alternating boots and lean the upper body into the sprint.
      for(const side of [-1,1]){
        const dx=side*stride*6*run,dy=-Math.max(0,-side*stride)*3;
        line(0,-6,dx,dy,ink,3);
        box(dx-1,dy-1,5,2,ink);box(dx,dy-1,3,1,'#ac7654');
      }
      g.rotate(.22*run);
    }
    villager(0,0,1,id,1);
    const tint=hollowClans[id].color;
    box(-6,-9,12,2,ink);box(-5,-9,10,1,tint);
    if(armored){
      // Layered breastplate and a raised brass pauldron over the clan colours.
      box(-6,-11,12,9,ink);
      box(-5,-10,10,7,'#845034');
      for(let j=0;j<3;j++){
        box(-4,-10+2*j,8,1,j===0?'#fff5b4':'#ffb945');
        box(-1,-10+2*j,2,1,paper);
      }
      box(-10,-13,9,7,ink);box(-9,-14,7,2,ink);
      box(-9,-12,7,5,'#bc6b29');box(-8,-13,5,4,gold);
      box(-8,-13,4,1,'#fffae4');box(-9,-12,2,2,paper);
      box(-9,-8,7,1,'#ffe684');box(-1,-6,3,3,tint);
    }
    if(salute){
      const hand=5+salute*5, height=-9-salute*(k===2?14:12);
      line(4,-9,hand,height,ink,5);
      line(4,-9,hand,height,tint,3);
      box(hand-2,height-1,4,4,paper);
      g.translate(hand,height);
      g.rotate(swing*(1-salute)-salute*[1.16,.33,.32][k]);
      glow(8,-2,14*salute,'#ffdb68cc');
    }else{
      g.translate(5,-9);g.rotate(swing);
    }
    if(id===2&&k===0){
      line(-2,3,12,-5,'#855336',3);line(10,-6,16,-4,paper,3);line(16,-4,12,4,gold,2);
    }else if(id===2&&k===1){
      line(1,6,6,-6,'#93b755',3);box(2,-9,9,7,'#b46632');box(4,-11,5,9,gold);box(5,-9,3,4,paper);
    }else if(id===3&&k<2){
      line(-5,3,14,-4,ink,4);line(-5,3,14,-4,'#bc8ad4',2);
      line(10,-2,18,-6,paper,3);box(13,-6,3,3,tint);
      if(!k)line(3,3,12,-1,paper,2);
    }else if(k===2){
      box(-2,-6,9,15,ink);box(-1,-5,7,12,tint);box(0,-4,5,10,'#4c3643');
      box(1,-2,3,5,gold);box(7,-4,1,7,paper);
      if(id===2){box(0,-5,2,12,'#72ad57');box(4,-4,2,10,'#98c958');}
      if(id===3){box(1,-9,4,3,tint);box(2,-8,2,13,paper);}
    }else if(k===1){
      line(0,-8,5,-4,tint,2);line(5,-4,5,4,tint,2);line(5,4,0,8,tint,2);
      line(0,-8,-2,0,paper,1);line(0,8,-2,0,paper,1);box(-3,0,14,1,gold);
    }else{
      box(-2,-1,18,3,ink);box(-2,0,17,1,'#da9a5c');
      box(12,-2,4,5,tint);box(16,-1,3,3,paper);
      if(id===1)box(12,-5,3,11,paper);
    }
    g.restore();
  }
  function nightVolley(v,t,x,source,floor){
    const p=silkClamp(t+.42,0,1);
    g.globalAlpha=1-smoothHull((t-.52)/.28);
    if(r===2&&v.physical){
      for(let j=0;j<12;j++){
        const u=x-74+j*13,h=(17+j*11%28)*smoothHull((t+.18-j%4*.055)/.23);
        const dx=8*Math.sin(j*13),y=floor+5-h;
        box(u-4,floor+3,10,3,'#20192d');
        if(!h)continue;
        line(u,floor+7,u+dx,y,ink,9);line(u,floor+6,u+dx,y,'#598140',6);
        line(u+2,floor+4,u+dx,y,'#c7df63',2);
        for(const side of [-1,1])line(u+dx*.6,y+h*.45,u+dx+side*7,y+h*.22,gold,2);
        box(u+dx-1,y-3,3,5,paper);
      }
    }else if(r===2){
      for(let j=0;j<76;j++){
        const f=(t+3.4+j*.139)%1;
        const u=x+Math.sin(j*31)*74+(source-x)*(1-p)*(1-f);
        const y=floor+4-44*f;
        const size=j%3===0?4:2;
        if(j%5===0)glow(u,y,10,'#ffb32a9a');
        box(u,y,size,size,j%2?'#ffe664':'#fff4bf');
      }
    }else if(v.physical){
      for(let j=0;j<11;j++){
        const d=t-(j*7%11)*.043,u=x-70+j*14;
        const height=Math.max(0,-d)*155;
        const tx=u+height*1.52,ty=floor+5-height-j%3*3;
        line(tx,ty,tx+42,ty-28,ink,5);
        line(tx,ty,tx+42,ty-28,'#cc8dff',2);
        line(tx,ty,tx+10,ty-7,paper,4);
        line(tx+34,ty-23,tx+44,ty-22,'#954dc5',4);
        if(d>0&&d<.18)glow(u,floor,17,'#ffe8ff');
      }
    }else{
      const width=3+28*Math.exp(-Math.abs(t)*7);
      const tx=x+Math.sin(t*7)*40*(1-p);
      const sy=floor-26;
      glow(source,sy,19+width,'#d58cffdd');
      for(let k=-3;k<=3;k++){
        line(source,sy,tx,floor-16+k*width*.55,k===0?paper:'#c587ff8a',k===0?3:2);
      }
      glow(tx,floor-15,24+width,'#e5b7ffcc');
      if(t>=0)for(let j=0;j<13;j++){
        const angle=j*2.4;
        line(x,floor-14,x+Math.cos(angle)*104*t,floor-14+Math.sin(angle)*87*t,paper,2);
      }
    }
  }
  function volleyArt(v,a,e,floor){
    // Keep falling objects and dust inside the threatened lane, below its gauges.
    const t=v.landed?v.elapsed:b.time-v.impact,x=v.landed?v.targetX:a.x-24;
    const pulse=.5+.5*Math.sin(t*13);
    g.save();
    g.beginPath();g.rect(0,floor-41,640,52);g.clip();
    box(6,floor+7,628,2,red);
    glow(x,floor-7,54+pulse*10,'#ff43286b');
    if(t<0){
      g.globalAlpha=.42+.42*pulse;
      oval(x,floor+2,74,6,'#ef4e36');
      oval(x,floor+1,69,4,'#4e1723');
      g.globalAlpha=1;
    }
    if(r>=2){
      nightVolley(v,t,x,e.x,floor);
    }else if(v.physical){
      // Every projectile has a fixed landing point and its own arrival time.
      const count=r?6:34;
      for(let j=0;j<count;j++){
        const u=x+(r?(j-2.5)*27:(j*59%161)-80);
        const ground=floor+5-j*7%10;
        const age=t-(r?(j*5%6)*.077:(j*13%34)*.015);
        if(age<(r?-.54:-.34))continue;
        if(age<0&&r){
          const p=Math.max(0,1+age/.54);
          const height=53*(1-p*p);
          const size=14+j%3*3;
          oval(u,ground,size*p,4,'#160d20b0');
          g.save();
          g.translate(u+height*.18,ground-height-size*.62);
          g.rotate(age*(j%2?4:-5)+j);
          g.scale(size/12,size/12);
          g.beginPath();g.moveTo(-12,-4);
          for(const [dx,dy] of [[-5,-12],[6,-10],[12,-3],[10,7],[1,11],[-9,9]])g.lineTo(dx,dy);
          g.closePath();g.fillStyle='#704342';g.fill();g.strokeStyle=ink;g.lineWidth=2;g.stroke();g.clip();
          box(-12,-11,15,12,'#b76747');box(-9,-10,11,5,'#ffad69');
          box(3,-9,6,5,'#d98753');box(-6,2,9,5,'#975044');
          line(-11,7,-1,0,ink,2);line(-1,0,0,-6,ink,2);
          g.restore();
        }
        if(!r){
          const h=Math.max(0,-age)*232;
          const dx=.62+.15*Math.sin(j*23)+.1*Math.sin(age*52)*Math.exp(-Math.abs(age)*14);
          const ax=u+h*dx,ay=ground-h,shaft=15+j*7%11;
          g.globalAlpha=1-smoothHull((t-.52)/.28);
          line(ax,ay,ax+dx*shaft,ay-shaft,ink,4);
          line(ax,ay,ax+dx*shaft,ay-shaft,paper,1.5);
          line(ax+dx*(shaft-4),ay-shaft+4,ax+dx*shaft,ay-shaft,jade,4);
          box(ax-1,ay-2,4,4,'#afc9df');
          g.globalAlpha=1;
        }
        if(age<0)continue;
        const f=age/(r?.54:.24);
        if(f>=1)continue;
        g.globalAlpha=1-f;
        if(r){
          glow(u,ground-6,32,'#ffad56dd');
          for(const side of [-1,1]){
            const dx=u+side*(7+f*26),dy=ground-7-46*f*(1-f);
            box(dx-7,dy,14,9,ink);box(dx-6,dy+1,12,6,'#945648');box(dx-4,dy,9,3,'#ea995c');
          }
          for(let n=0;n<6;n++){
            const cx=u+Math.sin(j+n*9)*f*35,cy=ground-f*(8+3*n);
            const w=6+Math.floor(f*9);
            box(cx-w,cy-w/2,w*2,w,'#ba6e47');box(cx-w*.65,cy-w*.7,w,4,'#ffd397');
          }
        }
        for(let n=0;n<(r?9:3);n++){
          const sx=u+Math.cos(j+n*11)*f*(r?42:16),sy=ground-4*f*(1-f)*(r?14+n*3:4+n*4);
          box(sx,sy,r?6:3,r?5:2,n%2?'#704345':paper);
        }
        g.globalAlpha=1;
      }
    }else{
      const source=e.x+15;
      const tint=r?'#ff7856':'#85fff1';
      glow(source,floor-16,24+pulse*14,tint+'99');
      for(let j=0;j<4;j++){
        const f=(t+3.4-j*.22)%1;
        if(f<0||t>0)continue;
        const u=source+(x-source)*f;
        g.globalAlpha=Math.sin(f*Math.PI);
        if(r){
          g.beginPath();g.ellipse(u,floor-14,4+f*10,8+f*20,0,0,Math.PI*2);
          g.strokeStyle=tint;g.lineWidth=3;g.stroke();
        }else{
          for(let n=0;n<3;n++)line(source,floor-20+n*6,u,floor-13+Math.sin(f*9+n*2)*20,tint,1.5);
        }
      }
      g.globalAlpha=1;
      if(t>=0){
        if(!r)wrappedNet({...a,x:x+24-10*(a.troops.length-1),snagAt:null,netAt:b.time-t,stun:.8-t},floor);
        else for(let j=0;j<4;j++){
          const f=silkClamp((t-j*.09)/.51,0,1);
          g.globalAlpha=1-f;
          g.beginPath();g.ellipse(x,floor-14,10+f*108,7+f*32,0,0,Math.PI*2);
          g.strokeStyle=j%2?paper:tint;g.lineWidth=4;g.stroke();
        }
      }
    }
    g.restore();
  }

  function chargeDust(hit,floor,foreground){
    const t=hit.age;
    g.save();
    g.beginPath();g.rect(0,floor-43,640,54);g.clip();
    // Fast sand at the front, slower clouds billowing up from the point of contact.
    for(let j=0;j<(foreground?15:30);j++){
      const n=j+(foreground?31:0),p=(t-(n%6)*.022)/(foreground?.76:1.04);
      if(p<0||p>=1)continue;
      const spread=1-(1-p)**3;
      const x=hit.x+spread*(31+Math.sin(n*37)*99)+p*36;
      const y=floor+3-spread*(foreground?4+n%6:6+n*13%27);
      const w=Math.round((7+n%9)*(1+p*.8)*Math.min(1,p*12));
      const h=Math.round(w*(foreground?.42:.72));
      g.globalAlpha=(foreground?.78:.93)*(1-smoothHull((p-.25)/.75));
      box(x-w,y-h*.6,2*w,h*1.5,'#8e5142');
      box(x-w*.86,y-h,1.72*w,h*1.35,'#d38753');
      box(x-w*.62,y-h-2,1.24*w,h*.75,'#ffc980');
      box(x-w*.34,y-h-3,w*.68,2,'#ffecaf');
    }
    if(foreground){
      for(let j=0;j<35;j++){
        const f=t/(.34+.055*(j%8));
        if(f>=1)continue;
        g.globalAlpha=1-f*f;
        const x=hit.x+f*(62+130*Math.sin(j*13));
        const y=floor-4*f*(1-f)*(14+j*7%38);
        box(x,y,2+j%5,2+j%3,j%3?paper:'#5f3440');
      }
      if(t<.18){
        g.globalAlpha=1-t/.18;
        glow(hit.x,floor-14,56,'#fff6b8');
        for(let j=0;j<13;j++){
          const a=j*2.4,r=22+230*t;
          line(hit.x,floor-14,hit.x+Math.cos(a)*r,floor-14+Math.sin(a)*r*.62,paper,3);
        }
      }
    }
    g.restore();
  }
  function thrownSoldiers(hit,c,floor){
    for(let j=hit.roster.length-1;j>=0;j--){
      const survivor=j-hit.lost,elapsed=hit.age-j*.012;
      const flight=.4+.041*(j%4);
      const p=Math.max(0,Math.min(1,elapsed/flight));
      const arc=4*p*(1-p),bounce=Math.sin(Math.PI*silkClamp((elapsed-flight)/.12,0,1));
      const start=hit.x+Math.floor(j/2)*21+j%2*10;
      const end=survivor<0?hit.x+32+j*5:c.x+Math.floor(survivor/2)*21+survivor%2*10;
      const x=start+(end-start)*(1-(1-p)**2)+arc*(5+j*8);
      const base=floor-8*((j%2)*(1-p)+(Math.max(0,survivor)%2)*p);
      g.save();
      if(survivor<0)g.globalAlpha=1-smoothHull((p-.5)*2);
      oval(x,base,10-5*arc,2,'#160d22a0');
      g.translate(x,base-12-arc*(12+j%2*4)-bounce*4);
      g.rotate(arc*(.78+j%3*.36)-bounce*.15);
      fighter(0,12,hit.roster[j],c.type,c.fled&&p>.7?1:-1,c.type===2?1.24:1,-arc*.9);
      g.restore();
    }
  }
  function retreatDust(x,y,age,index){
    // Reconstruct each footfall from the runner's speed, without storing particles.
    const speed=siegeRetreat[l];
    for(let n=0;n<4;n++){
      const phase=(age*4+index*.37-n+4)%4/4;
      if(phase>age||phase>.76)continue;
      const u=x+phase*(speed+12)+4;
      const v=y-(13+n*3)*phase-3*Math.sin(phase*4+n);
      const size=4+Math.floor(phase*10);
      g.globalAlpha=(.76-phase)*.96;
      box(u-size,v,size*2,Math.ceil(size*.7),'#d99660');
      box(u-size*.6,v-3,size,5,'#ffce87');
      box(u-size*.3,v-4,size*.6,2,'#ffdfac');
      box(u+4,v-14*phase,2,2,paper);
    }
    g.globalAlpha=1;
  }
  function laySnare(a,floor){
    const age=b.time-a.retreatAt,x=Math.round(a.trap),y=floor+5;
    const spread=smoothHull((age-.08)/.48);
    const left=x+14-20*spread,right=x+14+20*spread;
    if(age<.58){
      // The lead soldier tosses the weighted end as the last spool unwinds.
      const hand=a.x+6;
      line(hand,floor-10,left,y-4,jade,1.5);
      const h=y-4-17*Math.sin(spread*Math.PI);
      line(left,y-4,right,h,paper,1);
      box(right-3,h-3,7,7,ink);box(right-2,h-2,5,5,gold);
    }
    glow(x+14,y-3,24,'#47ffce44');
    box(left,y-8,right-left,10,'#082731cf');
    for(let n=0;n<5;n++){
      const u=left+8*n*spread;
      line(u,y,u+8*spread,y-7,jade,1.5);
      line(u,y-7,u+8*spread,y,'#baffef',1.5);
    }
    for(const u of [left,right]){
      box(u-3,y-10,6,13,ink);box(u-1,y-9,2,10,'#b06a37');
      box(u-2,y-9,4,4,gold);box(u-2,y-9,3,1,paper);
    }
    const glint=(age*.83)%1;
    if(glint<.65)box(left+(right-left)*glint/.65,y-4,3,3,paper);
  }
  function wrappedNet(c,floor){
    const age=b.time-c.netAt;
    const rise=Math.min(1,age/.22,c.stun/.25);
    const snap=c.snagAt===c.netAt?1-smoothHull(age/.22):0;
    const x=Math.round(c.x)-13-27*snap,w=26+(c.troops.length-1)*10;
    if(snap)glow(c.snagX+14,floor,30*snap,'#baffebce');
    const base=floor+3,top=base-Math.round((36+Math.sin(age*12)*2)*rise);
    g.save();
    g.beginPath();
    g.moveTo(x,base);g.lineTo(x+8,top+5);g.lineTo(x+w/2,top);
    g.lineTo(x+w-8,top+5);g.lineTo(x+w,base);g.closePath();
    g.fillStyle='#09464842';g.fill();
    g.strokeStyle=ink;g.lineWidth=4;g.stroke();
    g.strokeStyle=jade;g.lineWidth=2;g.stroke();g.clip();
    for(let j=-36;j<w+40;j+=14){
      line(x+j,base,x+j+40,base-40,'#b9fff0',1.4);
      line(x+j,base,x+j-40,base-40,'#59d9ce',1.4);
    }
    g.restore();
    for(const u of [x,x+w,x+Math.floor(w/2)]){
      const y=u===x||u===x+w?base:top;
      box(u-3,y-3,7,6,ink);box(u-2,y-2,5,4,gold);box(u-1,y-2,3,1,paper);
    }
  }
  function healing(c,floor,face){
    const age=b.time-c.healAt;
    if(age>=1.55)return;
    const width=18+10*c.troops.length;
    g.save();
    g.globalAlpha=Math.min(1,(1.55-age)*2);
    glow(c.x,floor-12,31,'#4aff75cf');
    glow(c.x-face*width/2,floor-10,width/2,'#24ff8377');
    for(let j=0;j<24;j++){
      const f=(age-(j%8)*.075)/.95;
      if(f<0||f>1)continue;
      const x=c.x+face*(8-j*29%width)+4*Math.sin(j+f*6);
      const y=floor-3-f*(26+j%15);
      if(j%3===0){
        box(x-1,y-4,3,9,'#52ff92');box(x-4,y-1,9,3,'#52ff92');
        box(x-1,y-1,3,3,'#edffdb');
      }else box(x,y,3,3,j%2?'#7aff72':'#cdfd9e');
    }
    g.restore();
  }
  box(0,0,640,396,ink);
  if(b.phase==='plan'){
    const remaining=siegeBudget(b);
    center(own.name,100,20,180,own.color,18);
    center('Budget  '+(9-remaining)+' / 9',320,20,200,remaining<0?red:gold,17);
    center(foe.name,540,20,180,foe.color,18);
    const traits=['Agiles · fragiles au contact','Lents · puissants au contact','Soins · fragiles au contact','Embuscade · souffle court'];
    center(traits[l],163,46,305,own.color,14);
    center(traits[r],477,46,305,foe.color,14);
    for(let i=0;i<3;i++){
      const y=63+53*i;
      box(8,y,624,49,i%2?'#241e33':'#201c2b');
      center(siegeFronts[i],46,y+24,72,muted);
      const k=b.picks[i], enemy=b.foes[i];
      fighter(228,y+39,l,k,1,1.26,0,b.gear[0]);
      fighter(405,y+39,r,enemy,-1,1.26);
      center(siegeTypes[k]+' · '+siegeCost[k],152,y+35,118,gold,13);
      center(siegeRanks[l][k],152,y+14,122,own.color,16);
      center('vs',320,y+24,42,muted);
      center(siegeRanks[r][enemy],526,y+14,166,foe.color,16);
      center(siegeTypes[enemy],526,y+35,156,paper,13);
      const cycle=()=>b.picks[i]=(k+1)%3;
      button(263,y+5,37,'›',cycle,own.color,37);
      hollowButtons.push({x:8,y,w:253,h:49,action:cycle});
    }
    const allies=[0,1,2,3].filter(id=>id!==l&&id!==r&&hollowActive(h.clans[id])&&h.clans[id].guards>0);
    const choices=[null,...allies];
    const aid=b.ally==null?'Renforts':hollowClans[b.ally].chief;
    const risk=b.ally===(l+2)%4;
    for(let k=0;k<3;k++){
      const ok=h.stores[k]>=4;
      tab(12+k*155,232,146,38,['Armure','Filets','Soins'][k]+' · 4',()=>{if(ok)b.gear[k]=!b.gear[k];},ok?(b.gear[k]?jade:paper):'#877b8a',b.gear[k]);
      icon(k,29+k*155,251,1.6);
      center('Stock '+h.stores[k],85+155*k,288,142,ok?muted:red,13);
    }
    tab(477,232,151,38,aid,()=>b.ally=choices[(choices.indexOf(b.ally)+1)%choices.length],allies.length?gold:muted,b.ally!=null);
    center(allies.length?'−1 garde allié':'Aucun garde',553,288,148,muted,13);
    center(remaining<0?'Budget dépassé. Change tes groupes à gauche.':risk?'Un renfort par ligne. Ton allié se retournera contre toi en cas de victoire.':b.ally!=null?'Un renfort par ligne. La tribu perd un garde.':'Change tes groupes à gauche. Remporte deux lignes sur trois.',320,319,610,remaining<0||risk?red:paper);
    button(12,343,186,'Renoncer',()=>{delete h.battle;hollowCouncil(h);},muted);
    button(211,343,417,remaining<0?'Budget dépassé':'Lancer l’assaut · 2 jours',()=>siegeLaunch(h),remaining<0?red:jade);
    return;
  }
  // Advance existing effects only. A new hit must render at age zero.
  if(b.impact){
    b.impact.age+=dt;
    if(b.impact.age>1.18)delete b.impact;
  }
  if(b.phase==='fight'){
    const before=b.time, warned=b.volley.impact;
    b.accum=(b.accum||0)+dt;
    while(b.accum>=.025&&b.phase==='fight'){
      siegeStep(b,.025);
      b.accum-=.025;
    }
    // Merge simultaneous triggers across the three fronts, even on slow frames.
    if(b.lines.some(([a])=>a.snareAt>before))siegeGearSound('net');
    if(b.lines.some(pair=>pair.some(c=>c.healAt>before)))siegeGearSound('heal');
    const armoredHit=b.lines.some(([a])=>a.armorAt>before);
    if(armoredHit)siegeGearSound('armor');
    if(b.volley.impact!==warned)siegeWarning(b.volley.physical);
    if(b.phase==='result'){
      hollowChoiceDelay=.8;
      if(b.won)rearVictory('oeil');
      write();
    }else if(!armoredHit&&Math.floor(before*4)!==Math.floor(b.time*4)&&b.lines.some(pair=>pair.some(c=>c.flash>.09&&!c.fled)))siegeClash();
  }
  // Shake the battlefield, keeping the orders and touch targets fixed.
  g.save();
  if(b.shake>0){
    const t=.38-b.shake,amplitude=9*(b.shake/.38)**2;
    g.translate(Math.round(amplitude*Math.cos(105*t)),Math.round(amplitude*.7*Math.sin(138*t)));
    b.shake=Math.max(0,b.shake-dt);
  }
  // The siege takes place in the defender's territory.
  g.save();g.translate(0,-24);hollowTerritory(g,r,worldClock,-1,r===3);g.restore();
  box(0,34,640,262,'#120f20a0');
  center(own.name,118,17,210,own.color,18);
  center(Math.ceil(60-b.time)+' s',320,17,114,paper,17);
  center(foe.name,522,17,210,foe.color,18);
  const v=b.volley;
  if(v.landed)v.elapsed=b.phase==='result'?v.elapsed+dt:b.time-v.impact;
  for(const [i,pair] of b.lines.entries()){
    const y=39+i*85, selected=b.lane===i;
    const floor=y+68;
    box(0,y+43,640,37,['#34243cee','#422b39','#4e3037'][i]);
    box(0,y+43,640,2,'#ac615d');
    for(let j=0;j<70;j++)box((j*113+i*27)%640,y+47+j*13%31,2+j%7,2,j%2?'#704449':'#241d31');
    for(const side of [0,1]){
      const x=side?618:21,dir=side?-1:1,color=side?foe.color:own.color;
      box(x-1,y+30,3,40,ink);box(x,y+30,1,39,gold);
      for(let j=1;j<=20;j++){
        const dy=Math.round(2*Math.sin(j*.33+b.time*4));
        box(x+j*dir,y+32+dy,1,14-Math.floor(j/4),ink);
        box(x+j*dir,y+33+dy,1,11-Math.floor(j/4),color);
      }
    }
    if(selected){box(0,y,4,80,gold);box(636,y,4,80,gold);box(0,y+78,640,2,gold);}
    const [a,e]=pair;
    const hit=b.impact?.lane===i?b.impact:null;
    const cry=b.phase==='fight'&&b.cry?.lane===i?b.cry:null;
    const age=cry?b.time-cry.start:0;
    const speed=460;
    const wave=cry?cry.x+(age-.28)*speed:0;
    if(cry&&age<1.1){
      const rise=smoothHull(age/.27)*(1-smoothHull((age-.76)/.34));
      g.save();
      g.globalAlpha=smoothHull(age/.09)*(1-smoothHull((age-.91)/.19));
      oval(cry.x-30,floor+3,47,5,'#100d2090');
      grub(cry.x+18*(1-rise),floor+6,.85,rise);
      g.restore();
    }
    if(b.gear[1]&&!a.web){
      const x=410;
      for(let j=-2;j<3;j++){line(x+6*j-5,floor-7,x+6*j+5,floor+5,jade,1);line(x+6*j+5,floor-7,x+6*j-5,floor+5,jade,1);}
    }
    for(const [s,c] of pair.entries()){
      const face=s?-1:1, id=s?r:l, tint=hollowClans[id].color;
      const active=!pair.some(q=>q.fled);
      const move=c.fled||c.back||active&&!c.stun&&e.x-a.x>(c.type===1?150:49);
      const cx=Math.round(c.x), flash=active?c.flash/.34:0;
      const base=s?427:13;
      box(base,y+3,200,19,'#110f20d9');
      center(c.fled?(c.troops.length?'En fuite':'Vaincus'):siegeRanks[id][c.type]+' ×'+c.troops.length,base+100,y+12,190,c.fled?red:tint,14);
      box(base,y+23,200,5,ink);
      box(base,y+23,Math.round(c.morale*2),5,c.morale<32?red:tint);
      if(s&&hit&&hit.age<.72)continue;
      if(c.rally>0)glow(cx,floor-14,38,'#ffdb5977');
      const caught=b.phase==='fight'&&active&&c.stun>0&&c.netAt!=null;
      for(let j=c.troops.length-1;j>=0;j--){
        const u=c.troops[j], x=cx-face*(Math.floor(j/2)*21+j%2*10);
        const ground=floor-j%2*8;
        oval(x,ground,11,3,'#100d20a0');
        const retreat=!s&&active&&c.back>0&&b.phase==='fight';
        const age=retreat?b.time-c.retreatAt:0;
        const turn=retreat?smoothHull((age-j*.021)/.21)*smoothHull(c.back/.18):0;
        const run=c.stun?0:turn;
        const stride=Math.sin(age*17+j*1.7);
        const hop=run?Math.abs(stride)*4:move?Math.abs(Math.sin(b.time*12+j))*4:0;
        if(run>.4)retreatDust(x,ground,age,j);
        const since=(wave-x)/speed;
        const salute=cry&&!s&&!c.fled?smoothHull(since/.12)*(1-smoothHull((since-.62)/.28)):0;
        const scale=c.type===2?1.24:1;
        const feet=Math.max(ground-hop,y+30+(c.type===0?39:31)*scale*salute);
        const facing=c.fled?-face:face*(turn>.5?-1:1)*Math.max(.26,Math.abs(1-2*turn));
        fighter(x+face*(flash*13*(1-salute)-c.hit*28),feet,u.id,c.type,facing,scale,flash*.65+run*(.24*stride-.48),!s&&b.gear[0],salute,run,stride);
        if(c.stun>0&&!caught)box(x+4*Math.sin(b.time*11+j),ground-31,4,3,gold);
      }
      if(caught)wrappedNet(c,floor);
      if(b.phase==='fight'&&c.healAt!=null&&!c.fled)healing(c,floor,face);
      if(flash&&c.type!==1){
        const x=cx+face*22;
        line(x-8*face,floor-25,x+6*face,floor-16,tint,2);
        line(x+6*face,floor-16,x+9*face,floor-6,paper,2);
      }
      if(flash&&c.type===1){
        const x=pair[1-s].x+(cx-pair[1-s].x)*flash;
        if(id===2){
          const y=floor-12-Math.sin(flash*Math.PI)*21;
          glow(x,y,10,'#ffba4dcc');box(x-2,y-2,5,5,gold);
        }else line(x,floor-12,x-(id===3?25:14)*face,floor-14,tint,3);
      }
      if(c.hit>0&&active)for(let j=0;j<8;j++){
        const d=(.16-c.hit)*160;
        box(cx+d*Math.cos(4*j),floor-13-d*Math.sin(j+1),3,3,j%2?paper:gold);
      }
    }
    if(hit){
      chargeDust(hit,floor,false);
      if(hit.age<.62)grub(hit.x+(800-hit.x)*hit.age/.62,floor+5,1.08);
      if(hit.age<.72){
        thrownSoldiers(hit,e,floor);
        if(e.stun>0&&e.netAt!=null&&!e.fled)wrappedNet(e,floor);
      }
      chargeDust(hit,floor,true);
    }else if(b.phase==='fight'&&b.fx?.lane===i&&b.fx.k===0&&b.fx.age<.48){
      const p=b.fx.age/.48,x=-20+(e.x+20)*(.48*p+.52*p*p);
      for(let j=0;j<4;j++)retreatDust(x-86-j*12,floor,b.fx.age,j);
      grub(x,floor+5,1.08);
    }
    if(a.trap!=null&&!a.fled&&!e.fled)laySnare(a,floor);
    if(cry&&wave>=cry.x){
      g.save();
      g.beginPath();g.rect(0,y+26,640,54);g.clip();
      const cy=floor-16;
      for(let j=0;j<3;j++){
        const crest=wave-j*41;
        if(crest<cry.x||crest>700)continue;
        const spread=Math.min(1,(crest-cry.x)/75);
        g.globalAlpha=(1-j*.28)*Math.min(1,(crest-cry.x)/18);
        glow(crest,cy,32,'#ffd748bb');
        g.beginPath();
        g.moveTo(crest-18*spread,cy-26*spread);
        g.quadraticCurveTo(crest+18*spread,cy,crest-18*spread,cy+26*spread);
        g.strokeStyle='#ffae39aa';g.lineWidth=7;g.stroke();
        g.strokeStyle=paper;g.lineWidth=2;g.stroke();
        for(let p=0;p<11;p++){
          const x=crest-((p*43+age*90)%79);
          if(x>cry.x)box(x,cy+Math.sin(p*7+age*6)*22,2+p%5,2,p%2?gold:paper);
        }
      }
      g.restore();
    }
    const label=a.fled&&e.fled?'Disputée':a.fled?'Perdue':e.fled?'Prise':siegeFronts[i];
    box(256,y+2,128,24,selected?gold:ink);
    center(label,320,y+14,120,selected?ink:paper);
    if(v.lane===i&&(b.phase==='fight'||(v.landed&&v.elapsed<.8))){
      const left=Math.max(0,v.impact-b.time);
      const color=v.blocked?jade:red;
      const title=v.blocked?'Paré':v.landed?'Impact':siegeAttacks[r][Number(v.physical)];
      box(238,y+1,164,26,ink);
      center(title,320,y+12,152,color,15);
      box(242,y+22,Math.ceil(156*left/3.4),3,color);
      if(!v.blocked){
        volleyArt(v,a,e,floor);
      }
    }
    if(b.phase==='fight')hollowButtons.push({x:0,y,w:640,h:84,action:()=>b.lane=i});
  }
  g.restore();
  box(0,294,640,102,ink);
  if(b.phase==='result'){
    center((b.won?'Victoire':'Assaut repoussé')+'  '+b.score.join(' – ')+'    ·    '+b.losses+' pertes',320,313,610,b.won?jade:red,19);
    center(b.losses>=7||!b.won?own.name+' · défense −1 pendant 3 jours':'Ta garnison reste intacte.',320,336,615,muted,14);
    if(b.won){
      button(10,350,301,'Épargner · défense +1 / 4 j',()=>siegeFinish(h,true),jade,38);
      button(322,350,308,'Piller · +6 '+hollowResources[foe.resource]+' · déf. −1 / 4 j',()=>siegeFinish(h,false),red,38);
    }else button(110,350,420,'Battre en retraite',()=>siegeFinish(h,false),gold,38);
    return;
  }
  const done=b.lines[b.lane].some(c=>c.fled);
  icon('chenille',22,312);
  const danger=v.lane!=null&&!v.blocked&&!v.landed;
  const alert=danger?siegeFronts[v.lane]+(v.physical?' · Tir sur la position':' · Moral menacé'):'';
  center(alert||(done?'Choisis une autre ligne':'Moral des troupes · touche une ligne'),211,312,346,danger?red:done?gold:muted,14);
  box(404,306,153,11,'#483041');box(404,306,Math.floor(153*b.power/100),11,gold);
  center(Math.floor(b.power),594,312,65,gold,16);
  for(let k=0;k<3;k++){
    const ready=!done&&!b.fx&&b.power>=siegePrices[k];
    button(10+210*k,329,200,siegeOrders[k]+' · '+siegePrices[k],()=>siegeOrder(b,k),ready?gold:'#887889',36);
    center(['Interrompre et percer','Rallier les troupes','Esquiver et piéger'][k],110+210*k,381,196,muted,13);
  }
}
// Decode once per audio context. An order can also be the first gesture after loading a save.
const siegeOrderClips=new WeakMap();
const siegeLevels={impact:.87,cri:.48,repli:.74,fleches:.51,eboulement:.72,entraves:.55,terreur:.58,pollen:.59,ronces:.65,eclat:.35,javelots:.43};
function siegeWarmOrders(){
  if(!sound||!fxAudio)return;
  const a=fxAudio;
  if(!siegeOrderClips.has(a)){
    const clips={};
    for(const name of Object.keys(siegeLevels))clips[name]=
      fetch($('siege-'+name).src).then(r=>r.arrayBuffer()).then(data=>a.decodeAudioData(data))
        .catch(()=>null);
    siegeOrderClips.set(a,clips);
  }
  return siegeOrderClips.get(a);
}
async function siegeOrderSound(k){
  const clips=siegeWarmOrders();
  if(!clips)return;
  const a=fxAudio,buffer=await clips[k];
  if(!buffer||!sound||a!==fxAudio||document.hidden)return;
  const src=a.createBufferSource(),gain=a.createGain();
  src.buffer=buffer;
  gain.gain.value=siegeLevels[k];
  src.connect(gain).connect(soundOutputs.get(a)||soundOutput(a));
  src.start();
}

// One short mono sample per effect, shared by every company.
const siegeSamples=new WeakMap();
function siegeGearSound(kind){
  if(!sound||fxAudio?.state!=='running')return;
  const a=fxAudio;
  if(!siegeSamples.has(a))siegeSamples.set(a,{});
  const bank=siegeSamples.get(a);
  const clip=bank[kind]??={buffer:makeSiegeSample(a,kind),next:0};
  if(a.currentTime<clip.next)return;
  clip.next=a.currentTime+({net:.12,heal:.32,armor:.17})[kind];
  const src=a.createBufferSource();
  src.buffer=clip.buffer;
  src.playbackRate.value=kind==='heal'?1:.94+.12*Math.random();
  src.connect(soundOutputs.get(a)||soundOutput(a));
  src.start();
}
function makeSiegeSample(a,kind){
  const rate=a.sampleRate,length={armor:.32,net:.46,heal:.94}[kind];
  const buffer=a.createBuffer(1,Math.ceil(rate*length),rate),data=buffer.getChannelData(0);
  const wave=cycles=>Math.sin(2*Math.PI*cycles);
  let low=0,high=0;
  for(let j=0;j<data.length;j++){
    const t=j/rate,noise=Math.random()*2-1;
    low+=(noise-low)*.085;
    high+=(noise-high)*.46;
    const rustle=high-low;
    let sample=0;
    if(kind==='armor'){
      // A leather-backed thud with three short, inharmonic brass resonances.
      sample=.20*rustle*Math.exp(-135*t)+.078*wave(178*t)*Math.exp(-51*t);
      sample+=.04*wave(685*t)*Math.exp(-23*t)+.029*wave(1347*t)*Math.exp(-30*t)
             +.018*wave(2261*t)*Math.exp(-42*t);
    }else if(kind==='net'){
      // Silk unfurls, then three strands snap taut in quick succession.
      sample=.19*rustle*Math.sin(Math.PI*Math.min(1,t/.19))**2;
      for(let n=0;n<3;n++){
        const u=t-.11-.023*n;
        if(u>0)sample+=(.082*rustle+.043*wave((190+n*51)*u+490*u*u))*Math.exp(-20*u);
      }
    }else{
      for(let n=0;n<3;n++){
        const u=t-n*.105;
        if(u<0)continue;
        const phase=[523.25,659.26,784][n]*u;
        sample+=.065*(wave(phase)+.23*wave(phase*2.005))*(1-Math.exp(-95*u))*Math.exp(-7*u);
      }
    }
    data[j]=sample*Math.min(1,t*1200,(length-t)*45);
  }
  return buffer;
}
function siegeWarning(physical){
  if(!sound||fxAudio?.state!=='running')return;
  const a=fxAudio;
  for(const n of [0,1]){
    const t=a.currentTime+n*.17,o=a.createOscillator(),v=a.createGain();
    o.type='triangle';o.frequency.value=physical?132-n*22:220+n*55;
    v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(.065,t+.025);
    v.gain.exponentialRampToValueAtTime(.0001,t+.4);
    o.connect(v).connect(soundOutputs.get(a)||soundOutput(a));o.start(t);o.stop(t+.41);
  }
}
function siegeClash(){
  if(!sound||fxAudio?.state!=='running')return;
  const a=fxAudio,t=a.currentTime,pitch=90+Math.random()*65;
  for(const [hz,vol,duration] of [[pitch,.052,.11],[pitch*6.3,.014,.06],[pitch*11,.008,.13]]){
    const o=a.createOscillator(),v=a.createGain();
    o.type='triangle';o.frequency.setValueAtTime(hz,t);
    o.frequency.exponentialRampToValueAtTime(hz*.65,t+duration);
    v.gain.setValueAtTime(vol,t);v.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(v).connect(soundOutputs.get(a)||soundOutput(a));o.start(t);o.stop(t+duration);
  }
}
