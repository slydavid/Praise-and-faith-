// routes/auth.js
// -----------------------------------------------------------------------------
// Handles the two account actions on the site:
//   1. POST /api/auth/signup  -> generates a brand new member email + password
//   2. POST /api/auth/login   -> logs an existing member in with that email + password
// -----------------------------------------------------------------------------

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('./db');

const router = express.Router();

// --- Helpers ---------------------------------------------------------------

// Builds a random, readable username like "swift-heron482" so generated
// emails don't look like gibberish. Feel free to change the word lists.
function generateUsername() {
  const adjectives = ['swift', 'bright', 'gentle', 'bold', 'steady', 'kind', 'true', 'quiet', 'noble', 'brave'];
  const nouns = ['heron', 'cedar', 'harbor', 'summit', 'meadow', 'ember', 'river', 'falcon', 'anchor', 'lantern'];
  const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const number = Math.floor(100 + Math.random() * 900); // 3-digit number
  return `${adjective}-${noun}${number}`;
}

// Builds a strong random password the member will be shown once at signup.
function generatePassword() {
  // Produces something like "aB3fK9pQxR2m" (12 random letters/numbers).
  return crypto.randomBytes(9).toString('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 12);
}

// --- Routes ------------------------------------------------------------------

// Generates a brand-new member account: a unique email address on our domain,
// plus a random password. Right now this ONLY creates a login record in our
// own database - it does NOT create a real, working mailbox anywhere.
//
// >>> TO CONNECT REAL ZOHO MAIL INBOXES LATER <<<
// If you want the generated email to be a real inbox people can send/receive
// mail from (via Zoho Mail), this is the exact spot to call Zoho's "create
// user" API before saving to our own database below. See README.md section
// "Connecting real Zoho Mail inboxes" for the steps and where this code goes.
router.post('/signup', (req, res) => {
  const { displayName } = req.body;

  if (!displayName || !displayName.trim()) {
    return res.status(400).json({ error: 'Please provide your name.' });
  }

  const domain = process.env.ACCOUNT_EMAIL_DOMAIN || 'praiseandprogress.org';

  // Try a few times in the rare case a generated email is already taken.
  let email, password, attempts = 0;
  const existingEmail = db.prepare('SELECT id FROM users WHERE email = ?');
  do {
    email = `${generateUsername()}@${domain}`;
    attempts++;
  } while (existingEmail.get(email) && attempts < 10);

  password = generatePassword();
  const passwordHash = bcrypt.hashSync(password, 10);

  const insert = db.prepare(
    'INSERT INTO users (display_name, email, password_hash) VALUES (?, ?, ?)'
  );
  const result = insert.run(displayName.trim(), email, passwordHash);

  const token = jwt.sign({ userId: result.lastInsertRowid }, process.env.JWT_SECRET, { expiresIn: '30d' });

  // NOTE: "password" is only ever sent back to the browser in this ONE response.
  // We never store the plain password - only its hash. Tell the member to save it now.
  res.status(201).json({
    message: 'Account created. Save this email and password now - the password will not be shown again.',
    email,
    password,
    token,
    displayName: displayName.trim(),
  });
});

// Logs an existing member in using their generated email + password.
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Please provide both email and password.' });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim());
  if (!user) {
    return res.status(401).json({ error: 'No account found with that email.' });
  }

  const passwordMatches = bcrypt.compareSync(password, user.password_hash);
  if (!passwordMatches) {
    return res.status(401).json({ error: 'Incorrect password.' });
  }

  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '30d' });

  res.json({
    message: 'Logged in successfully.',
    token,
    email: user.email,
    displayName: user.display_name,
  });
});

module.exports = router;
