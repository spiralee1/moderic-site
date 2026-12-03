/* ══════════════════════════════════════════════════════════════════════════
   LA PAGE DE TÉLÉCHARGEMENT — le choix, puis le fichier
   ──────────────────────────────────────────────────────────────────────────
   Deux étapes, dans cet ordre, et rien d'autre :

     1. le visiteur choisit sa plateforme (Android, Windows) ;
     2. il voit les versions de cette plateforme, avec leur taille, leur date et
        leur empreinte, et il clique sur le fichier qu'il veut.

   La liste des versions n'est PAS écrite ici : elle vient de `versions.js`.
   Une version nouvelle n'oblige donc à toucher qu'un seul fichier.

   Deux entrées possibles :
     · telecharger.html           → la fiche complète, choix en bas de page ;
     · telecharger.html#choisir   → on saute au choix (bouton de la page produit) ;
     · telecharger.html?plateforme=android → le choix est déjà fait, on va droit
       aux fichiers (bouton des vitrines partenaires).
   ══════════════════════════════════════════════════════════════════════════ */
'use strict';
(function () {

  var V = window.PHARMACAISSE_VERSIONS || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var NOMS = { android: 'Android', windows: 'Windows' };

  /* les mois en clair, pour une date lisible plutôt qu'un 2026-12-02 */
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août',
    'septembre', 'octobre', 'novembre', 'décembre'];
  function dateLisible(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return '';
    var j = parseInt(m[3], 10);
    return (j === 1 ? '1er' : j) + ' ' + MOIS[parseInt(m[2], 10) - 1] + ' ' + m[1];
  }

  /* une version déclarée mais pas encore déposée n'a pas d'url : elle compte
     quand même — c'est elle qui porte le numéro courant — mais elle ne propose
     pas de lien. `prete` dit si le fichier est disponible. */
  function versionsDe(plateforme) {
    var l = V[plateforme];
    if (!Array.isArray(l)) return [];
    return l.filter(function (v) { return v && v.version && !v.retiree; }).map(function (v) {
      return Object.assign({}, v, { prete: !!v.url });
    });
  }
  /* Ce que la page montre : la version courante seule, sauf si l'on décide un jour
     de nouveau d'afficher tout l'historique (application.afficherAnciennes). */
  function versionsAffichees(plateforme) {
    var l = versionsDe(plateforme);
    return (V.application && V.application.afficherAnciennes) ? l : l.slice(0, 1);
  }
  function estPrete(plateforme) {
    return versionsDe(plateforme).some(function (v) { return v.prete; });
  }

  var ICONE_TEL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 11l5 5 5-5M4 20h16"/></svg>';

  /* — les éléments de la page — */
  var zoneFichiers = $('[data-fichiers]');
  var etape = $('#fichier');
  var retenuNom = $('[data-retenu-nom]');
  var retenuDit = $('[data-retenu-dit]');
  var noteAttente = $('[data-attente-note]');

  /* ═══ le dessin des portes, d'après les données réelles ═══ */
  function peindrePortes() {
    ['android', 'windows'].forEach(function (p) {
      var porte = $('[data-porte="' + p + '"]');
      if (!porte) return;
      var pied = $('[data-porte-pied="' + p + '"]');
      var coin = $('[data-porte-coin="' + p + '"]');
      var bouton = $('[data-porte-go="' + p + '"]');
      var etiquette = porte.querySelector('.tele-porte__but');
      var l = versionsAffichees(p);
      var dispo = estPrete(p);
      if (dispo) {
        porte.removeAttribute('aria-disabled');
        var v0 = l.filter(function (v) { return v.prete; })[0] || l[0];
        if (pied) { pied.className = 'tele-porte__pied'; pied.textContent = 'V' + v0.version + (v0.taille ? ' · ' + v0.taille : ''); }
        if (coin) coin.hidden = true;
        /* le bouton de la tuile annonce la version ET le format du fichier */
        if (bouton) {
          bouton.className = 'tele-porte__go';
          bouton.innerHTML = ICONE_TEL + 'Prendre le fichier · APK';
          bouton.setAttribute('data-version', v0.version);
        }
        if (etiquette) {
          etiquette.className = 'tele-porte__but';
          etiquette.innerHTML = ICONE_TEL + 'Télécharger';
        }
      } else {
        porte.setAttribute('aria-disabled', 'true');
        if (pied) { pied.className = 'tele-porte__pied tele-porte__pied--attente'; pied.textContent = 'Indisponible pour le moment'; }
        if (coin) { coin.hidden = false; coin.textContent = 'Indisponible'; }
        if (bouton) { bouton.className = 'tele-porte__go tele-porte__go--attente'; bouton.textContent = 'Bientôt disponible'; }
        if (etiquette) { etiquette.className = 'tele-porte__but'; etiquette.textContent = 'Indisponible'; }
      }
    });
  }

  /* ═══ l'étape 2 : la liste des fichiers d'une plateforme ═══ */
  function peindreFichiers(plateforme) {
    var l = versionsAffichees(plateforme);
    if (!retenuNom || !zoneFichiers) return;
    retenuNom.textContent = 'PharmaCaisse POS — ' + NOMS[plateforme];

    if (!l.length) {
      retenuDit.textContent = 'Aucun fichier publié pour cette plateforme.';
      zoneFichiers.innerHTML = '';
      noteAttente.hidden = false;
      noteAttente.innerHTML = 'La version <b>' + NOMS[plateforme] + '</b> n’est pas encore déposée : ' +
        'aucun lien ne mène ailleurs, et rien ne se télécharge à moitié. Elle apparaîtra ici le jour ' +
        'de sa publication. En attendant, la version <b>Android</b> est disponible.';
      return;
    }

    var v0 = l[0];
    var pretes = l.filter(function (v) { return v.prete; }).length;
    /* une seule version : on ne parle ni de « versions disponibles » ni de choix */
    retenuDit.innerHTML = 'Version <b>' + v0.version + '</b>' + (v0.taille ? ' · ' + v0.taille : '') +
      (dateLisible(v0.date) ? ' · publiée le ' + dateLisible(v0.date) : '') +
      (v0.prete ? '' : ' · fichier attendu');
    noteAttente.hidden = pretes > 0;
    noteAttente.innerHTML = pretes > 0 ? '' :
      'Le fichier de cette plateforme n’est pas encore déposé. Aucun lien ne mène ailleurs, et rien ' +
      'ne se télécharge à moitié : la page se remplira le jour de la publication.';

    zoneFichiers.innerHTML = l.map(function (v, i) {
      var courante = i === 0;
      var action = v.prete
        ? '<a class="bouton ' + (courante ? 'bouton--plein' : 'bouton--ligne') + '" href="' + v.url + '" rel="noopener">' +
            'Télécharger' + (v.taille ? ' · ' + v.taille : '') +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7.5 11L12 15.5 16.5 11M5 19h14"/></svg></a>'
        : '<span class="bouton bouton--attente" role="status"><span>Lien à venir</span></span>';
      var sha = v.sha256
        ? '<div class="tele-ligne__sha">SHA-256 <code>' + v.sha256 + '</code></div>'
        : '';
      return '' +
        '<div class="tele-ligne">' +
          '<div>' +
            '<div class="tele-ligne__nom">Version ' + v.version +
              (courante ? ' <span class="pastille">La plus récente</span>' : '') +
            '</div>' +
            '<div class="tele-ligne__dit">' +
              (v.note ? v.note + ' ' : '') +
              (v.taille ? v.taille : '') +
              (dateLisible(v.date) ? (v.taille ? ' · ' : '') + 'publiée le ' + dateLisible(v.date) : '') +
              (!v.prete && v.attendu ? (v.taille || v.note ? ' ' : '') + v.attendu : '') +
            '</div>' +
            sha +
          '</div>' +
          '<div class="tele-ligne__action">' + action + '</div>' +
        '</div>';
    }).join('');

    /* la fiche d'informations suit la version retenue */
    var t = $('[data-info-taille]'), d = $('[data-info-date]');
    if (t) t.innerHTML = (v0.taille || 'à préciser')
      + '<small>' + (v0.taille ? 'application complète, bibliothèque comprise' : 'communiquée à la publication') + '</small>';
    if (d) d.textContent = dateLisible(v0.date) || 'à la publication';
    $$('[data-version-courante]').forEach(function (e) { e.textContent = v0.version; });
  }

  function choisir(plateforme, defiler) {
    if (!NOMS[plateforme]) return;
    peindreFichiers(plateforme);
    if (etape) etape.classList.add('actif');
    if (defiler !== false) {
      var cible = etape || $('#fichier');
      if (cible) cible.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /* ═══ les clics ═══ */
  $$('[data-porte]').forEach(function (porte) {
    porte.addEventListener('click', function () {
      if (porte.getAttribute('aria-disabled') === 'true') {
        /* une plateforme sans fichier : on le dit là où le visiteur regarde */
        if (etape) { choisir(porte.getAttribute('data-porte')); }
        return;
      }
      choisir(porte.getAttribute('data-porte'));
    });
  });

  var changer = $('[data-changer]');
  if (changer) changer.addEventListener('click', function () {
    if (etape) etape.classList.remove('actif');
    var c = $('#choisir'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ═══ l'entrée : #choisir, ?plateforme=android, ou la fiche en haut ═══ */
  var params = new URLSearchParams(location.search);
  var demande = (params.get('plateforme') || '').toLowerCase();

  peindrePortes();
  if (['android', 'windows'].indexOf(demande) >= 0) {
    choisir(demande, true);
  } else if (location.hash === '#choisir' || location.hash === '#telecharger') {
    var c = $('#choisir');
    if (c) setTimeout(function () { c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
  }

})();
