const User = require('../models/User');

function parseBasicAuthHeader(headerValue) {
  if (!headerValue || !headerValue.startsWith('Basic ')) return null;
  const base64 = headerValue.slice('Basic '.length).trim();
  let decoded;
  try {
    decoded = Buffer.from(base64, 'base64').toString('utf8');
  } catch (e) {
    return null;
  }
  const separatorIndex = decoded.indexOf(':');
  if (separatorIndex === -1) return null;
  const username = decoded.slice(0, separatorIndex);
  const password = decoded.slice(separatorIndex + 1);
  return { username, password };
}

const auth = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    const creds = parseBasicAuthHeader(authHeader);
    if (!creds) {
      return res.status(401).json({ message: 'Missing or invalid Authorization header (Basic required)' });
    }

    const { username, password } = creds;

    // Admin via env credentials
    const adminUsername = process.env.ADMIN_USERNAME;
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (adminUsername && adminPassword && username === adminUsername && password === adminPassword) {
      req.user = { username: adminUsername, role: 'admin' };
      return next();
    }

    // Otherwise, authenticate as a student/admin stored in DB by username/password
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const matched = await user.comparePassword(password);
    if (!matched) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    req.user = user.toJSON();
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Authentication failed' });
  }
};

const adminAuth = async (req, res, next) => {
  return auth(req, res, () => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }
    next();
  });
};

const studentAuth = async (req, res, next) => {
  return auth(req, res, () => {
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: 'Access denied. Student role required.' });
    }
    next();
  });
};

const teacherAuth = async (req, res, next) => {
  return auth(req, res, () => {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ message: 'Access denied. Teacher role required.' });
    }
    next();
  });
};

module.exports = { auth, adminAuth, studentAuth, teacherAuth };


