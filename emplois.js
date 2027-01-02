// Version publiée : la recherche et les filtres se font dans le navigateur, à partir de offres.json.
import { FACETTES, chercher, normaliser, ilYA } from './recherche.js?v=5de2ad6e';
import { liste, reglages } from './affichage.js?v=5de2ad6e';

reglages.contact = document.querySelector('footer a[href="/contact"]') ? 'oui' : '';

const parametres = new URLSearchParams(location.search);
const main = document.querySelector('main');
const message = (texte) => { main.innerHTML = '<div class="cadre page"><p role="status"></p></div>'; main.querySelector('p').textContent = texte; };

if ([...parametres.values()].some(Boolean)) {
  message('Chargement des offres…');
  try {
    const reponse = await fetch('/offres.json');
    if (!reponse.ok) throw new Error(reponse.status);
    const { etat, offres: toutes } = await reponse.json();
    const offres = toutes.filter((o) => !o.date_limite || o.date_limite >= ilYA(0))
      .map((o) => ({ ...o, recherche: normaliser([o.titre, o.entreprise, o.ville].join(' ')) }));
    const f = Object.fromEntries(['q', ...FACETTES, 'tri'].map((c) => [c, (parametres.get(c) ?? '').trim().slice(0, 200)]));
    f.ville ||= 'Ottawa'; // Gatineau seulement si on le demande
    f.page = Math.min(10000, Math.max(1, parseInt(parametres.get('page'), 10) || 1));
    const autre = chercher(offres, { q: f.q, ville: f.ville === 'Gatineau' ? 'Ottawa' : 'Gatineau' }).total;
    const page = new DOMParser().parseFromString(liste(f, chercher(offres, f), etat, autre), 'text/html');
    document.title = page.title;
    for (const s of ['header', 'main']) document.querySelector(s).replaceWith(page.querySelector(s));
  } catch {
    message('Les offres n’ont pas pu être chargées. Vérifiez votre connexion, puis rechargez la page.');
  }
}
