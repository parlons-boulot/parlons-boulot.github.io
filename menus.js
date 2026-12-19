// Ferme le menu de filtre ouvert quand on clique ailleurs ou qu'on appuie sur Échap.
const fermer = (sauf) => document.querySelectorAll('.filtre[open]').forEach((d) => { if (d !== sauf) d.open = false; });
document.addEventListener('click', (e) => fermer(e.target.closest('.filtre')));
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const ouvert = document.querySelector('.filtre[open]');
  fermer();
  ouvert?.querySelector('summary').focus();
});
