CREATE TABLE IF NOT EXISTS utilisateurs (
  id SERIAL PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  mot_de_passe_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL
    CHECK (role IN ('enseignant', 'etudiant', 'administration'))
);

CREATE TABLE IF NOT EXISTS matieres (
  id SERIAL PRIMARY KEY,
  nom VARCHAR(100) NOT NULL UNIQUE,
  enseignant_id INTEGER REFERENCES utilisateurs(id)
);

CREATE TABLE IF NOT EXISTS absences (
  id SERIAL PRIMARY KEY,
  etudiant_id INTEGER NOT NULL REFERENCES utilisateurs(id),
  matiere_id INTEGER NOT NULL REFERENCES matieres(id),
  date_absence DATE NOT NULL,
  justifiee BOOLEAN NOT NULL DEFAULT FALSE,
  saisie_par INTEGER REFERENCES utilisateurs(id)
);

CREATE TABLE IF NOT EXISTS notes (
  id SERIAL PRIMARY KEY,
  etudiant_id INTEGER NOT NULL REFERENCES utilisateurs(id),
  matiere_id INTEGER NOT NULL REFERENCES matieres(id),
  valeur NUMERIC(4,2) NOT NULL CHECK (valeur >= 0 AND valeur <= 20),
  date_note DATE NOT NULL DEFAULT CURRENT_DATE,
  saisie_par INTEGER REFERENCES utilisateurs(id)
);

GRANT ALL ON ALL TABLES IN SCHEMA public TO absences_user;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO absences_user;