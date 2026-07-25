// db.js
// -----------------------------------------------------------------------------
// Sets up the SQLite database used by the whole backend.
// SQLite stores everything in a single file (data/database.sqlite) - no separate
// database server to install or manage. Good for a small/medium site like this.
//
// IMPORTANT (read this before deploying):
// Some free hosting plans "reset" the filesystem on every deploy/restart, which
// would wipe this file and lose all accounts/messages. Before going live, check
// your host offers a "persistent disk" / "volume" for this data folder, or
// switch to a hosted database later. See README.md for host recommendations.
// -----------------------------------------------------------------------------

const path = require('path');
const Database = require('better-sqlite3');

// Open (or create, if it doesn't exist yet) the database file on disk.
// It lives right next to this file - no subfolder needed.
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

// Improves reliability when multiple requests hit the database at once.
db.pragma('journal_mode = WAL');

// Create the "users" table if it does not already exist.
// Each row = one member of the site, with their auto-generated login email + password.
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    display_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

// Create the "messages" table if it does not already exist.
// Each row = one message sent from one user to another.
db.exec(`
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER NOT NULL,
    receiver_id INTEGER NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (sender_id) REFERENCES users(id),
    FOREIGN KEY (receiver_id) REFERENCES users(id)
  )
`);

module.exports = db;
