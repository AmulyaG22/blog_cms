const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');
const commentRoutes = require('./routes/comments');
const uploadRoutes = require('./routes/uploads');
const sdgRoutes = require('./routes/sdgs');
const analyticsRoutes = require('./routes/analytics');
const path = require('path');

const app = express();

// Middleware
// Allow cross-origin use of static assets (e.g., images under /uploads) from the frontend dev server
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));
app.use(morgan('combined'));
// CORS: allow typical dev hosts (Vite 5173) and optional FRONTEND_URL; strict in production
const isProd = process.env.NODE_ENV === 'production';
app.use(cors({
  origin: (origin, cb) => {
    if (!isProd) return cb(null, true); // allow all in dev
    const allowed = [
      process.env.FRONTEND_URL,
    ].filter(Boolean);
    if (!origin || allowed.includes(origin)) return cb(null, true);
    return cb(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static serving for uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✅ Connected to MongoDB'))
.catch((err) => console.error('❌ MongoDB connection error:', err));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/sdgs', sdgRoutes);
app.use('/api/analytics', analyticsRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    message: 'Sustainable Blog CMS API is running!', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV 
  });
});

// API index endpoint
app.get('/api', (req, res) => {
  res.json({
    message: 'API index',
    endpoints: [
      { method: 'GET', path: '/api/health', desc: 'API health status' },
      { method: 'GET', path: '/api/sdgs', desc: 'List SDGs' },
      { method: 'GET', path: '/api/sdgs/:slug', desc: 'SDG detail with posts' },
      { method: 'POST', path: '/api/sdgs/seed', desc: 'Seed canonical SDGs (admin)' },
      { method: 'GET', path: '/api/posts', desc: 'List posts (filters: category, tag, sdg, search)' },
      { method: 'POST', path: '/api/posts', desc: 'Create post (auth required)' },
      { method: 'GET', path: '/api/posts/:id', desc: 'Get post by ID' },
      { method: 'GET', path: '/api/posts/slug/:slug', desc: 'Get post by slug' },
      { method: 'POST', path: '/api/uploads/image', desc: 'Upload image (auth required)' },
      { method: 'GET', path: '/api/analytics/sdg-overview', desc: 'SDG analytics (admin)' },
    ]
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    message: 'Something went wrong!', 
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error' 
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV}`);
});

module.exports = app;
