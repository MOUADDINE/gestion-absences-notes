const bcrypt = require('bcryptjs');
const pool = require('../src/db');

// Mot de passe commun aux comptes de DEMONSTRATION uniquement
const MOT_DE_PASSE_TEST = 'Test1234';

async function main() {
  const { rows } = await pool.query('SELECT COUNT(*) FROM utilisateurs');
  if (parseInt(rows[0].count, 10) > 0) {
    console.log('Des utilisateurs existent deja, rien a faire.');
    return;
  }

  const hash = await bcrypt.hash(MOT_DE_PASSE_TEST, 10);

  const creerUtilisateur = async (nom, email, role) => {
    const r = await pool.query(
      'INSERT INTO utilisateurs (nom, email, mot_de_passe_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
      [nom, email, hash, role]
    );
    return r.rows[0].id;
  };

  await creerUtilisateur('Administration', 'admin@example.com', 'administration');
  const profId = await creerUtilisateur('Prof Test', 'prof@example.com', 'enseignant');
  const etu1 = await creerUtilisateur('Etudiant Un', 'etudiant1@example.com', 'etudiant');
  const etu2 = await creerUtilisateur('Etudiant Deux', 'etudiant2@example.com', 'etudiant');

  const m1 = (await pool.query(
    'INSERT INTO matieres (nom, enseignant_id) VALUES ($1, $2) RETURNING id',
    ['DevOps', profId]
  )).rows[0].id;
  const m2 = (await pool.query(
    'INSERT INTO matieres (nom, enseignant_id) VALUES ($1, $2) RETURNING id',
    ['Reseaux', profId]
  )).rows[0].id;

  await pool.query(
    `INSERT INTO absences (etudiant_id, matiere_id, date_absence, justifiee, saisie_par) VALUES
     ($1, $3, '2026-10-05', false, $5),
     ($1, $3, '2026-10-12', true,  $5),
     ($2, $4, '2026-10-08', false, $5)`,
    [etu1, etu2, m1, m2, profId]
  );

  await pool.query(
    `INSERT INTO notes (etudiant_id, matiere_id, valeur, saisie_par) VALUES
     ($1, $3, 14.5, $5),
     ($1, $4, 12.0, $5),
     ($2, $3, 16.0, $5)`,
    [etu1, etu2, m1, m2, profId]
  );

  console.log('Donnees de test creees.');
}

main()
  .then(() => pool.end())
  .catch((err) => {
    console.error('Erreur :', err.message);
    pool.end();
    process.exit(1);
  });