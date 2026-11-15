const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const config = require('../config');
const authentifier = require('../middleware/auth');

const router = express.Router();

router.post('/login', async (req, res) => {
  const { email, mot_de_passe } = req.body || {};
  if (!email || !mot_de_passe) {
    return res.status(400).json({ message: 'email et mot_de_passe requis' });
  }

  const { rows } = await pool.query(
    'SELECT id, nom, email, mot_de_passe_hash, role FROM utilisateurs WHERE email = $1',
    [email]
  );
  const user = rows[0];
  const ok = user && (await bcrypt.compare(mot_de_passe, user.mot_de_passe_hash));
  if (!ok) {
    return res.status(401).json({ message: 'identifiants invalides' });
  }

  const token = jwt.sign({ id: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: '8h',
  });

  res.json({
    token,
    utilisateur: { id: user.id, nom: user.nom, email: user.email, role: user.role },
  });
});

router.get('/moi', authentifier, (req, res) => {
  res.json(req.utilisateur);
});

module.exports = router;