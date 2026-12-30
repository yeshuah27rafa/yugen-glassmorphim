const mongoose = require("mongoose");
const { randomBytes } = require("node:crypto");
const bcrypt = require("bcryptjs");
const { Work, Collection, Product, Supplier, SupplierProduct, PurchaseOrder, Customer, Order, InventoryMovement, AdminUser } = require("../src/models");
const { applyMovementInSession } = require("../src/services/inventoryService");

// Exclusive to the isolated preview. All changes and the marker commit together.
async function seedOperations() {
  const db = mongoose.connection;
  if (db.name !== "yugen_renovacion_preview") throw new Error("Base de pruebas requerida");
  const marks = db.collection("preview_setup");
  const key = { _id: "operations-v1" };
  if (await marks.findOne(key)) return;
  const owner = await AdminUser.findOne({ role: "owner" }).select("_id");
  if (!owner) return;
  for (const model of [Supplier, SupplierProduct, PurchaseOrder, Customer, Order, InventoryMovement]) await model.init();
  const passwordHash = await bcrypt.hash(randomBytes(32).toString("hex"), 10);
  await db.transaction(async session => {
    if (await marks.findOne(key, { session })) return;
    const save = (Model, fields) => new Model(fields).save({ session });
    const works = await Work.find().session(session);
    const ids = slugs => works.filter(w => slugs.includes(w.slug)).map(w => w._id);
    const products = await Product.find({ sku: /^DEMO-/ }).session(session);
    const item = n => products.find(p => p.sku.endsWith("-00" + n));
    if (![1,2,3,4,5,6,7].every(item)) return;
    await Collection.updateOne({ slug: "archivo-nocturno", "works.0": { $exists: false } },
      { $set: { works: ids(["lain", "perfect-blue"]) } }, { session });
    for (const [name, slug, summary, order, series] of [
      ["Memoria y vínculos","memoria-y-vinculos","Cartas y conexiones que atraviesan la distancia.",2,["violet-evergarden","lain"]],
      ["Identidades en conflicto","identidades-en-conflicto","Dos miradas a la imagen que construimos de nosotros mismos.",3,["perfect-blue","evangelion"]]
    ]) {
      await Collection.updateOne({ slug }, { $setOnInsert: { name, slug, summary, order, works: ids(series), status: "published", showOnHome: true } }, { upsert: true, session });
    }
    await Product.updateMany({ _id: { $in: products.map(p => p._id) } }, { $unset: { collection: 1 } }, { session });
    const move = (p, kind, onHandDelta, reservedDelta, ref) => applyMovementInSession({
      productId: p._id, kind, onHandDelta, reservedDelta, referenceId: ref._id,
      referenceType: kind === "purchase_received" ? "purchase_order" : "order",
      note: "Simulación · " + ref.code, session
    });
    for (const [i,name,nums,received] of [
      [1,"Taller Istmo",[1,2,3],2],[2,"Distrito Manga",[7,5],0],[3,"Estudio Nube",[4,6],6],[4,"Papel Sur",[],0]
    ]) {
      const supplier = await save(Supplier,{ name: name+" · DEMO", status: nums.length ? "active" : "under_review",
        email: "proveedor"+i+"@example.invalid", contactName: "Contacto de prueba "+i, notes: "Simulación de abastecimiento local." });
      const lines = [];
      for (const n of nums) {
        const p = item(n);
        const unitCostCents = Math.round(p.priceCents * 0.45);
        await save(SupplierProduct,{ supplier: supplier._id, product: p._id, unitCostCents, leadTimeDays: i+2 });
        lines.push({product:p._id, nameSnapshot:p.name, skuSnapshot:p.sku, quantityOrdered:6, quantityReceived:received, unitCostCents});
      }
      if (!lines.length) continue;
      const purchase = await save(PurchaseOrder,{ code:"PO-DEMO-0"+i, supplier:supplier._id, items:[lines[0]], createdBy:owner._id,
        status:received === 6 ? "received" : received ? "partially_received" : "ordered", orderedAt:new Date(), receivedAt:received === 6 ? new Date() : null, notes:"Simulación sin envío al proveedor" });
      if (received) await move(item(nums[0]),"purchase_received",received,0,purchase);
    }
    const clients = [];
    for (const name of ["Alba","Bruno","Celia","Darío","Elena"]) {
      clients.push(await save(Customer,{name:name+" · DEMO",email:"cliente"+clients.length+"@example.invalid",passwordHash,privacyNoticeVersion:"demo",privacyAcceptedAt:new Date(),status:"disabled"}));
    }
    const cases = [
      ["delivered",[[1,3],[4,1]],12], ["delivered",[[2,2]],4], ["canceled",[[5,1]],3],
      ["delivered",[[1,4],[3,1]],2], ["in_transit",[[7,1]],1.5], ["ready_for_pickup",[[4,2]],1],
      ["preparing",[[6,1]],0.8], ["confirmed",[[2,1]],0.6], ["payment_rejected",[[5,1]],0.5],
      ["awaiting_payment",[[7,2]],0.4], ["payment_review",[[1,1]],0.3], ["payment_review",[[3,1],[2,1]],0.2]
    ];
    for (const [i,[status,lines,days]] of cases.entries()) {
      const customer = clients[i % clients.length];
      const createdAt = new Date(Date.now()-days*86400000);
      const method = [1,4,7,11].includes(i) ? "local_delivery" : "pickup";
      const items = lines.map(([n,quantity]) => {
        const p = item(n);
        return {product:p._id, nameSnapshot:p.name, skuSnapshot:p.sku, imageSnapshot:p.images[0],
          quantity, unitPriceCents:p.priceCents, lineTotalCents:p.priceCents*quantity};
      });
      const subtotalCents = items.reduce((sum,line)=>sum+line.lineTotalCents,0);
      const shippingCents = method === "pickup" ? 0 : 350;
      const code = "YG-DEMO-" + String(i+1).padStart(2,"0");
      const steps = ["awaiting_payment","payment_review","confirmed","preparing",method==="pickup"?"ready_for_pickup":"in_transit","delivered"];
      const path = status==="canceled" ? ["awaiting_payment",status] : status==="payment_rejected" ? [...steps.slice(0,2),status] : steps.slice(0,steps.indexOf(status)+1);
      const events = path.map((to,j)=>({type:["order_created","payment_reference_submitted",status==="payment_rejected"?"payment_rejected":"payment_verified"][j] || "order_status_changed",
        from:path[j-1] || null,to,actorRole:"system",note:"Simulación",at:new Date(+createdAt+j*60000)}));
      const payment = { status:"pending" };
      if (path.includes("payment_review")) Object.assign(payment,{status:"proof_submitted",customerReference:"SIM-"+code,submittedAt:events[1].at});
      if (events[2]) Object.assign(payment,{status:status==="payment_rejected"?"rejected":"verified",reviewedAt:events[2].at,rejectionReason:status==="payment_rejected"?"Referencia de prueba incorrecta":""});
      const order = await save(Order,{ code, createdAt, customer:customer._id, customerSnapshot:{name:customer.name,email:customer.email},
        items, subtotalCents, shippingCents,totalCents:subtotalCents+shippingCents,status,payment,events,
        delivery:{method,instructions:"Demostración. No despachar.",addressSnapshot:method==="pickup"?null:{city:"Panamá",line1:"Dirección ficticia · DEMO"}} });
      for (const [n,q] of lines) {
        await move(item(n),"order_reserved",0,q,order);
        if (status==="delivered") await move(item(n),"sale_completed",-q,-q,order);
        if (status==="canceled") await move(item(n),"reservation_released",0,-q,order);
      }
    }
    await marks.insertOne({...key,at:new Date()},{session});
    console.log("Simulación Yūgen preparada: 12 pedidos, 4 proveedores, 3 compras.");
  });
}
module.exports = { seedOperations };
