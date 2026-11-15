const express = require('express');
const pool = require('../db');
const authentifier = require('../middleware/auth');
const autoriser = require('../middleware/roles');

const router = express.Router();
router.use(authentifier, autoriser('enseignant'));

const ERREURS_DONNEES = ['23503', '22007', '22008'];

function noteValide(v) {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 20;
}

router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT n.id, n.valeur, n.date_note,
            n.etudiant_id, u.nom AS etudiant,
            n.matiere_id, m.nom AS matiere
     FROM notes n
     JOIN utilisateurs u ON u.id = n.etudiant_id
     JOIN matieres m ON m.id = n.matiere_id
     ORDER BY n.date_note DESC, n.id DESC`
  );
  res.json(rows);
});

router.post('/', async (req, res) => {
  const { etudiant_id, matiere_id, valeur } = req.body || {};
  if (!Number.isInteger(etudiant_id) || !Number.isInteger(matiere_id) || !noteValide(valeur)) {
    return res.status(400).json({ message: 'etudiant_id, matiere_id et valeur (0 a 20) requis' });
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
      `INSERT INTO notes (etudiant_id, matiere_id, valeur, saisie_par)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [etudiant_id, matiere_id, valeur, req.utilisateur.id]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (ERREURS_DONNEES.includes(err.code)) {
      return res.status(400).json({ message: 'matiere invalide' });
    }
    throw err;
  }
});

router.put('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { valeur } = req.body || {};
  if (!Number.isInteger(id) || !noteValide(valeur)) {
    return res.status(400).json({ message: 'identifiant et valeur (0 a 20) requis' });
  }

  const { rows } = await pool.query(
    'UPDATE notes SET valeur = $1 WHERE id = $2 RETURNING *',
    [valeur, id]
  );
  if (!rows[0]) {
    return res.status(404).json({ message: 'note introuvable' });
  }
  res.json(rows[0]);
});

module.exports = router;