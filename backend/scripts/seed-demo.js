require("dotenv").config();
const mongoose = require("mongoose");
const { readConfig } = require("../src/config/env");
const { Category, Collection, Product, SiteContent, Work } = require("../src/models");

const demoWorks = [
  { name: "Serial Experiments Lain", slug: "lain", year: "1998", summary: "Memoria, identidad y conexión.", coverImage: { url: "/assets/yugen-samples/works/lain.svg", alt: "Composición de archivo de Lain" } },
  { name: "Violet Evergarden", slug: "violet-evergarden", year: "2018", summary: "Cartas, memoria y afecto.", coverImage: { url: "/assets/yugen-samples/works/violet-evergarden.svg", alt: "Composición de archivo de Violet Evergarden" } },
  { name: "Perfect Blue", slug: "perfect-blue", year: "1997", summary: "Identidad y mirada.", coverImage: { url: "/assets/yugen-samples/works/perfect-blue.svg", alt: "Composición de archivo de Perfect Blue" } },
  { name: "Neon Genesis Evangelion", slug: "evangelion", year: "1995", summary: "Archivo de una obra de culto.", coverImage: { url: "/assets/yugen-samples/works/evangelion.svg", alt: "Composición de archivo de Evangelion" } }
];

const demoCategories = [
  { name: "Obra", slug: "obra", sortOrder: 1 },
  { name: "Figura", slug: "figura", sortOrder: 2 },
  { name: "Manga", slug: "manga", sortOrder: 3 },
  { name: "Archivo", slug: "archivo", sortOrder: 4 }
];

const demoProducts = [
  { name: "Lain: Protocol Neural Art Print", slug: "lain-protocol-neural-art-print", sku: "DEMO-LN-001", workSlug: "lain", category: "obra", format: "Serigrafía · 120 × 180 mm", priceCents: 2000, stock: 15, image: "/assets/yugen-samples/products/reference-lain.jpg", featured: true, recommended: true },
  { name: "Violet: Memoria Mecánica", slug: "violet-memoria-mecanica", sku: "DEMO-VT-002", workSlug: "violet-evergarden", category: "obra", format: "Serigrafía · 100 × 150 mm", priceCents: 2000, stock: 12, image: "/assets/yugen-samples/products/reference-violet.jpg", featured: true, recommended: true },
  { name: "Perfect Blue: Mima Illusion Poster", slug: "perfect-blue-mima-illusion-poster", sku: "DEMO-PB-003", workSlug: "perfect-blue", category: "obra", format: "Serigrafía · 120 × 180 mm", priceCents: 2500, stock: 4, image: "/assets/yugen-samples/products/reference-mima.jpg", featured: true, recommended: false },
  { name: "Neon Genesis: Unidad 01", slug: "neon-genesis-unidad-01", sku: "DEMO-NG-004", workSlug: "evangelion", category: "figura", format: "Edición de archivo · 160 × 220 mm", priceCents: 2500, stock: 30, image: "/assets/yugen-samples/products/reference-unit-01.jpg", featured: true, recommended: true },
  { name: "Lain: Serial Experiments", slug: "lain-serial-experiments", sku: "DEMO-LN-005", workSlug: "lain", category: "archivo", format: "Edición numerada · 120 × 180 mm", priceCents: 2500, stock: 15, image: "/assets/yugen-samples/works/lain.svg", featured: false, recommended: false },
  { name: "Perfect Blue: Mima", slug: "perfect-blue-mima", sku: "DEMO-PB-006", workSlug: "perfect-blue", category: "obra", format: "Serigrafía · 120 × 180 mm", priceCents: 3800, stock: 4, image: "/assets/yugen-samples/works/perfect-blue.svg", featured: false, recommended: true },
  { name: "Violet Evergarden: Jardín de Memorias", slug: "violet-jardin-de-memorias", sku: "DEMO-VT-007", workSlug: "violet-evergarden", category: "manga", format: "Edición de archivo · 100 × 150 mm", priceCents: 2000, stock: 12, image: "/assets/yugen-samples/works/violet-evergarden.svg", featured: false, recommended: true }
];

async function seed() {
  const config = readConfig();
  if (!/(?:^|_)(?:dev|preview)$/.test(config.mongoDbName) || process.env.YUGEN_ALLOW_DEMO_DATA !== "1") {
    throw new Error("La carga demo requiere una base dev/preview y YUGEN_ALLOW_DEMO_DATA=1.");
  }
  await mongoose.connect(config.mongoUri, { dbName: config.mongoDbName, appName: "yugen-preview-demo-seed" });
  const workIds = new Map();
  for (const [index, work] of demoWorks.entries()) {
    const result = await Work.findOneAndUpdate({ slug: work.slug }, { $set: { ...work, order: index + 1, showOnHome: true, status: "published" } }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true });
    workIds.set(work.slug, result._id);
  }
  for (const category of demoCategories) {
    await Category.findOneAndUpdate({ slug: category.slug }, { $set: { ...category, active: true, showOnHome: true, seed: category.name } }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true });
  }
  const collection = await Collection.findOneAndUpdate({ slug: "archivo-nocturno" }, { $set: { name: "Archivo Nocturno", summary: "Ediciones seleccionadas del archivo Yūgen.", status: "published", showOnHome: true, order: 1 } }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true });
  for (const [index, product] of demoProducts.entries()) {
    const { workSlug, stock, image, ...fields } = product;
    await Product.findOneAndUpdate({ slug: product.slug }, { $set: {
      ...fields,
      work: workIds.get(workSlug),
      collection: collection._id,
      status: "published",
      availabilityMode: "stock",
      inventory: { onHand: stock, reserved: 0, reorderPoint: Math.min(5, stock) },
      images: [{ url: image, alt: product.name, isMain: true, order: 0 }],
      featuredOrder: index + 1,
      recommendedOrder: index + 1,
      description: "Ficha y existencias de demostración. Datos de prueba de la renovación Yūgen.",
      contexto: "Contenido de demostración para revisar el catálogo y la ficha de producto."
    } }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true });
  }
  await SiteContent.findOneAndUpdate({ key: "main" }, { $set: {
    heroKicker: "EDICIÓN II · SANTUARIO DE ARTE Y COLECCIONISMO",
    heroTitle: "YŪGEN SANTUARIO / 幽玄",
    heroDescription: "Edición de coleccionista — Piezas de culto, arte y santuario.",
    heroImageUrl: "/assets/yugen-samples/home-hero-detail.jpg",
    featuredEyebrow: "OBRAS DESTACADAS // FEATURED WORKS",
    featuredTitle: "Piezas para detenerse.",
    manifestoHeading: "No replicamos mercancía; custodiamos piezas de archivo numeradas bajo curaduría artesanal.",
    manifestoBody: "Yūgen reúne piezas de archivo de edición limitada, elegidas por el vínculo que mantienen con sus obras."
  } }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true });
  console.log(`Catálogo de demostración listo en ${config.mongoDbName}: ${demoProducts.length} productos.`);
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error("No se pudo cargar el catálogo demo:", error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
