let hollowSceneKey = '', hollowSceneTime = 0;
function hollowPanel(h, ui, dt) {
  const {box, text, paragraph, button, icon, paper, ink, muted, gold, red, jade} = ui;
  const i=h.here;
  const key=[i,h.page,h.report?.day].join('/');
  if (key !== hollowSceneKey) {
    hollowSceneKey = key;
    hollowSceneTime = 0;
    hollowChoiceDelay = .28;
  }
  hollowSceneTime += dt;
  const map = () => { h.page='map'; };
  function picture(scene, speaker=i, report=null) {
    box(0,58,640,338,ink);
    hollowTableau(ui,scene,speaker,hollowSceneTime,report);
    box(0,206,640,2,hollowClans[speaker].color);
  }
  function status(label,color) {
    box(0,208,640,31,'#282337');
    text(label,320,224,16,color,'center');
  }
  if (h.report) {
    const r=h.report, target=hollowClans[r.id];
    picture('siege',r.id,r);
    const color=r.held?jade:red;
    status(target.name + (r.revolt?' · Révolte victorieuse':r.held?'  ·  Passage défendu':'  ·  Route reprise par les ombres'),color);
    icon('guard',105,260,3);
    text('Défense '+r.defense,132,260,18,paper);
    icon('battle',366,260,3);
    text('Attaque '+r.force,395,260,18,paper);
    const loss=hollowCost(r.lost);
    const outcome=r.held?'Les ombres ont reculé devant la garde.':
      loss?'Livraisons perdues par jour · '+loss:'Le voyage rapide est coupé.';
    text(outcome,320,290,16,color,'center');
    const consequence=r.revolt?'Occupation renversée. Rouvre la piste et renégocie le pacte.':r.lostWatch?'Le soutien des Veilleurs disparaît sur toutes les pistes.':
      r.held?'La route reste libre.':'Reprends la piste en combat pour rétablir les échanges.';
    text(consequence,320,314,15,muted,'center');
    button(16,338,292,'Carte',()=>{h.report=null;h.bulletin=null;map();},jade,42,'map');
    button(322,338,302,'Continuer',()=>{h.report=null;},paper);
    return;
  }
  if (h.page==='travel') {
    const to=h.destination, days=hollowDistance(h,to), arrival=h.day+days;
    const raid=h.threat, destination=hollowClans[to]?.name || hollowHome;
    const combat=[i,to].some(id=>id>=0 && !h.clans[id].open);
    const id=to<0?i:to;
    box(0,58,640,338,ink);
    ui.g.save();
    ui.g.beginPath();
    ui.g.rect(0,58,640,150);
    ui.g.clip();
    hollowTerritory(ui.g,id,hollowSceneTime,-1,id===3&&h.night==='blackout');
    ui.villager(318,204,4,h.clans[id].owner??id,-1);
    ui.g.restore();
    status(destination+'   ·   '+(combat?'Combat':'Route libre'),gold);
    icon('sun',55,262,3);
    text('Départ J'+h.day+'    +'+days+' j    Arrivée J'+arrival,86,262,18);
    if (raid) {
      const due=arrival>=raid.day;
      const safe=hollowDefense(h,raid.id)>=raid.force;
      const who=hollowClans[raid.id].name;
      const forecast=safe?'Défense suffisante':due?'Route perdue en chemin':'Il manque '+(raid.force-hollowDefense(h,raid.id))+' en défense';
      text(who+'  ·  attaque J'+raid.day+'  ·  '+forecast,320,294,16,safe?jade:red,'center');
      let detail='À l’arrivée, il restera '+(raid.day-arrival)+' j avant le combat.';
      if (due) detail=safe?'Les gardes tiendront pendant le trajet.':
        raid.id===to?'Tu devras t’arrêter à la Nurserie.':'Les livraisons seront interrompues dès le jour de l’attaque.';
      else if (!safe && raid.id!==to && arrival+hollowDistance({here:to},raid.id)>=raid.day)
        detail='En repartant de là-bas, tu arriveras trop tard pour intervenir.';
      text(detail,320,316,15,paper,'center');
    } else text('Les récoltes continuent pendant le voyage.',320,302,16,jade,'center');
    button(16,338,202,'Carte',map,paper,42,'back');
    button(232,338,392,combat?'Ouvrir la piste':'Partir',()=>hollowTravel(h,to),gold,42,combat?'battle':'fast');
    return;
  }
}
