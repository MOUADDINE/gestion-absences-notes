const utilisateur = exigerRole('etudiant');
document.getElementById('nom').textContent = utilisateur.nom;
document.getElementById('btn-deconnexion').addEventListener('click', deconnexion);

async function charger() {
  try {
    const dossier = await api('/mon-dossier');
    const r = dossier.resume;

    document.getElementById('resume').textContent =
      'Absences : ' + r.total_absences + ' (dont ' + r.absences_non_justifiees +
      ' non justifiée(s)). Seuil maximum : ' + r.seuil_max_absences + '.';

    if (r.seuil_depasse) {
      document.getElementById('alerte').textContent =
        'Attention : le nombre maximal d\'absences non justifiées (' +
        r.seuil_max_absences + ') est dépassé.';
    }

    const absences = document.getElementById('absences');
    for (const a of dossier.absences) {
      ajouterLigne(absences, [a.date_absence, a.matiere, a.justifiee ? 'Oui' : 'Non']);
    }

    const notes = document.getElementById('notes');
    for (const n of dossier.notes) {
      ajouterLigne(notes, [n.date_note, n.matiere, n.valeur]);
    }
  } catch (err) {
    document.getElementById('alerte').textContent = err.message;
  }
}

charger();