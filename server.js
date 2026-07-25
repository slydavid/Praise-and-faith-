// server.js
// -----------------------------------------------------------------------------
// Entry point for the backend. This starts a small web server that your
// website's frontend (index.html) talks to for:
//   - creating new member accounts (auto-generated email + password)
//   - logging in
//   - sending/reading messages between members
//
// To run locally:
//   1. cd backend
//   2. npm install
//   3. copy .env.example to .env and fill in a JWT_SECRET
//   4. npm start
// Then the API is available at http://localhost:4000
// -----------------------------------------------------------------------------

require('dotenv').config();
const express = require('express');
const cors = require('cors');

const requireLogin = require('./require-login');
const authRoutes = require('./auth-routes');
const messageRoutes = require('./messages-routes');

const app = express();

// Allows your frontend (which may be on a different domain, e.g. GitHub Pages)
// to make requests to this backend. Locked down to specific origins is safer;
// see README.md "Locking down CORS" section for how to restrict this later.
app.use(cors());

// Lets the server understand JSON request bodies (e.g. { "email": "..." }).
app.use(express.json());

// A simple health check - visiting this URL confirms the server is alive.
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Praise & Progress backend is running.' });
});

// Account creation + login routes (no login required to reach these).
app.use('/api/auth', authRoutes);

// Messaging routes - ALL of these require the user to be logged in first.
app.use('/api/messages', requireLogin, messageRoutes);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Praise & Progress backend listening on port ${PORT}`);
});
