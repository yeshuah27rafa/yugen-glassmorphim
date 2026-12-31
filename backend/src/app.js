const path = require("node:path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const { rateLimit } = require("express-rate-limit");
const mongoose = require("mongoose");
const { createAdminAuthRouter } = require("./routes/auth");
const { createCustomerAuthRouter } = require("./routes/customerAuth");
const { createCategoryRouter, createCollectionRouter, createProductRouter, createWorkRouter } = require("./routes/catalog");
const { createAdminOperationsRouter } = require("./routes/adminOperations");
const { createCatalogCache, publicList, invalidateAfterWrite } = require("./services/catalogCache");
const { SiteContent } = require("./models");
const multer = require("multer");
const { createCheckoutRouter } = require("./routes/checkout");

function createApp(config) {
  const app = express();
  if (config.trustProxy > 0) app.set("trust proxy", config.trustProxy);
  app.disable("x-powered-by");
  app.use(helmet({ contentSecurityPolicy: { directives: { "img-src": ["'self'", "data:", "https:"] } } }));
  if (config.serveWeb) app.use((req, res, next) => {
    res.set("X-Robots-Tag", "noindex, nofollow");
    next();
  });
  app.use(cors({
    origin(origin, callback) {
      if (!origin || config.origins.includes(origin)) return callback(null, true);
      return callback(new Error("Origen no permitido."));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "X-CSRF-Token", "X-Request-Id"]
  }));
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use("/api", rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: "draft-7", legacyHeaders: false }));

  app.locals.catalogCache = createCatalogCache();
  app.use(["/api/admin", "/api/cuenta/pedidos", "/api/cuenta/solicitudes"], invalidateAfterWrite);
  app.use("/api/auth", createAdminAuthRouter(config));
  app.use("/api/cuenta", createCustomerAuthRouter(config));
  app.use("/api/products", createProductRouter());
  app.use("/api/works", createWorkRouter());
  app.use("/api/collections", createCollectionRouter());
  app.use("/api/categories", createCategoryRouter());
  app.use("/api/admin", createAdminOperationsRouter(config));
  app.use("/api", createCheckoutRouter(config));
  app.get("/api/content/home", publicList("home", async () => {
    const content = await SiteContent.findOne({ key: "main" }).lean();
    return content || { heroKicker: "YŪGEN SANTUARIO / 幽玄", heroTitle: "Un lugar para las piezas que permanecen.", heroDescription: "Arte, objetos y ediciones vinculadas a historias que dejan algo en nosotros.", heroImageUrl: "", featuredEyebrow: "OBRAS DESTACADAS // FEATURED WORKS", featuredTitle: "Piezas para detenerse.", manifestoHeading: "La conexión va antes que la categoría.", manifestoBody: "No seleccionamos nuestro catálogo únicamente por lo que una obra representa, sino también por lo que nos hace sentir y por cómo consigue expresarlo." };
  }));
  app.get("/api/health", (req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({ service: config.appId, status: connected ? "ready" : "starting", database: connected ? "connected" : "disconnected" });
  });

  app.use("/api", (req, res) => res.status(404).json({ error: "Ruta no encontrada." }));
  if (config.serveWeb) {
    const dist = path.resolve(__dirname, "../../dist");
    app.use(express.static(dist, {
      index: false, dotfiles: "ignore",
      setHeaders(res, file) {
        // Only Vite bundles with a content hash can outlive a release.
        if (path.dirname(file) === path.join(dist, "assets") && /-[\w-]{8}\.(js|css|woff2?)$/.test(file)) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        }
      }
    }));
    app.get("/{*route}", (req, res, next) => {
      if (path.extname(req.path) || !req.accepts("html")) return next();
      res.set("Cache-Control", "no-cache");
      return res.sendFile(path.join(dist, "index.html"));
    });
  }
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === "entity.parse.failed") return res.status(400).json({ error: "La solicitud JSON no es válida." });
    if (error.type === "entity.too.large") return res.status(413).json({ error: "La solicitud supera el tamaño permitido." });
    if (error instanceof multer.MulterError) return res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({ error: error.code === "LIMIT_FILE_SIZE" ? "El comprobante supera 5 MB." : "No pudimos recibir ese archivo.", code: error.code });
    if (error.message === "Origen no permitido.") return res.status(403).json({ error: error.message });
    if (Number.isInteger(error.status) && error.status >= 400 && error.status < 500) {
      return res.status(error.status).json({ error: error.message, code: error.code || "REQUEST_FAILED" });
    }
    if (error.code === 11000) return res.status(409).json({ error: "El registro ya existe.", code: "DUPLICATE_RECORD" });
    if (error.name === "ValidationError" || error.name === "ZodError") return res.status(400).json({ error: "Los datos enviados no son válidos.", code: "VALIDATION_FAILED" });
    console.error("Error de API", { name: error.name, code: error.code });
    return res.status(500).json({ error: "No pudimos completar la solicitud.", code: "INTERNAL_ERROR" });
  });
  return app;
}

module.exports = { createApp };
