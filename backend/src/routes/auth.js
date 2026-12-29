const express = require("express");
const crypto = require("node:crypto");
const { rateLimit } = require("express-rate-limit");
const bcrypt = require("bcryptjs");
const { z } = require("zod");
const { AdminUser } = require("../models");
const { AppError } = require("../services/errors");
const { clearSessionCookies, issueSession, requireCsrf, requireSession, revokeSession, setSessionCookies } = require("../services/sessionService");

const DUMMY_HASH = bcrypt.hashSync("not-a-yugen-admin-password", 10);
const loginSchema = z.object({ email: z.email().max(254), password: z.string().min(1).max(200) });

function createAdminAuthRouter(config) {
  const router = express.Router();
  const loginLimit = rateLimit({ windowMs: 15 * 60_000, limit: 5, skipSuccessfulRequests: true, standardHeaders: "draft-7", legacyHeaders: false });
  const bootstrapLimit = rateLimit({ windowMs: 60 * 60_000, limit: 5, standardHeaders: "draft-7", legacyHeaders: false });
  const session = requireSession("admin", config);

  router.get("/first-admin/available", async (req, res, next) => {
    try {
      const available = Boolean(config.adminBootstrapEmail && config.adminBootstrapToken) && !(await AdminUser.exists({}));
      return res.json({ available, email: available ? config.adminBootstrapEmail : "" });
    } catch (error) { return next(error); }
  });

  router.post("/first-admin", bootstrapLimit, async (req, res, next) => {
    try {
      const input = z.object({ name: z.string().trim().min(2).max(160), token: z.string().min(32).max(256), password: z.string().min(12).max(128) }).safeParse(req.body);
      if (!input.success || !config.adminBootstrapEmail || !config.adminBootstrapToken) throw new AppError(404, "El primer acceso no está habilitado.", "BOOTSTRAP_UNAVAILABLE");
      const expected = Buffer.from(config.adminBootstrapToken);
      const supplied = Buffer.from(input.data.token);
      if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) throw new AppError(401, "El código de configuración no coincide.", "INVALID_BOOTSTRAP_TOKEN");
      if (await AdminUser.exists({})) throw new AppError(409, "La cuenta propietaria ya fue creada.", "BOOTSTRAP_ALREADY_USED");
      const passwordHash = await bcrypt.hash(input.data.password, 12);
      await AdminUser.create({ name: input.data.name, email: config.adminBootstrapEmail, passwordHash, role: "owner", status: "active" });
      return res.status(201).json({ created: true, email: config.adminBootstrapEmail });
    } catch (error) { return next(error); }
  });

  router.post("/login", loginLimit, async (req, res, next) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) throw new AppError(400, "Escribe un correo y una contraseña válidos.", "INVALID_LOGIN");
      const email = parsed.data.email.trim().toLowerCase();
      const user = await AdminUser.findOne({ email, status: "active" }).select("+passwordHash");
      const matches = await bcrypt.compare(parsed.data.password, user?.passwordHash || DUMMY_HASH);
      if (!user || !matches) throw new AppError(401, "El correo o la contraseña no coinciden.", "INVALID_CREDENTIALS");
      user.lastLoginAt = new Date();
      await user.save();
      const issued = await issueSession({ subject: user, kind: "admin", config, userAgent: req.get("user-agent") || "" });
      setSessionCookies(res, issued, config, "admin");
      return res.json({ id: user.id, name: user.name, email: user.email, role: user.role, csrfToken: issued.csrfToken, expiresAt: issued.expiresAt });
    } catch (error) {
      return next(error);
    }
  });

  router.get("/me", session, (req, res) => {
    const user = req.auth.subject;
    return res.json({ id: user.id, name: user.name, email: user.email, role: user.role, csrfToken: req.cookies?.yugen_renewal_admin_csrf || "" });
  });

  router.post("/logout", session, requireCsrf(), async (req, res, next) => {
    try {
      await revokeSession(req.auth.session);
      clearSessionCookies(res, config, "admin");
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  });

  return router;
}

module.exports = { createAdminAuthRouter };

