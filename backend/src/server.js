require("dotenv").config();
const mongoose = require("mongoose");
const { readConfig } = require("./config/env");
const { createApp } = require("./app");

async function start() {
  const config = readConfig();
  await mongoose.connect(config.mongoUri, {
    dbName: config.mongoDbName,
    appName: config.appId,
    serverSelectionTimeoutMS: 10_000
  });
  const app = createApp(config);
  const server = app.listen(config.port, () => {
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
  console.error("No se pudo iniciar el backend de renovación:", error.message);
  process.exit(1);
});
