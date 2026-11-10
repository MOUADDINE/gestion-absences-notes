const { Pool } = require('pg');
const config = require('./config');

const pool = new Pool({ ...config.db, connectionTimeoutMillis: 3000 });

pool.on('error', (err) => {
  console.error('Erreur inattendue du pool PostgreSQL :', err.message);
});

module.exports = pool;