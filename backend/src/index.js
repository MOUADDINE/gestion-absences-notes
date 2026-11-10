const app = require('./app');
const config = require('./config');

app.listen(config.port, () => {
  console.log(`API demarree sur le port ${config.port}`);
});