// Learner profile: register, read and update (used by every tab)
const router = require('express').Router();
const crypto = require('crypto');
const db = require('../db');
const BARANGAYS = require('../lib/barangays');
const { auth } = require('../lib/middleware');

const publicLearner = l => ({ id: l.id, nickname: l.nickname, barangay: l.barangay, grade: l.grade });

function validate(body, partial) {
  const out = {};
  if (!partial || body.nickname !== undefined) {
    const n = String(body.nickname || '').trim();
    if (n.length < 2 || n.length > 20) return { error: 'Nickname must be 2 to 20 characters.' };
    out.nickname = n;
  }
  if (!partial || body.barangay !== undefined) {
    if (!BARANGAYS.includes(body.barangay)) return { error: 'Please choose a barangay from the list.' };
    out.barangay = body.barangay;
  }
  if (!partial || body.grade !== undefined) {
    const g = Number(body.grade);
    if (!Number.isInteger(g) || g < 1 || g > 6) return { error: 'Grade must be 1 to 6.' };
    out.grade = g;
  }
  return { value: out };
}

// POST /api/learners  -> create a learner, return a token
router.post('/', (req, res) => {
  const { value, error } = validate(req.body || {}, false);
  if (error) return res.status(400).json({ error });
  const token = crypto.randomBytes(24).toString('hex');
  const info = db.prepare('INSERT INTO learners (nickname, barangay, grade, token) VALUES (?,?,?,?)')
    .run(value.nickname, value.barangay, value.grade, token);
  res.status(201).json({ token, learner: publicLearner({ id: info.lastInsertRowid, ...value }) });
});

// GET /api/learners/me
router.get('/me', auth, (req, res) => res.json(publicLearner(req.learner)));

// PUT /api/learners/me  -> change grade, barangay or nickname
router.put('/me', auth, (req, res) => {
  const { value, error } = validate(req.body || {}, true);
  if (error) return res.status(400).json({ error });
  const next = { ...req.learner, ...value };
  db.prepare('UPDATE learners SET nickname=?, barangay=?, grade=? WHERE id=?')
    .run(next.nickname, next.barangay, next.grade, next.id);
  res.json(publicLearner(next));
});

module.exports = router;