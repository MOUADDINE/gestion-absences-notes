document.getElementById('form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const erreur = document.getElementById('erreur');
  erreur.textContent = '';
  try {
    const donnees = await api('/login', {
      method: 'POST',
      body: JSON.stringify({
        email: document.getElementById('email').value,
        mot_de_passe: document.getElementById('mot-de-passe').value,
      }),
    });
    sessionStorage.setItem('token', donnees.token);
    sessionStorage.setItem('utilisateur', JSON.stringify(donnees.utilisateur));
    location.href = PAGES[donnees.utilisateur.role] || '/index.html';
  } catch (err) {
    erreur.textContent = err.message;
  }
});