// Recherche et filtres, utilisés par le serveur et par le navigateur.
// « Développeur » et « developpeur » doivent donner les mêmes résultats.
export const normaliser = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/œ/gi, 'oe').toLowerCase();

export const ilYA = (jours) => new Date(Date.now() - jours * 86400000).toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });

export const PAR_PAGE = 10;

export const FACETTES = ['ville', 'langue', 'teletravail', 'temps', 'categorie', 'entreprise'];
const TRIS = {
  limite: (a, b) => (a.date_limite ?? '9999').localeCompare(b.date_limite ?? '9999'),
  titre: (a, b) => a.titre.localeCompare(b.titre, 'fr'),
};

// « Ottawa » comprend ses localités (Orléans, Nepean…), donc tout sauf Gatineau.
const correspond = (o, c, v) => o[c] === v || (c === 'ville' && v === 'Ottawa' && o.ville !== 'Gatineau');

// Quelques centaines d'offres : on filtre en mémoire, ce qui donne aussi le compte de chaque filtre.
export function chercher(liste, { q = '', tri = '', page = 1, ...f }) {
  const mots = normaliser(q).split(/\s+/).filter(Boolean).slice(0, 10);
  const trouvees = liste.filter((o) => mots.every((m) => o.recherche.includes(m)));
  const garder = (sauf) => trouvees.filter((o) => FACETTES.every((c) => c === sauf || !f[c] || correspond(o, c, f[c])));
  const facettes = Object.fromEntries(FACETTES.map((c) => {
    const comptes = new Map();
    for (const o of garder(c)) if (o[c]) comptes.set(o[c], (comptes.get(o[c]) ?? 0) + 1);
    if (c === 'ville' && comptes.size) comptes.set('Ottawa', garder(c).filter((o) => correspond(o, c, 'Ottawa')).length);
    return [c, [...comptes].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr'))];
  }));
  const offres = garder().sort((a, b) => b.cree_le.localeCompare(a.cree_le) || b.id - a.id);
  if (Object.hasOwn(TRIS, tri)) offres.sort(TRIS[tri]);
  return { total: offres.length, offres: offres.slice((page - 1) * PAR_PAGE, page * PAR_PAGE), facettes };
}
