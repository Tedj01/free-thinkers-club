const crypto = require('crypto');

const COOKIE_NAME = 'ftc_admin_session';
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function getSecret() {
  return process.env.SESSION_SECRET || 'change-this-secret-in-production';
}

function createSessionToken() {
  const expires = Date.now() + MAX_AGE_MS;
  const payload = `admin:${expires}`;
  const signature = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
  return `${payload}.${signature}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return false;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return false;

  const expected = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
  if (signature !== expected) return false;
  if (!payload.startsWith('admin:')) return false;

  const expires = parseInt(payload.split(':')[1], 10);
  return !Number.isNaN(expires) && Date.now() < expires;
}

function checkAdminCredentials(username, password) {
  const adminUser = (process.env.ADMIN_USERNAME || 'admin').trim();
  const adminPass = process.env.ADMIN_PASSWORD?.trim();
  if (!adminPass) return false;
  const user = String(username ?? '').trim();
  const pass = String(password ?? '');
  return user === adminUser && pass === adminPass;
}

function getConfiguredAdminUsername() {
  return (process.env.ADMIN_USERNAME || 'admin').trim();
}

function getAdminFromRequest(req) {
  const bearer = req.headers.authorization;
  if (bearer?.startsWith('Bearer ')) {
    return verifySessionToken(bearer.slice(7).trim());
  }
  return verifySessionToken(req.cookies?.[COOKIE_NAME]);
}

function usesCrossSiteCookies() {
  return (
    process.env.COOKIE_CROSS_SITE === 'true' ||
    (process.env.NODE_ENV === 'production' && Boolean(process.env.FRONTEND_URL))
  );
}

function cookieOptions() {
  const crossSite = usesCrossSiteCookies();
  return {
    httpOnly: true,
    sameSite: crossSite ? 'none' : 'lax',
    maxAge: MAX_AGE_MS,
    secure: crossSite || process.env.NODE_ENV === 'production',
  };
}

function setAdminCookie(res, token) {
  res.cookie(COOKIE_NAME, token, cookieOptions());
}

function clearAdminCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
}

module.exports = {
  COOKIE_NAME,
  createSessionToken,
  verifySessionToken,
  checkAdminCredentials,
  getConfiguredAdminUsername,
  getAdminFromRequest,
  setAdminCookie,
  clearAdminCookie,
};
