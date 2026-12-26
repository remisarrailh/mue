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

Conserve les dimensions et la transparence des pièces mobiles. Dans le tiroir, garde les objets dans leurs cases et près de leur centre. La silhouette visible sert aussi à sélectionner les objets. Les conduites actives, les cadrans, les engrenages et les effets restent dessinés par le jeu.
