require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { connectDB } = require('./config/db');
const recipeRoutes = require('./routes/recipeRoutes');
const chatRoutes = require('./routes/chatRoutes');
const { getCategories } = require('./controllers/recipeController');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, service: 'RASA SULSEL API', status: 'ok' });
});

app.use('/api/recipes', recipeRoutes);
app.use('/api/chat', chatRoutes);
app.get('/api/categories', getCategories);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan.' });
});

// Error handler terpusat
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  const status = err.status || (err.name === 'ValidationError' ? 400 : 500);
  console.error('API error:', err.message);
  res.status(status).json({
    success: false,
    message:
      status === 500 ? 'Terjadi kesalahan pada server.' : err.message,
  });
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`✓ RASA SULSEL API berjalan di http://localhost:${PORT}`);
  });
});
