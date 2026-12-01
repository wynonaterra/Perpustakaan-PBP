const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const path = require('path');
const errorHandler = require('./middleware/errorMiddleware');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api', routes);
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.use(errorHandler);

module.exports = app;