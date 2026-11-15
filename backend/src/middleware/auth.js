const jwt = require('jsonwebtoken');
const config = require('../config');

module.exports = function authentifier(req, res, next) {
  const header = req.headers.authorization || '';
  const [type, token] = header.split(' ');

  if (type !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'jeton manquant' });
  }

  try {
    req.utilisateur = jwt.verify(token, config.jwtSecret);
    next();
  } catch (err) {
    res.status(401).json({ message: 'jeton invalide ou expire' });
  }
};