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