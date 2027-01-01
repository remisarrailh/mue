// Each settlement creates one local grievance. A requisition can pass its
// cost on once. The replacement request has no further requisition option.
const hollowDisputes={
  escort:{
    id:2,title:'Les puits à sec',result:'Les convois circulent à nouveau.',
    line:'Tes caravanes boivent tout ce que nos puits donnent. Ce matin, les enfants ont creusé dans la boue pour boire.',
    fix:'Étanchéifier le puits',cost:[9,0,0],take:'Détourner l’eau d’Orso',next:'flood'
  },
  tribute:{
    id:3,title:'La relève oubliée',result:'Les patrouilles couvrent les convois.',
    line:'Mes sentinelles escortent la résine. Au col, les enfants montent la garde. Qui les nourrira cette nuit ?',
    fix:'Nourrir la relève',cost:[0,0,5],take:'Saisir les vivres de Silo',next:'hunger'
  },
  mirrors:{
    id:0,title:'Le dernier rouleau',result:'Les fleurs s’ouvrent sous les phares.',
    line:'Tes réflecteurs tiennent grâce à nos fils. Il ne reste rien pour suspendre les berceaux. Cette nuit, les petits dorment au sol.',
    fix:'Mouler des berceaux',cost:[10,0,0],take:'Découper les tentes d’Iri',next:'tents'
  },
  hunt:{
    id:1,title:'Sous la roche',result:'La dévoreuse est tombée.',
    line:'Tu as tué leur mère. Ses petits se sont réfugiés dans nos galeries. Nous avons dû abandonner le dernier puits.',
    fix:'Tendre des filets',cost:[0,7,0],take:'Saisir les filets de Néa',next:'nets'
  },
  blackout:{
    id:0,title:'Les fils dans la nuit',result:'Silo occupe le col. Les feux sont éteints.',
    line:'Depuis que les phares sont éteints, les ombres grimpent le long de nos amarres. On ne peut plus descendre chercher de quoi faire du feu.',
    fix:'Fournir du combustible',cost:[11,0,0],take:'Vider les réserves d’Orso',next:'resin'
  },
  annex:{
    id:1,title:'La route barrée',result:'Iri contrôle désormais l’oasis.',
    line:'La garnison d’Iri a fermé le gué. Les blessés de la mine ne peuvent plus rejoindre la Nurserie.',
    fix:'Tisser une passerelle',cost:[0,8,0],take:'Démonter le pont de Néa',next:'nets'
  },
  mine:{
    id:2,title:'Les exilés de la mine',result:'Néa a pris la mine.',
    line:'Les familles des Carriers fuient vers nos jardins. Nos puits ne suffiront pas pour tout ce monde.',
    fix:'Creuser un second puits',cost:[10,0,0],take:'Prendre les vivres d’Iri',next:'watch'
  },
  looms:{
    id:3,title:'Les Tisseuses en exil',result:'Orso contrôle le territoire de Néa.',
    line:'Les Tisseuses chassées par Orso dorment sous nos tours. Le froid emportera les plus jeunes.',
    fix:'Tisser des abris',cost:[0,7,0],take:'Saisir les vivres de Silo',next:'hunger'
  },
  flood:{id:1,title:'La roue immobile',line:'Tu as envoyé notre eau à Silo. La roue du treuil ne tourne plus. Il nous faut des cordes pour remonter les paniers.',fix:'Remplacer le treuil',cost:[0,8,0]},
  hunger:{id:2,title:'Le grenier vide',line:'Tu as donné nos dernières graines à Iri. Aide-nous à protéger les semis du vent.',fix:'Tisser des voiles',cost:[0,7,0]},
  tents:{id:3,title:'À ciel ouvert',line:'Tu as découpé nos tentes pour Néa. Le sable entre dans les yeux des guetteurs.',fix:'Construire des abris',cost:[10,0,0]},
  nets:{id:0,title:'Au bord du vide',line:'Tu as pris nos cordages pour Orso. Les maisons ne tiennent plus que par quelques fils.',fix:'Consolider les attaches',cost:[10,0,0]},
  resin:{id:1,title:'La dernière torche',line:'Tu as brûlé notre réserve chez Néa. Rallume les lampes de la mine avec du pollen.',fix:'Remplir les lampes',cost:[0,6,0]},
  watch:{id:3,title:'La garde affamée',line:'Nos rations sont parties chez Silo. Nous avons quitté le col pour chercher à manger.',fix:'Ravitailler la garde',cost:[0,6,0]}
};
function hollowIncident(h,key){
  const d=hollowDisputes[key], c=h.clans[d.id];
  h.interrupted=hollowActive(c)?hollowProduction(h,d.id):0;
  (c.claims??=[]).push(key);
  c.angry=true;
  h.bulletin=key;
  h.note='';
  h.proposal=null;
  hollowChoiceDelay=.45;
}
function hollowResolve(h,i,action){
  const c=h.clans[i], key=c.claims?.[0], d=hollowDisputes[key];
  if(!d)return;
  if(action==='pay'&&!hollowPay(h,d.cost))return;
  if(action==='take'&&!d.next)return;
  if(action==='supply'){
    h.trip={mode:'supply',id:i,to:i,days:2};
    net.silk=null;
    silkPointer=null;
    forestKeys.clear();
    return;
  }
  c.claims.shift();
  c.angry=c.claims.length>0;
  h.page='camp';
  h.proposal=null;
  h.note=c.angry?'Une autre demande reste en suspens.':hollowClans[i].chief+' accepte la réparation.';
  if(action==='take')hollowIncident(h,d.next);
  else rearVictory('oeil');
}
function hollowDisputePanel(h,ui,dt){
  const {g,box,button,paragraph,text,villager,icon,ink,jade,red,gold,paper}=ui;
  const news=h.bulletin, key=news||h.clans[h.here].claims[0];
  const d=hollowDisputes[key], i=d.id, tribe=hollowClans[i], c=h.clans[i];
  hollowTerritory(g,i,worldClock,-1,i===3&&h.night==='blackout');
  box(0,58,640,181,'#280f2580');
  villager(105,222,4,i,1);
  box(190,100,414,93,ink);
  text(d.title,210,121,19,tribe.color);
  icon('battle',221,154);
  text(tribe.chief+' suspend '+(c.allied?'les livraisons':'les négociations')+'.',243,154,16,red,'left',348);
  const loss=h.interrupted?'−'+h.interrupted+' '+hollowResources[tribe.resource]+' / jour':'';
  text(news?d.result||'La réquisition a des conséquences.':hollowCost(d.cost),210,179,14,paper,'left',news&&loss?248:382);
  if(news&&loss)text(loss,589,179,14,red,'right',128);
  box(0,239,640,157,ink);
  box(0,239,640,2,tribe.color);
  if(news){
    paragraph(d.line,18,262,603,i);
    button(15,337,185,'Continuer',()=>{h.bulletin=null;h.page='camp';},paper);
    button(210,337,170,'Carte',()=>{h.bulletin=null;h.page='map';},jade,42,'map');
    const blocked=h.here>=0&&!h.clans[h.here].open;
    button(390,337,235,blocked?'Rouvrir la piste':'Voir '+tribe.chief,()=>{
      h.bulletin=null;
      hollowPlan(h,blocked?-1:i);
    },gold);
    return;
  }
  if(h.proposal){
    const lines={
      take:d.next?d.take+' ? La tribu lésée coupera les échanges. Il faudra ensuite lui rendre des comptes.':'',
      supply:'Ramène les provisions en deux jours. Détruis les barrages devant le chariot. Si tu échoues, le conflit demeure.',
      pay:d.fix+' · '+hollowCost(d.cost)+'. Les matériaux seront prélevés dans les réserves de la Nurserie.'
    };
    paragraph(lines[h.proposal],18,260,603);
    button(15,337,204,'Retour',()=>h.proposal=null,paper);
    button(320,337,305,h.proposal==='take'?'Réquisitionner':h.proposal==='supply'?'Partir · 2 jours':'Livrer',()=>hollowResolve(h,i,h.proposal),h.proposal==='take'?red:gold);
    return;
  }
  paragraph(d.line,18,255,603);
  const offer=kind=>()=>{h.proposal=kind;hollowChoiceDelay=.32;};
  button(12,303,300,d.fix,offer('pay'),jade,38, d.cost.findIndex(n=>n>0));
  button(324,303,304,'Escorter des provisions',offer('supply'),gold,38,'guard');
  button(12,349,300,'Retour',()=>h.page='camp',paper,36,'back');
  if(d.next)button(324,349,304,d.take,offer('take'),red,36,'battle');
}
