const jwt = require('jsonwebtoken');

function auth(req, res, next) {
  const hdr = req.headers.authorization;
  if (!hdr) return res.status(401).json({ message: 'Missing token' });
  const token = hdr.split(' ')[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // { id, role, email }
    next();
  } catch (e) {
    return res.status(401).json({ message: 'Invalid token' });
  }
}
const requireRole = (...roles) => (req,res,next) =>
  roles.includes(req.user?.role) ? next() : res.status(403).json({ message: 'Forbidden' });

module.exports = { auth, requireRole };
