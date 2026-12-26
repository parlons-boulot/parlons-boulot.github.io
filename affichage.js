// Affichage de la liste, utilisé par le serveur et par le navigateur.
import { PAR_PAGE, ilYA, normaliser } from './recherche.js?v=5de2ad6e';

export const NOM = 'Parlons Boulot'; // nom provisoire

export const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const date = (s) => new Date(s.replace(' ', 'T') + 'Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

export const reglages = { publication: false, contact: '' }; // contact : clé publique Web3Forms, jamais l'adresse courriel
export const logo = `<a class="logo" href="/">${NOM}</a>`;
const colonne = (titre, liens) => `<nav aria-label="${titre}"><h2>${titre}</h2><ul>${liens.map(([nom, url]) => `<li><a href="${url}">${nom}</a></li>`).join('')}</ul></nav>`;
const pied = () => `<footer><div class="cadre pied">
  <div class="marque">${logo}<p>L’emploi en français à Ottawa et à Gatineau, pour les francophones et les nouveaux arrivants.</p><p>Gratuit et sans publicité.</p></div>
  ${colonne('Offres d’emploi', [['Emplois à Ottawa', '/emplois'], ['Emplois à Gatineau', '/emplois?ville=Gatineau'], ['Parcourir Ottawa', '/parcourir'], ['Parcourir Gatineau', '/parcourir-gatineau']])}
  ${colonne('Le site', [['À propos', '/a-propos'], ['Éviter les fausses offres', '/a-propos#fausses-offres'], ...(reglages.contact ? [['Publier une offre', '/publier'], ['Nous contacter', '/contact']] : []), ['Confidentialité', '/confidentialite']])}
</div><div class="cadre mentions"><p>© ${new Date().getFullYear()} ${NOM}</p><p>Site indépendant, non affilié aux employeurs. Les candidatures se font sur leurs sites.</p></div></footer>`;
export const gabarit = (titre, contenu, entete = logo) => `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#55215f">
<title>${titre.startsWith(NOM) ? e(titre) : `${e(titre)} | ${NOM}`}</title><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/icones/logo.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icones/icone-180.png"><link rel="manifest" href="/site.webmanifest"><link rel="stylesheet" href="/style.css?v=5de2ad6e"><script src="/menus.js?v=5de2ad6e" defer></script></head>
<body><a class="evitement" href="#contenu">Aller au contenu</a>
<header class="entete"><div class="cadre">${entete}
<nav aria-label="Principale"><a href="/parcourir">Parcourir</a><a href="/a-propos"${reglages.contact ? ' class="large"' : ''}>À propos</a>${reglages.publication || reglages.contact ? '<a href="/publier">Publier<span class="large"> une offre</span></a>' : ''}</nav></div></header>
<main id="contenu">${contenu}</main>
${pied()}
</body></html>`;

export const pluriel = (n) => `${n} offre${n > 1 ? 's' : ''}`;
export const vers = (f) => e('/emplois?' + new URLSearchParams(Object.entries(f).filter(([c, v]) => v && !(c === 'ville' && v === 'Ottawa'))));

// Simples liens de recherche : les conditions d'Indeed et d'Eluta interdisent de copier leurs annonces.
// Grands sites d'emploi : chaque lien ouvre directement leurs résultats pour ces mots, dans la bonne ville.
// Vérifiés à la main en décembre 2026. Glassdoor ne connaît la ville que par un numéro (Ottawa : 2286068).
const LIEU = { Ottawa: ['Ottawa, ON', 'Ottawa, Ontario, Canada'], Gatineau: ['Gatineau, QC', 'Gatineau, Québec, Canada'] };
const q = (base, p) => `${base}?${new URLSearchParams(p)}`;
const FRANCAIS = new Set(['Indeed', 'Google', 'Jobillico']); // les autres cherchent mieux en anglais
const SITES = [
  ['Indeed', (m, v) => q('https://emplois.ca.indeed.com/jobs', { q: m, l: LIEU[v][0] })],
  ['Google', (m, v) => q('https://www.google.com/search', { q: `${m} ${v}`, udm: '8' })],
  ['LinkedIn', (m, v) => q('https://www.linkedin.com/jobs/search/', { keywords: m, location: LIEU[v][1] })],
  ['Jobillico', (m, v) => q('https://www.jobillico.com/recherche-emploi', { skwd: m, scty: LIEU[v][0] })],
  ['Workopolis', (m, v) => q('https://www.workopolis.com/search', { q: m, l: LIEU[v][0] })],
  ['ZipRecruiter', (m, v) => q('https://www.ziprecruiter.ca/jobs-search', { search: m, location: LIEU[v][0] })],
  ['Glassdoor', (m, v) => { const s = normaliser(m).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); return v === 'Ottawa' ? `https://www.glassdoor.ca/Job/ottawa-${s}-jobs-SRCH_IL.0,6_IC2286068_KO7,${7 + s.length}.htm` : null; }],
  ['Eluta', (m, v) => q('https://www.eluta.ca/search', { q: m, l: LIEU[v][0] })],
];
const dehors = (href, nom) => `<a href="${e(href)}" target="_blank" rel="noopener">${nom}</a>`;
const puces = ([fr, en], ville, sauf = []) => `<p class="puces">${SITES.filter(([nom]) => !sauf.includes(nom)).map(([nom, lien]) => [nom, lien(FRANCAIS.has(nom) ? fr : en, ville)]).filter(([, h]) => h).map(([nom, h]) => dehors(h, nom)).join('')}</p>`;
// Emplois sans expérience : ce qui est cherché en français, puis en anglais.
// Jobillico, surtout québécois, a peu de ces emplois à Ottawa.
const DEBUTS = [['Entrepôt', 'entrepôt', 'warehouse'], ['Entretien ménager', 'entretien ménager', 'cleaner'], ['Agent de sécurité', 'agent de sécurité', 'security guard'], ['Restauration rapide', 'restauration rapide', 'fast food'], ['Caissier, commis de magasin', 'caissier', 'cashier']];

