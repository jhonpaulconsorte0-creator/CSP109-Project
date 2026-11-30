// TAB 5: Barangay Challenge
const router = require('express').Router();
const db = require('../db');
const BARANGAYS = require('../lib/barangays');

// GET /api/challenge?period=all|week
router.get('/', (req, res) => {
  const week = req.query.period === 'week';
  const rows = db.prepare(`
    SELECT barangay, SUM(points) AS points, COUNT(DISTINCT learner_id) AS learners
    FROM attempts ${week ? "WHERE created_at >= datetime('now','-7 days')" : ''}
    GROUP BY barangay`).all();
  const byName = Object.fromEntries(rows.map(r => [r.barangay, r]));
  const board = BARANGAYS.map(b => ({
    barangay: b, points: byName[b] ? byName[b].points : 0, learners: byName[b] ? byName[b].learners : 0
  })).sort((a, b) => b.points - a.points || a.barangay.localeCompare(b.barangay));
  res.json({ period: week ? 'week' : 'all', board });
});

module.exports = router;