// Annonces déposées par les employeurs. Le formulaire prépare un lien vers l'espace privé du responsable, qui décide seul.
const BUREAU = 'https://parlons-boulot.github.io/bureau';
export const CONTRATS = ['Permanent', 'Temporaire', 'Contractuel', 'Saisonnier', 'Étudiant ou stage'];
export const HORAIRES = ['Temps plein', 'Temps partiel', 'Selon les besoins'];
// Seuls ces champs deviendront publics. Les coordonnées de la personne et la raison du recrutement restent dans le courriel.
const PUBLICS = { ref: 'Référence', entreprise: 'Entreprise', ville: 'Ville', langue: 'Langue', contrat: 'Contrat', horaire: 'Horaire', teletravail: 'Organisation', salaire: 'Salaire', limite: 'Date limite', postuler: 'Postuler', description: 'Description' };

const uneLigne = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
export const ficheDe = (v) => ({
  title: `Annonce : ${uneLigne(v.titre)}`,
  body: Object.entries(PUBLICS).map(([c, nom]) => `### ${nom}\n\n${(c === 'description' ? String(v[c]).trim() : uneLigne(v[c])) || '-'}`).join('\n\n'),
});

// Sans connexion, GitHub répond « page introuvable » : on passe donc par sa page de connexion, qui ramène ensuite au brouillon.
export function lienGitHub(v) {
  const brouillon = `/parlons-boulot/site-code/issues/new?${new URLSearchParams(ficheDe(v))}`, connexion = `https://github.com/login?return_to=${encodeURIComponent(brouillon)}`;
  return connexion.length < 7000 ? connexion : `https://github.com${brouillon}`; // trop longue, l'adresse serait refusée
}

// Le contenu voyage compressé après le « # » : cette partie d'une adresse n'est jamais envoyée au serveur du site.
const passer = async (octets, flux) => new Uint8Array(await new Response(new Blob([octets]).stream().pipeThrough(flux)).arrayBuffer());
export async function lienBureau(v) {
  const octets = await passer(new TextEncoder().encode(JSON.stringify(v)), new CompressionStream('deflate-raw'));
  return `${BUREAU}#${btoa(String.fromCharCode(...octets)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}
export async function ouvrirLien(code) {
  const octets = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(await passer(octets, new DecompressionStream('deflate-raw'))));
}

export function lireCorps(titre, corps) {
  const v = { titre: titre.replace(/^(?:Annonce|Refusée)\s*:\s*/, '').trim() }, texte = corps.replace(/\r\n?/g, '\n');
  const debut = texte.indexOf('### Description\n'), tete = debut < 0 ? texte : texte.slice(0, debut);
  for (const [c, nom] of Object.entries(PUBLICS)) if (c !== 'description') v[c] = uneLigne(tete.match(new RegExp(`^### ${nom}\\n+([^\\n]*)`, 'm'))?.[1]).replace(/^-$/, '');
  v.description = debut < 0 ? '' : texte.slice(debut + 16).trim();
  return v;
}
