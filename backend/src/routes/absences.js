const express = require('express');
const pool = require('../db');
const authentifier = require('../middleware/auth');
const autoriser = require('../middleware/roles');

const router = express.Router();
router.use(authentifier, autoriser('enseignant'));

const ERREURS_DONNEES = ['23503', '22007', '22008'];

router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT a.id, a.date_absence, a.justifiee,
            a.etudiant_id, u.nom AS etudiant,
            a.matiere_id, m.nom AS matiere
     FROM absences a
     JOIN utilisateurs u ON u.id = a.etudiant_id
     JOIN matieres m ON m.id = a.matiere_id
     ORDER BY a.date_absence DESC, a.id DESC`
  );
  res.json(rows);
});

router.post('/', async (req, res) => {
  const { etudiant_id, matiere_id, date_absence, justifiee = false } = req.body || {};
  if (!Number.isInteger(etudiant_id) || !Number.isInteger(matiere_id) || !date_absence) {
    return res.status(400).json({ message: 'etudiant_id, matiere_id et date_absence requis' });
  }

  const etu = await pool.query(
    "SELECT 1 FROM utilisateurs WHERE id = $1 AND role = 'etudiant'",
    [etudiant_id]
  );
  if (etu.rowCount === 0) {
    return res.status(400).json({ message: 'etudiant introuvable' });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO absences (etudiant_id, matiere_id, date_absence, justifiee, saisie_par)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [etudiant_id, matiere_id, date_absence, Boolean(justifiee), req.utilisateur.id]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (ERREURS_DONNEES.includes(err.code)) {
      return res.status(400).json({ message: 'matiere ou date invalide' });
    }
    throw err;
  }
});

router.put('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ message: 'identifiant invalide' });
  }
  const { date_absence, justifiee } = req.body || {};

  try {
    const { rows } = await pool.query(
      `UPDATE absences
       SET date_absence = COALESCE($1, date_absence),
           justifiee = COALESCE($2, justifiee)
       WHERE id = $3 RETURNING *`,
      [date_absence ?? null, justifiee ?? null, id]
    );
    if (!rows[0]) {
      return res.status(404).json({ message: 'absence introuvable' });
    }
    res.json(rows[0]);
  } catch (err) {
    if (ERREURS_DONNEES.includes(err.code)) {
      return res.status(400).json({ message: 'date invalide' });
    }
    throw err;
  }
});

module.exports = router;