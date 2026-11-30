// SQLite database: schema + starter lessons
// Uses the SQLite that is built into Node.js (no extra install needed).
const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const os = require('os');

// On Vercel the project folder is read-only, so use the temp folder there.
// On your own computer it still uses data.sqlite in the project folder.
const dbFile =
  process.env.DB_FILE ||
  (process.env.VERCEL
    ? path.join(os.tmpdir(), 'data.sqlite')
    : path.join(__dirname, 'data.sqlite'));

const db = new DatabaseSync(dbFile);
db.exec('PRAGMA foreign_keys = ON;');
if (!process.env.VERCEL) db.exec('PRAGMA journal_mode = WAL;');

// Small helper so several writes can run as one all-or-nothing step
db.transaction = fn => (...args) => {
  db.exec('BEGIN');
  try { const result = fn(...args); db.exec('COMMIT'); return result; }
  catch (err) { db.exec('ROLLBACK'); throw err; }
};

db.exec(`
CREATE TABLE IF NOT EXISTS learners (
  id         INTEGER PRIMARY KEY,
  nickname   TEXT NOT NULL,
  barangay   TEXT NOT NULL,
  grade      INTEGER NOT NULL CHECK (grade BETWEEN 1 AND 6),
  token      TEXT UNIQUE NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS lessons (
  id         INTEGER PRIMARY KEY,
  grade      INTEGER NOT NULL CHECK (grade BETWEEN 1 AND 6),
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  example    TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
-- One row per quiz or rush game in progress (answers stay on the server)
CREATE TABLE IF NOT EXISTS sessions (
  id         TEXT PRIMARY KEY,
  learner_id INTEGER NOT NULL REFERENCES learners(id),
  type       TEXT NOT NULL CHECK (type IN ('quiz','rush')),
  grade      INTEGER NOT NULL,
  data       TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  finished   INTEGER NOT NULL DEFAULT 0
);
-- One row per finished game: feeds Progress and the Barangay Challenge
CREATE TABLE IF NOT EXISTS attempts (
  id         INTEGER PRIMARY KEY,
  learner_id INTEGER NOT NULL REFERENCES learners(id),
  barangay   TEXT NOT NULL,
  type       TEXT NOT NULL,
  grade      INTEGER NOT NULL,
  score      INTEGER NOT NULL,
  max        INTEGER NOT NULL,
  points     INTEGER NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_attempts_learner ON attempts(learner_id);
CREATE INDEX IF NOT EXISTS idx_attempts_barangay ON attempts(barangay, created_at);
`);

if (db.prepare('SELECT COUNT(*) AS n FROM lessons').get().n === 0) {
  const add = db.prepare('INSERT INTO lessons (grade,title,body,example) VALUES (?,?,?,?)');
  const seed = [
    [1, 'Adding up to 20', 'Start with the bigger number and count up. For 8 + 7, say 8 and then count 9, 10, 11, 12, 13, 14, 15. So 8 + 7 = 15.', 'Aling Nena sells 9 pandesal in the morning and 6 in the afternoon. 9 + 6 = 15 pandesal.'],
    [2, 'Subtracting two-digit numbers', 'Take away in parts. For 45 − 18, take away 10 first (35), then take away 8 (27).', 'A jeepney has 45 passengers. 18 get off in Pulo. 45 − 10 − 8 = 27 are still riding.'],
    [3, 'Multiplication as equal groups', 'Multiplying means adding equal groups. 4 × 6 means four groups of 6: 6 + 6 + 6 + 6 = 24.', '4 boxes with 6 buko tarts each hold 4 × 6 = 24 tarts.'],
    [4, 'Fractions of a number', 'To find 3/4 of 20, divide 20 by the bottom number (20 ÷ 4 = 5), then multiply by the top number (5 × 3 = 15).', 'Mang Ben has ₱20 and spends 3/4 of it. He spends ₱15.'],
    [5, 'Adding decimals with money', 'Line up the decimal points, then add like whole numbers. Keep two digits after the point for pesos.', 'A notebook costs ₱12.50 and a pencil costs ₱7.25. 12.50 + 7.25 = ₱19.75.'],
    [6, 'Percent of a number', '10% means divide by 10. 25% means divide by 4. 50% means divide by 2. So 25% of 80 is 80 ÷ 4 = 20.', 'A class has 40 students and 50% join the challenge. 40 ÷ 2 = 20 students join.']
  ];
  db.transaction(rows => rows.forEach(r => add.run(...r)))(seed);
}

module.exports = db;