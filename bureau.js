// Espace privé du responsable : lire un message, publier ou refuser une annonce, répondre.
// Le lien d'un courriel suffit pour lire, refuser et répondre. Publier exige le compte GitHub du propriétaire :
// soit en s'y connectant, soit avec une clé gardée dans ce navigateur, qui publie en un geste et montre la liste des annonces.
import { e } from './affichage.js?v=5de2ad6e';
import { ficheDe, lienGitHub, lireCorps, ouvrirLien } from './annonce.js?v=5de2ad6e';

const API = 'https://api.github.com/repos/parlons-boulot/site-code/issues', CASE = 'cle-bureau', REFUS = 'annonces-refusees';
const refusees = () => JSON.parse(localStorage.getItem(REFUS) ?? '[]');
const zone = document.querySelector('#bureau');
let cle = localStorage.getItem(CASE) ?? '';

async function appeler(chemin = '', methode = 'GET', corps) {
  const r = await fetch(API + chemin, { method: methode, cache: 'no-store', headers: { authorization: `Bearer ${cle}`, accept: 'application/vnd.github+json' }, body: corps && JSON.stringify(corps), signal: AbortSignal.timeout(20000) });
  if ([401, 403, 404].includes(r.status)) throw Object.assign(new Error('Clé refusée.'), { acces: true });
  if (!r.ok) throw new Error(`GitHub a répondu ${r.status}.`);
  return r.json();
}
const montrer = (html) => { zone.innerHTML = html; };
const prevenir = (texte) => { const p = zone.querySelector('#avis'); p.className = 'alerte'; p.textContent = texte; p.hidden = false; p.focus(); };
const AVIS = '<p id="avis" role="status" tabindex="-1" hidden></p>';

function demanderCle(erreur = '') {
  montrer(`<h1>Espace privé</h1><p class="chapo">Cette page montre la liste des annonces acceptées. Elle demande votre clé, une seule fois par appareil.</p>${erreur ? `<p class="alerte" role="alert">${e(erreur)}</p>` : ''}
<form class="panneau"><div class="champ"><label for="cle">Clé d’accès</label><input id="cle" type="password" autocomplete="current-password" required></div><button class="bouton prune">Entrer</button></form><p>Pour lire, publier ou refuser une nouvelle annonce, ouvrez plutôt le lien reçu par courriel : aucune clé n’est nécessaire.</p>`);
  zone.querySelector('form').addEventListener('submit', (ev) => { ev.preventDefault(); cle = zone.querySelector('#cle').value.trim(); ouvrir(true); });
}

const lignes = (paires) => `<dl class="lecture">${paires.filter(([, v]) => v).map(([n, v]) => `<div><dt>${n}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>`;
const repondre = (v, sujet) => `<a class="bouton contour" href="mailto:${e(encodeURIComponent(v.email).replace('%40', '@'))}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(`Bonjour ${v.name},\n\n`)}">Répondre</a>`;
const RETOUR = '<p><a href="/bureau">Voir toutes les annonces</a></p>';

function message(v) {
  montrer(`<h1>${e(v.subject)}</h1><p class="chapo">Message de ${e(v.name)}</p><div class="panneau"><div class="description">${e(v.message)}</div>
${lignes([['Courriel', v.email], ['Téléphone', v.phone]])}<div class="actions">${repondre(v, `Votre message à Parlons Boulot : ${v.subject}`)}</div></div>`);
}

function annonce(v, fiches) {
  const faite = fiches.find((f) => v.ref && lireCorps(f.title, f.body ?? '').ref === v.ref);
  const refusee = !faite && refusees().includes(v.ref), { title, body } = ficheDe(v);
  const etat = refusee ? '<p class="alerte">Vous avez refusé cette annonce. Elle ne sera pas publiée.</p>' : !faite ? '' : faite.title.startsWith('Refusée') ? '<p class="alerte">Vous avez refusé cette annonce.</p>'
    : faite.state === 'open' ? `<p class="succes">Cette annonce est publiée. <a href="/annonce-${faite.number}">La voir</a> (comptez quelques minutes après votre accord)</p>` : '<p class="alerte">Cette annonce a été retirée du site.</p>';
  montrer(`<h1>${e(v.titre)}</h1><p class="chapo">${e(v.entreprise)}</p>${AVIS}${etat}
