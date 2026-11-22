const express = require('express');
const pool = require('../db');
const authentifier = require('../middleware/auth');
const autoriser = require('../middleware/roles');

const router = express.Router();
router.use(authentifier, autoriser('enseignant'));

router.get('/etudiants', async (req, res) => {
  const { rows } = await pool.query(
    "SELECT id, nom FROM utilisateurs WHERE role = 'etudiant' ORDER BY nom"
  );
  res.json(rows);
});

router.get('/matieres', async (req, res) => {
  const { rows } = await pool.query('SELECT id, nom FROM matieres ORDER BY nom');
  res.json(rows);
});

module.exports = router;