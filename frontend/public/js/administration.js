const utilisateur = exigerRole('administration');
document.getElementById('nom').textContent = utilisateur.nom;
document.getElementById('btn-deconnexion').addEventListener('click', deconnexion);

async function exporter(chemin, nomFichier) {
  const m = document.getElementById('message');
  try {
    await telecharger(chemin, nomFichier);
    m.textContent = 'Fichier ' + nomFichier + ' téléchargé.';
    m.className = 'succes';
  } catch (err) {
    m.textContent = err.message;
    m.className = 'erreur';
  }
}

document.getElementById('btn-absences').addEventListener('click', () =>
  exporter('/export/absences', 'absences.csv'));
document.getElementById('btn-notes').addEventListener('click', () =>
  exporter('/export/notes', 'notes.csv'));