<div class="panneau"><h2>Ce qui sera public</h2>${lignes([['Ville', v.ville], ['Langue', v.langue], ['Contrat', v.contrat], ['Horaire', v.horaire], ['Organisation', v.teletravail], ['Salaire', v.salaire], ['Date limite', v.limite || 'Aucune : 20 jours en ligne'], ['Postuler', v.postuler]])}<div class="description">${e(v.description)}</div></div>
<div class="panneau"><h2>Pour vous seulement</h2>${lignes([['Pourquoi recruter', v.raison], ['Adresse', v.adresse], ['Site web', v.site], ['Numéro d’entreprise', v.numero], ['Personne', `${v.name}, ${v.fonction}`], ['Courriel', v.email], ['Téléphone', v.telephone]])}</div>
<div class="actions">${faite || refusee ? '' : `${cle ? '<button class="bouton prune" data-publier>Publier</button>' : `<a class="bouton prune" href="${e(lienGitHub(v))}">Publier</a>`}<button class="bouton contour" data-refuser>Refuser</button>`}${repondre(v, `Votre annonce : ${v.titre}`)}</div>${cle || faite || refusee ? '' : '<p class="aide">« Publier » ouvre GitHub, qui vérifie que c’est bien vous. Connectez-vous avec le compte parlons-boulot, puis appuyez sur le bouton vert « Create » ou « Submit new issue ». Si GitHub affiche une erreur 404, <a href="https://github.com/login">connectez-vous ici</a>, puis revenez appuyer sur « Publier ».</p>'}${cle ? RETOUR : ''}`);
  const boutons = [...zone.querySelectorAll('button')];
  const decider = (action) => async () => {
    boutons.forEach((b) => { b.disabled = true; });
    if (!cle) { localStorage.setItem(REFUS, JSON.stringify([...refusees(), v.ref])); annonce(v, fiches); scrollTo(0, 0); return; }
    try {
      const f = action === 'publier' ? await appeler('', 'POST', { title, body }) : await appeler('', 'POST', { title: title.replace(/^Annonce/, 'Refusée'), body: `### Référence\n\n${v.ref}` });
      if (action === 'refuser') await appeler(`/${f.number}`, 'PATCH', { state: 'closed' });
      annonce(v, [f, ...fiches]); scrollTo(0, 0);
    } catch (err) { boutons.forEach((b) => { b.disabled = false; }); prevenir(`Rien n’est confirmé : ${err.message} Rechargez la page avant de réessayer.`); }
  };
  zone.querySelector('[data-publier]')?.addEventListener('click', decider('publier'));
  zone.querySelector('[data-refuser]')?.addEventListener('click', decider('refuser'));
}

function tableau(fiches) {
  const enLigne = fiches.filter((f) => f.state === 'open' && /^Annonce\s*:/.test(f.title));
  montrer(`<h1>Espace privé</h1><p class="chapo">Les nouvelles annonces arrivent par courriel. Ouvrez leur lien pour décider.</p>${AVIS}
<h2>Annonces acceptées (${enLigne.length})</h2>${enLigne.map((f) => { const v = lireCorps(f.title, f.body ?? ''); return `<article class="panneau"><h3>${e(v.titre)}</h3><p>${e(v.entreprise)}, ${e(v.ville)}</p>
<div class="actions"><a class="bouton contour" href="/annonce-${f.number}">Voir</a><a class="bouton contour" href="https://github.com/parlons-boulot/site-code/issues/${f.number}">Corriger</a><button class="bouton contour" data-retirer="${f.number}">Retirer du site</button></div></article>`; }).join('') || '<p>Aucune pour l’instant.</p>'}
<p><button class="bouton contour" data-sortir>Oublier la clé sur cet appareil</button></p>`);
  zone.querySelector('[data-sortir]').addEventListener('click', () => { localStorage.removeItem(CASE); cle = ''; demanderCle(); });
  for (const b of zone.querySelectorAll('[data-retirer]')) b.addEventListener('click', async () => {
    if (!b.dataset.sur) { b.dataset.sur = '1'; b.textContent = 'Confirmer le retrait'; return; }
    b.disabled = true;
    try { await appeler(`/${b.dataset.retirer}`, 'PATCH', { state: 'closed' }); tableau(fiches.filter((f) => f.number !== Number(b.dataset.retirer))); }
    catch (err) { b.disabled = false; prevenir(`Le retrait n’a pas fonctionné : ${err.message}`); }
  });
}

async function ouvrir(nouvelle = false) {
  let v;
  if (location.hash.length > 1) {
    try { v = await ouvrirLien(location.hash.slice(1)); } catch { return montrer(`<h1>Lien incomplet</h1><p>Le lien a été coupé. Rouvrez-le depuis le courriel, ou lisez le message directement dans le courriel.</p>`); }
    if (!v.titre) return message(v);
    if (!cle) return annonce(v, []);
  }
  if (!cle) return demanderCle();
  montrer('<p>Ouverture…</p>');
  try {
    const fiches = [];
    for (let page = 1; page <= 10; page++) { const lot = await appeler(`?state=all&per_page=100&page=${page}`); fiches.push(...lot); if (lot.length < 100) break; }
    if (nouvelle) localStorage.setItem(CASE, cle);
    return v ? annonce(v, fiches) : tableau(fiches);
  } catch (err) {
    if (err.acces) { localStorage.removeItem(CASE); cle = ''; return v ? annonce(v, []) : demanderCle('Cette clé n’est pas acceptée, ou elle a expiré.'); }
    return montrer(`<h1>Connexion impossible</h1><p class="alerte">${e(err.message)} Vérifiez votre connexion, puis rechargez la page.</p>`);
  }
}
addEventListener('hashchange', () => ouvrir());
ouvrir();
