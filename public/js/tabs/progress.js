// TAB 4: Progress
const router = require('express').Router();
const db = require('../db');
const { auth } = require('../lib/middleware');

const level = p => (p >= 300 ? 'Math Champion' : p >= 150 ? 'Barangay Star' : p >= 50 ? 'Rising Learner' : 'New Learner');

// GET /api/progress
router.get('/', auth, (req, res) => {
  const id = req.learner.id;
  const t = db.prepare(`
    SELECT COALESCE(SUM(points),0) AS points,
           COALESCE(SUM(type='quiz'),0) AS quizzes,
           COALESCE(SUM(type='rush'),0) AS rushes,
           AVG(CASE WHEN type='quiz' THEN score*1.0/max END) AS avg,
           COALESCE(MAX(CASE WHEN type='quiz' THEN score END),0) AS best
    FROM attempts WHERE learner_id=?`).get(id);
  const recent = db.prepare(`
    SELECT type, grade, score, max, points, created_at FROM attempts
    WHERE learner_id=? ORDER BY id DESC LIMIT 8`).all(id);
  res.json({
    points: t.points, level: level(t.points), quizzes: t.quizzes, rushes: t.rushes,
    average: t.avg == null ? 0 : Math.round(t.avg * 100), bestQuiz: t.best, recent
  });
});

module.exports = router;