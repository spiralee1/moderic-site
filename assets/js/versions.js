/* ══════════════════════════════════════════════════════════════════════════
   MONTHERIK SOFTWARE — les versions publiées, et leurs fichiers
   ──────────────────────────────────────────────────────────────────────────
   C'EST LE SEUL FICHIER À MODIFIER quand une version paraît. La page
   « telecharger.html » lit ce tableau et se dessine toute seule : les portes
   Windows / Android, la version retenue, le lien du fichier, sa taille, son
   empreinte.

   UNE VERSION SANS LIEN EST AFFICHÉE « LIEN À VENIR » : on peut donc annoncer la
   version courante — 4.0.12 aujourd'hui — avant que son fichier soit déposé,
   sans écrire une adresse qui n'existe pas encore. Le jour du dépôt, on remplit
   `url`, `taille` et `sha256` : le bouton apparaît, rien d'autre à toucher.

   TROIS RÈGLES DE TENUE, à respecter à chaque publication :
     1. une version nouvelle se met EN HAUT de sa liste : c'est la première que
        le visiteur voit, et celle que le bouton « Télécharger » du site sert ;
     2. on écrit toujours la taille ET le sha256 : c'est ce qui permet au
        visiteur de vérifier que le fichier reçu est bien le nôtre
        (Windows : certutil -hashfile <fichier> SHA256) ;
     3. on ne supprime pas une version, on la garde : une pharmacie peut avoir
        besoin de réinstaller celle qu'elle utilise. Une version retirée se
        marque `retiree: true` et n'est plus proposée.

   L'ADRESSE D'UN FICHIER est celle d'une Release GitHub :
     https://github.com/<compte>/<dépôt>/releases/download/<étiquette>/<fichier>
   ══════════════════════════════════════════════════════════════════════════ */
window.PHARMACAISSE_VERSIONS = {

  /* ── ce qui ne change pas d'une version à l'autre ── */
  application: {
    nom: 'PharmaCaisse POS',
    editeur: 'Montherik Software',
    paquet: 'com.montherik.pharmacaisse',
    /* Une seule version à l'écran. Le client : « les anciennes versions peuvent
       être source de complication pour l'utilisateur ». On garde la trace des
       fichiers publiés dans les listes ci-dessous — rien ne se perd — mais la page
       ne montre QUE la version courante. Passer à true les réafficherait toutes. */
    afficherAnciennes: false,
    depot: 'https://github.com/kisalu-service/pharmacaisse-telechargements',
    page: 'pharmacaisse-pos.html'
  },

  /* ── ANDROID ──
     La plus récente en premier. `taille` et `sha256` peuvent rester vides : le lien
     s'affiche quand même, la ligne technique disparaît simplement. */
  android: [
    {
      version: '4.0.12',
      date: '2026-12-04',
      taille: '61,8 Mo',
      sha256: 'dbc14006aeffce49552d9d7711b0ebfd43b31b76628f8dd75e660713f95c4ddb',
      note: 'La version courante.',
      /* 4.0.12 : on sert le fichier DE LA VERSION NOMMÉE, pas l'adresse
         « latest » — elle a déjà désigné une autre version par le passé.
         Le fichier fait 64 811 114 octets (61,8 Mo) et sa somme est celle
         publiée dans le SHA256SUMS.txt de la Release android-4.0.12. */
      url: 'https://github.com/kisalu-service/pharmacaisse-telechargements/releases/download/android-4.0.12/PharmaCaisse-POS-Android-4.0.12.apk'
    },
    {
      version: '4.0.10',
      date: '2026-12-03',
      taille: '61,8 Mo',
      sha256: '7fff442aab941ddf2cab754f384238a6e88d7c74308e8e62634b3cc937f2b4e6',
      note: 'Pour réinstaller la version précédente.',
      url: 'https://github.com/kisalu-service/pharmacaisse-telechargements/releases/download/android-4.0.10/PharmaCaisse-POS-Android-4.0.10.apk'
    },
    {
      version: '4.0.5',
      date: '2026-12-02',
      taille: '112 Mo',
      sha256: 'd3cc69563811d317a33b67e7be09f226b12f06715c10cc304b88ab6e6e2adcf8',
      note: 'La dernière version publiée — utilisable tout de suite.',
      url: 'https://github.com/kisalu-service/pharmacaisse-telechargements/releases/download/android-4.0.5/PharmaCaisse-POS-Android-4.0.5.apk'
    },
    {
      version: '4.0.4',
      date: '2026-12-02',
      taille: '112 Mo',
      sha256: '',
      note: 'Pour réinstaller une version précédente.',
      url: 'https://github.com/kisalu-service/pharmacaisse-telechargements/releases/download/android-4.0.4/PharmaCaisse-POS-Android-4.0.4.apk'
    },
    {
      version: '4.0.3',
      date: '2026-12-02',
      taille: '112 Mo',
      sha256: '',
      note: '',
      url: 'https://github.com/kisalu-service/pharmacaisse-telechargements/releases/download/android-4.0.3/PharmaCaisse-POS-Android-4.0.3.apk'
    },
    {
      version: '4.0.2',
      date: '2026-12-02',
      taille: '112 Mo',
      sha256: '',
      note: '',
      url: 'https://github.com/kisalu-service/pharmacaisse-telechargements/releases/download/android-4.0.2/PharmaCaisse-POS-Android-4.0.2.apk'
    },
    {
      version: '4.0.1',
      date: '2026-12-01',
      taille: '112 Mo',
      sha256: 'd1d87d5206e624f15aa2dc68d3c99858c3af0832811009aa0c8823be528e6e52',
      note: 'La première version publiée.',
      url: 'https://github.com/kisalu-service/pharmacaisse-telechargements/releases/download/android-4.0.1/PharmaCaisse-POS-Android-4.0.1.apk'
    }
  ],

  /* ── WINDOWS ──
     Pour l'instant vide : la page affiche « Bientôt disponible » sur la porte
     Windows, sans lien mort. Le jour où l'installeur est déposé, on ajoute un
     objet ici — rien d'autre à toucher. */
  windows: []

  /* ── UNE VERSION PARAÎT ? ──
     Android 4.0.12, par exemple — il suffit de la poser en tête de `android` :

       { version: '4.0.10', date: '2026-12-10', taille: '112 Mo',
         sha256: '…', note: 'La version courante.',
         url: 'https://github.com/kisalu-service/pharmacaisse-telechargements/releases/download/android-4.0.10/PharmaCaisse-POS-Android-4.0.10.apk' }

     Tant que la Release n'existe pas, ce lien renverrait une erreur : on ne
     déclare donc une version QU'APRÈS l'avoir publiée sur GitHub. */
};
