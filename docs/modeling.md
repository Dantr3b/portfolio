# Modélisation et calage

## Repères

Une unité Three.js représente environ un mètre. Sur la vue verticale de 1 600 × 899 pixels, `u` va vers la droite et `v` vers le bas. La conversion `plan([u,v])` donne `X = (u - 884) × 0,21` et `Z = (v - 380) × 0,21`. Y désigne la hauteur. Le fichier de configuration reste la source de vérité.

Les fonctions `local(x,z)` et `at(x,y,z)` appliquent la rotation du bâtiment de 0,49 radian. En local, +Z pointe vers les gradins, −X vers les deux baies de service. L'enveloppe haute de départ mesure 16,8 × 15,5 m. Le soubassement vaut 1,04 m, les hauteurs sont de 3,38 et 3,12 m. Les détails de menuiserie et le mobilier restent ajustables dans les modules de construction. Toute forte modification du plan impose de revoir les ouvertures, les rampes et les caméras.

## Tracés et protections

Les courbes de Catmull-Rom centripètes passent par les points saisis. Les bandes sont générées avec des normales dans le plan horizontal. Les quatre boucles `grand`, `ouest`, `junior` et `mini` sont complétées par dix voies ouvertes. Les points après la limite droite de l'image sont dans le même repère extrapolé.

- `runoffs` utilise le début et la fin entre 0 et 1, le côté −1 ou +1 et la largeur maximale.
- `walls` utilise les mêmes bornes, le côté et un type parmi `blocks`, `tyres` et `rail`.
- Le côté positif suit la normale (−tangente Z, tangente X). En cas d'inversion des points, les côtés changent de signe.
- Les boucles restent horizontales. Les faibles écarts entre matériaux évitent le scintillement. Les rayons et longueurs restent des estimations.

## Niveaux et implantation

`src/config/elevation.ts` définit `levelAt(X,Z)` dans le repère du monde. Les sommets du terrain, des chaussées, des protections et des aires de service suivent cette surface. Les objets des stands et du paddock sont positionnés depuis la dalle haute. Les gradins relient les deux niveaux.

| Partie | Hauteur de référence |
| --- | --- |
| Grande piste, ses stands et boucle intermédiaire (`ouest`) | 0 m |
| Bâtiment, piste enfant (`junior`), mini-piste, stands enfant et intermédiaires, paddock | +1,04 m |
| Voies `stands`, `sortie`, `paddock` et `retour-paddock` | Départ haut puis descente vers la piste |

La valeur `building.base` reprend la hauteur estimée des six marches du parvis. Les pentes sont interpolées, sans relevé topographique. Les tracés de la mini-piste et de son emprise au sol, sans clôture, sont respectivement dans `track-layouts.ts` et `site-layout.ts`. La largeur conservée est de 2,35 m. Le podium reprend l’axe du grillage `trackFenceZ`. Ses trois marches se trouvent du côté +Z, face à la piste.

Les stands de la piste intermédiaire suivent la vue verticale : parc à karts fermé par des blocs, entrée à gauche (`sortie` de la piste), îlot triangulaire et voie `stands` le long de l’auvent. Leur sol, leurs blocs et leur grillage sont définis par `pitPavement`, `pitWalls` et `pitFence` dans `track-layouts.ts`. Ils sont décalés de quelques mètres par endroits pour s’ajuster au parvis modélisé.

Les stands de la grande piste comprennent un auvent métallique, une file de karts, la voie `stands-grand` entre deux rangées de blocs et la sortie `sortie-grand`. Ceux de la piste enfant (`stands-enfant`) longent son premier virage. Leurs sols (`grandPits`, `juniorPits`), leurs karts (`pitQueues`) et les murs de pneus (`tyreWalls`) sont dans `track-layouts.ts`.

Le paddock suit aussi la vue verticale : murets, places pour karts sans véhicule, grillage au sud et passage vers le podium. La route se sépare autour d’un îlot de blocs. La voie `paddock` rejoint la grande piste, la voie `retour-paddock` en revient. La bande bleue de ce virage est peinte sur la piste. Les contours `paddock…` se trouvent dans `track-layouts.ts`. La plateforme haute s’arrête à la ligne du grillage.

La façade côté paddock comporte les portes fermées de l’atelier (deux vantaux battants) et du hangar (porte à lames), identiques côté stands, une fenêtre haute, une enseigne redessinée, un ascenseur et la devanture du magasin sous le palier. Ces ouvertures complètent les baies de service côté stands. L’enseigne ronde est reprise au-dessus du hangar côté stands. L’escalier extérieur reprend la largeur de la cage d’ascenseur (`building.liftWidth`). Les portes d’ascenseur et les accès sont statiques.

## Calage local

En développement, ouvrir `/fr?debug#map`. La grille est graduée tous les deux mètres. Les axes jaunes matérialisent les lignes centrales, les volumes orange délimitent le bâtiment et les segments bleus relient repères et caméras. Les coordonnées du curseur sont projetées sur le profil des deux niveaux du site. Elles ne mesurent pas la hauteur des objets.

Le sélecteur d'image utilise un objet local temporaire. Employer `references/exterieur/Vue aérienne.jpg` au format original. Effacer l'image en rechargeant la page. Pour un pointage plus vertical, tourner la caméra vers le haut jusqu'à la limite. Le mode plan conserve une légère inclinaison.

L'éditeur agit sur la transformation du groupe principal et, indépendamment, sur la position de chaque repère. Il ne recalcule pas l'architecture, les angles de prise de vue ni les coordonnées des pistes. L'export inclut transformations, repères, caméra courante et tracés. Reporter les corrections retenues dans la configuration. Un rechargement ou un changement de qualité peut faire perdre des essais. Le code de calage est exclu de la production.

## Remplacement par un modèle Blender

1. Travailler en unités métriques, à l'échelle 1. Placer l'origine à l'emplacement du pivot du groupe visé, appliquer rotation et échelle et contrôler normales, UV et matériaux. Nettoyer les objets invisibles, données personnelles et logos non autorisés.
2. Exporter la sélection en glTF binaire GLB avec +Y vers le haut et les textures incluses. Utiliser des textures de taille raisonnable et des matériaux PBR simples. Le chargeur actuel vise les GLB statiques sans décodeur Draco, KTX2 ou Meshopt.
3. Déposer par exemple `public/models/podium.glb` et ajouter cette entrée dans le tableau de `src/config/models.ts`.

```ts
{ group: 'Treillis', url: '/models/podium.glb', offset: [0, 0, 0], yaw: 0, scale: 1 }
```

4. Le groupe `Treillis` inclut la dalle, la structure, le fond et les marches. Il est déjà orienté et positionné. Pour le remplacer partiellement, séparer d'abord ses éléments dans des groupes `Kit` distincts. `Karts stationnés` regroupe le parc actuel en coordonnées locales du bâtiment. `Toit`, `Terrasse` et `Garde-corps` sont indépendants.
5. Le chargement est différé et le groupe généré reste visible en cas d'échec. Ne pas configurer deux remplacements pour un même groupe ou un parent et son enfant en même temps. Vérifier les ombres, les axes, l'emprise et le coût sur mobile. Archiver la provenance et la licence de la ressource.

Les textures de vitrage simulent le reflet du vallon. Les couronnes de végétation sont des découpes de feuillage procédural orientées vers la caméra avec troncs et branches en volume. Les équipements et véhicules sont des approximations. Aucun fichier Blender ni modèle externe de production n'a été livré avec les références.
