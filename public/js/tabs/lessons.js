// TAB 1: Lessons
const router = require('express').Router();
const db = require('../db');
const { tutor } = require('../lib/middleware');

// GET /api/lessons?grade=3
router.get('/', (req, res) => {
  const g = Number(req.query.grade);
  if (!Number.isInteger(g) || g < 1 || g > 6) return res.status(400).json({ error: 'Grade must be 1 to 6.' });
  res.json(db.prepare('SELECT id, grade, title, body, example FROM lessons WHERE grade = ? ORDER BY id').all(g));
});

// GET /api/lessons/all  -> every lesson, used by "Save lessons for offline"
router.get('/all', (req, res) => {
  res.json(db.prepare('SELECT id, grade, title, body, example FROM lessons ORDER BY grade, id').all());
});

// POST /api/lessons  (tutors only) -> add a lesson
router.post('/', tutor, (req, res) => {
  const { grade, title, body, example } = req.body || {};
  const g = Number(grade);
  const ok = s => typeof s === 'string' && s.trim().length > 0 && s.length <= 1000;
  if (!Number.isInteger(g) || g < 1 || g > 6 || !ok(title) || !ok(body) || !ok(example))
    return res.status(400).json({ error: 'Provide grade (1-6), title, body and example.' });
  const info = db.prepare('INSERT INTO lessons (grade,title,body,example) VALUES (?,?,?,?)')
    .run(g, title.trim(), body.trim(), example.trim());
  res.status(201).json({ id: info.lastInsertRowid });
});

// DELETE /api/lessons/:id  (tutors only)
router.delete('/:id', tutor, (req, res) => {
  const info = db.prepare('DELETE FROM lessons WHERE id = ?').run(Number(req.params.id));
  res.status(info.changes ? 200 : 404).json({ deleted: info.changes });
});

module.exports = router;