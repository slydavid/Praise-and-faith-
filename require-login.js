// middleware/auth.js
// -----------------------------------------------------------------------------
// This function runs before any "protected" route (like sending a message).
// It checks that the request includes a valid login token, and figures out
// WHO is making the request, so routes know which user is logged in.
//
// The frontend sends the token in a request header like this:
//   Authorization: Bearer <token>
// The token itself was handed to the frontend at login time (see routes/auth.js).
// -----------------------------------------------------------------------------

const jwt = require('jsonwebtoken');

function requireLogin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'You must be logged in to do that.' });
  }

  try {
    // Decodes the token and checks it was signed by OUR server (using JWT_SECRET).
    // If someone tampered with it, or it's expired, this throws an error.
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.userId; // Attach the logged-in user's ID to the request
    next(); // Continue on to the actual route handler
  } catch (err) {
    return res.status(401).json({ error: 'Your session is invalid or has expired. Please log in again.' });
  }
}

module.exports = requireLogin;
