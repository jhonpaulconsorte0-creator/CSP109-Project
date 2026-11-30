const crypto = require('crypto');
const db = require('../db');

// Learners identify themselves with a random token (no passwords for kids).
function auth(req, res, next) {
  const token = req.get('x-token');
  const learner = token && db.prepare('SELECT * FROM learners WHERE token = ?').get(token);
  if (!learner) return res.status(401).json({ error: 'Please register first.' });
  req.learner = learner;
  next();
}

// Volunteer tutors add lessons with a shared key set in the TUTOR_KEY environment variable.
function tutor(req, res, next) {
  const key = process.env.TUTOR_KEY || '';
  const given = req.get('x-tutor-key') || '';
  const a = Buffer.from(key), b = Buffer.from(given);
  if (!key || a.length !== b.length || !crypto.timingSafeEqual(a, b))
    return res.status(403).json({ error: 'Tutor key required.' });
  next();
}

module.exports = { auth, tutor };