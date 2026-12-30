const { z } = require("zod");

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  APP_ID: z.literal("yugen-renovacion-api").default("yugen-renovacion-api"),
  MONGODB_URI: z.string().min(1),
  MONGODB_DB_NAME: z.string().regex(/^yugen_renovacion_(dev|test|stage|preview)$/, "La base debe pertenecer al entorno aislado de renovación."),
  FRONTEND_ORIGINS: z.string().min(1),
  ADMIN_SESSION_SECRET: z.string().min(32),
  ADMIN_BOOTSTRAP_EMAIL: z.email().optional().default(""),
  ADMIN_BOOTSTRAP_TOKEN: z.string().min(32).optional().default(""),
  CUSTOMER_SESSION_SECRET: z.string().min(32),
  SHIPPING_LOCAL_DELIVERY_CENTS: z.preprocess((value) => value === "" ? undefined : value, z.coerce.number().int().nonnegative().optional()),
  SHIPPING_NATIONAL_CENTS: z.preprocess((value) => value === "" ? undefined : value, z.coerce.number().int().nonnegative().optional()),
  YAPPY_RECEIVER_NAME: z.string().max(160).optional().default(""),
  YAPPY_RECEIVER_PHONE: z.string().max(40).optional().default(""),
  COOKIE_SECURE: z.enum(["true", "false"]).default("false"),
  COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).default("lax"),
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0)
});

function readConfig(env = process.env) {
  const serveWeb = env.YUGEN_SERVE_WEB === "1";
  const renderOrigin = serveWeb && env.RENDER_EXTERNAL_URL ? new URL(env.RENDER_EXTERNAL_URL).origin : undefined;
  const parsed = schema.safeParse({ ...env, FRONTEND_ORIGINS: env.FRONTEND_ORIGINS || renderOrigin });
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    throw new Error(`Configuración inválida para Yūgen Renovación: ${details}`);
  }
  const config = parsed.data;
  if (config.NODE_ENV === "production" && config.COOKIE_SECURE !== "true") {
    throw new Error("Las cookies deben usar Secure en producción.");
  }
  if (config.COOKIE_SAME_SITE === "none" && config.COOKIE_SECURE !== "true") {
    throw new Error("SameSite=None requiere COOKIE_SECURE=true.");
  }
  if (config.ADMIN_SESSION_SECRET === config.CUSTOMER_SESSION_SECRET) {
    throw new Error("Las claves de sesión de administración y clientes deben ser distintas.");
  }
  return {
    serveWeb,
    seedEmptyPreview: env.YUGEN_SEED_EMPTY_PREVIEW === "1" && config.MONGODB_DB_NAME === "yugen_renovacion_preview",
    nodeEnv: config.NODE_ENV,
    port: config.PORT,
    appId: config.APP_ID,
    mongoUri: config.MONGODB_URI,
    mongoDbName: config.MONGODB_DB_NAME,
    origins: config.FRONTEND_ORIGINS.split(",").map((origin) => origin.trim()).filter(Boolean),
    adminSessionSecret: config.ADMIN_SESSION_SECRET,
    adminBootstrapEmail: config.ADMIN_BOOTSTRAP_EMAIL.trim().toLowerCase(),
    adminBootstrapToken: config.ADMIN_BOOTSTRAP_TOKEN,
    customerSessionSecret: config.CUSTOMER_SESSION_SECRET,
    deliveryFees: { pickup: 0, local_delivery: config.SHIPPING_LOCAL_DELIVERY_CENTS, national_shipping: config.SHIPPING_NATIONAL_CENTS },
    yappyReceiver: { name: config.YAPPY_RECEIVER_NAME, phone: config.YAPPY_RECEIVER_PHONE },
    cookieSecure: config.COOKIE_SECURE === "true",
    cookieSameSite: config.COOKIE_SAME_SITE,
    trustProxy: config.TRUST_PROXY
  };
}

module.exports = { readConfig };
