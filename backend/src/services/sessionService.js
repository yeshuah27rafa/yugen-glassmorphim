const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const { Session, AdminUser, Customer } = require("../models");
const { AppError } = require("./errors");

const SESSION_TTL_SECONDS = { admin: 60 * 60 * 8, customer: 60 * 60 * 24 * 14 };
const COOKIE_NAMES = {
  admin: { session: "yugen_renewal_admin", csrf: "yugen_renewal_admin_csrf" },
  customer: { session: "yugen_renewal_customer", csrf: "yugen_renewal_customer_csrf" }
};

function sessionSecret(config, kind) {
  return kind === "admin" ? config.adminSessionSecret : config.customerSessionSecret;
}

function csrfHash(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function safeEqualHex(actual, expected) {
  if (typeof actual !== "string" || typeof expected !== "string") return false;
  const left = Buffer.from(actual, "hex");
  const right = Buffer.from(expected, "hex");
  return left.length === right.length && left.length > 0 && crypto.timingSafeEqual(left, right);
}

function cookieOptions(config, httpOnly) {
  return {
    httpOnly,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    path: "/",
    maxAge: undefined
  };
}

async function issueSession({ subject, kind, config, userAgent = "" }) {
  const tokenId = crypto.randomBytes(24).toString("hex");
  const csrfToken = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS[kind] * 1000);
  const role = kind === "admin" ? subject.role : "customer";
  await Session.create({
    tokenId,
    subjectType: kind,
    subjectId: subject._id,
    csrfHash: csrfHash(csrfToken),
    expiresAt,
    userAgent: String(userAgent).slice(0, 500)
  });
  const token = jwt.sign({ sub: String(subject._id), sid: tokenId, kind, role }, sessionSecret(config, kind), {
    expiresIn: SESSION_TTL_SECONDS[kind],
    issuer: config.appId,
    audience: "yugen-renovacion-web"
  });
  return { token, csrfToken, expiresAt, names: COOKIE_NAMES[kind] };
}

function setSessionCookies(res, session, config, kind) {
  const httpOptions = { ...cookieOptions(config, true), maxAge: SESSION_TTL_SECONDS[kind] * 1000 };
  const csrfOptions = { ...cookieOptions(config, false), maxAge: SESSION_TTL_SECONDS[kind] * 1000 };
  res.cookie(session.names.session, session.token, httpOptions);
  res.cookie(session.names.csrf, session.csrfToken, csrfOptions);
}

function clearSessionCookies(res, config, kind) {
  const names = COOKIE_NAMES[kind];
  res.clearCookie(names.session, cookieOptions(config, true));
  res.clearCookie(names.csrf, cookieOptions(config, false));
}

async function readSession(req, kind, config) {
  const token = req.cookies?.[COOKIE_NAMES[kind].session];
  if (!token) throw new AppError(401, "La sesión ya no está activa.", "SESSION_REQUIRED");
  let claims;
  try {
    claims = jwt.verify(token, sessionSecret(config, kind), { issuer: config.appId, audience: "yugen-renovacion-web" });
  } catch {
    throw new AppError(401, "La sesión ya no está activa.", "SESSION_REQUIRED");
  }
  if (claims.kind !== kind || typeof claims.sid !== "string") throw new AppError(401, "La sesión ya no está activa.", "SESSION_REQUIRED");
  const session = await Session.findOne({ tokenId: claims.sid, subjectType: kind, subjectId: claims.sub, revokedAt: null, expiresAt: { $gt: new Date() } });
  if (session === null) throw new AppError(401, "La sesión ya no está activa.", "SESSION_REQUIRED");
  const Model = kind === "admin" ? AdminUser : Customer;
  const subject = await Model.findOne({ _id: claims.sub, status: "active" });
  if (subject === null) throw new AppError(401, "La cuenta no está disponible.", "ACCOUNT_UNAVAILABLE");
  return { session, subject, claims };
}

function requireSession(kind, config) {
  return async (req, res, next) => {
    try {
      req.auth = await readSession(req, kind, config);
      req.auth.kind = kind;
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

function requireCsrf() {
  return (req, res, next) => {
    const csrfToken = req.get("X-CSRF-Token");
    const cookieToken = req.cookies?.[COOKIE_NAMES[req.auth.kind]?.csrf];
    if (!csrfToken || !cookieToken || csrfToken !== cookieToken || !safeEqualHex(csrfHash(csrfToken), req.auth.session.csrfHash)) {
      return next(new AppError(403, "La solicitud no pasó la verificación de seguridad.", "CSRF_REJECTED"));
    }
    return next();
  };
}

async function revokeSession(session) {
  await Session.updateOne({ _id: session._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
}

module.exports = { clearSessionCookies, issueSession, requireCsrf, requireSession, revokeSession, setSessionCookies };
