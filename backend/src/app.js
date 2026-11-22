const express = require('express');

const app = express();
app.use(express.json());

app.use('/health', require('./routes/health'));
app.use('/', require('./routes/auth'));
app.use('/', require('./routes/etudiant'));
app.use('/absences', require('./routes/absences'));
app.use('/notes', require('./routes/notes'));
app.use('/referentiel', require('./routes/referentiel'));
app.use('/export', require('./routes/export'));

module.exports = app;