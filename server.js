const express = require('express');
const path = require('path');
const BARANGAYS = require('./lib/barangays');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '10kb' }));
app.use((req, res, next) => { res.set('X-Content-Type-Options', 'nosniff'); next(); });

// Simple per-IP rate limit for the API (240 requests per minute)
const hits = new Map();
setInterval(() => hits.clear(), 60 * 1000).unref();
app.use('/api', (req, res, next) => {
  const n = (hits.get(req.ip) || 0) + 1;
  hits.set(req.ip, n);
  if (n > 240) return res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
  next();
});

// One router per tab
app.get('/api/barangays', (req, res) => res.json(BARANGAYS));
app.use('/api/learners', require('./routes/profile'));
app.use('/api/lessons', require('./routes/lessons'));     // Tab 1
app.use('/api/quiz', require('./routes/quiz'));           // Tab 2
app.use('/api/rush', require('./routes/rush'));           // Tab 3
app.use('/api/progress', require('./routes/progress'));   // Tab 4
app.use('/api/challenge', require('./routes/challenge')); // Tab 5

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));
app.use(express.static(path.join(__dirname, 'public')));

app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  console.error(err);
  res.status(err.type === 'entity.parse.failed' ? 400 : 500).json({ error: 'Something went wrong.' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Cabuyao Math Tutoring running at http://localhost:${PORT}`));