// Les deux champs de recherche, sur l'accueil et en haut des résultats.
export function recherche(f, villes) {
  const choix = [...new Set(['Ottawa', ...villes.map(([v]) => v).filter((v) => v !== 'Gatineau'), f.ville ?? 'Ottawa', 'Gatineau'])];
  return `<form class="recherche" action="/emplois" role="search">
  <input type="search" name="q" value="${e(f.q)}" maxlength="200" placeholder="métier ou mots-clés" aria-label="Métier ou mots-clés">
  <select name="ville" aria-label="Ville ou secteur">${choix.map((v) => `<option value="${v === 'Ottawa' ? '' : e(v)}"${v === (f.ville || 'Ottawa') ? ' selected' : ''}>${e(v)}</option>`).join('')}</select>
  <button class="bouton prune">Chercher</button></form>`;
}

export const heure = (d) => new Date(d.replace(' ', 'T') + 'Z').toLocaleString('fr-CA', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'America/Toronto' });

function depuis(o) {
  if (!o.date_precise) return '';
  const jours = Math.max(0, Math.round((Date.parse(ilYA(0)) - Date.parse(o.cree_le.slice(0, 10))) / 86400000));
  if (jours > 30) return 'il y a plus de 30 jours';
  return jours === 0 ? 'aujourd’hui' : jours === 1 ? 'hier' : `il y a ${jours} jours`;
}

