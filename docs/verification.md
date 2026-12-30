# Contrôle du modèle extérieur

Environnement de test local sous Windows, Node.js 24.11.1, Chrome 159.0.8154.113 sans interface graphique via Playwright. Le rendu WebGL2 a utilisé ANGLE et Direct3D 11 sur une NVIDIA Quadro P2000.

## Résultats

- `npm run typecheck`, `npm run lint`, `npm run build` et `npm test` réussis. Le fichier JavaScript le plus lourd pèse environ 340 Ko avant compression, 84 Ko en gzip. La distribution comprend les polices et notices locales. Aucun média de référence ni module de calage dans le build.
- Examen visuel des huit zones, du plan et du cadrage principal. Les captures [vue générale](vue-generale.jpg) et [plan](plan.jpg) proviennent du build de production en 1 600 × 975. Les étiquettes ont été masquées sur le plan avec la commande prévue.
- Contrôles géométriques sur 1 001 sections par tracé, à l’axe et sur les deux bords. Vérification des altitudes des boucles, des raccords en pente, du pied des gradins, de la séparation des petites pistes et de leur accès, et du sens du podium.
- Les cadrages du [podium](podium.jpg) et du [paddock](paddock.jpg) ont été contrôlés sur ordinateur et en émulation portrait. Les autres vues rapprochées de contrôle utilisent des positions de caméra temporaires en développement.
- Contrôles automatisés du chargement, de l'introduction et de son saut, d'une transition interrompue, de la navigation entre zones, du retour navigateur, du passage FR/EN, du zoom, de la rotation, des réglages, du menu, des projets, du guide, de la réduction des animations et du repli sans WebGL. Aucun échec de ressource dans ces parcours.
- Essais en 1 366 × 768 et en émulation tactile 390 × 844. Vérification des limites de l'interface lors de redimensionnements à 320 × 568, 844 × 390, 768 × 1 024, 1 024 × 680 et 1 920 × 1 080. La vérification automatique détecte les débordements de commandes et de légendes, sans garantir l'absence de toute superposition pour chaque position libre.
- En développement, superposition locale de la photo annotée, contrôle des courbes et des emplacements, modification de position et export avec 8 repères et 11 tracés. La lecture directe du plan de l'accueil par URL de développement a renvoyé 403. Les originaux ne sont pas modifiés.

## Mesures

Le dernier passage de `npm test` a mesuré les cadences moyennes suivantes sur un court mouvement de caméra. Le test alterne les rotations au clavier, contrôle les appels de dessin et relit un pixel WebGL à chaque itération. Il retient 64 intervalles après échauffement. Le moteur s'arrête lorsque la vue est immobile.

| Surface du canvas | Qualité | Images par seconde |
| --- | --- | ---: |
| 1 366 × 768 | Automatique | 147,0 |
| 1 366 × 768 | Faible | 157,9 |
| 390 × 844 en émulation tactile | Automatique | 190,6 |

Environ 3,86 secondes entre le début de la navigation locale et les commandes disponibles après clic automatisé sur le saut d'introduction. Cette durée inclut la génération des textures, le démarrage de WebGL, le clic et l'attente des polices. Elle ne constitue pas un score Lighthouse. La fréquence mesurée en mode sans interface peut dépasser la fréquence de rafraîchissement d'un écran.

## Limites de validation

La cadence sur téléphone physique, les autres cartes graphiques, Safari et Firefox, le plein écran selon les appareils et le chargement via un VPS restent à confirmer. Les réglages automatiques sont fondés sur le mode de pointage et le nombre de processeurs logiques. La qualité change à la demande. Les ombres sont calculées autour du bâtiment puis réutilisées. Les reliefs et les caméras sont des approximations, sans solveur de collision pour chaque objet du décor.

Le chargeur GLB est prévu pour les évolutions futures. Aucun actif externe définitif n'était disponible pour valider un remplacement réel. Les intérieurs, les coupes, les fiches de projets et le trafic animé ne font pas partie de cette livraison.
