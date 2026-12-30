# Publication statique sur VPS

Le site cible la racine d'un domaine. Aucun backend, cookie d'authentification ni service cloud n'est requis. Le serveur Vite est réservé au développement et à la prévisualisation locale.

1. Lancer les validations indiquées dans le README. Tester `npm run preview`.
2. Créer un répertoire de version distinct sur le VPS, par exemple `/var/www/portfolio/releases/phase-2`. Transférer uniquement les fichiers contenus dans `dist/`. Conserver l'ancienne version pour le retour arrière.
3. Pointer le répertoire public `/var/www/portfolio/current` sur la version vérifiée. Dans le bloc Nginx du domaine, adapter les directives ci-dessous. Configurer HTTPS selon l'environnement du VPS.

```nginx
root /var/www/portfolio/current;
index index.html;

location /assets/ {
    try_files $uri =404;
    add_header Cache-Control "public, max-age=31536000, immutable";
}

location = /index.html {
    add_header Cache-Control "no-cache";
}

location ~ ^/(fr|en)/?$ {
    try_files $uri /index.html;
}

location / {
    try_files $uri $uri/ =404;
}
```

4. Contrôler la configuration avec `nginx -t`, puis recharger Nginx sur le serveur autorisé. Activer la compression des CSS et JavaScript si elle n'est pas déjà gérée.
5. Vérifier l'accès initial, le rechargement des routes `/fr#map` et `/en#05`, les polices, le mode de secours et la réponse 404 pour un fichier inexistant. Les fragments sont interprétés côté navigateur.
6. Ne transférer ni les références ni le répertoire de travail. Relire le profil, confirmer les droits sur tout nouvel élément et vérifier le contenu de `dist/` avant publication.

Le projet ne contient aucun accès au serveur. Aucun déploiement distant n'a été exécuté.
