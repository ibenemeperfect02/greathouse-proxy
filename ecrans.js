// ============================================
// ECRANS.JS - Great House : Favoris, Panier, Compte, Mes commandes, Mes adresses
// Charge par index.html (juste apres le script principal). Autonome :
// injecte son propre CSS et ses propres vues, et "enveloppe" quelques
// fonctions de index.html (ouvrirFicheProduit, creerCarteProduit...).
// Donnees stockees sur le telephone du client (localStorage) :
//   gh_favoris  : [idProduit]
//   gh_panier   : [{id, v}]  (v = index de la variante)
//   gh_profil   : {nom, tel}
//   gh_adresses : [{label, ville, adresse}]
// Images attendues a la racine : /favoris-illustration.png, /compte-banniere.png
// ============================================
(function () {
  'use strict';

  // Numero WhatsApp du service client, format international sans + ni espaces
  // (ex: "2250700000000"). Vide = le bouton Aide affiche "bientot disponible".
  var WHATSAPP_SUPPORT = '';

  var K_FAV = 'gh_favoris', K_PAN = 'gh_panier', K_PRO = 'gh_profil', K_ADR = 'gh_adresses';
  var TABS = { favoris: 1, panier: 1, compte: 1 };
  var courant = '';
  var CMD_CACHE = null;
  var CMD_FILTRE = 'toutes';

  // ---------- stockage ----------
  function lire(k, def) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; }
  }
  function ecrire(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }
  function esc(t) { return (typeof escHtml === 'function') ? escHtml(t) : String(t || ''); }
  function prod(id) { return (typeof trouverProduitParId === 'function') ? trouverProduitParId(id) : null; }
  function photoDe(p) { return (p.photos && p.photos.length > 0) ? p.photos[0] : p.photo; }

  // ---------- icones ----------
  var I = {
    coeur: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"></path></svg>',
    corbeille: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14H6L5 6"></path><path d="M10 11v6M14 11v6"></path><path d="M9 6V4h6v2"></path></svg>',
    chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 6 15 12 9 18"></polyline></svg>',
    suite: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>',
    retour: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>',
    panier: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>',
    commandes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2"></rect><path d="M9 4V3h6v1"></path><path d="M8.5 10h7M8.5 14h7M8.5 18h4"></path></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"></path><circle cx="12" cy="9.5" r="2.5"></circle></svg>',
    aide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7"></path><circle cx="12" cy="17" r=".6"></circle></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><line x1="12" y1="11" x2="12" y2="17"></line><circle cx="12" cy="7.5" r=".6"></circle></svg>',
    sortie: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>',
    avatar: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="#e4e4e7"></circle><circle cx="32" cy="25" r="11" fill="#52525b"></circle><path d="M10 54c3-12 12-17 22-17s19 5 22 17a32 32 0 0 1-44 0z" fill="#52525b"></path></svg>'
  };

  // ---------- CSS ----------
  var CSS = '' +
    '.gh-ecran{display:none;max-width:1100px;margin:0 auto;padding:6px 16px 110px}' +
    '.gh-ecran.active{display:block;animation:vue-fade .35s ease both}' +
    'body.ecran-ouvert .site-footer{display:none}' +
    '.gh-titre{display:flex;align-items:center;gap:10px;font-size:21px;font-weight:800;color:#111;margin:14px 0 8px}' +
    '.gh-titre svg{width:26px;height:26px;color:var(--accent);fill:var(--accent)}' +
    '.gh-titre.gh-titre-cart svg{fill:none;color:#111}' +
    '.gh-titre-row{display:flex;align-items:center;justify-content:space-between}' +
    '.gh-lien-rouge{display:flex;align-items:center;gap:6px;background:none;border:none;color:var(--accent);font-family:inherit;font-size:13.5px;font-weight:700;cursor:pointer;padding:6px 0}' +
    '.gh-lien-rouge svg{width:17px;height:17px}' +
    '.gh-vide{text-align:center;padding:10px 10px 30px}' +
    '.gh-vide img{max-width:340px;width:100%;display:block;margin:6px auto 0}' +
    '.gh-vide-icone{width:110px;height:110px;margin:20px auto 6px;border-radius:50%;background:#fdecec;display:flex;align-items:center;justify-content:center;color:var(--accent)}' +
    '.gh-vide-icone svg{width:54px;height:54px}' +
    '.gh-vide h3{margin:10px 0 6px;font-size:22px;font-weight:800;color:#111}' +
    '.gh-vide p{margin:0 auto 20px;max-width:300px;font-size:15px;line-height:1.45;color:#555}' +
    '.gh-btn-rouge{display:inline-flex;align-items:center;justify-content:center;gap:10px;background:var(--accent);color:#fff;border:none;border-radius:30px;padding:15px 30px;font-family:inherit;font-size:16px;font-weight:700;cursor:pointer}' +
    '.gh-btn-rouge svg{width:18px;height:18px}' +
    '.gh-btn-rouge:active{transform:scale(.98)}' +
    '.gh-btn-noir{background:#000;color:#fff;border:none;border-radius:10px;padding:11px 16px;font-family:inherit;font-size:13.5px;font-weight:700;cursor:pointer;width:100%}' +
    '.gh-btn-panier{width:100%;margin-top:8px;padding:14px 20px;background:#fff;color:#000;font-size:15px;font-weight:700;border:2px solid #000;border-radius:8px;cursor:pointer;font-family:inherit}' +
    '.gh-btn-panier.dans{background:#f3f3f5;border-color:#d4d4d8;color:#333}' +
    '.gh-heart{position:absolute;top:10px;right:10px;width:36px;height:36px;border-radius:50%;background:#fff;border:none;box-shadow:0 2px 8px rgba(0,0,0,.18);display:flex;align-items:center;justify-content:center;cursor:pointer;color:#222;padding:0}' +
    '.gh-heart svg{width:20px;height:20px}' +
    '.gh-heart.on{color:var(--accent)}' +
    '.gh-heart.on svg{fill:var(--accent)}' +
    '#gh-fiche-heart{background:none;border:none;padding:6px;cursor:pointer;color:#555;display:flex;align-items:center;margin-left:auto}' +
    '#gh-fiche-heart svg{width:22px;height:22px}' +
    '#gh-fiche-heart.on{color:var(--accent)}' +
    '#gh-fiche-heart.on svg{fill:var(--accent)}' +
    '.fiche-prix-row #gh-fiche-heart + .fiche-partager-btn{margin-left:0}' +
    '.gh-ligne{display:flex;gap:14px;background:#fff;border-radius:16px;box-shadow:0 2px 12px rgba(0,0,0,.08);padding:12px;margin-bottom:12px;position:relative}' +
    '.gh-ligne-img{position:relative;flex:0 0 96px;height:112px;border-radius:12px;overflow:hidden;background:#f3f3f3}' +
    '.gh-ligne-img img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.gh-badge{position:absolute;top:0;left:0;background:var(--accent);color:#fff;font-size:12px;font-weight:800;padding:3px 8px;border-radius:0 0 10px 0}' +
    '.gh-ligne-corps{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}' +
    '.gh-ligne-nom{font-size:14.5px;font-weight:700;color:#111;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;padding-right:34px}' +
    '.gh-ligne-prix{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}' +
    '.gh-ligne-prix b{font-size:17px;color:var(--accent);font-weight:800}' +
    '.gh-ligne-prix s{font-size:12.5px;color:#888}' +
    '.gh-select{width:100%;padding:9px 10px;border:1.5px solid #ddd;border-radius:10px;font-family:inherit;font-size:13.5px;background:#fafafa;color:#111}' +
    '.gh-suppr{position:absolute;top:10px;right:10px;background:none;border:none;color:#222;cursor:pointer;padding:4px}' +
    '.gh-suppr svg{width:22px;height:22px}' +
    '.gh-resume{background:#f6f6f8;border-radius:16px;padding:14px 16px;margin-top:6px;font-size:14px;color:#333;line-height:1.7}' +
    '.gh-resume b{color:#1a8a1a}' +
    '.gh-profil{display:flex;align-items:center;gap:14px;padding:14px 4px;cursor:pointer}' +
    '.gh-avatar{width:64px;height:64px;flex-shrink:0}' +
    '.gh-profil-info{flex:1;min-width:0}' +
    '.gh-profil-nom{font-size:19px;font-weight:800;color:#111}' +
    '.gh-profil-tel{font-size:14px;color:#555;margin-top:2px}' +
    '.gh-profil > svg{width:22px;height:22px;color:#333}' +
    '.gh-banniere{width:100%;display:block;border-radius:12px;margin:4px 0 6px}' +
    '.gh-menu{margin-top:6px}' +
    '.gh-menu-it{display:flex;align-items:center;gap:16px;padding:15px 4px;border-bottom:1px solid #ececef;cursor:pointer;font-size:15.5px;color:#222;background:none;border-left:none;border-right:none;border-top:none;width:100%;font-family:inherit;text-align:left}' +
    '.gh-menu-it > svg:first-child{width:24px;height:24px;flex-shrink:0;color:#222}' +
    '.gh-menu-it span{flex:1}' +
    '.gh-menu-it > svg:last-child{width:18px;height:18px;color:#999}' +
    '.gh-menu-it.rouge{color:var(--accent);font-weight:700}' +
    '.gh-menu-it.rouge > svg:first-child{color:var(--accent)}' +
    '.gh-sous-entete{display:flex;align-items:center;gap:12px;padding:14px 0 10px}' +
    '.gh-sous-entete button{background:none;border:none;padding:4px;cursor:pointer;color:#111;display:flex}' +
    '.gh-sous-entete svg{width:26px;height:26px}' +
    '.gh-sous-entete h2{margin:0;font-size:21px;font-weight:800;color:#111}' +
    '.gh-chips{display:flex;gap:6px;overflow-x:auto;padding:4px 0 12px;scrollbar-width:none}' +
    '.gh-chips::-webkit-scrollbar{display:none}' +
    '.gh-chip{flex-shrink:0;border:none;border-radius:22px;padding:10px 15px;background:#ececef;color:#222;font-family:inherit;font-size:14px;font-weight:600;cursor:pointer}' +
    '.gh-chip.active{background:var(--accent);color:#fff}' +
    '.gh-cmd{background:#fff;border:1px solid #ececef;border-radius:16px;box-shadow:0 2px 10px rgba(0,0,0,.05);padding:12px;margin-bottom:12px;cursor:pointer}' +
    '.gh-cmd-top{display:flex;gap:12px;align-items:center}' +
    '.gh-cmd-img{width:64px;height:64px;border-radius:12px;object-fit:cover;background:#f0f0f0;flex-shrink:0}' +
    '.gh-cmd-info{flex:1;min-width:0}' +
    '.gh-cmd-id{font-size:15px;font-weight:800;color:#111}' +
    '.gh-cmd-date{font-size:13px;color:#666;margin-top:2px}' +
    '.gh-cmd-total{font-size:14px;font-weight:700;color:var(--accent);margin-top:3px}' +
    '.gh-cmd-droite{display:flex;flex-direction:column;align-items:flex-end;gap:8px}' +
    '.gh-cmd-droite svg{width:18px;height:18px;color:#222}' +
    '.gh-statut{font-size:12.5px;font-weight:700;padding:5px 12px;border-radius:14px}' +
    '.gh-statut.livree{background:#c9f0cf;color:#1b6b2a}' +
    '.gh-statut.cours{background:#cfe6fb;color:#1257a0}' +
    '.gh-statut.annulee{background:#e4e4e7;color:#444}' +
    '.gh-cmd-detail{display:none;margin-top:10px;padding-top:10px;border-top:1px dashed #ddd;font-size:13px;color:#444;line-height:1.55}' +
    '.gh-cmd.open .gh-cmd-detail{display:block}' +
    '.gh-formtel{background:#f6f6f8;border-radius:16px;padding:18px 16px;text-align:center}' +
    '.gh-formtel p{margin:0 0 12px;font-size:14.5px;color:#333;line-height:1.45}' +
    '.gh-input{width:100%;padding:13px 14px;border:1.5px solid #ddd;border-radius:10px;font-family:inherit;font-size:15px;background:#fff;margin-bottom:10px;box-sizing:border-box}' +
    '.gh-erreur{color:#b71c1c;font-size:13px;font-weight:600;margin:0 0 10px}' +
    '.gh-chargement{text-align:center;padding:40px 10px;color:#999;font-size:14px}' +
    '.gh-lien-petit{background:none;border:none;color:#666;text-decoration:underline;font-family:inherit;font-size:13px;cursor:pointer;margin-top:6px}' +
    '.gh-adr{display:flex;align-items:flex-start;gap:12px;background:#fff;border:1px solid #ececef;border-radius:16px;padding:14px;margin-bottom:10px}' +
    '.gh-adr > svg{width:24px;height:24px;flex-shrink:0;color:var(--accent);margin-top:2px}' +
    '.gh-adr-info{flex:1;min-width:0;font-size:14px;color:#333;line-height:1.45}' +
    '.gh-adr-info b{font-size:15px;color:#111;display:block}' +
    '.gh-adr-def{display:inline-block;margin-left:6px;font-size:11px;background:#e8f5e9;color:#1b5e20;padding:2px 8px;border-radius:10px;font-weight:700}' +
    '.gh-adr .gh-suppr{position:static;flex-shrink:0}' +
    '.gh-modal-fond{display:none;position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,.6);z-index:100000;align-items:flex-end;justify-content:center}' +
    '.gh-modal-fond.active{display:flex}' +
    '@media(min-width:768px){.gh-modal-fond{align-items:center}}' +
    '.gh-modal{background:#fff;width:100%;max-width:460px;border-radius:18px 18px 0 0;padding:22px 20px 28px}' +
    '@media(min-width:768px){.gh-modal{border-radius:18px}}' +
    '.gh-modal h3{margin:0 0 14px;font-size:18px;font-weight:800;color:#111}' +
    '.gh-modal label{display:block;font-size:13px;font-weight:600;color:#444;margin:0 0 5px}' +
    '.gh-modal-actions{display:flex;gap:10px;margin-top:6px}' +
    '.gh-modal-actions button{flex:1}' +
    '.gh-btn-gris{background:#ececef;color:#222;border:none;border-radius:10px;padding:13px;font-family:inherit;font-size:14.5px;font-weight:700;cursor:pointer}' +
    '.gh-adr-sel{margin-bottom:12px}' +
    '.bn-badge{position:absolute;top:3px;left:calc(50% + 4px);min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:var(--accent);color:#fff;font-size:10.5px;font-weight:700;display:none;align-items:center;justify-content:center;box-sizing:border-box}' +
    '#bn-favoris.active svg{fill:currentColor}' +
    '#bn-compte.active svg{fill:currentColor}';

  // ---------- conteneurs ----------
  function conteneur(nom) { return document.getElementById('ecran-' + nom); }

  function injecter() {
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    var wrap = document.createElement('div');
    wrap.id = 'gh-ecrans';
    var noms = ['favoris', 'panier', 'compte', 'commandes', 'adresses'];
    var html = '';
    for (var i = 0; i < noms.length; i++) html += '<div class="gh-ecran" id="ecran-' + noms[i] + '"></div>';
    html += '<div class="gh-modal-fond" id="gh-modal"><div class="gh-modal" id="gh-modal-corps"></div></div>';
    wrap.innerHTML = html;
    var nav = document.getElementById('bottom-nav');
    if (nav && nav.parentNode) nav.parentNode.insertBefore(wrap, nav); else document.body.appendChild(wrap);

    // badge du panier dans la barre du bas
    var bnp = document.getElementById('bn-panier');
    if (bnp) bnp.insertAdjacentHTML('beforeend', '<span class="bn-badge" id="bn-panier-badge">0</span>');

    // delegation de clics sur chaque ecran
    for (var k = 0; k < noms.length; k++) {
      conteneur(noms[k]).addEventListener('click', clicEcran);
    }
    document.getElementById('gh-modal').addEventListener('click', function (ev) {
      if (ev.target === this) { fermerModal(); return; }
      var b = ev.target.closest('[data-modal]');
      if (!b) return;
      var m = b.getAttribute('data-modal');
      if (m === 'fermer') fermerModal();
      else if (m === 'profil-ok') enregistrerProfil();
      else if (m === 'adr-ok') enregistrerAdresse();
    });
  }

  // ---------- navigation ----------
  function majNavGlobale(actif) {
    var ids = ['favoris', 'panier', 'compte'];
    for (var i = 0; i < ids.length; i++) {
      var b = document.getElementById('bn-' + ids[i]);
      if (b) b.classList.toggle('active', actif === ids[i]);
    }
  }

  function cacherEcrans() {
    courant = '';
    var els = document.querySelectorAll('.gh-ecran');
    for (var i = 0; i < els.length; i++) els[i].classList.remove('active');
    document.body.classList.remove('ecran-ouvert');
    majNavGlobale('');
  }

  function afficherEcran(nom) {
    courant = nom;
    document.getElementById('vue-catalogue').classList.remove('active');
    document.getElementById('vue-fiche').classList.remove('active');
    var sticky = document.getElementById('sticky-cta');
    if (sticky) sticky.classList.remove('visible');
    if (window._stickyScrollHandler) window.removeEventListener('scroll', window._stickyScrollHandler);
    var msg = document.getElementById('fiche-chargement-initial');
    if (msg) msg.remove();

    var els = document.querySelectorAll('.gh-ecran');
    for (var i = 0; i < els.length; i++) els[i].classList.toggle('active', els[i].id === 'ecran-' + nom);
    document.body.classList.add('ecran-ouvert');
    document.body.classList.toggle('fiche-ouverte', !TABS[nom]);
    if (typeof majNavBas === 'function') majNavBas(TABS[nom] ? nom : '');
    majNavGlobale(TABS[nom] ? nom : '');
    rendre(nom);
    window.scrollTo(0, 0);
  }

  function ouvrir(nom) {
    if (courant === nom) { rendre(nom); window.scrollTo(0, 0); return; }
    try {
      var et = history.state || {};
      if (et.v === 'ecran' && TABS[et.nom] && TABS[nom]) {
        history.replaceState({ v: 'ecran', nom: nom }, '', location.href);
      } else {
        if (typeof memoriserScroll === 'function') memoriserScroll();
        history.pushState({ v: 'ecran', nom: nom }, '', location.href);
      }
    } catch (e) {}
    afficherEcran(nom);
  }

  function retourEcran() {
    try {
      if ((history.state || {}).v === 'ecran') { history.back(); return; }
    } catch (e) {}
    allerAccueil();
  }

  // Revient a l'accueil (vrai "retour" du navigateur) puis execute apres()
  function allerAccueil(apres) {
    if (typeof retourCatalogue === 'function') retourCatalogue(apres);
    else if (typeof apres === 'function') apres();
  }

  // ---------- favoris ----------
  function estFavori(id) { return lire(K_FAV, []).indexOf(String(id)) !== -1; }

  function basculerFavori(id) {
    id = String(id);
    var l = lire(K_FAV, []);
    var i = l.indexOf(id);
    if (i === -1) { l.push(id); if (typeof afficherToast === 'function') afficherToast('Ajouté aux favoris'); }
    else { l.splice(i, 1); if (typeof afficherToast === 'function') afficherToast('Retiré des favoris'); }
    ecrire(K_FAV, l);
    majCoeurs();
    if (courant === 'favoris') rendre('favoris');
  }

  function majCoeurs() {
    var els = document.querySelectorAll('.gh-heart, #gh-fiche-heart');
    for (var i = 0; i < els.length; i++) {
      var id = els[i].getAttribute('data-id');
      els[i].classList.toggle('on', !!id && estFavori(id));
    }
  }

  function rendreFavoris() {
    var el = conteneur('favoris');
    var ids = lire(K_FAV, []);
    var html = '<div class="gh-titre">' + I.coeur + 'Mes favoris</div>';
    if (ids.length === 0) {
      html += '<div class="gh-vide"><img src="/favoris-illustration.png" alt="" onerror="this.style.display=\'none\'">' +
        '<h3>Votre liste de favoris est vide</h3>' +
        '<p>Ajoutez des produits à vos favoris pour les retrouver facilement.</p>' +
        '<button class="gh-btn-rouge" type="button" data-act="boutique">Parcourir la boutique ' + I.suite + '</button></div>';
      el.innerHTML = html;
      return;
    }
    if (typeof PRODUITS === 'undefined' || PRODUITS.length === 0) {
      el.innerHTML = html + '<div class="gh-chargement">Chargement...</div>';
      return;
    }
    el.innerHTML = html + '<div class="vedette-grid" id="gh-fav-grille"></div>';
    var grille = document.getElementById('gh-fav-grille');
    var nb = 0;
    for (var i = 0; i < ids.length; i++) {
      var p = prod(ids[i]);
      if (!p || !p.variantes || p.variantes.length === 0) continue;
      grille.appendChild(creerCarteProduit(p));
      nb++;
    }
    if (nb === 0) { ecrire(K_FAV, []); rendreFavoris(); }
  }

  // ---------- panier ----------
  function lignesPanier() { return lire(K_PAN, []); }

  function remise(v) {
    var promo = parseFloat(v.prixPromo), normal = parseFloat(v.prixNormal);
    if (!(normal > promo) || !(promo > 0)) return 0;
    return Math.round((1 - promo / normal) * 100);
  }

  function dansPanier(id) {
    var l = lignesPanier();
    for (var i = 0; i < l.length; i++) if (String(l[i].id) === String(id)) return true;
    return false;
  }

  function ajouterAuPanier(p, idxVar) {
    var l = lignesPanier();
    for (var i = 0; i < l.length; i++) {
      if (String(l[i].id) === String(p.id)) { l[i].v = idxVar; ecrire(K_PAN, l); majBadges(); return; }
    }
    l.push({ id: String(p.id), v: idxVar });
    ecrire(K_PAN, l);
    majBadges();
    if (typeof afficherToast === 'function') afficherToast('Ajouté au panier');
  }

  function majBadges() {
    var n = lignesPanier().length;
    var h = document.getElementById('cart-count');
    if (h) { h.textContent = n; h.style.display = n > 0 ? '' : 'none'; }
    var b = document.getElementById('bn-panier-badge');
    if (b) { b.textContent = n; b.style.display = n > 0 ? 'flex' : 'none'; }
  }

  function rendrePanier() {
    var el = conteneur('panier');
    var l = lignesPanier();
    var html = '<div class="gh-titre-row"><div class="gh-titre gh-titre-cart">' + I.panier + 'Mon panier</div>' +
      (l.length ? '<button class="gh-lien-rouge" type="button" data-act="vider">' + I.corbeille + 'Vider le panier</button>' : '') + '</div>';

    if (l.length === 0) {
      html += '<div class="gh-vide"><div class="gh-vide-icone">' + I.panier + '</div>' +
        '<h3>Votre panier est vide</h3><p>Ajoutez un produit pour le commander plus tard.</p>' +
        '<button class="gh-btn-rouge" type="button" data-act="boutique">Parcourir la boutique</button></div>';
      el.innerHTML = html;
      return;
    }
    if (typeof PRODUITS === 'undefined' || PRODUITS.length === 0) {
      el.innerHTML = html + '<div class="gh-chargement">Chargement...</div>';
      return;
    }

    var affiches = 0;
    for (var i = 0; i < l.length; i++) {
      var p = prod(l[i].id);
      if (!p || !p.variantes || p.variantes.length === 0) continue;
      var idx = (l[i].v >= 0 && l[i].v < p.variantes.length) ? l[i].v : 0;
      var v = p.variantes[idx];
      var r = remise(v);
      var opts = '';
      if (p.variantes.length > 1) {
        opts = '<select class="gh-select" data-act="variante" data-id="' + esc(p.id) + '">';
        for (var k = 0; k < p.variantes.length; k++) {
          opts += '<option value="' + k + '"' + (k === idx ? ' selected' : '') + '>' + esc(p.variantes[k].nom) + ' - ' + formatPrix(p.variantes[k].prixPromo) + '</option>';
        }
        opts += '</select>';
      }
      html += '<div class="gh-ligne">' +
        '<div class="gh-ligne-img"><img src="' + esc(photoDe(p)) + '" alt="">' + (r > 0 ? '<span class="gh-badge">-' + r + '%</span>' : '') + '</div>' +
        '<div class="gh-ligne-corps">' +
          '<div class="gh-ligne-nom">' + esc(p.nom) + '</div>' + opts +
          '<div class="gh-ligne-prix"><b>' + formatPrix(v.prixPromo) + '</b>' + (v.prixNormal ? '<s>' + formatPrix(v.prixNormal) + '</s>' : '') + '</div>' +
          '<button class="gh-btn-noir" type="button" data-act="commander" data-id="' + esc(p.id) + '">Commander</button>' +
        '</div>' +
        '<button class="gh-suppr" type="button" data-act="retirer" data-id="' + esc(p.id) + '" aria-label="Retirer">' + I.corbeille + '</button>' +
      '</div>';
      affiches++;
    }
    html += '<div class="gh-resume">Livraison : <b>Gratuite</b><br>Paiement à la livraison · une commande à la fois</div>';
    el.innerHTML = html;
  }

  function commanderDepuisPanier(id) {
    var p = prod(id);
    if (!p) return;
    var l = lignesPanier(), idx = 0;
    for (var i = 0; i < l.length; i++) if (String(l[i].id) === String(id)) idx = l[i].v || 0;
    if (idx >= p.variantes.length) idx = 0;
    window.ouvrirFicheProduit(p);
    window.GH_VAR = idx;
    VARIANTE_SELECTIONNEE = p.variantes[idx];
    if (typeof majPrixFiche === 'function') majPrixFiche();
    ouvrirModalCOD();
  }

  // ---------- profil / adresses ----------
  function profil() { return lire(K_PRO, {}); }
  function adresses() { return lire(K_ADR, []); }

  function rendreCompte() {
    var el = conteneur('compte');
    var pr = profil();
    var nom = pr.nom || (pr.tel ? 'Client' : 'Invité');
    var sous = pr.tel ? esc(pr.tel) : 'Ajoutez vos informations';
    var html =
      '<div class="gh-profil" data-act="profil"><div class="gh-avatar">' + I.avatar + '</div>' +
        '<div class="gh-profil-info"><div class="gh-profil-nom">' + esc(nom) + '</div><div class="gh-profil-tel">' + sous + '</div></div>' + I.chevron + '</div>' +
      '<img class="gh-banniere" src="/compte-banniere.png" alt="Bienvenue sur Great House" onerror="this.style.display=\'none\'">' +
      '<div class="gh-menu">' +
        item('commandes', I.commandes, 'Mes commandes') +
        item('adresses', I.pin, 'Mes adresses') +
        item('favoris', I.coeur, 'Mes favoris') +
        item('aide', I.aide, 'Aide & Contact') +
        item('apropos', I.info, 'À propos de nous') +
        ((pr.nom || pr.tel) ? '<button class="gh-menu-it rouge" type="button" data-act="deconnexion">' + I.sortie + '<span>Se déconnecter</span></button>' : '') +
      '</div>';
    el.innerHTML = html;
  }

  function item(act, icone, libelle) {
    return '<button class="gh-menu-it" type="button" data-act="' + act + '">' + icone + '<span>' + libelle + '</span>' + I.chevron + '</button>';
  }

  function ouvrirModal(html) {
    document.getElementById('gh-modal-corps').innerHTML = html;
    document.getElementById('gh-modal').classList.add('active');
  }
  function fermerModal() { document.getElementById('gh-modal').classList.remove('active'); }

  function modalProfil() {
    var pr = profil();
    ouvrirModal('<h3>Mes informations</h3>' +
      '<label>Nom et prénom</label><input class="gh-input" id="gh-p-nom" type="text" value="' + esc(pr.nom || '') + '" placeholder="Ex: Kone Amadou">' +
      '<label>Numéro de téléphone</label><input class="gh-input" id="gh-p-tel" type="tel" value="' + esc(pr.tel || '') + '" placeholder="Ex: 0700000000">' +
      '<div class="gh-erreur" id="gh-p-err" style="display:none"></div>' +
      '<div class="gh-modal-actions"><button class="gh-btn-gris" type="button" data-modal="fermer">Annuler</button>' +
      '<button class="gh-btn-rouge" type="button" data-modal="profil-ok" style="border-radius:10px;padding:13px;font-size:14.5px">Enregistrer</button></div>');
  }

  function enregistrerProfil() {
    var nom = document.getElementById('gh-p-nom').value.trim();
    var tel = document.getElementById('gh-p-tel').value.trim();
    var err = document.getElementById('gh-p-err');
    var ctl = (typeof verifierTelephone === 'function') ? verifierTelephone(tel) : { valide: tel.length >= 8 };
    if (!ctl.valide) { err.textContent = ctl.message || 'Numéro invalide'; err.style.display = 'block'; return; }
    ecrire(K_PRO, { nom: nom, tel: tel });
    CMD_CACHE = null;
    fermerModal();
    if (courant) rendre(courant);
  }

  function deconnexion() {
    if (!confirm('Se déconnecter ? Votre nom, téléphone et adresses enregistrés sur ce téléphone seront effacés.')) return;
    try { localStorage.removeItem(K_PRO); localStorage.removeItem(K_ADR); } catch (e) {}
    CMD_CACHE = null;
    rendre('compte');
  }

  function rendreAdresses() {
    var el = conteneur('adresses');
    var l = adresses();
    var html = '<div class="gh-sous-entete"><button type="button" data-act="retour" aria-label="Retour">' + I.retour + '</button><h2>Mes adresses</h2></div>';
    if (l.length === 0) {
      html += '<div class="gh-vide"><div class="gh-vide-icone">' + I.pin + '</div><h3>Aucune adresse</h3><p>Enregistrez une adresse pour remplir plus vite vos commandes.</p></div>';
    }
    for (var i = 0; i < l.length; i++) {
      html += '<div class="gh-adr">' + I.pin + '<div class="gh-adr-info"><b>' + esc(l[i].label || 'Adresse') + (i === 0 ? '<span class="gh-adr-def">Par défaut</span>' : '') + '</b>' +
        esc(l[i].ville) + ' - ' + esc(l[i].adresse) + '</div>' +
        '<button class="gh-suppr" type="button" data-act="adr-suppr" data-i="' + i + '" aria-label="Supprimer">' + I.corbeille + '</button></div>';
    }
    if (l.length < 5) {
      html += '<div style="text-align:center;margin-top:14px"><button class="gh-btn-rouge" type="button" data-act="adr-ajout">+ Ajouter une adresse</button></div>';
    }
    el.innerHTML = html;
  }

  function modalAdresse() {
    ouvrirModal('<h3>Nouvelle adresse</h3>' +
      '<label>Nom de l\'adresse</label><input class="gh-input" id="gh-a-label" type="text" placeholder="Ex: Maison, Bureau">' +
      '<label>Ville</label><input class="gh-input" id="gh-a-ville" type="text" placeholder="Ex: Abidjan">' +
      '<label>Adresse de livraison</label><input class="gh-input" id="gh-a-adr" type="text" placeholder="Ex: Cocody, Riviera 2, près de la pharmacie">' +
      '<div class="gh-erreur" id="gh-a-err" style="display:none">Ville et adresse sont obligatoires</div>' +
      '<div class="gh-modal-actions"><button class="gh-btn-gris" type="button" data-modal="fermer">Annuler</button>' +
      '<button class="gh-btn-rouge" type="button" data-modal="adr-ok" style="border-radius:10px;padding:13px;font-size:14.5px">Enregistrer</button></div>');
  }

  function enregistrerAdresse() {
    var label = document.getElementById('gh-a-label').value.trim() || 'Adresse';
    var ville = document.getElementById('gh-a-ville').value.trim();
    var adr = document.getElementById('gh-a-adr').value.trim();
    if (!ville || !adr) { document.getElementById('gh-a-err').style.display = 'block'; return; }
    var l = adresses();
    l.push({ label: label, ville: ville, adresse: adr });
    ecrire(K_ADR, l);
    fermerModal();
    rendre('adresses');
  }

  // ---------- Mes commandes ----------
  function statutAff(s) {
    if (s === 'Livree') return ['Livrée', 'livree'];
    if (s === 'Annulee') return ['Annulée', 'annulee'];
    return ['En cours', 'cours'];
  }

  function trouverProduitCommande(c) {
    var p = c.produitId ? prod(c.produitId) : null;
    if (p) return p;
    var base = String(c.produit || '').replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase();
    if (typeof PRODUITS !== 'undefined') {
      for (var i = 0; i < PRODUITS.length; i++) {
        if (String(PRODUITS[i].nom).trim().toLowerCase() === base) return PRODUITS[i];
      }
    }
    return null;
  }

  function dateAff(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    try {
      return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Africa/Abidjan' }) +
        ' • ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Abidjan' });
    } catch (e) { return d.toLocaleString(); }
  }

  function numAff(id) {
    var chiffres = String(id).replace(/\D/g, '');
    return '#GH' + (chiffres ? chiffres.slice(-8) : id);
  }

  function enteteCommandes() {
    return '<div class="gh-sous-entete"><button type="button" data-act="retour" aria-label="Retour">' + I.retour + '</button><h2>Mes commandes</h2></div>';
  }

  function rendreCommandes() {
    var el = conteneur('commandes');
    var pr = profil();

    if (!pr.tel) {
      el.innerHTML = enteteCommandes() +
        '<div class="gh-formtel"><p>Entrez le numéro utilisé pour vos commandes afin de les retrouver.</p>' +
        '<input class="gh-input" id="gh-c-tel" type="tel" placeholder="Ex: 0700000000">' +
        '<div class="gh-erreur" id="gh-c-err" style="display:none"></div>' +
        '<button class="gh-btn-rouge" type="button" data-act="cmd-tel" style="border-radius:10px;padding:13px 22px;font-size:15px">Voir mes commandes</button></div>';
      return;
    }

    if (CMD_CACHE === null) {
      el.innerHTML = enteteCommandes() + '<div class="gh-chargement">Chargement de vos commandes...</div>';
      var telDemande = pr.tel;
      appelerApiJsonp('getCommandesClient', { tel: telDemande }, function (res) {
        if (profil().tel !== telDemande) return;
        CMD_CACHE = (res && res.ok && res.commandes) ? res.commandes : [];
        if (courant === 'commandes') rendreCommandes();
      });
      return;
    }

    var filtres = [['toutes', 'Toutes'], ['cours', 'En cours'], ['livree', 'Livrées'], ['annulee', 'Annulées']];
    var html = enteteCommandes() + '<div class="gh-chips">';
    for (var f = 0; f < filtres.length; f++) {
      html += '<button class="gh-chip' + (CMD_FILTRE === filtres[f][0] ? ' active' : '') + '" type="button" data-act="cmd-filtre" data-f="' + filtres[f][0] + '">' + filtres[f][1] + '</button>';
    }
    html += '</div>';

    var nb = 0;
    for (var i = 0; i < CMD_CACHE.length; i++) {
      var c = CMD_CACHE[i];
      var s = statutAff(c.statut);
      if (CMD_FILTRE !== 'toutes' && s[1] !== CMD_FILTRE) continue;
      var p = trouverProduitCommande(c);
      var img = p ? esc(photoDe(p)) : '';
      html += '<div class="gh-cmd" data-act="cmd-ouvrir"><div class="gh-cmd-top">' +
        '<img class="gh-cmd-img" src="' + img + '" alt="" onerror="this.style.opacity=0">' +
        '<div class="gh-cmd-info"><div class="gh-cmd-id">Commande ' + esc(numAff(c.id)) + '</div>' +
        '<div class="gh-cmd-date">' + esc(dateAff(c.ts)) + '</div>' +
        '<div class="gh-cmd-total">Total : ' + formatPrix(c.prixTotal) + '</div></div>' +
        '<div class="gh-cmd-droite"><span class="gh-statut ' + s[1] + '">' + s[0] + '</span>' + I.chevron + '</div></div>' +
        '<div class="gh-cmd-detail"><b>' + esc(c.produit) + '</b>' + (c.qte > 1 ? ' x' + c.qte : '') + '<br>' + esc(c.ville) + (c.adresse ? ' - ' + esc(c.adresse) : '') + '</div></div>';
      nb++;
    }
    if (nb === 0) {
      html += '<div class="gh-vide"><div class="gh-vide-icone">' + I.commandes + '</div><h3>Aucune commande</h3>' +
        '<p>' + (CMD_CACHE.length === 0 ? 'Aucune commande trouvée pour le numéro ' + esc(pr.tel) + '.' : 'Aucune commande dans cette catégorie.') + '</p></div>';
    }
    html += '<div style="text-align:center"><button class="gh-lien-petit" type="button" data-act="cmd-actualiser">Actualiser</button> · <button class="gh-lien-petit" type="button" data-act="cmd-numero">Changer de numéro</button></div>';
    el.innerHTML = html;
  }

  function validerTelCommandes() {
    var tel = document.getElementById('gh-c-tel').value.trim();
    var err = document.getElementById('gh-c-err');
    var ctl = (typeof verifierTelephone === 'function') ? verifierTelephone(tel) : { valide: tel.length >= 8 };
    if (!ctl.valide) { err.textContent = ctl.message || 'Numéro invalide'; err.style.display = 'block'; return; }
    var pr = profil();
    pr.tel = tel;
    ecrire(K_PRO, pr);
    CMD_CACHE = null;
    rendreCommandes();
  }

  // ---------- rendu / evenements ----------
  function rendre(nom) {
    if (nom === 'favoris') rendreFavoris();
    else if (nom === 'panier') rendrePanier();
    else if (nom === 'compte') rendreCompte();
    else if (nom === 'commandes') rendreCommandes();
    else if (nom === 'adresses') rendreAdresses();
  }

  function aide() {
    if (!WHATSAPP_SUPPORT) { if (typeof afficherToast === 'function') afficherToast('Contact bientôt disponible'); return; }
    var texte = encodeURIComponent('Bonjour Great House, j\'ai besoin d\'aide.');
    window.open('https://wa.me/' + WHATSAPP_SUPPORT + '?text=' + texte, '_blank');
  }

  function aPropos() {
    allerAccueil(function () {
      var f = document.getElementById('footer-apropos');
      if (f && f.scrollIntoView) f.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function clicEcran(ev) {
    var t = ev.target.closest('[data-act]');
    if (!t) return;
    var act = t.getAttribute('data-act');
    var id = t.getAttribute('data-id');

    if (act === 'boutique') allerAccueil(function () { if (typeof allerALaGrille === 'function') allerALaGrille(); });
    else if (act === 'vider') { if (confirm('Vider tout le panier ?')) { ecrire(K_PAN, []); majBadges(); rendrePanier(); } }
    else if (act === 'retirer') {
      var l = lignesPanier().filter(function (x) { return String(x.id) !== String(id); });
      ecrire(K_PAN, l); majBadges(); rendrePanier();
    }
    else if (act === 'commander') commanderDepuisPanier(id);
    else if (act === 'variante') { /* gere par 'change' */ }
    else if (act === 'profil') modalProfil();
    else if (act === 'commandes') ouvrir('commandes');
    else if (act === 'adresses') ouvrir('adresses');
    else if (act === 'favoris') ouvrir('favoris');
    else if (act === 'aide') aide();
    else if (act === 'apropos') aPropos();
    else if (act === 'deconnexion') deconnexion();
    else if (act === 'retour') retourEcran();
    else if (act === 'adr-ajout') modalAdresse();
    else if (act === 'adr-suppr') {
      var la = adresses(); la.splice(parseInt(t.getAttribute('data-i'), 10), 1); ecrire(K_ADR, la); rendreAdresses();
    }
    else if (act === 'cmd-filtre') { CMD_FILTRE = t.getAttribute('data-f'); rendreCommandes(); }
    else if (act === 'cmd-ouvrir') t.classList.toggle('open');
    else if (act === 'cmd-tel') validerTelCommandes();
    else if (act === 'cmd-actualiser') { CMD_CACHE = null; rendreCommandes(); }
    else if (act === 'cmd-numero') { var p2 = profil(); delete p2.tel; ecrire(K_PRO, p2); CMD_CACHE = null; rendreCommandes(); }
  }

  function changementEcran(ev) {
    var t = ev.target;
    if (t && t.getAttribute && t.getAttribute('data-act') === 'variante') {
      var id = t.getAttribute('data-id');
      var l = lignesPanier();
      for (var i = 0; i < l.length; i++) if (String(l[i].id) === String(id)) l[i].v = parseInt(t.value, 10) || 0;
      ecrire(K_PAN, l);
      rendrePanier();
    }
  }

  // ---------- fiche produit : coeur + ajouter au panier ----------
  function preparerFiche() {
    var btn = document.getElementById('cod-open-btn');
    if (btn && !document.getElementById('gh-fiche-panier')) {
      btn.insertAdjacentHTML('afterend', '<button class="gh-btn-panier" id="gh-fiche-panier" type="button">Ajouter au panier</button>');
      document.getElementById('gh-fiche-panier').onclick = function () {
        if (!PRODUIT_ACTUEL) return;
        if (dansPanier(PRODUIT_ACTUEL.id)) { ouvrir('panier'); return; }
        var idx = PRODUIT_ACTUEL.variantes.indexOf(VARIANTE_SELECTIONNEE);
        ajouterAuPanier(PRODUIT_ACTUEL, idx < 0 ? 0 : idx);
        majBoutonsFiche();
      };
    }
    var partage = document.querySelector('.fiche-partager-btn');
    if (partage && !document.getElementById('gh-fiche-heart')) {
      partage.insertAdjacentHTML('beforebegin', '<button id="gh-fiche-heart" type="button" aria-label="Favoris">' + I.coeur + '</button>');
      document.getElementById('gh-fiche-heart').onclick = function () {
        if (PRODUIT_ACTUEL) basculerFavori(PRODUIT_ACTUEL.id);
      };
    }
  }

  function majBoutonsFiche() {
    if (!PRODUIT_ACTUEL) return;
    var h = document.getElementById('gh-fiche-heart');
    if (h) { h.setAttribute('data-id', PRODUIT_ACTUEL.id); h.classList.toggle('on', estFavori(PRODUIT_ACTUEL.id)); }
    var b = document.getElementById('gh-fiche-panier');
    if (b) {
      var dedans = dansPanier(PRODUIT_ACTUEL.id);
      b.textContent = dedans ? 'Dans le panier - Voir mon panier' : 'Ajouter au panier';
      b.classList.toggle('dans', dedans);
    }
  }

  // ---------- pre-remplissage du formulaire de commande ----------
  function preremplir() {
    var pr = profil();
    var ad = adresses();
    var nomEl = document.getElementById('cod-nom'), telEl = document.getElementById('cod-tel1');
    var vilEl = document.getElementById('cod-ville'), adrEl = document.getElementById('cod-adresse');
    if (nomEl && !nomEl.value && pr.nom) nomEl.value = pr.nom;
    if (telEl && !telEl.value && pr.tel) telEl.value = pr.tel;
    if (ad.length > 0) {
      if (vilEl && !vilEl.value) vilEl.value = ad[0].ville;
      if (adrEl && !adrEl.value) adrEl.value = ad[0].adresse;
    }
    // menu deroulant des adresses enregistrees (si plusieurs)
    var ancien = document.getElementById('gh-adr-sel');
    if (ancien) ancien.parentNode.removeChild(ancien);
    if (ad.length > 1 && vilEl) {
      var opts = '<option value="">Choisir une adresse enregistrée</option>';
      for (var i = 0; i < ad.length; i++) opts += '<option value="' + i + '">' + esc(ad[i].label) + ' - ' + esc(ad[i].ville) + '</option>';
      vilEl.parentNode.insertAdjacentHTML('beforebegin', '<select class="gh-select gh-adr-sel" id="gh-adr-sel">' + opts + '</select>');
      document.getElementById('gh-adr-sel').onchange = function () {
        var a = adresses()[parseInt(this.value, 10)];
        if (!a) return;
        document.getElementById('cod-ville').value = a.ville;
        document.getElementById('cod-adresse').value = a.adresse;
      };
    }
  }

  // Appele par index.html apres une commande reussie
  function apresCommande(nom, tel, ville, adresse) {
    var pr = profil();
    if (!pr.tel) { pr.tel = tel; if (!pr.nom) pr.nom = nom; ecrire(K_PRO, pr); }
    var ad = adresses();
    if (ad.length === 0 && ville && adresse) { ad.push({ label: 'Domicile', ville: ville, adresse: adresse }); ecrire(K_ADR, ad); }
    CMD_CACHE = null;
    if (PRODUIT_ACTUEL && dansPanier(PRODUIT_ACTUEL.id)) {
      ecrire(K_PAN, lignesPanier().filter(function (x) { return String(x.id) !== String(PRODUIT_ACTUEL.id); }));
      majBadges();
      majBoutonsFiche();
    }
  }

  // ---------- enveloppes des fonctions de index.html ----------
  function envelopper() {
    var oFiche = window.ouvrirFicheProduit;
    window.ouvrirFicheProduit = function (p) {
      cacherEcrans();
      window.GH_VAR = null;
      oFiche(p);
      preparerFiche();
      majBoutonsFiche();
    };

    var oCat = window.afficherCatalogue;
    window.afficherCatalogue = function () { cacherEcrans(); oCat(); };

    var oCarte = window.creerCarteProduit;
    window.creerCarteProduit = function (p) {
      var c = oCarte(p);
      var zone = c.querySelector('.pcard-img');
      if (zone) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'gh-heart' + (estFavori(p.id) ? ' on' : '');
        b.setAttribute('data-id', p.id);
        b.setAttribute('aria-label', 'Favoris');
        b.innerHTML = I.coeur;
        b.onclick = function (ev) { ev.stopPropagation(); basculerFavori(p.id); };
        zone.appendChild(b);
      }
      return c;
    };

    var oForm = window.afficherFormulaireCOD;
    window.afficherFormulaireCOD = function () {
      oForm();
      try {
        if (window.GH_VAR !== null && window.GH_VAR !== undefined && PRODUIT_ACTUEL && PRODUIT_ACTUEL.variantes.length > 1) {
          var radios = document.querySelectorAll('#cod-variants input[type=radio]');
          var r = radios[window.GH_VAR];
          if (r) {
            r.checked = true;
            var e2 = document.createEvent('Event');
            e2.initEvent('change', true, true);
            r.dispatchEvent(e2);
          }
        }
      } catch (e) {}
      preremplir();
    };

    var oColl = window.afficherCollections;
    window.afficherCollections = function () { oColl(); majBadges(); if (courant) rendre(courant); };

    var oRet = window.retourCatalogue;
    window.retourCatalogue = function (apres) {
      var et = history.state || {};
      if (et.v === 'ecran') {
        window.RETOUR_APRES = (typeof apres === 'function') ? apres : null;
        window.RETOUR_EN_COURS = true;
        try { history.back(); return; } catch (e) { window.RETOUR_EN_COURS = false; }
      }
      oRet(apres);
    };

    var oAcc = window.navAccueil;
    window.navAccueil = function () { if (courant) allerAccueil(oAcc); else oAcc(); };
    var oCats = window.navCategories;
    window.navCategories = function () { if (courant) allerAccueil(oCats); else oCats(); };

    var oRech = window.filtrerRecherche;
    window.filtrerRecherche = function (v) {
      if (courant) allerAccueil(function () { oRech(v); });
      else oRech(v);
    };

    var oNav = window.majNavBas;
    window.majNavBas = function (a) { oNav(a); majNavGlobale(a); };
  }

  // ---------- demarrage ----------
  injecter();
  document.getElementById('ecran-panier').addEventListener('change', changementEcran);
  envelopper();
  majBadges();

  window.GH = {
    ouvrir: ouvrir,
    pop: function (st) { afficherEcran(st.nom); },
    ouvert: function () { return courant !== ''; },
    apresCommande: apresCommande
  };
})();
