process.env.JWT_SECRET = 'secret-de-test';
process.env.MAX_ABSENCES = '3';

jest.mock('../src/db', () => ({ query: jest.fn(), on: jest.fn() }));

const request = require('supertest');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const pool = require('../src/db');
const app = require('../src/app');

const jeton = (id, role) => jwt.sign({ id, role }, 'secret-de-test');
const tokenProf = jeton(2, 'enseignant');
const tokenEtudiant = jeton(3, 'etudiant');
const tokenAdmin = jeton(1, 'administration');

afterEach(() => {
  pool.query.mockReset();
});

describe('GET /health', () => {
  test('renvoie 200 si la base repond', async () => {
    pool.query.mockResolvedValueOnce({ rows: [{}] });
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('renvoie 503 si la base est inaccessible', async () => {
    pool.query.mockRejectedValueOnce(new Error('connexion impossible'));
    const res = await request(app).get('/health');
    expect(res.status).toBe(503);
  });
});

describe('POST /login', () => {
  test('400 sans identifiants', async () => {
    const res = await request(app).post('/login').send({});
    expect(res.status).toBe(400);
  });

  test('401 si l utilisateur est inconnu', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(app)
      .post('/login')
      .send({ email: 'inconnu@example.com', mot_de_passe: 'x' });
    expect(res.status).toBe(401);
  });

  test('401 si le mot de passe est faux', async () => {
    const hash = bcrypt.hashSync('Test1234', 4);
    pool.query.mockResolvedValueOnce({
      rows: [{ id: 2, nom: 'Prof', email: 'prof@example.com', mot_de_passe_hash: hash, role: 'enseignant' }],
    });
    const res = await request(app)
      .post('/login')
      .send({ email: 'prof@example.com', mot_de_passe: 'mauvais' });
    expect(res.status).toBe(401);
  });

  test('200 avec un jeton si les identifiants sont bons', async () => {
    const hash = bcrypt.hashSync('Test1234', 4);
    pool.query.mockResolvedValueOnce({
      rows: [{ id: 2, nom: 'Prof', email: 'prof@example.com', mot_de_passe_hash: hash, role: 'enseignant' }],
    });
    const res = await request(app)
      .post('/login')
      .send({ email: 'prof@example.com', mot_de_passe: 'Test1234' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.utilisateur.role).toBe('enseignant');
  });
});

describe('Controle des roles', () => {
  test('401 sans jeton', async () => {
    const res = await request(app).get('/mon-dossier');
    expect(res.status).toBe(401);
  });

  test('401 avec un faux jeton', async () => {
    const res = await request(app)
      .get('/mon-dossier')
      .set('Authorization', 'Bearer faux.jeton.ici');
    expect(res.status).toBe(401);
  });

  test('un enseignant ne peut pas voir /mon-dossier', async () => {
    const res = await request(app)
      .get('/mon-dossier')
      .set('Authorization', `Bearer ${tokenProf}`);
    expect(res.status).toBe(403);
  });

  test('un etudiant ne peut pas lister les absences', async () => {
    const res = await request(app)
      .get('/absences')
      .set('Authorization', `Bearer ${tokenEtudiant}`);
    expect(res.status).toBe(403);
  });

  test('un etudiant ne peut pas exporter', async () => {
    const res = await request(app)
      .get('/export/absences')
      .set('Authorization', `Bearer ${tokenEtudiant}`);
    expect(res.status).toBe(403);
  });

  test('un enseignant ne peut pas exporter', async () => {
    const res = await request(app)
      .get('/export/notes')
      .set('Authorization', `Bearer ${tokenProf}`);
    expect(res.status).toBe(403);
  });
});

describe('GET /mon-dossier', () => {
  test('renvoie le dossier et le seuil lu dans la configuration', async () => {
    pool.query
      .mockResolvedValueOnce({
        rows: [{ id: 1, date_absence: '2026-10-05', justifiee: false, matiere: 'DevOps' }],
      })
      .mockResolvedValueOnce({
        rows: [{ id: 1, valeur: 14.5, date_note: '2026-10-20', matiere: 'DevOps' }],
      });

    const res = await request(app)
      .get('/mon-dossier')
      .set('Authorization', `Bearer ${tokenEtudiant}`);

    expect(res.status).toBe(200);
    expect(res.body.absences).toHaveLength(1);
    expect(res.body.notes).toHaveLength(1);
    expect(res.body.resume.seuil_max_absences).toBe(3);
    expect(res.body.resume.seuil_depasse).toBe(false);
  });
});

describe('Saisie par l enseignant', () => {
  test('400 si la note est hors limites', async () => {
    const res = await request(app)
      .post('/notes')
      .set('Authorization', `Bearer ${tokenProf}`)
      .send({ etudiant_id: 3, matiere_id: 1, valeur: 25 });
    expect(res.status).toBe(400);
  });

  test('400 si une absence est incomplete', async () => {
    const res = await request(app)
      .post('/absences')
      .set('Authorization', `Bearer ${tokenProf}`)
      .send({ etudiant_id: 3 });
    expect(res.status).toBe(400);
  });
});