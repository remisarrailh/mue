function boot() {
  const treeCheckpoint = location.hash === '#reveil-arbre';
  const craftCheckpoint = location.hash === '#lanterne' ? 2 : location.hash === '#hache' ? 5 : location.hash === '#corde' ? 1 : location.hash === '#pioche-amelioree' ? 6 : null;
  const workshopCheckpoint = labDemoIII() || craftCheckpoint !== null || location.hash === '#atelier' || location.hash === '#noir' || location.hash === '#terre' || location.hash === '#four' || location.hash === '#profondeurs';
  const shotgunCheckpoint = location.hash === '#fusil';
  const chapter = shotgunCheckpoint ? '#revers' : workshopCheckpoint ? '#mine' : treeCheckpoint ? '#foret' : ['#boyau', '#tribus', '#bataille', '#bataille-orso', '#bataille-silo', '#bataille-iri', '#conseil', '#oasis', '#phares', '#crise', '#pistes', '#fresque', '#naissance'].includes(location.hash) ? '#chenille' : location.hash;
  net = factoryNet();
  group = [0, 1, 2].map(build);
  group.forEach(eyeEvents);
  const resumed = shotgunCheckpoint || treeCheckpoint || workshopCheckpoint ? false : resume();
  if (resumed) {
    if (net.h.ready && net.forge) lens = { x: 480 * rooms(), z: 1 / rooms(), target: -1 };
    $('demo').hidden = !demo;
  } else if (['#machine3', '#dezoom-central', '#tuto-dezoom'].includes(chapter)) {
    group[0].test();
    step(0.02);
    group[1].test();
    step(0.02);
    $('demo').hidden = false;
  } else if (['#machine2', '#convoyeur'].includes(chapter)) {
    group[0].test();
    step(0.02);
    for (let j = 0; j < 330; j++) step(0.025);
    group[1].state.route = [false, false, false];
    $('demo').hidden = false;
  } else if (location.hash === '#eau' || location.hash === '#auto') {
    if (location.hash === '#auto') group[0].autoTest();
    else group[0].waterTest();
    $('demo').hidden = false;
    message('Démo · Cette session ne sera pas enregistrée.', 5);
  } else if (location.hash === '#tiroir') {
    $('demo').hidden = false;
    message('Démo · Cette session ne sera pas enregistrée.', 5);
  } else if (demo) {
    group[0].test();
    step(0.02);
    group[1].test();
    step(0.02);
    Object.assign(group[2].state, {
      air: 87,
      sleeve: 40 / 51,
      plugTaped: true,
      work: 5,
      cycles: 3,
      doors: 1,
      gear: 1,
      speed: 1,
      chain: 4,
    });
    net.autonomous = true;
    for (let j = 0; j < 620; j++) step(0.025);
    if (chapter === '#colonne-chute') {
      Object.assign(net.h, {
        bolted: true, lift: 1, cell: net.params[10],
        teeth: net.params[12], ready: true, valves: [true, true, true],
      });
      Object.assign(forge(), { locks: 3, power: 90 });
      lens = { x: 2400, z: 1, target: 2 };
    }
    if (chapter === '#dosage' || chapter === '#matrice') {
      Object.assign(net.h, {
        bolted: true, lift: 1, cell: net.params[10],
        teeth: net.params[12], ready: true, valves: [true, true, true],
      });
      lens = chapter === '#matrice' ? { x: 1440, z: 1, target: 1 } : { x: 480, z: 1, target: 0 };
      if (chapter === '#matrice') forge().seen = rooms();
      step(0.025);
    }
    if (
      location.hash === '#colonne' ||
      [
        '#chenille',
        '#envol',
        '#revers',
        '#mine',
        '#foret',
        '#eveil', '#ouverture',
        '#tendons',
        '#volume',
        '#oeil-3d', '#transition-3d',
        '#oeil', '#oeil-eteint',
        '#main',
        '#organes',
      ].includes(chapter)
    ) {
      Object.assign(net.h, {
        bolted: true,
        lift: 1,
        cell: 12,
        split: 0.5,
        teeth: 3,
        ready: true,
        valves: [true, true, true],
      });
      Object.assign(forge(), { bones: 12, locks: 3, steps: 15, seen: 3 });
      step(0.025);
      lens = { x: 2400, z: 1, target: 2 };
      if (
        [
          '#chenille',
          '#envol',
          '#revers',
          '#mine',
          '#foret',
          '#eveil', '#ouverture',
          '#tendons',
          '#volume',
          '#oeil-3d', '#transition-3d',
          '#oeil', '#oeil-eteint',
          '#main',
          '#organes',
        ].includes(chapter)
      ) {
        let n = nerves();
        n.alive = true;
        n.wake = 1;
        n.nodes.forEach((v) =>
          Object.assign(v, { pin: true, lock: 1, open: true, gap: 1, legOffset: 0, rot: v.target, turn: v.target }),
        );
        lens = { x: 1440, z: 1 / 3, target: -1 };
        if (!resumed && location.hash === '#tendons') {
          net.exterior = true;
          lastView = [Math.PI, 0.05, 0.694];
        }
        if (['#volume', '#tendons', '#oeil-3d', '#transition-3d'].includes(chapter)) {
          Object.assign(limbs(), {
            done: [true, true], projected: true,
            level: [1, 1],
            feed: [true, true],
            lift: 1,
            focus: limbs().focal.slice(),
            mirror: limbs().aim.slice(),
          });
          limbs().cord = grasp.map((_, j) => targetGrip(limbs(), j));
          lens = { x: 2400, y: 891, z: 1, target: 4 };
        }
        if (chapter === '#oeil' || chapter === '#oeil-eteint') {
          nerves().clothTaken = true;
          let o = limbs();
          o.feed[1] = chapter === '#oeil';
          o.level[1] = Number(o.feed[1]);
          step(0.025);
          lens = { x: 2400, y: -297, z: 1, target: 3 };
        }
        if (location.hash === '#main') {
          nerves().clothTaken = true;
          let o = limbs();
          o.feed[0] = false;
          o.level[0] = 0;
          step(0.025);
          lens = { x: 2400, y: 891, z: 1, target: 4 };
        }
      }
    }
    if (location.hash === '#seuil') {
      Object.assign(net.h, {
        bolted: true,
        lift: 1,
        cell: 12,
        split: 0.5,
        teeth: 2,
        valves: [true, true, true],
        waves: [],
      });
    }
    message('Démo · Sauvegarde séparée à partir de la forêt.', 6);
    $('demo').hidden = false;
  }
  if (net.rear) migratePack(net.rear);
  if (location.hash === '#envol' && net.rear) restartCrossing(net.rear);
  railInit();
  updateVolumeControl();
  group.forEach((o, i) => {
    o.cv.hidden = i !== active;
    o.setSound(sound);
  });
  window.onkeydown = (e) => {
    if (portraitGate.open) return;
    if ($('gameMenu').open) {
      if (e.key === 'd' && !e.repeat) openDev();
      return;
    }
    if (!paused && !devMode && walkKey(e, true)) return;
    if (devMode) {
      if (e.key == 'Escape') { e.preventDefault(); hideDev(); }
      return;
    }
    if (e.repeat) return;
    if (fly) return;
    if (orbit && !paused && e.key !== 'p') {
      if (e.key === 'Escape' || e.key === '-') closeHull(-1);
      if (e.key === '+' || e.key === '=') zoomHull(orbit, 1.35, 480, 297);
      return;
    }
    if (!wide && !paused && e.key === 'Escape' && current().dismiss()) return;
    if (e.key == 'p' || (e.key == 'Escape' && paused)) {
      if (paused) pauseNet();
      else openMenu();
      return;
    }
    if (!paused && !e.ctrlKey && !e.metaKey) {
      if (exteriorReady() && ['-', 'Subtract', 'Escape'].includes(e.key)) {
        stepOut();
        return;
      }
      if (wide && net.h.ready && ['Escape', 'ArrowLeft', 'ArrowRight', '-'].includes(e.key)) {
        look(
          e.key.startsWith('Arrow')
            ? Math.max(0, Math.min(rooms() - 1, lens.target + (e.key === 'ArrowRight' ? 1 : -1)))
            : lens.target === -1
              ? 0
              : -1,
        );
        return;
      }
      if (wide && grown() && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        look(e.key === 'ArrowUp' ? (lens.target === 4 ? 2 : 3) : lens.target === 3 ? 2 : 4);
        return;
      }
      if (e.key == 'Escape') {
        zoom(!wide);
        return;
      }
      if (e.key == '-' || e.code == 'NumpadSubtract') {
        zoom(true);
        return;
      }
      if (e.key == '+' || e.key == '=' || e.code == 'NumpadAdd') {
        zoom(false);
        return;
      }
    }
    if (wide) {
      if (/^(Digit|Numpad)[123]$/.test(e.code)) zoom(false, +e.code.slice(-1) - 1);
      if (e.key == 'd') openDev();
      return;
    }
    if (e.key == 'd') {
      openDev();
      return;
    }
    if (!paused && (e.target.tagName !== 'BUTTON' || e.code !== 'Space')) current().keyDown(e);
  };
  window.onkeyup = (e) => {
    walkKey(e, false);
    current().keyUp(e);
  };
  window.onblur = () => {
    current().release();
    write();
  };
  window.onpagehide = write;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      interruptTouch();
      write();
    }
  });
  window.onhashchange = () => location.reload();
  group.forEach((o) => o.paint(performance.now()));
  wide = demo && group[0].solved();
  document.body.classList.toggle('wide', wide);
  group.forEach((o, i) => (o.cv.hidden = wide || i !== active));
  world.hidden = !wide;
  $('zoom').hidden = !wide;
  $('zoom').textContent = wide ? '＋ Machine' : '− Salle';
  if (!resumed && ['#chenille', '#envol', '#revers', '#mine', '#foret'].includes(chapter))
    Object.assign(ending(), { walk: true, cut: 255, fitted: 15 });
  if (!resumed && ['#chenille', '#envol', '#revers', '#mine', '#eveil', '#ouverture', '#foret'].includes(chapter)) {
    limbs().done.fill(true);
    limbs().projected = true;
    net.exterior = true;
    retina().locks.fill(true);
    retina().entered = true;
    ending().here = true;
  }
  if (!resumed && ['#mine', '#chenille', '#envol', '#revers'].includes(chapter)) {
    Object.assign(ending(), { seeds: 7, x: 1364, y: 171 });
    Object.assign(grove(), { gate: true, cleared: true, tree: 3, awake: true, rock: 603 });
    enterMine();
    if(labDemoIII())startLabDemoIII();
    if(location.hash==='#terre'){
      Object.assign(net.mine,{workshop:true,gear:16,soil:40});
      for(let y=7;y<=10;y++)for(let x=45;x<=51;x++)net.mine.holes[y*pitW+x]=1;
    }
    if(location.hash==='#four'){
      Object.assign(net.mine,{workshop:true,gear:115,x:248,ground:true,bag:[20,0,30,12,7,5,0,0]});
    }
    if(location.hash==='#profondeurs'){
      Object.assign(net.mine,{workshop:true,gear:247,x:240,y:240});
      for(let y=7;y<=30;y++)for(const x of [29,30])net.mine.holes[y*pitW+x]=1;
    }
    if(location.hash==='#noir'){
      Object.assign(net.mine,{workshop:true,gear:113,x:280,y:darkDepthIII-16});
      for(let y=7;y<darkDepthIII/8;y++)for(const x of [34,35])net.mine.holes[y*pitW+x]=1;
    }
    if (craftCheckpoint !== null) {
      Object.assign(net.mine, { workshop:true, gear:craftCheckpoint===2?243:craftCheckpoint===5?16:49, x:304, ground:true });
      for (const [id,count] of toolsIII[craftCheckpoint][2]) net.mine.bag[id]=count;
      mineStep(0);
      toggleBench();
      mineRecipe(craftCheckpoint);
    }
    if (['#chenille', '#envol', '#revers'].includes(chapter)) {
      Object.assign(group[0].state, { off: true, door: 1, vent: 2.12 });
      group[0].load({ ...group[0].stash, mode: 'ready' });
      net.input = net.serum = 0;
      Object.assign(net.mine, {
        x: 570,
        y: 824,
        gear: 255,
        reached: true,
        finished: true,
        crossed: true,
      });
      enterRear();
      if (shotgunCheckpoint) {
        const r = net.rear;
        r.banked = [0, 1, 2];
        r.starterDoorsLocked = false;
        r.bag = true;
        r.y = 121;
        r.pack = fillSlots([item('nailer', 12), item('ammo', 6), item('pliers'), item('eye', 3)]);
        r.boxes.kit = { slots: fillSlots([]), elapsed: 6 };
        packSync(r);
      }
      if (location.hash === '#envol' || chapter === '#chenille') {
        net.rear.banked = [0, 1, 2, 3, 4, 5, 6, 7];
        if (chapter === '#chenille') {
          net.rear.crossingTime = 42;
          if(location.hash==='#fresque'){
            const h=net.hollows=newHollows();
            h.stores=[12,10,8];
            h.trip={id:0,to:0,days:1,event:{...trailDraw(h,0,'painting'),at:3.1}};
          }
          if (location.hash === '#tribus') net.hollows = nurseryArrival();
          if (['#oasis','#phares'].includes(location.hash)) {
            const h=net.hollows=newHollows();
            h.here=2;
            h.stores=[12,10,0];
            h.clans[2].open=h.clans[3].open=true;
            hollowSchedule(h);
            if(location.hash==='#phares'){
              h.clans[2].heard=h.clans[3].heard=true;
              h.proposal='mirrors';
              h.slide=3;
              h.sceneTime=0;
              nightAct(h);
            }else hollowCouncil(h);
          }
          if(location.hash==='#pistes'||location.hash==='#naissance'){
            const h=net.hollows=newHollows();
            if(location.hash==='#pistes'){
              h.stores=[12,10,8];
              h.page='map';
              const bossId=Number(new URLSearchParams(location.search).get('boss'))-1;
              if(Number.isInteger(bossId)&&bossId>=0&&bossId<4){
                h.trip={id:bossId,to:bossId,days:1,event:null};
                net.silk=null;
                const s=silkState();
                s.time=silkBossTime();
                s.wave=silkLastWave();
                s.nextBonus=s.time+6;
                s.called=true;
              }
            }else{
              h.clans.forEach(c=>Object.assign(c,{open:true,allied:true,guards:1}));
              h.stores=hollowCocoon.slice();
              h.page='brood';
            }
          }
          if (siegeDemo) {
            const h=net.hollows=newHollows();
            h.here=siegeTests.indexOf(location.hash);
            h.stores=[8,6,6];
            h.clans.forEach((c,i)=>{
              const allied=i!==h.here&&i!==hollowClans[h.here].rival;
              Object.assign(c,{open:true,heard:true,allied,guards:Number(allied)});
            });
            if(h.here<2)h.night='mirrors';
            else {h.pact='escort';h.clans[0].rebuilt=true;}
            hollowSchedule(h);
            siegePrepare(h);
          }
          if (location.hash === '#crise') {
            const h=net.hollows=newHollows();
            h.here=0;
            h.clans.forEach(c=>{c.open=c.heard=true;});
            h.stores=[10,8,2];
            caravanSettle(h,'escort');
          }
          if (location.hash === '#conseil') {
            const h = net.hollows = newHollows();
            h.here = 0;
            h.clans[0].open = true;
            h.clans[1].open = true;
            hollowSchedule(h);
            hollowCouncil(h);
          }
        } else restartCrossing(net.rear);
      }
    }
  }
  if (treeCheckpoint) {
    Object.assign(grove(), { gate: true, rock: 603, cleared: true, tree: 3 });
    Object.assign(ending(), { seeds: 7, x: 1255, y: 66 });
  }
  if (!resumed && chapter === '#ouverture') ending().cut = 255;
  if (net.awakening?.here && unlockedHull()) {
    lens = { x: 1440, z: 1 / 3, target: -1 };
    orbit = {
      mode: 'inside',
      a: 3.045,
      b: 0.015,
      z: 0.72,
      f: 1,
      points: new Map(),
      t: 0,
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    };
    if (ending().cut === 255 && !ending().walk) night = 0.001;
    $('zoom').hidden = true;
  }
  if (!resumed && location.hash === '#tendons') {
    lens = { x: 1440, z: 1 / 3, target: -1 };
    openHull();
  }
  if (chapter === '#oeil-3d') {
    searchState().fill(true);
    net.exterior = true;
    retina().locks.fill(true);
    lastView = [Math.PI, .02, 1.18];
  }
  if (chapter === '#transition-3d' || chapter === '#oeil-3d') {
    lens = { x: 1440, z: 1 / 3, target: -1 };
    openHull();
  }
  if (['#machine2', '#convoyeur'].includes(chapter)) zoom(false, 1);
  if (['#machine3', '#dezoom-central', '#tuto-dezoom'].includes(chapter)) zoom(false, 2);
  if (['#dezoom-central', '#tuto-dezoom'].includes(chapter)) {
    group[2].test();
    net.autonomous = true;
    net.revealHall = true;
  }
  if (['#yeux', '#tiroir', '#eau', '#auto'].includes(chapter)) zoom(false, 0);
  if (restoredView && !orbit && exteriorReady()) {
    lastView = restoredView;
    openHull();
  }
  booting = false;
  requestAnimationFrame(frame);
}
Promise.allSettled(Array.from(document.querySelectorAll("img[src]"), (image) => image.decode())).then(boot);
