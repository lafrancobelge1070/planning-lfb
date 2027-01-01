# Planning LFB

Application de réservation des salles de montage, installable sur Mac, iPhone et Android.
Chacun se connecte avec le compte Google de la société. Les réservations restent dans la feuille Google : aucune donnée n'est stockée dans ce dossier ni sur un autre serveur.

## Mise en ligne (une seule fois)

### 1. GitHub : obtenir l'adresse de l'application

1. Créez un dépôt **public** nommé `planning-lfb`.
2. Déposez-y tout le contenu de ce dossier (`index.html` doit être à la racine, avec le dossier `icons`).
3. Ouvrez **Settings > Pages**. Sous *Branch*, choisissez `main` et `/ (root)`, puis **Save**.
4. Après quelques minutes, l'adresse s'affiche : `https://VOTRE-NOM.github.io/planning-lfb/`

Le code est visible par tous, avec l'identifiant de la feuille. Le contenu de la feuille reste réservé aux comptes avec qui elle est partagée : vérifiez que son accès général est bien « Limité ».

### 2. Google Cloud : autoriser la connexion

Utilisez un compte du Google Workspace de la société, sur https://console.cloud.google.com

1. Créez un projet `Planning LFB`, rattaché à votre organisation.
2. Dans **API et services > Bibliothèque**, activez **Google Sheets API**.
3. Dans **Google Auth Platform**, renseignez le nom de l'application et choisissez l'audience **Interne**.
4. Dans **Clients**, créez un client de type **Application Web** :
   - Origine JavaScript autorisée : `https://VOTRE-NOM.github.io`
   - URI de redirection autorisé : `https://VOTRE-NOM.github.io/planning-lfb/` (la barre oblique finale compte)
5. Copiez l'**ID client**. Il finit par `.apps.googleusercontent.com`. Le code secret ne sert pas : ne le mettez pas dans GitHub.

### 3. Relier les deux

Dans GitHub, ouvrez `config.js`, cliquez sur le crayon, remplacez `A_REMPLIR.apps.googleusercontent.com` par votre ID client, puis enregistrez.

### 4. Partager

1. Partagez la feuille Google avec vos collaborateurs, en **Éditeur** pour ceux qui réservent, en **Lecteur** pour les autres.
2. Envoyez-leur l'adresse de l'application.

## Mettre à jour l'application

Dans le dépôt GitHub, **Add file > Upload files**, déposez les nouveaux fichiers, puis **Commit changes**. Ils remplacent les anciens. Fermez et rouvrez l'application après quelques minutes.

## Installation par chacun

- **iPhone** : ouvrir l'adresse dans Safari, puis Partager > Sur l'écran d'accueil.
- **Android** : ouvrir l'adresse dans Chrome, puis toucher Installer.
- **Mac** : dans Safari, Fichier > Ajouter au Dock. Dans Chrome, bouton Installer.

## Règles à respecter dans la feuille

- Dans l'application, une période de plusieurs semaines est découpée du lundi au vendredi, sauf si « Inclure le samedi et le dimanche » est coché.
- L'application ajoute des dates en bas de la feuille quand une réservation dépasse la dernière.
- L'onglet s'appelle `PLANNING`. La ligne 1 porte les noms de salles, la colonne A les dates, un jour par ligne.
- N'ajoutez pas et ne supprimez pas de ligne au milieu du calendrier.
- L'onglet `À FAIRE` contient la liste TODO. Pour ajouter une personne, écrivez son nom dans la colonne « Personnes ».
- PRÉSENCES occupe trois colonnes côte à côte : seule la première porte un titre.
- L'onglet masqué `APP_LIBELLES` mémorise comment découper certains libellés en film, montage et production. Ne le supprimez pas.
- Les réservations commencées il y a plus de 60 jours sont en lecture seule dans l'application.

## En cas de problème

| Message | Solution |
| --- | --- |
| `redirect_uri_mismatch` | L'URI de redirection de l'étape 2 doit être exactement l'adresse de l'application |
| `org_internal` | La personne utilise un compte Google hors de la société |
| Pas accès à la feuille | Partager la feuille avec ce compte |
| Application bloquée par l'administrateur | L'administrateur Google Workspace doit autoriser l'application |
