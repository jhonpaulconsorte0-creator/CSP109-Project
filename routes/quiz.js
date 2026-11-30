// TAB 2: Quiz (5 questions, 10 points per correct answer)
const router = require('express').Router();
const crypto = require('crypto');
const db = require('../db');
const { auth } = require('../lib/middleware');
const { makeQuestion, publicQuestion, isCorrect } = require('../lib/questions');

const QUESTIONS = 5;
const POINTS_EACH = 10;

function loadSession(req, res) {
  const row = db.prepare('SELECT * FROM sessions WHERE id=? AND learner_id=? AND type=?')
    .get(req.params.id, req.learner.id, 'quiz');
  if (!row) { res.status(404).json({ error: 'Quiz not found.' }); return null; }
  if (row.finished) { res.status(409).json({ error: 'This quiz is already finished.' }); return null; }
  return { row, data: JSON.parse(row.data) };
}

// POST /api/quiz/start
router.post('/start', auth, (req, res) => {
  const questions = Array.from({ length: QUESTIONS }, () => makeQuestion(req.learner.grade));
  const id = crypto.randomUUID();
  db.prepare('INSERT INTO sessions (id, learner_id, type, grade, data, started_at) VALUES (?,?,?,?,?,?)')
    .run(id, req.learner.id, 'quiz', req.learner.grade, JSON.stringify({ questions, answers: [] }), Date.now());
  res.status(201).json({ id, questions: questions.map(publicQuestion) });
});

// POST /api/quiz/:id/answer   { index, value }
router.post('/:id/answer', auth, (req, res) => {
  const s = loadSession(req, res); if (!s) return;
  const { index, value } = req.body || {};
  if (index !== s.data.answers.length || index >= QUESTIONS)
    return res.status(400).json({ error: 'Answer the questions in order.' });
  const q = s.data.questions[index];
  if (typeof value !== 'number' || !Number.isFinite(value) || !q.options.includes(value))
    return res.status(400).json({ error: 'Choose one of the listed answers.' });
  const correct = isCorrect(q, value);
  s.data.answers.push(correct);
  db.prepare('UPDATE sessions SET data=? WHERE id=?').run(JSON.stringify(s.data), s.row.id);
  res.json({ correct, answer: q.answer });
});

// POST /api/quiz/:id/finish
router.post('/:id/finish', auth, (req, res) => {
  const s = loadSession(req, res); if (!s) return;
  if (s.data.answers.length !== QUESTIONS) return res.status(400).json({ error: 'Finish all questions first.' });
  const score = s.data.answers.filter(Boolean).length;
  const points = score * POINTS_EACH;
  db.transaction(() => {
    db.prepare('UPDATE sessions SET finished=1 WHERE id=?').run(s.row.id);
    db.prepare('INSERT INTO attempts (learner_id, barangay, type, grade, score, max, points) VALUES (?,?,?,?,?,?,?)')
      .run(req.learner.id, req.learner.barangay, 'quiz', s.row.grade, score, QUESTIONS, points);
  })();
  res.json({ score, max: QUESTIONS, points });
});

module.exports = router;