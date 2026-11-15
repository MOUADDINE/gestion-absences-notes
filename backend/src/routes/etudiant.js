const express = require('express');
const pool = require('../db');
const config = require('../config');
const authentifier = require('../middleware/auth');
const autoriser = require('../middleware/roles');

const router = express.Router();

router.get('/mon-dossier', authentifier, autoriser('etudiant'), async (req, res) => {
  const etudiantId = req.utilisateur.id;

  const absences = await pool.query(
    `SELECT a.id, to_char(a.date_absence, 'YYYY-MM-DD') AS date_absence,
            a.justifiee, m.nom AS matiere
     FROM absences a
     JOIN matieres m ON m.id = a.matiere_id
     WHERE a.etudiant_id = $1
     ORDER BY a.date_absence DESC, a.id DESC`,
    [etudiantId]
  );

  const notes = await pool.query(
    `SELECT n.id, n.valeur::float AS valeur,
            to_char(n.date_note, 'YYYY-MM-DD') AS date_note, m.nom AS matiere
     FROM notes n
     JOIN matieres m ON m.id = n.matiere_id
     WHERE n.etudiant_id = $1
     ORDER BY n.date_note DESC, n.id DESC`,
    [etudiantId]
  );

  const nonJustifiees = absences.rows.filter((a) => !a.justifiee).length;

  res.json({
    absences: absences.rows,
    notes: notes.rows,
    resume: {
      total_absences: absences.rows.length,
      absences_non_justifiees: nonJustifiees,
      seuil_max_absences: config.maxAbsences,
      seuil_depasse: nonJustifiees > config.maxAbsences,
    },
  });
});

module.exports = router;