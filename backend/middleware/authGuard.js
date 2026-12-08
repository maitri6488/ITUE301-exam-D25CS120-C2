const jwt = require('jsonwebtoken');

module.exports = function authGuard(req, res, next) {
  try {
    const [, token] = /^Bearer (\S+)$/i.exec(req.get('Authorization') || '') || [];
    const { id, role } = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    req.user = { id, role };
  } catch {
    return res.status(401).json({ success: false, message: 'Please sign in to continue.' });
  }
  next();
};
