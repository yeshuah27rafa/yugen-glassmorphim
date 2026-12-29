const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const { AppError } = require("./errors");

function storageRoot() {
  return path.resolve(process.env.YUGEN_PRIVATE_UPLOAD_DIR || path.join(__dirname, "../../.private/payment-proofs"));
}

function identifyFile(buffer) {
  if (buffer.subarray(0, 5).toString("ascii") === "%PDF-") return { ext: "pdf", mime: "application/pdf" };
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return { ext: "png", mime: "image/png" };
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") return { ext: "webp", mime: "image/webp" };
  throw new AppError(400, "El comprobante debe ser PDF, JPG, PNG o WebP.", "INVALID_PAYMENT_PROOF");
}

async function savePaymentProof(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0 || buffer.length > 5 * 1024 * 1024) throw new AppError(400, "El comprobante no es válido o supera 5 MB.", "INVALID_PAYMENT_PROOF");
  const file = identifyFile(buffer);
  const key = `${crypto.randomUUID()}.${file.ext}`;
  const root = storageRoot();
  await fs.mkdir(root, { recursive: true });
  await fs.writeFile(path.join(root, key), buffer, { flag: "wx", mode: 0o600 });
  return { key, ...file };
}

function proofPath(key) {
  if (typeof key !== "string" || !/^[0-9a-f-]{36}\.(?:pdf|jpg|png|webp)$/.test(key)) throw new AppError(404, "No encontramos el comprobante.", "PAYMENT_PROOF_NOT_FOUND");
  return path.join(storageRoot(), key);
}

async function removePaymentProof(key) {
  if (!key) return;
  await fs.rm(proofPath(key), { force: true });
}

module.exports = { identifyFile, proofPath, removePaymentProof, savePaymentProof };
