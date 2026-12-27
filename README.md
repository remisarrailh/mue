# La Mue

[Jouer dans le navigateur](https://remisarrailh.github.io/mue/) · [Télécharger les sources](https://github.com/remisarrailh/mue/archive/refs/heads/main.zip)

Une machine inconnue, des commandes cachées et des énigmes qui changent les règles du jeu. Observe les mouvements, écoute les rythmes et manipule les mécanismes pour découvrir ce qui les relie.

## Jouer hors ligne

Télécharge le fichier `index.html` à la racine du dépôt et ouvre-le dans un navigateur récent. Il contient le jeu complet, les graphismes et les sons générés par le code. Sur téléphone, joue en paysage.

**Pendant l’alpha, une mise à jour du jeu efface la progression de la campagne et des démos au premier lancement.** Recharger la même version conserve la partie. Le volume de la musique reste enregistré.

## Modifier le jeu

1. Clone le dépôt ou décompresse l’archive des sources.
2. Ouvre [src/index.html](src/index.html) dans ton navigateur. Modifie les fichiers de `src/` et recharge la page pour tester.
3. Depuis la racine du dépôt, lance les commandes suivantes avec Node.js 18 ou plus récent.

```sh
node build.mjs
node build.mjs --check
```

La première commande reconstruit le fichier autonome publié sur GitHub Pages et inscrit la même version dans les deux pages HTML. La version dépend du contenu du jeu. Relancer la commande sans changement conserve les sauvegardes. La seconde vérifie qu’il correspond aux sources. Aucun paquet à installer. Pour proposer une modification, inclus le fichier reconstruit avec les sources modifiées.

## Modifier les mélodies

Dans le jeu, ouvre **Mélodies** et choisis une voix. Les touches de l’éditeur utilisent le timbre de cette voix. Fais tourner la machine pour entendre le motif avec ses vrais déclenchements. Les retouches restent actives après fermeture du panneau et sont réinitialisées au rechargement. **Copier le motif** donne le tableau à coller dans le fichier source. **Rétablir l’original** remet la voix choisie à sa valeur de départ.

Édite [src/audio/melodies.js](src/audio/melodies.js). Les cinq lignes de `machineMotifs` correspondent aux machines I, II et III, à la chambre et à la salle. Tu peux modifier les notes et la longueur de chaque ligne. Les nombres sont des notes MIDI entières de 0 à 127. Par exemple, `[60, 64, 67, null]` joue do, mi, sol, puis un silence. Une ligne vide coupe la voix.

Chaque mécanisme déclenche les notes de son motif à son rythme. La vanne de la machine I inverse le parcours du motif. La Cuve descend d'une octave quand le mélange est impur ou que sa vanne est actionnée. Le carillon d'activation est réglable séparément dans `machineChime`, en hertz et secondes.

Lance `node build.mjs`, ouvre `index.html` et clique dans le jeu pour activer le son. Vérifie que le son et le volume ♫ sont actifs.

## Repères dans le code

Les scripts JavaScript classiques partagent le même environnement global. [src/index.html](src/index.html) définit leur ordre de chargement, repris par [build.mjs](build.mjs). Ajoute les nouveaux scripts avant `core/boot.js`, qui démarre le jeu.

| Dossier | Contenu |
| --- | --- |
| [core](src/core/) | Boucle du jeu, réseau des machines, navigation et commandes tactiles |
| [machines](src/machines/) | Mécanismes, transmission, organes et dessin de la salle |
| [chamber](src/chamber/) | Vue 3D, tendons et interface démontable |
| [forest](src/forest/) | Créatures, cycle jour et nuit, rendu de la forêt |
| [mine](src/mine/) | Terrain destructible, ressources, fabrication et éclairage |
| [revers](src/revers/) | Salles derrière les machines, fouille, combat et extraction des yeux |
| [audio](src/audio/) | Musique des machines et ambiance de la forêt |

Les graphismes extraits se retouchent dans [src/assets/](src/assets/README.md). Garde le PNG, les dimensions et la disposition des cases.

La mise en page et les adaptations mobiles sont dans [game.css](src/game.css).

<details>
<summary>Tester une zone directement (spoilers)</summary>

Ajoute un fragment à l’URL, par exemple `src/index.html#mine`. La partie normale est sauvegardée localement dès le début. À partir de la forêt, chaque lien de démo conserve sa propre partie, séparée de la partie normale. Rouvre le même lien dans le même navigateur pour reprendre.

Après la révélation de la machine en 3D, utilise la molette ou pince l’écran à deux doigts pour reculer. Fais glisser la machine pour la tourner, puis zoome sur la face qui t’intéresse. L’écran arrière montre la zone de plateforme en cours.

[Main](https://remisarrailh.github.io/mue/#main) · [Tendons](https://remisarrailh.github.io/mue/#tendons) · [Éveil](https://remisarrailh.github.io/mue/#eveil) · [Forêt](https://remisarrailh.github.io/mue/#foret) · [Mine](https://remisarrailh.github.io/mue/#mine) · [Le Revers](https://remisarrailh.github.io/mue/#revers) · [La route de soie](https://remisarrailh.github.io/mue/#chenille)

### Le Revers

Déplace-toi avec les flèches ou ZQSD. Sur téléphone, utilise le stick à gauche et pince dans le haut de l’écran pour retrouver la vue 3D.

| Action | Clavier et souris | Tactile |
| --- | --- | --- |
| Ouvrir un coffre ou intervenir sur un œil | E | AGIR |
| Ouvrir le sac | B ou I | SAC |
| Charger une arme | R | CHARGE |
| Riposter pendant une manipulation | Espace | TIR |
| Déposer les yeux au centre du refuge | Maintenir E | Maintenir AGIR |

Commence par équiper le sac dans le coffre du refuge. Touche les objets révélés ou glisse-les vers une case. Une arme occupe une case, chaque œil aussi. Les balles se cumulent dans une case. Au refuge, une fois la fouille terminée, tu peux déposer ou reprendre jusqu’à six balles à la fois. Le coffre conserve les balles après une extraction ou une mort et se réapprovisionne à hauteur de 18 si nécessaire. Dans la salle IV, abrite-toi derrière les murs pour éviter l’onde du Cœur.

Chaque salle active accueille quatre ou cinq parasites. Seuls tes tirs peuvent les blesser. Le refuge se verrouille derrière toi. Rapporte un œil pour y entrer. Le dépôt du huitième œil déclenche la [cinématique de sortie](https://remisarrailh.github.io/mue/#envol). Ce lien utilise une sauvegarde séparée. Une fois le dernier plan atteint, utilise Revoir ou la touche R pour relancer la scène. La vue 3D et la cinématique partagent le modèle et les textures de `src/chamber/exterior.js`. Le travelling et la chute des pièces sont animés dans `src/revers/crossing.js`.

L’alerte rouge attire quatre parasites toutes les 1,65 secondes (14 maximum dans la salle). Avec deux yeux, six arrivent toutes les 1,15 secondes (18 maximum). À sec ou sans arme, impossible de tirer.

Le refuge et les dépôts ne rendent aucun PV. Touche un soin dans le sac et réalise trois points de suture pour récupérer jusqu’à deux PV. En cas d’interruption, tu gardes le soin et il faut reprendre la suture depuis le début.

À zéro PV, choisis « Nouvelle enveloppe » ou appuie sur Entrée pour repartir au refuge. Le sac et son contenu sont perdus. Les yeux déposés, les outils sécurisés et la réserve de balles restent acquis.

Glisse les cartouches une par une dans la fente. Le clic maintenu vise et tire, Espace vise automatiquement. Les manipulations ralentissent le temps et tu peux reprendre une extraction interrompue tant que tu survis à la sortie.

Les mécanismes sont dans [drives.js](src/revers/drives.js), les interactions dans [pack.js](src/revers/pack.js) et le dessin des manipulations dans [panels.js](src/revers/panels.js).

### V · La route de soie

Après la fuite, la campagne continue automatiquement sur la chenille. Le lien `#chenille` donne accès à la traversée avec une sauvegarde indépendante. Le [raccourci du boyau](https://remisarrailh.github.io/mue/#boyau) ouvre la quatrième étape dans un autre emplacement de sauvegarde. Le lien `#envol` reste consacré à la cinématique.

Sur téléphone, pince l’écran ou touche une des quatre vues. Sur ordinateur, les touches 1 à 4 et la molette permettent de régler le zoom. Touche un segment pour t’y déplacer ou marche avec les flèches. Le bouton **?** affiche un indice sur demande.

Chaque obstacle se joue directement sur la chenille. Observe ses appuis, ses antennes, les tensions dans ses pinces, les poches sous sa peau, la ligne de flottaison et son pouls. Au pied de la montagne, enroule le fil autour de son corps pour tisser le cocon.

La campagne reprend à l’étape atteinte. La nouvelle démo `#chenille` utilise une sauvegarde séparée de la version à partitions.

Les interactions sont dans [silk/game.js](src/silk/game.js) et les animations dans [silk/render.js](src/silk/render.js). La chenille partage son dessin avec la cinématique.

</details>

## Licence

[MIT](LICENSE) © 2026 Rémi Sarrailh