const fiche = (o) => `<li class="fiche"><div>
  <p><a class="employeur" href="${vers({ entreprise: o.entreprise, ville: o.ville === 'Gatineau' ? 'Gatineau' : '' })}">${e(o.entreprise)}</a></p>
  <h2><a href="${o.url?.startsWith('/') ? e(o.url) : o.url ? `${e(o.url)}" target="_blank" rel="noopener` : `/offres/${o.id}`}">${e(o.titre)}</a></h2>
  <p class="etiquettes">${[o.langue, o.teletravail, o.temps].filter(Boolean).map((x) => `<span>${e(x)}</span>`).join('')}</p></div>
  <div class="reperes"><strong>${e(o.ville)}</strong>${[depuis(o), o.date_limite && `jusqu’au ${date(`${o.date_limite} 17:00:00`)}`].filter(Boolean).map((x) => `<span>${e(x)}</span>`).join('')}${o.salaire ? `<span class="salaire">${e(o.salaire)}</span>` : ''}</div></li>`;

const NOMS = { langue: 'Langue', teletravail: 'Télétravail', temps: 'Horaire', categorie: 'Catégorie', entreprise: 'Employeur' };
const TRIS = { '': 'Plus récentes', limite: 'Date limite proche', titre: 'Titre de A à Z' };

function menu(titre, actif, liens, precision = '') {
  return `<details class="filtre${actif ? ' actif' : ''}" name="filtre"><summary>${e(titre)}${precision ? `<span class="precision"> : ${e(precision)}</span>` : ''}</summary><ul>${liens.join('')}</ul></details>`;
}

// Un grand bouton vers la suite, puis les numéros : première page, voisines, dernière.
function pagination(f, page, pages, total) {
  const adresse = (n) => vers({ ...f, page: n > 1 ? n : '' });
  const reste = Math.min(PAR_PAGE, total - page * PAR_PAGE);
  const numeros = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return `<nav class="pagination" aria-label="Pages">
    ${reste > 0 ? `<a class="bouton prune" href="${adresse(page + 1)}">${reste > 1 ? `Voir les ${reste} offres suivantes` : 'Voir l’offre suivante'}</a>` : ''}
    ${page > 1 ? `<a class="bouton contour" href="${adresse(page - 1)}">Offres précédentes</a>` : ''}
    <ol>${numeros.map((n, i) => `${i && n - numeros[i - 1] > 1 ? '<li>…</li>' : ''}<li>${n === page ? `<span aria-current="page">${n}</span>` : `<a href="${adresse(n)}" aria-label="Page ${n}">${n}</a>`}</li>`).join('')}</ol></nav>`;
}

