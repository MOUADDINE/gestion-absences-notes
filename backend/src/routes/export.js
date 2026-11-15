const express = require('express');
const pool = require('../db');
const authentifier = require('../middleware/auth');
const autoriser = require('../middleware/roles');

const router = express.Router();
router.use(authentifier, autoriser('administration'));

function cellule(valeur) {
  let texte = valeur === null || valeur === undefined ? '' : String(valeur);
  // Protection contre l'injection de formules dans Excel
  if (/^[=+\-@]/.test(texte)) texte = "'" + texte;
  return `"${texte.replace(/"/g, '""')}"`;
}

function envoyerCsv(res, nomFichier, entetes, lignes) {
  const contenu = [entetes, ...lignes]
    .map((ligne) => ligne.map(cellule).join(';'))
    .join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${nomFichier}"`);
  res.send('\uFEFF' + contenu);
}

router.get('/absences', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT u.nom, u.email, m.nom AS matiere,
            to_char(a.date_absence, 'YYYY-MM-DD') AS date_absence, a.justifiee
     FROM absences a
     JOIN utilisateurs u ON u.id = a.etudiant_id
     JOIN matieres m ON m.id = a.matiere_id
     ORDER BY u.nom, a.date_absence`
  );
  envoyerCsv(
    res,
    'absences.csv',
    ['Etudiant', 'Email', 'Matiere', 'Date', 'Justifiee'],
    rows.map((r) => [r.nom, r.email, r.matiere, r.date_absence, r.justifiee ? 'oui' : 'non'])
  );
});

router.get('/notes', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT u.nom, u.email, m.nom AS matiere, n.valeur::float AS valeur,
            to_char(n.date_note, 'YYYY-MM-DD') AS date_note
     FROM notes n
     JOIN utilisateurs u ON u.id = n.etudiant_id
     JOIN matieres m ON m.id = n.matiere_id
     ORDER BY u.nom, n.date_note`
  );
  envoyerCsv(
    res,
    'notes.csv',
    ['Etudiant', 'Email', 'Matiere', 'Note', 'Date'],
    rows.map((r) => [r.nom, r.email, r.matiere, r.valeur, r.date_note])
  );
});

module.exports = router;