const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { createCatalogCache, publicList, invalidateAfterWrite } = require("../src/services/catalogCache");

test("100 lecturas simultáneas comparten una consulta y se renuevan al caducar", async () => {
  let clock = 0, calls = 0;
  const cache = createCatalogCache(() => clock);
  const read = () => cache.read("products", 1000, async () => [{ stock: ++calls }]);
  const values = await Promise.all(Array.from({ length: 100 }, read));
  assert.equal(calls, 1);
  assert.ok(values.every(v => v === '[{"stock":1}]'));
  clock = 999;
  assert.equal(await read(), values[0]);
  clock = 1000;
  assert.equal(await read(), '[{"stock":2}]');
});

test("un error permite reintentar y una lectura antigua no reemplaza una nueva", async () => {
  const cache = createCatalogCache();
  const read = load => cache.read("products", 1000, load);
  await assert.rejects(read(async () => { throw Error("temporal"); }), /temporal/);
  const old = Promise.withResolvers();
  const pending = read(() => old.promise);
  cache.clear();
  assert.equal(await read(() => 2), "2");
  old.resolve(1);
  assert.equal(await pending, "1");
  assert.equal(await read(() => 3), "2");
});

test("los filtros quedan separados y una escritura invalida los listados", async t => {
  const app = express();
  app.locals.catalogCache = createCatalogCache(() => 0);
  let price = 12, reads = 0;
  app.get("/products", publicList("products", (query = {}) => {
    reads++;
    return [{ price, category: query.category || "all" }];
  }));
  app.put("/admin/price", invalidateAfterWrite, (req, res) => { price = 18; res.sendStatus(204); });
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port;
  const get = async (suffix = "") => (await (await fetch(base + "/products" + suffix)).json())[0];
  assert.equal((await get()).price, 12);
  assert.equal((await get("?category=pin")).category, "pin");
  assert.equal((await get()).category, "all");
  assert.equal(reads, 2);
  await fetch(base + "/admin/price", { method: "PUT" });
  assert.equal((await get()).price, 18);
  assert.equal(reads, 3);
});
