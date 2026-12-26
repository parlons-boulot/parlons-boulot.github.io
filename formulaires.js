// Envoie un formulaire sans quitter la page. Un seul envoi à la fois.
import { lienBureau } from './annonce.js?v=5de2ad6e';

const formulaire = document.querySelector('form[data-merci]'), etat = document.querySelector('#etat'), bouton = formulaire.querySelector('button'), texteBouton = bouton.textContent;
const ref = crypto.randomUUID(); // reconnaît une annonce déjà traitée
const dire = (classe, texte) => { etat.className = classe; etat.textContent = texte; etat.hidden = false; etat.focus(); etat.scrollIntoView({ block: 'center' }); };

// Le courriel reprend les questions du formulaire, dans l'ordre. Il porte en plus le lien vers l'espace privé.
async function preparer() {
  const envoi = new FormData(), v = Object.fromEntries(new FormData(formulaire));
  for (const [nom, valeur] of Object.entries(v)) {
    const etiquette = formulaire.querySelector(`label[for="${nom}"]`)?.textContent.trim();
    envoi.append(etiquette && !['name', 'email', 'subject', 'message'].includes(nom) ? etiquette : nom, valeur || 'Non précisé');
  }
  const annonce = formulaire.id === 'annonce';
  if (annonce) envoi.append('subject', `Annonce à valider : ${v.titre} (${v.entreprise})`);
  for (const inutile of ['access_key', 'from_name', 'botcheck', 'accord']) delete v[inutile];
  envoi.append(annonce ? 'LIRE, PUBLIER OU REFUSER' : 'LIRE ET RÉPONDRE', await lienBureau(annonce ? { ...v, ref } : v));
  return envoi;
}

formulaire.addEventListener('submit', async (evenement) => {
  evenement.preventDefault();
  if (bouton.disabled) return;
  bouton.disabled = true; bouton.textContent = 'Envoi en cours…';
  try {
    const reponse = await fetch(formulaire.action, { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/json' }, body: JSON.stringify(Object.fromEntries(await preparer())) /* le service abîme les accents d'un envoi classique */, signal: AbortSignal.timeout(20000) });
    const { success } = await reponse.json();
    if (!reponse.ok || !success) throw new Error(reponse.status);
    formulaire.remove();
    dire('succes', formulaire.dataset.merci);
  } catch {
    bouton.disabled = false; bouton.textContent = texteBouton;
    dire('alerte', 'L’envoi n’a pas fonctionné. Vérifiez votre connexion, puis réessayez. Votre texte est toujours là.');
  }
});
