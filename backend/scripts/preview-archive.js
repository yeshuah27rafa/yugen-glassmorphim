const mongoose = require("mongoose");
const { Category, Work, Product } = require("../src/models");

const pieces = [
  ["eva","pin-unidad-01","Pin EVA-01","evangelion","pin","Metal esmaltado · 38 mm",2400,12,"El perfil de la Unidad 01, reducido a un trazo de metal y esmalte violeta."],
  ["figura","mima-en-escena","Mima en escena","perfect-blue","figura","Figura de PVC · 160 mm",8600,4,"El vestido rojo de Mima en su último concierto con CHAM! Una pausa antes del cambio de escena."],
  ["libro","perfect-blue-secuencias","Perfect Blue · Secuencias","perfect-blue","manga","Cuaderno ilustrado · 96 páginas",3200,8,"Una secuencia de miradas, cámaras y reflejos. Cuaderno en blanco y negro."],
  ["cartas","violet-correspondencia","Violet · Correspondencia","violet-evergarden","archivo","Papelería · 6 postales",1800,10,"Seis postales para escribir a mano. Sobres de papel natural y reproducciones a color."],
  ["lamina","lain-linea-abierta","Lain · Línea abierta","lain","obra","Impresión en papel · 210 × 297 mm",2800,7,"Los cables de la calle dibujan otra red sobre el cielo de Lain."]
];

async function seedNotes() {
  const db = mongoose.connection;
  if (db.name !== "yugen_renovacion_preview") throw new Error("Base de pruebas requerida");
  const marks = db.collection("preview_setup");
  const key = { _id:"archive-notes-v1" };
  if (await marks.findOne(key)) return;
  await db.transaction(async session => {
    if (await marks.findOne(key,{session})) return;
    for (const [sku,curatorNote] of [
      ["DEMO-ART-EVA","Queríamos ver cuánto de la Unidad 01 cabía en una solapa. Bastan el ángulo del cuerno y el encuentro del verde con el violeta para reconocerla al otro lado de la calle."],
      ["DEMO-ART-CARTAS","Nos gustó que estas postales pudieran salir del archivo. Al escribir una y enviarla, haces lo que Violet hacía por otros cada día."],
      ["DEMO-ART-FIGURA","Elegimos este instante de Mima porque, incluso con el micrófono en la mano, parece estar escuchando. Esa pausa antes de dejar el escenario es la que recordamos de Perfect Blue."]
    ]) {
      await Product.updateOne({sku,curatorNote:{$exists:false}},{$set:{curatorNote}},{session,timestamps:false});
    }
    await marks.insertOne({...key,at:new Date()},{session});
  });
}

async function seedArchive() {
  const db = mongoose.connection;
  if (db.name !== "yugen_renovacion_preview") throw new Error("Base de pruebas requerida");
  const marks = db.collection("preview_setup");
  const key = { _id: "archive-v1" };
  if (await marks.findOne(key) || !await Product.exists({sku:/^DEMO-/})) return;
  await db.transaction(async session => {
    if (await marks.findOne(key, {session})) return;
    const works = await Work.find().session(session);
    await Category.updateOne({slug:"pin"}, {$setOnInsert:{name:"Pin", slug:"pin", sortOrder:5, active:true, showOnHome:true}}, {session,upsert:true});
    for (const [i,[art,slug,name,series,category,format,priceCents,onHand,description]] of pieces.entries()) {
      const work = works.find(w => w.slug === series);
      const sku = "DEMO-ART-" + art.toUpperCase();
      if (!work || !await Category.exists({slug:category}).session(session) ||
          await Product.exists({$or:[{sku},{slug}]}).session(session)) continue;
      await new Product({sku,slug,name,work:work._id,category,format,priceCents,description,
        images:[{url:"/assets/archivo/"+art+".webp",alt:name,isMain:true}],
        inventory:{onHand,reorderPoint:3},status:"published",featured:true,featuredOrder:i+5
      }).save({session});
    }
    await marks.insertOne({...key,at:new Date()},{session});
  });
}
module.exports = { seedArchive: async () => { await seedArchive(); await seedNotes(); } };
