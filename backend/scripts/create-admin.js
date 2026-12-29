require("dotenv").config();
const readline = require("node:readline");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { readConfig } = require("../src/config/env");
const { AdminUser } = require("../src/models");

async function ask(rl, prompt, hidden = false) {
  if (hidden) {
    process.stdout.write(prompt);
    const original = rl._writeToOutput;
    rl._writeToOutput = function muted(text) {
      if (text.includes("\n") || text.includes("\r")) process.stdout.write(text);
    };
    const value = await new Promise((resolve) => rl.question("", resolve));
    rl._writeToOutput = original;
    return value;
  }
  return new Promise((resolve) => rl.question(prompt, resolve));
}

async function main() {
  const config = readConfig();
  await mongoose.connect(config.mongoUri, { dbName: config.mongoDbName, appName: `${config.appId}-admin-setup` });
  try {
    if (await AdminUser.exists({})) throw new Error("Ya existe una cuenta de administración; el asistente se detuvo sin cambiarla.");
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    try {
      const name = (await ask(rl, "Nombre de la cuenta propietaria: ")).trim();
      const email = (await ask(rl, "Correo de acceso: ")).trim().toLowerCase();
      const password = await ask(rl, "Contraseña (mínimo 12 caracteres, no se mostrará): ", true);
      process.stdout.write("\n");
      if (name.length < 2 || name.length > 160) throw new Error("El nombre debe tener entre 2 y 160 caracteres.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Escribe un correo válido.");
      if (password.length < 12 || password.length > 128) throw new Error("La contraseña debe tener entre 12 y 128 caracteres.");
      const passwordHash = await bcrypt.hash(password, 12);
      await AdminUser.create({ name, email, passwordHash, role: "owner", status: "active" });
      process.stdout.write(`Cuenta propietaria creada para ${email}.\n`);
    } finally { rl.close(); }
  } finally { await mongoose.disconnect(); }
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
