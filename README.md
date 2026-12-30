# Gabin Rolland-Bertrand · Circuit de la Sarrée

Portfolio personnel sous la forme d'une visite 3D du circuit de karting Fun Kart, au Bar-sur-Loup. On explore le site librement, en français ou en anglais, et chaque lieu présente une partie de mon parcours entre développement logiciel et sport automobile.

![Vue générale du circuit en 3D](docs/vue-generale.jpg)

- Huit lieux à visiter, dont le hangar, l'accueil, le podium, le paddock et les circuits.
- Bâtiment, pistes, stands et paddock modélisés dans le code d'après des photos du site, sans fichier 3D externe.
- Navigation à la souris, au clavier ou au doigt, sur ordinateur et sur mobile.
- Guide en HTML pour consulter les textes sans la 3D.

Construit avec React, TypeScript, Three.js et Vite.

**État du projet :** l'extérieur du site est en place. Les intérieurs, les fiches de projets, les résultats, le CV et les coordonnées restent à ajouter.

| Le paddock | Le plan du circuit |
| --- | --- |
| ![Paddock avec ses karts](docs/paddock.jpg) | ![Circuit vu du dessus](docs/plan.jpg) |

## Démarrer

Installer Node.js 22.12 ou plus récent et npm. Le projet a été vérifié sous Windows avec Node.js 24.11.1. Depuis la racine du dossier, exécuter les commandes suivantes.

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Ouvrir [la visite en français](http://127.0.0.1:5173/fr) ou [la visite en anglais](http://127.0.0.1:5173/en). Vite indique le port choisi si 5173 est occupé. La racine détecte la langue du navigateur, puis mémorise le choix. Les références ne sont pas nécessaires pour lancer la scène.

| Commande | Fonction |
| --- | --- |
| `npm run typecheck` | Vérification TypeScript sans émission |
| `npm run lint` | Vérification ESLint |
| `npm run build` | Vérification TypeScript et création de `dist/` |
| `npm run preview` | Prévisualisation du dernier build |
| `npm test` | Contrôle géométrique des deux niveaux puis test du build existant avec Playwright et Chrome installé. Le test démarre et arrête son serveur local. Pour Edge, définir `$env:BROWSER_CHANNEL = 'msedge'` sous PowerShell. |

## Explorer la scène

- Cliquer sur la miniature de piste en bas à droite ou ouvrir [le plan général](http://127.0.0.1:5173/fr#map). Le bouton en forme d'œil permet de masquer les repères. Une [capture du plan](docs/plan.jpg) est disponible hors ligne.
- Glisser avec le bouton gauche pour tourner, avec le droit pour déplacer la cible, et utiliser la molette pour zoomer. Sur écran tactile, utiliser un doigt pour tourner et deux pour rapprocher ou décaler la vue.
- Après avoir placé le focus sur la scène, utiliser les flèches pour tourner, Maj + flèches pour déplacer, + et − pour zoomer. Échap ferme un panneau, passe l'introduction ou ramène à la vue générale. La flèche circulaire rétablit le cadrage de la vue active.
- Les huit destinations sont disponibles dans le menu et par URL, de `/fr#01` à `/fr#08`. Une partie des étiquettes est masquée selon la distance et l'espace disponible. Le guide du site expose les textes en HTML. En cas d'échec de WebGL, le guide s'affiche automatiquement.
- L'introduction de 4,5 secondes se joue une fois par session d'onglet lors d'une entrée par la vue générale. Les liens directs, la réduction des animations et le bouton de saut permettent de l'éviter.

Les vues de contrôle montrent [l’implantation vue du parking](docs/drone.jpg), [la mini-piste](docs/mini-piste.jpg), [la façade arrière](docs/arriere.jpg), [la sortie des stands](docs/raccord.jpg), [le podium devant les gradins](docs/gradins.jpg) et [le paddock](docs/paddock.jpg). Le dénivelé de 1,04 m est estimé d’après les six marches. Les [références et hypothèses](docs/references.md) distinguent les observations des approximations.

## Architecture

React et TypeScript gèrent les textes, les panneaux et la navigation. Three.js est importé à la demande. L'API directe permet de regrouper les objets répétitifs, de séparer les parties du bâtiment et de contrôler le rendu à la demande. OrbitControls, les API natives du navigateur et CSS couvrent les besoins actuels sans couche de rendu supplémentaire, routeur externe ni serveur applicatif.

| Chemin | Responsabilité |
| --- | --- |
| `src/app/` | Interface, historique, étapes du chargement et destinations |
| `src/components/`, `src/styles/` | Plan vectoriel issu des tracés et présentation responsive |
| `src/config/` | Géométrie, caméras, qualité et modèles de remplacement |
| `src/data/`, `src/locales/` | Profil, inventaire de projets et traductions |
| `src/scene/core/` | Cycle de vie WebGL, contrôle caméra, primitives instanciées et calage |
| `src/scene/environment/` | Terrain, texture, couvert végétal, ciel et lumière |
| `src/scene/tracks/` | Courbes, bandes, vibreurs et protections |
| `src/scene/buildings/`, `src/scene/objects/` | Éléments du bâtiment, podium, stands et véhicules |
| `tests/layout.mjs` | Contrôles de hauteur, de dégagement et de sens du podium |
| `tests/browser.mjs` | Contrôles de navigation, de mise en page et mesures |
| `public/` | Monogramme et notices de tiers. Les médias privés restent à l'extérieur de ce dossier. |

## Contenus et traductions

Dans `src/data/profile.ts`, ajouter un élément à `projects`. Choisir un identifiant unique stable, un titre français et un titre anglais. Exemple de forme à adapter avant de l'utiliser.

```ts
{ id: 'identifiant-unique', fr: 'Titre français', en: 'English title' }
```

Le panneau Projets suit la liste. Aucun statut ni rattachement à un kart n'est déduit. Les fiches éditoriales et les URLs de projets relèvent des phases suivantes. Les champs vides de `profile` affichent un message d'attente. Après validation, placer le CV dans `public/documents/`, renseigner `cv` avec un chemin commençant par `/documents/`, puis renseigner les autres champs autorisés.

Pour ajouter une traduction, définir la clé dans `fr` et dans `en` de `src/locales/index.ts`, puis lire `t.maCle` dans le composant. Le type du dictionnaire anglais impose les mêmes clés. Conserver le même ordre de zones dans les deux langues et dans `camera-presets.ts`. Les inscriptions physiques sur le site restent en français.

## Modifier le circuit et les modèles

- Corriger les couples de pixels des lignes centrales dans `src/config/track-layouts.ts`. La largeur est en mètres. Revoir ensuite dégagements et protections, car leurs bornes sont exprimées en fractions de longueur.
- Régler échelle, origine, orientation, dimensions, accès et parvis dans `src/config/site-layout.ts`. Placer les vues et les repères dans `src/config/camera-presets.ts`.
- Ouvrir [l'outil de calage en développement](http://127.0.0.1:5173/fr?debug#map). Charger si besoin le JPG vertical local, régler l'opacité, modifier les valeurs et exporter le JSON. Le fichier est une aide à la saisie manuelle. Aucune sauvegarde automatique.
- Pour remplacer un élément, déposer son GLB autonome dans `public/models/` puis ajouter une entrée à `replacements` dans `src/config/models.ts`. Les étapes d'export Blender et les repères sont décrits dans [la note de modélisation](docs/modeling.md).

## Déployer sur un VPS

Exécuter `npm ci`, puis `npm run lint`, `npm run build` et `npm test`. Transférer uniquement le contenu de `dist/` à la racine publique d'un site statique. Configurer le repli de `/fr` et `/en` vers `index.html`. Vérifier les liens directs et les ressources après transfert. Voir [la procédure Nginx](docs/deployment.md) et [les mesures et limites](docs/verification.md).

Les photos, vidéos et plans sont exclus du build. Les matériaux et formes livrés sont procéduraux. Les notices de React, Three.js, Lucide, Manrope et IBM Plex Mono sont dans [THIRD_PARTY.txt](public/THIRD_PARTY.txt). Les références de marque servent à situer le portfolio personnel. Aucun logo partenaire ni flux réel n'est intégré.
