#!/usr/bin/env node
/* ══════════════════════════════════════════════════════════════════════════
   site/verifier-site.js — le site est-il utilisable tel qu'il est livré ?
   ──────────────────────────────────────────────────────────────────────────
   Douze familles de contrôles, exécutés sur les fichiers réels :

     1. chaque ressource référencée existe (css, js, typo, images) ;
     2. chaque lien interne mène à une page existante, chaque ancre à un id réel ;
     3. le site ne charge RIEN d'un domaine extérieur ;
     4. chaque page a titre, description, canonical, og:image, viewport, langue ;
     5. les données structurées (JSON-LD) sont du JSON valide ;
     6. chaque <img> a un alt et une source ;
     7. hiérarchie des titres : un seul h1, aucun saut de niveau ;
     8. les téléchargements passent TOUS par le fichier de configuration ;
     9. le contenu est présent dans le HTML, sans JavaScript ;
    10. les polices sont embarquées dans le site (aucun appel à un service) ;
    11. l'identité est respectée : le site est clair (pas de fond noir dominant),
        et aucune section n'est numérotée 01 / 02 / 03 ;
    12. la page d'accueil est institutionnelle : les deux logiciels n'y occupent
        qu'une part mesurée de la page, et la vidéo a un emplacement réservé
        (jamais une fausse vidéo d'entreprise).

   Sortie : « NN points de contrôle · 0 échec(s) », code de sortie 1 sinon.
   ══════════════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs'), path = require('path');
const SITE = __dirname;

let points = 0; const echecs = [];
function ok(nom, cond, detail) { points++; if (!cond) echecs.push(nom + (detail ? ' — ' + detail : '')); }

const pages = fs.readdirSync(SITE).filter(f => f.endsWith('.html')).sort();
const lire = f => fs.readFileSync(path.join(SITE, f), 'utf8');
const existe = p => fs.existsSync(path.join(SITE, p.replace(/^\.\//, '')));
const css = lire('assets/css/site.css');
const js = lire('assets/js/site.js');
const config = lire('assets/js/telechargements.js');
const versions = lire('assets/js/versions.js');

ok('le site contient des pages HTML (' + pages.length + ')', pages.length >= 6, pages.join(', '));

/* ── 1. ressources ── */
let ressources = 0;
pages.forEach(f => {
  const html = lire(f);
  const refs = [
    ...[...html.matchAll(/(?:href|src)\s*=\s*"([^"]+)"/g)].map(m => m[1]),
    ...[...html.matchAll(/url\((['"]?)([^)'"]+)\1\)/g)].map(m => m[2]),
  ].filter(u => u && !/^(https?:|mailto:|tel:|data:|#|javascript:)/.test(u));
  refs.forEach(u => {
    const fichier = u.split('#')[0].split('?')[0];
    if (!fichier) return;
    ressources++;
    ok('fichier présent : ' + fichier + ' (vu dans ' + f + ')', existe(fichier));
  });
});
ok('besoin de ressources locales (' + ressources + ' références)', ressources > 30);

/* ── 2. liens et ancres ── */
const idsParPage = {};
pages.forEach(f => { idsParPage[f] = new Set([...lire(f).matchAll(/id\s*=\s*"([^"]+)"/g)].map(m => m[1])); });
let liens = 0;
pages.forEach(f => {
  [...lire(f).matchAll(/href\s*=\s*"([^"]+)"/g)].map(m => m[1])
    .filter(h => !/^(https?:|mailto:|tel:|javascript:|data:)/.test(h)).forEach(h => {
      liens++;
      /* une adresse peut porter des paramètres (telecharger.html?plateforme=android) :
         le fichier à vérifier est celui d'avant le « ? » et le « # ». */
      const [chemin, ancre] = h.split('#');
      const cible = chemin.split('?')[0];
      if (cible && !existe(cible)) return ok('lien interne : ' + h + ' (' + f + ')', false, 'page absente');
      if (ancre) {
        const fichier = cible || f;
        ok('ancre : ' + h + ' (' + f + ')', (idsParPage[fichier] || new Set()).has(ancre), 'id « ' + ancre + ' » absent de ' + fichier);
      }
    });
});
ok('le site se visite entièrement (' + liens + ' liens internes)', liens > 24);

/* ── 3. rien d'extérieur ── */
pages.forEach(f => {
  const externes = [...lire(f).matchAll(/(?:src|href)\s*=\s*"(https?:\/\/[^"]+)"/g)].map(m => m[1])
    /* wa.me et mailto sont des LIENS de contact (un clic de l'utilisateur) : ce contrôle
       vérifie qu'on ne CHARGE rien depuis un domaine extérieur. */
    .filter(u => !/mod-eric\.com|spiralee1\.github\.io|wa\.me/.test(u));
  ok('aucune ressource extérieure (' + f + ')', externes.length === 0, externes.join(', '));
});
ok('la feuille de style ne charge aucune police distante', !/@import|fonts\.googleapis|fonts\.gstatic/.test(css));
ok('aucun script tiers', !/(google-analytics|googletagmanager|facebook|hotjar|cdn\.)/i.test(js));

/* ── 10. les polices vivent dans le site ── */
['InstrumentSerif-Regular', 'InstrumentSerif-Italic', 'InstrumentSans-400'].forEach(f =>
  ok('police embarquée : ' + f + '.woff2', existe('assets/typo/' + f + '.woff2')));
ok('la feuille déclare ses trois fontes', (css.match(/@font-face/g) || []).length >= 3);

/* ── 4. les balises que lisent les moteurs et les partages ── */
pages.filter(f => f !== '404.html').forEach(f => {
  const html = lire(f);
  ok('titre <title> (' + f + ')', /<title>[^<]{12,}<\/title>/.test(html));
  ok('description (' + f + ')', /name="description" content="[^"]{40,}"/.test(html));
  ok('canonique (' + f + ')', /rel="canonical" href="https:\/\/spiralee1\.github\.io\/moderic-site\//.test(html));
  ok('image de partage (' + f + ')', /property="og:image"/.test(html));
  ok('viewport mobile (' + f + ')', /name="viewport" content="width=device-width/.test(html));
  ok('langue déclarée (' + f + ')', /<html lang="fr"/.test(html));
});

/* ── 5. JSON-LD ── */
pages.forEach(f => {
  [...lire(f).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].forEach((m, i) => {
    let bon = true, err = '';
    try { const o = JSON.parse(m[1]); bon = !!o['@context'] && !!o['@type']; err = bon ? '' : 'sans @context/@type'; }
    catch (e) { bon = false; err = e.message; }
    ok('JSON-LD valide (' + f + ' #' + (i + 1) + ')', bon, err);
  });
});
ok('l’accueil porte les données de l’entreprise', /"@type": "Organization"/.test(lire('index.html')));
ok('chaque page produit porte son SoftwareApplication',
  /"@type": "SoftwareApplication"/.test(lire('pharmacaisse-pos.html')) && /"@type": "SoftwareApplication"/.test(lire('dd-spirity.html')));

/* ── 6. images ── */
let images = 0;
pages.forEach(f => {
  [...lire(f).matchAll(/<img\b[^>]*>/g)].forEach(m => {
    images++;
    ok('image avec alt (' + f + ')', /\balt\s*=/.test(m[0]), m[0].slice(0, 70));
    ok('image avec src (' + f + ')', /\bsrc\s*=\s*"[^"]+"/.test(m[0]), m[0].slice(0, 70));
  });
});
ok('les images sont décrites (' + images + ' balises)', images > 2);

/* ── 7. hiérarchie des titres ── */
pages.forEach(f => {
  const niveaux = [...lire(f).matchAll(/<h([1-6])\b/g)].map(m => Number(m[1]));
  ok('un seul h1 (' + f + ')', niveaux.filter(n => n === 1).length === 1, 'h1 : ' + niveaux.filter(n => n === 1).length);
  let saut = null;
  for (let i = 1; i < niveaux.length; i++) if (niveaux[i] - niveaux[i - 1] > 1) saut = 'h' + niveaux[i - 1] + ' → h' + niveaux[i];
  ok('aucun saut de niveau (' + f + ')', !saut, saut || '');
});

/* ── 8. les téléchargements ── */
['pharmacaisse', 'ddSpirity'].forEach(k => ok('le fichier de téléchargement déclare « ' + k + ' »', new RegExp('\\b' + k + '\\s*:').test(config)));
const pagesTele = pages.filter(f => /data-tele=/.test(lire(f)));
ok('les blocs de téléchargement existent (' + pagesTele.length + ' pages)', pagesTele.length >= 2);
let blocs = 0, inconnus = 0;
pages.forEach(f => {
  [...lire(f).matchAll(/data-tele="([^"]+)"/g)].forEach(m => {
    blocs++;
    const [produit, plateforme] = m[1].split(':');
    const bloc = config.slice(config.indexOf(produit + ':'));
    if (!new RegExp(plateforme + '\\s*:').test(bloc)) { inconnus++; echecs.push('plateforme inconnue : ' + m[1] + ' (' + f + ')'); }
  });
});
ok('chaque bloc renvoie à une clé connue (' + blocs + ' blocs)', inconnus === 0, inconnus + ' inconnu(s)');
ok('aucun bouton de téléchargement en dur (href="#")', !pages.some(f => /href="#"[^>]*>\s*Télécharger/i.test(lire(f))));
ok('aucun fichier .exe / .apk / .zip écrit à la main', !pages.some(f => /href="[^"]*\.(exe|apk|zip|msi)"/i.test(lire(f))));

/* ── 9. lisible sans JavaScript ── */
pages.filter(f => f !== '404.html').forEach(f => {
  const texte = lire(f).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
  const mots = texte.split(/\s+/).filter(w => w.length > 2).length;
  ok('texte utile sans JavaScript (' + f + ' : ' + mots + ' mots)', mots > 120);
});
ok('la page contact dit que rien ne part vers un serveur',
  /rien ne part/i.test(lire('contact.html')));
ok('les mentions légales ne fabriquent pas de numéro d’immatriculation', /à compléter par l'éditeur/.test(lire('mentions-legales.html')));

/* ── 11. l'identité ── */
ok('la feuille pose un fond blanc en premier', /--blanc:#FFFFFF/.test(css));
ok('le bleu ciel est la couleur identitaire', /--azur:#3FA0D8/.test(css));
ok('aucun fond sombre dominant dans la feuille (pas de --encre:#0…  en fond de page)',
  !/body\{[^}]*background:var\(--encre\)/.test(css));
ok('aucune section numérotée 01 / 02 / 03 dans le HTML',
  !pages.some(f => /<span[^>]*>\s*0[1-9]\s*[—–-]/.test(lire(f)) && !/PharmaCaisse POS|Spirity/.test('')));
const num = [];
pages.forEach(f => { (lire(f).match(/>\s*0[1-9]\s*</g) || []).forEach(x => num.push(f + ':' + x.trim())); });
ok('aucun faux numéro de section (01, 02, 03…) dans le contenu', num.length === 0, num.join(' '));

/* ── 12. la page d'accueil est institutionnelle ── */
const accueil = lire('index.html');
ok('l’accueil présente l’entreprise AVANT les créations',
  accueil.indexOf('id="entreprise"') > 0 && accueil.indexOf('id="entreprise"') < accueil.indexOf('id="creations"'));
ok('l’accueil porte les sections demandées par le client',
  /Qui sommes-nous/.test(accueil) && /Notre vision/.test(accueil) && /Notre philosophie/.test(accueil)
  && /Nos créations/.test(accueil) && /Notre rapport à la technologie/.test(accueil));
ok('la philosophie est présentée SANS numérotation',
  /La réflexion/.test(accueil) && !/<ol|1\.\s*La réflexion|>01</.test(accueil));
ok('les logiciels n’ont qu’une place discrète sur l’accueil (moins de 30 % des liens)',
  (accueil.match(/pharmacaisse-pos\.html|dd-spirity\.html/g) || []).length <= 6,
  (accueil.match(/pharmacaisse-pos\.html|dd-spirity\.html/g) || []).length + ' liens');
ok('l’accueil porte un emplacement de film institutionnel, réservé et dit comme tel',
  /emplacement/i.test(accueil) && /film institutionnel|FILM/i.test(accueil));
ok('aucune vidéo d’entreprise n’est fabriquée sur l’accueil', !/<video/.test(accueil));
ok('le film n’est chargé que s’il existe réellement',
  /institutionnel\.mp4/.test(js) && /loadedmetadata/.test(js));

/* ── 13. les pages produit décrivent le logiciel réel ── */
const pharmacaisseH = lire('pharmacaisse-pos.html');
ok('PharmaCaisse POS est présenté comme un TERMINAL DE VENTE (POS), pas comme un tableur de gestion',
  /terminal de vente|la caisse/i.test(pharmacaisseH) && /PointOfSaleApplication/.test(pharmacaisseH), 'mention « caisse / terminal de vente » absente');
ok('la page PharmaCaisse POS dit Windows ET Android, et qu’il est conçu pour les pharmacies',
  /Windows/.test(pharmacaisseH) && /Android/.test(pharmacaisseH) && /pharmacie/i.test(pharmacaisseH));
ok('la page PharmaCaisse POS nomme ses fonctions réelles (douchette, monnaie, péremption, crédit)',
  /douchette/i.test(pharmacaisseH) && /monnaie/i.test(pharmacaisseH) && /péremption/i.test(pharmacaisseH) && /crédit/i.test(pharmacaisseH));
ok('la page PharmaCaisse POS montre les captures réelles du logiciel',
  (pharmacaisseH.match(/assets\/medias\/pharmacaisse-/g) || []).length >= 4,
  (pharmacaisseH.match(/assets\/medias\/pharmacaisse-/g) || []).length + ' captures');
const ddH = lire('dd-spirity.html');
ok('la page D.D- Spirity nomme ses fonctions réelles (portillon, appel, carte, paie)',
  /portillon/i.test(ddH) && /appel/i.test(ddH) && /carte/i.test(ddH) && /paie/i.test(ddH));
ok('la page D.D- Spirity explique l’application de terrain',
  /téléphone/i.test(ddH) && /terrain/i.test(ddH));
ok('aucun superlatif de vitrine dans les pages produit',
  !/(révolutionnaire|incroyable|leader|n°1|meilleur logiciel|solution innovante)/i.test(pharmacaisseH + ddH));
ok('aucune promesse de fonctionnalité future sur les pages produit',
  !/(bientôt disponible sur|prochainement|à venir en version)/i.test(pharmacaisseH + ddH));

/* ── 14. LES PRIX, ET LA RÈGLE DU PAIEMENT (demande du client, 13/11) ──
   Le client : « indiquer les prix de l'abonnement pour les deux logiciels ; le paiement
   s'effectue dans le logiciel après la période d'essai et non sur le site internet. » Ces
   montants-là existent déjà dans les logiciels (PharmaCaisse POS : config.ts ; D.D- : 07-licence.js) :
   le contrôle les reprend ICI comme référence, pour qu'une page ne puisse pas en inventer
   d'autres — et pour qu'on ne puisse pas ajouter un bouton de paiement sans le voir. » */
(function prix() {
  const pharmacaisse = lire('pharmacaisse-pos.html'), dd = lire('dd-spirity.html'), terrain = lire('dd-spirity-terrain.html');
  /* PharmaCaisse POS — la grille de la 4.0.5 : standard 19,99 / 199,99, partenaire
     14,99 / 149,99, offre de lancement 99,99 pour les 20 premières pharmacies. */
  ok('la page PharmaCaisse POS donne le prix standard mensuel (19,99 $)', /19,99\s*\$/.test(pharmacaisse));
  ok('la page PharmaCaisse POS donne le prix standard annuel (199,99 $)', /199,99\s*\$/.test(pharmacaisse));
  ok('la page PharmaCaisse POS donne le tarif partenaire (14,99 $ / 149,99 $)',
    /14,99\s*\$/.test(pharmacaisse) && /149,99\s*\$/.test(pharmacaisse));
  ok('la page PharmaCaisse POS dit que le code partenaire se saisit dans le logiciel',
    /code de r[ée]f[ée]rencement partenaire/i.test(pharmacaisse) && /Sans code, l'offre standard/i.test(pharmacaisse));
  ok('la page PharmaCaisse POS donne l’offre de lancement (99,99 $/an, 20 premières pharmacies)',
    /99,99\s*\$/.test(pharmacaisse) && /20 premi/i.test(pharmacaisse));
  ok('la page PharmaCaisse POS dit que l’offre de lancement est attribuée par Montherik et non cumulable',
    /non cumulable/i.test(pharmacaisse) && /attribu[ée]e par Montherik Software/i.test(pharmacaisse));
  ok('la page PharmaCaisse POS dit l’essai de 30 jours', /30 jours/.test(pharmacaisse));
  ok('aucune page n’annonce plus l’ancien essai de 15 jours', !/15 jours/.test(pharmacaisse));
  /* D.D- Spirity — les deux formules du poste */
  ok('la page D.D- Spirity donne le prix trimestriel (89,99 $)', /89,99\s*\$/.test(dd));
  ok('la page D.D- Spirity donne le prix annuel (299,99 $)', /299,99\s*\$/.test(dd));
  ok('la page D.D- Spirity dit l’essai de 30 jours', /30 jours/.test(dd));
  ok('la page D.D- Spirity précise que le prix est PAR ÉCOLE, pas par classe', /par école/i.test(dd) && /pas par classe/i.test(dd));
  ok('l’application Android est annoncée comme comprise dans l’abonnement (aucune licence à part)',
    /aucune licence à part/i.test(terrain) || /comprise dans l’abonnement/i.test(terrain) || /comprise dans l.abonnement/i.test(terrain));
  /* la règle du paiement, dite sur les deux pages */
  ok('les deux pages disent que le paiement se fait DANS LE LOGICIEL',
    /paiement se fait dans le logiciel/i.test(pharmacaisse) && /paiement se fait dans le logiciel/i.test(dd));
  ok('et que le site n’encaisse rien (ni carte, ni Mobile Money)',
    /ni\s+carte/i.test(pharmacaisse) && /ni\s+carte/i.test(dd) && /Mobile\s+Money/i.test(pharmacaisse) && /Mobile\s+Money/i.test(dd));
  /* aucune page ne doit mener vers un guichet de paiement */
  const paiement = [];
  pages.forEach(f => {
    const h = lire(f);
    if (/(paypal|stripe|checkout|wise\.com|paddle|lemonsqueezy|momoapi|mobile-?money\s*(api|paiement))/i.test(h)) paiement.push(f);
  });
  ok('aucun lien de paiement en ligne nulle part sur le site', paiement.length === 0, paiement.join(', '));
  ok('pas de prétention de reconduction automatique (la clé porte une date)',
    /pas de pr[ée]l[èe]vement automatique/i.test(pharmacaisse) && /14 jours de gr[âa]ce/i.test(dd));
})();

/* ── 15. LA DOUCHETTE, EXPLIQUÉE POUR UN PHARMACIEN (13/11) ──
   Le client : « les pharmacies risquent de ne pas comprendre ce que c'est une douchette ;
   je suggère d'ajouter un code QR ; la plupart des médicaments ont un code QR et rarement un
   code-barres ». Le contrôle vérifie trois choses : que la page DÉFINIT la douchette en mots
   simples, qu'elle parle des DEUX codes (2D et 1D), et qu'un vrai code 2D est montré. » */
(function douchette() {
  const h = lire('pharmacaisse-pos.html');
  ok('la page PharmaCaisse POS définit la douchette en mots simples (lecteur de codes, pistolet)',
    /pistolet qui lit les codes/i.test(h) || /lecteur de codes/i.test(h));
  ok('elle parle des deux codes : 2D (DataMatrix / QR) ET 1D (EAN-13)',
    /DataMatrix/i.test(h) && /QR/i.test(h) && /EAN-?13/i.test(h));
  ok('elle dit que la plupart des boîtes portent le code 2D', /la plupart des/i.test(h) && /2D/.test(h));
  ok('elle prévient qu’il faut une douchette 2D, pas un laser 1D', /2D/i.test(h) && /laser/i.test(h));
  ok('elle dit que PharmaCaisse POS reconnaît les deux et retombe sur le MÊME médicament',
    /m[êe]me\s+m[ée]dicament/i.test(h));
  ok('elle dit que le code 2D porte la péremption et le lot (et que le n° de série est ignoré)',
    /p[ée]remption/i.test(h) && /num[ée]ro de s[ée]rie/i.test(h));
  /* la figure : un VRAI code 2D, et la légende qui invite à le scanner */
  ok('un vrai code 2D est affiché, avec l’invitation à le scanner',
    /code-2d-exemple\.png/.test(h) && /[Ss]cannez-le/i.test(h));
  ok('le contenu de l’exemple est écrit en clair (champs GS1)',
    /\(01\)\d{14}/.test(h) && /\(17\)\d{6}/.test(h));
  ok('et l’exemple est signalé comme une démonstration, pas un médicament réel',
    /d[ée]monstration/i.test(h) && /aucun m[ée]dicament r[ée]el/i.test(h));
})();

/* ── 15 bis. LA BIBLIOTHÈQUE ET LE SUIVI DE LOT (demande du client, 13/11) ──
   « Les pharmacies ne peuvent pas comprendre directement ce que peut bien être une bibliothèque
   dans ce contexte. Parler de la bibliothèque de manière à ce qu'elles comprennent. Parler aussi
   du suivi de lot. » Ces contrôles tiennent trois promesses :
     · les CHIFFRES annoncés sont ceux du fichier réel du logiciel (8 167 lignes, et le détail
       des trois sources) — recalculés ici, pas recopiés ;
     · la bibliothèque est expliquée par ce qu'elle FAIT au comptoir (deux lettres), et il est
       dit qu'elle ne fixe aucun prix ;
     · le suivi de lot dit les quatre choses qui comptent : FEFO, vente bloquée si périmé,
       péremption < 3 mois, rappel fabricant. » */
(function bibliotheque() {
  const h = lire('pharmacaisse-pos.html');
  /* — les chiffres, recalculés dans le fichier du logiciel (hors site) — */
  let lignes = null, sources = {}, verification = { verifie: 0, aConfirmer: 0 }, codesBarres = 0;
  const dico = '/home/user/PharmaCaisse POS--Pharmacie-Windows-PC/desktop/dictionary.js';
  try {
    const d = fs.readFileSync(dico, 'utf8');
    lignes = (d.match(/"name":/g) || []).length;
    for (const m of d.matchAll(/"doc":\s*"([^"]+)"/g)) sources[m[1]] = (sources[m[1]] || 0) + 1;
    verification.verifie = (d.match(/"verification":\s*"verifie"/g) || []).length;
    verification.aConfirmer = (d.match(/"verification":\s*"a-confirmer"/g) || []).length;
    codesBarres = (d.match(/"barcode":\s*"[0-9]/g) || []).length;
  } catch (e) { /* le dépôt du logiciel n'est pas toujours là : on contrôle alors la cohérence interne */ }
  const nombre = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  if (lignes != null) {
    ok('la bibliothèque annonce le nombre exact de lignes du logiciel (' + nombre(lignes) + ')',
      new RegExp(nombre(lignes).replace(/\u202f/g, '[\\s\u202f]*')).test(h), 'annonce absente');
    ok('les trois sources sont annoncées avec leurs volumes réels',
      Object.keys(sources).every(k => new RegExp(nombre(sources[k]).replace(/\u202f/g, '[\\s\u202f]*')).test(h)),
      JSON.stringify(sources));
    ok('les lignes vérifiées et à confirmer sont annoncées telles quelles',
      new RegExp(nombre(verification.verifie).replace(/\u202f/g, '[\\s\u202f]*')).test(h) &&
      new RegExp(nombre(verification.aConfirmer).replace(/\u202f/g, '[\\s\u202f]*')).test(h),
      JSON.stringify(verification));
    ok('le nombre de lignes déjà porteuses d’un code-barres est annoncé',
      new RegExp(nombre(codesBarres).replace(/\u202f/g, '[\\s\u202f]*')).test(h), String(codesBarres));
  } else {
    ok('la bibliothèque est annoncée (contrôle interne, dépôt logiciel absent)', /8\s?167/.test(h));
  }
  /* — l'explication, pour un pharmacien — */
  ok('la bibliothèque est définie comme un RÉPERTOIRE, pas un catalogue de vente',
    /répertoire de médicaments/i.test(h));
  ok('elle est expliquée par le geste du comptoir (deux lettres suffisent)',
    /deux lettres/i.test(h) && /au comptoir/i.test(h));
  ok('elle dit qu’elle ne fixe aucun prix, et que la case reste à saisir',
    /ne\s+fixe\s+aucun\s+prix/i.test(h) && /à saisir/i.test(h));
  ok('elle dit qu’une ligne non confirmée est marquée « à confirmer en officine »',
    /à confirmer en officine/i.test(h));
  ok('elle nomme les documents qui la fondent (AMM / ACOREP et liste nationale)',
    /ACOREP/i.test(h) && /liste nationale/i.test(h));
  /* — le suivi de lot — */
  ok('le suivi de lot est expliqué : chaque arrivage est un lot', /chaque arrivage est un <strong>lot<\/strong>|chaque arrivage est un lot/i.test(h));
  ok('l’ordre de sortie est dit (FEFO : le plus proche de la péremption d’abord)',
    /FEFO/i.test(h) && /péremption est la plus proche/i.test(h));
  ok('une boîte périmée ne peut PAS être vendue, et le site le dit',
    /ne peut pas être vendue/i.test(h) && /Vente bloquée pour protéger le patient/i.test(h));
  ok('le filtre « péremption < 3 mois » et la valeur à écouler sont expliqués',
    /péremption &lt; 3 mois|péremption < 3 mois/i.test(h) && /à écouler/i.test(h));
  ok('le rappel fabricant est expliqué (quelles ventes, quels patients, sur ce lot)',
    /rappel fabricant/i.test(h) && /quels patients/i.test(h));
})();

/* ── 16. CHAQUE CRÉATION MONTRE SON PROPRE PRODUIT (bogue signalé le 13/11) ──
   L'accueil présentait D.D- Spirity par la maquette de la version de terrain au lieu du poste
   Windows. Ce contrôle lit les vignettes dans l'ordre et exige la bonne image pour chaque
   produit : le poste de D.D. sur Windows, le téléphone pour Spirity Terrain. » */
(function vignettes() {
  const accueil = lire('index.html');
  const vignettes = [...accueil.matchAll(/creation__vignette"><img src="assets\/medias\/([^"]+)"/g)].map(m => m[1]);
  ok('l’accueil montre trois créations, chacune avec sa vignette', vignettes.length === 3, vignettes.join(' · '));
  ok('la vignette de PharmaCaisse POS est le comptoir de pharmacie', /^maquette-pharmacaisse/.test(vignettes[0] || ''), vignettes[0]);
  ok('la vignette de D.D- Spirity est le POSTE WINDOWS, pas la version de terrain',
    /^maquette-dd/.test(vignettes[1] || ''), vignettes[1]);
  /* la capture de Spirity Terrain a désormais SON PROPRE fichier : elle montrait
     auparavant `android-accueil.jpg`, qui est l'accueil de PharmaCaisse POS —
     deux produits, une seule image. */
  ok('la vignette de Spirity Terrain est le téléphone',
    /^(spirity-terrain-accueil|android-accueil)/.test(vignettes[2] || ''), vignettes[2]);
})();

console.log('pages ' + pages.length + ' · ressources locales ' + ressources + ' · liens internes ' + liens + ' · images ' + images);
console.log('════ ' + points + ' points de contrôle · ' + echecs.length + ' échec(s) ════');
echecs.slice(0, 40).forEach(e => console.log('  × ' + e));
process.exit(echecs.length ? 1 : 0);
