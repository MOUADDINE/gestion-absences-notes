const express = require('express');

const app = express();
app.use(express.json());

app.use('/health', require('./routes/health'));

module.exports = app;