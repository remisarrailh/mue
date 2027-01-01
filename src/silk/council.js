const nightStories = [
  [
    'À la nuit tombée, les fleurs s’ouvrent. Regarde la poussière d’or au-dessus de l’eau. C’est notre récolte.',
    'Là, sur la crête… Les phares d’Iri ! Dès que leur lumière touche les pétales, ils se referment.',
    'Chaque nuit, une nouvelle plate-bande sèche. Éteins ces phares et mes gens prendront le col.'
  ],[
    'En bas, tu vois ce filet d’eau ? C’est l’oasis de Silo. Avant, un seul feu suffisait à garder le col.',
    'Une dévoreuse a niché dans les hauteurs. Ses petits se glissent par les trois passes. Regarde leurs yeux.',
    'Seule la lumière les fait reculer. Si Silo insiste, nous prendrons l’oasis pour y poster des sentinelles.'
  ]
];
function hollowCouncil(h) {
  h.proposal=null;
  if(h.clans[h.here].angry){h.page='dispute';return;}
  if(h.here<2)return caravanVisit(h);
  const c=h.clans[h.here];
  h.page='night';
  h.slide=c.heard?3:0;

  h.sceneTime=0;
}
function nightReady(h){
  return !h.night && h.clans.slice(2).every(c=>c.heard&&!c.angry);
}
function nightSettle(h,mode){
  h.night=mode;
  const occupied=mode==='blackout'?3:mode==='annex'?2:-1;
  for(let i=2;i<=3;i++){
    const c=h.clans[i];
    c.allied=c.open=true;
    c.guards=i===occupied?2:1;
    if(i===occupied)c.owner=5-i;
  }
  if(h.threat)h.threat.force=hollowForce(h,h.threat.id);
  hollowSchedule(h);
  h.page='camp';
  h.proposal=null;
  hollowIncident(h,mode);
  if(mode!=='annex'&&mode!=='blackout')rearVictory('oeil');
}
function nightAct(h){
  const mode=h.proposal;
  if(!nightReady(h))return;
  if(mode==='mirrors'||mode==='blackout'){
    if(mode==='mirrors'&&!h.optics){
      if(!hollowPay(h,[6,5,0])){
        h.note+=' Résine chez Orso, soie chez Néa.';
        return;
      }
      h.optics=nightLayout();
    }
    if(mode==='blackout')h.switches=[true,false,true];
    h.page='beacons';
    h.stable=0;
    nightDrag=null;
    hollowChoiceDelay=.35;
    return;
  }
  if(mode==='annex'&&h.here===3)return siegePrepare(h);
  if(mode!=='hunt')return;
  const to=3;
  h.trip={mode,id:to,to,days:2};
  net.silk=null;
  silkPointer=null;
  forestKeys.clear();
}
function nightPanel(h,ui,dt){
  const {box,paragraph,text,button,villager,gold,red,jade,paper,ink}=ui;
  const i=h.here, other=5-i, chief=hollowClans[i], ready=nightReady(h);
  const story=h.slide<3&&!h.proposal;
  h.sceneTime+=dt;
  nightMemory(h,ui,story?h.slide:2);
  villager(i===2?72:559,222,4,i,i===2?1:-1);
  box(0,239,640,157,ink);
  box(190,66,260,26,ink);
  text(story?chief.chief+'   ·   '+(h.slide+1)+' / 3':'Les fleurs de nuit',320,79,17,chief.color,'center');
  const back=()=>{h.page='camp';};
  if(story){
    paragraph(nightStories[i-2][h.slide],18,259,603);
    button(16,338,184,h.slide?'Précédent':'Retour',()=>{if(h.slide)h.slide--;else back();h.sceneTime=0;},paper);
    button(350,338,274,h.slide===2?'Répondre':'Suite',()=>{
      if(++h.slide===3)h.clans[i].heard=true;
      h.sceneTime=0;
      hollowChoiceDelay=.32;
    },gold);
    return;
  }
  if(h.proposal){
    const explain={
      mirrors:(h.optics?'Nos réflecteurs sont en place.':'Six résines et cinq soies pour trois réflecteurs.')+' Éclaire les passes sans toucher les fleurs. Néa manquera de fil.',
      hunt:'Traque la dévoreuse au clair de lune. Deux jours de chasse. Ses petits risquent de fuir vers la mine d’Orso.',
      blackout:'Éteins les phares et prends le col pour Silo. Les raids seront plus forts, sans renforts d’Iri. Néa sera menacée. Révolte sous 4 de défense.',
      annex:'Mène Iri contre Silo. Prendre l’oasis donne +2 en défense partout, mais divise le pollen par deux et fâche Orso. Révolte sous 4 de défense.'
    };
    paragraph(explain[h.proposal],17,258,606);
    button(16,338,230,'Renoncer',()=>h.proposal=null,paper);
    button(351,338,273,{mirrors:h.optics?'Reprendre':'Construire',hunt:'Partir en chasse',blackout:'Saboter',annex:'Préparer l’assaut'}[h.proposal],()=>nightAct(h),['annex','blackout'].includes(h.proposal)?red:gold);
    return;
  }
  const offer=mode=>()=>{h.proposal=mode;hollowChoiceDelay=.32;};
  text('Massifs fanés '+h.wilt+' / 6   ·   '+(ready?'Les deux chefs attendent ta réponse.':(h.clans[other].angry?'Différend avec ':'Écoute aussi ')+hollowClans[other].chief+'.'),320,260,16,gold,'center');
  if(ready){
    button(12,282,207,'Réflecteurs',offer('mirrors'),jade,43,'tower');
    button(227,282,176,'Chasser',offer('hunt'),gold,43,'battle');
    button(411,282,217,i===2?'Prendre le col':'Prendre l’oasis',offer(i===2?'blackout':'annex'),red,43,'flag');
  }else button(130,282,380,'Voir '+hollowClans[other].chief,()=>hollowPlan(h,other),jade,43,'map');
  button(12,338,185,'Retour',back,paper);
  button(206,338,222,'Réécouter',()=>{h.slide=0;h.sceneTime=0;},paper);
  button(437,338,191,'Carte',()=>h.page='map',jade,42,'map');
}
