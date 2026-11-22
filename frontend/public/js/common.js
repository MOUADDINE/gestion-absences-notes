const PAGES = {
  enseignant: '/enseignant.html',
  etudiant: '/etudiant.html',
  administration: '/administration.html',
};

async function api(chemin, options = {}) {
  const token = sessionStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = 'Bearer ' + token;

  const reponse = await fetch('/api' + chemin, { ...options, headers });
  let donnees = null;
  try { donnees = await reponse.json(); } catch (e) { /* reponse vide */ }

  if (!reponse.ok) {
    if (reponse.status === 401 && token) deconnexion();
    throw new Error((donnees && donnees.message) || 'Erreur ' + reponse.status);
  }
  return donnees;
}

function utilisateurCourant() {
  try { return JSON.parse(sessionStorage.getItem('utilisateur')); }
  catch (e) { return null; }
}

function exigerRole(role) {
  const u = utilisateurCourant();
  if (!u || u.role !== role) location.href = '/index.html';
  return u;
}

function deconnexion() {
  sessionStorage.clear();
  location.href = '/index.html';
}

function ajouterLigne(corps, valeurs) {
  const tr = document.createElement('tr');
  for (const valeur of valeurs) {
    const td = document.createElement('td');
    td.textContent = valeur;
    tr.appendChild(td);
  }
  corps.appendChild(tr);
}

async function telecharger(chemin, nomFichier) {
  const token = sessionStorage.getItem('token');
  const reponse = await fetch('/api' + chemin, {
    headers: { Authorization: 'Bearer ' + token },
  });
  if (!reponse.ok) {
    if (reponse.status === 401) deconnexion();
    let message = 'Erreur ' + reponse.status;
    try { message = (await reponse.json()).message || message; } catch (e) { /* pas de JSON */ }
    throw new Error(message);
  }
  const blob = await reponse.blob();
  const url = URL.createObjectURL(blob);
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = nomFichier;
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  URL.revokeObjectURL(url);
}