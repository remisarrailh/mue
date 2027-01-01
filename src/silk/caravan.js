const caravanScenes = [
  [
    'Nos maisons tiennent à un fil. Chaque soir, on enduit les nœuds de résine pour que le vent ne les use pas.',
    'Trois livraisons manquent. On a raclé le fond des jarres. Orso garde tout pour lui, j’en suis sûre.',
    'Hier, les fils ont cédé. La maison de ma sœur est tombée. Si les Carriers ne livrent plus, on ira prendre la mine.'
  ],[
    'Regarde ces caisses. On a de quoi enduire toutes les cordes de Néa pour un an.',
    'Trois convois ont quitté la mine. Mes deux fils conduisaient le dernier. Aucun n’est revenu.',
    'On a retrouvé les essieux dans le sable, couverts de griffures. Les ombres chassent entre nos deux terres.'
  ]
];
const caravanReady = h=>!h.pact && h.clans.slice(0,2).every(c=>c.heard&&!c.angry);
const caravanRelief = h=>!h.pact && !h.clans[0].angry && h.relief>h.day && h.clans[0].open;
const hollowSecured = h=>h.clans.filter((c,i)=>hollowActive(c)&&hollowDefense(h,i)>0).length;
function caravanVisit(h) {
  h.slide=h.here===3||h.clans[h.here].heard?3:0;
  h.proposal=null;
  h.sceneTime=0;
  h.page='caravan';
}
function caravanSettle(h,mode,leader) {
  h.pact=mode;
  // A later blockade stops deliveries, but does not undo the reconstruction.
  // The weavers cannot return home if Orso has driven them out.
  if(!h.clans[0].rebuilt && !(mode==='siege' && leader===1)){
    h.clans[0].rebuilt=true;
    h.rebuildTime=0;
  }
  for(let i=0;i<2;i++){
    const c=h.clans[i];
    c.allied=true;
    c.open=true;
    c.guards=Math.max(c.guards,1);
    if(mode==='siege'&&leader!==i){
      c.owner=leader;
      c.guards=2;
      if(h.threat?.id===i)h.threat.force=4;
    }
  }
  h.page='camp';
  hollowIncident(h,mode==='siege'?(leader===0?'mine':'looms'):mode);
  hollowSchedule(h);
}
function caravanAct(h,mode){
  if(mode==='relief'){
    if(!hollowPay(h,[4,0,0]))return;
    h.relief=h.day+4;
    h.reliefAge=0;
    h.page='camp';
    h.note='Néa a renforcé les attaches. Soie +2 par jour pendant 3 jours.';
    return;
  }
  if(!caravanReady(h))return;
  if(mode==='tribute'){
    if(h.here!==3||h.clans[3].angry||!hollowPay(h,[5,0,0]))return;
    caravanSettle(h,mode);
    return;
  }
  if((mode==='escort'&&h.here!==1)||(mode==='siege'&&h.here>1))return;
  if(mode==='siege')return siegePrepare(h);
  const to=0;
  h.trip={mode,id:to,to,days:2,leader:h.here};
  net.silk=null;
  silkPointer=null;
  forestKeys.clear();
}
function caravanPanel(h,ui,dt){
  const {g,box,text,paragraph,button,villager,gold,red,jade,paper,ink}=ui;
  const i=h.here, c=h.clans[i], story=h.slide<3, ready=caravanReady(h);
  const back=()=>{h.page='camp';};
  h.sceneTime+=dt;
  hollowTerritory(g,i,h.sceneTime,story?h.slide:-1);
  villager(89,222,4,i,1);
  if(!story) villager(544,222,3,-1,-1);
  box(0,239,640,157,ink);
  const title=story?hollowClans[i].chief+'   ·   '+(h.slide+1)+' / 3':'La piste de la résine';
  box(191,66,258,26,ink);
  text(title,320,79,17,hollowClans[i].color,'center');
  if(story){
    paragraph(caravanScenes[i][h.slide],21,264,595);
    button(15,338,190,h.slide?'Précédent':'Retour',()=>{if(h.slide)h.slide--;else back();h.sceneTime=0;},paper);
    button(350,338,275,h.slide===2?'Répondre':'Suite',()=>{
      if(++h.slide===3)c.heard=true;
      h.sceneTime=0;
      hollowChoiceDelay=.35;
    },gold);
    return;
  }
  if(h.proposal){
    const explain={
      relief:'Avec quatre résines, Néa renforce les attaches des maisons encore debout. Elle te donne 2 soies par jour pendant 3 jours. La piste reste dangereuse.',
      escort:'Détruis les barrages devant le chariot. Les convois reprendront, mais ils boiront aux puits de Silo.',
      tribute:'Cinq résines maintenant, puis une par jour. Mes patrouilles couvriront les routes. Qui gardera le col ?',
      siege:i===0?'Si tu gagnes, Néa chasse les Carriers et prend la mine d’Orso. Les Glaneurs se fâchent. Il faudra 4 en défense pour éviter une révolte.':
        'Si tu gagnes, Orso chasse les Tisseuses et prend le territoire de Néa. Les Veilleurs se fâchent. Il faudra 4 en défense pour éviter une révolte.'
    };
    paragraph(explain[h.proposal],20,261,598);
    button(15,338,230,'Renoncer',()=>h.proposal=null,paper);
    button(356,338,268,h.proposal==='siege'?'Préparer l’assaut':h.proposal==='escort'?'Partir · 2 jours':'Accepter',()=>caravanAct(h,h.proposal),h.proposal==='siege'?red:gold);
    return;
  }
  text(!ready&&h.clans[1-i]?.angry?'Règle le différend avec '+hollowClans[1-i].chief+'.':!ready?'Écouter aussi '+hollowClans[1-i].chief+' · '+hollowClans[1-i].name:
    i===3?'Iri propose une garde permanente.':h.clans[3].owner!=null?'Silo a pris le col. Iri ne peut plus fournir de garde.':'Iri peut aussi protéger la piste au col des Veilleurs.',320,259,16,paper,'center');
  const offer=mode=>()=>{h.proposal=mode;hollowChoiceDelay=.32;};
  if(i===3)button(16,282,608,'Négocier avec Iri',offer('tribute'),jade,43,'guard');
  else {
    if(i===0&&!caravanRelief(h))button(16,282,298,'Fournir 4 résines',offer('relief'),gold,43,0);
    if(i===1&&ready)button(16,282,298,'Escorter le convoi',offer('escort'),jade,43,'guard');
    if(ready)button(325,282,299,i?'Attaquer les Tisseuses':'Attaquer les Carriers',offer('siege'),red,43,'battle');
    else button(325,282,299,'Voir '+hollowClans[1-i].chief,()=>hollowPlan(h,1-i),jade,43,'map');
    if(ready&&!i){box(163,206,314,26,ink);text('Escorte au départ de la mine',320,219,16,paper,'center');}
  }
  button(16,338,168,'Retour',back,paper);
  if(i!==3)button(194,338,222,'Réécouter',()=>{h.slide=0;h.sceneTime=0;},paper);
  button(426,338,198,'Carte',()=>h.page='map',jade,42,'map');
}
