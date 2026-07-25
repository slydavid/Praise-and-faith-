// routes/messages.js
// -----------------------------------------------------------------------------
// Handles member-to-member messaging inside the website (not real email).
// The frontend "polls" these routes every few seconds to check for new
// messages - simple and reliable, though not instant like a live chat app.
//
// All routes here run AFTER the requireLogin middleware (see server.js),
// so req.userId always tells us who is currently logged in.
// -----------------------------------------------------------------------------

const express = require('express');
const db = require('./db');

const router = express.Router();

// Lists every other member on the site, so the logged-in user can pick
// someone to start a conversation with.
router.get('/users', (req, res) => {
  const users = db
    .prepare('SELECT id, display_name, email FROM users WHERE id != ? ORDER BY display_name')
    .all(req.userId);
  res.json({ users });
});

// Returns the full conversation between the logged-in user and one other user,
// oldest message first.
router.get('/conversation/:otherUserId', (req, res) => {
  const otherUserId = Number(req.params.otherUserId);

  const conversation = db
    .prepare(
      `SELECT id, sender_id, receiver_id, body, created_at
       FROM messages
       WHERE (sender_id = ? AND receiver_id = ?)
          OR (sender_id = ? AND receiver_id = ?)
       ORDER BY created_at ASC`
    )
    .all(req.userId, otherUserId, otherUserId, req.userId);

  res.json({ conversation });
});

// Sends a new message from the logged-in user to another member.
router.post('/send', (req, res) => {
  const { toUserId, body } = req.body;

  if (!toUserId || !body || !body.trim()) {
    return res.status(400).json({ error: 'A recipient and a message are required.' });
  }

  const recipient = db.prepare('SELECT id FROM users WHERE id = ?').get(toUserId);
  if (!recipient) {
    return res.status(404).json({ error: 'That member does not exist.' });
  }

  const insert = db.prepare(
    'INSERT INTO messages (sender_id, receiver_id, body) VALUES (?, ?, ?)'
  );
  const result = insert.run(req.userId, toUserId, body.trim());

  res.status(201).json({ id: result.lastInsertRowid, message: 'Message sent.' });
});

module.exports = router;
