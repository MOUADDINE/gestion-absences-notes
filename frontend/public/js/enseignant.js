const utilisateur = exigerRole('enseignant');
document.getElementById('nom').textContent = utilisateur.nom;
document.getElementById('btn-deconnexion').addEventListener('click', deconnexion);
document.getElementById('abs-date').valueAsDate = new Date();

function afficherMessage(texte, estErreur) {
  const m = document.getElementById('message');
  m.textContent = texte;
  m.className = estErreur ? 'erreur' : 'succes';
}

// Execute une action, affiche le resultat, puis recharge les listes.
async function agir(action, texteSucces) {
  try {
    await action();
    afficherMessage(texteSucces, false);
    await chargerListes();
  } catch (err) {
    afficherMessage(err.message, true);
  }
}

function remplirSelect(select, elements) {
  select.replaceChildren();
  for (const e of elements) {
    const option = document.createElement('option');
    option.value = e.id;
    option.textContent = e.nom;
    select.appendChild(option);
  }
}

function creerBouton(texte, action) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'petit';
  b.textContent = texte;
  b.addEventListener('click', action);
  return b;
}

function ajouterLigneAction(corps, valeurs, bouton) {
  ajouterLigne(corps, valeurs);
  const td = document.createElement('td');
  td.appendChild(bouton);
  corps.lastElementChild.appendChild(td);
}

async function chargerReferentiel() {
  const [etudiants, matieres] = await Promise.all([
    api('/referentiel/etudiants'),
    api('/referentiel/matieres'),
  ]);
  for (const id of ['abs-etudiant', 'note-etudiant']) remplirSelect(document.getElementById(id), etudiants);
  for (const id of ['abs-matiere', 'note-matiere']) remplirSelect(document.getElementById(id), matieres);
}

async function chargerListes() {
  const absences = await api('/absences');
  const corpsAbs = document.getElementById('liste-absences');
  corpsAbs.replaceChildren();
  for (const a of absences) {
    ajouterLigneAction(
      corpsAbs,
      [String(a.date_absence).slice(0, 10), a.etudiant, a.matiere, a.justifiee ? 'Oui' : 'Non'],
      creerBouton(a.justifiee ? 'Marquer non justifiée' : 'Marquer justifiée', () =>
        agir(() => api('/absences/' + a.id, {
          method: 'PUT',
          body: JSON.stringify({ justifiee: !a.justifiee }),
        }), 'Absence modifiée.'))
    );
  }

  const notes = await api('/notes');
  const corpsNotes = document.getElementById('liste-notes');
  corpsNotes.replaceChildren();
  for (const n of notes) {
    ajouterLigneAction(
      corpsNotes,
      [String(n.date_note).slice(0, 10), n.etudiant, n.matiere, n.valeur],
      creerBouton('Modifier', () => {
        const saisie = prompt('Nouvelle note (0 à 20) :', n.valeur);
        if (saisie === null) return;
        const valeur = Number(saisie.replace(',', '.'));
        if (saisie.trim() === '' || !Number.isFinite(valeur)) {
          afficherMessage('Note invalide.', true);
          return;
        }
        agir(() => api('/notes/' + n.id, {
          method: 'PUT',
          body: JSON.stringify({ valeur }),
        }), 'Note modifiée.');
      })
    );
  }
}

document.getElementById('form-absence').addEventListener('submit', (e) => {
  e.preventDefault();
  agir(() => api('/absences', {
    method: 'POST',
    body: JSON.stringify({
      etudiant_id: Number(document.getElementById('abs-etudiant').value),
      matiere_id: Number(document.getElementById('abs-matiere').value),
      date_absence: document.getElementById('abs-date').value,
      justifiee: document.getElementById('abs-justifiee').checked,
    }),
  }), 'Absence enregistrée.');
});

document.getElementById('form-note').addEventListener('submit', (e) => {
  e.preventDefault();
  const saisie = document.getElementById('note-valeur').value;
  if (saisie === '') {
    afficherMessage('Saisissez une note.', true);
    return;
  }
  agir(async () => {
    await api('/notes', {
      method: 'POST',
      body: JSON.stringify({
        etudiant_id: Number(document.getElementById('note-etudiant').value),
        matiere_id: Number(document.getElementById('note-matiere').value),
        valeur: Number(saisie),
      }),
    });
    document.getElementById('note-valeur').value = '';
  }, 'Note enregistrée.');
});

(async () => {
  try {
    await chargerReferentiel();
    await chargerListes();
  } catch (err) {
    afficherMessage(err.message, true);
  }
})();