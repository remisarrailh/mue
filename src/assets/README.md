# Graphismes

`personnage.png` est une planche de sprites en PNG transparent. Elle contient cinq cases de 32 × 24 pixels, empilées verticalement.

| Ligne | Calque |
| --- | --- |
| 1 | Corps |
| 2 | Tête tournée à gauche |
| 3 | Tête tournée à droite |
| 4 | Lampe à gauche |
| 5 | Lampe à droite |

Ouvre le PNG dans ton éditeur de pixel art, en gardant les dimensions de 32 × 120 pixels et la transparence. Le point d'appui du personnage se situe en (16, 22) dans chaque case. Les jambes, l'écharpe et la corde sont animées dans `src/mine/render.js`.

`src/index.html` charge le PNG directement. Pour mettre à jour la version autonome, lance `node build.mjs` depuis la racine du dépôt. Le script incorpore le PNG dans la page sans le convertir.

## Décors et machine

| Fichier | Format | Contenu |
| --- | --- | --- |
| `salle.png` | 960 × 594 | Mur, renforts, câbles et sol de la salle principale |
| `mine-lampe.png` | 384 × 336 | Tuiles de la mine avec lampe |
| `mine-ombre.png` | 384 × 336 | Tuiles de la mine sans lampe |
| `machine-3d.png` | 512 × 512 | Textures fixes de la coque, des conduites et des trappes |

Les planches de la mine ont 16 colonnes de variantes et 14 lignes de matériaux. Chaque tuile fait 24 × 24 pixels. La première ligne est vide. La planche de la coque utilise une grille de 4 × 4 cases de 128 × 128 pixels.

Sauvegarde tes retouches sous les mêmes noms et aux mêmes dimensions. Les pièces animées se superposent aux textures. Les faces interactives, les paysages procéduraux des autres mondes et les effets de lumière sont encore dessinés par le jeu.

## Façades interactives

| Fichier | Dimensions | Contenu |
| --- | --- | --- |
| `pression.png` | 320 × 162 | Fond supérieur de la machine I |
| `cuve.png` | 320 × 198 | Fond et supports de la machine II |
| `souffle.png` | 320 × 198 | Fond de la machine III |
| `plaque-vapeur.png` | 64 × 50 | Plaque qui se soulève sur la machine I |
| `grille-four.png` | 65 × 47 | Grille coulissante du four |
| `laiton.png` | 20 × 20 | Corps du palet du convoyeur |
| `piston-souffle.png` | 86 × 26 | Tête mobile du piston |
| `tiroir.png` | 480 × 192 | Objets du tiroir, 5 colonnes de 3 rangées, cases de 96 × 64 |

Conserve les dimensions et la transparence des pièces mobiles. Dans le tiroir, garde les objets dans leurs cases et près de leur centre. La silhouette visible sert aussi à sélectionner les objets. Les éléments animés se superposent aux fonds.


## Cadrans, engrenages et fluides

- `cadran-vapeur.png` (69 × 69) contient le fond et les graduations du cadran vapeur. `cadran-debit.png` (21 × 21) est partagé par les trois cadrans de débit.
- `engrenages.png` (144 × 80) contient les roues du Souffle en cases de 36 × 36, de la plus petite à la plus grande. La première ligne est grise, la seconde dorée. La rangée de pixels à y=73 contient les motifs répétés des dents et des rayons (x=0, 4, 8 et 12), puis le motif de l’aiguille vapeur (x=16).
- `fluides.png` (32 × 48) contient une grille de carrés de 8 × 8 pixels. De gauche à droite et de haut en bas, les trois premiers donnent les couleurs des liquides, les trois suivants leurs reflets, puis les trois suivants leurs ombres. Viennent quatre teintes pour l’eau et deux pour la vapeur. Le jeu lit le centre de chaque carré. Les trois rectangles de 8 × 16 pixels en bas à gauche sont les textures des liquides dans la cuve.
- `volant-boulons.png` (80 × 61) contient la couronne du volant de la machine I (case de 61 × 61 à x=0, y=0), son moyeu (19 × 19 à x=61, y=0) et la tête de boulon partagée par les trois machines (5 × 5 à x=62, y=19). Conserve les cases et la transparence. Le jeu anime les rayons, les boulons du volant et la bielle.

Reconstruis `index.html` après tes retouches. Pour voir tes changements de palette depuis `src/index.html`, sers le dossier via HTTP. Certains navigateurs empêchent la lecture des couleurs d’un PNG externe en ouvrant la page directement depuis le disque.

## Chenille

Les trois planches sont des PNG transparents sans perte. Garde leurs dimensions, leurs repères et les marges transparentes. Les numéros ci-dessous commencent à 0, de gauche à droite puis de haut en bas.

| Fichier | Dimensions | Grille |
| --- | --- | --- |
| `chenille-segments.png` | 640 × 384 | 5 colonnes de 3 rangées, cases de 128 × 128 |
| `chenille-pieces.png` | 512 × 320 | 8 colonnes de 5 rangées, cases de 64 × 64 |
| `chenille-articulations.png` | 32 × 192 | 12 bandes de 32 × 16 |

Dans `chenille-segments.png`, la case 0 est la tête. Les cases 1 à 13 suivent de la tête vers la queue. Les huit premiers segments se retrouvent dans la traversée. Les cinq derniers prolongent le corps dans la cinématique. L'ancrage se situe en (64, 64) dans chaque case.

| Cases de `chenille-pieces.png` | Contenu |
| --- | --- |
| 0 à 9 | Pinces ouvertes puis fermées, par paire de couleurs. Or, rouge, menthe, crème, cuivre |
| 10 et 11 | Yeux de la traversée, or et rouge |
| 12 à 19 | Yeux des huit segments de la cinématique, dans l'ordre des segments |
| 20 à 22 | Yeux or et ivoire de la tête, puis reflet des yeux de la cinématique |
| 23 à 29 | Cœur, gros rouage, petit rouage, support des ouïes, bulle d'air en transit, genou, pointe d'antenne |
| 30 et 31 | Épines rouges et or. Dans chaque case, la base va de (24, 42) à (40, 42) et la pointe est en (32, 22) |
| 32 à 37 | Contour de poche d'air, fond vide, fond rempli, bulle dans la poche, ombre de bulle et reflet |

L'ancrage des pièces se situe en (32, 32). Les bandes de `chenille-articulations.png` sont étirées entre les points animés. Leur longueur va de gauche à droite, avec l'axe de la pièce à mi-hauteur.

| Bandes | Contenu |
| --- | --- |
| 0 et 1 | Antenne sombre et extrémité dorée |
| 2 et 3 | Partie haute des pattes et pied de la traversée. La bande 2 sert aussi au contour des liaisons et des conduits d'air |
| 4 à 6 | Patte de la cinématique, du contour au trait central |
| 7 et 8 | Base et volet mobile des ouïes |
| 9 et 10 | Liaison entre segments et trait central |
| 11 | Intérieur du conduit d'air |

Le jeu applique les mouvements, les changements d'échelle, les clignements et l'ouverture des ouïes aux sprites, avec un échantillonnage au plus proche. Les halos, la vapeur, le fil du cocon et l'indication du pouls sont dessinés en direct. Après retouche, lance `node build.mjs` et compare `index.html#chenille`, `index.html#boyau` et `index.html#envol`.