export function liste(f, { total, offres, facettes }, etat, compteAutre) {
  const { page, ...sansPage } = f;
  const pages = Math.ceil(total / PAR_PAGE);
  const lien = (texte, changement, compte, choisi) => `<li><a href="${vers({ ...sansPage, ...changement })}"${choisi ? ' aria-current="true"' : ''}>${e(texte)}${compte ? ` <span>${compte}</span>` : ''}</a></li>`;
  const menus = Object.entries(NOMS).filter(([c]) => facettes[c].length || f[c]).map(([c, nom]) => menu(f[c] || nom, f[c], [
    ...facettes[c].map(([v, n]) => lien(v, { [c]: v }, n, v === f[c])), f[c] ? lien('Retirer ce filtre', { [c]: '' }) : '']));
  const tri = TRIS[f.tri] ?? TRIS[''];
  const gatineau = f.ville === 'Gatineau';
  const autre = gatineau ? 'Ottawa' : 'Gatineau';
  const filtre = Object.keys(NOMS).some((c) => f[c]);
  const titre = `${f.q ? `Emplois « ${f.q} »` : 'Emplois'} à ${f.ville}`;
  const maj = etat.maj ? `Mise à jour le ${heure(etat.maj)}.` : '';
  const attente = etat.complet ? '' : ' Certaines sources ne sont pas encore chargées. Rechargez la page dans quelques minutes.';
  return gabarit(titre, `<div class="cadre">
<div class="filtres">${menu('Trier', true, Object.entries(TRIS).map(([c, nom]) => lien(nom, { tri: c }, 0, nom === tri)), tri)}
  ${menus.join('')}${filtre ? `<a class="effacer" href="${vers({ q: f.q, ville: f.ville })}">Tout effacer</a>` : ''}</div>
<div class="colonnes"><section>
  <div class="ligne"><h1>${e(titre)}</h1>${offres.length ? `<p class="discret">Offres ${(page - 1) * PAR_PAGE + 1} à ${(page - 1) * PAR_PAGE + offres.length} sur ${total}</p>` : ''}</div>
  ${offres.length ? `<ul class="fiches">${offres.map(fiche).join('')}</ul>` : '<p class="vide">Aucune offre ne correspond. Essayez un mot plus général ou retirez un filtre.</p>'}
  ${pages > 1 && page <= pages ? pagination(f, page, pages, total) : ''}
</section><aside>
  <div class="bloc"><h2>Chercher ailleurs</h2>
    <h3>Grands sites d’emploi</h3><p class="note">${f.q ? `« ${e(f.q)} »` : 'Offres bilingues'} à ${f.ville}</p>
    ${puces([`${f.q ?? ""} bilingue`.trim(), `${f.q ?? ""} bilingual`.trim()], gatineau ? "Gatineau" : "Ottawa")}
    <h3>Agences de placement</h3><p class="note">Elles embauchent pour des entreprises</p>
    <p class="puces">${dehors('https://www.adecco.com/fr-ca/recherche-demploi', 'Adecco')}${dehors(gatineau ? 'https://www.randstad.ca/fr/jobs/' : 'https://www.randstad.ca/fr/jobs/ontario/ottawa/', 'Randstad')}${dehors("https://www.manpower.ca/fr/pour-les-chercheurs-d'emploi/-trouver-un-emploi", 'Manpower')}</p>
    <h3>Emploi public et aide en français</h3><ul>
    <li>${dehors('https://www.canada.ca/fr/services/emplois/opportunites/gouvernement.html', 'Gouvernement du Canada')}</li>
    ${gatineau ? `<li>${dehors('https://www.quebecemploi.gouv.qc.ca/', 'Québec emploi')}</li><li>${dehors('https://www.jobboom.com/fr/emploi/_lfr', 'Jobboom')}</li>` : `<li>${dehors('https://emplois.cepeo.on.ca/Forms/CEPEOJobPostings', 'Écoles publiques (CEPEO)')}</li>
    <li>${dehors('https://uottawa.wd3.myworkdayjobs.com/fr-CA/uOttawa_External_Career_Site', 'Université d’Ottawa')}</li>
    <li>${dehors('https://nac-cna.ca/fr/careers', 'Centre national des Arts')}</li>
    <li>${dehors('https://www.connexionsfrancophones.ca/fr', 'Connexions francophones (aide aux nouveaux arrivants)')}</li>`}</ul></div>
  ${gatineau ? '' : `<div class="bloc"><h2>Premier emploi, sans expérience</h2><p class="note">Offres à Ottawa, souvent en anglais. Touchez un métier, puis un site.</p>
    ${DEBUTS.map(([nom, ...mots]) => `<details class="metier"><summary>${nom}</summary>${puces(mots, 'Ottawa', ['Jobillico'])}</details>`).join('')}
    <p class="aussi">Aussi : ${dehors('https://careers.mcdonalds.ca/', 'McDonald’s, offres d’équipier')}</p></div>`}
  <div class="bloc"><h2>${gatineau ? 'Retour à Ottawa' : 'Aussi à Gatineau'}</h2><p><a href="${vers({ q: f.q, ville: autre })}">${pluriel(compteAutre)}${f.q ? ` pour « ${e(f.q)} »` : ''} à ${autre}</a></p></div>
  ${gatineau ? '' : '<div class="bloc"><h2>« Débutant, français non exigé »</h2><p>Ces emplois n’exigent pas d’expérience dans l’annonce. Le travail se fait souvent en anglais.</p></div>'}
  <p class="discret">${maj}${attente} L’annonce originale fait toujours foi.</p>
</aside></div></div>`, logo + recherche(f, facettes.ville));
}
