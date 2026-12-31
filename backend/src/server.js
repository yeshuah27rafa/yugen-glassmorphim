require("dotenv").config();
const mongoose = require("mongoose");
const { readConfig } = require("./config/env");
const { createApp } = require("./app");

async function start() {
  const config = readConfig();
  // Atlas puede tardar unos minutos en aplicar la lista de direcciones de Render.
  for (let attempt = 1; ; attempt++) {
    try {
      await mongoose.connect(config.mongoUri, {
        dbName: config.mongoDbName,
        appName: config.appId,
        serverSelectionTimeoutMS: 10_000
      });
      break;
    } catch (error) {
      if (!config.seedEmptyPreview || attempt >= 24 || error.name !== "MongooseServerSelectionError") throw error;
      if (attempt % 4 === 1) console.warn("Esperando acceso de red a Atlas. Intento", attempt);
      await mongoose.disconnect();
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
  if (config.seedEmptyPreview) {
    const { seedEmptyPreview } = require("../scripts/seed-demo");
    await seedEmptyPreview();
    await require("../scripts/preview-operations").seedOperations();
    await require("../scripts/preview-archive").seedArchive();
  }
  const app = createApp(config);
  const server = app.listen(config.port, config.serveWeb && process.env.RENDER_EXTERNAL_URL ? "0.0.0.0" : "127.0.0.1", () => {
    console.log(`${config.appId} escucha en el puerto ${config.port} (${config.mongoDbName}).`);
  });

  async function shutdown(signal) {
    console.log(`Cierre solicitado (${signal}).`);
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  }
  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

start().catch((error) => {
  console.error("No se pudo iniciar el backend de renovación:", error.name, error.code || "", error.message.startsWith("Configuración inválida") ? error.message : "Revisa la configuración y la conexión a MongoDB.");
  process.exit(1);
});
