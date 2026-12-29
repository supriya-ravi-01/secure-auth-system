require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');

if (!process.env.JWT_SECRET) throw new Error('Set JWT_SECRET in .env');
const app = express();
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.use(require('helmet')());
app.use(express.json({ limit: '10kb' }));
app.use(require('cookie-parser')());
app.use((req, res, next) => { req.body ||= {}; next(); });
app.use('/api', require('express-rate-limit').rateLimit({ windowMs: 15 * 60000, limit: 100 }));
app.use('/api', require('./auth'));
app.use(express.static('public'));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong. Try again' });
});

mongoose.connect(process.env.MONGO_URI).then(() => {
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`http://localhost:${port}`));
});
