// TAB 3: Math Rush (30 seconds, 5 points per correct answer). The server keeps the clock.
const router = require('express').Router();
const crypto = require('crypto');
const db = require('../db');
const { auth } = require('../lib/middleware');
const { makeQuestion, publicQuestion, isCorrect } = require('../lib/questions');

const SECONDS = 30;
const GRACE_MS = 1500; // allow for slow connections
const POINTS_EACH = 5;

function loadSession(req, res) {
  const row = db.prepare('SELECT * FROM sessions WHERE id=? AND learner_id=? AND type=?')
    .get(req.params.id, req.learner.id, 'rush');
  if (!row) { res.status(404).json({ error: 'Game not found.' }); return null; }
  return { row, data: JSON.parse(row.data) };
}

// Record the result once. Calling it again returns the same result.
function finish(req, s) {
  if (s.row.finished) return s.data.result;
  const score = s.data.score;
  const result = { score, points: score * POINTS_EACH };
  db.transaction(() => {
    db.prepare('UPDATE sessions SET finished=1, data=? WHERE id=?')
      .run(JSON.stringify({ ...s.data, result }), s.row.id);
    db.prepare('INSERT INTO attempts (learner_id, barangay, type, grade, score, max, points) VALUES (?,?,?,?,?,?,?)')
      .run(req.learner.id, req.learner.barangay, 'rush', s.row.grade, score, score, result.points);
  })();
  return result;
}

// POST /api/rush/start
router.post('/start', auth, (req, res) => {
  const current = makeQuestion(req.learner.grade);
  const id = crypto.randomUUID();
  db.prepare('INSERT INTO sessions (id, learner_id, type, grade, data, started_at) VALUES (?,?,?,?,?,?)')
    .run(id, req.learner.id, 'rush', req.learner.grade, JSON.stringify({ current, score: 0 }), Date.now());
  res.status(201).json({ id, seconds: SECONDS, question: publicQuestion(current) });
});

// POST /api/rush/:id/answer   { value }
router.post('/:id/answer', auth, (req, res) => {
  const s = loadSession(req, res); if (!s) return;
  if (s.row.finished) return res.json({ over: true, result: s.data.result });
  if (Date.now() - s.row.started_at > SECONDS * 1000 + GRACE_MS) return res.json({ over: true, result: finish(req, s) });
  const correct = isCorrect(s.data.current, req.body && req.body.value);
  if (correct) s.data.score++;
  s.data.current = makeQuestion(s.row.grade);
  db.prepare('UPDATE sessions SET data=? WHERE id=?').run(JSON.stringify(s.data), s.row.id);
  res.json({ over: false, correct, score: s.data.score, question: publicQuestion(s.data.current) });
});

// POST /api/rush/:id/finish  (called when the timer reaches zero)
router.post('/:id/finish', auth, (req, res) => {
  const s = loadSession(req, res); if (!s) return;
  if (!s.row.finished && Date.now() - s.row.started_at < (SECONDS - 2) * 1000)
    return res.status(400).json({ error: 'The game is still running.' });
  res.json(finish(req, s));
});

module.exports = router;